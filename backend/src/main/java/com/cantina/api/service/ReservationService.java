package com.cantina.api.service;

import com.cantina.api.config.AppProperties;
import com.cantina.api.domain.*;
import com.cantina.api.dto.ReservationDtos.PageResponse;
import com.cantina.api.dto.ReservationDtos.ReservationRequest;
import com.cantina.api.dto.ReservationDtos.ReservationResponse;
import com.cantina.api.exception.BusinessRuleException;
import com.cantina.api.exception.ResourceNotFoundException;
import com.cantina.api.repository.ProductRepository;
import com.cantina.api.repository.ReservationRepository;
import com.cantina.api.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * As regras exibidas no front tambem sao validadas aqui, no servidor.
 * Assim, alterar a tela ou chamar a API diretamente nao permite ignorar os limites.
 */
@Service
public class ReservationService {

    private static final Logger log = LoggerFactory.getLogger(ReservationService.class);

    private final ReservationRepository reservationRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AppProperties properties;

    public ReservationService(ReservationRepository reservationRepository,
                              ProductRepository productRepository,
                              UserRepository userRepository,
                              NotificationService notificationService,
                              AppProperties properties) {
        this.reservationRepository = reservationRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.properties = properties;
    }

    private ZoneId zone() {
        return ZoneId.of(properties.canteen().timezone());
    }

    private ZonedDateTime now() {
        return ZonedDateTime.now(zone());
    }

    // ------------------------------------------------------------ criacao

    /**
     * Cria o carrinho inteiro em UMA transacao: se um item falhar,
     * nenhum e gravado e o estoque nao fica inconsistente.
     */
    @Transactional
    public List<ReservationResponse> create(Long studentId, ReservationRequest request) {
        User student = userRepository.findById(studentId)
            .orElseThrow(() -> new ResourceNotFoundException("Aluno", studentId));

        if (student.isBlocked()) {
            throw new BusinessRuleException(
                "Sua conta esta temporariamente bloqueada por faltas. Procure a cantina.");
        }

        validatePickupWindow(request.pickupTime());
        validateDeadline(request.pickupDate(), now());

        List<Reservation> created = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;

        for (ReservationRequest.Item item : request.items()) {
            Product product = productRepository.findById(item.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Produto", item.productId()));

            if (product.getStatus() != ProductStatus.ACTIVE) {
                throw new BusinessRuleException(product.getName() + " nao esta disponivel no momento.");
            }
            if (product.getQuantity() < item.quantity()) {
                throw new BusinessRuleException(
                    "Estoque insuficiente para " + product.getName()
                        + ". Restam " + product.getQuantity() + " unidade(s).");
            }

            product.setQuantity(product.getQuantity() - item.quantity());
            productRepository.save(product);

            BigDecimal lineTotal = product.getPrice().multiply(BigDecimal.valueOf(item.quantity()));
            total = total.add(lineTotal);

            created.add(reservationRepository.save(Reservation.builder()
                .student(student)
                .product(product)
                .productName(product.getName())
                .quantity(item.quantity())
                .unitPrice(product.getPrice())
                .totalPrice(lineTotal)
                .pickupDate(request.pickupDate())
                .pickupTime(request.pickupTime())
                .status(ReservationStatus.CONFIRMED)
                .build()));
        }

        // ALUNO -> ADMIN: unica direcao automatica de notificacao.
        String summary = created.stream()
            .map(reservation -> reservation.getQuantity() + "x " + reservation.getProductName())
            .collect(java.util.stream.Collectors.joining(", "));

        notificationService.notifyAdmins(
            NotificationType.RESERVATION,
            "Nova reserva de %s: %s para %s as %s. Total: %s".formatted(
                student.getName(), summary, request.pickupDate(), request.pickupTime(), formatBrl(total)),
            student.getId());

        return created.stream().map(this::toResponse).toList();
    }

    // ---------------------------------------------------------- cancelamento

    @Transactional
    public ReservationResponse cancel(Long reservationId, Long studentId) {
        Reservation reservation = reservationRepository.findById(reservationId)
            .orElseThrow(() -> new ResourceNotFoundException("Reserva", reservationId));

        if (!reservation.getStudent().getId().equals(studentId)) {
            // Nao revela que a reserva existe.
            throw new ResourceNotFoundException("Reserva", reservationId);
        }
        if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new BusinessRuleException("Esta reserva nao pode mais ser cancelada.");
        }
        if (!isCancellable(reservation)) {
            throw new BusinessRuleException(
                "O cancelamento so e permitido ate as " + properties.canteen().reservationDeadline()
                    + " do dia da retirada.");
        }

        reservation.setStatus(ReservationStatus.CANCELLED);
        reservationRepository.save(reservation);

        // Devolve o estoque.
        Product product = reservation.getProduct();
        product.setQuantity(product.getQuantity() + reservation.getQuantity());
        productRepository.save(product);

        // ALUNO -> ADMIN. O aluno NAO recebe notificacao: ele acabou de fazer a acao
        // e ja tem a resposta HTTP. Era exatamente aqui que o front vazava o aviso
        // de cancelamento para todos os outros alunos.
        notificationService.notifyAdmins(
            NotificationType.RESERVATION,
            "%s cancelou a reserva de %dx %s (%s)".formatted(
                reservation.getStudent().getName(), reservation.getQuantity(),
                reservation.getProductName(), reservation.getPickupDate()),
            studentId);

        return toResponse(reservation);
    }

