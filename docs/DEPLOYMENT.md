# Production deployment

## Архитектура

```text
Интернет ──► Nginx (client контейнер, :80/:443)
              ├─ /assets, /images, /favicon  → статични файлове (дълъг кеш, gzip)
              ├─ /api, /robots.txt, /sitemap.xml → Node API (server контейнер, :5000)
              └─ HTML навигация → Node API (SSR на React + данни + SEO метаданни, връща 200/404)
Node API ──► MongoDB Atlas (TLS)
Certbot ──► подновява Let's Encrypt сертификатите
```

- `server/Dockerfile` — multi-stage build (deps → build → prod-deps → runtime), Node 26 slim, потребител `node`, `tini` като init, health check към `/api/v1/health`, read-only файлова система (запис само в `backups` volume и `/tmp`).
- `client/Dockerfile` — build на клиента + `nginx-unprivileged` (не работи като root; слуша 8080/8443).
- Локална MongoDB **не се използва** в production.

## Стъпки (VPS с Ubuntu/Debian)

1. Инсталирайте Docker Engine и Compose plugin.
2. Клонирайте/качете проекта и създайте `server/.env`:
   ```env
   NODE_ENV=production
   APP_URL=https://вашдомейн.bg
   DOMAIN=вашдомейн.bg
   MONGODB_URI=mongodb+srv://…
   SESSION_SECRET=<48+ случайни символа>
   COOKIE_SECRET=<48+ случайни символа>
   ADMIN_INITIAL_EMAIL=…
   ADMIN_INITIAL_PASSWORD=…
   SMTP_HOST=… (и останалите SMTP_*)
   COMPANY_* …
   ```
   Генериране на секрет: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
3. Насочете DNS (вж. [DOMAIN.md](DOMAIN.md)) и отворете портове 80 и 443 във firewall-а.
4. Първи сертификат: `DOMAIN=вашдомейн.bg EMAIL=you@вашдомейн.bg ./deploy/init-letsencrypt.sh` (за проба: `STAGING=1`).
5. Стартиране: `DOMAIN=вашдомейн.bg docker compose up -d --build`
6. Проверка: `docker compose ps` (статус `healthy`), `curl -I https://вашдомейн.bg`, вход в `/admin`.
7. Изтрийте `ADMIN_INITIAL_PASSWORD` от `server/.env` и `docker compose up -d` отново.

При липсваща задължителна production конфигурация сървърът спира с ясно съобщение, напр.:

```text
✖ Невалидна конфигурация:
  - MONGODB_URI е задължителна в production (MongoDB Atlas).
  - SESSION_SECRET трябва да е поне 32 символа.
```

## Обновяване

```bash
git pull
DOMAIN=вашдомейн.bg docker compose up -d --build
docker image prune -f
```

Сървърът спира плавно (SIGTERM → затваря връзките до 15 s → затваря MongoDB).

## Без Docker (PaaS — Render, Railway, Fly.io и др.)

Един Node процес сервира и API, и клиента:

```bash
npm ci && npm run build
cd server && NODE_ENV=production SERVE_CLIENT=true npm start
```

Health check: `/api/v1/health` (включва базата) или `/healthz` (liveness). Задайте `TRUST_PROXY` според броя proxy-та на платформата.

## Логове и наблюдение

- Логовете са JSON (Pino) със `reqId`; чувствителните полета (пароли, cookies, имейли, телефони) се маскират.
- Docker ротира логовете (10 MB × 5).
- Точка за error monitoring: `ERROR_MONITORING_DSN` + `ErrorBoundary.componentDidCatch` (клиент) и `errorHandler` (сървър) — вж. [SECURITY.md](SECURITY.md).
