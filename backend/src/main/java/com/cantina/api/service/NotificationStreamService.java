package com.cantina.api.service;

import com.cantina.api.domain.Role;
import com.cantina.api.dto.NotificationDtos.NotificationResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Registro de conexoes SSE abertas.
 *
 * Escolhemos SSE em vez de WebSocket porque o trafego e unidirecional
 * (servidor -> cliente), reaproveita HTTP/1.1 sem handshake extra, reconecta
 * sozinho no navegador e atravessa proxies sem configuracao adicional.
 *
 * A separacao de publico acontece AQUI tambem, nao so na consulta:
 * um evento de admin nunca e escrito no emitter de um aluno.
 */
@Service
public class NotificationStreamService {

    private static final Logger log = LoggerFactory.getLogger(NotificationStreamService.class);
    private static final long TIMEOUT_MS = 30 * 60 * 1000L;

    private final List<Subscriber> subscribers = new CopyOnWriteArrayList<>();

    private record Subscriber(Long userId, Role role, SseEmitter emitter) {}

    public SseEmitter subscribe(Long userId, Role role) {
        SseEmitter emitter = new SseEmitter(TIMEOUT_MS);
        Subscriber subscriber = new Subscriber(userId, role, emitter);
        subscribers.add(subscriber);

        emitter.onCompletion(() -> subscribers.remove(subscriber));
        emitter.onTimeout(() -> {
            subscribers.remove(subscriber);
            emitter.complete();
        });
        emitter.onError(throwable -> subscribers.remove(subscriber));

        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"));
        } catch (IOException ex) {
            subscribers.remove(subscriber);
            emitter.completeWithError(ex);
        }

        log.debug("SSE conectado: userId={} role={} (total={})", userId, role, subscribers.size());
        return emitter;
    }

    /** Envia para todos os administradores conectados. */
    public void broadcastToAdmins(NotificationResponse payload) {
        subscribers.stream()
            .filter(subscriber -> subscriber.role() == Role.ADMIN)
            .forEach(subscriber -> send(subscriber, payload));
    }

    /** Envia para um aluno especifico. Nunca para "todos os alunos". */
    public void sendToUser(Long userId, NotificationResponse payload) {
        subscribers.stream()
            .filter(subscriber -> subscriber.userId().equals(userId))
            .forEach(subscriber -> send(subscriber, payload));
    }

    private void send(Subscriber subscriber, NotificationResponse payload) {
        try {
            subscriber.emitter().send(SseEmitter.event().name("notification").data(payload));
        } catch (IOException | IllegalStateException ex) {
            subscribers.remove(subscriber);
            subscriber.emitter().complete();
        }
    }

    /** Heartbeat: mantem a conexao viva atras de proxies com timeout curto. */
    @Scheduled(fixedRate = 25_000)
    public void heartbeat() {
        subscribers.forEach(subscriber -> {
            try {
                subscriber.emitter().send(SseEmitter.event().comment("ping"));
            } catch (IOException | IllegalStateException ex) {
                subscribers.remove(subscriber);
            }
        });
    }

    public int activeConnections() {
        return subscribers.size();
    }
}
