// node --test : xəritənin keçilə bilən olduğunu yoxlayır
import test from 'node:test';
import assert from 'node:assert/strict';
import { Nav } from '../src/nav.js';
import * as L from '../src/layout.js';
import { CFG } from '../src/config.js';
import { EV, EventBus } from '../src/events.js';
import { makePlan, exitsLeft } from '../src/plan.js';
import { TEXT, detect } from '../src/i18n.js';
import { FRIENDS } from '../src/story.js';
import { readFileSync, readdirSync } from 'node:fs';
import { LookFilter } from '../src/look.js';
import { Inventory, aimed, toss } from '../src/items.js';
import { Portals, GW, GH } from '../src/portals.js';
import { Lost } from '../src/lost.js';
import { STAGES, isPush } from '../src/puzzles.js';

const nav = new Nav();
const len = (p, a) => p.reduce((s, q) => { const d = Math.hypot(q.x - a.x, q.z - a.z); a = q; return s + d; }, 0);

test('start, waypoint və spawn nöqtələri boşdur', () => {
  assert.ok(!nav.hits(L.START.x, L.START.z, CFG.player.radius));
  for (const [x, z] of [...L.WAYPOINTS, CFG.checker.spawn]) assert.ok(nav.free(x, z), `${x},${z}`);
});

const seeded = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
test('400 təsadüfi plan: hər hədəfə çatmaq olur, terminal otağı tələ deyil, vaxt çatır', () => {
  const seen = new Set();
  for (let s = 0; s < 400; s++) {
    const p = makePlan(seeded(s)); nav.setLocks(p.locks); seen.add(p.checks.map(c => c.x).join() + p.terminal.room + p.locks); assert.equal(p.coffees.length, 5); assert.equal(p.traces.length, 5); assert.equal(p.lost.length, 2); assert.notEqual(p.lost[0].room, p.lost[1].room); assert.equal(p.cells.length, 2); assert.deepEqual([p.ducks, p.torches, p.usbs, p.cards].map(a => a.length), [3, 4, 2, 1]); assert.equal(p.locks.length, 3);
    const door = L.SIDE_DOORS.find(d => d.id === p.rescue.door), all = [...p.checks, p.terminal, L.EXIT, L.CLUE, ...p.coffees, ...p.traces, L.GUN_SPOT, ...p.cells, ...p.ducks, ...p.torches, ...p.usbs, ...p.cards, L.LOST_PHONE, ...p.lost, { x: door.x, z: door.z - .3 }];
    for (const t of all) { const e = nav.path(L.START.x, L.START.z, t.x, t.z).at(-1); assert.ok(e && Math.hypot(e.x - t.x, e.z - t.z) < CFG.player.reach - .2 && nav.clear(e.x, e.z, t.x, t.z), JSON.stringify([s, t, e, p.locks])); }
    for (const [x, z] of L.WAYPOINTS) assert.ok(nav.path(...CFG.checker.spawn, x, z).length, `${s}: ${x},${z}`);
    assert.ok(exitsLeft(p.locks)[p.terminal.room] >= 2); let a = L.START, total = 0; for (const t of [...p.checks, p.terminal, L.EXIT]) { total += len(nav.path(a.x, a.z, t.x, t.z), a); a = t; }
    assert.ok(total / CFG.player.walk < 240 * .6, `${s}: ${total} m`);
  }
  assert.ok(seen.size > 300, `${seen.size} fərqli plan`); nav.setLocks([]);
});

test('divarlar baxışı kəsir, qapılar kəsmir', () => {
  assert.equal(nav.clear(8, 13.5, 8, 10), false);
  assert.equal(nav.clear(5, 13.5, 5, 11), true);
});

test('hər yaşıl çek qapısız otaqda deyil: canavar da ora çatır', () => {
  for (const [x, z] of L.WAYPOINTS) assert.ok(nav.path(...CFG.checker.spawn, x, z).length, `${x},${z}`);
});

test('tapmacalar düzgün cavabı qəbul, səhvi rədd edir', () => {
  for (const s of STAGES) {
    for (const ok of s.accepts) assert.ok(s.ok(ok), ok);
    for (const bad of ['', 'ls', 'git push', 'chmod 644 deploy.sh', 'rm -rf /']) assert.ok(!s.ok(bad), `${s.task}: ${bad}`);
  }
  assert.ok(isPush('  git  push origin   main ')); assert.ok(!isPush('git push'));
});

test('LoS 3D-dir: masanın üstündən görünür, divarın və serverin arxasından yox', () => {
  assert.equal(nav.los(3, 2.05, 5.8, 3, 1.5, 1.2), true);   // iş masasının üstündən
  assert.equal(nav.los(3, .4, 5.8, 3, .4, 1.2), false);     // masanın altından yox
  assert.equal(nav.los(36, 2.05, 4.3, 36, 1.5, 1), false);  // server şkafı
});

