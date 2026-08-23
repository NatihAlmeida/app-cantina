package com.cantina.api.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(
    name = "notifications",
    indexes = {
        @Index(name = "idx_notifications_audience", columnList = "audience"),
        @Index(name = "idx_notifications_recipient", columnList = "recipient_id"),
        @Index(name = "idx_notifications_created_at", columnList = "created_at")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 500)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NotificationType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NotificationAudience audience;

    /**
     * Destinatario individual. Obrigatorio quando audience = STUDENT.
     * Quando audience = ADMIN fica nulo: a notificacao e do time administrativo,
     * nao de um admin especifico.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_id")
    private User recipient;

    /** Aluno que originou o evento. Usado apenas para exibicao no painel do admin. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_id")
    private User actor;

    @Builder.Default
    @Column(name = "read_flag", nullable = false)
    private boolean read = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        validateRouting();
        this.createdAt = Instant.now();
    }

    @PreUpdate
    void onUpdate() {
        validateRouting();
    }

    /**
     * Ultima linha de defesa da regra de roteamento: mesmo que um servico novo
     * seja escrito no futuro, o banco nunca recebe uma notificacao invalida.
     */
    public void validateRouting() {
        if (audience == NotificationAudience.STUDENT) {
            if (!type.allowedForStudents()) {
                throw new IllegalStateException(
                    "Notificacao para aluno so e permitida com type=CRITICAL (recebido: " + type + ")");
            }
            if (recipient == null) {
                throw new IllegalStateException(
                    "Notificacao com audience=STUDENT exige um destinatario individual (recipient).");
            }
        }
        if (audience == NotificationAudience.ADMIN && recipient != null) {
            throw new IllegalStateException(
                "Notificacao com audience=ADMIN nao deve ter destinatario individual.");
        }
    }
}
