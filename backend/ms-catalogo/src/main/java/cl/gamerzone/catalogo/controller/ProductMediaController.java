package cl.gamerzone.catalogo.controller;

import java.net.URI;
import java.time.Duration;

import cl.gamerzone.catalogo.dto.product.MediaUploadResponse;
import cl.gamerzone.catalogo.exception.ApiError;
import cl.gamerzone.catalogo.service.ProductMediaService;
import cl.gamerzone.catalogo.service.ProductMediaService.LoadedMedia;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Media", description = "Subida y entrega de imágenes de productos.")
public class ProductMediaController {

    private final ProductMediaService mediaService;

    public ProductMediaController(ProductMediaService mediaService) {
        this.mediaService = mediaService;
    }

    @PostMapping(value = "/admin/products/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
            summary = "Subir imagen de producto",
            description = "Requiere ADMINISTRADOR. Acepta JPG, PNG o WEBP (máximo 5 MB) validando sus bytes iniciales.",
            security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Imagen almacenada.",
                    content = @Content(mediaType = "application/json",
                            schema = @Schema(implementation = MediaUploadResponse.class))),
            @ApiResponse(responseCode = "400", description = "Archivo ausente o formato inválido.",
                    content = @Content(mediaType = "application/problem+json",
                            schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "401", description = "JWT ausente o inválido.",
                    content = @Content(mediaType = "application/problem+json",
                            schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "403", description = "Se requiere ADMINISTRADOR.",
                    content = @Content(mediaType = "application/problem+json",
                            schema = @Schema(implementation = ApiError.class))),
            @ApiResponse(responseCode = "413", description = "El archivo supera el límite de 5 MB.",
                    content = @Content(mediaType = "application/problem+json",
                            schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<MediaUploadResponse> upload(@RequestPart("file") MultipartFile file) {
        String ruta = mediaService.store(file);
        URI location = URI.create("/api/v1/products/" + ruta);
        return ResponseEntity.created(location).body(new MediaUploadResponse(ruta));
    }

    @GetMapping("/products/media/{archivo}")
    @Operation(
            summary = "Obtener imagen de producto",
            description = "Lectura pública de imágenes almacenadas en el catálogo.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Imagen encontrada."),
            @ApiResponse(responseCode = "404", description = "Imagen no encontrada.",
                    content = @Content(mediaType = "application/problem+json",
                            schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<Resource> getMedia(
            @Parameter(description = "Nombre del archivo (<uuid>.jpg|png|webp).")
            @PathVariable String archivo) {
        LoadedMedia media = mediaService.load(archivo);
        return ResponseEntity.ok()
                .contentType(media.mediaType())
                .contentLength(media.contentLength())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePublic())
                .body(media.resource());
    }
}
