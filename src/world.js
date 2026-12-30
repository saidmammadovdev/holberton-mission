// layout.js datasından 3D kampusu qurur və interaktiv obyektləri qaytarır.
import * as THREE from 'three';
import * as TX from './textures.js';
import { FRIENDS } from './story.js';
import * as SF from './surface.js';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { Builder } from './builder.js';
import { itemModel, worldMaterials, flatten } from './item-models.js';
import { SIZE, T, DOOR_H, ROOMS, WALLS, FURNITURE, COFFEE_SPOTS, LOST_PHONE, GUN_SPOT, EXIT, CLUE, DOORS, SIDE_DOORS, solidSpans, roomAt } from './layout.js';

const H = SIZE.h;
// Əyri monitor (kampusdakı geniş əyri ekranlar kimi)
const bend = (g, z = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 * .32 + z); g.computeVertexNormals(); return g; };
const MON_BACK = bend(new THREE.BoxGeometry(.72, .43, .03, 8, 1, 1)), MON_FRONT = bend(new THREE.PlaneGeometry(.69, .4, 8, 1), .017);

function materials() {
  // Səthlər: rəng xəritəsi + ondan çıxarılan normal və roughness, hamısı kodla
  const grit = SF.fbm(16, 5), soft = SF.fbm(8, 5, .6), wear = SF.fbm(4, 6, .62);
  const plaster = { normalMap: SF.normalMap(soft, 2.2), normalScale: new THREE.Vector2(.4, .4), roughnessMap: SF.grayMap(wear, .62, 1.15), roughness: 1 };
  const concrete = { normalMap: SF.normalMap(grit, 1.1), roughnessMap: SF.grayMap(wear, .7, 1.1), roughness: 1 };
  const fine = { bumpMap: SF.grayMap(grit, 0, 1), bumpScale: .6, roughnessMap: SF.grayMap(wear, .55, 1.2) };
  const M = (o) => new THREE.MeshStandardMaterial(o), paint = (color, map) => M({ color, map: map || null, ...plaster });
  const std = (color, roughness, metalness = 0) => M({ color, metalness, ...fine, roughness });
  const relief = (tex, strength, r0, r1, extra) => { const h = SF.heightOf(tex, grit, .2); return M({ map: tex, normalMap: SF.normalMap(h, strength), roughnessMap: SF.grayMap(h, r0, r1), roughness: 1, ...extra }); };
  const lit = (map, k) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), fog: false }); // ekranlar dumanın içindən görünür
  const m = {
    carpet: relief(TX.carpet(), 6, 1, .86), tile: relief(TX.tile(), 5, 1, .12), raised: relief(TX.raised(), 5, .95, .25, { metalness: .25 }), slats: relief(TX.slats(), 5, 1, .55), moss: relief(TX.moss(), 9, 1, .8),
    wall: paint(0xffffff, TX.wall(wear)), ceilGray: M({ color: 0x54544f, ...concrete }), ceilDark: M({ color: 0x17171a, ...concrete }),
    red: paint(0xb3163a), teal: paint(0x4fa3b3), blue: paint(0x2d6f9e), white: paint(0xcfccc6),
    orange: std(0xe2632a, .95), green: std(0x4d7a5c, .8), gray: std(0x74797f, .8), dark: std(0x1b1c20, .75), black: std(0x0c0d0f, .5), desk: std(0xe6e3dd, .45),
    metal: std(0x9a9c9e, .45, .8), bronze: std(0x3a3125, .5, .7), steel: std(0xb9bcc0, .35, .9), wood: std(0x8a6a48, .7), leaf: std(0x2f5e2c, .7), soil: std(0x2a1d14, 1), cup: std(0xf2efe9, .6),
    hex: lit(TX.hexScreen(), .22), win: lit(TX.nightWindow(false), .12), blind: M({ map: TX.nightWindow(true), roughness: 1, bumpMap: SF.grayMap(grit, 0, 1), bumpScale: 1 }),
    rack: M({ map: TX.rack(), roughness: .5, metalness: .4, emissive: 0xffffff, emissiveMap: TX.rackLeds(), emissiveIntensity: 1.6 }), vending: lit(TX.vending(), .5), off: M({ color: 0x08090c, roughness: .12 }),
  };
  for (const k of TX.SCREENS) m['s_' + k] = lit(TX.screen(k), k === 'fail' ? .4 : k.startsWith('login') ? 1.25 : .9);
  return m;
}

// Metal və ekranlar üçün qaranlıq otağın zəif əks-sədası (xarici HDRI yoxdur)
export function environment(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x07080c);
  const strip = (x, y, z, w, d, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .1, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  strip(-3, 3, 0, .3, 4, 0xfff0dc, 5); strip(3, 3, 1, .3, 4, 0xfff0dc, 5); strip(0, .3, -5, 3, .2, 0xb3163a, 3); strip(0, -2, 0, 12, 12, 0x2a2826, .5);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .04).texture; g.dispose(); return t;
}

