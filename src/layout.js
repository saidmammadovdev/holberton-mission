// Kampusun planı: yalnız data. Three.js-dən asılı deyil, ona görə testlərdə də istifadə olunur.
// Ölçülər metrlədir. x: qərb -> şərq, z: şimal -> cənub.
export const SIZE = { w: 44, d: 33, h: 3.4 };
export const T = 0.2; // divar qalınlığı
export const DOOR_H = 2.35;

export const ROOMS = [
  { id: 'lab', x0: 0, z0: 0, x1: 18, z1: 12, floor: 'carpet', ceil: 'ceilGray' },
  { id: 'peer', x0: 18, z0: 0, x1: 32, z1: 12, floor: 'carpet', ceil: 'ceilGray' },
  { id: 'server', x0: 32, z0: 0, x1: 44, z1: 12, floor: 'raised', ceil: 'ceilDark' },
  { id: 'kitchen', x0: 3, z0: 15, x1: 17, z1: 23, floor: 'tile', ceil: 'ceilDark' },
  { id: 'event', x0: 20, z0: 15, x1: 41, z1: 23, floor: 'carpet', ceil: 'ceilDark' },
  { id: 'exit', x0: 14, z0: 26, x1: 30, z1: 33, floor: 'tile', ceil: 'ceilDark' },
  { id: 'corA', x0: 0, z0: 12, x1: 44, z1: 15, floor: 'carpet', ceil: 'ceilDark' },
  { id: 'corB', x0: 0, z0: 23, x1: 44, z1: 26, floor: 'carpet', ceil: 'ceilDark' },
  { id: 'corW', x0: 0, z0: 15, x1: 3, z1: 23, floor: 'carpet', ceil: 'ceilDark' },
  { id: 'corM', x0: 17, z0: 15, x1: 20, z1: 23, floor: 'carpet', ceil: 'ceilDark' },
  { id: 'corE', x0: 41, z0: 15, x1: 44, z1: 23, floor: 'carpet', ceil: 'ceilDark' },
];
export const roomAt = (x, z) => ROOMS.find(r => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1) || null;

// dir 'x': divar x boyunca uzanır, at = z. dir 'z': əksinə.
export const WALLS = [
  { dir: 'x', at: 0, from: 0, to: 44 },
  { dir: 'x', at: 12, from: 0, to: 44, gaps: [[4, 6], [14, 16], [24, 26], [37, 39]] },
  { dir: 'x', at: 15, from: 3, to: 17, gaps: [[9, 11]] },
  { dir: 'x', at: 15, from: 20, to: 41 },
  { dir: 'x', at: 23, from: 3, to: 17 },
  { dir: 'x', at: 23, from: 20, to: 41, gaps: [[29, 31]] },
  { dir: 'x', at: 26, from: 0, to: 44, gaps: [[20, 24]] },
  { dir: 'x', at: 33, from: 14, to: 30, gaps: [[21, 23]], exit: true },
  { dir: 'z', at: 0, from: 0, to: 26 },
  { dir: 'z', at: 44, from: 0, to: 26 },
  { dir: 'z', at: 18, from: 0, to: 12, gaps: [[5, 7]] },
  { dir: 'z', at: 32, from: 0, to: 12, gaps: [[8, 10]] },
  { dir: 'z', at: 3, from: 15, to: 23 },
  { dir: 'z', at: 17, from: 15, to: 23, gaps: [[18, 20]] },
  { dir: 'z', at: 20, from: 15, to: 23, gaps: [[18, 20]] },
  { dir: 'z', at: 41, from: 15, to: 23, gaps: [[18, 20]] },
  { dir: 'z', at: 14, from: 26, to: 33 },
  { dir: 'z', at: 30, from: 26, to: 33 },
];

export function solidSpans(w) {
  const out = []; let a = w.from - 0.09;
  for (const [g0, g1] of w.gaps || []) { out.push([a, g0]); a = g1; }
  out.push([a, w.to + 0.09]);
  return out;
}

// Mebel. w,d,h: kollayder ölçüləri (d = z boyunca, rot=1 olduqda dəyişir). hide: altında gizlənmək olar.
export const FURNITURE = [];
const add = (type, x, z, w, d, h, o = {}) => FURNITURE.push({ type, x, z, w, d, h, ...o });

