// "The Checker": başı monitor olan canavar və onun davranış avtomatı.
// PATROL -> INVESTIGATE_NOISE (NOISE_MADE) -> CHASE (görəndə) -> SEARCH (itirəndə) -> PATROL
import { CFG, STATE as S } from './config.js';
import { EV } from './events.js';
import { WAYPOINTS, roomAt } from './layout.js';
import { CheckerModel } from './checker-model.js';

const C = CFG.checker, rnd = (a, b) => a + Math.random() * (b - a);
const toDesk = (p, d) => Math.hypot(Math.max(0, Math.abs(p.x - d.x) - d.w / 2), Math.max(0, Math.abs(p.z - d.z) - d.d / 2));

export class Checker {
  constructor(scene, nav, bus) {
    this.habits = new Map(); this.checked = new Set();
    this.nav = nav; this.bus = bus; bus.on(EV.NOISE_MADE, (n) => this.hear(n.x, n.z, n.radius)); this.pos = { x: 0, z: 0 }; this.model = new CheckerModel(scene); this.group = this.model.group; this.reset();
  }

  reset() {
    [this.pos.x, this.pos.z] = C.spawn; this.yaw = -Math.PI / 2; this.state = S.PATROL; this.path = []; this.seen = 0; this.lost = 0; this.timer = 0; this.repath = 0; this.habits.clear(); this.checked.clear(); this.desk = this.hunch = this.hold = null; this.bend = 0; this.hunt = this.silent = this.slow = false; this.typing = this.exitPace = 0; this.grace = 0; this.warp = null; this.warpIn = 0; this.ambushIn = 35; this.look = null; this.grab = false; this.viewer = null; this.model.reset(); this.pause = 0; this.last = { ...this.pos }; this.sees = false; this.room = null; this.group.visible = true; this.sync(0, 0);
  }

  go(x, z) { this.path = this.nav.path(this.pos.x, this.pos.z, x, z); }

  // Səs eşitdi. loud >= 100 bütün binada eşidilir
  hear(x, z, radius) {
    if (this.warp || this.state === S.CHASE || Math.hypot(x - this.pos.x, z - this.pos.z) > radius) return;
    if (this.state === S.INVESTIGATE_NOISE && Math.hypot(x - this.last.x, z - this.last.z) < 1.5) return;
    this.desk = null; this.state = S.INVESTIGATE_NOISE; this.last = { x, z }; this.pause = 0; this.go(x, z); this.bus.emit(EV.CHECKER_ALERT, { strength: radius >= 100 ? 1 : .5 });
  }

  canSee(p) {
    if (p.hidden) return false;
    const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d > (p.light ? C.viewLit : C.viewDark)) return false;
    if (d > C.senseRadius && (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d < C.viewCos) return false;
    return this.nav.los(this.pos.x, 2.05, this.pos.z, p.pos.x, p.y - .1, p.pos.z);
  }

  // Eyni masada gizlənmək vərdişdir: learnAt-cı dəfə o, gəlib altına baxır. Neçənci dəfə olduğunu qaytarır
  noteHide(desk) { const n = (this.habits.get(desk) || 0) + 1; this.habits.set(desk, n); if (n >= C.learnAt) this.hunch = { desk, t: rnd(1.5, 4) }; return n; }

  // Masanın altını yoxlamağa gedir
  inspect(desk) {
    if (this.hunt || this.warp || this.desk === desk || (this.state === S.CHASE && this.sees)) return false;
    if (this.state === S.CHASE) this.bus.emit(EV.PLAYER_LOST); this.state = S.INVESTIGATE_NOISE; this.desk = desk; this.bend = 0; this.last = { x: desk.x, z: desk.z }; this.go(desk.x, desk.z); this.bus.emit(EV.CHECKER_ALERT, { strength: .6 }); return true;
  }

