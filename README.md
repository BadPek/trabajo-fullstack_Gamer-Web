git clone https://github.com/BadPek/trabajo-fullstack_Gamer-Web/tree/Integracion_Backend
npm install --legacy-peer-deps
npm run dev



para traer cambios a pc 
git fetch origin
git checkout Integracion_Backend
git pull origin Integracion_Backend

## Levantar con Docker

1. Primero levanta el backend (expuesto en `http://localhost:8080`).
2. Desde la raíz de este repositorio ejecuta:

```bash
docker compose up -d --build
```

3. Abre `http://localhost:5173` en tu navegador.