function buildShell(b) {
  for (const r of ROOMS) {
    b.chunk = r.id; b.at(0, 0, 0); const w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    b.box(w, .1, d, cx, -.05, cz, r.floor, { uv: r.floor === 'carpet' ? 2 : r.floor === 'tile' ? 1.2 : .6 });
    b.box(w, .1, d, cx, H + .05, cz, r.ceil, { uv: 2 });
  }
  for (const w of WALLS) {
    const seg = (a, c, y0, y1, th, mat) => {
      // uzun divarları otaq-otaq bölmürük, sadəcə mərkəzə görə chunk seçirik
      const mid = (a + c) / 2, L = c - a, h = y1 - y0, y = (y0 + y1) / 2;
      b.chunk = 'walls' + ((w.dir === 'x' ? mid : w.at) > 22 ? 'E' : 'W');
      if (w.dir === 'x') b.box(L, h, th, mid, y, w.at, mat, { uv: 2 }); else b.box(th, h, L, w.at, y, mid, mat, { uv: 2 });
    };
    b.at(0, 0, 0);
    for (const [a, c] of solidSpans(w)) { seg(a, c, 0, H, T, 'wall'); seg(a + .001, c - .001, 0, .1, T + .03, 'dark'); }
    for (const [a, c] of w.gaps || []) {
      seg(a, c, DOOR_H, H, T, 'wall');
      seg(a, a + .06, 0, DOOR_H, T + .06, 'dark'); seg(c - .06, c, 0, DOOR_H, T + .06, 'dark'); seg(a, c, DOOR_H - .06, DOOR_H, T + .06, 'dark');
    }
  }
}

// Divar üzərində nazik panel. side: +1/-1 — divarın hansı üzü
function panel(b, dir, at, side, from, to, y0, y1, mat, uv = 2, th = .03) {
  b.at(0, 0, 0); const L = to - from, m = (from + to) / 2, o = at + side * (T / 2 + th / 2), h = y1 - y0, y = (y0 + y1) / 2;
  b.chunk = 'panels'; if (dir === 'x') b.box(L, h, th, m, y, o, mat, { uv }); else b.box(th, h, L, o, y, m, mat, { uv });
}

function windows(b, from, to) {
  b.chunk = 'win'; const n = Math.round((to - from) / 1.6), s = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const x = from + (i + .5) * s; b.at(x, 0, T / 2 + .02);
    b.plane(s, 2.5, 0, 1.75, 0, (i * 7) % 5 < 2 ? 'blind' : 'win');
    b.box(.08, 2.6, .08, -s / 2, 1.75, .03, 'bronze'); b.box(s, .06, .07, 0, 1.0, .03, 'bronze');
  }
  b.at((from + to) / 2, 0, T / 2 + .02); b.box(.08, 2.6, .08, (to - from) / 2, 1.75, .03, 'bronze'); b.box(to - from, .08, .1, 0, .48, .03, 'bronze'); b.box(to - from, .08, .1, 0, 3.02, .03, 'bronze');
}

// Təkrarlanan əşyalar InstancedMesh ilə çəkilir
const chair = (b, x, z, ry, seat = 'orange') => b.instance('chair:' + seat, (p) => { // baxış istiqaməti +z
  p.box(.46, .07, .44, 0, .47, 0, seat); p.box(.44, .5, .04, 0, .82, -.23, 'dark', { rx: -.12 }); p.box(.06, .3, .04, 0, .55, -.23, 'black');
  p.cyl(.025, .025, .34, 0, .28, 0, 'black', 6); for (const a of [0, 1.05, 2.09]) p.box(.54, .035, .05, 0, .09, 0, 'black', { ry: a });
  for (const s of [-1, 1]) { p.box(.04, .2, .04, s * .26, .58, -.02, 'black'); p.box(.06, .03, .26, s * .26, .69, .02, 'black'); }
}, x, 0, z, ry);
export const MONITORS = []; // oyunçuya yaza bilən ekranlar: whisper.js
const monitor = (b, x, y, z, ry, scr) => {
  if (scr !== 's_clue' && (x || z)) MONITORS.push({ x, y: y + .36, z, ry, size: 1 });
  b.instance('monitor', (p) => { p.geo(MON_BACK, 0, .36, 0, 'black'); p.box(.05, .22, .04, 0, .1, -.03, 'black'); p.cyl(.13, .13, .015, 0, .008, 0, 'black', 14); }, x, y, z, ry);
  b.instance('screen:' + scr, (p) => p.geo(MON_FRONT, 0, .36, 0, scr), x, y, z, ry);
};
const desk = (b, x, z, w, d, ry = 0) => b.instance(`desk:${w}x${d}`, (p) => {
  p.box(w - .01, .035, d - .01, 0, .73, 0, 'desk');
  for (const i of [-1, 1]) for (const j of [-1, 1]) p.box(.06, .71, .06, i * (w / 2 - .05), .355, j * (d / 2 - .05), 'dark');
  for (const j of [-1, 1]) p.box(w - .1, .05, .03, 0, .68, j * (d / 2 - .05), 'dark');
}, x, 0, z, ry);
const stackChair = (b, x, z, ry, c) => b.instance('stack:' + c, (p) => {
  p.box(.44, .04, .42, 0, .45, 0, c); p.box(.44, .38, .035, 0, .68, -.21, c, { rx: -.15 }); for (const s of [-1, 1]) for (const t of [-1, 1]) p.box(.025, .45, .025, s * .19, .22, t * .18, 'dark');
}, x, 0, z, ry);

