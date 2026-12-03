package com.gamerzone.gateway.ratelimit;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.cloud.gateway.filter.factory.AbstractGatewayFilterFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
public class IpRateLimitGatewayFilterFactory extends AbstractGatewayFilterFactory<IpRateLimitGatewayFilterFactory.Config> {

    private final Cache<String, Window> windows = Caffeine.newBuilder()
            .maximumSize(100_000)
            .expireAfterAccess(Duration.ofHours(1))
            .build();

    public IpRateLimitGatewayFilterFactory() {
        super(Config.class);
    }

    @Override
    public GatewayFilter apply(Config config) {
        if (config.getRequests() < 1 || config.getDurationSeconds() < 1) {
            throw new IllegalArgumentException("Rate limit requests and durationSeconds must be positive.");
        }

        long windowNanos = Duration.ofSeconds(config.getDurationSeconds()).toNanos();
        return (exchange, chain) -> {
            long now = System.nanoTime();
            String key = clientAddress(exchange) + ":" + exchange.getRequest().getURI().getPath();
            Window window = windows.get(key, ignored -> new Window(now));
            long retryAfter = window.tryAcquire(now, config.getRequests(), windowNanos);
            if (retryAfter == 0) {
                return chain.filter(exchange);
            }
            return reject(exchange, retryAfter);
        };
    }

    private static String clientAddress(ServerWebExchange exchange) {
        InetSocketAddress remoteAddress = exchange.getRequest().getRemoteAddress();
        if (remoteAddress == null) {
            return "unknown";
        }
        return remoteAddress.getAddress() == null
                ? remoteAddress.getHostString()
                : remoteAddress.getAddress().getHostAddress();
    }

    private static Mono<Void> reject(ServerWebExchange exchange, long retryAfterSeconds) {
        var response = exchange.getResponse();
        response.setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
        response.getHeaders().setContentType(MediaType.APPLICATION_PROBLEM_JSON);
        response.getHeaders().set("Retry-After", Long.toString(retryAfterSeconds));
        String body = "{\"type\":\"about:blank\",\"title\":\"Too Many Requests\",\"status\":429,"
                + "\"detail\":\"Rate limit exceeded; retry after " + retryAfterSeconds + " seconds.\"}";
        var buffer = response.bufferFactory().wrap(body.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }

    public static class Config {

        private int requests;
        private int durationSeconds;

        public int getRequests() {
            return requests;
        }

        public void setRequests(int requests) {
            this.requests = requests;
        }

        public int getDurationSeconds() {
            return durationSeconds;
        }

        public void setDurationSeconds(int durationSeconds) {
            this.durationSeconds = durationSeconds;
        }
    }

    private static final class Window {

        private long startedAtNanos;
        private int requestCount;

        private Window(long startedAtNanos) {
            this.startedAtNanos = startedAtNanos;
        }

        private synchronized long tryAcquire(long nowNanos, int requestLimit, long windowNanos) {
            if (nowNanos - startedAtNanos >= windowNanos) {
                startedAtNanos = nowNanos;
                requestCount = 0;
            }
            if (requestCount < requestLimit) {
                requestCount++;
                return 0;
            }
            long remainingNanos = windowNanos - (nowNanos - startedAtNanos);
            return Math.max(1, (remainingNanos + 999_999_999) / 1_000_000_000);
        }
    }
}
