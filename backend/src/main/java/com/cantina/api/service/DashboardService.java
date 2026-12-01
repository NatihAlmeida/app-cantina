package com.cantina.api.service;

import com.cantina.api.domain.ProductStatus;
import com.cantina.api.domain.ReservationStatus;
import com.cantina.api.domain.Role;
import com.cantina.api.dto.ReservationDtos.DashboardStats;
import com.cantina.api.dto.ReservationDtos.ProductSalesReportItem;
import com.cantina.api.exception.BusinessRuleException;
import com.cantina.api.repository.ProductRepository;
import com.cantina.api.repository.ReservationRepository;
import com.cantina.api.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Metricas e relatorios administrativos calculados diretamente no banco,
 * incluindo filtros opcionais por data de retirada e produto.
 */
@Service
public class DashboardService {

    private final ProductRepository productRepository;
    private final ReservationRepository reservationRepository;
    private final UserRepository userRepository;

    public DashboardService(ProductRepository productRepository,
                            ReservationRepository reservationRepository,
                            UserRepository userRepository) {
        this.productRepository = productRepository;
        this.reservationRepository = reservationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStats stats() {
        long confirmed = reservationRepository.countByStatus(ReservationStatus.CONFIRMED);
        BigDecimal revenue = reservationRepository.totalRevenue();

        return new DashboardStats(
            productRepository.countByStatus(ProductStatus.ACTIVE),
            reservationRepository.count(),
            confirmed,
            reservationRepository.countByStatus(ReservationStatus.PICKED_UP),
            confirmed,
            userRepository.countByRoleAndBlockedTrue(Role.STUDENT),
            userRepository.countByRole(Role.STUDENT),
            revenue == null ? BigDecimal.ZERO : revenue);
    }

    @Transactional(readOnly = true)
    public List<ProductSalesReportItem> salesByProduct() {
        return salesByProduct(null, null, null);
    }

    @Transactional(readOnly = true)
    public List<ProductSalesReportItem> salesByProduct(
        LocalDate startDate,
        LocalDate endDate,
        Long productId
    ) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new BusinessRuleException("A data inicial nao pode ser posterior a data final.");
        }

        return reservationRepository.salesByProduct(startDate, endDate, productId).stream()
            .map(item -> new ProductSalesReportItem(
                item.getProductId(),
                item.getProductName(),
                item.getQuantitySold() == null ? 0L : item.getQuantitySold(),
                item.getRevenue() == null ? BigDecimal.ZERO : item.getRevenue()))
            .toList();
    }
}
