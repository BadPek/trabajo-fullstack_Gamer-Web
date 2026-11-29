package com.gamerzone.contacto.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;

import com.gamerzone.contacto.config.SecurityConfig;
import com.gamerzone.contacto.dto.request.CrearContactoRequest;
import com.gamerzone.contacto.dto.response.ContactoResponse;
import com.gamerzone.contacto.dto.response.PageResponse;
import com.gamerzone.contacto.service.ContactoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ContactoController.class)
@Import(SecurityConfig.class)
class ContactoControllerSecurityTests {

    private static final String MESSAGE_ID = "550e8400-e29b-41d4-a716-446655440000";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ContactoService contactoService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void publicContactFormAcceptsValidMessage() throws Exception {
        when(contactoService.create(org.mockito.ArgumentMatchers.any(CrearContactoRequest.class),
                org.mockito.ArgumentMatchers.isNull()))
                .thenReturn(new ContactoResponse(MESSAGE_ID, null, "Sara Morales", "sara@gmail.com",
                        "Consulta", "Mensaje válido", "RECIBIDO", Instant.now(), Instant.now()));

        mockMvc.perform(post("/api/v1/contactos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nombre": "Sara Morales",
                                  "correo": "sara@gmail.com",
                                  "asunto": "Consulta",
                                  "mensaje": "Mensaje válido"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/v1/contactos/" + MESSAGE_ID));

        verify(contactoService).create(
                org.mockito.ArgumentMatchers.any(CrearContactoRequest.class),
                org.mockito.ArgumentMatchers.isNull());
    }

    @Test
    void clientCannotListContactMessages() throws Exception {
        mockMvc.perform(get("/api/v1/contactos")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_CLIENTE"))))
                .andExpect(status().isForbidden());

        verifyNoInteractions(contactoService);
    }

    @Test
    void clientCannotChangeContactMessageStatus() throws Exception {
        mockMvc.perform(patch("/api/v1/contactos/{id}/estado", MESSAGE_ID)
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_CLIENTE")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"estado\":\"LEIDO\"}"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(contactoService);
    }

    @Test
    void anonymousCannotListContactMessages() throws Exception {
        mockMvc.perform(get("/api/v1/contactos"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(contactoService);
    }

    @Test
    void administratorCanListContactMessages() throws Exception {
        when(contactoService.findAll(0, 20, null, null, null))
                .thenReturn(new PageResponse<>(List.of(), 0, 20, 0, 0));

        mockMvc.perform(get("/api/v1/contactos")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMINISTRADOR"))))
                .andExpect(status().isOk());

        verify(contactoService).findAll(0, 20, null, null, null);
    }
}
