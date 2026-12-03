#!/usr/bin/env bash
set -euo pipefail

# Validar variables obligatorias y capturarlas en variables locales no exportadas
# para que cada servicio solo reciba SUS propias credenciales via "env VAR=val java ...".
for req in \
  MS_CATALOGO_PASSWORD \
  MS_AUTH_PASSWORD \
  MS_CARRITO_PASSWORD \
  MS_PEDIDO_PASSWORD \
  MS_CONTACTO_PASSWORD \
  JWT_PRIVATE_KEY \
  JWT_PUBLIC_KEY \
  BOOTSTRAP_ADMIN_EMAIL \
  BOOTSTRAP_ADMIN_PASSWORD \
  CART_QUOTE_HMAC_SECRET; do
  if [[ -z "${!req:-}" ]]; then
    echo "[backend] ERROR: falta la variable de entorno obligatoria ${req}" >&2
    exit 1
  fi
done

_MS_CATALOGO_PASSWORD="$MS_CATALOGO_PASSWORD"
_MS_AUTH_PASSWORD="$MS_AUTH_PASSWORD"
_MS_CARRITO_PASSWORD="$MS_CARRITO_PASSWORD"
_MS_PEDIDO_PASSWORD="$MS_PEDIDO_PASSWORD"
_MS_CONTACTO_PASSWORD="$MS_CONTACTO_PASSWORD"
_JWT_ISSUER_URI="${JWT_ISSUER_URI:-http://localhost:8080}"
_JWT_PRIVATE_KEY="$JWT_PRIVATE_KEY"
_JWT_PUBLIC_KEY="$JWT_PUBLIC_KEY"
_BOOTSTRAP_ADMIN_EMAIL="$BOOTSTRAP_ADMIN_EMAIL"
_BOOTSTRAP_ADMIN_PASSWORD="$BOOTSTRAP_ADMIN_PASSWORD"
_CART_QUOTE_HMAC_SECRET="$CART_QUOTE_HMAC_SECRET"
_AUTH_COOKIE_SECURE="${AUTH_COOKIE_SECURE:-false}"
_FRONTEND_ORIGIN="${FRONTEND_ORIGIN:-http://localhost:5173}"
_SWAGGER_ORIGIN="${SWAGGER_ORIGIN:-http://localhost:8080}"
_MEDIA_DIR="${MEDIA_DIR:-/app/media}"

unset MS_CATALOGO_PASSWORD MS_AUTH_PASSWORD MS_CARRITO_PASSWORD MS_PEDIDO_PASSWORD MS_CONTACTO_PASSWORD
unset JWT_PRIVATE_KEY JWT_PUBLIC_KEY BOOTSTRAP_ADMIN_EMAIL BOOTSTRAP_ADMIN_PASSWORD CART_QUOTE_HMAC_SECRET

DB_URL="jdbc:oracle:thin:@//oracle:1521/XEPDB1"
EUREKA_URL="http://localhost:8086/eureka"
JWKS_URL="http://localhost:8082/.well-known/jwks.json"

declare -a PIDS=()
declare -a NAMES=()
SHUTTING_DOWN=0

shutdown() {
  local exit_code="${1:-0}"
  if [[ "$SHUTTING_DOWN" -eq 1 ]]; then
    return
  fi
  SHUTTING_DOWN=1
  echo "[backend] Deteniendo microservicios..."
  for pid in "${PIDS[@]}"; do
    if kill -0 "$pid" 2>/dev/null; then
      kill -TERM "$pid" 2>/dev/null || true
    fi
  done

  local waited=0
  while [[ "$waited" -lt 15 ]]; do
    local alive=0
    for pid in "${PIDS[@]}"; do
      if kill -0 "$pid" 2>/dev/null; then
        alive=1
        break
      fi
    done
    if [[ "$alive" -eq 0 ]]; then
      break
    fi
    sleep 1
    waited=$((waited + 1))
  done

  for pid in "${PIDS[@]}"; do
    if kill -0 "$pid" 2>/dev/null; then
      kill -KILL "$pid" 2>/dev/null || true
    fi
  done
  exit "$exit_code"
}

trap 'shutdown 0' TERM INT

start_service() {
  local name="$1"
  local xmx="$2"
  shift 2

  echo "[backend] Iniciando ${name} (-Xmx${xmx})..."
  env "$@" java "-Xmx${xmx}" -jar "/app/${name}.jar" \
    > >(sed -u "s/^/[${name}] /") 2>&1 &
  local pid=$!
  PIDS+=("$pid")
  NAMES+=("$name")
}