// Main Lab: arxa-arxaya duran iş stansiyaları (real laboratoriyadakı kimi cərgələrlə)
let seed = 0;
// Elektrik kəsilib: hər koridorda yalnız 1-2 lampa hələ əsir, otaqlarda heç biri
for (const z of [3.3, 8.3])
  for (const gx of [2.9, 11.3])
    for (let i = 0; i < 3; i++) add('bench', gx + i * 1.62, z, 1.6, 1.6, 0.75, { hide: true, seed: seed++ });
add('column', 9.05, 0.6, 0.8, 0.8, 3.4, { mat: 'teal' });
add('column', 0.6, 6, 0.8, 0.8, 3.4, { mat: 'teal' });

// Peer Learning: qrup masaları
add('table', 21.6, 3, 2.4, 1.2, 0.75, { hide: true, seed: 1 });
add('table', 28, 3, 2.4, 1.2, 0.75, { hide: true, seed: 2 });
add('table', 21.6, 9, 2.4, 1.2, 0.75, { hide: true, seed: 3 });
add('table', 28.2, 9, 2.4, 1.2, 0.75, { hide: true, seed: 4 });
add('column', 25, 0.6, 0.8, 0.8, 3.4, { mat: 'teal' });
add('beanbag', 24.4, 5.6, 0.9, 0.9, 0.6, { mat: 'red' });
add('beanbag', 25.8, 6.3, 0.9, 0.9, 0.6, { mat: 'blue' });
add('plant', 31.2, 0.8, 0.5, 0.5, 1.2);

// Server otağı
for (let i = 0; i < 9; i++) add('rack', 34.4 + i * 0.82, 2.6, 0.8, 1, 2.2, { seed: i });
for (let i = 0; i < 5; i++) add('rack', 34.4 + i * 0.82, 6, 0.8, 1, 2.2, { seed: i + 9 });
add('rack', 41.6, 6, 0.8, 1, 2.2, { seed: 20 });
add('terminal', 43.45, 9.6, 0.8, 1.6, 0.75);

// Mətbəx
add('counter', 7.5, 22.5, 8, 0.7, 0.92);
add('fridge', 12.2, 22.45, 0.9, 0.8, 1.95);
add('round', 6.6, 18.4, 1.1, 1.1, 0.75, { hide: true });
add('round', 13.2, 18.4, 1.1, 1.1, 0.75, { hide: true });
add('bin', 13.3, 22.55, 0.45, 0.45, 0.7);

// Event Hall
for (const z of [19.3, 20.6, 21.9]) { add('row', 26, z, 4.2, 0.5, 0.8, { n: 7 }); add('row', 34, z, 4.2, 0.5, 0.8, { n: 7 }); }
add('lectern', 33.4, 16.6, 0.6, 0.5, 1.15);
add('column', 24, 17.2, 0.6, 0.6, 3.4, { mat: 'white' });
add('column', 37, 17.2, 0.6, 0.6, 3.4, { mat: 'white' });

// Əsas çıxış
add('reception', 17.2, 29.6, 0.9, 3.2, 1.1);
add('sofa', 28.9, 29, 0.9, 2.4, 0.75);
add('plant', 29.4, 32.3, 0.5, 0.5, 1.2);
add('plant', 14.7, 32.3, 0.5, 0.5, 1.2);
add('kiosk', 24.1, 32.6, 0.5, 0.35, 1.25);

// Koridorlar
add('vending', 19.6, 12.55, 1, 0.8, 1.95, { ry: 0 });
add('bench1', 30, 14.55, 1.8, 0.5, 0.45);
add('bench1', 8, 25.55, 1.8, 0.5, 0.45);
add('plant', 0.5, 14.5, 0.5, 0.5, 1.2);
add('plant', 43.5, 12.5, 0.5, 0.5, 1.2);
add('plant', 0.5, 25.5, 0.5, 0.5, 1.2);