test('oyunçu heç bir addımda divardan keçmir', () => {
  for (let i = 0; i < 4000; i++) {
    const p = { ...L.START }, a = i * 2.399, v = CFG.player.coffee * .05;
    for (let k = 0; k < 40; k++) { for (let n = 0; n < 3; n++) { p.x += Math.cos(a + k * .05) * v / 3; p.z += Math.sin(a + k * .05) * v / 3; nav.resolve(p, CFG.player.radius); } }
    assert.ok(L.roomAt(p.x, p.z), `xaricə çıxdı: ${p.x},${p.z}`);
  }
});

test('kilidli qapı keçirmir və oradan görünmür, açılanda keçirir', () => {
  for (const l of L.DOORS) { const [dx, dz] = l.dir === 'x' ? [0, 1] : [1, 0], see = () => nav.clear(l.x - dx, l.z - dz, l.x + dx, l.z + dz); nav.setLocks([l.id]); assert.ok(!see() && !nav.free(l.x, l.z), l.id); nav.setLocks([]); assert.ok(see() && nav.free(l.x, l.z), l.id); }
});

test('siçan süzgəci: saxta sıçrayış atılır, əsl sürətli dönüş itmir', () => {
  const run = (moves) => { const f = new LookFilter(); let s = 0; moves.forEach((m, i) => { s += f.push(m, 0, 100 + i * 16)[0]; }); return s; };
  assert.equal(run([5, 6, 700, 5, 4]), 20); assert.equal(run([5, 6, -900, 880, 5, 4]), 20); assert.equal(run([0, 600, 0, 0]), 0);
  assert.equal(run([10, 60, 260, 400, 300, 40]), 1070); assert.equal(run([-4, -300, -350, -200]), -854);
  const f = new LookFilter(); f.reset(1000); assert.deepEqual(f.push(300, 0, 1020), [0, 0]);
});

test('pub/sub: abunə, ötürmə, abunəlikdən çıxma', () => {
  const b = new EventBus(), got = []; const off = b.on(EV.NOISE_MADE, (n) => got.push(n.x)); b.emit(EV.NOISE_MADE, { x: 3 }); off(); b.emit(EV.NOISE_MADE, { x: 4 }); assert.deepEqual(got, [3]);
});

test('dillər: eyni açarlar, eyni boşluqlar, istifadə olunan hər açar var', () => {
  const { az, en } = TEXT, holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join(); assert.deepEqual(Object.keys(az).sort(), Object.keys(en).sort());
  for (const k in en) { assert.ok(az[k] && en[k], k); assert.equal(holes(az[k]), holes(en[k]), k); } for (const f of FRIENDS) assert.ok(f.az && f.en);
  const root = new URL('../', import.meta.url), html = readFileSync(new URL('index.html', root), 'utf8'), used = [...html.matchAll(/data-t="([^"]+)"/g)].map(m => m[1]);
  for (const f of readdirSync(new URL('src', root))) if (f.endsWith('.js') && f !== 'i18n.js') { const src = readFileSync(new URL('src/' + f, root), 'utf8'); used.push(...[...src.matchAll(/'((?:menu|goal|do|bar|tip|msg|warn|term|task|say|win|lose|clue|note|level|set|key|gear|use|got|hud|mp|news)\.\w+)'/g)].map(m => m[1])); }
  for (const k of used) assert.ok(k in en, k); for (const r of L.ROOMS) assert.ok('room.' + r.id in en, r.id); assert.ok(used.length > 70);
});
test('dil brauzerə görə seçilir', () => {
  assert.equal(detect(['az-Latn-AZ', 'en']), 'az'); assert.equal(detect(['en-US', 'az']), 'en'); assert.equal(detect(['ru-RU', 'az', 'en']), 'az'); assert.equal(detect(['de']), 'en'); assert.equal(detect([]), 'en');
});

test('divar kameraları: bərk divardadır, qabağı koridordur, plan sayı və məsafəni saxlayır', () => {
  nav.setLocks([]); for (const p of L.POD_SPOTS) { const dx = Math.sin(p.ry), dz = Math.cos(p.ry), room = L.roomAt(p.x + dx * .7, p.z + dz * .7); assert.ok(nav.hits(p.x - dx * .1, p.z - dz * .1, .02), JSON.stringify(p)); assert.ok(room?.id.startsWith('cor'), JSON.stringify(p)); assert.ok(nav.los(p.x + dx * .3, 2.3, p.z + dz * .3, p.x + dx * 1.4, 1.4, p.z + dz * 1.4)); }
  for (const n of [5, 7, 9]) for (let s = 0; s < 80; s++) { const ids = makePlan(seeded(s), n).pods; assert.equal(ids.length, n, `${n}/${s}`); for (const a of ids) for (const b of ids) if (a !== b) assert.ok(Math.hypot(L.POD_SPOTS[a].x - L.POD_SPOTS[b].x, L.POD_SPOTS[a].z - L.POD_SPOTS[b].z) >= 6); }
});

