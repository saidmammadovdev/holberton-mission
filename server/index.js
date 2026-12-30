// Co-op serveri: WebSocket. Caddy-nin arxasında 127.0.0.1-də dinləyir. Ayarlar: PORT, HOST, ORIGINS (vergüllə),
// TRUST_PROXY=1 (port açılmayan konteynerdə: oyunçunun IP-si proxy-nin X-Forwarded-For başlığındandır).
import { WebSocketServer } from 'ws';
import { Rooms } from './rooms.js';

const PORT = Number(process.env.PORT || 8787), HOST = process.env.HOST || '127.0.0.1';
const ORIGINS = (process.env.ORIGINS || 'https://saidmammadovdev.github.io,http://localhost:5173,http://127.0.0.1:5173').split(',');
const MAX_CONN = 400, PER_IP = 12, RATE = 45, FAILS = 12; // RATE: saniyədə mesaj, FAILS: səhv kod cəhdi

const rooms = new Rooms(), perIp = new Map();
const wss = new WebSocketServer({ host: HOST, port: PORT, maxPayload: 512, perMessageDeflate: false, verifyClient: ({ origin }) => ORIGINS.includes(origin) });

wss.on('connection', (ws, req) => {
  const local = process.env.TRUST_PROXY === '1' || /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress), ip = (local && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress;
  if (wss.clients.size > MAX_CONN || (perIp.get(ip) || 0) >= PER_IP) return ws.close(1013);
  perIp.set(ip, (perIp.get(ip) || 0) + 1);
  const client = { room: null, send(o, droppable) { if (ws.readyState === 1 && !(droppable && ws.bufferedAmount > 16384)) { if (o.t === 'err' && ++fails > FAILS) ws.close(1008); else ws.send(JSON.stringify(o)); } } };
  let fails = 0, budget = RATE * 2, at = Date.now(); ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (data) => {
    const now = Date.now(); budget = Math.min(RATE * 2, budget + (now - at) / 1000 * RATE); at = now; if (--budget < 0) return ws.close(1008);
    let m; try { m = JSON.parse(data); } catch { return ws.close(1003); }
    try { rooms.handle(client, m); } catch (e) { console.error(e); ws.close(1011); } // bir oyunçunun xətası hamını yıxmasın
  });
  ws.on('error', () => ws.terminate());
  ws.on('close', () => { rooms.drop(client); const n = perIp.get(ip) - 1; n ? perIp.set(ip, n) : perIp.delete(ip); });
});
// Cavab verməyən əlaqələr bağlanır
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);
wss.on('listening', () => console.log(`Co-op server: ws://${HOST}:${PORT}`));