  // Oyunçunun yaxınlığındakı keçidin görünməyən tərəfində səssiz gözləyir
  ambush(player) {
    const p = player.pos, room = roomAt(p.x, p.z), spots = [];
    for (const d of this.nav.doorways) {
      const l = Math.hypot(d.x - p.x, d.z - p.z); if (l < 5 || l > 15) continue;
      for (const s of [-1, 1]) for (const e of [-1, 1]) { const a = e * (d.half + .6), b = s * .8, x = d.x + (d.dir === 'x' ? a : b), z = d.z + (d.dir === 'x' ? b : a); if (this.nav.free(x, z) && roomAt(x, z) !== room && !this.nav.clear(p.x, p.z, x, z)) spots.push({ x, z, yaw: Math.atan2(d.x - x, d.z - z) }); }
    }
    // Yalnız oyunçunun gözünə görünmədən çatdığı yer yarayır
    const hiddenWay = (s) => { let x = this.pos.x, z = this.pos.z; const way = this.nav.path(x, z, s.x, s.z);
      for (const q of way) { const n = Math.ceil(Math.hypot(q.x - x, q.z - z) / .5); for (let i = 1; i <= n; i++) if (this.nav.clear(p.x, p.z, x + (q.x - x) * i / n, z + (q.z - z) * i / n)) return false; x = q.x; z = q.z; }
      return way.length > 0;
    };
    for (let k = 0; k < 5 && spots.length; k++) {
      const s = spots.splice(Math.random() * spots.length | 0, 1)[0]; if (!hiddenWay(s)) continue;
      this.spot = s; this.state = S.AMBUSH; this.timer = rnd(...C.ambushWait); this.ambushIn = 45; this.go(s.x, s.z); return true;
    }
    return false;
  }

