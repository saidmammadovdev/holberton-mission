# Co-op server

A small WebSocket server: rooms of up to 4 players, ready and start, and relaying player positions. It keeps everything in memory.

Run it locally (the game on `http://localhost:5173` connects to it by itself):

```bash
cd server
npm install
npm start
```

## Deploy on Ubuntu 24.04 (mp.qatman.tech)

1. In Cloudflare add an `A` record: `mp` pointing to the server IP, with the proxy **off** (DNS only), so that Caddy can get its certificate.
2. From your computer, in the project folder, copy the server files:

```bash
scp server/index.js server/rooms.js server/package.json server/package-lock.json server/Caddyfile server/holberton-mp.service root@YOUR_SERVER:/tmp/
```

3. On the server, as root. Ubuntu's own `nodejs` package is version 18, which is enough here:

```bash
apt update && apt install -y nodejs npm caddy
useradd --system --no-create-home holberton
mkdir -p /opt/holberton-mp
cd /tmp
cp index.js rooms.js package.json package-lock.json /opt/holberton-mp/
cd /opt/holberton-mp && npm ci --omit=dev
cp /tmp/holberton-mp.service /etc/systemd/system/
cp /tmp/Caddyfile /etc/caddy/Caddyfile   # replaces the existing Caddyfile
systemctl daemon-reload
systemctl enable --now holberton-mp
systemctl reload caddy
```

4. Allow only SSH and the web ports:

```bash
ufw allow OpenSSH
ufw allow 80,443/tcp
ufw enable
```

Check it: `systemctl status holberton-mp` and `journalctl -u holberton-mp -f`.

## Settings

Environment variables: `PORT` (8787), `HOST` (127.0.0.1) and `ORIGINS`, a comma separated list of the sites that may connect. If you host the game somewhere else, add that address to `ORIGINS` in the service file.