    // -------------------------------------------------------- acoes do admin

    @Transactional
    public ReservationResponse markPickedUp(Long reservationId) {
        Reservation reservation = getConfirmed(reservationId);
        reservation.setStatus(ReservationStatus.PICKED_UP);
        return toResponse(reservationRepository.save(reservation));
    }

    /**
     * Marca ausencia. Ao atingir o limite, bloqueia o aluno e dispara o
     * UNICO alerta automatico do admin para o aluno: um CRITICAL individual.
     */
    @Transactional
    public ReservationResponse markNotPickedUp(Long reservationId, Long adminId) {
        Reservation reservation = getConfirmed(reservationId);
        reservation.setStatus(ReservationStatus.NOT_PICKED_UP);
        reservationRepository.save(reservation);

        User student = reservation.getStudent();
        student.setAbsences(student.getAbsences() + 1);

        boolean justBlocked = false;
        if (student.getAbsences() >= properties.canteen().absenceLimit() && !student.isBlocked()) {
            student.setBlocked(true);
            justBlocked = true;
        }
        userRepository.save(student);

        notificationService.notifyAdmins(
            NotificationType.OPERATIONAL,
            "%s nao retirou %s. Total de faltas: %d.".formatted(
                student.getName(), reservation.getProductName(), student.getAbsences()),
            student.getId());

        if (justBlocked) {
            notificationService.sendCriticalAlertToStudent(
                student.getId(),
                "Sua conta foi bloqueada para novas reservas apos %d faltas. Procure a cantina."
                    .formatted(student.getAbsences()),
                adminId);
        }

        return toResponse(reservation);
    }

    /**
     * Job de expiracao: substitui o setTimeout(0) do ProductContext.jsx, que
     * so rodava se o aluno estivesse com a aba aberta. Roda 10 minutos depois
     * do fim da janela de retirada.
     */
    @Transactional
    public int expireOverdueReservations() {
        LocalDate today = now().toLocalDate();
        LocalTime currentTime = now().toLocalTime();

        List<Reservation> candidates =
            reservationRepository.findAllByStatusAndPickupDateLessThanEqual(ReservationStatus.CONFIRMED, today);

        int expired = 0;
        for (Reservation reservation : candidates) {
            boolean overdue = reservation.getPickupDate().isBefore(today)
                || currentTime.isAfter(properties.canteen().pickupEnd());
            if (!overdue) continue;

            reservation.setStatus(ReservationStatus.NOT_PICKED_UP);
            reservationRepository.save(reservation);

            User student = reservation.getStudent();
            student.setAbsences(student.getAbsences() + 1);
            boolean justBlocked = false;
            if (student.getAbsences() >= properties.canteen().absenceLimit() && !student.isBlocked()) {
                student.setBlocked(true);
                justBlocked = true;
            }
            userRepository.save(student);

            notificationService.notifyAdmins(
                NotificationType.OPERATIONAL,
                "Reserva de %s (%s) expirou sem retirada.".formatted(
                    student.getName(), reservation.getProductName()),
                student.getId());

            if (justBlocked) {
                notificationService.sendCriticalAlertToStudent(
                    student.getId(),
                    "Sua conta foi bloqueada para novas reservas apos %d faltas. Procure a cantina."
                        .formatted(student.getAbsences()),
                    null);
            }
            expired++;
        }

        if (expired > 0) {
            log.info("{} reserva(s) expirada(s) automaticamente.", expired);
        }
        return expired;
    }

