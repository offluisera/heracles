#!/usr/bin/env bash
# Rodar no PC (Git Bash), na pasta do projeto:   bash deploy/enviar.sh
# Gera o build (usa o .env do PC), manda o dist/ para a VPS e roda o vps-setup.sh lá.
# Pede a senha do SSH (2 vezes, ou nenhuma com chave SSH). Rode de novo para atualizar o site.
set -euo pipefail

VPS="${VPS:-root@193.202.85.89}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cd "$ROOT"

[ -f .env ] || { echo "Falta o .env (copie do .env.example)."; exit 1; }
if grep -qiE '^VITE_DEMO_MODE=["'"'"']?true' .env; then
  echo "VITE_DEMO_MODE=true no .env. Nunca suba o demo para produção."; exit 1
fi

echo "==> Build"
npm run build

echo "==> Empacotando"
mkdir -p "$TMP/bundle"
cp -r dist "$TMP/bundle/dist"
cp deploy/vps-setup.sh "$TMP/bundle/"
tar -C "$TMP/bundle" -czf "$TMP/heracles.tgz" .
echo "pacote: $(du -h "$TMP/heracles.tgz" | cut -f1)"

echo "==> Enviando para $VPS"
scp "$TMP/heracles.tgz" "$VPS:/root/heracles.tgz"

echo "==> Instalando na VPS"
ssh -t "$VPS" 'set -e
  rm -rf /root/heracles-novo && mkdir -p /root/heracles-novo
  tar -xzf /root/heracles.tgz -C /root/heracles-novo
  rm -f /root/heracles.tgz
  bash /root/heracles-novo/vps-setup.sh /root/heracles-novo/dist
  rm -rf /root/heracles-novo'
