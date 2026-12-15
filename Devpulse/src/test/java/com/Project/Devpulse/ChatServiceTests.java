package com.Project.Devpulse;

import com.Project.Devpulse.Models.Monitoring.Monitor;
import com.Project.Devpulse.Services.ChatService;
import com.google.genai.errors.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ChatServiceTests {

    private final ChatModel model = mock(ChatModel.class);
    private final ChatService service = new ChatService(model);
    private final Monitor monitor = Monitor.builder().name("Example").url("https://example.com").build();

    @Test
    void requestsStructuredOutputAndParsesInsight() {
        when(model.call(any(Prompt.class))).thenAnswer(invocation -> {
            Prompt prompt = invocation.getArgument(0);
            var options = (GoogleGenAiChatOptions) prompt.getOptions();
            assertThat(options.getResponseMimeType()).isEqualTo("application/json");
            assertThat(options.getResponseSchema()).contains("summary", "possibleCause", "recommendation");
            return new ChatResponse(List.of(new Generation(new AssistantMessage("""
                    {"summary":"Endpoint is healthy","possibleCause":[],"recommendation":["Keep monitoring"]}
                    """))));
        });

        var insight = service.generateMonitorInsight(monitor, 100, 40, 0, "");
        assertThat(insight.getSummary()).isEqualTo("Endpoint is healthy");
        assertThat(insight.getRecommendation()).containsExactly("Keep monitoring");
    }

    @Test
    void retriesTemporaryProviderErrorsAndReturnsTheRecoveredInsight() {
        var unavailable = new ApiException(503, "UNAVAILABLE", "temporary provider detail");
        var response = new ChatResponse(List.of(new Generation(new AssistantMessage("""
                {"summary":"Endpoint is healthy","possibleCause":[],"recommendation":[]}
                """))));
        when(model.call(any(Prompt.class))).thenThrow(unavailable).thenReturn(response);

        var insight = service.generateMonitorInsight(monitor, 100, 40, 0, "");

        assertThat(insight.getSummary()).isEqualTo("Endpoint is healthy");
        verify(model, times(2)).call(any(Prompt.class));
    }

    @Test
    void stopsAfterTwoRetriesAndReportsTemporaryUnavailability() {
        var providerError = new ApiException(503, "UNAVAILABLE", "private provider detail");
        when(model.call(any(Prompt.class))).thenThrow(new IllegalStateException(providerError));

        assertThatThrownBy(() -> service.generateMonitorInsight(monitor, 100, 40, 0, ""))
                .isInstanceOfSatisfying(ResponseStatusException.class, ex -> {
                    assertThat(ex.getStatusCode().value()).isEqualTo(503);
                    assertThat(ex.getReason()).contains("temporarily unavailable").doesNotContain("private provider detail");
                });
        verify(model, times(3)).call(any(Prompt.class));
    }

    @Test
    void identifiesQuotaErrorsWithoutExposingProviderResponse() {
        when(model.call(any(Prompt.class))).thenThrow(new ApiException(429, "RESOURCE_EXHAUSTED", "private provider detail"));

        assertThatThrownBy(() -> service.generateMonitorInsight(monitor, 100, 40, 0, ""))
                .isInstanceOfSatisfying(ResponseStatusException.class, ex -> {
                    assertThat(ex.getStatusCode().value()).isEqualTo(503);
                    assertThat(ex.getReason()).contains("quota").doesNotContain("private provider detail");
                });
        verify(model).call(any(Prompt.class));
    }
}