    // ------------------------------------------------------------- consultas

    @Transactional(readOnly = true)
    public List<ReservationResponse> myReservations(Long studentId) {
        return reservationRepository.findAllByStudentIdOrderByCreatedAtDesc(studentId).stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<ReservationResponse> search(String term, ReservationStatus status, int page, int size) {
        String normalized = term == null ? "" : term.trim().toLowerCase(Locale.ROOT);
        Page<Reservation> result =
            reservationRepository.search(normalized, status, PageRequest.of(page, size));

        return new PageResponse<>(
            result.getContent().stream().map(this::toResponse).toList(),
            result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    // ---------------------------------------------------------------- regras

    void validateDeadline(LocalDate pickupDate, ZonedDateTime current) {
        LocalDate today = current.toLocalDate();

        if (pickupDate.isBefore(today)) {
            throw new BusinessRuleException("A data de retirada nao pode estar no passado.");
        }
        // O limite e inclusivo: exatamente as 14:00 ainda permite reservar.
        if (pickupDate.isEqual(today)
            && current.toLocalTime().isAfter(properties.canteen().reservationDeadline())) {
            throw new BusinessRuleException(
                "As reservas para hoje se encerraram as " + properties.canteen().reservationDeadline() + ".");
        }
    }

    List<LocalTime> pickupSlots() {
        LocalTime start = properties.canteen().pickupStart();
        LocalTime end = properties.canteen().pickupEnd();
        List<LocalTime> slots = new ArrayList<>();

        for (LocalTime slot = start; !slot.isAfter(end); slot = slot.plusMinutes(30)) {
            slots.add(slot);
        }
        return slots;
    }

    void validatePickupWindow(LocalTime pickupTime) {
        List<LocalTime> slots = pickupSlots();
        if (pickupTime == null || !slots.contains(pickupTime)
            || pickupTime.getSecond() != 0 || pickupTime.getNano() != 0) {
            String allowed = slots.stream()
                .map(time -> time.toString().length() == 5 ? time.toString() : time.toString().substring(0, 5))
                .collect(java.util.stream.Collectors.joining(", "));
            throw new BusinessRuleException(
                "Escolha um dos horarios de retirada disponiveis: " + allowed + ".");
        }
    }

    private boolean isCancellable(Reservation reservation) {
        if (reservation.getStatus() != ReservationStatus.CONFIRMED) return false;
        LocalDate today = now().toLocalDate();
        if (reservation.getPickupDate().isBefore(today)) return false;
        if (reservation.getPickupDate().isAfter(today)) return true;
        return !now().toLocalTime().isAfter(properties.canteen().reservationDeadline());
    }

    private Reservation getConfirmed(Long id) {
        Reservation reservation = reservationRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Reserva", id));
        if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new BusinessRuleException("Esta reserva ja foi finalizada.");
        }
        return reservation;
    }

    private ReservationResponse toResponse(Reservation reservation) {
        return ReservationResponse.from(reservation, isCancellable(reservation));
    }

    private String formatBrl(BigDecimal value) {
        return "R$ " + value.setScale(2, java.math.RoundingMode.HALF_UP).toString().replace('.', ',');
    }
}
