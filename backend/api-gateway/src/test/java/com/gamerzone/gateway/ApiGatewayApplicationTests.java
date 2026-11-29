package com.gamerzone.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(properties = "EUREKA_CLIENT_ENABLED=false")
@ActiveProfiles("prod")
class ApiGatewayApplicationTests {

    @Autowired
    private RouteLocator routeLocator;

    @Test
    void loadsBusinessAndOpenApiRoutes() {
        Set<String> routeIds = routeLocator.getRoutes()
                .map(route -> route.getId())
                .collectList()
                .block()
                .stream()
                .collect(java.util.stream.Collectors.toSet());

        assertThat(routeIds).contains(
                "auth-service",
                "catalogo-service",
                "carrito-service",
                "pedido-service",
                "contacto-service",
                "auth-openapi",
                "catalogo-openapi",
                "carrito-openapi",
                "pedido-openapi",
                "contacto-openapi");
    }
}
