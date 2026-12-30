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
2. On the server, as root (run the same commands again to update):

```bash
git clone https://github.com/saidmammadovdev/holberton-mission.git || git -C holberton-mission pull
bash holberton-mission/server/install.sh
```

3. Allow only SSH and the web ports:

```bash
ufw allow OpenSSH
ufw allow 80,443/tcp
ufw enable
```

Check it: `systemctl status holberton-mp` and `journalctl -u holberton-mp -f`.

## Settings

Environment variables: `PORT` (8787), `HOST` (127.0.0.1) and `ORIGINS`, a comma separated list of the sites that may connect. If you host the game somewhere else, add that address to `ORIGINS` in the service file.
