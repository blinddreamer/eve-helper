package com.example.pandatribe.utils;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * At most perMinute requests from one visitor in a one-minute window, for endpoints that can fan out into many ESI calls.
 * ponytail: in-memory per node; move to the proxy/Cloudflare if this runs on several nodes.
 */
public class PerClientRateLimit {
    private final int perMinute;
    private final String message;
    private final Cache<String, AtomicInteger> recent = Caffeine.newBuilder()  //NOSONAR
            .expireAfterWrite(1, TimeUnit.MINUTES)
            .maximumSize(50_000)
            .build();

    public PerClientRateLimit(int perMinute, String message) {
        this.perMinute = perMinute;
        this.message = message;
    }

    /** Counts the request; 429 once the visitor is over the limit. */
    public void check(HttpServletRequest http) {
        if (recent.asMap().computeIfAbsent(clientIp(http), ip -> new AtomicInteger()).incrementAndGet() > perMinute) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, message);
        }
    }

    /** The API sits behind Cloudflare, so the socket address is a Cloudflare edge; it passes the visitor's IP in this header. */
    private static String clientIp(HttpServletRequest http) {
        String cloudflare = http.getHeader("CF-Connecting-IP");
        return cloudflare != null && !cloudflare.isBlank() ? cloudflare : http.getRemoteAddr();
    }
}
