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
    const p = makePlan(seeded(s)); nav.setLocks(p.locks); seen.add(p.checks.map(c => c.x).join() + p.terminal.room + p.locks); assert.equal(p.coffees.length, 5); assert.equal(p.traces.length, 5); assert.equal(p.locks.length, 3);
    const door = L.SIDE_DOORS.find(d => d.id === p.rescue.door), all = [...p.checks, p.terminal, L.EXIT, L.CLUE, ...p.coffees, ...p.traces, { x: door.x, z: door.z - .3 }];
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
  for (const f of readdirSync(new URL('src', root))) if (f.endsWith('.js') && f !== 'i18n.js') { const src = readFileSync(new URL('src/' + f, root), 'utf8'); used.push(...[...src.matchAll(/'((?:menu|goal|do|bar|tip|msg|warn|term|task|say|win|lose|clue|note|level|set|key)\.\w+)'/g)].map(m => m[1])); }
  for (const k of used) assert.ok(k in en, k); for (const r of L.ROOMS) assert.ok('room.' + r.id in en, r.id); assert.ok(used.length > 70);
});
test('dil brauzerə görə seçilir', () => {
  assert.equal(detect(['az-Latn-AZ', 'en']), 'az'); assert.equal(detect(['en-US', 'az']), 'en'); assert.equal(detect(['ru-RU', 'az', 'en']), 'az'); assert.equal(detect(['de']), 'en'); assert.equal(detect([]), 'en');
});

test('divar kameraları: bərk divardadır, qabağı koridordur, plan sayı və məsafəni saxlayır', () => {
  nav.setLocks([]); for (const p of L.POD_SPOTS) { const dx = Math.sin(p.ry), dz = Math.cos(p.ry), room = L.roomAt(p.x + dx * .7, p.z + dz * .7); assert.ok(nav.hits(p.x - dx * .1, p.z - dz * .1, .02), JSON.stringify(p)); assert.ok(room?.id.startsWith('cor'), JSON.stringify(p)); assert.ok(nav.los(p.x + dx * .3, 2.3, p.z + dz * .3, p.x + dx * 1.4, 1.4, p.z + dz * 1.4)); }
  for (const n of [5, 7, 9]) for (let s = 0; s < 80; s++) { const ids = makePlan(seeded(s), n).pods; assert.equal(ids.length, n, `${n}/${s}`); for (const a of ids) for (const b of ids) if (a !== b) assert.ok(Math.hypot(L.POD_SPOTS[a].x - L.POD_SPOTS[b].x, L.POD_SPOTS[a].z - L.POD_SPOTS[b].z) >= 6); }
});
