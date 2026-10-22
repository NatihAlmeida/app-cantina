package com.cantina.api;

import com.cantina.api.dto.AuthDtos.RegisterRequest;
import com.cantina.api.dto.ProductDtos.ProductRequest;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class RequiredFieldsValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void matriculaEhObrigatoriaNoCadastroDoAluno() {
        var request = new RegisterRequest("Nome Teste", "teste@example.com", "", "Senha123");
        assertThat(validator.validate(request))
            .anyMatch(v -> v.getPropertyPath().toString().equals("matricula"));
    }

    @Test
    void camposPrincipaisDoProdutoSaoObrigatorios() {
        var request = new ProductRequest(
            "",
            "",
            null,
            new BigDecimal("0.00"),
            "",
            null,
            null,
            null,
            null,
            null);

        var paths = validator.validate(request).stream()
            .map(v -> v.getPropertyPath().toString())
            .toList();

        assertThat(paths).contains("name", "description", "price", "category", "quantity");
    }
}
