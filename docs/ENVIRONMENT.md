# Environment конфигурация

Всички тайни са **само** в `server/.env`. Клиентът получава единствено публични стойности през `/api/v1/settings/public`. Конфигурацията се валидира със Zod при стартиране (`server/src/config/env.ts`); празен низ = липсваща стойност.

## Задължителни в production

| Променлива                                | Изискване                                |
| ----------------------------------------- | ---------------------------------------- |
| `NODE_ENV`                                | `production`                             |
| `APP_URL`                                 | започва с `https://`                     |
| `MONGODB_URI`                             | MongoDB Atlas connection string          |
| `SESSION_SECRET`                          | ≥ 32 символа (HMAC на сесийните токени)  |
| `COOKIE_SECRET`                           | ≥ 32 символа (подписване на бисквитките) |
| `CAPTCHA_SITE_KEY` + `CAPTCHA_SECRET_KEY` | само ако `CAPTCHA_ENABLED=true`          |

## Всички променливи

| Група         | Променливи                                                                                                                                                                                                    | Бележки                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Сървър        | `NODE_ENV`, `PORT` (5000), `HOST`, `TRUST_PROXY` (1), `LOG_LEVEL`                                                                                                                                             |                                                              |
| Адреси        | `APP_NAME`, `APP_URL`, `API_URL`, `CLIENT_URL`, `DOMAIN`, `DOMAIN_WWW`, `CORS_ORIGINS`                                                                                                                        | `APP_URL` се добавя автоматично в CORS allowlist             |
| Фирма         | `COMPANY_NAME`, `COMPANY_LEGAL_NAME`, `COMPANY_EIK`, `COMPANY_VAT_NUMBER`, `COMPANY_ADDRESS`, `COMPANY_CITY`, `COMPANY_COUNTRY`, `COMPANY_EMAIL`, `COMPANY_PHONE`, `COMPANY_WEBSITE`, `COMPANY_WORKING_HOURS` | могат да се презапишат от админ панела                       |
| Социални      | `COMPANY_FACEBOOK_URL`, `COMPANY_INSTAGRAM_URL`, `COMPANY_LINKEDIN_URL`, `COMPANY_YOUTUBE_URL`                                                                                                                |                                                              |
| База          | `MONGODB_URI`                                                                                                                                                                                                 |                                                              |
| Сесии         | `SESSION_SECRET`, `COOKIE_SECRET`, `SESSION_TTL_HOURS` (12)                                                                                                                                                   |                                                              |
| Администратор | `ADMIN_INITIAL_NAME`, `ADMIN_INITIAL_EMAIL`, `ADMIN_INITIAL_PASSWORD`                                                                                                                                         | само при празна база; изтрийте паролата след това            |
| SMTP          | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`, `NOTIFICATION_EMAIL`, `SEND_CLIENT_CONFIRMATION`                                                  | SMTP е активен при `SMTP_HOST` + `SMTP_FROM_EMAIL`           |
| Интеграции    | `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `GOOGLE_ANALYTICS_ID`, `GOOGLE_TAG_MANAGER_ID`, `GOOGLE_ADS_ID`, `GOOGLE_ADS_CONVERSION_LABEL`, `META_PIXEL_ID`                                         | публични идентификатори                                      |
| Реклами       | `ADS_ENABLED` (false), `ADSENSE_CLIENT_ID`                                                                                                                                                                    |                                                              |
| CAPTCHA       | `CAPTCHA_ENABLED` (false), `CAPTCHA_PROVIDER` (`turnstile`/`hcaptcha`/`recaptcha`), `CAPTCHA_SITE_KEY`, `CAPTCHA_SECRET_KEY`                                                                                  | тайният ключ остава в backend                                |
| Rate limit    | `RATE_LIMIT_WINDOW_MS` (15 мин), `RATE_LIMIT_MAX_REQUESTS` (300), `QUOTE_RATE_LIMIT_MAX` (5/час), `LOGIN_RATE_LIMIT_MAX` (10/15 мин)                                                                          |                                                              |
| GDPR          | `COOKIE_CONSENT_VERSION` (1), `ANALYTICS_RETENTION_DAYS` (395), `AUDIT_LOG_RETENTION_DAYS` (365)                                                                                                              | увеличете версията при промяна на политиката → ново съгласие |
| Backup        | `BACKUP_ENABLED` (false), `BACKUP_RETENTION_DAYS` (14), `BACKUP_DIR`                                                                                                                                          |                                                              |
| Клиент        | `SERVE_CLIENT` (false), `CLIENT_DIST_PATH`                                                                                                                                                                    | в Docker: `true`                                             |
| Мониторинг    | `ERROR_MONITORING_DSN`                                                                                                                                                                                        | точка за интеграция                                          |

## Клиент (`client/.env`)

| Променлива                  | Описание                                   |
| --------------------------- | ------------------------------------------ |
| `VITE_API_URL`              | празно = същият домейн                     |
| `VITE_SITE_NAME`            | име до зареждане на настройките            |
| `VITE_DEV_API_PROXY`        | адрес на API за Vite proxy в development   |
| `VITE_SHOW_AD_PLACEHOLDERS` | placeholder рекламни блокове в development |

## Приоритет на настройките

**Админ панел → Настройки** > `server/.env` > вградени стойности по подразбиране. Празно поле в панела = използва се стойността от `.env` (показана като подсказка). Кешът на настройките е 30 s.