// Kilidlənə bilən otaq qapıları: hər oyunda üçü bağlıdır. rooms: bağlayanda girişini itirən otaqlar
export const DOORS = [
  { id: 'lab', x: 5, z: 12, dir: 'x', name: 'main-lab', rooms: ['lab'] }, { id: 'peer-s', x: 25, z: 12, dir: 'x', name: 'peer-learning', rooms: ['peer'] }, { id: 'peer-e', x: 32, z: 9, dir: 'z', name: 'server-room', rooms: ['peer', 'server'] },
  { id: 'kitchen-n', x: 10, z: 15, dir: 'x', name: 'coffee-zone', rooms: ['kitchen'] }, { id: 'kitchen-e', x: 17, z: 19, dir: 'z', name: 'coffee-zone', rooms: ['kitchen'] },
  { id: 'event-w', x: 20, z: 19, dir: 'z', name: 'event-hall', rooms: ['event'] }, { id: 'event-s', x: 30, z: 23, dir: 'x', name: 'event-hall', rooms: ['event'] }, { id: 'event-e', x: 41, z: 19, dir: 'z', name: 'event-hall', rooms: ['event'] },
];
// Koridor B-nin divarındakı həmişə kilidli qapılar. Birinin arxasında dost gözləyir. side: görünən tərəf
export const SIDE_DOORS = [{ id: 'storage', x: 5 }, { id: 'stairs', x: 11.5 }, { id: 'staff-only', x: 35 }, { id: 'fire-exit', x: 40 }].map(d => ({ ...d, z: 26, dir: 'x', side: -1, name: d.id }));
export const lockCollider = (l) => l.dir === 'x' ? { x0: l.x - 1, x1: l.x + 1, z0: l.z - T / 2, z1: l.z + T / 2, h: 3.4 } : { x0: l.x - T / 2, x1: l.x + T / 2, z0: l.z - 1, z1: l.z + 1, h: 3.4 };
// Pusqu üçün bütün keçidlər; half: yarım eni
export const DOORWAYS = WALLS.filter(w => !w.exit).flatMap(w => (w.gaps || []).map(([a, b]) => ({ x: w.dir === 'x' ? (a + b) / 2 : w.at, z: w.dir === 'x' ? w.at : (a + b) / 2, dir: w.dir, half: (b - a) / 2 })));

// Kollayderlər: {x0,z0,x1,z1,h}. h > 1.5 olanlar baxışı da kəsir.
export function buildColliders() {
  const c = [];
  for (const w of WALLS) {
    for (const [a, b] of solidSpans(w))
      c.push(w.dir === 'x' ? { x0: a, x1: b, z0: w.at - T / 2, z1: w.at + T / 2, h: 3.4 }
        : { x0: w.at - T / 2, x1: w.at + T / 2, z0: a, z1: b, h: 3.4 });
    if (w.exit) c.push({ x0: 21, x1: 23, z0: 32.9, z1: 33.1, h: 3.4, exit: true });
  }
  for (const f of FURNITURE) {
    // iş stansiyasında stullar da yer tutur
    const ez = f.type === 'bench' ? 0.3 : 0;
    c.push({ x0: f.x - f.w / 2, x1: f.x + f.w / 2, z0: f.z - f.d / 2 - ez, z1: f.z + f.d / 2 + ez, h: f.h });
  }
  return c;
}

