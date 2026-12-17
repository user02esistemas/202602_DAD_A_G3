package com.perunec.backend.exception;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(
            MethodArgumentNotValidException.class
    )
    @ResponseStatus(
            HttpStatus.BAD_REQUEST
    )
    public Map<String, String> handleValidation(
            MethodArgumentNotValidException ex
    ) {
        System.err.println("--- ERROR DE VALIDACIÓN DETECTADO ---");
        Map<String, String> errors =
                new HashMap<>();

        ex.getBindingResult()
                .getFieldErrors()
                .forEach(error -> {
                        System.err.println("Campo: " + error.getField() + " - Mensaje: " + error.getDefaultMessage());
                        errors.put(
                                error.getField(),
                                error.getDefaultMessage()
                        );
                });
        System.err.println("-------------------------------------");
        return errors;
    }

    @ExceptionHandler(
            AccessDeniedException.class
    )
    @ResponseStatus(
            HttpStatus.FORBIDDEN
    )
    public Map<String, String> handleAccessDenied(
            AccessDeniedException ex
    ) {
        Map<String, String> error = new HashMap<>();
        error.put("message", ex.getMessage());
        return error;
    }

    @ExceptionHandler(
            RuntimeException.class
    )
    @ResponseStatus(
            HttpStatus.BAD_REQUEST
    )
    public Map<String, String> handleRuntime(
            RuntimeException ex
    ) {

        Map<String, String> error =
                new HashMap<>();

        error.put(
                "message",
                ex.getMessage()
        );

        return error;
    }
}