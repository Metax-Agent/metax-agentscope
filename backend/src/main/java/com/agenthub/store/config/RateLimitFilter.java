package com.agenthub.store.config;

import com.agenthub.store.common.ApiResponse;
import com.agenthub.store.common.ErrorCode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
@RequiredArgsConstructor
public class RateLimitFilter extends OncePerRequestFilter {

    private static final String PREFIX = "agenthub:ratelimit:";

    private final AppProperties properties;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final Map<String, LocalCounter> localCounters = new ConcurrentHashMap<>();

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !properties.getRateLimit().isEnabled()
                || "OPTIONS".equalsIgnoreCase(request.getMethod())
                || !path.startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        int limit = request.getRequestURI().startsWith("/api/auth/")
                ? properties.getRateLimit().getAuthPerMinute()
                : properties.getRateLimit().getPublicPerMinute();
        String bucket = request.getRequestURI().startsWith("/api/auth/") ? "auth" : "public";
        String ip = clientIp(request);
        long minute = Instant.now().getEpochSecond() / 60;
        String key = PREFIX + bucket + ":" + ip + ":" + minute;

        long count = increment(key);
        response.setHeader("X-RateLimit-Limit", String.valueOf(limit));
        response.setHeader("X-RateLimit-Remaining",
                String.valueOf(Math.max(0, limit - count)));
        if (count > limit) {
            response.setStatus(429);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            objectMapper.writeValue(response.getWriter(),
                    ApiResponse.error(429, ErrorCode.TOO_MANY_REQUESTS.getDefaultMessage()));
            return;
        }
        filterChain.doFilter(request, response);
    }

    private long increment(String key) {
        try {
            Long value = redisTemplate.opsForValue().increment(key);
            if (value != null && value == 1L) {
                redisTemplate.expire(key, Duration.ofSeconds(90));
            }
            return value == null ? 0 : value;
        } catch (RuntimeException exception) {
            log.debug("Redis rate limit unavailable, using local fallback: {}",
                    exception.getMessage());
            long minute = Instant.now().getEpochSecond() / 60;
            localCounters.entrySet().removeIf(entry -> entry.getValue().minute < minute - 1);
            LocalCounter counter = localCounters.compute(key,
                    (ignored, existing) -> existing == null || existing.minute != minute
                            ? new LocalCounter(minute, 1)
                            : new LocalCounter(minute, existing.count + 1));
            return counter.count;
        }
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private record LocalCounter(long minute, long count) {
    }
}
