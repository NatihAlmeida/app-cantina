package com.cantina.api.repository;

import com.cantina.api.domain.Reservation;
import com.cantina.api.domain.ReservationStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Tuple;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Adiciona ao SQL somente os filtros efetivamente informados. Isso evita falhas
 * de inferência de tipo do PostgreSQL com parâmetros nulos em expressões JPQL.
 */
@Repository
public class ReservationSalesRepositoryImpl implements ReservationSalesRepository {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public List<ReservationRepository.ProductSalesProjection> salesByProduct(
            LocalDate startDate, LocalDate endDate, Long productId) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Tuple> query = cb.createTupleQuery();
        Root<Reservation> reservation = query.from(Reservation.class);
        Join<Reservation, ?> product = reservation.join("product");

        Expression<Long> productIdExpression = product.get("id").as(Long.class);
        Expression<String> productNameExpression = reservation.get("productName");
        Expression<Long> quantityExpression = cb.sumAsLong(reservation.<Integer>get("quantity"));
        Expression<BigDecimal> revenueExpression = cb.sum(reservation.<BigDecimal>get("totalPrice"));

        List<Predicate> predicates = new ArrayList<>();
        predicates.add(cb.equal(reservation.get("status"), ReservationStatus.PICKED_UP));
        if (startDate != null) {
            predicates.add(cb.greaterThanOrEqualTo(reservation.<LocalDate>get("pickupDate"), startDate));
        }
        if (endDate != null) {
            predicates.add(cb.lessThanOrEqualTo(reservation.<LocalDate>get("pickupDate"), endDate));
        }
        if (productId != null) {
            predicates.add(cb.equal(product.get("id"), productId));
        }

        query.multiselect(
                productIdExpression.alias("productId"),
                productNameExpression.alias("productName"),
                quantityExpression.alias("quantitySold"),
                revenueExpression.alias("revenue"))
            .where(predicates.toArray(new Predicate[0]))
            .groupBy(productIdExpression, productNameExpression)
            .orderBy(cb.desc(quantityExpression), cb.asc(productNameExpression));

        return entityManager.createQuery(query).getResultList().stream()
            .map(tuple -> (ReservationRepository.ProductSalesProjection) new SalesProjection(
                tuple.get("productId", Long.class),
                tuple.get("productName", String.class),
                tuple.get("quantitySold", Long.class),
                tuple.get("revenue", BigDecimal.class)))
            .toList();
    }

    private record SalesProjection(
            Long productId, String productName, Long quantitySold, BigDecimal revenue)
            implements ReservationRepository.ProductSalesProjection {
        @Override public Long getProductId() { return productId; }
        @Override public String getProductName() { return productName; }
        @Override public Long getQuantitySold() { return quantitySold; }
        @Override public BigDecimal getRevenue() { return revenue; }
    }
}
