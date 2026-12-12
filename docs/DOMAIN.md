# Домейн, DNS и SSL

## DNS записи

| Тип            | Име        | Стойност                    |
| -------------- | ---------- | --------------------------- |
| A              | `@`        | публичен IPv4 на сървъра    |
| A              | `www`      | същият IPv4                 |
| AAAA           | `@`, `www` | IPv6 (ако има)              |
| CAA (по избор) | `@`        | `0 issue "letsencrypt.org"` |

Изчакайте разпространението (`dig +short вашдомейн.bg`).

## Конфигурация

- `server/.env`: `APP_URL=https://вашдомейн.bg`, `DOMAIN=вашдомейн.bg`, `DOMAIN_WWW=www.вашдомейн.bg`.
- `APP_URL` определя canonical адресите, sitemap, robots, Open Graph и CORS.

## SSL (Let's Encrypt)

```bash
DOMAIN=вашдомейн.bg EMAIL=you@вашдомейн.bg ./deploy/init-letsencrypt.sh
```

Скриптът създава временен сертификат, стартира nginx, издава реален сертификат за `вашдомейн.bg` и `www.вашдомейн.bg` (HTTP-01) и презарежда nginx. Услугата `certbot` проверява за подновяване на всеки 12 часа.

## Пренасочвания (301)

| От                          | Към                     |
| --------------------------- | ----------------------- |
| `http://…`                  | `https://вашдомейн.bg…` |
| `https://www.вашдомейн.bg…` | `https://вашдомейн.bg…` |
| `/път/` (trailing slash)    | `/път` (Node сървърът)  |
| `/index.html`               | `/`                     |

TLS 1.2/1.3, HSTS (2 години), OCSP stapling. След като всичко работи стабилно, може да добавите домейна в HSTS preload списъка.

## Cloudflare (по избор)

При Cloudflare proxy използвайте режим **Full (strict)** и задайте `TRUST_PROXY=2` (Cloudflare + nginx).
