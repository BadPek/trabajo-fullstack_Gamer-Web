package com.gamerzone.discovery;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;

@SpringBootTest
class DiscoveryApplicationTests {

    @Autowired
    private Environment environment;

    @Test
    void startsAsStandaloneEurekaServerOnConfiguredPort() {
        assertThat(environment.getProperty("spring.application.name")).isEqualTo("ms-discovery");
        assertThat(environment.getProperty("server.port")).isEqualTo("8086");
        assertThat(environment.getProperty("eureka.client.register-with-eureka", Boolean.class)).isFalse();
        assertThat(environment.getProperty("eureka.client.fetch-registry", Boolean.class)).isFalse();
    }
}
