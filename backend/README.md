# GamerZone — Backend

Backend de microservicios de **GamerZone** (Spring Boot 4.1.2, Java 21, Oracle 21c XE, Flyway, Eureka y Spring Cloud Gateway).

La solución completa corre en **3 contenedores**: **`oracle`**, **`backend`** (este repositorio, con los 7 servicios Java integrados) y **`frontend`** (repositorio separado **`trabajo-fullstack_Gamer-Web`**, publicado en `http://localhost:5173`).

---

## Arquitectura (3 contenedores)

En este repositorio `docker-compose.yml` levanta **2 contenedores** en la red privada `gamerzone-net`, publicando únicamente el puerto **`8080`**:

| Contenedor | Puertos | Publicado | Contenido |
|---|---|---|---|
| `oracle` | 1521 (interno) | No | Oracle 21c XE (`XEPDB1`) con inicialización automática de los 5 usuarios `MS_*` (`/container-entrypoint-startdb.d/01-init-users.sh`) |
| `backend` | 8080–8086 (internos) | Sí (`8080:8080`) | Los 7 servicios Java gestionados por `docker/backend/start-backend.sh` (usuario `10001`, comunicación interna por `localhost` y logs con prefijo `[servicio]`) |
| `frontend` *(otro repo)* | 5173 | Sí (`5173`) | Aplicación web en `trabajo-fullstack_Gamer-Web` |

### Servicios dentro del contenedor `backend`

| Carpeta / Servicio | Puerto interno | Rol |
|---|---:|---|
| `api-gateway` | 8080 | Entrada única HTTP (publicada al host), ruteo vía Eureka, rate limiting, CORS y Swagger unificado |
| `ms-catalogo` | 8081 | Catálogo público/admin de juegos y subida/entrega de imágenes (`/app/media`) |
| `ms-auth` | 8082 | Registro, login, sesiones (refresh cookie + CSRF), emisión JWT/JWKS y usuarios admin |
| `ms-carrito` | 8083 | Carrito autenticado, cupones, cotizaciones firmadas (HMAC) y reservas |
| `ms-pedido` | 8084 | Creación idempotente de pedidos con snapshots e historial |
| `ms-contacto` | 8085 | Formulario público de contacto y gestión admin de mensajes |
| `ms-discovery` | 8086 | Servidor Eureka para registro y descubrimiento de servicios |

*(Los `Dockerfile` individuales de cada módulo se conservan por compatibilidad).*

---

## Requisitos

- **Docker Desktop** (para levantar todo el backend y ejecutar pruebas E2E).
- **Java 21** y **Maven Wrapper (`.\mvnw.cmd`)**: solo necesarios si quieres correr tests locales fuera de Docker.

---

## Cómo levantar el backend (Windows / PowerShell)

1. Copia la plantilla de entorno y edita `.env` (ignorado por Git) reemplazando todos los valores `REEMPLAZAR_...`:
   ```powershell
   Copy-Item .env.example .env
   ```

2. Genera un par de llaves **RSA-2048** en Base64 de una sola línea (sin instalar Java ni OpenSSL en Windows) y pega ambas líneas en `.env`:
   ```powershell
   docker run --rm eclipse-temurin:21-jre sh -c 'openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out /tmp/k.pem 2>/dev/null; echo JWT_PRIVATE_KEY=$(openssl pkcs8 -topk8 -nocrypt -in /tmp/k.pem -outform DER | base64 -w0); echo JWT_PUBLIC_KEY=$(openssl pkey -in /tmp/k.pem -pubout -outform DER | base64 -w0)'
   ```

3. Construye y levanta `oracle` y `backend`:
   ```powershell
   docker compose up -d --build
   ```

4. Revisa el estado y los logs (cada línea de `backend` lleva prefijo `[ms-auth]`, `[ms-catalogo]`, `[api-gateway]`, etc.):
   ```powershell
   docker compose ps
   docker compose logs -f backend
   ```
   Espera a que `oracle` y `backend` aparezcan como `healthy`.

---

## URLs

- **API (Gateway):** `http://localhost:8080`
- **Swagger UI (5 microservicios unificados):** `http://localhost:8080/swagger-ui.html`
- **Frontend (repo `trabajo-fullstack_Gamer-Web`):** `http://localhost:5173`

---

## Demo paso a paso desde Swagger

1. Abre `http://localhost:8080/swagger-ui.html` (por defecto carga **`ms-auth`**).
2. Ejecuta **`GET /api/v1/auth/csrf`** y copia el campo `token` de la respuesta.
3. Ejecuta **`POST /api/v1/auth/login`**:
   - Pega el token en el header **`X-CSRF-TOKEN`**.
   - Deja el campo **`Origin` vacío** (el navegador envía `http://localhost:8080` automáticamente).
   - Usa el correo y contraseña de `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` definidos en tu `.env`.
   - Copia el `accessToken` de la respuesta.
4. Haz clic en **Authorize**, pega el `accessToken` en **`bearerAuth`** y confirma.
5. Cambia de microservicio en el selector superior (**`Select a definition`**): la autorización se mantiene (`persistAuthorization`) para probar endpoints protegidos en cualquier servicio.

---

## Datos iniciales, volúmenes y apagado

- **Catálogo (`V2`):** carga automáticamente **6 juegos de ejemplo** con UUIDs fijos.
- **Cupones (`ms-carrito`):** vienen precargados **`GAMER10`** y **`DUOC2026`** (10 % de descuento).
- **Fotos del catálogo:** las imágenes subidas en `POST /api/v1/admin/products/media` persisten en el volumen Docker **`catalogo_media`** (`/app/media` dentro de `backend`) y se sirven en `GET /api/v1/products/media/{archivo}`.
- **Apagar conservando datos y fotos:**
  ```powershell
  docker compose down
  ```
- **Reiniciar todo desde cero (borra `oracle_data` y `catalogo_media`):**
  ```powershell
  docker compose down -v
  ```

---

## Límites de seguridad (Rate Limit en `api-gateway`)

- `POST /api/v1/auth/login` y `POST /api/v1/auth/refresh`: **10 solicitudes por minuto** por IP.
- `POST /api/v1/auth/register` y `POST /api/v1/contact-messages`: **5 solicitudes por hora** por IP.

---

## Pruebas

### 1. Pruebas unitarias y de integración por servicio
Requiere `JAVA_HOME` apuntando a Java 21. Desde la raíz, entra a cada carpeta (`api-gateway`, `ms-discovery`, `ms-auth`, `ms-catalogo`, `ms-carrito`, `ms-pedido`, `ms-contacto`) y ejecuta:
```powershell
.\mvnw.cmd test
```

### 2. Pruebas SQL de migraciones (`infra/oracle/pruebas/`)
Los scripts `pruebas_ms-*.sql` validan restricciones, triggers y semillas de cada microservicio. Ejecútalos **únicamente en un esquema desechable** (por ejemplo `GZ_PRUEBA_BACKEND`, borrándolo al terminar), **nunca** sobre los esquemas `MS_*` administrados por Flyway.

### 3. Prueba E2E de punta a punta por el gateway
Con Docker Compose levantado y `healthy`:
```powershell
powershell -ExecutionPolicy Bypass -File infra\e2e\e2e-gateway.ps1
```
Prueba catálogo público, registro/login/refresh/logout de cliente, carrito + cupón + cotización, pedido idempotente, contacto, flujo admin (incluyendo subida de PNG y ciclo completo de producto) y reglas de seguridad (`401`/`403`).
