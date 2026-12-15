package com.Project.Devpulse.Exceptions;

import com.Project.Devpulse.DTOs.ErrorResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.dao.TransientDataAccessResourceException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.servlet.HandlerMapping;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    ResponseEntity<ErrorResponse> notFound(ResourceNotFoundException ex) {
        return error(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(BadRequestException.class)
    ResponseEntity<ErrorResponse> badRequest(BadRequestException ex) {
        return error(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(UnauthorizedException.class)
    ResponseEntity<ErrorResponse> unauthorized(UnauthorizedException ex) {
        return error(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    @ExceptionHandler(AuthenticationException.class)
    ResponseEntity<ErrorResponse> authenticationRequired() {
        return error(HttpStatus.UNAUTHORIZED, "Please sign in to continue.");
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ErrorResponse> accessDenied() {
        return error(HttpStatus.FORBIDDEN, "You do not have permission to do that.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ErrorResponse> conflict(DataIntegrityViolationException ex, WebRequest request) {
        log.warn("Data conflict on {} ({})", route(request), ex.getClass().getSimpleName());
        return error(HttpStatus.CONFLICT, "This change conflicts with existing data.");
    }

    @ExceptionHandler({CannotCreateTransactionException.class, DataAccessResourceFailureException.class,
            TransientDataAccessResourceException.class, QueryTimeoutException.class})
    ResponseEntity<ErrorResponse> databaseUnavailable(Exception ex, WebRequest request) {
        log.warn("Database operation unavailable on {} ({})", route(request), ex.getClass().getSimpleName());
        return error(HttpStatus.SERVICE_UNAVAILABLE, "The service is temporarily unavailable. Please try again shortly.");
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        Map<String, String> fields = new LinkedHashMap<>();
        if (ex instanceof MethodArgumentNotValidException validation) {
            validation.getBindingResult().getFieldErrors().forEach(field ->
                    fields.putIfAbsent(field.getField(), field.getDefaultMessage() == null
                            ? "Invalid value." : field.getDefaultMessage()));
        }
        String message = ex instanceof ApiRequestException expected ? expected.getReason() : switch (status.value()) {
            case 400 -> fields.isEmpty() ? "Check the request and try again." : "Check the submitted fields and try again.";
            case 404 -> "The requested resource was not found.";
            case 405 -> "This action is not supported for that resource.";
            case 413 -> "The request is too large.";
            case 415 -> "The request uses an unsupported format.";
            case 503 -> "The service is temporarily unavailable. Please try again shortly.";
            default -> status.is5xxServerError() ? "Something went wrong. Please try again." : "The request could not be completed.";
        };
        if (status.is5xxServerError() && !(ex instanceof ApiRequestException)) {
            log.warn("HTTP {} on {} ({})", status.value(), route(request), ex.getClass().getSimpleName());
        }
        return super.handleExceptionInternal(ex, ErrorResponse.of(status, message, fields), headers, status, request);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ErrorResponse> unexpected(Exception ex, WebRequest request) {
        var frames = ex.getStackTrace();
        log.error("Unexpected API error on {} ({} at {})", route(request), ex.getClass().getSimpleName(),
                frames.length == 0 ? "unknown" : frames[0]);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong. Please try again.");
    }

    private ResponseEntity<ErrorResponse> error(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(ErrorResponse.of(status, message, Map.of()));
    }

    private String route(WebRequest request) {
        Object pattern = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE, WebRequest.SCOPE_REQUEST);
        String method = request instanceof ServletWebRequest servlet ? servlet.getRequest().getMethod() : "request";
        return method + " " + (pattern == null ? "(before routing)" : pattern);
    }
}
