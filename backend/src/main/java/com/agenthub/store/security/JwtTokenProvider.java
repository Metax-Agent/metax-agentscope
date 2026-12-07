package com.agenthub.store.security;

import com.agenthub.store.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import lombok.Getter;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtTokenProvider {

    private final AppProperties properties;
    private SecretKey secretKey;

    public JwtTokenProvider(AppProperties properties) {
        this.properties = properties;
    }

    @PostConstruct
    void init() {
        byte[] bytes = properties.getJwt().getSecret().getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("JWT secret must be at least 32 bytes");
        }
        secretKey = Keys.hmacShaKeyFor(bytes);
    }

    public IssuedToken issue(UserPrincipal principal) {
        Instant now = Instant.now();
        Instant expiresAt = now.plus(Duration.ofMinutes(properties.getJwt().getExpirationMinutes()));
        String jti = UUID.randomUUID().toString();
        String token = Jwts.builder()
                .issuer(properties.getJwt().getIssuer())
                .subject(String.valueOf(principal.getId()))
                .id(jti)
                .claim("username", principal.getUsername())
                .claim("roles", principal.getRoles())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt))
                .signWith(secretKey)
                .compact();
        return new IssuedToken(token, jti, expiresAt);
    }

    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .requireIssuer(properties.getJwt().getIssuer())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public long remainingSeconds(Claims claims) {
        Date expiration = claims.getExpiration();
        if (expiration == null) {
            return 0;
        }
        return Math.max(0, (expiration.getTime() - System.currentTimeMillis()) / 1000);
    }

    public record IssuedToken(String token, String jti, Instant expiresAt) {
    }
}
