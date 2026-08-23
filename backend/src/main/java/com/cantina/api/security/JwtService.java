package com.cantina.api.security;

import com.cantina.api.config.AppProperties;
import com.cantina.api.domain.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

@Service
public class JwtService {

    public static final String TOKEN_TYPE_CLAIM = "typ";
    public static final String TYPE_ACCESS = "access";
    public static final String TYPE_STREAM = "stream";

    private final AppProperties properties;
    private final SecretKey key;

    public JwtService(AppProperties properties) {
        this.properties = properties;
        this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(properties.jwt().secret()));
    }

    public String generateAccessToken(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
            .issuer(properties.jwt().issuer())
            .subject(String.valueOf(user.getId()))
            .claim(TOKEN_TYPE_CLAIM, TYPE_ACCESS)
            .claim("role", user.getRole().name())
            .claim("name", user.getName())
            .claim("email", user.getEmail())
            .issuedAt(Date.from(now))
            .expiration(Date.from(now.plus(properties.jwt().accessTokenMinutes(), ChronoUnit.MINUTES)))
            .signWith(key)
            .compact();
    }

    /**
     * Ticket curto para o EventSource do SSE. O EventSource do navegador nao
     * permite header Authorization, entao o front pede um ticket de 60s e o
     * envia na query string. Um vazamento de URL expira quase imediatamente
     * e o ticket nao serve para chamar nenhum outro endpoint.
     */
    public String generateStreamTicket(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
            .issuer(properties.jwt().issuer())
            .subject(String.valueOf(user.getId()))
            .claim(TOKEN_TYPE_CLAIM, TYPE_STREAM)
            .claim("role", user.getRole().name())
            .issuedAt(Date.from(now))
            .expiration(Date.from(now.plus(properties.jwt().streamTicketSeconds(), ChronoUnit.SECONDS)))
            .signWith(key)
            .compact();
    }

    public Claims parse(String token) {
        return Jwts.parser()
            .verifyWith(key)
            .requireIssuer(properties.jwt().issuer())
            .build()
            .parseSignedClaims(token)
            .getPayload();
    }

    public Long extractUserId(Claims claims) {
        return Long.valueOf(claims.getSubject());
    }

    public boolean isType(Claims claims, String expectedType) {
        return expectedType.equals(claims.get(TOKEN_TYPE_CLAIM, String.class));
    }

    public long accessTokenExpiresInSeconds() {
        return properties.jwt().accessTokenMinutes() * 60;
    }
}
