// Cibdəki əşyalar (1, 2, 3, 4) və onların hesabı. Three.js-dən asılı deyil, ona görə testlərdə də işləyir.
import { CFG } from './config.js';

export const SLOTS = ['gun', 'duck', 'coffee', 'usb'];

export class Inventory {
  constructor() { this.reset(); }
  reset() { this.slot = 0; this.gun = false; this.charge = 0; this.ducks = []; this.coffee = this.usb = 0; this.card = false; }
  get held() { return SLOTS[this.slot]; }
  count(kind) { return kind === 'gun' ? this.charge : kind === 'duck' ? this.ducks.length : this[kind]; }
  has(kind) { return kind === 'gun' ? this.gun : this.count(kind) > 0; }
  select(n) { this.slot = (n + SLOTS.length) % SLOTS.length; }
  // Götürüldüsə true; yer yoxdursa əşya yerində qalır. Əl boşdursa, götürülən əşya ələ keçir
  take(item) {
    if (item.type === 'card') return this.card = true;
    const G = CFG.gear, idle = !this.has(this.held), kind = item.type === 'cell' ? 'gun' : item.type;
    if (item.type === 'gun') { this.gun = true; this.charge = Math.min(G.gun.max, this.charge + G.gun.start); }
    else if (item.type === 'cell') { if (this.charge >= G.gun.max) return false; this.charge++; }
    else if (item.type === 'duck') this.ducks.push(item);
    else if (item.type === 'usb') this.usb++;
    else { if (this.coffee >= G.coffee) return false; this.coffee++; }
    if (idle && this.has(kind)) this.slot = SLOTS.indexOf(kind); return true;
  }
}

// Nişan: gözdən çıxan şüa hədəfin silindrinə (radius, 0..2.6 m hündürlük) dəyirmi. Divarı çağıran tərəf yoxlayır
export function aimed(eye, dir, at, range, radius) {
  const f = Math.hypot(dir.x, dir.z), dx = at.x - eye.x, dz = at.z - eye.z; if (f < .05 || Math.hypot(dx, dz) > range) return false;
  const along = (dx * dir.x + dz * dir.z) / f, side = Math.abs(dx * dir.z - dz * dir.x) / f, y = eye.y + dir.y / f * along;
  return along > 0 && side < radius && y > 0 && y < 2.6;
}

// Atılan əşya: divardan qayıdır, masanın üstünə düşə bilir. Səthə ilk dəyəndə true qaytarır
const R = .08, over = (c, x, z) => x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R;
export function toss(b, colliders, dt) {
  const n = Math.ceil(dt / .008), h = dt / n; let hit = false; // kiçik addım: nazik divardan keçməsin
  for (let i = 0; i < n && !b.rest; i++) {
    const solid = (x, z) => colliders.some(c => c.h > b.y + .01 && over(c, x, z));
    if (solid(b.x + b.vx * h, b.z)) b.vx *= -.35; else b.x += b.vx * h;
    if (solid(b.x, b.z + b.vz * h)) b.vz *= -.35; else b.z += b.vz * h;
    let floor = 0; for (const c of colliders) if (c.h <= b.y + .01 && over(c, b.x, b.z)) floor = Math.max(floor, c.h);
    b.vy -= 9.8 * h; b.y += b.vy * h; if (b.y > 3.2) { b.y = 3.2; b.vy = Math.min(0, b.vy); }
    if (b.y > floor) continue;
    b.y = floor; if (!b.landed) hit = b.landed = true; b.vx *= .55; b.vz *= .55; b.vy = b.vy < -1 ? -b.vy * .38 : 0;
    if (!b.vy && Math.hypot(b.vx, b.vz) < .15) b.rest = true;
  }
  return hit;
}