const BUILD = {
  bench(b, f) {
    desk(b, f.x, f.z - .4, 1.6, .8); desk(b, f.x, f.z + .4, 1.6, .8);
    const scr = ['s_login', 'off', 's_code', 's_login2', 'off', 's_fail', 'off', 's_purple', 's_login', 'off', 's_login2', 'off', 's_code', 'off'];
    [1, -1].forEach((s, k) => {
      const ry = s > 0 ? 0 : Math.PI, clue = f.x > 11 && f.x < 11.5 && f.z < 4 && s > 0;
      monitor(b, f.x + .05 * s, .75, f.z + .17 * s, ry, clue ? 's_clue' : scr[(f.seed * 5 + k * 3) % scr.length]);
      b.at(f.x, .75, f.z, ry); b.box(.42, .02, .14, 0, .012, .56, 'black'); b.box(.06, .025, .1, .32, .013, .56, 'black'); b.box(.18, .04, .17, -.52, .02, .3, 'black');
      const j = ((f.seed * 13 + k * 7) % 5 - 2) * .06;
      chair(b, f.x + j, f.z + s * .92, s > 0 ? Math.PI + j * 3 : j * 3, f.seed % 3 ? 'dark' : 'orange');
    });
  },
  table(b, f) {
    desk(b, f.x, f.z, f.w, f.d); const cols = ['green', 'blue', 'gray', 'orange'];
    [-.6, .6].forEach((dx, i) => { chair(b, f.x + dx, f.z + 1, Math.PI + dx * .5, cols[(f.seed + i) % 4]); chair(b, f.x + dx, f.z - 1, dx * .4, cols[(f.seed + i + 2) % 4]); });
    b.at(f.x - .5, .75, f.z + .15, .4 * f.seed); b.box(.34, .015, .24, 0, .01, 0, 'metal'); b.plane(.32, .2, 0, .12, -.13, f.seed % 2 ? 's_code' : 'off', { rx: -.2 }); b.box(.34, .22, .01, 0, .12, -.138, 'metal', { rx: -.2 });
    b.at(f.x + .3, .75, f.z - .3, f.seed); b.box(.21, .01, .29, 0, .006, 0, 'cup'); b.box(.09, .012, .09, .25, .006, .05, 'orange');
  },
  column(b, f) { b.at(f.x, 0, f.z); b.box(f.w, H, f.d, 0, H / 2, 0, f.mat); b.box(f.w + .03, .1, f.d + .03, 0, .05, 0, 'dark'); },
  beanbag(b, f) { b.at(f.x, 0, f.z); b.ball(.45, .62, 0, .26, 0, f.mat); b.ball(.28, .8, 0, .5, -.12, f.mat); },
  plant(b, f) {
    b.at(f.x, 0, f.z); b.cyl(.2, .15, .4, 0, .2, 0, 'white', 12); b.cyl(.18, .18, .02, 0, .4, 0, 'soil', 12);
    for (let i = 0; i < 11; i++) b.box(.07, .75, .012, Math.cos(i * 2.4) * .1, .72, Math.sin(i * 2.4) * .1, 'leaf', { ry: -i * 2.4 + 1.57, rx: .28 + (i % 3) * .12 });
  },
  rack(b, f) { b.instance('rack', (p) => { p.box(.78, 2.2, .98, 0, 1.1, 0, 'black'); p.plane(.72, 2.05, 0, 1.12, .495, 'rack'); p.plane(.72, 2.05, 0, 1.12, -.495, 'rack', { ry: Math.PI }); }, f.x, 0, f.z); },
  terminal(b, f) { desk(b, f.x, f.z, 1.6, .8, Math.PI / 2); b.at(f.x - .05, .75, f.z, -Math.PI / 2); b.box(.44, .02, .15, 0, .012, .24, 'black'); chair(b, f.x - .3, f.z + 1.5, 2.2, 'dark'); },
  counter(b, f) {
    b.at(f.x, 0, f.z); b.box(f.w, .86, f.d, 0, .43, 0, 'dark'); b.box(f.w + .04, .05, f.d + .04, 0, .895, 0, 'desk'); for (let i = -3; i <= 3; i++) b.box(.012, .74, .01, i * 1.1, .46, -.355, 'metal');
    b.box(f.w, .6, .35, 0, 2.05, .16, 'red'); // yuxarı şkaflar
    b.box(.4, .42, .4, 1.9, 1.13, .05, 'black'); b.box(.3, .05, .12, 1.9, 1.3, -.2, 'steel'); b.cyl(.05, .05, .06, 1.9, 1.02, -.18, 'steel', 8); b.box(.6, .02, .45, -1.2, .925, 0, 'steel'); b.cyl(.015, .015, .3, -1.2, 1.07, .22, 'steel', 6);
    b.box(.5, .28, .34, 3.1, 1.06, .05, 'steel'); b.plane(.36, .2, 3.05, 1.06, -.122, 'off', { ry: Math.PI });
  },
  fridge(b, f) { b.at(f.x, 0, f.z); b.box(f.w, f.h, f.d, 0, f.h / 2, 0, 'steel'); b.box(f.w, .015, .01, 0, 1.2, -f.d / 2, 'dark'); b.box(.03, .5, .04, -.35, 1.5, -f.d / 2 - .02, 'dark'); b.box(.03, .4, .04, -.35, .9, -f.d / 2 - .02, 'dark'); },
  round(b, f) {
    b.at(f.x, 0, f.z); b.cyl(.55, .55, .035, 0, .73, 0, 'desk', 24); for (let i = 0; i < 4; i++) b.box(.04, .72, .04, Math.cos(i * 1.57 + .78) * .36, .36, Math.sin(i * 1.57 + .78) * .36, 'wood');
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + f.x; b.at(f.x + Math.cos(a) * .85, 0, f.z + Math.sin(a) * .85, -a); b.cyl(.19, .19, .04, 0, .48, 0, 'red', 14); for (const s of [0, 2.09, 4.18]) b.box(.03, .48, .03, Math.cos(s) * .13, .24, Math.sin(s) * .13, 'wood'); }
  },
  bin(b, f) { b.at(f.x, 0, f.z); b.cyl(.2, .17, .65, 0, .33, 0, 'metal', 14); },
  row(b, f) { const cols = ['gray', 'green', 'blue']; for (let i = 0; i < f.n; i++) stackChair(b, f.x + (i - (f.n - 1) / 2) * .6, f.z, Math.PI + ((i * 5) % 3 - 1) * .07, cols[(i * 2 + (f.z | 0)) % 3]); },
  lectern(b, f) { b.at(f.x, 0, f.z); b.box(.4, 1.05, .3, 0, .525, 0, 'white'); b.box(.6, .04, .46, 0, 1.1, 0, 'white', { rx: .12 }); b.cyl(.09, .09, .01, 0, .75, .156, 'red', 20, { rx: 1.5708 }); },
  reception(b, f) { b.at(f.x, 0, f.z); b.box(f.w, 1.05, f.d, 0, .525, 0, 'slats', { uv: 1 }); b.box(f.w + .1, .05, f.d + .1, 0, 1.075, 0, 'desk'); monitor(b, f.x - .15, 1.1, f.z + .6, -Math.PI / 2, 's_fail'); },
  sofa(b, f) { b.at(f.x, 0, f.z); b.box(f.w, .4, f.d, 0, .22, 0, 'blue'); b.box(.22, .4, f.d, .34, .58, 0, 'blue'); for (const s of [-1, 1]) b.box(f.w, .55, .16, 0, .3, s * (f.d / 2 - .08), 'blue'); },
  kiosk(b, f) { b.at(f.x, 0, f.z); b.box(.1, 1, .1, 0, .5, .05, 'dark'); b.box(.36, .03, .3, 0, .015, .05, 'dark'); b.box(.5, .36, .05, 0, 1.15, 0, 'black', { rx: .35 }); },
  vending(b, f) { b.at(f.x, 0, f.z); b.box(f.w, f.h, f.d, 0, f.h / 2, 0, 'dark'); b.plane(f.w - .04, f.h - .1, 0, f.h / 2 + .02, f.d / 2 + .005, 'vending'); },
  bench1(b, f) { b.at(f.x, 0, f.z); b.box(f.w, .07, f.d, 0, .42, 0, 'wood'); for (const s of [-1, 1]) b.box(.06, .4, f.d - .06, s * (f.w / 2 - .2), .2, 0, 'dark'); },
};

