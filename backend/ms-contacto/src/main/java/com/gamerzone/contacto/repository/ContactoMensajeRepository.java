package com.gamerzone.contacto.repository;

import java.time.LocalDateTime;

import com.gamerzone.contacto.entity.ContactoMensaje;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ContactoMensajeRepository extends JpaRepository<ContactoMensaje, String>,
        JpaSpecificationExecutor<ContactoMensaje> {

    long deleteByUserId(String userId);

    boolean existsByCorreoAndAsuntoAndMensajeAndCreadoEnAfter(
            String correo, String asunto, String mensaje, LocalDateTime creadoDespuesDe);
}
