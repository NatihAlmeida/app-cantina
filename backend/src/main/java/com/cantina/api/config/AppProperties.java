package com.cantina.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.LocalTime;
import java.util.List;

/**
 * Configuracao centralizada (prefixo "app" no application.yml).
 * Os horarios da cantina ficam centralizados no application.yml para manter
 * a regra do servidor alinhada com a interface; o limite de ausencias e configuravel.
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
