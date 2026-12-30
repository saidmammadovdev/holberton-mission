#!/usr/bin/env bash
# Co-op serverini Docker konteyneri kimi qurur və ya yeniləyir. İstifadə: bash server/docker.sh <proxy-nin şəbəkəsi>
set -euo pipefail
net=${1:?usage: docker.sh PROXY_NETWORK}
cd "$(dirname "$0")"
docker build -q -t holberton-mp .
docker rm -f holberton-mp >/dev/null 2>&1 || true
docker run -d --name holberton-mp --restart unless-stopped --network "$net" --memory 200m --read-only --cap-drop ALL --security-opt no-new-privileges --log-opt max-size=5m --log-opt max-file=2 holberton-mp
