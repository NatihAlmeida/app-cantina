package com.cantina.api.service;

import com.cantina.api.domain.*;
import com.cantina.api.dto.NotificationDtos.NotificationFeed;
import com.cantina.api.dto.NotificationDtos.NotificationResponse;
import com.cantina.api.exception.ResourceNotFoundException;
import com.cantina.api.repository.NotificationRepository;
import com.cantina.api.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * PONTO UNICO de criacao de notificacao. Nenhum outro servico instancia
 * Notification diretamente. As duas unicas portas de saida sao:
 *
 *   notifyAdmins(...)              -> Aluno/Sistema  ->  Admin   (qualquer tipo)
 *   sendCriticalAlertToStudent(...)->      Admin     ->  Aluno   (somente CRITICAL, individual)
 *
 * Nao existe metodo capaz de criar notificacao "para todos os alunos".
 * Essa ausencia e proposital: era exatamente o bug do front-end atual
 * (ReservationList.jsx chamava addNotification sem userId e o aviso de
 * cancelamento de um aluno aparecia para todos os outros).
 */
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationStreamService streamService;

    public NotificationService(NotificationRepository notificationRepository,
                              UserRepository userRepository,
                              NotificationStreamService streamService) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.streamService = streamService;
    }

    // ---------------------------------------------------------------- escrita

    /** Aluno -> Admin. Chamado por reserva criada, cancelada, ausencia, etc. */
    @Transactional
    public NotificationResponse notifyAdmins(NotificationType type, String message, Long actorId) {
        Notification notification = Notification.builder()
            .message(message)
            .type(type)
            .audience(NotificationAudience.ADMIN)
            .actor(actorId == null ? null : userRepository.getReferenceById(actorId))
            .recipient(null)
            .build();

        Notification saved = notificationRepository.save(notification);
        NotificationResponse payload = NotificationResponse.from(saved);
        streamService.broadcastToAdmins(payload);
        return payload;
    }

    /**
     * Admin -> Aluno. O tipo e forcado para CRITICAL e o destinatario e
     * obrigatorio: e impossivel usar este metodo para mandar aviso trivial.
     */
    @Transactional
    public NotificationResponse sendCriticalAlertToStudent(Long studentId, String message, Long actorId) {
        User student = userRepository.findById(studentId)
            .orElseThrow(() -> new ResourceNotFoundException("Aluno", studentId));

        if (student.getRole() != Role.STUDENT) {
            throw new IllegalStateException("Alertas criticos so podem ser enviados a alunos.");
        }

        Notification notification = Notification.builder()
            .message(message)
            .type(NotificationType.CRITICAL)   // forcado
            .audience(NotificationAudience.STUDENT)
            .recipient(student)
            .actor(actorId == null ? null : userRepository.getReferenceById(actorId))
            .build();

        Notification saved = notificationRepository.save(notification);
        NotificationResponse payload = NotificationResponse.from(saved);
        streamService.sendToUser(student.getId(), payload);
        return payload;
    }

    // ---------------------------------------------------------------- leitura

    /**
     * Feed do usuario logado. A consulta ja e escrita de forma excludente:
     * admin le a caixa ADMIN, aluno le apenas o que tem recipient = ele.
     * Nao ha caminho de codigo que devolva as duas coisas.
     */
    @Transactional(readOnly = true)
    public NotificationFeed feedFor(Long userId, int page, int size) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));
        var pageable = PageRequest.of(page, size);

        Page<Notification> result;
        long unread;

        if (user.getRole() == Role.ADMIN) {
            result = notificationRepository.findAllByAudienceOrderByCreatedAtDesc(
                NotificationAudience.ADMIN, pageable);
            unread = notificationRepository.countByAudienceAndReadFalse(NotificationAudience.ADMIN);
        } else {
            result = notificationRepository.findAllByAudienceAndRecipientIdOrderByCreatedAtDesc(
                NotificationAudience.STUDENT, user.getId(), pageable);
            unread = notificationRepository.countByAudienceAndRecipientIdAndReadFalse(
                NotificationAudience.STUDENT, user.getId());
        }

        List<NotificationResponse> content = result.getContent().stream()
            .map(NotificationResponse::from)
            .toList();

        return new NotificationFeed(content, unread, result.getNumber(), result.getTotalPages());
    }

    @Transactional
    public void markAsRead(Long notificationId, Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));
        Notification notification = notificationRepository.findById(notificationId)
            .orElseThrow(() -> new ResourceNotFoundException("Notificacao", notificationId));

        if (!canAccess(notification, user)) {
            throw new ResourceNotFoundException("Notificacao", notificationId);
        }

        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));
        if (user.getRole() == Role.ADMIN) {
            notificationRepository.markAllAdminAsRead(NotificationAudience.ADMIN);
        } else {
            notificationRepository.markAllForRecipientAsRead(user.getId());
        }
    }

    @Transactional
    public void delete(Long notificationId, Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("Usuario", userId));
        Notification notification = notificationRepository.findById(notificationId)
            .orElseThrow(() -> new ResourceNotFoundException("Notificacao", notificationId));

        if (!canAccess(notification, user)) {
            throw new ResourceNotFoundException("Notificacao", notificationId);
        }

        notificationRepository.delete(notification);
    }

    /**
     * Autorizacao por objeto: impede que um aluno leia/apague uma notificacao
     * do admin so por adivinhar o id na URL.
     */
    private boolean canAccess(Notification notification, User user) {
        if (user.getRole() == Role.ADMIN) {
            return notification.getAudience() == NotificationAudience.ADMIN;
        }
        return notification.getAudience() == NotificationAudience.STUDENT
            && notification.getRecipient() != null
            && notification.getRecipient().getId().equals(user.getId());
    }
}
