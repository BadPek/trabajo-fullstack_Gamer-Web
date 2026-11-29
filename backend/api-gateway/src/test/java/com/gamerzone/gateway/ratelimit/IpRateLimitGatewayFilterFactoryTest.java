package com.gamerzone.gateway.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.InetSocketAddress;

import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import reactor.core.publisher.Mono;

class IpRateLimitGatewayFilterFactoryTest {

    @Test
    void rejectsRequestsAboveLimitWithRetryAfterAndProblemJson() {
        IpRateLimitGatewayFilterFactory factory = new IpRateLimitGatewayFilterFactory();
        IpRateLimitGatewayFilterFactory.Config config = new IpRateLimitGatewayFilterFactory.Config();
        config.setRequests(1);
        config.setDurationSeconds(60);
        GatewayFilter filter = factory.apply(config);

        MockServerWebExchange first = exchange();
        filter.filter(first, ignored -> Mono.empty()).block();
        assertThat(first.getResponse().getStatusCode()).isNull();

        MockServerWebExchange second = exchange();
        filter.filter(second, ignored -> Mono.empty()).block();

        assertThat(second.getResponse().getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(second.getResponse().getHeaders().getFirst("Retry-After")).isNotBlank();
        assertThat(second.getResponse().getHeaders().getContentType().toString())
                .isEqualTo("application/problem+json");
        assertThat(second.getResponse().getBodyAsString().block())
                .contains("\"type\":\"about:blank\"", "\"status\":429");
    }

    private static MockServerWebExchange exchange() {
        return MockServerWebExchange.from(MockServerHttpRequest.post("/api/v1/auth/login")
                .remoteAddress(new InetSocketAddress("127.0.0.1", 12345))
                .build());
    }
}
