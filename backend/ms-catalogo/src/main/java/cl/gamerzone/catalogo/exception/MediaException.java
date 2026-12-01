package cl.gamerzone.catalogo.exception;

import org.springframework.http.HttpStatusCode;

public class MediaException extends RuntimeException {

    private final HttpStatusCode status;
    private final String code;

    public MediaException(HttpStatusCode status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatusCode getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
