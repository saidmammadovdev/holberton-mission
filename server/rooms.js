// Otaq məntiqi. Şəbəkədən asılı deyil (ona görə testdə də işləyir): client = { send(obj) }.
export const MAX = 4, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', LEN = 5;
const LEVELS = ['easy', 'normal', 'nightmare'];
// Şəbəkədən gələn hər şey mətn olmaya bilər: String({toString: 1}) xəta atıb serveri yıxardı
const str = (v) => typeof v === 'string' ? v : '';
export const cleanName = (s) => str(s).replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 12) || 'Player';
const num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;

export class Rooms {
  constructor({ rnd = Math.random, maxRooms = 200 } = {}) { this.rooms = new Map(); this.rnd = rnd; this.maxRooms = maxRooms; this.ids = 0; }

  handle(c, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'create') return this.create(c, m);
    if (m.t === 'join') return this.join(c, m);
    const r = c.room; if (!r) return;
    if (m.t === 'leave') return this.drop(c);
    if (m.t === 'ready') { if (r.playing) return; c.ready = !!m.on; return this.sync(r); }
    if (m.t === 'start') return this.start(c, m);
    if (m.t === 'done') { if (!c.in) return; c.in = c.ready = false; return this.settle(r); }
    if (m.t === 's') return this.state(c, m);
    if (!c.in) return;
    if (m.t === 'claim') return this.claim(c, m);
    if (m.t === 'ev') return this.event(c, m);
    if (m.t === 'ck' && c === this.auth(r)) for (const p of r.list) if (p !== c && p.in) p.send({ ...m, t: 'ck' }, true); // Checker: yalnız hesablayan oyunçudan
  }
  // Checker-i hesablayan: oyunda olan ilk oyunçu (adətən host)
  auth(r) { return r.list.find(p => p.in); }
  // Ortaq əşya, qapı, çek: birinci istəyən alır, qalanların istəyi atılır
  claim(c, m) {
    const r = c.room, key = str(m.key); if (!/^[a-z]{2,10}(:[a-z0-9-]{1,16})?$/.test(key) || r.claims.has(key) || r.claims.size >= 200) return;
    r.claims.add(key); for (const p of r.list) if (p.in) p.send({ t: 'claimed', key, id: c.id });
  }
  event(c, m) {
    const e = m.e; if (!e || typeof e !== 'object' || typeof e.k !== 'string') return;
    for (const p of c.room.list) if (p !== c && p.in && (m.to === undefined || p.id === m.to)) p.send({ t: 'ev', id: c.id, e });
  }
  code() { let k; do k = Array.from({ length: LEN }, () => ABC[this.rnd() * ABC.length | 0]).join(''); while (this.rooms.has(k)); return k; }
  create(c, m) {
    if (c.room) return; if (this.rooms.size >= this.maxRooms) return c.send({ t: 'err', why: 'busy' });
    const r = { code: this.code(), list: [], host: null, playing: false }; this.rooms.set(r.code, r); this.add(r, c, m.name);
  }
  join(c, m) {
    if (c.room) return; const r = this.rooms.get(str(m.code).trim().toUpperCase());
    const why = !r ? 'none' : r.playing ? 'started' : r.list.length >= MAX ? 'full' : null; if (why) return c.send({ t: 'err', why });
    this.add(r, c, m.name);
  }
  add(r, c, name) { c.id = ++this.ids; c.name = cleanName(name); c.ready = c.in = false; c.room = r; r.list.push(c); r.host ??= c; this.sync(r); }
  drop(c) {
    const r = c.room; if (!r) return; c.room = null; r.list.splice(r.list.indexOf(c), 1); if (!r.list.length) return this.rooms.delete(r.code);
    if (r.host === c) { r.host = r.list[0]; } this.settle(r); // host çıxdı: növbəti oyunçu host olur
  }
  settle(r) { if (r.playing && !r.list.some(p => p.in)) r.playing = false; this.sync(r); }
  start(c, m) {
    const r = c.room; if (r.host !== c || r.playing) return;
    if (r.list.length < 2) return c.send({ t: 'err', why: 'few' });
    if (r.list.some(p => p !== c && !p.ready)) return c.send({ t: 'err', why: 'notready' });
    r.playing = true; r.claims = new Set(); for (const p of r.list) p.in = true;
    const msg = { t: 'start', seed: this.rnd() * 0x7fffffff | 0, level: LEVELS.includes(m.level) ? m.level : 'normal', order: r.list.map(p => p.id) };
    this.sync(r); for (const p of r.list) p.send(msg);
  }
  // Mövqe: yalnız oyunda olanlar arasında, yoxlanmış rəqəmlərlə ötürülür
  state(c, m) {
    if (!c.in || !num(m.x, -5, 60) || !num(m.y, 0, 5) || !num(m.z, -5, 60) || !num(m.a, -100, 100)) return;
    const out = { t: 's', id: c.id, x: m.x, y: m.y, z: m.z, a: m.a, c: m.c ? 1 : 0, l: m.l ? 1 : 0, d: Number.isInteger(m.d) && m.d >= 0 && m.d < 300 ? m.d : -1 };
    for (const p of c.room.list) if (p !== c && p.in) p.send(out, true);
  }
  sync(r) {
    const players = r.list.map(p => ({ id: p.id, name: p.name, ready: p.ready, in: p.in }));
    for (const p of r.list) p.send({ t: 'room', code: r.code, you: p.id, host: r.host.id, auth: this.auth(r)?.id ?? 0, playing: r.playing, players });
  }
}
