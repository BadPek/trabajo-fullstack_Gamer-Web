package cl.gamerzone.catalogo.service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;
import java.util.regex.Pattern;

import cl.gamerzone.catalogo.exception.MediaException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProductMediaService {

    public static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;
    private static final Pattern SAFE_FILENAME_PATTERN = Pattern.compile(
            "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$");

    private final Path mediaDir;

    public ProductMediaService(@Value("${media.dir:/app/media}") String mediaDir) {
        this.mediaDir = Path.of(mediaDir).toAbsolutePath().normalize();
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new MediaException(HttpStatus.BAD_REQUEST, "INVALID_MEDIA",
                    "Debe adjuntar una imagen JPG, PNG o WEBP.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw payloadTooLarge();
        }

        byte[] content = readBoundedBytes(file);
        if (content.length == 0) {
            throw new MediaException(HttpStatus.BAD_REQUEST, "INVALID_MEDIA",
                    "El archivo enviado está vacío.");
        }

        ImageFormat format = detectFormat(content);
        if (format == null) {
            throw new MediaException(HttpStatus.BAD_REQUEST, "INVALID_MEDIA",
                    "Solo se permiten imágenes válidas en formato JPG, PNG o WEBP.");
        }

        String filename = UUID.randomUUID().toString() + "." + format.extension;
        try {
            Files.createDirectories(mediaDir);
            Path target = mediaDir.resolve(filename).normalize();
            if (!target.startsWith(mediaDir)) {
                throw new MediaException(HttpStatus.BAD_REQUEST, "INVALID_MEDIA",
                        "Ruta de almacenamiento inválida.");
            }
            Files.write(target, content, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
            return "media/" + filename;
        } catch (IOException exception) {
            throw new IllegalStateException("No fue posible guardar el archivo de imagen.", exception);
        }
    }

    public LoadedMedia load(String filename) {
        if (filename == null || !SAFE_FILENAME_PATTERN.matcher(filename).matches()) {
            throw notFound();
        }

        Path target = mediaDir.resolve(filename).normalize();
        if (!target.startsWith(mediaDir) || !Files.isRegularFile(target)) {
            throw notFound();
        }

        try {
            byte[] content = Files.readAllBytes(target);
            MediaType mediaType = mediaTypeForFilename(filename);
            return new LoadedMedia(new ByteArrayResource(content), mediaType, content.length);
        } catch (IOException exception) {
            throw new IllegalStateException("No fue posible leer el archivo de imagen.", exception);
        }
    }

    private byte[] readBoundedBytes(MultipartFile file) {
        try (InputStream input = file.getInputStream();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            long total = 0;
            int read;
            while ((read = input.read(buffer)) != -1) {
                total += read;
                if (total > MAX_FILE_SIZE_BYTES) {
                    throw payloadTooLarge();
                }
                output.write(buffer, 0, read);
            }
            return output.toByteArray();
        } catch (IOException exception) {
            throw new MediaException(HttpStatus.BAD_REQUEST, "INVALID_MEDIA",
                    "No fue posible leer el archivo enviado.");
        }
    }

    private static ImageFormat detectFormat(byte[] bytes) {
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {
            return ImageFormat.PNG;
        }
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return ImageFormat.JPG;
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return ImageFormat.WEBP;
        }
        return null;
    }

    private static MediaType mediaTypeForFilename(String filename) {
        if (filename.endsWith(".jpg")) {
            return MediaType.IMAGE_JPEG;
        }
        if (filename.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        if (filename.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }
        throw notFound();
    }

    private static MediaException payloadTooLarge() {
        return new MediaException(HttpStatusCode.valueOf(413), "PAYLOAD_TOO_LARGE",
                "El archivo excede el tamaño máximo permitido de 5 MB.");
    }

    private static MediaException notFound() {
        return new MediaException(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND",
                "No se encontró el recurso solicitado.");
    }

    private enum ImageFormat {
        JPG("jpg"),
        PNG("png"),
        WEBP("webp");

        private final String extension;

        ImageFormat(String extension) {
            this.extension = extension;
        }
    }

    public record LoadedMedia(Resource resource, MediaType mediaType, long contentLength) {
    }
}
