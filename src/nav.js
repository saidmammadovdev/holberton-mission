// Toqquşma, görmə xətti (LOS) və A* yol tapma. Three.js-dən asılı deyil.
import { SIZE, DOORS, DOORWAYS, lockCollider, buildColliders } from './layout.js';

const CELL = 0.5, W = SIZE.w / CELL, H = SIZE.d / CELL, R = 0.38;

export class Nav {
  constructor() {
    this.base = buildColliders(); this.g = new Float32Array(W * H); this.from = new Int32Array(W * H); this.setLocks([]);
  }

  // Kilidlər dəyişəndə toqquşma, görmə və yol xəritəsi birlikdə yenilənir
  setLocks(ids) {
    this.locks = ids;
    this.colliders = [...this.base, ...DOORS.filter(d => ids.includes(d.id)).map(lockCollider)];
    this.blocked = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++)
      if (this.hits((i + .5) * CELL, (j + .5) * CELL, R)) this.blocked[j * W + i] = 1;
    // Yalnız spawn-dan çatılan xanalar keçərlidir (binanın xaricini kəsir)
    const reach = new Uint8Array(W * H), start = 13 / CELL * W + 1.5 / CELL, q = [start | 0]; reach[q[0]] = 1;
    while (q.length) {
      const c = q.pop(), x = c % W, y = (c / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = x + dx, b = y + dy, n = b * W + a;
        if (a < 0 || b < 0 || a >= W || b >= H || reach[n] || this.blocked[n]) continue;
        reach[n] = 1; q.push(n);
      }
    }
    for (let i = 0; i < reach.length; i++) if (!reach[i]) this.blocked[i] = 1;
    this.doorways = DOORWAYS.filter(d => this.free(d.x, d.z));
  }
  length(ax, az, bx, bz) { let d = 0, x = ax, z = az; for (const p of this.path(ax, az, bx, bz)) { d += Math.hypot(p.x - x, p.z - z); x = p.x; z = p.z; } return d; }

  hits(x, z, r) {
    for (const c of this.colliders) {
      const dx = x - Math.max(c.x0, Math.min(x, c.x1)), dz = z - Math.max(c.z0, Math.min(z, c.z1));
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  // Dairəni düzbucaqlılardan kənara itələyir; pos = {x, z}
  resolve(pos, r) {
    for (let pass = 0; pass < 2; pass++) for (const c of this.colliders) {
      if (c.open) continue;
      const cx = Math.max(c.x0, Math.min(pos.x, c.x1)), cz = Math.max(c.z0, Math.min(pos.z, c.z1));
      const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; pos.x += dx * k; pos.z += dz * k; continue; }
      const l = pos.x - c.x0, ri = c.x1 - pos.x, t = pos.z - c.z0, b = c.z1 - pos.z, m = Math.min(l, ri, t, b);
      if (m === l) pos.x = c.x0 - r; else if (m === ri) pos.x = c.x1 + r; else if (m === t) pos.z = c.z0 - r; else pos.z = c.z1 + r;
    }
  }

  // Hündür maneələrdən keçmədən a nöqtəsindən b görünürmü (plan üzrə)
  clear(ax, az, bx, bz) { return this.los(ax, 1.6, az, bx, 1.6, bz); }

  // 3D şüa / AABB (slab üsulu): canavarın görmə xətti. Yaddaş ayırmır, hər kadr çağırılır.
  los(ax, ay, az, bx, by, bz) {
    const dx = bx - ax || 1e-9, dy = by - ay || 1e-9, dz = bz - az || 1e-9;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      let a = (c.x0 - ax) / dx, b = (c.x1 - ax) / dx, t0 = Math.min(a, b), t1 = Math.max(a, b);
      a = (c.z0 - az) / dz; b = (c.z1 - az) / dz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
      a = -ay / dy; b = (c.h - ay) / dy; t0 = Math.max(t0, Math.min(a, b), 0); t1 = Math.min(t1, Math.max(a, b), 1);
      if (t0 <= t1) return false;
    }
    return true;
  }

  // Plan üzrə şüa: (dx, dz) istiqamətində ilk hündür maneəyə qədər məsafə
  // Aşağı baxan şüa hansı masanın üstünə düşür (v: vahid vektor)
  tabletop(x, y, z, v, max) {
    if (v.y > -.05) return max; let best = max;
    for (const c of this.colliders) { if (c.h > 1.3 || c.h >= y) continue; const t = (c.h - y) / v.y, a = x + v.x * t, b = z + v.z * t; if (t < best && a > c.x0 && a < c.x1 && b > c.z0 && b < c.z1) best = t; }
    return best;
  }
  ray(x, z, dx, dz, max) {
    dx ||= 1e-9; dz ||= 1e-9; let best = max;
    for (const c of this.colliders) {
      if (c.h < 1.3) continue; const a = (c.x0 - x) / dx, b = (c.x1 - x) / dx, p = (c.z0 - z) / dz, q = (c.z1 - z) / dz, t0 = Math.max(Math.min(a, b), Math.min(p, q)), t1 = Math.min(Math.max(a, b), Math.max(p, q));
      if (t0 <= t1 && t1 > 0 && t0 < best) best = Math.max(0, t0);
    }
    return best;
  }

  cell(x, z) { return Math.max(0, Math.min(H - 1, (z / CELL) | 0)) * W + Math.max(0, Math.min(W - 1, (x / CELL) | 0)); }
  center(c) { return { x: (c % W + .5) * CELL, z: (((c / W) | 0) + .5) * CELL }; }
  free(x, z) { return !this.blocked[this.cell(x, z)]; }

  nearestFree(x, z) {
    const c = this.cell(x, z); if (!this.blocked[c]) return c;
    let best = -1, bd = 1e9;
    for (let i = 0; i < this.blocked.length; i++) {
      if (this.blocked[i]) continue;
      const p = this.center(i), d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  walkable(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.15);
    for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; if (!this.free(ax + (bx - ax) * t, az + (bz - az) * t)) return false; }
    return true;
  }

  path(ax, az, bx, bz) {
    const s = this.nearestFree(ax, az), e = this.nearestFree(bx, bz);
    const { g, from, blocked } = this; g.fill(Infinity); g[s] = 0; from[s] = -1;
    const ex = e % W, ey = (e / W) | 0;
    const heap = [[0, s]];
    const push = it => { let i = heap.push(it) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= it[0]) break; heap[i] = heap[p]; i = p; } heap[i] = it; };
    const pop = () => {
      const top = heap[0], it = heap.pop(); if (!heap.length) return top;
      let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= it[0]) break; heap[i] = heap[c]; i = c; }
      heap[i] = it; return top;
    };
    while (heap.length) {
      const c = pop()[1]; if (c === e) break;
      const x = c % W, y = (c / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const a = x + dx, b = y + dy, n = b * W + a;
        if (a < 0 || b < 0 || a >= W || b >= H || blocked[n]) continue;
        if (dx && dy && (blocked[y * W + a] || blocked[b * W + x])) continue;
        const ng = g[c] + (dx && dy ? 1.414 : 1);
        if (ng < g[n]) { g[n] = ng; from[n] = c; const hx = Math.abs(a - ex), hy = Math.abs(b - ey); push([ng + Math.max(hx, hy) + .414 * Math.min(hx, hy), n]); }
      }
    }
    if (g[e] === Infinity) return [];
    const raw = []; for (let c = e; c !== -1; c = from[c]) raw.push(this.center(c)); raw.reverse();
    const out = []; let i = 0; // düz xətlə hamarlama
    while (i < raw.length - 1) { let j = Math.min(raw.length - 1, i + 24); while (j > i + 1 && !this.walkable(raw[i].x, raw[i].z, raw[j].x, raw[j].z)) j--; out.push(raw[j]); i = j; }
    return out.length ? out : [this.center(e)];
  }

  randomNear(x, z, r) {
    for (let i = 0; i < 25; i++) {
      const a = Math.random() * 6.283, d = 1 + Math.random() * r, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (px > 0 && pz > 0 && px < SIZE.w && pz < SIZE.d && this.free(px, pz)) return { x: px, z: pz };
    }
    return this.center(this.nearestFree(x, z));
  }
}
