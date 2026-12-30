// Stress (0..1) və yalançı səslər. Stress qaranlıqda və Checker yaxın olanda artır, fənər yananda və uzaqda azalır.
import { CFG, STATE } from './config.js';
import { roomAt } from './layout.js';

const C = CFG.sanity, rnd = (a, b) => a + Math.random() * (b - a);

export class Sanity {
  constructor(audio, nav) { this.audio = audio; this.nav = nav; this.reset(); }
  reset() { this.value = 0; this.next = rnd(...C.first); this.queue = []; this.last = ''; this.heard = 0; }
  shock(v) { this.value = Math.min(1, this.value + v); }

  update(dt, player, checker, lights, busy) {
    const d = Math.hypot(checker.pos.x - player.pos.x, checker.pos.z - player.pos.z), chase = checker.state === STATE.CHASE;
    const lit = player.light || lights.tubes.some(l => l.mode !== 'dead' && (l.x - player.pos.x) ** 2 + (l.z - player.pos.z) ** 2 < 12);
    this.dark = !lit && !player.hidden; // masanın altı sığınacaqdır, qaranlıq orada qorxutmur
    const up = (this.dark ? C.dark : 0) + Math.max(0, 1 - d / C.near) * C.monster + (chase ? C.chase : 0);
    this.value = Math.max(0, Math.min(1, this.value + (up * C.rate || -C.calm) * dt)); this.audio.stress(dt, player.hidden ? Math.max(this.value, .3) : this.value, player.holding);

    // Növbədəki səslər oyun vaxtı ilə çalınır, ona görə fasilədə dayanır
    for (const q of this.queue) if ((q.in -= dt) <= 0) this.audio.ghostSound(q.kind, q.x, q.z);
    this.queue = this.queue.filter(q => q.in > 0);
    if ((this.next -= dt * (1 + this.value)) > 0) return;
    if (chase || busy || d < 8) { this.next = 3; return; } // əsl təhlükəni gizlətməsin
    this.next = this.imagine(player, checker) ? rnd(...C.gap) : 2;
  }

  // Boş koridorda, daha çox arxa tərəfdə bir nöqtə
  spot(player, checker) {
    let best = null, score = -9;
    for (let i = 0; i < 24; i++) {
      const a = rnd(0, 6.283), r = rnd(4.5, 11), x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r, room = roomAt(x, z);
      if (!room?.id.startsWith('cor') || !this.nav.free(x, z) || Math.hypot(checker.pos.x - x, checker.pos.z - z) < 6) continue;
      const s = -(Math.cos(a) * player.dir.x + Math.sin(a) * player.dir.z) + Math.random(); if (s > score) { score = s; best = { x, z }; }
    }
    return best;
  }
  imagine(player, checker) {
    const p = this.spot(player, checker); if (!p) return false;
    const kinds = ['step', 'knock', 'key'].filter(k => k !== this.last), kind = this.last = kinds[Math.random() * kinds.length | 0], add = (t, x = p.x, z = p.z) => this.queue.push({ kind, x, z, in: t });
    if (kind === 'step') { // sənə tərəf bir neçə addım, sonra qəfil sükut
      const n = 3 + (Math.random() * 4 | 0), dx = player.pos.x - p.x, dz = player.pos.z - p.z, l = Math.hypot(dx, dz); for (let i = 0; i < n; i++) add(i * .56 + rnd(0, .05), p.x + dx / l * i * .55, p.z + dz / l * i * .55);
    } else if (kind === 'knock') for (let i = 0; i < 3; i++) add(i * .34 + (i === 2 ? .25 : 0));
    else { let t = 0; const n = 7 + (Math.random() * 9 | 0); for (let i = 0; i < n; i++) add(t += rnd(.06, .2)); }
    this.heard++; this.shock(.04); return true;
  }
}
