# syntax=docker/dockerfile:1.7
# Build context: корена на проекта (docker build -f client/Dockerfile .)
# Nginx (непривилегирован потребител) — статични файлове, HTTPS, reverse proxy към API сървъра.

ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
RUN npm ci --workspace client --include-workspace-root --no-audit --no-fund
COPY client ./client
ARG VITE_API_URL=
ARG VITE_SITE_NAME=
ENV VITE_API_URL=${VITE_API_URL} VITE_SITE_NAME=${VITE_SITE_NAME}
RUN npm run build -w client

FROM nginxinc/nginx-unprivileged:1.29-alpine AS runtime
# Шаблоните в /etc/nginx/templates се обработват с envsubst при стартиране (DOMAIN, API_UPSTREAM).
COPY deploy/nginx/templates /etc/nginx/templates
COPY deploy/nginx/snippets /etc/nginx/snippets
COPY --from=build /app/client/dist /usr/share/nginx/html
ENV API_UPSTREAM=server:5000 \
    NGINX_ENVSUBST_FILTER="^(DOMAIN|API_UPSTREAM)$"
EXPOSE 8080 8443
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -q --spider http://127.0.0.1:8080/nginx-health || exit 1
