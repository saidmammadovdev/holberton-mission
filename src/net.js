// Co-op serveri ilə əlaqə. Tək oyun bundan asılı deyil: yalnız lobby açılanda qoşulur.
export const SERVER = 'wss://mp.qatman.tech';
// Lokal inkişafda lokal server; ?mp=ws://... yalnız lokal səhifədə işləyir ki, hazır link oyunçunu yad serverə yönəltməsin
export function serverUrl(loc) {
  if (!/^(localhost|127\.0\.0\.1)$/.test(loc.hostname)) return SERVER;
  const q = new URLSearchParams(loc.search).get('mp'); return q && /^wss?:\/\//.test(q) ? q : 'ws://localhost:8787';
}
export class Net {
  constructor(onMessage, onClose) { this.onMessage = onMessage; this.onClose = onClose; this.ws = null; }
  get open() { return this.ws?.readyState === 1; }
  connect(url) {
    if (this.open) return Promise.resolve();
    return new Promise((ok, fail) => {
      const ws = this.ws = new WebSocket(url), late = setTimeout(() => ws.close(), 6000);
      ws.onopen = () => { clearTimeout(late); ok(); };
      ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (this.ws === ws) this.onMessage(m); };
      ws.onclose = () => { clearTimeout(late); fail(new Error('closed')); if (this.ws !== ws) return; this.ws = null; this.onClose(); };
    });
  }
  send(o) { if (this.open) this.ws.send(JSON.stringify(o)); }
  close() { const ws = this.ws; this.ws = null; ws?.close(); }
}
