package com.cantina.api.repository;

import com.cantina.api.domain.Reservation;
import com.cantina.api.domain.ReservationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    interface ProductSalesProjection {
        Long getProductId();
        String getProductName();
        Long getQuantitySold();
        BigDecimal getRevenue();
    }

    List<Reservation> findAllByStudentIdOrderByCreatedAtDesc(Long studentId);

    long countByStatus(ReservationStatus status);

    List<Reservation> findAllByStatusAndPickupDateLessThanEqual(ReservationStatus status, LocalDate date);

    @Query("""
        select r from Reservation r
        join fetch r.student s
        where (:status is null or r.status = :status)
          and (
            :term = '' or
            lower(r.productName) like concat('%', :term, '%') or
            lower(s.name) like concat('%', :term, '%') or
            lower(s.email) like concat('%', :term, '%')
          )
        order by r.createdAt desc
    """)
    Page<Reservation> search(@Param("term") String term,
                             @Param("status") ReservationStatus status,
                             Pageable pageable);

    @Query("""
        select coalesce(sum(r.totalPrice), 0) from Reservation r
        where r.status = com.cantina.api.domain.ReservationStatus.PICKED_UP
    """)
    BigDecimal totalRevenue();

    @Query("""
        select r.product.id as productId,
               r.product.name as productName,
               sum(r.quantity) as quantitySold,
               sum(r.totalPrice) as revenue
        from Reservation r
        where r.status = com.cantina.api.domain.ReservationStatus.PICKED_UP
        group by r.product.id, r.product.name
        order by sum(r.quantity) desc, r.product.name asc
    """)
    List<ProductSalesProjection> salesByProduct();
}
