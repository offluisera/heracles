#!/usr/bin/env bash
# HERACLES: instala o Umami (analytics próprio) na VPS (Ubuntu + aaPanel Nginx). Idempotente.
# Uso, na VPS: bash /tmp/umami/instalar.sh   (com o docker-compose.yml na mesma pasta)
# Não mexe nos outros sites: só cria /opt/heracles-umami e um vhost próprio.
set -euo pipefail

DOMAIN="${DOMAIN:-analytics.heraclesfit.com.br}"
PUBLIC_IP="${PUBLIC_IP:-193.202.85.89}"
SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
APP=/opt/heracles-umami
ACME=/www/wwwroot/heraclesfit-analytics-acme
PORT=3300

say()  { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m!! %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31mERRO: %s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Rode como root."
[ -f "$SRC_DIR/docker-compose.yml" ] || die "Falta o docker-compose.yml em $SRC_DIR."
command -v docker >/dev/null && docker compose version >/dev/null 2>&1 || die "Docker com Compose não encontrado."

# ------------------------------------------------------------------ containers
say "Umami"
mkdir -p "$APP"
cp "$SRC_DIR/docker-compose.yml" "$APP/docker-compose.yml"
# segredos: criados uma vez, só root lê. Rodar de novo não troca as senhas.
if [ ! -f "$APP/.env" ]; then
  # o Postgres só aceita a senha com que o volume foi criado
  ! docker volume inspect heracles-umami_db-data >/dev/null 2>&1 \
    || die "O banco já existe mas $APP/.env sumiu: restaure o .env (senha nova não abre o banco antigo)."
  DB_PASS="$(openssl rand -hex 24)"
  SECRET="$(openssl rand -hex 32)"
  (
    umask 077
    cat > "$APP/.env" <<EOF
POSTGRES_PASSWORD=$DB_PASS
DATABASE_URL=postgresql://umami:$DB_PASS@db:5432/umami
APP_SECRET=$SECRET
EOF
  )
fi
chmod 600 "$APP/.env"
(cd "$APP" && docker compose up -d --quiet-pull)

echo "aguardando o Umami responder (a primeira vez cria o banco)..."
for _ in $(seq 1 60); do
  curl -fsS "http://127.0.0.1:$PORT/api/heartbeat" >/dev/null 2>&1 && break
  sleep 3
done
curl -fsS "http://127.0.0.1:$PORT/api/heartbeat" >/dev/null \
  || die "Umami não respondeu. Veja: cd $APP && docker compose logs --tail 50"

# ------------------------------------------------------------------ Nginx do aaPanel
say "Nginx (aaPanel)"
NGINX=/www/server/nginx/sbin/nginx
VHOST=/www/server/panel/vhost/nginx
[ -x "$NGINX" ] || NGINX="$(command -v nginx || true)"
[ -n "$NGINX" ] || die "Nginx não encontrado."
[ -d "$VHOST" ] || VHOST=/etc/nginx/conf.d
CONF="$VHOST/heracles-analytics.conf"
mkdir -p "$ACME"
chown -R www:www "$ACME" 2>/dev/null || chmod -R a+rX "$ACME"

OTHER="$(grep -lsE "server_name[^;]*[[:space:]]$DOMAIN[[:space:];]" "$VHOST"/*.conf | grep -v "$CONF" || true)"
[ -z "$OTHER" ] || die "Outro vhost já usa $DOMAIN: $OTHER (site criado pelo aaPanel?). Apague-o no painel e rode de novo."

reload_nginx() {
  if "$NGINX" -t 2>/tmp/heracles-nginx.txt; then "$NGINX" -s reload; return 0; fi
  cat /tmp/heracles-nginx.txt; return 1
}

acme="
    location ^~ /.well-known/acme-challenge/ { root $ACME; }"
hdr="
        add_header Strict-Transport-Security \"max-age=31536000\" always;
        add_header X-Content-Type-Options \"nosniff\" always;
        add_header Referrer-Policy \"strict-origin-when-cross-origin\" always;
        add_header X-Frame-Options \"SAMEORIGIN\" always;"

# sem certificado o painel não é exposto: a senha do login iria em texto puro
write_http() {
  cat > "$CONF" <<EOF
# HERACLES analytics (gerado por deploy/umami/instalar.sh) — HTTP
server {
    listen 80;
    server_name $DOMAIN;$acme
    location / { return 503; }
}
EOF
}
write_https() {
  local c=/etc/letsencrypt/live/$DOMAIN
  cat > "$CONF" <<EOF
# HERACLES analytics (gerado por deploy/umami/instalar.sh) — HTTPS
server {
    listen 80;
    server_name $DOMAIN;$acme
    location / { return 301 https://$DOMAIN\$request_uri; }
}
server {
    listen 443 ssl;
    server_name $DOMAIN;
    ssl_certificate $c/fullchain.pem;
    ssl_certificate_key $c/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    access_log /www/wwwlogs/heracles-analytics.log;
    error_log /www/wwwlogs/heracles-analytics.error.log;
    location / {$hdr
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-Host \$host;
        client_max_body_size 1m;
        proxy_read_timeout 60s;
    }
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
  if ! dns_ok "$DOMAIN"; then
    warn "DNS de $DOMAIN ainda não aponta para $PUBLIC_IP (na Cloudflare: registro A, nuvem CINZA)."
    warn "Depois rode de novo: bash $SRC_DIR/instalar.sh"
    exit 0
  fi
  command -v certbot >/dev/null || { apt-get update -qq && apt-get install -y -qq certbot >/dev/null; }
  certbot certonly --webroot -w "$ACME" -d "$DOMAIN" \
    --non-interactive --agree-tos --register-unsafely-without-email --deploy-hook "$NGINX -s reload"
  write_https
  reload_nginx || { write_http; reload_nginx || true; die "Nginx não aceitou o HTTPS."; }
  echo "HTTPS ok (renova sozinho pelo certbot.timer)"
else
  echo "certificado já existe"
fi

say "Pronto: https://$DOMAIN"
warn "Primeiro acesso: usuário admin, senha umami. TROQUE A SENHA AGORA (Settings > Profile)."
echo "Depois: Settings > Websites > Add website (heraclesfit.com.br) e copie o Website ID para VITE_UMAMI_WEBSITE_ID no .env do PC."
