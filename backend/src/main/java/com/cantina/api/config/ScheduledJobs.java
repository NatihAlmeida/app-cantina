package com.cantina.api.config;

import com.cantina.api.repository.PasswordResetTokenRepository;
import com.cantina.api.repository.RefreshTokenRepository;
import com.cantina.api.service.ReservationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Component
public class ScheduledJobs {

    private static final Logger log = LoggerFactory.getLogger(ScheduledJobs.class);

    private final ReservationService reservationService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository resetTokenRepository;

    public ScheduledJobs(ReservationService reservationService,
                         RefreshTokenRepository refreshTokenRepository,
                         PasswordResetTokenRepository resetTokenRepository) {
        this.reservationService = reservationService;
        this.refreshTokenRepository = refreshTokenRepository;
        this.resetTokenRepository = resetTokenRepository;
    }

    /** 21:40 todo dia: 10 minutos apos o fim da janela de retirada. */
    @Scheduled(cron = "0 40 21 * * *", zone = "America/Sao_Paulo")
    public void expireReservations() {
        reservationService.expireOverdueReservations();
    }

    /** Limpeza diaria de tokens vencidos. */
    @Scheduled(cron = "0 0 3 * * *", zone = "America/Sao_Paulo")
    @Transactional
    public void cleanupTokens() {
        Instant now = Instant.now();
        int refresh = refreshTokenRepository.deleteExpired(now);
        int reset = resetTokenRepository.deleteExpired(now);
        log.info("Limpeza de tokens: {} refresh, {} reset removidos.", refresh, reset);
    }
}
