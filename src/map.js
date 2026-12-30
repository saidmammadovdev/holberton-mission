// Tab xəritəsi və radar: layout.js datasından çəkilir. Checker-i göstərmir, oyunu da dayandırmır.
import { SIZE, ROOMS, WALLS, solidSpans } from './layout.js';
import { t } from './i18n.js';

const K = 30, PAD = 20;

export class MapView {
  constructor() { this.el = document.getElementById('map'); this.el.width = SIZE.w * K + PAD * 2; this.el.height = SIZE.d * K + PAD * 2; this.c = this.el.getContext('2d'); this.open = false; this.t = 0; }
  toggle() { this.open = !this.open; this.t = 0; this.el.hidden = !this.open; }
  close() { if (this.open) this.toggle(); }

  // goals: getməli yerlər [{x, z}], locks: kilidli qapılar, rescue: dostun qapısı və ya null
  update(dt, { player, yaw, goals, locks, rescue }) {
    if (!this.open || (this.t -= dt) > 0) return; this.t = .06;
    const c = this.c, line = (dir, at, a, b, w, color) => { c.fillStyle = color; if (dir === 'x') c.fillRect(a * K, at * K - w / 2, (b - a) * K, w); else c.fillRect(at * K - w / 2, a * K, w, (b - a) * K); };
    c.setTransform(1, 0, 0, 1, PAD, PAD); c.clearRect(-PAD, -PAD, this.el.width, this.el.height); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const r of ROOMS) {
      const cor = r.id.startsWith('cor'), here = player.x >= r.x0 && player.x < r.x1 && player.z >= r.z0 && player.z < r.z1; c.fillStyle = here ? '#4a4338' : cor ? '#1d2028' : '#2b2f3a'; c.fillRect(r.x0 * K, r.z0 * K, (r.x1 - r.x0) * K, (r.z1 - r.z0) * K);
      c.save(); c.translate((r.x0 + r.x1) / 2 * K, (r.z0 + r.z1) / 2 * K); if (r.z1 - r.z0 > r.x1 - r.x0) c.rotate(-Math.PI / 2); c.fillStyle = cor ? '#aaa69c' : '#f3efe8'; c.font = `600 ${cor ? 26 : 34}px "Segoe UI", system-ui, sans-serif`; c.fillText(t('room.' + r.id), 0, 0); c.restore();
    }
    for (const w of WALLS) { for (const [a, b] of solidSpans(w)) line(w.dir, w.at, a, b, 7, '#d8d2c8'); if (w.exit) line(w.dir, w.at, ...w.gaps[0], 12, '#2bff7a'); }
    for (const l of locks) line(l.dir, l.dir === 'x' ? l.z : l.x, (l.dir === 'x' ? l.x : l.z) - 1, (l.dir === 'x' ? l.x : l.z) + 1, 13, '#ff3355');
    if (rescue) line('x', rescue.z, rescue.x - 1, rescue.x + 1, 14, '#e8b26a');
    for (const g of goals) { c.beginPath(); c.arc(g.x * K, g.z * K, 14, 0, 7); c.fillStyle = '#2bff7a'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#05060a'; c.stroke(); }
    c.translate(player.x * K, player.z * K); c.rotate(-yaw); c.beginPath(); c.moveTo(0, -25); c.lineTo(17, 19); c.lineTo(0, 9); c.lineTo(-17, 19); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#05060a'; c.stroke();
  }
}

// Sol yuxarıdakı dairəvi radar: oyunçu mərkəzdədir, baxdığı tərəf həmişə yuxarıdır
const SCALE = 17, R = 176; // bir metr neçə piksel, kətanın radiusu

export class Radar {
  constructor() { this.el = document.getElementById('radar'); this.c = this.el.getContext('2d'); this.t = 0; }
  // data() yalnız çəkiləndə çağırılır: {player, yaw, goals, locks, rescue, mates}; on=false olanda gizlənir
  update(dt, on, data) {
    this.el.hidden = !on; if (!on || (this.t -= dt) > 0) return; this.t = .033;
    const { player, yaw, goals, locks, rescue, mates } = data(), c = this.c, K = SCALE, line = (dir, at, a, b, w, color) => { c.fillStyle = color; if (dir === 'x') c.fillRect(a * K, at * K - w / 2, (b - a) * K, w); else c.fillRect(at * K - w / 2, a * K, w, (b - a) * K); };
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, R * 2, R * 2); c.save(); c.beginPath(); c.arc(R, R, R - 4, 0, 7); c.fillStyle = 'rgba(8,10,14,.72)'; c.fill(); c.clip();
    c.translate(R, R); c.rotate(yaw); c.translate(-player.x * K, -player.z * K);
    for (const r of ROOMS) { c.fillStyle = r.id.startsWith('cor') ? 'rgba(150,160,180,.16)' : 'rgba(150,160,180,.3)'; c.fillRect(r.x0 * K, r.z0 * K, (r.x1 - r.x0) * K, (r.z1 - r.z0) * K); }
    for (const w of WALLS) { for (const [a, b] of solidSpans(w)) line(w.dir, w.at, a, b, 5, '#cfc9bd'); if (w.exit) line(w.dir, w.at, ...w.gaps[0], 9, '#2bff7a'); }
    for (const l of locks) line(l.dir, l.dir === 'x' ? l.z : l.x, (l.dir === 'x' ? l.x : l.z) - 1, (l.dir === 'x' ? l.x : l.z) + 1, 9, '#ff3355');
    if (rescue) line('x', rescue.z, rescue.x - 1, rescue.x + 1, 10, '#e8b26a');
    c.restore();
    // Nöqtələr: dairədən kənardakılar kənarda qalır ki, istiqaməti görünsün
    const sin = Math.sin(yaw), cos = Math.cos(yaw), dot = (p, color, r) => { let x = (p.x - player.x) * K, y = (p.z - player.z) * K; [x, y] = [x * cos - y * sin, x * sin + y * cos]; const k = Math.min(1, (R - 18) / (Math.hypot(x, y) || 1)); c.beginPath(); c.arc(R + x * k, R + y * k, r, 0, 7); c.fillStyle = color; c.fill(); c.lineWidth = 3; c.strokeStyle = '#05060a'; c.stroke(); };
    for (const g of goals) dot(g, '#2bff7a', 9);
    for (const m of mates) dot(m, '#4fc3ff', 10);
    c.beginPath(); c.moveTo(R, R - 16); c.lineTo(R + 11, R + 12); c.lineTo(R, R + 6); c.lineTo(R - 11, R + 12); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#05060a'; c.stroke();
    c.beginPath(); c.arc(R, R, R - 4, 0, 7); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke();
  }
}
