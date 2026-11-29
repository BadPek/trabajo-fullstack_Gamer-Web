package com.gamerzone.auth.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import com.gamerzone.auth.config.SecurityConfig;
import com.gamerzone.auth.config.SecurityErrorHandlers;
import com.gamerzone.auth.dto.response.PageResponse;
import com.gamerzone.auth.service.AdminAccountService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AdminUserController.class)
@Import({SecurityConfig.class, SecurityErrorHandlers.class})
class AdminUserControllerSecurityTests {

    private static final String CLIENT_ID = "11111111-1111-4111-8111-111111111111";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AdminAccountService adminAccountService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void clientCannotListAdministrativeUsers() throws Exception {
        mockMvc.perform(get("/api/v1/admin/users")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_CLIENTE"))))
                .andExpect(status().isForbidden());

        verifyNoInteractions(adminAccountService);
    }

    @Test
    void administratorCanListAdministrativeUsers() throws Exception {
        when(adminAccountService.findAll(CLIENT_ID, 0, 20, null, null))
                .thenReturn(new PageResponse<>(List.of(), 0, 20, 0, 0));

        mockMvc.perform(get("/api/v1/admin/users")
                        .with(jwt().jwt(token -> token.subject(CLIENT_ID))
                                .authorities(new SimpleGrantedAuthority("ROLE_ADMINISTRADOR"))))
                .andExpect(status().isOk());

        verify(adminAccountService).findAll(CLIENT_ID, 0, 20, null, null);
    }
}
