package cl.gamerzone.catalogo.dto.product;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Ruta relativa asignada al archivo de imagen almacenado.")
public record MediaUploadResponse(
        @Schema(description = "Ruta relativa para asociar al producto.",
                example = "media/550e8400-e29b-41d4-a716-446655440000.png")
        String ruta) {
}
