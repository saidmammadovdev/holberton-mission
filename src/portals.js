// Hansı xanalar (1x1 m) gözdən görünə bilər: baxış otaqdan otağa yalnız açıq keçidlərdən (portal) keçir.
// Three.js-dən asılı deyil. Həmişə ehtiyatlıdır: şübhə varsa, xana görünən sayılır.
import { SIZE, ROOMS, WALLS, DOORS } from './layout.js';

export const GW = SIZE.w, GH = SIZE.d;
const PAD = .3, HALF = .85, TAU = Math.PI * 2; // PAD: keçidin kənarına əlavə (qapı arxası bir az tez açılır), HALF: xananın radiusu + ehtiyat
const wrap = (a) => a - TAU * Math.round(a / TAU);

// İki otağın ortaq kənarı: divar varsa yalnız boşluqları, yoxdursa hamısı açıqdır
function openings() {
  const out = ROOMS.map(() => []);
  const link = (i, j, dir, at, a, b) => {
    if (b - a < .5) return; const spans = []; const walls = WALLS.filter(w => w.dir === dir && w.at === at && w.from < b && w.to > a);
    if (!walls.length) spans.push([a, b]); else for (const w of walls) for (const [g0, g1] of w.gaps || []) if (g0 < b && g1 > a) spans.push([Math.max(a, g0), Math.min(b, g1)]);
    for (const [s, e] of spans) { const door = DOORS.find(d => d.dir === dir && (dir === 'x' ? d.z === at && d.x > s && d.x < e : d.x === at && d.z > s && d.z < e))?.id; out[i].push({ to: j, dir, at, a: s, b: e, side: 1, door }); out[j].push({ to: i, dir, at, a: s, b: e, side: -1, door }); }
  };
  ROOMS.forEach((r, i) => ROOMS.forEach((q, j) => { if (r.z1 === q.z0) link(i, j, 'x', r.z1, Math.max(r.x0, q.x0), Math.min(r.x1, q.x1)); if (r.x1 === q.x0) link(i, j, 'z', r.x1, Math.max(r.z0, q.z0), Math.min(r.z1, q.z1)); }));
  return out;
}

export class Portals {
  constructor() {
    this.doors = openings(); this.see = new Uint8Array(GW * GH); this.wedges = ROOMS.map(() => []);
    this.room = new Int8Array(GW * GH).fill(-1); for (let z = 0; z < GH; z++) for (let x = 0; x < GW; x++) this.room[z * GW + x] = ROOMS.findIndex(r => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
  }

  // see: 1 görünür, 0 yox. Göz binadan kənardadırsa hamısı 1
  update(x, z, locks = []) {
    const { see, room, wedges } = this, home = ROOMS.findIndex(r => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1); if (home < 0) return see.fill(1);
    for (const w of wedges) w.length = 0; this.x = x; this.z = z; this.locks = locks; this.visit(home, null, 0);
    for (let cz = 0, i = 0; cz < GH; cz++) for (let cx = 0; cx < GW; cx++, i++) {
      const list = room[i] < 0 ? null : wedges[room[i]]; if (!list || !list.length) { see[i] = 0; continue; }
      const dx = cx + .5 - x, dz = cz + .5 - z, d = Math.hypot(dx, dz); let ok = d <= HALF;
      if (!ok) { const a = Math.atan2(dz, dx), h = Math.asin(HALF / d); for (const w of list) if (!w || Math.abs(wrap(a - w[0])) <= w[1] + h) { ok = true; break; } }
      see[i] = ok ? 1 : 0;
    }
    return see;
  }
  // w: [istiqamət, yarım bucaq]; null: hər tərəf
  visit(i, w, depth) {
    this.wedges[i].push(w); if (depth > 9) return;
    for (const p of this.doors[i]) {
      if (p.door && this.locks.includes(p.door)) continue;
      const across = p.dir === 'x' ? this.z : this.x, along = p.dir === 'x' ? this.x : this.z, dist = (p.at - across) * p.side; // keçidə qədər; mənfi: arxada
      if (Math.abs(dist) < .5 && along > p.a - PAD && along < p.b + PAD) { if (dist >= 0 && depth < 3) this.visit(p.to, null, depth + 1); continue; } // qapının ağzında: qonşu otaq tam açıqdır
      if (dist <= 0) continue;
      const ang = (s) => p.dir === 'x' ? Math.atan2(p.at - this.z, s - this.x) : Math.atan2(s - this.z, p.at - this.x), a0 = ang(p.a - PAD), size = wrap(ang(p.b + PAD) - a0); let mid = a0 + size / 2, half = Math.abs(size) / 2;
      if (w) { const m = wrap(mid - w[0]), lo = Math.max(m - half, -w[1]), hi = Math.min(m + half, w[1]); if (hi <= lo) continue; mid = w[0] + (lo + hi) / 2; half = (hi - lo) / 2; }
      this.visit(p.to, [mid, half], depth + 1);
    }
  }
}
