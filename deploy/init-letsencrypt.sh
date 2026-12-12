#!/usr/bin/env sh
# Първоначално издаване на SSL сертификат от Let's Encrypt.
# Употреба: DOMAIN=example.bg EMAIL=admin@example.bg ./deploy/init-letsencrypt.sh
# Изпълнява се веднъж, след като DNS записите (A/AAAA за домейна и www) сочат към сървъра.
set -eu

: "${DOMAIN:?Задайте DOMAIN, напр. DOMAIN=example.bg}"
: "${EMAIL:?Задайте EMAIL за известия от Let's Encrypt}"
STAGING="${STAGING:-0}"
COMPOSE="docker compose"
CONF_DIR="./deploy/certbot/conf"
LIVE="$CONF_DIR/live/$DOMAIN"

mkdir -p "$LIVE" ./deploy/certbot/www

if [ ! -f "$LIVE/fullchain.pem" ]; then
  echo "→ Временен self-signed сертификат, за да стартира nginx…"
  docker run --rm -v "$PWD/deploy/certbot/conf:/etc/letsencrypt" --entrypoint openssl certbot/certbot \
    req -x509 -nodes -newkey rsa:2048 -days 1 \
    -keyout "/etc/letsencrypt/live/$DOMAIN/privkey.pem" \
    -out "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" -subj "/CN=localhost"
fi

echo "→ Стартиране на nginx…"
DOMAIN="$DOMAIN" $COMPOSE up -d --build client

echo "→ Изтриване на временния сертификат…"
docker run --rm -v "$PWD/deploy/certbot/conf:/etc/letsencrypt" --entrypoint sh certbot/certbot -c \
  "rm -rf /etc/letsencrypt/live/$DOMAIN /etc/letsencrypt/archive/$DOMAIN /etc/letsencrypt/renewal/$DOMAIN.conf"

STAGING_ARG=""
[ "$STAGING" = "1" ] && STAGING_ARG="--staging"

echo "→ Заявка за сертификат от Let's Encrypt…"
$COMPOSE run --rm --entrypoint certbot certbot certonly --webroot -w /var/www/certbot \
  $STAGING_ARG --email "$EMAIL" --agree-tos --no-eff-email \
  -d "$DOMAIN" -d "www.$DOMAIN"

echo "→ Презареждане на nginx…"
$COMPOSE exec client nginx -s reload
echo "✓ Готово. Сертификатът се подновява автоматично от услугата certbot."
