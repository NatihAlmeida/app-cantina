package com.cantina.api.repository;

import com.cantina.api.domain.Product;
import com.cantina.api.domain.ProductStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findAllByStatusOrderByNameAsc(ProductStatus status);

    long countByStatus(ProductStatus status);

    @Query("""
        select distinct p from Product p
        left join fetch p.dietaryTags
        where p.status = :status
        order by p.name asc
    """)
    List<Product> findAllActiveWithTags(ProductStatus status);
}
