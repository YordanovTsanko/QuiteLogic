# База данни (MongoDB + Mongoose)

Единствената база е MongoDB (Atlas в production). Не се използват PostgreSQL, MySQL или Redis.

## Модели

| Модел            | Колекция        | Предназначение                                              | Индекси                                                                |
| ---------------- | --------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| `Admin`          | admins          | администратори (Argon2id хеш, lockout)                      | `email` unique                                                         |
| `AdminSession`   | adminsessions   | server-side сесии (HMAC на токена, CSRF токен)              | `tokenHash` unique, `admin`, **TTL `expiresAt`**                       |
| `Quote`          | quotes          | запитвания, статус, бележки, източник, статус на известието | `createdAt`, `status+createdAt`, `isRead`, `notification.status`, text |
| `PageView`       | pageviews       | анонимни посещения                                          | **TTL `createdAt`** (`ANALYTICS_RETENTION_DAYS`), `pageType`, `path`   |
| `AnalyticsEvent` | analyticsevents | CTA кликове, конверсии                                      | **TTL `createdAt`**, `name`                                            |
| `Service`        | services        | услуги                                                      | `slug` unique, `isPublished+order`                                     |
| `Project`        | projects        | проекти (`isPlaceholder` за примерните)                     | `slug` unique, `isPublished+featured+order`                            |
| `Category`       | categories      | категории за проекти/блог                                   | `type+slug` unique                                                     |
| `BlogPost`       | blogposts       | статии (markdown)                                           | `slug` unique, `isPublished+publishedAt`                               |
| `FAQ`            | faqs            | често задавани въпроси                                      | `isPublished+order`                                                    |
| `SiteSettings`   | sitesettings    | единичен документ `key: main`                               | `key` unique                                                           |
| `AuditLog`       | auditlogs       | журнал на административните действия                        | **TTL `createdAt`** (`AUDIT_LOG_RETENTION_DAYS`), `action`             |

`CookieConsent` модел **не е създаден съзнателно**: съгласието се пази в браузъра (localStorage) и няма обоснована необходимост от сървърно съхранение. Ако юристът изиска доказуемост, добавете модел с анонимен ID, версия, категории и дата (без IP).

## Минимизиране на данните

- Не се пазят пълни IP адреси (само анонимизирани в журнала и сесиите).
- Аналитиката не съдържа User-Agent, IP или бисквитки; `visitorId` е случаен UUID само при съгласие.
- TTL индексите изтриват автоматично изтеклите сесии, старата аналитика и стария журнал.

## Backup стратегия

1. **MongoDB Atlas Cloud Backup (основна):** включете _Continuous Cloud Backup_ (point-in-time restore). Препоръка: дневни снимки × 7 дни, седмични × 4, месечни × 12.
2. **Логически backup (допълнителен):** `BACKUP_ENABLED=true` → веднъж на 24 ч бизнес колекциите се експортират в `BACKUP_DIR/<дата>/*.jsonl.gz` (EJSON), стари архиви се трият след `BACKUP_RETENTION_DAYS`. Ръчно: `npm run backup -w server` (или `npm run backup:prod -w server`).
3. Пазете копие извън сървъра (напр. S3/B2 с криптиране) и тествайте възстановяването периодично.

Възстановяване на логически backup (пример с `mongoimport` от MongoDB Database Tools):

```bash
gunzip -c backups/2026-12-04T00-00-00-000Z/quotes.jsonl.gz | mongoimport --uri "$MONGODB_URI" --collection quotes --mode upsert
```

## Начално съдържание

`server/src/seeders/data/*` — услуги, примерни проекти, статии, FAQ на български. Зареждат се само в празни колекции; редакциите в админ панела никога не се презаписват.
