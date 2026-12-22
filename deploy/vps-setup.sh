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
NEW_WORKER="${2:-}"
WORKER=/opt/heracles-worker
WORKER_PORT=3200

say()  { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m!! %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31mERRO: %s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Rode como root."

# ------------------------------------------------------------------ bash heracles-setup.sh --asaas
# Grava a chave do Asaas no .env do worker (digitada aqui, não aparece na tela) e liga a cobrança.
if [ "${1:-}" = "--asaas" ]; then
  E="$WORKER/.env"
  [ -f "$E" ] || die "Worker ainda não instalado: rode bash deploy/enviar.sh no PC antes."
  # aspas simples: a chave do Asaas tem "$" e o Docker Compose trocaria por variável vazia
  set_env() { grep -v "^$1=" "$E" > "$E.tmp"; printf "%s='%s'\n" "$1" "$2" >> "$E.tmp"; mv "$E.tmp" "$E"; chmod 600 "$E"; }
  read -rp "Ambiente do Asaas [production/sandbox] (Enter = production): " AENV
  AENV="${AENV:-production}"
  [[ "$AENV" =~ ^(production|sandbox)$ ]] || die "Use production ou sandbox."
  read -rsp "Cole a chave de API do Asaas (não aparece) e Enter: " AKEY; echo
  [[ "$AKEY" == \$aact_* ]] || die "Chave não parece do Asaas (começa com \$aact_)."
  read -rp "Ligar a cobrança automática agora? [s/N] " ON
  set_env BILLING_ENV "$AENV"
  # uma chave por ambiente: a de produção não some quando você testa no sandbox
  if [ "$AENV" = sandbox ]; then set_env ASAAS_API_KEY_SANDBOX "$AKEY"; else set_env ASAAS_API_KEY "$AKEY"; fi
  if [[ "${ON:-n}" =~ ^[sS] ]]; then set_env BILLING_ENABLED true; else set_env BILLING_ENABLED false; fi
  unset AKEY
  (cd "$WORKER" && docker compose up -d --force-recreate 2>&1 | tail -1)
  sleep 3
  curl -fsS "http://127.0.0.1:$WORKER_PORT/api/health"; echo
  TOKEN="$(grep '^ASAAS_WEBHOOK_TOKEN=' "$E" | cut -d= -f2-)"
  echo
  echo "No Asaas > Integrações > Webhooks, crie um webhook de Cobranças:"
  echo "  URL:   https://$DOMAIN/api/asaas/webhook"
  echo "  Token de autenticação: $TOKEN"
  echo "  Eventos: PAYMENT_RECEIVED, PAYMENT_CONFIRMED, PAYMENT_OVERDUE, PAYMENT_DELETED"
  [ "$AENV" = sandbox ] && echo "  (no sandbox: cadastre o mesmo webhook em sandbox.asaas.com)"
  exit 0
fi

# ------------------------------------------------------------------ bash heracles-setup.sh --email
# Configura o envio pelo servidor de e-mail da VPS no .env do worker. A senha não aparece na tela.
if [ "${1:-}" = "--email" ]; then
  E="$WORKER/.env"
  [ -f "$E" ] || die "Worker ainda não instalado: rode bash deploy/enviar.sh no PC antes."
  # aspas simples: o Docker Compose não mexe em "$" dentro delas
  set_env() { grep -v "^$1=" "$E" > "$E.tmp"; printf "%s='%s'\n" "$1" "$2" >> "$E.tmp"; mv "$E.tmp" "$E"; chmod 600 "$E"; }
  read -rp "Remetente (Enter = noreply@$DOMAIN): " FROM
  FROM="${FROM:-noreply@$DOMAIN}"
  read -rp "Usuário SMTP (Enter = $FROM): " SUSER
  SUSER="${SUSER:-$FROM}"
  # IFS= mantém espaços no começo e no fim da senha
  IFS= read -rsp "Senha SMTP (não aparece) e Enter: " SPASS; echo
  [ -n "$SPASS" ] || die "Senha SMTP vazia."
  read -rp "E-mail que recebe aviso de lead novo (Enter = contato@$DOMAIN): " LEADTO
  LEADTO="${LEADTO:-contato@$DOMAIN}"
  # aspa simples ou "\" no fim quebrariam o .env: recusa antes de gravar qualquer coisa
  for V in "$FROM" "$SUSER" "$SPASS" "$LEADTO"; do
    [[ "$V" != *\'* && "$V" != *\\ ]] || die "Aspa simples (') ou barra invertida no fim não são aceitas. Troque o valor (a senha, no painel de e-mail)."
  done
  set_env MAIL_FROM "$FROM"
  set_env SMTP_USER "$SUSER"
  set_env SMTP_PASS "$SPASS"
  set_env SMTP_HOST host.docker.internal
  set_env SMTP_PORT 587
  # o Postfix da VPS serve hoje o certificado de mail.alura.net.br (o único válido), e o nome precisa
  # bater. Trocar quando houver certificado de mail.heraclesfit.com.br.
  set_env SMTP_TLS_SERVERNAME mail.alura.net.br
  set_env MAIL_REPLY_TO "contato@$DOMAIN"
  set_env LEAD_NOTIFY_EMAIL "$LEADTO"
  sed -i '/^BREVO_API_KEY=/d' "$E"
  unset SPASS V
  (cd "$WORKER" && docker compose up -d --build --force-recreate 2>&1 | tail -3)
  sleep 3
  curl -fsS "http://127.0.0.1:$WORKER_PORT/api/health"; echo
  exit 0
fi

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
    access_log /www/wwwlogs/heraclesfit.log;
    error_log /www/wwwlogs/heraclesfit.error.log;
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
    location /api/ {
        proxy_pass http://127.0.0.1:$WORKER_PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        client_max_body_size 1m;
        proxy_read_timeout 60s;
    }
    # áreas logadas, links de conta e demo: fora do Google (o robots.txt só pede, isto garante)
    location ~ ^/(app|gym|master|login|auth|demo|status|motion-lab)(/|\$) {$hdr
        add_header X-Robots-Tag \"noindex, nofollow\" always;
        add_header Cache-Control \"no-cache\";
        # =404 no fim: o index.html é servido aqui mesmo (sem desvio interno que perde o cabeçalho)
        try_files \$uri /index.html =404;
    }
    location ^~ /.well-known/ {$hdr
        default_type text/plain;
        charset utf-8;
        try_files \$uri =404;
    }
    location ~ ^/(robots|humans)\.txt\$ {$hdr
        charset utf-8;
        try_files \$uri =404;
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

# ------------------------------------------------------------------ worker (cobrança Asaas + rotinas)
say "Worker"
mkdir -p "$WORKER"
if [ -n "$NEW_WORKER" ] && [ -d "$NEW_WORKER" ]; then
  rm -rf "$WORKER/src"
  cp -r "$NEW_WORKER/src" "$NEW_WORKER/package.json" "$NEW_WORKER/package-lock.json" \
        "$NEW_WORKER/Dockerfile" "$NEW_WORKER/docker-compose.yml" "$WORKER/"
  [ -f "$NEW_WORKER/service-account.json" ] && cp "$NEW_WORKER/service-account.json" "$WORKER/service-account.json"
fi
# o container roda como uid 10001 (sem conta na VPS): só ele e o root leem a chave
[ -f "$WORKER/service-account.json" ] && chown 10001:10001 "$WORKER/service-account.json" && chmod 600 "$WORKER/service-account.json"
mkdir -p "$WORKER/backups" && chown 10001:10001 "$WORKER/backups" && chmod 700 "$WORKER/backups"
# segredos: criados uma vez, só root lê. A chave do Asaas entra com: bash /root/heracles-setup.sh --asaas
if [ ! -f "$WORKER/.env" ]; then
  umask 077
  cat > "$WORKER/.env" <<EOF
BILLING_ENABLED=false
BILLING_ENV=production
ASAAS_API_KEY=
ASAAS_WEBHOOK_TOKEN=$(openssl rand -hex 24)
EOF
fi
chmod 600 "$WORKER/.env"
if [ -f "$WORKER/service-account.json" ] && [ -f "$WORKER/Dockerfile" ]; then
  (cd "$WORKER" && docker compose up -d --build --quiet-pull 2>&1 | tail -3)
  sleep 3
  curl -fsS "http://127.0.0.1:$WORKER_PORT/api/health" && echo
else
  warn "Falta a conta de serviço do Firebase: worker NÃO subiu."
  warn "Console Firebase > Configurações do projeto > Contas de serviço > Gerar nova chave privada."
  warn "Salve o .json na pasta do projeto no PC e rode bash deploy/enviar.sh de novo."
fi

say "Pronto: https://$DOMAIN"
