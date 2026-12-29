# Quiet Logic

Премиум уебсайт и административна платформа за българско дигитално и софтуерно студио.

**React 19 + TypeScript + Vite 8 · Node.js 26 LTS + Express 5 · MongoDB Atlas + Mongoose 9 · Docker + Nginx (HTTPS)**

- Публичен сайт на български: начало, услуги (отделни landing страници), проекти, за нас, процес, блог, контакти, правни страници, 404.
- Тъмен лилав дизайн с градиенти, glow ефекти, glassmorphism, анимации (Motion) и изолиран jQuery ефект; поддръжка на `prefers-reduced-motion`.
- Форма за запитване с валидация (frontend + backend), honeypot, rate limiting, CAPTCHA по избор; запис в MongoDB и имейл известие.
- Административен панел `/admin`: табло с реална анонимна аналитика, управление на запитвания (статуси, бележки, архив, CSV), CRUD за услуги/проекти/категории/блог/FAQ, настройки (фирма, SEO, интеграции, реклами), смяна на парола, журнал на действията.
- Сигурност: Argon2id, server-side сесии в HttpOnly + Secure + SameSite=Strict бисквитки, CSRF токен, Helmet + динамичен CSP, строг CORS, защита от NoSQL injection и XSS, brute-force защита.
- SEO и скорост: **server-side rendering** на публичните страници с предварително заредени данни (пълен HTML за търсачките, CLS = 0), метаданни и JSON-LD, правилни HTTP статуси (вкл. 404), sitemap.xml, robots.txt, canonical, Open Graph.
- GDPR: банер за бисквитки с реален избор; GA4 / GTM / Google Ads / Meta Pixel / AdSense се зареждат само след съгласие.
- Всички падащи менюта са custom компоненти — **без native `<select>`** (ESLint правило го забранява).

> **Важно за съдържанието:** Проектите в базата са **примерни** (`isPlaceholder`), ясно обозначени на сайта с етикет „Примерен проект“. Не съдържат измислени клиенти, статистики или отзиви. Правните текстове са **чернови за юридическа проверка**.

---

## Съдържание

