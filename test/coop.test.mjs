// Co-op otaqları və ünvan seçimi
import test from 'node:test';
import assert from 'node:assert/strict';
import { Rooms, MAX } from '../server/rooms.js';
import { serverUrl, SERVER } from '../src/net.js';
import { makePlan, seeded } from '../src/plan.js';

const client = () => { const c = { log: [], send(o) { c.log.push(o); }, last: (t) => c.log.filter(m => m.t === t).at(-1) }; return c; };
const setup = (n) => { const rooms = new Rooms(), list = Array.from({ length: n }, client); rooms.handle(list[0], { t: 'create', name: 'A' }); const code = list[0].last('room').code; for (const c of list.slice(1)) rooms.handle(c, { t: 'join', code: code.toLowerCase(), name: ' B\u0000\n ' }); return { rooms, list, code }; };

test('otaq: kod, qoşulma, hədd, ad təmizlənməsi', () => {
  const { rooms, list, code } = setup(MAX); assert.match(code, /^[A-Z2-9]{5}$/); assert.equal(list[0].last('room').players.length, MAX); assert.equal(list[1].name, 'B');
  const x = client(); rooms.handle(x, { t: 'join', code }); assert.equal(x.last('err').why, 'full'); rooms.handle(x, { t: 'join', code: 'ZZZZZ' }); assert.equal(x.last('err').why, 'none');
});

test('start yalnız hostdan, hamı hazır olanda; host çıxsa yenisi təyin olunur; boş otaq silinir', () => {
  const { rooms, list: [a, b, c] } = setup(3); rooms.handle(b, { t: 'start' }); assert.ok(!b.last('start'));
  rooms.handle(a, { t: 'start' }); assert.equal(a.last('err').why, 'notready'); rooms.handle(b, { t: 'ready', on: true }); rooms.handle(c, { t: 'ready', on: true }); rooms.handle(a, { t: 'start', level: 'easy' });
  assert.equal(c.last('start').level, 'easy'); assert.equal(c.last('start').seed, a.last('start').seed); const late = client(); rooms.handle(late, { t: 'join', code: a.last('room').code }); assert.equal(late.last('err').why, 'started');
  rooms.drop(a); assert.equal(b.last('room').host, b.id); assert.ok(b.last('room').playing);
  rooms.handle(b, { t: 'done' }); rooms.handle(c, { t: 'done' }); assert.ok(!b.last('room').playing); rooms.drop(b); rooms.drop(c); assert.equal(rooms.rooms.size, 0);
});

test('mövqe yalnız oyunda olan digərlərinə gedir və yoxlanır', () => {
  const { rooms, list: [a, b] } = setup(2); const s = { t: 's', x: 1, y: 1.6, z: 2, a: 0, c: false, l: true, extra: 'x' };
  rooms.handle(a, s); assert.ok(!b.last('s')); rooms.handle(b, { t: 'ready', on: true }); rooms.handle(a, { t: 'start' }); rooms.handle(a, s);
  assert.deepEqual(b.last('s'), { t: 's', id: a.id, x: 1, y: 1.6, z: 2, a: 0, c: 0, l: 1, d: -1 }); assert.ok(!a.last('s'));
  for (const bad of [{ x: 1e9 }, { x: 'a' }, { z: NaN }]) { const n = b.log.length; rooms.handle(a, { ...s, ...bad }); assert.equal(b.log.length, n); }
});

test('eyni toxum eyni plan verir; server ünvanı yalnız lokal səhifədə dəyişir', () => {
  assert.deepEqual(makePlan(seeded(42)), makePlan(seeded(42)));
  assert.equal(serverUrl({ hostname: 'saidmammadovdev.github.io', search: '?mp=ws://evil' }), SERVER);
  assert.equal(serverUrl({ hostname: 'localhost', search: '' }), 'ws://localhost:8787');
});

test('ortaq əşyanı birinci istəyən alır; Checker yalnız hesablayan oyunçudan yayılır', () => {
  const { rooms, list: [a, b] } = setup(2); rooms.handle(b, { t: 'ready', on: true }); rooms.handle(a, { t: 'start' });
  rooms.handle(b, { t: 'claim', key: 'item:12' }); rooms.handle(a, { t: 'claim', key: 'item:12' }); for (const c of [a, b]) assert.deepEqual(c.log.filter(m => m.t === 'claimed'), [{ t: 'claimed', key: 'item:12', id: b.id }]);
  rooms.handle(a, { t: 'claim', key: '../x' }); assert.equal(a.log.filter(m => m.t === 'claimed').length, 1);
  rooms.handle(b, { t: 'ck', x: 1 }); assert.ok(!a.last('ck')); rooms.handle(a, { t: 'ck', x: 1 }); assert.equal(b.last('ck').x, 1);
  rooms.handle(a, { t: 'ev', to: b.id, e: { k: 'caught' } }); assert.equal(b.last('ev').e.k, 'caught'); assert.ok(!a.last('ev'));
  rooms.handle(a, { t: 'done' }); assert.equal(b.last('room').auth, b.id);
});

test('zədəli mesaj serveri yıxmır', () => {
  const rooms = new Rooms(), bad = { toString: 1 }, a = client();
  for (const m of [null, 5, 'x', { t: 'create', name: bad }, { t: 'join', code: bad }, { t: 'join', code: 'ABCDE', name: bad }]) assert.doesNotThrow(() => rooms.handle(a, m));
  const { rooms: r2, list: [h, b] } = setup(2); r2.handle(b, { t: 'ready', on: true }); r2.handle(h, { t: 'start' });
  assert.doesNotThrow(() => r2.handle(h, { t: 'claim', key: bad }));
});
