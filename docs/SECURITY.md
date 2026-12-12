# Сигурност

## Автентикация и сесии

- Пароли: **Argon2id** (19 MiB, t=2, p=1 — препоръка на OWASP), автоматичен rehash при смяна на параметрите. Политика: ≥ 12 символа, малки + главни букви + цифра.
- Сесии: случаен 256-битов токен в бисквитка `__Host-bs_sid` (production) с `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, подписана с `COOKIE_SECRET`. В базата се пази само **HMAC-SHA256** на токена (`SESSION_SECRET`) — изтичане на базата не дава валидни сесии. TTL индекс изтрива изтеклите сесии. Не се използва JWT в localStorage.
- Session fixation: при вход старата сесия се унищожава.
- Смяна на парола прекратява всички други сесии.
- Brute-force: rate limit по IP (10 неуспешни опита / 15 мин) + заключване на акаунта за 15 мин след 5 грешни пароли + изравнено време за отговор при непознат имейл + еднакво съобщение за грешка.
- Няма публична регистрация или setup endpoint; първият администратор се създава от `.env` само при празна база.

## CSRF

- Synchronizer token: CSRF токен в сесията, изпращан от клиента в `X-CSRF-Token` за всяка променяща административна заявка (пази се само в паметта на страницата).
- Допълнителна проверка на `Origin`/`Referer` спрямо allowlist за всички променящи заявки (вкл. публичната форма и входа).
- `SameSite=Strict` бисквитки.

## HTTP заглавия (Helmet)

- **CSP** без `unsafe-inline` за скриптове; външни домейни се добавят само за конфигурираните интеграции (GA4/GTM/Ads/Meta/AdSense/CAPTCHA). `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`. `style-src 'unsafe-inline'` е нужен за анимациите (inline стилове) — не позволява изпълнение на код.
- HSTS (production), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, без `X-Powered-By`.
- Забележка: GTM може да зарежда произволни тагове — при добавяне на тагове в GTM разширете CSP в `server/src/config/security.ts`.

## Входни данни

- Всеки endpoint валидира с **Zod** (непознатите полета се премахват; типовете са строги).
- `sanitizeRequest` премахва ключове с `$`/`.` и `__proto__` (NoSQL injection, prototype pollution); `strictQuery` в Mongoose.
- Търсенето escape-ва regex символите.
- Текстовите полета отхвърлят опасни HTML тагове; React escape-ва изхода; markdown се рендерира с `react-markdown` **без** суров HTML; JSON-LD се сериализира безопасно.
- Изображенията в съдържанието са само локални пътища `/images/...` (без path traversal, без външни URL).
- CSV износът е защитен от formula injection.
- Лимит на тялото: 200 KB JSON.

## API

- Строг CORS allowlist (`APP_URL` + `CORS_ORIGINS`), `credentials: true`.
- Rate limiting: глобален (300/15 мин), запитвания (5/час), вход (10/15 мин), аналитика (60/мин), админ (300/мин). Store-ът е в паметта (без Redis по изискване) — при няколко инстанции лимитите са за инстанция; ползвайте sticky sessions или лимит на ниво nginx/CDN.
- Всички `/api/v1/admin/*` изискват валидна сесия + CSRF; least privilege — публичните endpoints връщат само публикувано съдържание и публични настройки.
- Централизиран error handler: без stack traces и вътрешни съобщения в production; логовете маскират пароли, бисквитки, имейли и телефони.

## Форма за запитване (anti-spam)

Honeypot поле, минимално време за попълване (3 s), rate limit, проверка на произхода, CAPTCHA по избор (Cloudflare Turnstile / hCaptcha / reCAPTCHA, сървърна проверка).

## Инфраструктура

- Контейнери без root, read-only файлова система, `no-new-privileges`, health checks.
- Тайните са само в `server/.env` (никога в клиента или в git — вж. `.gitignore`/`.dockerignore`).
- TLS 1.2/1.3, HSTS, OCSP stapling.
- Audit log на входове, промени на съдържание, настройки, запитвания и износи.

## Error monitoring (точка за интеграция)

`ERROR_MONITORING_DSN` е предвидена променлива. За Sentry: инсталирайте `@sentry/node` и `@sentry/react`, инициализирайте в `server/src/server.ts` и `client/src/main.tsx`, и подайте грешките от `errorHandler` и `ErrorBoundary.componentDidCatch`. Не изпращайте лични данни (`sendDefaultPii: false`).

## Препоръчителни проверки

```bash
npm audit --omit=dev
npm outdated
```
