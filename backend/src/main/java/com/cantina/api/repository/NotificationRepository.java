package com.cantina.api.repository;

import com.cantina.api.domain.Notification;
import com.cantina.api.domain.NotificationAudience;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /** Caixa do time administrativo: audience = ADMIN, sem destinatario individual. */
    Page<Notification> findAllByAudienceOrderByCreatedAtDesc(NotificationAudience audience, Pageable pageable);

    long countByAudienceAndReadFalse(NotificationAudience audience);

    /** Caixa de um aluno: somente o que foi enderecado a ele. */
    Page<Notification> findAllByAudienceAndRecipientIdOrderByCreatedAtDesc(
        NotificationAudience audience, Long recipientId, Pageable pageable);

    long countByAudienceAndRecipientIdAndReadFalse(NotificationAudience audience, Long recipientId);

    @Modifying
    @Query("update Notification n set n.read = true where n.audience = :audience and n.recipient is null and n.read = false")
    int markAllAdminAsRead(@Param("audience") NotificationAudience audience);

    @Modifying
    @Query("update Notification n set n.read = true where n.recipient.id = :userId and n.read = false")
    int markAllForRecipientAsRead(@Param("userId") Long userId);
}
