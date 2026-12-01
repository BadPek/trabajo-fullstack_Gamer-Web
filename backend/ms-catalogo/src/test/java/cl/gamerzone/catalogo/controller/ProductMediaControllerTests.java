package cl.gamerzone.catalogo.controller;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import cl.gamerzone.catalogo.config.SecurityConfig;
import cl.gamerzone.catalogo.exception.GlobalExceptionHandler;
import cl.gamerzone.catalogo.service.ProductMediaService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@WebMvcTest(ProductMediaController.class)
@Import({SecurityConfig.class, ProductMediaService.class, GlobalExceptionHandler.class})
class ProductMediaControllerTests {

    private static final byte[] MINIMAL_PNG = new byte[] {
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, (byte) 0xC4,
            (byte) 0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
            0x54, 0x78, (byte) 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
            0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, (byte) 0xB4, 0x00,
            0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, (byte) 0xAE,
            0x42, 0x60, (byte) 0x82
    };

    @TempDir
    static Path tempMediaDir;

    @DynamicPropertySource
    static void registerMediaDir(DynamicPropertyRegistry registry) {
        registry.add("media.dir", () -> tempMediaDir.toString());
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void uploadWithoutTokenReturns401() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "cover.png", "image/png", MINIMAL_PNG);

        mockMvc.perform(multipart("/api/v1/admin/products/media").file(file))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void uploadWithNonAdminRoleReturns403() throws Exception {
        var cliente = jwt().authorities(new SimpleGrantedAuthority("ROLE_CLIENTE"));
        MockMultipartFile file = new MockMultipartFile("file", "cover.png", "image/png", MINIMAL_PNG);

        mockMvc.perform(multipart("/api/v1/admin/products/media").file(file).with(cliente))
                .andExpect(status().isForbidden())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    void adminUploadValidPngReturns201AndPublicGetServesIt() throws Exception {
        var admin = jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMINISTRADOR"));
        MockMultipartFile file = new MockMultipartFile(
                "file", "../../nombre-malicioso.jpg", "text/plain", MINIMAL_PNG);

        MvcResult uploadResult = mockMvc.perform(multipart("/api/v1/admin/products/media").file(file).with(admin))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ruta", matchesPattern(
                        "^media/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.png$")))
                .andReturn();

        JsonNode json = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        String ruta = json.get("ruta").asText();
        String filename = ruta.substring("media/".length());
        assertTrue(Files.isRegularFile(tempMediaDir.resolve(filename)));

        MvcResult getResult = mockMvc.perform(get("/api/v1/products/media/{archivo}", filename))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("public")))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("max-age=86400")))
                .andReturn();

        assertArrayEquals(MINIMAL_PNG, getResult.getResponse().getContentAsByteArray());
    }

    @Test
    void uploadTextRenamedAsPngReturns400WithProblemFormat() throws Exception {
        var admin = jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMINISTRADOR"));
        MockMultipartFile fakePng = new MockMultipartFile(
                "file", "falso.png", "image/png", "esto no es un png real".getBytes(StandardCharsets.UTF_8));

        mockMvc.perform(multipart("/api/v1/admin/products/media").file(fakePng).with(admin))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code").value("INVALID_MEDIA"));
    }

    @Test
    void uploadLargerThan5MbReturns413WithProblemFormat() throws Exception {
        var admin = jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMINISTRADOR"));
        byte[] oversized = new byte[(int) ProductMediaService.MAX_FILE_SIZE_BYTES + 1];
        System.arraycopy(MINIMAL_PNG, 0, oversized, 0, MINIMAL_PNG.length);
        MockMultipartFile bigFile = new MockMultipartFile("file", "grande.png", "image/png", oversized);

        mockMvc.perform(multipart("/api/v1/admin/products/media").file(bigFile).with(admin))
                .andExpect(status().is(413))
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(413))
                .andExpect(jsonPath("$.code").value("PAYLOAD_TOO_LARGE"));
    }

    @Test
    void getWithInvalidFilenameReturns404() throws Exception {
        mockMvc.perform(get("/api/v1/products/media/{archivo}", "no-es-uuid.png"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));

        mockMvc.perform(get("/api/v1/products/media/{archivo}", "550e8400-e29b-41d4-a716-446655440000.gif"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
    }
}
