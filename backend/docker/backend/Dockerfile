# syntax=docker/dockerfile:1.7
FROM maven:3.9.9-eclipse-temurin-21 AS build

WORKDIR /workspace

COPY ms-discovery/pom.xml ms-discovery/pom.xml
COPY ms-auth/pom.xml ms-auth/pom.xml
COPY ms-catalogo/pom.xml ms-catalogo/pom.xml
COPY ms-carrito/pom.xml ms-carrito/pom.xml
COPY ms-pedido/pom.xml ms-pedido/pom.xml
COPY ms-contacto/pom.xml ms-contacto/pom.xml
COPY api-gateway/pom.xml api-gateway/pom.xml

COPY ms-discovery/src ms-discovery/src
COPY ms-auth/src ms-auth/src
COPY ms-catalogo/src ms-catalogo/src
COPY ms-carrito/src ms-carrito/src
COPY ms-pedido/src ms-pedido/src
COPY ms-contacto/src ms-contacto/src
COPY api-gateway/src api-gateway/src

RUN --mount=type=cache,target=/root/.m2 \
    set -eu; \
    mkdir -p /workspace/out; \
    for mod in ms-discovery ms-auth ms-catalogo ms-carrito ms-pedido ms-contacto api-gateway; do \
      mvn -B -f "/workspace/${mod}/pom.xml" -DskipTests package; \
      jar=$(find "/workspace/${mod}/target" -maxdepth 1 -type f -name '*.jar' ! -name '*.original' | head -n 1); \
      cp "$jar" "/workspace/out/${mod}.jar"; \
    done

FROM eclipse-temurin:21-jre

WORKDIR /app
COPY --from=build --chown=10001:10001 /workspace/out/*.jar /app/
COPY --chown=10001:10001 docker/backend/start-backend.sh /app/start-backend.sh

RUN chmod +x /app/start-backend.sh \
    && mkdir -p /app/media \
    && chown 10001:10001 /app/media

USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["/app/start-backend.sh"]
