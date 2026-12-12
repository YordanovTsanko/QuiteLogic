# Инсталация и локална разработка

## 1. Изисквания

- **Node.js 26 LTS** (Active LTS към декември 2026; минимално поддържана версия 22.22). С `nvm`: `nvm install && nvm use` (чете `.nvmrc`).
- **npm 10+**. Проектът използва npm workspaces (`client`, `server`) и един `package-lock.json` в корена — не смесвайте с yarn/pnpm.
- **MongoDB**: Atlas (препоръчително и за development) или локално чрез `docker compose -f docker-compose.dev.yml up mongo`.

## 2. Инсталация

```bash
npm ci
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Минимална `server/.env` за development:

```env
MONGODB_URI=mongodb://localhost:27017/business-studio
ADMIN_INITIAL_EMAIL=admin@example.bg
ADMIN_INITIAL_PASSWORD=Smenete-Me-2026
COMPANY_EMAIL=hello@example.bg
```

## 3. Стартиране

```bash
npm run dev
```

- Сайт: http://localhost:5173 (Vite проксира `/api` и `/sitemap.xml` към API сървъра)
- API: http://localhost:5000/api/v1
- OpenAPI/Swagger: http://localhost:5000/api/docs
- Админ: http://localhost:5173/admin

Сървърът работи и **без** `MONGODB_URI` (само за преглед на интерфейса) — тогава съдържанието показва състояние „не може да се зареди“, а health check-ът връща 503.

## 4. Полезни команди

| Команда                               | Описание                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------- |
| `npm run dev`                         | API + клиент с hot reload                                                 |
| `npm run build`                       | Production build на двете части                                           |
| `npm run setup:admin`                 | Създава първия администратор от `.env`                                    |
| `npm run seed`                        | Зарежда началното съдържание в празните колекции                          |
| `npm run seed -w server -- --missing` | Добавя липсващите начални записи (по slug), без да променя съществуващите |
| `npm run backup -w server`            | Ръчен backup на бизнес колекциите                                         |
| `npm run images`                      | Генерира наново placeholder изображенията                                 |
| `npm run check`                       | Typecheck + lint + format + тестове + build                               |

## 5. Избрани версии (проверени декември 2026)

| Пакет                       | Версия         | Бележка                                                           |
| --------------------------- | -------------- | ----------------------------------------------------------------- |
| React / React DOM           | 19.3.1         |                                                                   |
| React Router                | 8.5.3          | изисква Node ≥ 22.22                                              |
| Vite                        | 8.4.1          | Rolldown bundler                                                  |
| TypeScript                  | 6.0.3          | 7.0 (native) все още не се поддържа от typescript-eslint (`<6.1`) |
| Tailwind CSS                | 4.3.5          | CSS-first конфигурация (`@theme`)                                 |
| Motion                      | 15.0.0         | наследник на Framer Motion                                        |
| TanStack Query              | 5.108.4        |                                                                   |
| React Hook Form / Zod       | 7.92.0 / 4.6.7 | Zod с български locale                                            |
| Recharts                    | 3.11.3         | само в админ панела (отделен chunk)                               |
| jQuery                      | 4.1.0          | динамично зареждане, изолиран ефект                               |
| Express                     | 5.3.0          | нативна обработка на async грешки                                 |
| Mongoose                    | 9.13.2         | MongoDB driver 7                                                  |
| Helmet / express-rate-limit | 8.3.0 / 8.7.5  |                                                                   |
| argon2                      | 0.45.2         | Argon2id                                                          |
| Nodemailer                  | 10.6.3         |                                                                   |
| Pino                        | 10.4.0         | structured logging                                                |
| Vitest / Playwright         | 5.1.2 / 1.65.2 |                                                                   |
| ESLint                      | 10.16.0        | flat config                                                       |

Шрифт: **Manrope Variable** (самостоятелно хостван чрез Fontsource). Проверено покритие на цялата българска азбука, вкл. „ѝ/Ѝ“. Onest и Plus Jakarta Sans бяха отхвърлени: Onest няма „ѝ“, а Plus Jakarta Sans няма кирилица. При `lang="bg"` шрифтът използва българските локализирани форми на буквите (напр. „д“, „л“, „в“).

Версиите са фиксирани точно в `package.json` и заключени в `package-lock.json`. Обновяване: `npm outdated`, после проверка с `npm run check` и `npm run test:e2e`.
