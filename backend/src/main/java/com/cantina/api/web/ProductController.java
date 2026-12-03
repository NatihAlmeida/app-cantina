package com.cantina.api.web;

import com.cantina.api.domain.ProductStatus;
import com.cantina.api.dto.AuthDtos.MessageResponse;
import com.cantina.api.dto.ProductDtos.ProductRequest;
import com.cantina.api.dto.ProductDtos.ProductResponse;
import com.cantina.api.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/{id}/image")
    public org.springframework.http.ResponseEntity<byte[]> image(
            @PathVariable Long id) {

        String data = productService.imageData(id);

        if (!com.cantina.api.util.ProductImageSupport.isEmbedded(data)) {
            return org.springframework.http.ResponseEntity
                .notFound().build();
        }

        try {
            int separator = data.indexOf(',');
            String mime = data.substring(5, data.indexOf(';'));

            byte[] bytes = java.util.Base64.getDecoder()
                .decode(data.substring(separator + 1));

            return org.springframework.http.ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType
                    .parseMediaType(mime))
                .cacheControl(org.springframework.http.CacheControl
                    .maxAge(java.time.Duration.ofHours(1))
                    .cachePrivate())
                .header("Vary", "Authorization")
                .header("X-Content-Type-Options", "nosniff")
                .body(bytes);

        } catch (IllegalArgumentException ex) {
            return org.springframework.http.ResponseEntity
                .notFound().build();
        }
    }

    /** GET /api/v1/products - cardapio do aluno (somente ativos). */
    @GetMapping
    public List<ProductResponse> listActive() {
        return productService.listActive();
    }

    /** GET /api/v1/products/all - visao do admin (ativos + inativos). */
    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public List<ProductResponse> listAll() {
        return productService.listAll();
    }

    /** GET /api/v1/products/{id} */
    @GetMapping("/{id}")
    public ProductResponse findById(@PathVariable Long id) {
        return productService.findById(id);
    }

    /** POST /api/v1/products - somente ADMIN. */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductResponse create(@Valid @RequestBody ProductRequest request) {
        return productService.create(request);
    }

    /** PUT /api/v1/products/{id} - somente ADMIN. */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductResponse update(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return productService.update(id, request);
    }

    /** PATCH /api/v1/products/{id}/status - ativar/desativar sem abrir o formulario. */
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductResponse updateStatus(@PathVariable Long id, @RequestParam ProductStatus status) {
        return productService.updateStatus(id, status);
    }

    /** DELETE /api/v1/products/{id} - soft delete (preserva o historico de reservas). */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public MessageResponse delete(@PathVariable Long id) {
        productService.deactivate(id);
        return new MessageResponse("Produto removido do cardapio.");
    }
}
