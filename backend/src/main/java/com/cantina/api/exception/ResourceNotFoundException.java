package com.cantina.api.exception;

public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String resource, Object id) {
        super(resource + " nao encontrado(a): " + id);
    }

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
