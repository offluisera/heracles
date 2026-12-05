#!/usr/bin/env bash
# Rodar no PC (Git Bash), na pasta do projeto:   bash deploy/baixar-backup.sh
# Copia os backups do Firestore da VPS para ./backups-vps (só os que faltam).
# Cópia fora da VPS: se a VPS morrer, os dados não vão junto. Rode 1x por semana.
set -euo pipefail

VPS="${VPS:-root@193.202.85.89}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/backups-vps"
mkdir -p "$DEST"

echo "==> Listando backups em $VPS"
mapfile -t REMOTE < <(ssh "$VPS" 'ls /opt/heracles-worker/backups/ | grep -E "^firestore-[0-9-]+\.ndjson\.gz$"')
[ "${#REMOTE[@]}" -gt 0 ] || { echo "Nenhum backup na VPS."; exit 1; }

NEW=0
for f in "${REMOTE[@]}"; do
  [ -f "$DEST/$f" ] && continue
  scp -q "$VPS:/opt/heracles-worker/backups/$f" "$DEST/$f"
  gzip -t "$DEST/$f" || { echo "Arquivo com defeito: $f"; rm -f "$DEST/$f"; exit 1; }
  echo "baixado: $f"
  NEW=$((NEW + 1))
done
echo "==> $NEW novo(s). Total no PC: $(ls "$DEST" | wc -l). Pasta: $DEST"
