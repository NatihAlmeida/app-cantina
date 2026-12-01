package com.cantina.api.repository;

import java.time.LocalDate;
import java.util.List;

/** Consulta de relatório com filtros opcionais adicionados dinamicamente. */
public interface ReservationSalesRepository {
    List<ReservationRepository.ProductSalesProjection> salesByProduct(
        LocalDate startDate, LocalDate endDate, Long productId);
}