  // Son qaçış: oyunçunun yerini həmişə bilir. Ədalətli başlasın deyə arxadan, görünməyən yerdən çıxır
  startHunt(player, exit) {
    const p = player.pos, N = this.nav, mine = N.length(p.x, p.z, exit.x, exit.z); let best = null, score = 1e9;
    for (const [x, z] of WAYPOINTS) { const d = N.length(x, z, p.x, p.z); if (d < 11 || d > 30 || N.clear(x, z, p.x, p.z)) continue; const k = Math.abs(d - 15) + Math.max(0, mine + 5 - N.length(x, z, exit.x, exit.z)) * 3; if (k < score) { score = k; best = [x, z]; } }
    if (best) [this.pos.x, this.pos.z] = best; this.grace = best ? .8 : 3.5; this.warp = null; this.hunt = true; this.silent = false; this.desk = this.hunch = this.hold = null; this.state = S.CHASE; this.repath = 0; this.path = []; this.bus.emit(EV.PLAYER_SPOTTED);
  }
  // Çıxış terminalı ilk dəfə açılanda sürəti elə seçir ki, əmri yazmağa ən azı typeTime saniyə qalsın
  atExit(open, player) { if (open && !this.exitPace) this.exitPace = Math.min(C.hunt * .4, this.nav.length(this.pos.x, this.pos.z, player.pos.x, player.pos.z) / C.typeTime); this.typing = open ? this.exitPace : 0; }
  chaseDown(dt, player) {
    const p = player.pos, d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z); this.state = S.CHASE; this.viewer = p; this.look = { x: p.x, y: player.y, z: p.z }; this.sees = this.canSee(player);
    if ((this.repath -= dt) <= 0) { this.repath = .25; this.go(p.x, p.z); }
    if (player.hidden ? toDesk(this.pos, player.desk) < 1 : d < C.catchDist && this.nav.clear(this.pos.x, this.pos.z, p.x, p.z)) return this.bus.emit(EV.PLAYER_CAUGHT);
    this.grace -= dt; return this.follow(dt, this.grace > 0 ? 0 : this.typing ? this.typing : C.hunt * (this.slow ? .4 : 1), this.sees ? player : null);
  }

  // Kamera oyunçunu tapdı: ya piyada gəlir, ya da yaxındakı görünməyən nöqtəyə sıçrayır. 'jump' | 'walk' | null
  summon(player) {
    if (this.hunt || this.warp || this.state === S.CHASE) return null; const p = player.pos, N = this.nav, mine = N.length(this.pos.x, this.pos.z, p.x, p.z); this.last = { x: p.x, z: p.z }; this.desk = this.hunch = null; this.state = S.INVESTIGATE_NOISE; this.pause = 0;
    if (this.warpIn <= 0 && mine > 16 && Math.random() < CFG.pod.jump) {
      const spots = WAYPOINTS.filter(([x, z]) => { const d = N.length(x, z, p.x, p.z); return d > 9 && d < 16 && !N.clear(x, z, p.x, p.z); });
      if (spots.length) { this.warp = { t: 0, to: spots[Math.random() * spots.length | 0], done: false }; this.warpIn = 40; this.path = []; this.bus.emit(EV.CHECKER_WARP, true); return 'jump'; }
    }
    this.go(p.x, p.z); this.bus.emit(EV.CHECKER_ALERT, { strength: 1 }); return 'walk';
  }
  // Dağılır (0.5 san), yeni yerdə yığılır (0.5 san). Bu müddətdə görmür və tutmur
  warping(dt) {
    const w = this.warp; w.t += dt; if (!w.done && w.t >= .5) { w.done = true; [this.pos.x, this.pos.z] = w.to; this.yaw = this.want = Math.atan2(this.last.x - w.to[0], this.last.z - w.to[1]); this.bus.emit(EV.CHECKER_WARP, false); }
    this.path = []; this.seen = 0; this.look = null; this.sync(dt, 0); if (w.t >= 1) { this.warp = null; this.sync(0, 0); this.go(this.last.x, this.last.z); } return 0;
  }

  startPatrol(player, far) {
    this.desk = null; if (!far && this.ambushIn <= 0 && Math.random() < C.ambush && this.ambush(player)) return;
    this.state = S.PATROL; const d = ([x, z]) => Math.hypot(x - player.pos.x, z - player.pos.z), pick = () => WAYPOINTS[Math.random() * WAYPOINTS.length | 0];
    const three = [pick(), pick(), pick()].sort((a, b) => d(a) - d(b));
    const w = far ? three[2] : Math.random() < .4 ? three[0] : three[1]; this.go(...w);
  }

  update(dt, player) {
    if (this.hunt) return this.chaseDown(dt, player);
    this.ambushIn -= dt; this.warpIn -= dt; if (this.warp) return this.warping(dt); if (this.hunch && (this.hunch.t -= dt) <= 0) { if (player.desk === this.hunch.desk) this.inspect(this.hunch.desk); this.hunch = null; }
    const sees = this.sees = this.canSee(player), d = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    this.seen = sees ? this.seen + dt * (d < 4 ? 2 : 1) : Math.max(0, this.seen - dt);
    if (this.state !== S.CHASE && sees && this.seen > (this.state === S.AMBUSH ? .12 : C.reaction)) { this.state = S.CHASE; this.desk = null; this.checked.clear(); this.repath = 0; this.bus.emit(EV.PLAYER_SPOTTED); }

    // Baş oyunçunu izləyir. Gizlənəni və uzaqdakını yox: onda koridoru tarayır
    this.viewer = player.pos; this.look = !player.hidden && d < C.headTrack ? { x: player.pos.x, y: player.y, z: player.pos.z } : null;

    let speed = 0; this.hold = null; this.silent = false;
    if (this.state === S.CHASE) {
      speed = C.chase; this.lost = sees ? 0 : this.lost + dt;
      if (!player.hidden && this.lost < C.memory) this.last = { x: player.pos.x, z: player.pos.z };
      if ((this.repath -= dt) <= 0) { this.repath = .25; this.go(this.last.x, this.last.z); }
      if (this.lost > C.memory && (!this.path.length || Math.hypot(this.last.x - this.pos.x, this.last.z - this.pos.z) < 1) || this.lost > 7) { this.state = S.SEARCH; this.timer = C.searchTime; this.path = []; this.bus.emit(EV.PLAYER_LOST); }
      if (!player.hidden && d < C.catchDist && this.nav.clear(this.pos.x, this.pos.z, player.pos.x, player.pos.z)) return this.bus.emit(EV.PLAYER_CAUGHT);
    } else if (this.state === S.INVESTIGATE_NOISE) {
      speed = C.investigate;
      if (this.desk && toDesk(this.pos, this.desk) < 1.05) { // əyilib masanın altına baxır
        const k = this.desk; this.path = []; this.hold = Math.atan2(k.x - this.pos.x, k.z - this.pos.z); this.look = { x: k.x, y: .4, z: k.z };
        if ((this.bend += dt) > 1.2) { this.checked.add(k); this.desk = null; if (player.desk === k) return this.bus.emit(EV.PLAYER_CAUGHT); this.state = S.SEARCH; this.timer = C.searchTime * .6; }
      } else if (!this.path.length) { this.state = S.SEARCH; this.timer = C.searchTime * .7; }
    } else if (this.state === S.SEARCH) {
      speed = C.search; if ((this.timer -= dt) <= 0) this.startPatrol(player, true);
      else if (!this.path.length && (this.pause -= dt) <= 0) {
        // Öyrəndiyi masaları əvvəl yoxlayır
        for (const [k, n] of this.habits) if (n >= C.learnAt - 1 && !this.checked.has(k) && Math.hypot(k.x - this.last.x, k.z - this.last.z) < 8 && this.inspect(k)) return this.follow(dt, 0);
        const p = this.nav.randomNear(this.last.x, this.last.z, 4.5); this.go(p.x, p.z); this.pause = .9; }
    } else if (this.state === S.AMBUSH) {
      const l = Math.hypot(this.spot.x - this.pos.x, this.spot.z - this.pos.z); speed = l < 6 ? 1.25 : C.patrol; this.silent = l < 6; this.look = null;
      if (!this.path.length) { this.hold = this.spot.yaw; if ((this.timer -= dt) <= 0) this.startPatrol(player, true); }
    } else { speed = C.patrol; if (!this.path.length && (this.pause -= dt) <= 0) { this.startPatrol(player); this.pause = 1.2; } }

    const moved = this.follow(dt, speed, sees ? player : null);
    const r = roomAt(this.pos.x, this.pos.z); if (r && r !== this.room) { if (this.room && !this.silent) this.bus.emit(EV.CHECKER_ENTERED, r); this.room = r; }
    return moved;
  }

  turnTo(dt, want, moved = 0) {
    const a = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)); this.yaw += a * (1 - Math.exp(-(this.state === S.CHASE ? 10 : 5) * dt)); this.sync(dt, moved);
  }

  // Yol üzrə hərəkət və dönmə (açılış səhnəsi də bunu işlədir)
  follow(dt, speed, watch = null) { // watch: gözünü çəkmədiyi oyunçu
    let left = speed * dt, moved = 0;
    while (left > 1e-5 && this.path.length) {
      const t = this.path[0], dx = t.x - this.pos.x, dz = t.z - this.pos.z, l = Math.hypot(dx, dz);
      if (l < .02) { this.path.shift(); continue; }
      const s = Math.min(l, left); this.pos.x += dx / l * s; this.pos.z += dz / l * s; left -= s; moved += s; this.want = Math.atan2(dx, dz);
    }
    if (this.state === S.CHASE && watch) this.want = Math.atan2(watch.pos.x - this.pos.x, watch.pos.z - this.pos.z);
    else if (!moved) this.want = this.hold ?? this.yaw + Math.sin(performance.now() / 700) * .9; // ətrafa baxır
    this.turnTo(dt, this.want, moved); if (this.stepped && !this.silent) this.bus.emit(EV.CHECKER_STEP); return moved;
  }

  // Görünüş və animasiya checker-model.js-dədir
  sync(dt, moved) { this.stepped = this.model.update(dt, moved, { x: this.pos.x, z: this.pos.z, yaw: this.yaw, state: this.state, look: this.look, grab: this.grab, quiet: this.silent, bend: !!this.desk && this.bend > 0, viewer: this.viewer, warp: this.warp ? Math.max(0, 1 - Math.abs(this.warp.t - .5) * 2) : 0 }); }
}