function dressing(b) {
  windows(b, 1.2, 8.6); windows(b, 9.5, 17.6); windows(b, 18.4, 24.5); windows(b, 25.5, 31.6);
  panel(b, 'z', 0, 1, 1, 5.5, .5, 3, 'hex', 1.4); panel(b, 'z', 0, 1, 6.5, 11, .5, 3, 'hex', 1.4);
  panel(b, 'x', 12, -1, 6.2, 13.8, 0, H, 'red'); panel(b, 'z', 18, 1, 7.2, 11.9, 0, H, 'teal'); panel(b, 'z', 32, -1, .1, 7.8, 0, H, 'blue');
  panel(b, 'x', 15, 1, 20.1, 26.6, 0, H, 'slats', 1.6); panel(b, 'x', 15, 1, 26.6, 27.3, 0, H, 'moss'); panel(b, 'x', 15, 1, 32.7, 33.9, 0, H, 'moss'); panel(b, 'x', 15, 1, 33.9, 40.9, 0, H, 'slats', 1.6);
  panel(b, 'x', 23, -1, 20.1, 28.9, 0, H, 'blue'); panel(b, 'x', 23, -1, 31.1, 40.9, 0, H, 'blue'); panel(b, 'x', 15, 1, 11.2, 16.9, 0, H, 'slats', 1.6);
  panel(b, 'z', 3, 1, 15.1, 22.9, 0, H, 'red'); panel(b, 'z', 14, 1, 26.1, 32.9, 0, H, 'slats', 1.6); panel(b, 'x', 33, -1, 23.1, 29.9, 0, H, 'red'); panel(b, 'z', 44, -1, 12.1, 14.9, 0, H, 'red'); panel(b, 'z', 0, 1, 23.1, 25.9, 0, H, 'red');
  panel(b, 'x', 26, -1, 30, 36, .9, 1.02, 'red'); panel(b, 'x', 12, 1, 26.5, 36.5, .9, 1.02, 'red');
  // Tavandan asılan kabel qutuları (foto 01, 11)
  b.chunk = 'trays'; b.at(0, 0, 0);
  const tray = (x0, x1, z) => { b.box(x1 - x0, .08, .1, (x0 + x1) / 2, 2.98, z, 'white'); for (let x = x0 + .8; x < x1; x += 2.6) b.box(.012, .42, .012, x, 3.2, z, 'metal'); };
  const trayZ = (z0, z1, x) => b.box(.1, .08, z1 - z0, x, 2.985, (z0 + z1) / 2, 'white');
  for (const z of [3.3, 5.8, 8.3]) { tray(.5, 17.8, z); tray(18.3, 31.8, z); } for (const x of [4.5, 8.7, 12.9, 16.8, 21.6, 25, 28.2]) trayZ(.3, 11.8, x);
  const duct = (x0, x1, z) => { b.cyl(.17, .17, x1 - x0, (x0 + x1) / 2, 3.18, z, 'metal', 10, { rz: Math.PI / 2 }); }; duct(.3, 43.7, 14.5); duct(.3, 43.7, 23.5); duct(20.4, 40.7, 21.5); duct(3.3, 16.7, 16);
  // Proyektor ekranı
  b.chunk = 'event'; b.at(30, 0, 15.16); b.box(4.6, 2.5, .04, 0, 1.75, 0, 'dark'); b.plane(4.4, 2.3, 0, 1.75, .025, 's_login'); b.at(30, 0, 19.6); b.box(.5, .16, .4, 0, 2.8, 0, 'white'); b.box(.04, .5, .04, 0, 3.1, 0, 'white');
  // Ağ lövhə
  b.chunk = 'peer'; b.at(31.86, 0, 4, -Math.PI / 2); b.box(2.6, 1.3, .03, 0, 1.55, 0, 'desk');
}

