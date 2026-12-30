// Yarı metal, yarı canlı hissələrin ümumi alətləri: canavar və divar kameraları bunlardan yığılır.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { fbm, grayMap, colorMap } from './surface.js';

const { lerp, smoothstep } = THREE.MathUtils;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)));
export const box = (w, h, d, ...p) => at(new THREE.BoxGeometry(w, h, d), ...p);
export const rod = (r0, r1, h, sides, ...p) => at(new THREE.CylinderGeometry(r0, r1, h, sides), ...p);

// Əyri boyunca dəyişən qalınlıqlı boru: əzələ, sinir, kabel, barmaq
export function limb(points, radii, seg = 10, sides = 8, flat = 1) {
  if (!points[0].isVector3) points = points.map(p => V(...p)); if (typeof radii === 'number') radii = [radii, radii];
  const curve = new THREE.CatmullRomCurve3(points), g = new THREE.TubeGeometry(curve, seg, 1, sides), p = g.attributes.position, uv = g.attributes.uv, c = V(0, 0, 0), v = V(0, 0, 0), reps = Math.max(1, Math.round(curve.getLength() * 2.5));
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, f = u * (radii.length - 1), k = Math.min(radii.length - 2, f | 0), r = lerp(radii[k], radii[k + 1], f - k); curve.getPointAt(u, c);
    for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(r); v.z *= flat; v.add(c); p.setXYZ(n, v.x, v.y, v.z); uv.setXY(n, u * reps, j / sides); }
  }
  g.computeVertexNormals(); return g;
}
// Şişmiş toxuma: kürə sinus dalğaları ilə əyilir
export function blob(r, x, y, z, s = [1, 1, 1], k = .22) {
  const g = new THREE.SphereGeometry(r, 14, 10), p = g.attributes.position, a = Math.random() * 9;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i) / r, Y = p.getY(i) / r, Z = p.getZ(i) / r, w = 1 + k * Math.sin(X * 4.1 + a) * Math.sin(Y * 3.7 + a * 2) + k * .6 * Math.sin(Z * 6.3 + X * 3 + a); p.setXYZ(i, X * r * w * s[0], Y * r * w * s[1], Z * r * w * s[2]); }
  g.computeVertexNormals(); return g.translate(x, y, z);
}
// Uzun kristal: dartılmış ikosaedr
export const shard = (w, l, ...p) => at(new THREE.IcosahedronGeometry(1, 0).scale(w, l, w).translate(0, l * .7, 0), ...p);

let mats = null;
export function biotech() {
  if (mats) return mats;
  const fine = fbm(16, 4), big = fbm(4, 5), vein = fbm(4, 3), mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), vary = fbm(3, 2);
  const rustMap = colorMap(i => { const r = smoothstep(big[i], .42, .6); return mix(mix([92, 88, 88], [58, 55, 58], fine[i]), mix([128, 58, 30], [62, 24, 16], fine[i]), r); });
  const fleshMap = colorMap(i => mix(mix([74, 22, 40], [36, 12, 34], smoothstep(big[i], .3, .7)), [150, 72, 76], smoothstep(fine[i], .5, .8) * .6));
  const veinMap = colorMap(i => { const k = smoothstep(1 - Math.abs(vein[i] * 2 - 1), .968, .999); return mix([0, 0, 0], mix([255, 18, 60], [140, 40, 255], smoothstep(vary[i], .4, .6)), k); });
  const M = (o) => new THREE.MeshStandardMaterial(o), bump = grayMap(fine, 0, 1), rough = grayMap(big, .35, 1);
  return mats = {
    rust: M({ map: rustMap, bumpMap: bump, bumpScale: 1.6, roughnessMap: rough, metalness: .4 }),
    plate: M({ map: rustMap, color: 0xe8ddd4, bumpMap: bump, bumpScale: 1, roughnessMap: rough, metalness: .15 }),
    flesh: M({ map: fleshMap, bumpMap: bump, bumpScale: 2.5, roughness: .4, emissiveMap: veinMap, emissive: 0xffffff, emissiveIntensity: 1.6 }),
    cable: M({ color: 0x100d12, roughness: .42 }),
    blade: M({ color: 0x9b9498, roughness: .3, metalness: .55, bumpMap: bump, bumpScale: .6 }),
    crystal: M({ color: 0x2a1a66, roughness: .2, emissive: 0x4a2cff, emissiveIntensity: 1.1, flatShading: true }),
  };
}
// Oynaqlara bağlı bütün mesh-ləri material üzrə bir SkinnedMesh-də birləşdirir: hər təpə nöqtəsi öz oynağı ilə bərk hərəkət edir
export function fuse(root, sphere) {
  const bones = [], groups = new Map(), own = new Set(Object.values(biotech()));
  root.traverse(o => { if (o.isMesh && own.has(o.material)) { if (!groups.has(o.material)) groups.set(o.material, []); groups.get(o.material).push(o); } });
  const out = {}, made = [];
  for (const [mat, list] of groups) {
    const mixed = list.some(m => !m.geometry.index), geos = list.map(m => {
      let b = bones.indexOf(m.parent); if (b < 0) b = bones.push(m.parent) - 1; const g = mixed && m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { si[i * 4] = b; sw[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
    });
    const name = Object.keys(biotech()).find(k => biotech()[k] === mat), s = new THREE.SkinnedMesh(mergeGeometries(geos), out[name] = mat.clone()); s.castShadow = name !== 'crystal'; s.boundingSphere = sphere.clone(); made.push(s); for (const m of list) m.removeFromParent();
  }
  const sk = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); for (const s of made) { root.add(s); s.bind(sk, new THREE.Matrix4()); } return out; // həndəsə oynağın öz koordinatındadır, ona görə tərs matrislər vahiddir
}
// Hissələri material üzrə yığır, sonda hər material bir mesh olur
export function kit(parent, own = biotech(), shadow = true) {
  const parts = {}, k = { add(name, ...g) { (parts[name] ||= []).push(...g); return k; }, done() {
    for (const n in parts) { const l = parts[n], mixed = l.some(g => !g.index) && l.some(g => g.index), m = new THREE.Mesh(mergeGeometries(mixed ? l.map(g => g.index ? g.toNonIndexed() : g) : l), own[n]); m.castShadow = shadow && n !== 'crystal'; m.receiveShadow = false; parent.add(m); } return parent;
  } }; return k;
}
