// Object pool: bütün zərrəciklər əvvəlcədən ayrılmış massivlərdədir, oyun zamanı yaddaş ayrılmır.
import * as THREE from 'three';
import { EV } from './events.js';

const CAP = 420, DUST = 170;

export class Particles {
  constructor(scene, bus, world) {
    this.pos = new Float32Array(CAP * 3); this.col = new Float32Array(CAP * 4); this.size = new Float32Array(CAP); this.lit = new Float32Array(CAP);
    this.vel = new Float32Array(CAP * 3); this.life = new Float32Array(CAP); this.max = new Float32Array(CAP); this.alpha = new Float32Array(CAP); this.grav = new Float32Array(CAP); this.isDust = new Uint8Array(CAP);
    this.free = new Int16Array(CAP); this.nFree = CAP; for (let i = 0; i < CAP; i++) this.free[i] = CAP - 1 - i;
    this.dust = 0; this.steam = 0; this.cups = world.items.filter(i => i.type === 'coffee'); this.at = { x: 0, z: 0 };
    const g = new THREE.BufferGeometry(), A = (n, a, s) => { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
    this.attrs = [A('position', this.pos, 3), A('color', this.col, 4), A('size', this.size, 1), A('lit', this.lit, 1)];
    this.u = { lp: { value: new THREE.Vector3() }, ld: { value: new THREE.Vector3() }, on: { value: 0 }, h: { value: 720 } };
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: `attribute vec4 color; attribute float size, lit; uniform vec3 lp, ld; uniform float on, h; varying vec4 c;
        void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); vec3 d = position - lp; float l = length(d);
          float cone = smoothstep(.83, .95, dot(d / max(l, .01), ld)) * on / (1. + l * l * .12); // toz yalnız fənərin şüasında görünür
          c = color; c.a *= mix(1., cone + .02, lit) * smoothstep(.15, .6, -v.z); gl_PointSize = min(size * h / max(.1, -v.z), 40.); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5); if (c.a < .004) discard; gl_FragColor = vec4(c.rgb, c.a * smoothstep(.5, .1, d)); }',
    }));
    this.points.frustumCulled = false; scene.add(this.points);
    bus.on(EV.LAMP_FLICKER, (l) => { if ((l.x - this.at.x) ** 2 + (l.z - this.at.z) ** 2 < 100 && Math.random() < .3) this.sparks(l.x, l.y, l.z); });
    bus.on(EV.CHECK_FOUND, (p) => { for (let i = 0; i < 36; i++) this.emit(p.x, p.y, p.z, r(1.6), r(1.4) + .9, r(1.6), .5 + Math.random() * .7, .17, 1, .48, .9, .014, 1.6); });
  }

  emit(x, y, z, vx, vy, vz, life, cr, cg, cb, a, size, grav = 0, lit = 0) {
    if (!this.nFree) return -1; const i = this.free[--this.nFree], j = i * 3, k = i * 4;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z; this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz;
    this.col[k] = cr; this.col[k + 1] = cg; this.col[k + 2] = cb; this.col[k + 3] = 0; this.alpha[i] = a; this.size[i] = size; this.life[i] = this.max[i] = life; this.grav[i] = grav; this.lit[i] = lit; this.isDust[i] = 0; return i;
  }
  sparks(x, y, z) { for (let i = 0; i < 9; i++) this.emit(x + r(.6), y, z, r(1), r(.5), r(1), .35 + Math.random() * .5, 1, .72, .3, 1, .012, 6); }

  update(dt, cam, flash, dir, height) {
    const p = cam.position; this.at.x = p.x; this.at.z = p.z;
    this.u.lp.value.copy(flash.position); this.u.ld.value.copy(dir); this.u.on.value = flash.intensity > 0 ? 1 : 0; this.u.h.value = height;
    while (this.dust < DUST) { const i = this.emit(p.x + r(5), .2 + Math.random() * 2.9, p.z + r(5), r(.06), r(.04), r(.06), 3 + Math.random() * 6, .95, .9, .8, .55, .007, 0, 1); if (i < 0) break; this.isDust[i] = 1; this.dust++; }
    if ((this.steam -= dt) <= 0) { this.steam = .12; for (const c of this.cups) if (!c.used && Math.abs(c.x - p.x) + Math.abs(c.z - p.z) < 9) this.emit(c.x + r(.02), c.y + .08, c.z + r(.02), r(.03), .13, r(.03), 1.5, .8, .76, .7, .05, .06); }
    for (let i = 0; i < CAP; i++) {
      if (this.life[i] <= 0) continue; const j = i * 3; this.life[i] -= dt;
      if (this.life[i] <= 0) { this.col[i * 4 + 3] = 0; if (this.isDust[i]) this.dust--; this.free[this.nFree++] = i; continue; }
      this.vel[j + 1] -= this.grav[i] * dt; this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      if (this.pos[j + 1] < .02) { this.pos[j + 1] = .02; this.vel[j + 1] *= -.35; }
      const t = this.life[i] / this.max[i]; this.col[i * 4 + 3] = this.alpha[i] * Math.min(1, t * 3, (1 - t) * 8 + .1);
    }
    for (const a of this.attrs) a.needsUpdate = true;
  }
}
function r(s) { return (Math.random() - .5) * 2 * s; }