wait_health() {
  local name="$1"
  local port="$2"
  local pid="$3"
  local timeout="${4:-120}"
  local elapsed=0

  while [[ "$elapsed" -lt "$timeout" ]]; do
    if ! kill -0 "$pid" 2>/dev/null; then
      echo "[backend] ERROR: ${name} termino antes de quedar healthy." >&2
      shutdown 1
    fi
    if curl -fsS "http://localhost:${port}/actuator/health" >/dev/null 2>&1; then
      echo "[backend] ${name} listo en puerto ${port}."
      return 0
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done

  echo "[backend] ERROR: timeout esperando /actuator/health de ${name} en puerto ${port}." >&2
  shutdown 1
}

# 1. ms-discovery (8086)
start_service "ms-discovery" "192m" \
  "SERVER_PORT=8086"
PID_DISCOVERY="${PIDS[-1]}"
wait_health "ms-discovery" 8086 "$PID_DISCOVERY" 90

# 2. ms-auth (8082)
start_service "ms-auth" "320m" \
  "SERVER_PORT=8082" \
  "EUREKA_CLIENT_ENABLED=true" \
  "EUREKA_SERVER_URL=${EUREKA_URL}" \
  "EUREKA_INSTANCE_HOSTNAME=localhost" \
  "EUREKA_INSTANCE_PREFER_IP_ADDRESS=false" \
  "DB_URL=${DB_URL}" \
  "DB_USERNAME=MS_AUTH" \
  "DB_SCHEMA=MS_AUTH" \
  "DB_PASSWORD=${_MS_AUTH_PASSWORD}" \
  "JWT_ISSUER_URI=${_JWT_ISSUER_URI}" \
  "JWT_JWKS_URI=${JWKS_URL}" \
  "JWT_PRIVATE_KEY=${_JWT_PRIVATE_KEY}" \
  "JWT_PUBLIC_KEY=${_JWT_PUBLIC_KEY}" \
  "BOOTSTRAP_ADMIN_EMAIL=${_BOOTSTRAP_ADMIN_EMAIL}" \
  "BOOTSTRAP_ADMIN_PASSWORD=${_BOOTSTRAP_ADMIN_PASSWORD}" \
  "AUTH_COOKIE_SECURE=${_AUTH_COOKIE_SECURE}" \
  "FRONTEND_ORIGIN=${_FRONTEND_ORIGIN}" \
  "SWAGGER_ORIGIN=${_SWAGGER_ORIGIN}" \
  "CONTACT_SERVICE_URL=http://localhost:8085"
PID_AUTH="${PIDS[-1]}"
wait_health "ms-auth" 8082 "$PID_AUTH" 120

# 3. ms-catalogo (8081), ms-carrito (8083) y ms-contacto (8085)
start_service "ms-catalogo" "320m" \
  "SERVER_PORT=8081" \
  "EUREKA_CLIENT_ENABLED=true" \
  "EUREKA_SERVER_URL=${EUREKA_URL}" \
  "EUREKA_INSTANCE_HOSTNAME=localhost" \
  "EUREKA_INSTANCE_PREFER_IP_ADDRESS=false" \
  "DB_URL=${DB_URL}" \
  "DB_USERNAME=MS_CATALOGO" \
  "DB_SCHEMA=MS_CATALOGO" \
  "DB_PASSWORD=${_MS_CATALOGO_PASSWORD}" \
  "JWT_ISSUER_URI=${_JWT_ISSUER_URI}" \
  "JWT_JWKS_URI=${JWKS_URL}" \
  "FRONTEND_ORIGIN=${_FRONTEND_ORIGIN}" \
  "SWAGGER_ORIGIN=${_SWAGGER_ORIGIN}" \
  "MEDIA_DIR=${_MEDIA_DIR}"
PID_CATALOGO="${PIDS[-1]}"

start_service "ms-carrito" "320m" \
  "SERVER_PORT=8083" \
  "EUREKA_CLIENT_ENABLED=true" \
  "EUREKA_SERVER_URL=${EUREKA_URL}" \
  "EUREKA_INSTANCE_HOSTNAME=localhost" \
  "EUREKA_INSTANCE_PREFER_IP_ADDRESS=false" \
  "DB_URL=${DB_URL}" \
  "DB_USERNAME=MS_CARRITO" \
  "DB_SCHEMA=MS_CARRITO" \
  "DB_PASSWORD=${_MS_CARRITO_PASSWORD}" \
  "JWT_ISSUER_URI=${_JWT_ISSUER_URI}" \
  "JWT_JWKS_URI=${JWKS_URL}" \
  "CATALOGO_SERVICE_URL=http://localhost:8081" \
  "CART_QUOTE_HMAC_SECRET=${_CART_QUOTE_HMAC_SECRET}" \
  "FRONTEND_ORIGIN=${_FRONTEND_ORIGIN}" \
  "SWAGGER_ORIGIN=${_SWAGGER_ORIGIN}"
