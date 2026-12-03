#!/usr/bin/env bash
# HERACLES: publica o site estático (dist/) na VPS (Ubuntu + aaPanel Nginx). Idempotente.
# Uso (feito pelo enviar.sh): bash vps-setup.sh /caminho/do/dist
# Não mexe nos outros sites (Alura, FriendMatch): só cria /www/wwwroot/heraclesfit e um vhost próprio.
set -euo pipefail

DOMAIN="${DOMAIN:-heraclesfit.com.br}"
WWW="www.$DOMAIN"
PUBLIC_IP="${PUBLIC_IP:-193.202.85.89}"
SITE=/www/wwwroot/heraclesfit
ACME=/www/wwwroot/heraclesfit-acme
NEW_DIST="${1:-}"

say()  { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m!! %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31mERRO: %s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Rode como root."

# ------------------------------------------------------------------ arquivos
say "Arquivos do site"
mkdir -p "$SITE" "$ACME"
if [ -n "$NEW_DIST" ]; then
  [ -f "$NEW_DIST/index.html" ] || die "dist sem index.html: $NEW_DIST"
  rm -rf "$SITE.novo" && cp -r "$NEW_DIST" "$SITE.novo"
  # troca rápida: o site antigo fica em $SITE.anterior (para voltar, é só trocar de novo)
  rm -rf "$SITE.anterior"
  [ -d "$SITE" ] && mv "$SITE" "$SITE.anterior"
  mv "$SITE.novo" "$SITE"
fi
chown -R www:www "$SITE" "$ACME" 2>/dev/null || chmod -R a+rX "$SITE" "$ACME"
echo "site: $SITE"

# ------------------------------------------------------------------ Nginx do aaPanel
say "Nginx (aaPanel)"
NGINX=/www/server/nginx/sbin/nginx
VHOST=/www/server/panel/vhost/nginx
[ -x "$NGINX" ] || NGINX="$(command -v nginx || true)"
[ -n "$NGINX" ] || die "Nginx não encontrado."
[ -d "$VHOST" ] || VHOST=/etc/nginx/conf.d
CONF="$VHOST/heraclesfit.conf"

OTHER="$(grep -lsE "server_name[^;]*[[:space:]]$DOMAIN[[:space:];]" "$VHOST"/*.conf | grep -v "$CONF" || true)"
[ -z "$OTHER" ] || die "Outro vhost já usa $DOMAIN: $OTHER (site criado pelo aaPanel?). Apague-o no painel e rode de novo."

reload_nginx() {
  if "$NGINX" -t 2>/tmp/heracles-nginx.txt; then "$NGINX" -s reload; return 0; fi
  cat /tmp/heracles-nginx.txt; return 1
}

acme="
    location ^~ /.well-known/acme-challenge/ { root $ACME; }"
# Igual ao firebase.json: sw.js sem cache, assets/ com cache longo, SPA cai no index.html.
# add_header num location apaga os de fora, então cada location repete $hdr.
hdr="
        add_header Strict-Transport-Security \"max-age=31536000\" always;
        add_header X-Content-Type-Options \"nosniff\" always;
        add_header Referrer-Policy \"strict-origin-when-cross-origin\" always;
        add_header X-Frame-Options \"SAMEORIGIN\" always;"
site="
    root $SITE;
    index index.html;
    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml application/manifest+json;
    location = /sw.js {$hdr
        add_header Cache-Control \"no-cache\";
        try_files \$uri =404;
    }
    location = /index.html {$hdr
        add_header Cache-Control \"no-cache\";
    }
    location = /manifest.webmanifest {$hdr
        default_type application/manifest+json;
    }
    location /assets/ {$hdr
        add_header Cache-Control \"public, max-age=31536000, immutable\";
        try_files \$uri =404;
    }
    location / {$hdr
        try_files \$uri \$uri/ /index.html;
    }"

write_http() {
  cat > "$CONF" <<EOF
# HERACLES (gerado por deploy/vps-setup.sh) — HTTP
server {
    listen 80;
    server_name $DOMAIN $WWW;$acme$site
}
EOF
}
write_https() {
  local c=/etc/letsencrypt/live/$DOMAIN
  cat > "$CONF" <<EOF
# HERACLES (gerado por deploy/vps-setup.sh) — HTTPS
server {
    listen 80;
    server_name $DOMAIN $WWW;$acme
    location / { return 301 https://$DOMAIN\$request_uri; }
}
server {
    listen 443 ssl;
    server_name $WWW;
    ssl_certificate $c/fullchain.pem;
    ssl_certificate_key $c/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    return 301 https://$DOMAIN\$request_uri;
}
server {
    listen 443 ssl;
    server_name $DOMAIN;
    ssl_certificate $c/fullchain.pem;
    ssl_certificate_key $c/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;$site
}
EOF
}

if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then write_https; else write_http; fi
reload_nginx || { rm -f "$CONF"; reload_nginx || true; die "Config do Nginx inválida; removida (outros sites não foram afetados)."; }
echo "vhost: $CONF"

# ------------------------------------------------------------------ HTTPS (Let's Encrypt)
say "HTTPS"
dns_ok() { [ "$(getent ahostsv4 "$1" | awk '{print $1; exit}')" = "$PUBLIC_IP" ]; }
if [ ! -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
  if dns_ok "$DOMAIN" && dns_ok "$WWW"; then
    command -v certbot >/dev/null || { apt-get update -qq && apt-get install -y -qq certbot >/dev/null; }
    certbot certonly --webroot -w "$ACME" -d "$DOMAIN" -d "$WWW" \
      --non-interactive --agree-tos --register-unsafely-without-email --deploy-hook "$NGINX -s reload"
    write_https
    reload_nginx || die "Nginx não aceitou o HTTPS."
    echo "HTTPS ok (renova sozinho pelo certbot.timer)"
  else
    warn "DNS ainda não aponta para $PUBLIC_IP."
    warn "Na Cloudflare crie A '@' e A 'www' → $PUBLIC_IP, nuvem CINZA (DNS only)."
    warn "Depois rode de novo na VPS: bash /root/heracles-setup.sh"
  fi
else
  echo "certificado já existe"
fi
cp "$0" /root/heracles-setup.sh 2>/dev/null || true

say "Pronto: https://$DOMAIN"
