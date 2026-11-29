package com.gamerzone.pedido.controller;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.gamerzone.pedido.config.SecurityConfig;
import com.gamerzone.pedido.dto.response.PageResponse;
import com.gamerzone.pedido.service.PedidoService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(PedidoController.class)
@Import(SecurityConfig.class)
class PedidoControllerSecurityTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PedidoService pedidoService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void clientCannotReadOrderDetailsThroughAdminEndpoint() throws Exception {
        mockMvc.perform(get("/api/v1/admin/orders/33333333-3333-4333-8333-333333333333")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_CLIENTE"))))
                .andExpect(status().isForbidden());

        verifyNoInteractions(pedidoService);
    }

    @Test
    void customerOrderListUsesJwtSubjectInsteadOfRequestParameters() throws Exception {
        String customerId = "11111111-1111-4111-8111-111111111111";
        when(pedidoService.findMine(customerId, 0, 20))
                .thenReturn(new PageResponse<>(List.of(), 0, 20, 0, 0));

        mockMvc.perform(get("/api/v1/orders/me")
                        .param("customerId", "99999999-9999-4999-8999-999999999999")
                        .with(jwt().jwt(token -> token.subject(customerId))
                                .authorities(new SimpleGrantedAuthority("ROLE_CLIENTE"))))
                .andExpect(status().isOk());

        verify(pedidoService).findMine(customerId, 0, 20);
    }
}