function tick() {
  const s = new THREE.Shape(); [[-.16, .02], [-.09, .09], [-.03, .03], [.12, .19], [.19, .12], [-.03, -.11]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }); g.translate(0, 0, -.025); return g;
}

export function buildWorld(scene) {
  const mats = materials(), b = new Builder(mats);
  buildShell(b);
  for (const f of FURNITURE) { b.chunk = roomAt(f.x, f.z)?.id || 'x'; BUILD[f.type](b, f); }
  dressing(b);
  b.build(scene, ['ceilGray', 'ceilDark', 'win', 'blind', 'hex', 'carpet', 'tile', 'raised']);

  const decal = (tex, w, h, x, y, z, ry, o = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.glow ? new THREE.MeshBasicMaterial({ map: tex, color: o.glow, fog: false }) : new THREE.MeshStandardMaterial({ map: tex, transparent: !!o.alpha, roughness: .7 }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
  };
  decal(TX.wordCloud(), 3.4, 2.72, 17.885, 1.85, 9.6, -Math.PI / 2, { alpha: true });
  decal(TX.wordCloud(), 3.2, 2.56, 18.5, 1.8, 26 - .115, Math.PI, { alpha: true });

  // Asma göstəricilər (real laboratoriyadakı tünd-qırmızı "Zone" lövhələri kimi)
  const hang = (text, sub, x, z, axis, o) => {
    const t = TX.sign(text, sub, o), ry = axis === 'x' ? Math.PI / 2 : 0, dx = axis === 'x' ? .012 : 0, dz = axis === 'x' ? 0 : .012;
    decal(t, .8, .4, x + dx, 2.5, z + dz, ry, o); decal(t, .8, .4, x - dx, 2.5, z - dz, ry + Math.PI, o);
  };
  hang('Machine Learning', 'zone', 4.5, 5.6, 'z'); hang('Cybersecurity', 'zone', 13, 5.6, 'z');
  hang('Main Lab', '▲', 6.5, 12.7, 'x'); hang('Main Lab', '▲', 13.5, 12.7, 'x'); hang('Peer Learning', '▲', 26.6, 12.7, 'x'); hang('Server Room', '▲', 36.4, 12.7, 'x');
  hang('Coffee Zone', '▼', 8.4, 14.3, 'x'); hang('Coffee Zone', '', 17.7, 17.6, 'z'); hang('Event Hall', '', 19.3, 17.6, 'z'); hang('Event Hall', '▲', 28.4, 23.7, 'x'); hang('Event Hall', '', 41.7, 17.6, 'z');
  const ex = { bg: '#a80018', glow: 0xffffff }; hang('EXIT', '▼', 19.4, 25.3, 'x', ex); hang('EXIT', '▼', 24.6, 25.3, 'x', ex); hang('EXIT', '▶', 1.5, 22.4, 'z', ex); hang('EXIT', '', 42.5, 22.4, 'z', ex); hang('EXIT', '', 18.5, 21.8, 'z', ex);
  decal(TX.sign('EXIT', '', ex), 1.3, .5, 22, 2.72, 33 - .13, Math.PI, ex);
  const clockTex = TX.clock();
  decal(clockTex, .9, .34, 9.6, 2.75, 12 - .14, Math.PI, { glow: 0xffffff }); decal(clockTex, .9, .34, 18.5, 2.7, 12.115, 0, { glow: 0xffffff }); decal(clockTex, .9, .34, 26, 2.7, 33 - .15, Math.PI, { glow: 0xffffff });

  // Terminal ekranı
  const term = new THREE.Group(); { const tb = new Builder(mats); monitor(tb, 0, 0, 0, 0, 's_code'); tb.build(term); } scene.add(term);
  const kiosk = decal(TX.sign('git push', 'origin main', { bg: '#07140c', fg: '#36ff86' }), .46, .3, 24.1, 1.16, 32.57, 0, { glow: 0xffffff }); kiosk.rotation.set(.35, Math.PI, 0, 'YXZ');

  // Açılış səhnəsinin canlı ekranı oyunçunun öz monitorunu örtür; panikada bütün ekranlar qızarır
  const liveTex = TX.liveScreen(), panicTex = TX.panic(), runTex = TX.runScreen(), mine = new THREE.Mesh(MON_FRONT, new THREE.MeshBasicMaterial({ map: liveTex })); mine.position.set(12.87, 1.11, 8.13 - .006); mine.rotation.y = Math.PI; mine.visible = false; scene.add(mine);
  const phoneTex = TX.lostPhone(), whisperTex = TX.whisperScreen(), whisper = { draw: whisperTex.draw, mesh: new THREE.Mesh(MON_FRONT, new THREE.MeshBasicMaterial({ map: whisperTex, fog: false })) }; whisper.mesh.visible = false; scene.add(whisper.mesh);
  MONITORS.push({ x: 30, y: 1.75, z: 15.2, ry: 0, size: 6.37 }); // tədbir zalının böyük ekranı
  const scr = TX.SCREENS.map(k => mats['s_' + k]), base = scr.map(m => ({ map: m.map, color: m.color.clone() }));
  const live = {
    warm(r) { r.initTexture(panicTex); r.initTexture(liveTex); r.initTexture(runTex); r.initTexture(phoneTex); r.initTexture(whisperTex); },
    // Yaşıl Çeklərdən sonra. 1: hamısı "[ 0% ] RUN" olur, 2: yenidən sönüb-yanır və nəbz kimi vurur
    haunt(level) { this.level = level; this.from = null; if (!level) this.panic(false); else for (const m of scr) m.map = runTex; },
    pulse(t) { if (!this.level) return; this.from ??= t; const e = t - this.from, k = e < 1 ? ((e * 6 | 0) % 2 ? 1.5 : .02) : this.level > 1 ? 1 + Math.sin(t * 3.2) * .55 : 1.05; for (const m of scr) m.color.setScalar(k); },
    relabel() { TX.repaintPhone(phoneTex); TX.repaintClue(base[TX.SCREENS.indexOf('clue')].map); },
    show(on) { mine.visible = on; this.panic(false); },
    blackout() { for (const m of scr) m.color.setScalar(.01); },
    panic(on) { scr.forEach((m, i) => { m.map = on ? panicTex : base[i].map; if (on) m.color.setScalar(1.3); else m.color.copy(base[i].color); }); },
    update(t, mode) { liveTex.draw(t, mode); mine.material.color.setScalar(mode === 'code' ? .8 : 1.25); },
  };

  // Çıxış qapısı (sürüşən şüşə)
  const glass = new THREE.MeshStandardMaterial({ color: 0x8fb6c0, transparent: true, opacity: .28, roughness: .1 });
  const doors = [-1, 1].map(s => {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(.94, 2.2, .03), glass));
    for (const [w, h, x, y] of [[.06, 2.28, -.47, 0], [.06, 2.28, .47, 0], [.98, .08, 0, 1.1], [.98, .12, 0, -1.08], [.03, .7, -s * .36, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), mats.bronze); m.position.set(x, y, 0); g.add(m); }
    g.position.set(22 + s * .5, 1.15, 33); g.userData.x = g.position.x; g.userData.s = s; scene.add(g); return g;
  });
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), mats.win); outside.position.set(22, 1.6, 35.5); outside.rotation.y = Math.PI; scene.add(outside);

  // Kilidli qapılar: hər oyunda bir hissəsi görünür. leaf: açılanda gizlənən qanadlar
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .15, .3), fog: false }), gates = {};
  for (const l of [...DOORS, ...SIDE_DOORS]) {
    const g = gates[l.id] = new THREE.Group(), leaf = g.userData.leaf = new THREE.Group(), off = l.side ? l.side * (T / 2 + .02) : 0; g.position.set(l.x, 0, l.z); g.rotation.y = l.dir === 'x' ? 0 : Math.PI / 2; g.add(leaf); scene.add(g);
    const parts = { gray: [], black: [], metal: [], led: [] }, frame = [], box = (to, w, h, d, x, y, z) => to.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z + off)), put = (geo, mat, to) => { const o = new THREE.Mesh(mergeGeometries(geo), mat); o.castShadow = o.receiveShadow = mat !== ledMat; to.add(o); };
    if (!l.side) box(parts.black, 2, DOOR_H, .02, 0, DOOR_H / 2, 0); // qanadların arasındakı çatdan işıq keçməsin
    for (const s of [-1, 1]) box(parts.gray, .985, DOOR_H - .02, .06, s * .5, DOOR_H / 2, 0);
    if (l.side) { for (const s of [-1, 1]) box(frame, .07, DOOR_H + .07, .09, s * 1.03, DOOR_H / 2 + .03, 0); box(frame, 2.13, .07, .09, 0, DOOR_H + .035, 0); put(frame, mats.black, g); const hole = new THREE.Mesh(new THREE.PlaneGeometry(2, DOOR_H), new THREE.MeshBasicMaterial({ color: 0, fog: false })); hole.rotation.y = Math.PI; hole.position.set(0, DOOR_H / 2, l.side * (T / 2 + .012)); g.add(hole); }
    for (const f of l.side ? [l.side] : [-1, 1]) { for (const s of [-1, 1]) { box(parts.black, .16, .75, .012, s * .32, 1.6, f * .034); box(parts.metal, .62, .045, .05, s * .5, 1.02, f * .06); } box(parts.black, .1, .16, .03, .12, 1.25, f * .045); box(parts.led, .035, .035, .012, .12, 1.29, f * .066); }
    for (const k in parts) put(parts[k], k === 'led' ? ledMat : mats[k], leaf);
  }

  // İnteraktiv obyektlər
  const items = [], tg = tick(), greenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.1, 1.7, .4) });
  for (const id of ['a', 'b']) { const mesh = new THREE.Mesh(tg, greenMat); scene.add(mesh); items.push({ type: 'check', id, mesh, x: 0, y: 0, z: 0, label: 'do.check' }); }
  for (const { x, y, z } of COFFEE_SPOTS.slice(0, 5)) {
    const mesh = new THREE.Group(), cup = new THREE.Mesh(new THREE.CylinderGeometry(.045, .034, .12, 14), mats.cup), band = new THREE.Mesh(new THREE.CylinderGeometry(.043, .038, .05, 14), mats.red), lid = new THREE.Mesh(new THREE.CylinderGeometry(.048, .048, .012, 14), mats.black);
    cup.position.y = .06; band.position.y = .06; band.scale.set(1.04, 1, 1.04); lid.position.y = .125; mesh.add(cup, band, lid); mesh.position.set(x, y, z); scene.add(mesh);
    items.push({ type: 'coffee', mesh, x, y: y + .06, z, label: 'do.coffee' });
  }
  const kit = worldMaterials(), gear = (type) => {
    const mesh = new THREE.Group(), src = new THREE.Group(), m = itemModel(type, kit); src.add(m); if (type === 'gun') { m.rotation.z = Math.PI / 2; m.position.y = .026; mesh.rotation.y = .5; } else mesh.rotation.y = items.length * 1.9;
    mesh.add(...flatten(src).children); mesh.traverse(o => { o.castShadow = o.receiveShadow = true; }); scene.add(mesh); items.push({ type, mesh, x: 0, y: 0, z: 0, label: 'do.' + type });
  };
  for (const type of ['gun', 'cell', 'cell', 'duck', 'duck', 'duck', 'torch', 'torch', 'torch', 'torch', 'usb', 'usb', 'card']) gear(type);
  for (const l of [...DOORS, ...SIDE_DOORS]) items.push({ type: 'locked', id: l.id, x: l.x, y: 1.2, z: l.z, w: l.dir === 'x' ? 2 : .3, d: l.dir === 'x' ? .3 : 2, name: l.name, label: 'do.locked' });
  items.push({ type: 'terminal', x: 0, y: 0, z: 0, label: 'do.terminal' }, { type: 'exit', x: EXIT.x, y: EXIT.y, z: EXIT.z, label: 'do.exit' }, { type: 'exit', shape: 'door', x: 22, y: 1.2, z: 32.8, label: 'do.exit' }, { type: 'clue', x: CLUE.x, y: CLUE.y, z: CLUE.z, label: 'do.clue' });
  for (const f of FURNITURE) if (f.hide) items.push({ type: 'hide', x: f.x, y: .6, z: f.z, w: f.w, d: f.d, label: 'do.hide' });

  // Dostların izləri: ekranı zəif işıqlanan telefon və laptop, ya da cırıq vərəq
  const glowMat = {}; for (const k of ['phone', 'laptop', 'note']) glowMat[k] = new THREE.MeshBasicMaterial({ map: TX.traceScreen(k), color: k === 'note' ? 0xa89f8a : 0xffffff, side: THREE.DoubleSide });
  FRIENDS.forEach((f, i) => {
    const mesh = new THREE.Group(), add = (geo, mat, y, z, rx) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, y, z); m.rotation.x = rx; mesh.add(m); };
    if (f.kind === 'phone') { add(new THREE.BoxGeometry(.1, .012, .19), mats.black, .006, 0, 0); add(new THREE.PlaneGeometry(.09, .175), glowMat.phone, .0135, 0, -Math.PI / 2); }
    else if (f.kind === 'laptop') { add(new THREE.BoxGeometry(.36, .02, .25), mats.dark, .01, 0, 0); add(new THREE.BoxGeometry(.36, .24, .012), mats.dark, .13, -.15, -.25); add(new THREE.PlaneGeometry(.33, .21), glowMat.laptop, .131, -.142, -.25); }
    else add(new THREE.PlaneGeometry(.21, .27), glowMat.note, .006, 0, -Math.PI / 2);
    mesh.rotation.y = i * 1.7; scene.add(mesh); items.push({ type: 'trace', friend: i, mesh, x: 0, y: 0, z: 0, label: 'do.trace' });
  });

  // Aparılan adamın telefonu və özü (lost.js)
  { const mesh = new THREE.Group(), add = (geo, mat, y, rx) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.rotation.x = rx; mesh.add(m); }; add(new THREE.BoxGeometry(.1, .012, .19), mats.black, .006, 0); add(new THREE.PlaneGeometry(.09, .175), new THREE.MeshBasicMaterial({ map: phoneTex, color: new THREE.Color(1.6, 1.6, 1.6), fog: false }), .0135, -Math.PI / 2); mesh.rotation.y = -.5; scene.add(mesh); items.push({ type: 'phone', mesh, x: 0, y: 0, z: 0, label: 'do.trace' }); }
  items.push({ type: 'lost', x: 0, y: 1, z: 0, off: true, label: 'do.lost' });

  return {
    gates, term, whisper, monitors: MONITORS,
    arrange(plan) {
      const put = (i, p) => { i.x = p.x; i.y = p.y; i.z = p.z; i.mesh.position.set(p.x, p.y, p.z); }, of = (t) => items.filter(i => i.type === t);
      of('check').forEach((i, k) => put(i, plan.checks[k])); of('trace').forEach((i, k) => put(i, plan.traces[k])); put(of('phone')[0], LOST_PHONE); for (const [type, at] of [['coffee', plan.coffees], ['gun', [GUN_SPOT]], ['cell', plan.cells], ['duck', plan.ducks], ['torch', plan.torches], ['usb', plan.usbs], ['card', plan.cards]]) of(type).forEach((i, k) => { put(i, at[k]); i.y += .06; i.mesh.rotation.x = 0; });
      const t = plan.terminal; Object.assign(items.find(i => i.type === 'terminal'), { x: t.x, y: t.y, z: t.z }); term.position.set(t.mx, t.my, t.mz); term.rotation.y = t.ry;
      for (const i of of('locked')) { const side = SIDE_DOORS.some(d => d.id === i.id); i.off = !side && !plan.locks.includes(i.id); gates[i.id].visible = !i.off; gates[i.id].userData.leaf.visible = true; }
    },
    items, live, clockTex, doors, checkLights: items.filter(i => i.type === 'check'),
    update(t) { live.pulse(t); for (const i of items) if (i.type === 'check' && i.mesh.visible) { i.mesh.rotation.y = t * 1.6; i.mesh.position.y = i.y + Math.sin(t * 2) * .03; } mats.rack.emissiveIntensity = 1.3 + Math.sin(t * 9) * .3; },
    openDoors(k) { for (const d of doors) d.position.x = d.userData.x + d.userData.s * k * .92; },
    reset() { live.haunt(0); for (const i of items) { i.used = false; if (i.mesh) i.mesh.visible = true; } this.openDoors(0); },
  };
}
