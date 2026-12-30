// Biopod: divara yapışmış canlı kamera. Başı koridoru süpürür; oyunçu şüasında bir az qalsa, Checker-i çağırır.
import * as THREE from 'three';
import { CFG } from './config.js';
import { POD_SPOTS } from './layout.js';
import { V, at, box, rod, limb, blob, kit, biotech } from './biotech.js';

const P = CFG.pod, HEIGHT = 2.3, OUT = .3, SWEEP = 1.12, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const { clamp } = THREE.MathUtils;

export class Biopods {
  constructor(scene, nav, audio) {
    this.nav = nav; this.audio = audio; this.t = 0; const mats = { ...biotech() }; mats.flesh = this.flesh = mats.flesh.clone();
    // Həndəsə bir dəfə qurulur, bütün kameralar onu paylaşır
    const base = new THREE.Group(), k = kit(base, mats).add('flesh', blob(.13, 0, 0, .02, [1.1, 1.25, .5]), limb([[0, 0, .02], [0, .03, .14], [0, 0, .25]], [.07, .04, .05], 8, 8)).add('rust', rod(.075, .09, .04, 10, 0, 0, .05, Math.PI / 2), box(.05, .3, .03, .0, .02, .015, 0, 0, .3));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .2, l = .24 + (i * 7 % 5) * .06, c = Math.cos(a), s = Math.sin(a); k.add(i % 3 ? 'flesh' : 'cable', limb([[c * .05, s * .05, .05], [c * l * .5, s * l * .5 + .03, .035], [c * l * .8 - s * .05, s * l * .8 + c * .05, .012], [c * l * 1.25, s * l * 1.25, .006]], [.03, .018, .011, .003], 10, 6)); } k.done();
    const head = new THREE.Group(); kit(head, mats).add('flesh', blob(.1, 0, 0, -.02, [1, 1, 1.1], .1)).add('rust', rod(.062, .078, .1, 16, 0, 0, .09, Math.PI / 2), box(.2, .025, .1, 0, .083, .07, .15), box(.02, .12, .08, .098, 0, .03), box(.02, .12, .08, -.098, 0, .03)).add('cable', at(new THREE.TorusGeometry(.055, .01, 8, 20), 0, 0, .142), limb([[.05, -.08, -.06], [.09, -.2, -.02], [.02, -.24, -.08], [0, -.12, -.16]], .009, 12, 5)).done();
    const lens = new THREE.SphereGeometry(.05, 14, 10).scale(1, 1, .5), R = P.range, r = Math.tan(P.half) * R, cone = new THREE.ConeGeometry(r, R, 28, 1, true).rotateX(-Math.PI / 2).translate(0, 0, R / 2 + .15), col = new Float32Array(cone.attributes.position.count * 3);
    for (let i = 0; i < col.length / 3; i++) col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = Math.max(0, 1 - cone.attributes.position.getZ(i) / R); cone.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.pods = Array.from({ length: P.max }, (_, i) => {
      const g = new THREE.Group(), h = head.clone(), eye = new THREE.Mesh(lens, new THREE.MeshBasicMaterial({ fog: false })), beam = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: 0xff1030, vertexColors: true, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      for (const o of [base, head]) o.traverse(m => { m.castShadow = false; });
      eye.position.z = .14; h.position.z = OUT; h.rotation.order = 'YXZ'; h.add(eye, beam); g.add(base.clone(), h); g.visible = false; scene.add(g);
      return { g, h, eye, beam, on: false, x: 0, z: 0, ry: 0, yaw: 0, pitch: .3, k: 0, cool: 0, phase: i * 1.7, beep: 0, lamp: { x: 0, z: 0, y: 2.2, mode: 'dead', on: 0, power: .16, hidden: true, col: new THREE.Color(0xff1a30) } };
    });
  }

  disable(sec) { this.down = sec; for (const p of this.pods) p.k = 0; }

  arrange(ids) {
    this.down = 0; this.active = null; this.pods.forEach((p, i) => {
      const s = POD_SPOTS[ids[i]]; p.on = !!s; p.g.visible = p.on; p.lamp.mode = p.on ? 'steady' : 'dead'; p.k = p.cool = p.yaw = 0; if (!s) return;
      p.g.position.set(s.x, HEIGHT, s.z); p.g.rotation.y = p.ry = s.ry; p.x = s.x + Math.sin(s.ry) * OUT; p.z = s.z + Math.cos(s.ry) * OUT; p.lamp.x = s.x + Math.sin(s.ry) * .7; p.lamp.z = s.z + Math.cos(s.ry) * .7;
    });
  }
  // Oyunçu kameranın görmə məsafəsində və divarsız görünürmü (bucaq ayrıca yoxlanır)
  sees(p, player) { return !player.hidden && Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < P.range && this.nav.los(p.x, HEIGHT, p.z, player.pos.x, player.y - .25, player.pos.z); }

  // Skan dolanda həmin kameranı qaytarır. this.scan: 0..1, ən dolu skan; this.close: yaxında görünən kamera var
  update(dt, player, scanning = true) {
    this.t += dt; this.scan = 0; this.close = false; let hit = null; this.down = Math.max(0, this.down - dt); const dead = this.down > 0; // USB söndürüb this.flesh.emissiveIntensity = 1 + Math.sin(this.t * 2.6) * .6;
    for (const p of this.pods) {
      if (!p.on) continue; const dx = player.pos.x - p.x, dz = player.pos.z - p.z, d = Math.hypot(dx, dz); p.g.visible = d < 24;
      const vis = d < P.range + 1 && this.sees(p, player), to = wrap(Math.atan2(dx, dz) - p.ry), ready = p.cool <= 0 && scanning && !dead, inCone = vis && Math.abs(wrap(to - p.yaw)) < P.half; if (vis && !dead) this.close = true;
      p.cool -= dt; p.k = clamp(p.k + (ready && inCone ? dt / P.time : -dt * .9), 0, 1);
      // Süpürür; tutanda oyunçunun ardınca dönür, amma qaçana çatmır
      const lock = ready && p.k > 0 && vis || !scanning && vis && !dead, want = lock ? clamp(to, -1.45, 1.45) : p.cool > 0 || dead ? 0 : Math.sin(this.t * P.speed + p.phase) * SWEEP, step = dt * (lock ? P.turn : 1.6);
      p.yaw += clamp(want - p.yaw, -step, step); p.pitch += ((lock ? clamp(Math.atan2(HEIGHT - 1.3, Math.max(.4, d)), .1, 1) : p.cool > 0 || dead ? .9 : .3) - p.pitch) * (1 - Math.exp(-5 * dt)); p.h.rotation.set(p.pitch, p.yaw, p.cool > 0 || dead ? .3 : 0);
      const off = p.cool > 0 && scanning || dead, pulse = p.k > 0 ? .4 + .6 * (this.t * (6 + p.k * 14) % 1 < .5) : .75 + Math.sin(this.t * 3 + p.phase) * .25; p.eye.material.color.setRGB(7, .3, .45).multiplyScalar(off ? .06 : pulse * (1 + p.k)); p.beam.material.opacity = off ? 0 : .09 + p.k * .16; p.lamp.power = off ? .02 : .16 + p.k * .3;
      if (p.k > this.scan) { this.scan = p.k; this.active = p; }
      if (p.k > 0 && inCone && (p.beep -= dt) <= 0) { p.beep = .42 - p.k * .3; this.audio.scanBeep(p.x, p.z, p.k); }
      if (p.k >= 1) { hit = p; p.k = 0; p.cool = P.cool; }
    }
    if (hit) { this.scan = 0; for (const p of this.pods) { p.cool = Math.max(p.cool, P.rest); p.k = 0; } } return hit; // çağırışdan sonra hamısı bir az susur ki, qaçmağa vaxt olsun
  }
}
