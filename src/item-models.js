// Əşyaların 3D modelləri. Eyni model həm yerdə (işıqdan asılı), həm əldə (matcap) çəkilir. Ön tərəf -z-dir.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';

const COLORS = { black: 0x17181b, metal: 0xaab0b8, yellow: 0xf2b705, orange: 0xe8641b, white: 0xe9e4da, red: 0xc4183c, skin: 0xb98363, sleeve: 0x27303f };
const glow = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.5, 2.4) });

export function worldMaterials() {
  const m = { glow: glow() }; for (const k in COLORS) m[k] = new THREE.MeshStandardMaterial({ color: COLORS[k], roughness: k === 'metal' ? .35 : .6, metalness: k === 'metal' ? .7 : 0 }); return m;
}
// Əldəki əşya fənərin lap yanındadır; səhnə işığı onu ağardardı, ona görə öz işığı var
export function handMaterials() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(44, 36, 4, 64, 64, 66);
  r.addColorStop(0, '#fff'); r.addColorStop(.35, '#b9b4ab'); r.addColorStop(.8, '#77767a'); r.addColorStop(1, '#4c4d54'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const matcap = new THREE.CanvasTexture(c); matcap.colorSpace = THREE.SRGBColorSpace;
  const m = { glow: glow() }; m.glow.fog = false; m.glow.color.multiplyScalar(.55); for (const k in COLORS) m[k] = new THREE.MeshMatcapMaterial({ color: COLORS[k], matcap, fog: false }); m.black.color.set(0x4a4d55); m.sleeve.color.set(0x46587a);
  const base = Object.fromEntries(Object.keys(COLORS).map(k => [k, m[k].color.clone()]));
  return { mats: m, dim(k) { for (const n in base) m[n].color.copy(base[n]).multiplyScalar(k); } };
}

const part = (g, geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s), ball = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 18, 12).scale(x, y, z);

const MODELS = {
  gun(g, m) {
    part(g, box(.046, .062, .19), m.black, 0, 0, 0); part(g, box(.05, .034, .13), m.yellow, 0, .016, -.015); part(g, box(.04, .12, .05), m.black, 0, -.078, .062, .24);
    part(g, box(.012, .03, .012), m.metal, 0, -.045, .015, -.3); for (const s of [-1, 1]) { part(g, cyl(.005, .005, .045, 8), m.metal, s * .014, .004, -.115, Math.PI / 2); part(g, box(.004, .007, .05), m.glow, s * .0265, .012, .01); }
    part(g, box(.012, .004, .022), m.glow, 0, .033, .07);
  },
  cell(g, m) { part(g, cyl(.026, .026, .09), m.black, 0, .045, 0); part(g, cyl(.0268, .0268, .026), m.glow, 0, .055, 0); part(g, cyl(.0268, .0268, .02), m.yellow, 0, .014, 0); part(g, cyl(.01, .01, .012), m.metal, 0, .095, 0); },
  torch(g, m) { for (const s of [-1, 1]) { const y = .016, x = s * .02; part(g, cyl(.0155, .0155, .066), m.red, x, y, .008, Math.PI / 2); part(g, cyl(.0157, .0157, .026), m.white, x, y, -.034, Math.PI / 2); part(g, cyl(.006, .006, .008, 10), m.metal, x, y, -.051, Math.PI / 2); } },
  usb(g, m) { part(g, box(.036, .018, .075), m.red, 0, .012, .02); part(g, box(.026, .01, .032), m.metal, 0, .012, -.033); part(g, box(.012, .004, .012), m.glow, 0, .022, .035); },
  card(g, m) { part(g, box(.12, .004, .078), m.white, 0, .003, 0); part(g, box(.12, .005, .02), m.red, 0, .003, -.026); part(g, box(.02, .006, .016), m.yellow, -.036, .003, .01); part(g, box(.012, .006, .012), m.glow, .042, .003, .02); },
  duck(g, m) {
    part(g, ball(.062, 1, .78, 1.25), m.yellow, 0, .048, .01); part(g, ball(.04), m.yellow, 0, .118, -.036); part(g, new THREE.ConeGeometry(.022, .05, 12), m.yellow, 0, .078, .082, .9);
    part(g, ball(.02, 1, .4, 1.2), m.orange, 0, .11, -.078); for (const s of [-1, 1]) { part(g, ball(.0065), m.black, s * .022, .13, -.067); part(g, ball(.03, .35, .7, 1.2), m.yellow, s * .058, .055, .015); }
  },
  coffee(g, m) { part(g, cyl(.045, .034, .12), m.white, 0, .06, 0); part(g, cyl(.0448, .0398, .05), m.red, 0, .062, 0); part(g, cyl(.048, .048, .012), m.black, 0, .125, 0); },
};
export function itemModel(kind, mats) { const g = new THREE.Group(); MODELS[kind](g, mats); return g; }
// Hərəkətsiz hissələri material üzrə bir mesh-ə yığır
export function flatten(g) {
  g.updateMatrixWorld(true); const by = new Map(), out = new THREE.Group(); g.traverse(o => { if (o.isMesh) { const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry).applyMatrix4(o.matrixWorld); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(geo); } });
  for (const [m, l] of by) out.add(new THREE.Mesh(mergeGeometries(l), m)); return out;
}

// Sağ əl: əşyanı tutan yumruq və qol. y, z: tutma nöqtəsi; wide: enli əşya, əl yandan tutur və baş barmaq görünmür
export function fist(mats, y, z, wide) {
  const g = new THREE.Group(); g.position.x = wide ? .03 : 0; part(g, ball(.036, .9, 1.05, .85), mats.skin, .012, y, z + .012);
  for (let i = 0; i < 4; i++) part(g, new THREE.CapsuleGeometry(.0095, .05, 4, 8), mats.skin, -.004, y + .026 - i * .0185, z - .03 + i * .003, 0, Math.PI / 2);
  if (!wide) part(g, new THREE.CapsuleGeometry(.0105, .04, 4, 8), mats.skin, -.03, y + .03, z, .9);
  part(g, cyl(.026, .034, .1), mats.skin, .022, y - .05, z + .065, -.95, .12); part(g, cyl(.043, .056, .26), mats.sleeve, .04, y - .135, z + .185, -.95, .12); return g;
}
