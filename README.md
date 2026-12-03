# GamerZone — Fullstack (Frontend + Backend)

Aplicación web de la tienda de videojuegos **GamerZone**, integrada con el backend de microservicios a través del API Gateway (catálogo público, autenticación única por roles, registro, contacto y panel de administración de juegos con subida de imágenes).

## Estructura del repositorio

- **Raíz (`/`)**: Frontend en React 18 + Vite (Nginx en Docker, puerto `5173`).
- **`backend/`**: Backend de microservicios Spring Boot + Oracle + API Gateway (puerto `8080`, con su propio `README.md` y `docker-compose.yml`).

### Levantar todo con Docker

1. Configura `backend/.env` a partir de `backend/.env.example` y levanta el backend:

```bash
cd backend
docker compose up -d --build
```

2. Desde la raíz del repositorio levanta el frontend:

```bash
cd ..
docker compose up -d --build
```

3. Abre `http://localhost:5173` en tu navegador.

## Stack

- **React 18** + **Vite**
- **React Router**
- **Bootstrap 5** y **Bootstrap Icons**
- **DOMPurify** (sanitización de descripciones HTML)
- **Vitest** + **Testing Library**

## Requisitos previos y levantamiento

1. Levanta primero el repositorio del **backend** (API Gateway disponible en `http://localhost:8080`, con CORS habilitado para `http://localhost:5173`).
2. Luego levanta este frontend con cualquiera de las dos opciones:

### Desarrollo local

```bash
npm ci
npm run dev
```

Abre `http://localhost:5173`.

### Con Docker

```bash
docker compose up -d --build
```

Compila la aplicación en una imagen multi-etapa (`node:22-alpine` → `nginx:alpine`) y la expone en `http://localhost:5173` con soporte de rutas SPA (`try_files`).

## Variables de entorno

| Variable | Por defecto | Descripción |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:8080` | URL base del API Gateway. Referencia en `.env.example`. |

## Autenticación, sesión y guardias

- **Login único por roles (`/login`)**: todos los usuarios ingresan por la misma pantalla (`/admin/login` redirige a `/login`). Según el rol devuelto por `ms-auth`, el frontend redirige:
  - `ADMINISTRADOR` → `/admin` (panel de gestión de juegos; el carrito no aplica a este rol).
  - `CLIENTE` → `/` (tienda pública y carrito).
- **Manejo de sesión**:
  - El **JWT de acceso** se almacena **solo en memoria** (nunca en `localStorage` ni `sessionStorage`).
  - El refresco usa una **cookie `HttpOnly`** (`credentials: 'include'`) y solicitudes protegidas con token CSRF (`X-CSRF-TOKEN`).
  - En `localStorage` se guarda únicamente la marca `gz_sesion_activa="1"` (sin token ni datos personales) para restaurar la sesión al recargar y sincronizar inicio/cierre de sesión entre pestañas mediante el evento `storage`.
  - `refrescar()` utiliza una promesa compartida dentro de la pestaña y la **Web Locks API** (`navigator.locks.request('gz-refresh', ...)`) como candado entre pestañas para evitar el uso simultáneo del refresh token.
- **Guardias de ruta**:
  - `AdminRoute`: protege `/admin`. Muestra `"Cargando..."` mientras se restaura sesión, redirige a `/login` si no hay sesión y muestra un aviso de falta de permisos si el rol es `CLIENTE`.
  - `GuestRoute`: envuelve `/login` y `/registro`. Si ya existe sesión activa redirige a `/admin` (`ADMINISTRADOR`) o `/` (`CLIENTE`).

## Tests y build

```bash
npx vitest run
npm run build
```

## Estructura de carpetas (`src/`)

```text
src/
├── components/
│   ├── atoms/        # Badge, Button, Input
│   ├── molecules/    # DiscountCoupon, FormField, PasswordInput, ProductCard
│   ├── organisms/    # AdminGameForm, Footer, Navbar, ProductGrid, SystemRequirements
│   └── templates/    # MainLayout, AdminRoute, GuestRoute
├── context/          # SesionContext (SesionProvider y useSesion)
├── pages/            # HomePage, CatalogPage, DetailPage, CartPage, ContactPage,
│                     # AboutPage, NewsPage, LoginPage, RegisterPage, AdminPage
├── services/         # apiClient, authApi, catalogoApi, adminCatalogoApi, contactoApi
├── hooks/            # useCart
└── utils/            # cartUtils, emailUtils, imageUtils, rutUtils, sessionStorageUtils
```
