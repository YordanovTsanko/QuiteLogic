# syntax=docker/dockerfile:1.7
# Build context: корена на проекта (docker build -f server/Dockerfile .)
# Образът съдържа API сървъра + build на клиента (за SEO рендер на HTML и fallback статично сервиране).

ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
RUN npm ci --no-audit --no-fund

FROM deps AS build
WORKDIR /app
COPY tsconfig* ./
COPY server ./server
COPY client ./client
RUN npm run build -w server && npm run build -w client

FROM node:${NODE_VERSION}-slim AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
RUN npm ci --omit=dev --workspace server --include-workspace-root=false --no-audit --no-fund \
  && npm cache clean --force

FROM node:${NODE_VERSION}-slim AS runtime
ENV NODE_ENV=production \
    PORT=5000 \
    SERVE_CLIENT=true \
    CLIENT_DIST_PATH=/app/client/dist
WORKDIR /app/server
RUN apt-get update && apt-get install -y --no-install-recommends tini && rm -rf /var/lib/apt/lists/*
# Production зависимости (hoisted в /app/node_modules от npm workspaces).
COPY --from=prod-deps --chown=node:node /app /app
COPY --from=build --chown=node:node /app/server/dist ./dist
COPY --from=build --chown=node:node /app/client/dist /app/client/dist
COPY --from=build --chown=node:node /app/client/dist-server /app/client/dist-server
RUN mkdir -p /app/server/backups && chown node:node /app/server/backups
USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5000)+'/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/server.js"]
