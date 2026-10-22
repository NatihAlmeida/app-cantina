package com.cantina.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.LocalTime;
import java.util.List;

/**
 * Configuracao centralizada (prefixo "app" no application.yml).
 * Nenhuma regra de negocio fica hardcoded no codigo: horario limite,
 * janela de retirada e limite de ausencias sao parametrizaveis por ambiente.
 */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Cors cors, Mail mail, Canteen canteen, Seed seed) {

    public record Jwt(
        String secret,
        long accessTokenMinutes,
        long refreshTokenDays,
        long streamTicketSeconds,
        String issuer
    ) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Mail(
        String from,
        String fromName,
        String resetPasswordUrl,
        long resetTokenMinutes,
        boolean enabled,
        boolean testConnectionOnStartup
    ) {}

    public record Canteen(
        LocalTime reservationDeadline,
        LocalTime pickupStart,
        LocalTime pickupEnd,
        int absenceLimit,
        String timezone
    ) {}

    public record Seed(Admin admin) {
        public record Admin(
            boolean enabled,
            String name,
            String email,
            String matricula,
            String password
        ) {}
    }
}
