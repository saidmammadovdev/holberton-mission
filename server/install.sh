#!/usr/bin/env bash
# Ubuntu 24.04-də co-op serverini qurur və ya yeniləyir. Root kimi: bash server/install.sh
set -euo pipefail
cd "$(dirname "$0")"
apt-get update && apt-get install -y nodejs npm caddy
id holberton >/dev/null 2>&1 || useradd --system --no-create-home holberton
mkdir -p /opt/holberton-mp
cp index.js rooms.js package.json package-lock.json /opt/holberton-mp/
(cd /opt/holberton-mp && npm ci --omit=dev)
cp holberton-mp.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable holberton-mp && systemctl restart holberton-mp
# Mövcud Caddy ayarları silinmir: blok yoxdursa sonuna əlavə olunur
grep -q '^mp\.qatman\.tech' /etc/caddy/Caddyfile 2>/dev/null || { echo; cat Caddyfile; } >> /etc/caddy/Caddyfile
systemctl reload caddy || systemctl restart caddy
sleep 2; systemctl --no-pager --lines=5 status holberton-mp
