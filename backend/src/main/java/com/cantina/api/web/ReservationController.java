package com.cantina.api.web;

import com.cantina.api.domain.ReservationStatus;
import com.cantina.api.dto.ReservationDtos.PageResponse;
import com.cantina.api.dto.ReservationDtos.ReservationRequest;
import com.cantina.api.dto.ReservationDtos.ReservationResponse;
import com.cantina.api.security.AppUserDetails;
import com.cantina.api.service.ReservationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/reservations")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    /** POST /api/v1/reservations - checkout do carrinho (aluno). */
    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ReservationResponse> create(@AuthenticationPrincipal AppUserDetails principal,
                                            @Valid @RequestBody ReservationRequest request) {
        return reservationService.create(principal.getId(), request);
    }

    /** GET /api/v1/reservations/me - "Minhas Reservas". */
    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    public List<ReservationResponse> myReservations(@AuthenticationPrincipal AppUserDetails principal) {
        return reservationService.myReservations(principal.getId());
    }

    /** DELETE /api/v1/reservations/{id} - cancelamento pelo proprio aluno. */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    public ReservationResponse cancel(@PathVariable Long id,
                                      @AuthenticationPrincipal AppUserDetails principal) {
        return reservationService.cancel(id, principal.getId());
    }

    /** GET /api/v1/reservations - listagem paginada com busca (admin). */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<ReservationResponse> search(
        @RequestParam(required = false, defaultValue = "") String search,
        @RequestParam(required = false) ReservationStatus status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size) {
        return reservationService.search(search, status, page, size);
    }

    /** PATCH /api/v1/reservations/{id}/picked-up */
    @PatchMapping("/{id}/picked-up")
    @PreAuthorize("hasRole('ADMIN')")
    public ReservationResponse markPickedUp(@PathVariable Long id) {
        return reservationService.markPickedUp(id);
    }

    /** PATCH /api/v1/reservations/{id}/not-picked-up - registra falta e pode bloquear. */
    @PatchMapping("/{id}/not-picked-up")
    @PreAuthorize("hasRole('ADMIN')")
    public ReservationResponse markNotPickedUp(@PathVariable Long id,
                                               @AuthenticationPrincipal AppUserDetails principal) {
        return reservationService.markNotPickedUp(id, principal.getId());
    }
}