export const START = { x: 12.92, z: 6.6, yaw: -Math.PI / 2 }; // öz masanın arxası; dostların qaçdığı qapıya baxır
// Yaşıl Çek, terminal, kofe və izlər üçün mümkün yerlər. Hər oyunda plan.js bunlardan seçir (ilk elementlər BASE_PLAN-dır)
export const CHECK_SPOTS = [
  { room: 'peer', x: 28.4, y: .98, z: 2.95 }, { room: 'event', x: 33.4, y: 1.38, z: 16.6 }, { room: 'peer', x: 21.6, y: .98, z: 9 }, { room: 'peer', x: 28.2, y: .98, z: 9 },
  { room: 'kitchen', x: 7, y: 1.16, z: 22.35 }, { room: 'kitchen', x: 6.6, y: .98, z: 18.4 }, { room: 'exit', x: 17.2, y: 1.36, z: 30.9 }, { room: 'exit', x: 28.9, y: 1, z: 29 },
  { room: 'lab', x: 2.9, y: 1, z: 4.0 }, { room: 'lab', x: 4.5, y: 1, z: 7.6 }, { room: 'server', x: 43.3, y: 1.05, z: 9.1 }, { room: 'event', x: 26, y: 1.05, z: 19.2 },
];
// x, y, z: E üçün hədəf; mx, mz, my, ry: monitorun yeri
export const TERMINALS = [
  { room: 'server', x: 43.2, y: 1.05, z: 9.6, mx: 43.55, my: .75, mz: 9.6, ry: -Math.PI / 2 },
  { room: 'exit', x: 17.3, y: 1.4, z: 29.3, mx: 17.1, my: 1.1, mz: 29.3, ry: Math.PI / 2 },
  { room: 'kitchen', x: 13.2, y: 1.05, z: 18.5, mx: 13.2, my: .75, mz: 18.3, ry: 0 },
];
export const COFFEE_SPOTS = [[5, .92, 22.4], [8.4, .92, 22.4], [6.4, .75, 18.3], [13.4, .75, 18.5], [17.1, 1.1, 28.6], [10.6, .92, 22.4], [22.3, .75, 3], [21, .75, 9.2], [28.8, .75, 8.8], [30.4, .45, 14.5], [7.4, .45, 25.5], [43.3, .75, 10.2]].map(([x, y, z]) => ({ x, y, z }));
// Şoker həmişə README ekranının yanındadır; qalan əşyalar bu yerlərdən seçilir
export const GUN_SPOT = { x: 11.95, y: .75, z: 3.8 };
export const ITEM_SPOTS = [[5.12, .75, 3.8], [15.1, .75, 8.8], [27.1, .75, 3.3], [22.5, .75, 8.75], [17.3, 1.1, 30.4], [28.7, .42, 28.4], [24.8, .47, 19.3], [35.2, .47, 21.9], [29.4, .455, 14.5], [8.5, .455, 25.5], [40.5, .02, 8.2], [2.3, .75, 7.8], [9.4, .92, 22.4], [42.6, .02, 21],
  [6.7, .75, 3.8], [13.94, .75, 2.8], [3.92, .75, 2.8], [6.7, .75, 8.8], [13.5, .75, 8.8], [20.8, .75, 3.3], [28.9, .75, 9.3], [33.2, .02, 4.4], [43.2, .02, 1], [32.2, .47, 19.3], [27.8, .47, 21.9], [13.6, .75, 18.1], [11.3, .92, 22.4], [29.2, .02, 31], [16, .02, 31.8], [1.2, .02, 16.4], [1, .02, 24.6]].map(([x, y, z]) => ({ x, y, z }));
export const TRACE_SPOTS = [[22.4, 14.5], [19.4, 16.6], [24.6, 25.5], [34, 12.6], [22.6, 6.4], [17.1, 7.6], [30.4, 10.6], [6.4, 12.6], [14, 25.5], [32.6, 23.5], [.7, 19.4], [43.3, 17], [22, 16.2], [38.6, 16], [27, 31.4], [16, 27], [15.6, 16.1], [34, 10.6]].map(([x, z]) => ({ x, y: .02, z }));
// Aparılan adam: telefonu tutulduğu yerin yanındadır; özü iki küncdə görünür (plan.js seçir). yaw: baxdığı divar
export const LOST_PHONE = { x: 12.6, y: .02, z: 14.2 };
export const LOST_SPOTS = [['lab', 16.9, 1.2, 3 * Math.PI / 4], ['peer', 19.1, 1.2, -3 * Math.PI / 4], ['server', 33.1, 10.9, -Math.PI / 4], ['kitchen', 15.9, 21.9, Math.PI / 4], ['event', 40, 16.1, 3 * Math.PI / 4], ['exit', 29.2, 27.1, 3 * Math.PI / 4]].map(([room, x, z, yaw]) => ({ room, x, y: 0, z, yaw }));
export const EXIT = { x: 24.1, y: 1.2, z: 32.45 };
export const CLUE = { x: 11.3, y: 1.0, z: 3.75 };

