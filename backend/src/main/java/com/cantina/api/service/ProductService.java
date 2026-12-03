package com.cantina.api.service;

import com.cantina.api.domain.Product;
import com.cantina.api.domain.ProductStatus;
import com.cantina.api.dto.ProductDtos.ProductRequest;
import com.cantina.api.dto.ProductDtos.ProductResponse;
import com.cantina.api.exception.ResourceNotFoundException;
import com.cantina.api.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    /** Catalogo do aluno: apenas itens ativos. */
    @Transactional(readOnly = true)
    public List<ProductResponse> listActive() {
        return productRepository.findAllActiveWithTags(ProductStatus.ACTIVE).stream()
            .map(ProductResponse::from)
            .toList();
    }

    /** Catalogo do admin: tudo, inclusive inativos. */
    @Transactional(readOnly = true)
    public List<ProductResponse> listAll() {
        return productRepository.findAll().stream()
            .map(ProductResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse findById(Long id) {
        return ProductResponse.from(getEntity(id));
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Product product = Product.builder()
            .name(request.name().trim())
            .description(request.description())
            .ingredients(request.ingredients())
            .price(request.price())
            .category(request.category())
            .imageUrl(request.imageUrl())
            .status(request.status() == null ? ProductStatus.ACTIVE : request.status())
            .quantity(request.quantity())
            .availableAt(request.availableAt())
            .dietaryTags(normalizeTags(request.dietaryTags()))
            .build();

        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = getEntity(id);
        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setIngredients(request.ingredients());
        product.setPrice(request.price());
        product.setCategory(request.category());
        if (!com.cantina.api.util.ProductImageSupport.isReferenceFor(id, request.imageUrl())) {
            product.setImageUrl(request.imageUrl());
        }
        product.setQuantity(request.quantity());
        product.setAvailableAt(request.availableAt());
        if (request.status() != null) {
            product.setStatus(request.status());
        }
        product.getDietaryTags().clear();
        product.getDietaryTags().addAll(normalizeTags(request.dietaryTags()));

        return ProductResponse.from(productRepository.save(product));
    }

    /**
     * Soft delete. Excluir de verdade quebraria o historico de reservas
     * (a FK reservations.product_id). O aluno deixa de ver, o admin mantem o relatorio.
     */
    @Transactional
    public void deactivate(Long id) {
        Product product = getEntity(id);
        product.setStatus(ProductStatus.INACTIVE);
        productRepository.save(product);
    }

    @Transactional
    public ProductResponse updateStatus(Long id, ProductStatus status) {
        Product product = getEntity(id);
        product.setStatus(status);
        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional(readOnly = true)
    public String imageData(Long id) {
        return getEntity(id).getImageUrl();
    }

    Product getEntity(Long id) {
        return productRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Produto", id));
    }

    private Set<String> normalizeTags(Set<String> tags) {
        if (tags == null) return new LinkedHashSet<>();
        return tags.stream()
            .filter(tag -> tag != null && !tag.isBlank())
            .map(tag -> tag.trim().toUpperCase(Locale.ROOT))
            .collect(Collectors.toCollection(LinkedHashSet::new));
    }
}