test('cib: götürmə, hədd və avtomatik seçim', () => {
  const b = new Inventory(); assert.ok(b.take({ type: 'coffee' })); assert.equal(b.held, 'coffee'); assert.ok(b.take({ type: 'cell' })); assert.ok(!b.has('gun')); assert.ok(b.take({ type: 'gun' })); assert.equal(b.charge, 3); assert.equal(b.held, 'coffee');
  assert.ok(!b.take({ type: 'cell' })); b.take({ type: 'coffee' }); b.take({ type: 'coffee' }); assert.ok(!b.take({ type: 'coffee' })); b.select(4); assert.equal(b.held, 'gun'); b.select(-1); assert.equal(b.held, 'usb');
  assert.ok(!b.card && b.take({ type: 'card' }) && b.card); assert.equal(b.coffee, 3); b.take({ type: 'usb' }); assert.equal(b.count('usb'), 1);
});
test('şoker yalnız nişan alınan və yaxın hədəfə dəyir', () => {
  const eye = { x: 0, y: 1.65, z: 0 }, hit = (dir, at) => aimed(eye, dir, at, 7, .6), f = { x: 0, y: 0, z: 1 };
  assert.ok(hit(f, { x: .3, z: 5 })); assert.ok(!hit(f, { x: 1, z: 5 })); assert.ok(!hit(f, { x: 0, z: 8 })); assert.ok(!hit(f, { x: 0, z: -3 })); assert.ok(!hit({ x: 0, y: .8, z: .6 }, { x: 0, z: 5 }));
});
test('atılan ördək dayanır, bir dəfə səs salır və binadan çıxmır', () => {
  nav.setLocks(['lab', 'event-s']); for (const [x, z] of [...L.WAYPOINTS, [L.START.x, L.START.z]]) for (let a = 0; a < 6.28; a += .4) for (const up of [-3, 1.6, 6]) {
    const b = { x, y: 1.5, z, vx: Math.cos(a) * 8.5, vy: up, vz: Math.sin(a) * 8.5 }; let n = 0; for (let i = 0; i < 400 && !b.rest; i++) n += toss(b, nav.colliders, .05);
    assert.ok(b.rest && n === 1 && L.roomAt(b.x, b.z), JSON.stringify(b));
  } nav.setLocks([]);
});

test('aparılan adam: telefon -> siluet yox olur -> ikinci yerdə tapılır', () => {
  nav.setLocks([]); const [a, b] = L.LOST_SPOTS, fig = { group: {}, reset() { }, update() { }, shade() { } }, item = {}, lamp = {}, player = { pos: { x: a.x - 6, z: a.z }, dir: { x: 1, z: 0 }, dips: 0, dip() { this.dips++; } };
  const m = new Lost({ figure: fig, lamp, nav, audio: { vanish() { } }, item, onMove() { } }), run = (n) => { let hit = 0; for (let i = 0; i < n; i++) hit += m.update(.05, player); return hit; };
  m.arrange([a, b]); assert.equal(run(40), 0); assert.ok(item.off && !fig.group.visible); m.next(); assert.ok(fig.group.visible && item.off); assert.equal(run(60), 0); // uzaqdan baxanda qalır
  player.pos.x = a.x - 4; player.dir.x = -1; assert.equal(m.stage, 1); player.dir.x = 1; assert.equal(run(60), 1); assert.equal(player.dips, 1); assert.ok(m.stage === 2 && !item.off && item.x === b.x && fig.group.visible); assert.equal(run(200), 0);
  m.arrange([a, b]); assert.ok(m.stage === 0 && item.off && lamp.on === 0);
});

test('occlusion: görünən heç bir xana gizlənmir, gizlənən də çoxdur', () => {
  const P = new Portals(), rnd = seeded(7); let seen = 0, shown = 0, all = 0;
  for (const locks of [[], ['lab', 'event-s', 'kitchen-n'], ['peer-e', 'event-w']]) {
    nav.setLocks(locks); const walls = nav.colliders.filter(c => c.h === 3.4 && !L.FURNITURE.some(f => Math.abs(f.x - (c.x0 + c.x1) / 2) < .01 && Math.abs(f.z - (c.z0 + c.z1) / 2) < .01)), old = nav.colliders; nav.colliders = walls;
    for (let k = 0; k < 160; k++) {
      const r = L.ROOMS[rnd() * L.ROOMS.length | 0], x = r.x0 + .3 + rnd() * (r.x1 - r.x0 - .6), z = r.z0 + .3 + rnd() * (r.z1 - r.z0 - .6), see = P.update(x, z, locks);
      for (let i = 0; i < 500; i++) { const a = rnd() * GW, b = rnd() * GH, c = (b | 0) * GW + (a | 0); if (P.room[c] < 0) continue; all++; if (see[c]) shown++; if (!nav.clear(x, z, a, b)) continue; seen++; assert.ok(see[c], JSON.stringify([x, z, a, b, locks])); }
    }
    nav.colliders = old;
  }
  nav.setLocks([]); assert.ok(seen > 5000 && shown / all < .6, `${seen} ${shown / all}`);
});
