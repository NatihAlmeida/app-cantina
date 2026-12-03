package com.cantina.api.dto;

import com.cantina.api.domain.Product;
import com.cantina.api.domain.ProductStatus;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.LinkedHashSet;
import java.util.Set;

public final class ProductDtos {

    private ProductDtos() {}

    public record ProductRequest(
        @NotBlank(message = "Informe o nome do produto")
        @Size(max = 120) String name,

        @NotBlank(message = "Informe a descricao")
        @Size(max = 500) String description,
        @Size(max = 1000) String ingredients,

        @NotNull(message = "Informe o preco")
        @DecimalMin(value = "0.0", inclusive = false, message = "O preco deve ser maior que zero")
        @Digits(integer = 8, fraction = 2)
        BigDecimal price,

        @NotBlank(message = "Informe a categoria")
        @Size(max = 60) String category,
        String imageUrl,

        ProductStatus status,

        @NotNull(message = "Informe a quantidade em estoque")
        @Min(value = 0, message = "A quantidade nao pode ser negativa")
        Integer quantity,

        LocalTime availableAt,
        Set<String> dietaryTags
    ) {}

    public record ProductResponse(
        Long id,
        String name,
        String description,
        String ingredients,
        BigDecimal price,
        String category,
        String imageUrl,
        ProductStatus status,
        int quantity,
        boolean available,
        LocalTime availableAt,
        Set<String> dietaryTags
    ) {
        public static ProductResponse from(Product product) {
            return new ProductResponse(
                product.getId(), product.getName(), product.getDescription(), product.getIngredients(),
                product.getPrice(), product.getCategory(), com.cantina.api.util.ProductImageSupport.reference(product), product.getStatus(),
                product.getQuantity(), product.isAvailable(), product.getAvailableAt(),
                new LinkedHashSet<>(product.getDietaryTags()));
        }
    }
}