PID_CARRITO="${PIDS[-1]}"

start_service "ms-contacto" "320m" \
  "SERVER_PORT=8085" \
  "EUREKA_CLIENT_ENABLED=true" \
  "EUREKA_SERVER_URL=${EUREKA_URL}" \
  "EUREKA_INSTANCE_HOSTNAME=localhost" \
  "EUREKA_INSTANCE_PREFER_IP_ADDRESS=false" \
  "DB_URL=${DB_URL}" \
  "DB_USERNAME=MS_CONTACTO" \
  "DB_SCHEMA=MS_CONTACTO" \
  "DB_PASSWORD=${_MS_CONTACTO_PASSWORD}" \
  "JWT_ISSUER_URI=${_JWT_ISSUER_URI}" \
  "JWT_JWKS_URI=${JWKS_URL}" \
  "FRONTEND_ORIGIN=${_FRONTEND_ORIGIN}" \
  "SWAGGER_ORIGIN=${_SWAGGER_ORIGIN}"
PID_CONTACTO="${PIDS[-1]}"

wait_health "ms-catalogo" 8081 "$PID_CATALOGO" 120
wait_health "ms-carrito" 8083 "$PID_CARRITO" 120
wait_health "ms-contacto" 8085 "$PID_CONTACTO" 120

# 4. ms-pedido (8084)
start_service "ms-pedido" "320m" \
  "SERVER_PORT=8084" \
  "EUREKA_CLIENT_ENABLED=true" \
  "EUREKA_SERVER_URL=${EUREKA_URL}" \
  "EUREKA_INSTANCE_HOSTNAME=localhost" \
  "EUREKA_INSTANCE_PREFER_IP_ADDRESS=false" \
  "DB_URL=${DB_URL}" \
  "DB_USERNAME=MS_PEDIDO" \
  "DB_SCHEMA=MS_PEDIDO" \
  "DB_PASSWORD=${_MS_PEDIDO_PASSWORD}" \
  "JWT_ISSUER_URI=${_JWT_ISSUER_URI}" \
  "JWT_JWKS_URI=${JWKS_URL}" \
  "CATALOGO_SERVICE_URL=http://localhost:8081" \
  "CARRITO_SERVICE_URL=http://localhost:8083" \
  "FRONTEND_ORIGIN=${_FRONTEND_ORIGIN}" \
  "SWAGGER_ORIGIN=${_SWAGGER_ORIGIN}"
PID_PEDIDO="${PIDS[-1]}"
wait_health "ms-pedido" 8084 "$PID_PEDIDO" 120

# 5. api-gateway (8080)
start_service "api-gateway" "256m" \
  "SERVER_PORT=8080" \
  "EUREKA_CLIENT_ENABLED=true" \
  "EUREKA_SERVER_URL=${EUREKA_URL}" \
  "EUREKA_INSTANCE_HOSTNAME=localhost" \
  "EUREKA_INSTANCE_PREFER_IP_ADDRESS=false" \
  "JWT_ISSUER_URI=${_JWT_ISSUER_URI}" \
  "JWT_JWKS_URI=${JWKS_URL}" \
  "FRONTEND_ORIGIN=${_FRONTEND_ORIGIN}" \
  "SWAGGER_ORIGIN=${_SWAGGER_ORIGIN}"
PID_GATEWAY="${PIDS[-1]}"
wait_health "api-gateway" 8080 "$PID_GATEWAY" 90

echo "[backend] Todos los 7 servicios iniciados y respondiendo /actuator/health."

# Vigilar los 7 procesos: si cualquiera muere, detener todos y salir con error
while true; do
  for i in "${!PIDS[@]}"; do
    if ! kill -0 "${PIDS[$i]}" 2>/dev/null; then
      echo "[backend] ERROR: ${NAMES[$i]} (PID ${PIDS[$i]}) se detuvo inesperadamente." >&2
      shutdown 1
    fi
  done
  sleep 2
done
