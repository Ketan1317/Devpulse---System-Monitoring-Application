package com.Project.Devpulse.Exceptions;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** An HTTP error with a message written for the client. */
public class ApiRequestException extends ResponseStatusException {
    public ApiRequestException(HttpStatus status, String message) {
        super(status, message);
    }
}
