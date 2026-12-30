// Occlusion culling: divar arxasındakı obyektlər çəkilmir. Görünmə hər kadr çəkilişdən əvvəl portals.js ilə hesablanır,
// baxış istiqamətindən asılı deyil, ona görə kamera dönəndə heç nə "peyda" olmur (istiqaməti Three.js özü süzür).
import * as THREE from 'three';
import { Portals, GW, GH } from './portals.js';

export const AO_LAYER = 1; // AO keçidi yalnız bu layihədəki (layer) obyektləri çəkir
const cellOf = (x, z) => Math.max(0, Math.min(GH - 1, Math.floor(z))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(x)));

// Mesh hansı xanalara toxunur (hər üçbucağın plan üzrə qutusu)
function cellsOf(mesh) {
  mesh.updateMatrixWorld(); const g = mesh.geometry, p = g.attributes.position, n = g.index ? g.index.count : p.count, cells = new Set(), M = new THREE.Matrix4(), v = new THREE.Vector3(), e = .02;
  for (let k = 0; k < (mesh.isInstancedMesh ? mesh.count : 1); k++) {
    if (mesh.isInstancedMesh) { mesh.getMatrixAt(k, M); M.premultiply(mesh.matrixWorld); } else M.copy(mesh.matrixWorld);
    const pts = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); pts[i * 2] = v.x; pts[i * 2 + 1] = v.z; }
    for (let i = 0; i < n; i += 3) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let j = 0; j < 3; j++) { const q = (g.index ? g.index.getX(i + j) : i + j) * 2; x0 = Math.min(x0, pts[q]); x1 = Math.max(x1, pts[q]); z0 = Math.min(z0, pts[q + 1]); z1 = Math.max(z1, pts[q + 1]); }
      for (let z = Math.max(0, Math.floor(z0 - e)); z <= Math.min(GH - 1, Math.floor(z1 + e)); z++) for (let x = Math.max(0, Math.floor(x0 - e)); x <= Math.min(GW - 1, Math.floor(x1 + e)); x++) cells.add(z * GW + x);
    }
  }
  return cells;
}

export class Occlusion {
  constructor(nav) { this.nav = nav; this.portals = new Portals(); this.statics = []; this.movers = []; this.on = true; this.pin = () => null; } // pin: həmişə çəkilən qruplar (açılış səhnəsinin aktyorları)
  // Yerini dəyişməyən mesh. Divarın kölgəsi lazımdır (Checker-in işığı divardan keçməsin), ona görə divarlar bura düşmür
  addStatic(mesh, ao = true) {
    if (ao) mesh.layers.enable(AO_LAYER); if (mesh.name.startsWith('walls')) return;
    const cells = [...cellsOf(mesh)].filter(c => this.portals.room[c] >= 0); if (cells.length) this.statics.push({ mesh, cells });
  }
  // Hərəkət edən və ya oyunun özü gizlətdiyi qrup: visible oyunundur, burada yalnız layer dəyişir. reach: ətrafında neçə xana yoxlanır
  addMover(root, { ao = false, reach = 1, only = null } = {}) { const m = { root, ao, reach, only, shown: null }; this.movers.push(m); this.show(m, true); }
  show(m, on) {
    if (m.shown === on) return; m.shown = on; const mask = on ? 1 | (m.ao ? 1 << AO_LAYER : 0) : 0;
    m.root.traverse(o => { if (o.isMesh && (!m.only || m.only(o))) o.layers.mask = mask; });
  }
  update(eye) {
    const see = this.portals.update(eye.x, eye.z, this.nav.locks), pin = this.pin(); if (!this.on) see.fill(1);
    for (const s of this.statics) { let v = false; for (const c of s.cells) if (see[c]) { v = true; break; } s.mesh.visible = v; }
    for (const m of this.movers) { if (!m.root.visible) continue; if (pin?.has(m.root)) { this.show(m, true); continue; } const p = m.root.position, c = cellOf(p.x, p.z), cx = c % GW, cz = (c / GW) | 0, r = m.reach; let v = false; for (let z = Math.max(0, cz - r); z <= Math.min(GH - 1, cz + r) && !v; z++) for (let x = Math.max(0, cx - r); x <= Math.min(GW - 1, cx + r); x++) if (see[z * GW + x]) { v = true; break; } this.show(m, v); }
  }
}
