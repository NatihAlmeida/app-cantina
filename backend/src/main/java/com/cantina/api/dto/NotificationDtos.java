package com.cantina.api.dto;

import com.cantina.api.domain.Notification;
import com.cantina.api.domain.NotificationAudience;
import com.cantina.api.domain.NotificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class NotificationDtos {

    private NotificationDtos() {}

    /**
     * Unico canal pelo qual o admin fala com o aluno.
     * Nao existe campo "type": o back-end forca CRITICAL. Nao existe
     * campo "audience": e sempre STUDENT. O front nao consegue burlar a regra.
     */
    public record CriticalAlertRequest(
        @NotNull(message = "Informe o aluno destinatario") Long studentId,
        @NotBlank(message = "Informe a mensagem") @Size(max = 500) String message
    ) {}

    public record NotificationResponse(
        Long id,
        String message,
        NotificationType type,
        NotificationAudience audience,
        boolean read,
        Instant createdAt,
        Long actorId,
        String actorName
    ) {
        public static NotificationResponse from(Notification notification) {
            var actor = notification.getActor();
            return new NotificationResponse(
                notification.getId(),
                notification.getMessage(),
                notification.getType(),
                notification.getAudience(),
                notification.isRead(),
                notification.getCreatedAt(),
                actor == null ? null : actor.getId(),
                actor == null ? null : actor.getName());
        }
    }

    public record NotificationFeed(
        List<NotificationResponse> content,
        long unreadCount,
        int page,
        int totalPages
    ) {}

    public record StreamTicketResponse(String ticket, long expiresInSeconds) {}
}
