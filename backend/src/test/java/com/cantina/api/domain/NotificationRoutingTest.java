package com.cantina.api.domain;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Testes que travam a regra de roteamento no nivel do dominio.
 * Se alguem, no futuro, tentar mandar aviso trivial para aluno,
 * o build quebra antes de chegar em producao.
 */
class NotificationRoutingTest {

    private User student() {
        User user = new User();
        user.setId(1L);
        user.setName("Aluno Teste");
        user.setEmail("aluno@escola.com");
        user.setRole(Role.STUDENT);
        return user;
    }

    @Test
    @DisplayName("Aluno -> Admin: qualquer tipo e permitido, sem destinatario individual")
    void adminAudienceAcceptsAnyType() {
        Notification notification = Notification.builder()
            .message("Nova reserva registrada")
            .type(NotificationType.RESERVATION)
            .audience(NotificationAudience.ADMIN)
            .actor(student())
            .build();

        assertDoesNotThrow(notification::validateRouting);
    }

    @Test
    @DisplayName("Admin -> Aluno: somente CRITICAL passa")
    void studentAudienceOnlyAcceptsCritical() {
        Notification critical = Notification.builder()
            .message("Sua conta foi bloqueada")
            .type(NotificationType.CRITICAL)
            .audience(NotificationAudience.STUDENT)
            .recipient(student())
            .build();

        assertDoesNotThrow(critical::validateRouting);
    }

    @Test
    @DisplayName("Admin -> Aluno: tipo nao critico e rejeitado")
    void studentAudienceRejectsNonCritical() {
        Notification trivial = Notification.builder()
            .message("Novo produto no cardapio!")
            .type(NotificationType.SUCCESS)
            .audience(NotificationAudience.STUDENT)
            .recipient(student())
            .build();

        assertThrows(IllegalStateException.class, trivial::validateRouting);
    }

    @Test
    @DisplayName("Notificacao para aluno sem destinatario individual e rejeitada (o bug do broadcast)")
    void studentAudienceRequiresRecipient() {
        Notification broadcast = Notification.builder()
            .message("Reserva cancelada")
            .type(NotificationType.CRITICAL)
            .audience(NotificationAudience.STUDENT)
            .recipient(null)
            .build();

        assertThrows(IllegalStateException.class, broadcast::validateRouting);
    }

    @Test
    @DisplayName("Notificacao de admin nao pode ter destinatario individual")
    void adminAudienceRejectsRecipient() {
        Notification invalid = Notification.builder()
            .message("Aviso interno")
            .type(NotificationType.OPERATIONAL)
            .audience(NotificationAudience.ADMIN)
            .recipient(student())
            .build();

        assertThrows(IllegalStateException.class, invalid::validateRouting);
    }
}
