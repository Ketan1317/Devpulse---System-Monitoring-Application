package com.Project.Devpulse.DTOs;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

import java.time.Instant;
import java.util.Map;

public record ErrorResponse(
        String message,
        int status,
        String error,
        Instant timestamp,
        @JsonInclude(JsonInclude.Include.NON_EMPTY) Map<String, String> fieldErrors
) {
    public static ErrorResponse of(HttpStatusCode status, String message, Map<String, String> fieldErrors) {
        HttpStatus knownStatus = HttpStatus.resolve(status.value());
        String error = knownStatus == null ? "Request failed" : knownStatus.getReasonPhrase();
        return new ErrorResponse(message, status.value(), error, Instant.now(), fieldErrors);
    }
}
