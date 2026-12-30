// Statik həndəsəni (otaq, material) cütlüyü üzrə bir mesh-ə yığır: minlərlə qutu -> onlarla draw call.
import * as THREE from 'three';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const cache = new Map();
const cached = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

// Təkrarlanan əşyaların prototipləri: ad -> [{mat, həndəsə}]
const protos = new Map();

export class Builder {
  constructor(materials) { this.mats = materials; this.buckets = new Map(); this.base = new THREE.Matrix4(); this.chunk = 'x'; this.inst = new Map(); }

  at(x, y, z, ry = 0) { this.base.makeRotationY(ry).setPosition(x, y, z); return this; }

  // uv: rəqəm verilsə, UV dünya koordinatından hesablanır (1 təkrar = uv metr)
  geo(g, x, y, z, mat, { rx = 0, ry = 0, rz = 0, uv = 0 } = {}) {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), ONE).premultiply(this.base);
    const key = this.chunk + '|' + mat;
    if (!this.buckets.has(key)) this.buckets.set(key, { mat, pos: [], nor: [], uv: [], idx: [] });
    const b = this.buckets.get(key), off = b.pos.length / 3;
    const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(M); w.fromBufferAttribute(n, i).transformDirection(M);
      b.pos.push(v.x, v.y, v.z); b.nor.push(w.x, w.y, w.z);
      if (!uv) b.uv.push(t.getX(i), t.getY(i));
      else if (Math.abs(w.y) > .5) b.uv.push(v.x / uv, v.z / uv);
      else if (Math.abs(w.x) > .5) b.uv.push(v.z / uv, v.y / uv);
      else b.uv.push(v.x / uv, v.y / uv);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.idx.push(g.index.getX(i) + off); else for (let i = 0; i < p.count; i++) b.idx.push(i + off);
    return this;
  }
  box(w, h, d, x, y, z, mat, o) { return this.geo(cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), x, y, z, mat, o); }
  cyl(r0, r1, h, x, y, z, mat, seg = 12, o) { return this.geo(cached(`c${r0},${r1},${h},${seg}`, () => new THREE.CylinderGeometry(r0, r1, h, seg)), x, y, z, mat, o); }
  ball(r, sy, x, y, z, mat) { return this.geo(cached(`s${r},${sy}`, () => new THREE.SphereGeometry(r, 14, 10).scale(1, sy, 1)), x, y, z, mat); }
  plane(w, h, x, y, z, mat, o) { return this.geo(cached(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)), x, y, z, mat, o); }

  // Nüsxə əlavə edir. İlk çağırışda draw(builder) prototipi başlanğıc nöqtəsində qurur.
  instance(name, draw, x, y, z, ry = 0) {
    if (!protos.has(name)) { const b = new Builder(this.mats); draw(b); protos.set(name, [...b.buckets.values()].map(k => ({ mat: k.mat, geo: toGeometry(k) }))); }
    const key = this.chunk + '|' + name; if (!this.inst.has(key)) this.inst.set(key, { name, list: [] });
    this.inst.get(key).list.push(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  }

  build(scene, noShadow = []) {
    // Hər otaq ayrıca InstancedMesh-dir ki, görünməyən otaqlar frustum culling ilə atılsın
    for (const [key, { name, list }] of this.inst) for (const p of protos.get(name)) {
      const m = new THREE.InstancedMesh(p.geo, this.mats[p.mat], list.length); list.forEach((x, i) => m.setMatrixAt(i, x));
      m.name = key; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; scene.add(m);
    }
    this.inst.clear();
    for (const [key, b] of this.buckets) {
      const m = new THREE.Mesh(toGeometry(b), this.mats[b.mat]); m.name = key; m.castShadow = !noShadow.includes(b.mat); m.receiveShadow = true;
      m.matrixAutoUpdate = false; scene.add(m);
    }
    this.buckets.clear();
  }
}

function toGeometry(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
  g.setIndex(b.idx); return g;
}