1. [Изисквания](#изисквания)
2. [Бърз старт (локално)](#бърз-старт-локално)
3. [Стартиране с Docker](#стартиране-с-docker)
4. [Конфигуриране на MongoDB Atlas](#mongodb-atlas)
5. [Създаване на администратор](#създаване-на-администратор)
6. [SMTP (имейл известия)](#smtp)
7. [Домейн и HTTPS](#домейн-и-https)
8. [Добавяне на реалните изображения](#добавяне-на-реалните-изображения)
9. [Google интеграции](#google-интеграции)
10. [Включване на рекламите](#реклами)
11. [Тестове](#тестове)
12. [Структура на проекта](#структура-на-проекта)
13. [Документация](#документация)

---

## Изисквания

| Инструмент | Версия                                                                           |
| ---------- | -------------------------------------------------------------------------------- |
| Node.js    | **26 LTS** (минимум 22.22) — вж. `.nvmrc`                                        |
| npm        | 10+ (един package manager за целия проект, npm workspaces + `package-lock.json`) |
| MongoDB    | Atlas (production) или локална 7/8 (development)                                 |
| Docker     | 24+ с Docker Compose v2 (по избор)                                               |

## Бърз старт (локално)

```bash
npm ci                                   # инсталира всички зависимости (client + server)
cp server/.env.example server/.env       # попълнете MONGODB_URI, ADMIN_INITIAL_* и др.
cp client/.env.example client/.env       # по избор
npm run dev                              # API: http://localhost:5000  ·  сайт: http://localhost:5173
```

При първо стартиране сървърът:

- създава администратора от `ADMIN_INITIAL_*` (само ако в базата няма администратор);
- зарежда началното съдържание (услуги, примерни проекти, статии, FAQ) **само в празни колекции**.

Без база данни? Стартирайте локална MongoDB: `docker compose -f docker-compose.dev.yml up mongo` и задайте `MONGODB_URI=mongodb://localhost:27017/business-studio`.

Полезни адреси в development:

- Swagger / OpenAPI: http://localhost:5000/api/docs
- Админ панел: http://localhost:5173/admin

Production build без Docker:

```bash
npm run build
cd server && NODE_ENV=production SERVE_CLIENT=true npm start   # сервира и клиента на :5000
```

## Стартиране с Docker

**Development** (локална MongoDB + hot reload):

```bash
docker compose -f docker-compose.dev.yml up
```

**Production** (Node API + Nginx с HTTPS + Certbot; базата е MongoDB Atlas):

```bash
cp server/.env.example server/.env        # NODE_ENV=production, APP_URL=https://вашдомейн.bg, секрети, MONGODB_URI
DOMAIN=вашдомейн.bg EMAIL=you@вашдомейн.bg ./deploy/init-letsencrypt.sh   # само първия път
DOMAIN=вашдомейн.bg docker compose up -d --build
```

Контейнерите работят като непривилегировани потребители, с health checks и graceful shutdown. Подробно: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## MongoDB Atlas

1. Създайте клъстер в [MongoDB Atlas](https://www.mongodb.com/atlas) (препоръчителен регион: Frankfurt `eu-central-1`).
2. **Database Access** → нов потребител с роля `readWrite` само за базата `business-studio`.
3. **Network Access** → добавете публичния IP на сървъра (избягвайте `0.0.0.0/0`).
4. **Connect → Drivers** → копирайте connection string в `MONGODB_URI`, като добавите името на базата:
   `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/business-studio?retryWrites=true&w=majority`
5. Включете **Continuous Cloud Backup** (вж. [docs/DATABASE.md](docs/DATABASE.md)).

Индексите (вкл. TTL за сесии, аналитика и журнал) се създават автоматично от Mongoose.

## Създаване на администратор

Няма публична регистрация. Първият администратор се създава по защитен начин от конфигурацията:

```bash
# в server/.env
ADMIN_INITIAL_NAME=Вашето име
ADMIN_INITIAL_EMAIL=admin@вашдомейн.bg
ADMIN_INITIAL_PASSWORD=Поне-12-символа-С-Главни-и-Цифри

npm run setup:admin           # или автоматично при стартиране на сървъра
```

След създаването **изтрийте `ADMIN_INITIAL_PASSWORD`** от `.env`. Повторно инициализиране е невъзможно, докато в базата има администратор. Паролата се сменя от **Админ → Профил**.

## SMTP

Попълнете `SMTP_*` в `server/.env` (напр. Google Workspace, Microsoft 365, Brevo, Mailgun, SES). При ново запитване:

1. запитването **винаги** се записва първо в MongoDB;
2. изпраща се известие до `NOTIFICATION_EMAIL` (или `COMPANY_EMAIL`);
3. при `SEND_CLIENT_CONFIRMATION=true` — потвърждение до клиента.

Грешка в SMTP не губи запитването: статусът на известието се вижда в детайлите, има бутон „Опитай отново“ и автоматичен повторен опит на 10 минути. Проверка: **Админ → Настройки → Система → Провери SMTP връзката**.

## Домейн и HTTPS

1. DNS: `A` запис за `вашдомейн.bg` и `www.вашдомейн.bg` → IP на сървъра (и `AAAA` при IPv6).
2. `APP_URL=https://вашдомейн.bg`, `DOMAIN=вашдомейн.bg` в `server/.env`.
3. `DOMAIN=вашдомейн.bg EMAIL=… ./deploy/init-letsencrypt.sh` — издава Let's Encrypt сертификат.
4. Nginx пренасочва HTTP → HTTPS и `www` → без `www` (301). Certbot подновява сертификата автоматично.

Подробно: [docs/DOMAIN.md](docs/DOMAIN.md).

## Добавяне на реалните изображения

Всички изображения са локални в `client/public/images/` (`logo/`, `hero/`, `projects/`, `services/`, `technologies/`, `backgrounds/`, `icons/`, `team/`, `placeholders/`, `blog/`, `og/`).

- **Проекти, услуги, статии:** копирайте файла (за предпочитане `.webp`/`.avif`, ширина ~1600 px за проекти) в съответната папка и въведете пътя в администрацията, напр. `/images/projects/moy-proekt.webp`. Махнете отметката „Примерен проект“.
- **Лого:** формите са в `client/src/components/layout/logo-shapes.ts` (горно меню, футър, админ). След промяна `npm run images` обновява `logo/`, favicon и Open Graph картинката.
- **Статични изображения (hero и др.):** заменете файла със същото име или обновете пътя в `client/src/config/media.ts` — единственото място с пътищата.
- **Open Graph:** `client/public/images/og/og-default.png` (1200×630, PNG/JPG).
- Липсващ файл автоматично се заменя с fallback изображение.
- Placeholder изображенията се генерират наново с `npm run images`.

## Google интеграции

Въведете публичните идентификатори в `server/.env` **или** в **Админ → Настройки → Интеграции** (панелът има приоритет):

| Интеграция            | Поле                                                   | Кога се зарежда              |
| --------------------- | ------------------------------------------------------ | ---------------------------- |
| Google Search Console | `GOOGLE_SITE_VERIFICATION`                             | meta таг, винаги             |
| Bing Webmaster Tools  | `BING_SITE_VERIFICATION`                               | meta таг, винаги             |
| Google Analytics 4    | `GOOGLE_ANALYTICS_ID` (G-…)                            | след съгласие „Аналитични“   |
| Google Tag Manager    | `GOOGLE_TAG_MANAGER_ID` (GTM-…)                        | след съгласие                |
| Google Ads            | `GOOGLE_ADS_ID` (AW-…) + `GOOGLE_ADS_CONVERSION_LABEL` | след съгласие „Маркетингови“ |
| Meta Pixel            | `META_PIXEL_ID`                                        | след съгласие „Маркетингови“ |

Google Consent Mode v2 е включен (по подразбиране `denied`). CSP се разширява автоматично само за конфигурираните услуги. Подаване на sitemap: `https://вашдомейн.bg/sitemap.xml`. Подробно: [docs/SEO.md](docs/SEO.md), [docs/ANALYTICS.md](docs/ANALYTICS.md).

## Реклами

По подразбиране са **изключени**. Включване: `ADS_ENABLED=true` + `ADSENSE_CLIENT_ID=ca-pub-…` или **Админ → Настройки → Реклами** (включване + рекламни слотове: AdSense, собствен или партньорски банер). Рекламите се показват само в блога (над/в средата/под статията, в списъка) — никога в hero секцията, формите или админ панела; AdSense се зарежда само след маркетингово съгласие и lazy (близо до екрана), със запазена височина срещу CLS. В development се показват placeholder блокове.

## Тестове

```bash
npm run typecheck          # TypeScript (server, client, e2e)
npm run lint               # ESLint (вкл. забрана на native <select>)
npm run format:check       # Prettier
npm test                   # unit + HTTP тестове (server) и компонентни тестове (client)
npm run test:integration   # интеграционни тестове с MongoDB в паметта (mongodb-memory-server)
npx playwright install chromium
npm run test:e2e           # E2E с Playwright (production build + SSR сървър + mock API), вкл. 16 responsive ширини
E2E_SCREENSHOTS=1 npm run test:e2e      # + screenshot-и в e2e/screenshots
npm run test:e2e:full      # пълен E2E срещу реален сървър и тестова MongoDB от server/.env
npm run check              # всичко без E2E
```

Подробно: [docs/TESTING.md](docs/TESTING.md).

## Структура на проекта

```text
business-studio/
├── client/                React + Vite (публичен сайт и админ панел)
│   ├── public/images/     всички изображения (локално)
│   └── src/
│       ├── app/           providers и маршрути
│       ├── components/    ui/ (Dropdown, Modal, Accordion, Toast…), layout/, home/, admin/, ads/, effects/
│       ├── config/        media.ts (пътища към изображенията), site.ts (навигация, списъци)
│       ├── hooks/ layouts/ pages/ services/ styles/ types/ utils/
│       └── entry-server.tsx   SSR (build → client/dist-server)
├── server/                Express API
│   ├── src/
│   │   ├── config/        env (Zod валидация), db, logger, CSP
│   │   ├── controllers/ middleware/ models/ routes/ services/ validators/
│   │   ├── jobs/          повторни известия, backup
│   │   ├── seeders/       администратор и начално съдържание
│   │   ├── docs/          OpenAPI спецификация
│   │   ├── app.ts         Express приложение
│   │   └── server.ts      стартиране и graceful shutdown

│   └── tests/             unit/, http/, integration/
├── e2e/                   Playwright тестове
├── deploy/                nginx шаблони, Let's Encrypt скрипт
├── scripts/               генератор на placeholder изображения
├── docs/                  подробна документация
├── docker-compose.yml     production
└── docker-compose.dev.yml development
```

## Документация

| Файл                                    | Съдържание                      |
| --------------------------------------- | ------------------------------- |
| [INSTALLATION.md](docs/INSTALLATION.md) | Инсталация и локална разработка |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md)     | Production deployment с Docker  |
| [DOMAIN.md](docs/DOMAIN.md)             | Домейн, DNS, SSL, пренасочвания |
| [ENVIRONMENT.md](docs/ENVIRONMENT.md)   | Всички environment променливи   |
| [DATABASE.md](docs/DATABASE.md)         | Модели, индекси, TTL, backup    |
| [SECURITY.md](docs/SECURITY.md)         | Мерки за сигурност              |
| [SEO.md](docs/SEO.md)                   | SEO архитектура                 |
| [ANALYTICS.md](docs/ANALYTICS.md)       | Аналитика, бисквитки, GDPR      |
| [ADMIN.md](docs/ADMIN.md)               | Ръководство за администратора   |
| [TESTING.md](docs/TESTING.md)           | Тестове и QA                    |
