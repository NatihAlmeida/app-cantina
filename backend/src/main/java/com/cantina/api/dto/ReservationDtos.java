package com.cantina.api.dto;

import com.cantina.api.domain.Reservation;
import com.cantina.api.domain.ReservationStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class ReservationDtos {

    private ReservationDtos() {}

    /** O carrinho do aluno vira UMA requisicao com varios itens (operacao atomica). */
    public record ReservationRequest(
        @NotNull(message = "Informe a data de retirada")
        @FutureOrPresent(message = "A data de retirada nao pode estar no passado")
        LocalDate pickupDate,

        @NotNull(message = "Informe o horario de retirada")
        LocalTime pickupTime,

        @NotEmpty(message = "Adicione ao menos um item")
        @Valid List<Item> items
    ) {
        public record Item(
            @NotNull(message = "Informe o produto") Long productId,
            @NotNull @Min(value = 1, message = "A quantidade minima e 1") Integer quantity
        ) {}
    }

    public record ReservationResponse(
        Long id,
        Long productId,
        String productName,
        String productImageUrl,
        int quantity,
        BigDecimal unitPrice,
        BigDecimal totalPrice,
        LocalDate pickupDate,
        LocalTime pickupTime,
        ReservationStatus status,
        boolean cancellable,
        Long studentId,
        String studentName,
        String studentEmail,
        String studentProfilePicture
    ) {
        public static ReservationResponse from(Reservation reservation, boolean cancellable) {
            var student = reservation.getStudent();
            return new ReservationResponse(
                reservation.getId(),
                reservation.getProduct().getId(),
                reservation.getProductName(),
                com.cantina.api.util.ProductImageSupport.reference(reservation.getProduct()),
                reservation.getQuantity(),
                reservation.getUnitPrice(),
                reservation.getTotalPrice(),
                reservation.getPickupDate(),
                reservation.getPickupTime(),
                reservation.getStatus(),
                cancellable,
                student.getId(),
                student.getName(),
                student.getEmail(),
                student.getProfilePicture());
        }
    }

    public record PageResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages
    ) {}

    public record DashboardStats(
        long activeProducts,
        long totalReservations,
        long confirmedReservations,
        long pickedUpReservations,
        long pendingPickups,
        long blockedStudents,
        long totalStudents,
        BigDecimal revenue
    ) {}

    /** Quantidade efetivamente vendida (reservas marcadas como retiradas) por produto. */
    public record ProductSalesReportItem(
        Long productId,
        String productName,
        long quantitySold,
        BigDecimal revenue
    ) {}
}
