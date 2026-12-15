package com.Project.Devpulse.Services;

import com.Project.Devpulse.DTOs.Analytics.AIInsightResponse;
import com.Project.Devpulse.Exceptions.ApiRequestException;
import com.Project.Devpulse.Models.Monitoring.Monitor;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.genai.errors.ApiException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.core.retry.RetryPolicy;
import org.springframework.core.retry.RetryTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private static final RetryTemplate GEMINI_RETRY = new RetryTemplate(RetryPolicy.builder()
            .predicate(error -> isTemporaryProviderFailure(providerStatus(error)))
            .maxRetries(2)
            .delay(Duration.ofSeconds(1))
            .multiplier(2)
            .build());

    private static final String RESPONSE_SCHEMA = """
            {
              "type": "OBJECT",
              "properties": {
                "summary": {"type": "STRING"},
                "possibleCause": {"type": "ARRAY", "items": {"type": "STRING"}},
                "recommendation": {"type": "ARRAY", "items": {"type": "STRING"}}
              },
              "required": ["summary", "possibleCause", "recommendation"]
            }
            """;

    private final ChatModel chatModel;
    private final ObjectMapper mapper = new ObjectMapper();

    public AIInsightResponse generateMonitorInsight(
            Monitor monitor,
            double uptime,
            double avgLatency,
            int incidents,
            String history) {

        String prompt = """
                You are a Senior Site Reliability Engineer.

                Analyze the following monitor:

                Monitor Name: %s
                URL: %s
                Uptime: %.2f%%
                Average Latency: %.2f ms
                Total Incidents: %d

                Last 100 Checks:
                %s

                Return ONLY valid JSON.

                {
                  "summary": "string",
                  "possibleCause": [
                    "cause 1",
                    "cause 2"
                  ],
                  "recommendation": [
                    "recommendation 1",
                    "recommendation 2"
                  ]
                }

                Rules:
                - summary must be a string.
                - possibleCause must be an array of strings.
                - recommendation must be an array of strings.
                - No markdown.
                - No code blocks.
                - No extra text.
                """
                .formatted(
                        monitor.getName(),
                        monitor.getUrl(),
                        uptime,
                        avgLatency,
                        incidents,
                        history.isBlank()
                                ? "No detailed history available."
                                : history
                );

        String responseText;
        try {
            var options = GoogleGenAiChatOptions.builder()
                    .responseMimeType("application/json")
                    .responseSchema(RESPONSE_SCHEMA)
                    .build();
            var request = new Prompt(prompt, options);
            var response = GEMINI_RETRY.invoke(() -> chatModel.call(request));
            responseText = response == null || response.getResult() == null
                    ? null : response.getResult().getOutput().getText();
        } catch (RuntimeException ex) {
            int code = providerStatus(ex);
            log.warn("Gemini generation failed (HTTP {}, {})", code, ex.getClass().getSimpleName());
            throw switch (code) {
                case 400, 401, 403 -> new ApiRequestException(HttpStatus.BAD_GATEWAY,
                        "The AI service rejected the request. Contact your DevPulse administrator.");
                case 404 -> new ApiRequestException(HttpStatus.BAD_GATEWAY,
                        "The configured Gemini model is unavailable.");
                case 429 -> new ApiRequestException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Gemini quota was reached. Try again later.");
                case 500, 502, 503, 504 -> new ApiRequestException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Gemini is temporarily unavailable. Try again in a few minutes.");
                default -> new ApiRequestException(HttpStatus.BAD_GATEWAY,
                        "Gemini could not generate an insight. Try again later.");
            };
        }

        if (responseText != null && !responseText.isBlank()) {
            try {
                AIInsightResponse response = mapper.readValue(responseText, AIInsightResponse.class);
                if (response != null && response.getSummary() != null && !response.getSummary().isBlank()
                        && response.getPossibleCause() != null && response.getRecommendation() != null) {
                    return response;
                }
            } catch (JsonProcessingException ex) {
                log.warn("Gemini did not return valid insight JSON ({})", ex.getClass().getSimpleName());
            }
        }
        throw new ApiRequestException(HttpStatus.BAD_GATEWAY, "Gemini returned an incomplete or invalid insight.");
    }

    private static int providerStatus(Throwable error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof ApiException providerError) {
                return providerError.code();
            }
        }
        return 0;
    }

    private static boolean isTemporaryProviderFailure(int code) {
        return code == 500 || code == 502 || code == 503 || code == 504;
    }
}
