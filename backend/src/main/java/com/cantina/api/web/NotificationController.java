package com.cantina.api.web;

import com.cantina.api.dto.AuthDtos.MessageResponse;
import com.cantina.api.dto.NotificationDtos.*;
import com.cantina.api.security.AppUserDetails;
import com.cantina.api.security.JwtService;
import com.cantina.api.service.NotificationService;
import com.cantina.api.service.NotificationStreamService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final NotificationStreamService streamService;
    private final JwtService jwtService;

    public NotificationController(NotificationService notificationService,
                                  NotificationStreamService streamService,
                                  JwtService jwtService) {
        this.notificationService = notificationService;
        this.streamService = streamService;
        this.jwtService = jwtService;
    }

    /**
     * GET /api/v1/notifications
     * O feed e resolvido pelo papel do TOKEN, nao por parametro da requisicao.
     * Nao existe query string capaz de fazer um aluno ler a caixa do admin.
     */
    @GetMapping
    public NotificationFeed feed(@AuthenticationPrincipal AppUserDetails principal,
                                 @RequestParam(defaultValue = "0") int page,
                                 @RequestParam(defaultValue = "20") int size) {
        return notificationService.feedFor(principal.getId(), page, size);
    }

    /** PATCH /api/v1/notifications/{id}/read */
    @PatchMapping("/{id}/read")
    public MessageResponse markAsRead(@PathVariable Long id,
                                      @AuthenticationPrincipal AppUserDetails principal) {
        notificationService.markAsRead(id, principal.getId());
        return new MessageResponse("Notificacao marcada como lida.");
    }

    /** PATCH /api/v1/notifications/read-all */
    @PatchMapping("/read-all")
    public MessageResponse markAllAsRead(@AuthenticationPrincipal AppUserDetails principal) {
        notificationService.markAllAsRead(principal.getId());
        return new MessageResponse("Todas as notificacoes foram marcadas como lidas.");
    }

    /** DELETE /api/v1/notifications/{id} */
    @DeleteMapping("/{id}")
    public MessageResponse delete(@PathVariable Long id,
                                  @AuthenticationPrincipal AppUserDetails principal) {
        notificationService.delete(id, principal.getId());
        return new MessageResponse("Notificacao removida.");
    }

    /**
     * POST /api/v1/notifications/critical
     * UNICO endpoint que envia notificacao do admin para o aluno.
     * O tipo e forcado para CRITICAL no servico e o destinatario e individual.
     */
    @PostMapping("/critical")
    @PreAuthorize("hasRole('ADMIN')")
    public NotificationResponse sendCriticalAlert(@AuthenticationPrincipal AppUserDetails principal,
                                                  @Valid @RequestBody CriticalAlertRequest request) {
        return notificationService.sendCriticalAlertToStudent(
            request.studentId(), request.message(), principal.getId());
    }

    /**
     * GET /api/v1/notifications/stream-ticket
     * O EventSource do navegador nao envia header Authorization, entao o front
     * pede este ticket (valido por 60s) antes de abrir a conexao SSE.
     */
    @GetMapping("/stream-ticket")
    public StreamTicketResponse streamTicket(@AuthenticationPrincipal AppUserDetails principal) {
        return new StreamTicketResponse(jwtService.generateStreamTicket(principal.getUser()), 60);
    }

    /**
     * GET /api/v1/notifications/stream?ticket=...
     * Canal SSE em tempo real. O registro ja separa admin de aluno:
     * eventos administrativos nunca sao escritos no emitter de um aluno.
     */
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@AuthenticationPrincipal AppUserDetails principal) {
        return streamService.subscribe(principal.getId(), principal.getUser().getRole());
    }
}
