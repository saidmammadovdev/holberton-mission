// Co-op-da Checker: bir oyunçu (adətən host) hamını hədəf kimi hesablayır, qalanları onun vəziyyətini təkrarlayır.
import { EV } from './events.js';

const RATE = .06, HOLD = 5.2; // HOLD: tutulma səhnəsi qədər gözləmə (san)
const num = Number.isFinite;

export class Team {
  // o: {coop, mates, checker, player, world, bus, exit, state() , time(), setTime(v)}
  constructor(o) {
    Object.assign(this, o); this.on = false;
    // Checker-in şəxsi hadisələri (gördü, itirdi, tutdu) yalnız aid olduğu oyunçuya çatır
    this.proxy = {
      on: (t, f) => this.bus.on(t, f),
      emit: (type, p) => {
        const mine = this.target === this.me;
        if (type === EV.PLAYER_CAUGHT) return this.catch();
        if (!mine && (type === EV.PLAYER_SPOTTED || type === EV.PLAYER_LOST)) return this.coop.event({ k: type === EV.PLAYER_SPOTTED ? 'spot' : 'lose' }, this.target);
        this.bus.emit(type, p);
      },
    };
    this.bus.on(EV.NOISE_MADE, (n) => { if (this.puppet) this.coop.event({ k: 'noise', x: n.x, z: n.z, r: n.radius }, this.auth); });
  }
  get me() { return this.coop.room?.you; }
  get auth() { return this.coop.room?.auth; }
  get puppet() { return this.on && this.auth !== this.me; }
  start() { this.on = true; this.snap = null; this.busy = this.t = 0; this.target = this.me; this.habit = new Map(); this.final = false; this.checker.bus = this.proxy; }
  stop() { if (!this.on) return; this.on = false; this.checker.bus = this.bus; this.checker.puppet = false; }

  // Hədəf ola biləcək oyunçular
  players() {
    const p = this.player, out = [], state = this.state();
    if (state === 'play' || state === 'pause') out.push({ id: this.me, pos: p.pos, y: p.y, hidden: p.hidden, desk: p.desk, lit: p.lit });
    for (const s of this.mates.slots) {
      const b = s.id && s.buf.at(-1); if (!b) continue; const pos = { x: b.x, z: b.z };
      out.push({ id: s.id, pos, y: b.y, hidden: b.c ? pos : null, desk: b.c ? this.world.items[b.d] : null, lit: !!b.l });
    }
    return out;
  }
  // Görünən > yaxın > gizlənməyən; cari hədəf bir az üstündür ki, tez-tez dəyişməsin
  pick(list) {
    const c = this.checker; let best = null, score = 1e9;
    for (const q of list) {
      const k = Math.hypot(q.pos.x - c.pos.x, q.pos.z - c.pos.z) - (c.canSee(q) ? 100 : 0) + (q.hidden && !q.desk ? 50 : 0) - (q.id === this.target ? 4 : 0);
      if (k < score) { score = k; best = q; }
    }
    return best;
  }
  catch() {
    if (this.busy > 0) return; this.busy = HOLD;
    if (this.target === this.me) this.bus.emit(EV.PLAYER_CAUGHT); else { this.coop.event({ k: 'caught' }, this.target); this.onCatch?.(this.target); this.coop.event({ k: 'mate', id: this.target }); }
  }
  // Son qaçış başlayır
  hunt() { this.final = true; }

  update(dt) {
    if (!this.on) return; const c = this.checker, state = this.state(); c.puppet = this.puppet;
    if (state === 'ready' || state === 'dying') { if (!this.puppet && state === 'dying') this.send(dt); return; }
    if (this.puppet) {
      const s = this.snap; if (!s) return; const look = s.g === this.me ? this.player.pos : this.mates.pos(s.g);
      c.mirror(dt, s, look ? { x: look.x, y: 1.5, z: look.z } : null, this.player.pos); this.ramp(dt, s.r); return;
    }
    const list = this.players();
    // Gizlənmə vərdişi hamı üçün yadda qalır
    for (const q of list) if (q.id !== this.me) { if (q.desk && this.habit.get(q.id) !== q.desk) c.noteHide(q.desk); this.habit.set(q.id, q.desk || null); }
    if (this.busy > 0) { this.busy -= dt; const mine = this.target === this.me; if (!mine) { this.ramp(dt, true); c.sync(dt, 0); } if (this.busy <= 0 && !c.hunt) c.startPatrol({ pos: c.pos }, true); this.send(dt); return; }
    this.ramp(dt, false);
    const q = this.pick(list); if (!q) return; this.target = q.id;
    if (this.final && !c.hunt) c.startHunt(q, this.exit);
    c.update(dt, q); this.send(dt);
  }
  // Başqasını tutanda bıçaqlı qol qalxır ki, hamı görsün
  ramp(dt, up) { const m = this.checker.model, k = Math.max(0, Math.min(1, m.raise + (up ? dt * 2.5 : -dt * 1.6))); if (this.state() !== 'dying') m.raise = m.cut = m.hoist = k; }
  send(dt) {
    if ((this.t -= dt) > 0) return; this.t = RATE; const c = this.checker, r = (v) => Math.round(v * 100) / 100;
    this.coop.net.send({ t: 'ck', x: r(c.pos.x), z: r(c.pos.z), a: r(c.yaw), s: c.state, g: this.target, st: c.stun > 0 ? 1 : 0, h: c.hunt ? 1 : 0, q: c.silent ? 1 : 0, r: this.busy > 0 && this.target !== this.me ? 1 : 0, tm: r(this.time()) });
  }
  receive(s) { if (!this.puppet || ![s.x, s.z, s.a].every(num)) return; this.snap = s; if (num(s.tm)) this.setTime(s.tm); }

  // Checker-i hesablamayanın istəkləri
  zap(sec) { if (this.puppet) this.coop.event({ k: 'zap', sec }, this.auth); }
  freed(sec) { this.busy = 0; if (this.puppet) this.coop.event({ k: 'freed', sec }, this.auth); }
  inspect(desk) { if (this.puppet) { this.coop.event({ k: 'insp', d: this.world.items.indexOf(desk) }, this.auth); return true; } return this.checker.inspect(desk); }
  summon() { if (this.puppet) { this.coop.event({ k: 'summon' }, this.auth); return 'walk'; } this.target = this.me; return this.checker.summon(this.player); }
  // Digər oyunçulardan gələn hadisə
  event({ id, e }) {
    if (e.k === 'spot') return this.bus.emit(EV.PLAYER_SPOTTED); if (e.k === 'lose') return this.bus.emit(EV.PLAYER_LOST);
    if (e.k === 'caught') return this.bus.emit(EV.PLAYER_CAUGHT); if (e.k === 'mate') return this.onCatch?.(e.id);
    if (e.k === 'usb') return this.onUsb?.(e.sec);
    if (this.puppet || !this.on) return; const c = this.checker, q = this.players().find(p => p.id === id); if (!q) return;
    if (e.k === 'noise' && [e.x, e.z, e.r].every(num)) c.hear(e.x, e.z, e.r);
    else if (e.k === 'insp' && this.world.items[e.d]?.type === 'hide') { this.target = id; c.inspect(this.world.items[e.d]); }
    else if (e.k === 'summon') { this.target = id; c.summon(q); }
    else if ((e.k === 'zap' || e.k === 'freed') && num(e.sec)) { if (e.k === 'freed') { this.busy = 0; c.stun = 0; } c.zap(Math.min(8, e.sec), q); }
  }
}
