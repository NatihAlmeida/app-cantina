package com.cantina.api.exception;

/** Violacao de regra de negocio -> HTTP 409/422. */
public class BusinessRuleException extends RuntimeException {
    public BusinessRuleException(String message) {
        super(message);
    }
}