// Divar kameraları (yalnız koridorlarda). x, z: divarın üzü; ry: baxdığı istiqamət. Hər oyunda bir hissəsi seçilir
const pod = (x, z, ry) => ({ x, z, ry }), S0 = 0, N0 = Math.PI, E0 = Math.PI / 2, W0 = -Math.PI / 2;
export const POD_SPOTS = [
  pod(11.4, 12.1, S0), pod(20.8, 12.1, S0), pod(34, 12.1, S0), pod(42, 12.1, S0), pod(6, 14.9, N0), pod(14, 14.9, N0), pod(24, 14.9, N0), pod(38, 14.9, N0),
  pod(7, 23.1, S0), pod(14.5, 23.1, S0), pod(25.6, 23.1, S0), pod(36, 23.1, S0), pod(15.2, 25.9, N0), pod(28, 25.9, N0), pod(32, 25.9, N0),
  pod(2.9, 19, W0), pod(43.9, 17, W0), pod(41.1, 21.4, E0), pod(17.1, 21.6, E0), pod(19.9, 16.4, W0),
];

export const WAYPOINTS = [
  [1.5, 13.5], [9, 13.5], [18.5, 13.5], [28, 13.5], [38, 13.5], [42.5, 13.5],
  [1.5, 19], [18.5, 19], [42.5, 19],
  [1.5, 24.5], [10, 24.5], [18.5, 24.5], [30, 24.5], [42.5, 24.5],
  [8.6, 6], [16.5, 10.5], [25, 4], [25, 10], [38, 9.5], [10, 17], [30, 18.2], [22, 29],
];

// Tavan işıqları. mode: steady | flicker | dying | dead. axis: lampanın uzandığı ox.
export const LAMPS = [];
const L = (x, z, mode, o = {}) => LAMPS.push({ x, z, y: 2.75, mode, axis: 'x', color: 0xfff0dc, power: 1, ...o });
for (const z of [3.3, 8.3]) { L(4.5, z, 'dead'); L(12.9, z, 'dead'); }
L(8.7, 5.8, 'dead', { axis: 'z' }); L(16.8, 6, 'dead', { axis: 'z' });
L(21.6, 3, 'dead'); L(28, 3, 'dead'); L(21.6, 9, 'dead'); L(28.2, 9, 'dead');
L(37.5, 4.3, 'dead', { color: 0x7fb4ff, power: 0.8 }); L(41, 9.6, 'dead', { color: 0x9fc4ff }); L(35, 9, 'dead');
[[2, 'dead'], [8, 'flicker'], [13.5, 'dead'], [18.5, 'dead'], [25, 'dead'], [31, 'dying'], [38, 'dead'], [42.5, 'dead']].forEach(([x, m]) => L(x, 13.5, m));
[[1.5, 'dead'], [7, 'dead'], [12.5, 'dying'], [18.5, 'dead'], [22, 'dead'], [27.5, 'dead'], [33, 'dead'], [38, 'flicker'], [42.5, 'dead']].forEach(([x, m]) => L(x, 24.5, m));
L(1.5, 19, 'dying', { axis: 'z' }); L(18.5, 19, 'flicker', { axis: 'z' }); L(42.5, 19, 'dying', { axis: 'z' });
L(6.6, 18.4, 'dead', { color: 0xffc98a }); L(13.2, 18.4, 'dead', { color: 0xffc98a });
L(33.4, 17.2, 'dead', { color: 0xffd9a0, spot: true }); L(26, 20.5, 'dead'); L(36, 21, 'dead'); L(22, 19, 'dead', { axis: 'z' });
L(17.5, 29.6, 'dead', { axis: 'z' }); L(22, 29, 'dead'); L(27, 30, 'dead');
// Lampası olmayan işıq mənbələri (ekran, işarə)
L(22, 32.2, 'steady', { color: 0xff2238, power: 0.7, y: 2.5, hidden: true });
L(43, 9.6, 'steady', { color: 0x35ff7a, power: 0.22, y: 1.3, hidden: true, id: 'terminal' });
L(11.3, 4.4, 'steady', { color: 0xff3355, power: 0.45, y: 1.2, hidden: true });
L(19.6, 13.4, 'steady', { color: 0xff5a6a, power: 0.4, y: 1.3, hidden: true });
