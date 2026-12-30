// Əldəki əşya: görünüşü, atəş, atma və içmə. Hesab items.js-dədir.
import * as THREE from 'three';
import { CFG } from './config.js';
import { EV } from './events.js';
import { AO_LAYER } from './occlusion.js';
import { Inventory, SLOTS, aimed, toss } from './items.js';
import { itemModel, handMaterials, fist, flatten } from './item-models.js';

const G = CFG.gear, REST = new THREE.Vector3(.155, -.125, -.36), GRIP = { gun: [-.075, .06], duck: [.03, .035, true], coffee: [.055, .02, true], usb: [.004, .075] };

// Elektrik qövsü: hər çağırışda yenidən qırılan xətlər
class Arc {
  constructor(scene, n = 72) {
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', this.pos);
    this.mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(1.6, 3.4, 6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh); this.clear();
  }
  clear() { this.n = 0; }
  bolt(a, b, steps, jag) {
    let x = a.x, y = a.y, z = a.z; const r = () => (Math.random() - .5) * jag;
    for (let i = 1; i <= steps && this.n < this.pos.count; i++) { const k = i / steps, w = i < steps ? 1 : 0, nx = a.x + (b.x - a.x) * k + r() * w, ny = a.y + (b.y - a.y) * k + r() * w, nz = a.z + (b.z - a.z) * k + r() * w; this.pos.setXYZ(this.n++, x, y, z); this.pos.setXYZ(this.n++, nx, ny, nz); x = nx; y = ny; z = nz; }
  }
  show() { this.mesh.geometry.setDrawRange(0, this.n); this.pos.needsUpdate = true; this.mesh.visible = this.n > 0; }
}

export class Gear {
  constructor({ scene, camera, nav, audio, bus, lights, interactor, pods }) {
    Object.assign(this, { camera, nav, audio, bus, lights, interactor, pods }); this.bag = new Inventory(); this.flying = [];
    const { mats, dim } = handMaterials(); this.dim = dim; this.rig = new THREE.Group(); scene.add(this.rig); this.arc = new Arc(scene);
    this.models = Object.fromEntries(SLOTS.map(k => { const src = new THREE.Group(), item = itemModel(k, mats); if (k === 'duck') item.rotation.y = 2; if (k === 'usb') item.rotation.x = .5; src.add(item, fist(mats, ...GRIP[k])); src.scale.setScalar(.85); const g = flatten(src); g.traverse(o => { o.frustumCulled = false; o.layers.enable(AO_LAYER); }); this.rig.add(g); return [k, g]; }));
    this.eye = new THREE.Vector3(); this.dir = new THREE.Vector3(); this.tip = new THREE.Vector3(); this.end = new THREE.Vector3(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.reset();
  }
  reset() { this.bag.reset(); this.flying.length = 0; this.cool = this.kick = this.shot = this.sparkT = this.sway = 0; this.up = 0; this.shown = ''; this.rig.visible = this.arc.mesh.visible = false; }

  // Nəticə: 'hit' | 'miss' | 'throw' | 'drink' | 'usb' | 'none' (əşya yoxdur) | 'empty' (yük bitib) | null
  use(player, checker) {
    const bag = this.bag, kind = bag.held; if (this.cool > 0 || player.hidden) return null;
    if (!bag.has(kind)) { this.audio.click(); return 'none'; }
    this.camera.getWorldPosition(this.eye); this.camera.getWorldDirection(this.dir);
    if (kind === 'gun') return this.fire(player, checker);
    if (kind === 'coffee') { if (player.coffee > 0) return null; bag.coffee--; this.cool = .5; player.drink(); return 'drink'; }
    if (kind === 'usb') { if (this.pods.down > 0) return null; bag.usb--; this.cool = .5; this.kick = 1; this.pods.disable(G.usb); this.audio.camsOff(); return 'usb'; }
    const item = bag.ducks.pop(), v = G.duck.speed; this.cool = .5; this.kick = 1; this.audio.rustle(); item.mesh.visible = true;
    this.flying.push({ item, x: player.pos.x, y: this.eye.y - .12, z: player.pos.z, vx: this.dir.x * v, vy: this.dir.y * v + 1.6, vz: this.dir.z * v }); return 'throw';
  }
  // Bıçaqdan qurtulma atəşi: nişan almaq lazım deyil
  burst(checker) { this.bag.charge--; this.cool = CFG.gear.gun.cool; this.kick = 1; this.shot = .22; this.end.set(checker.pos.x, 1.7, checker.pos.z); this.audio.zap(); this.lights.flash(1.6); }
  fire(player, checker) {
    if (!this.bag.charge) { this.cool = .3; this.audio.click(); return 'empty'; }
    const { eye, dir } = this, at = checker.pos; this.bag.charge--; this.cool = G.gun.cool; this.kick = 1; this.shot = .16; this.audio.zap(); this.lights.flash(1.6);
    const hit = aimed(eye, dir, at, G.gun.range, G.gun.radius) && this.nav.los(eye.x, eye.y, eye.z, at.x, 1.7, at.z) && checker.zap(checker.hunt ? G.gun.stunHunt : G.gun.stun, player);
    if (hit) this.end.set(at.x, 1.5, at.z); else { const f = Math.hypot(dir.x, dir.z) || 1e-6; this.end.copy(eye).addScaledVector(dir, Math.min(G.gun.range, this.nav.ray(eye.x, eye.z, dir.x / f, dir.z / f, G.gun.range) / f)); this.bus.emit(EV.NOISE_MADE, { x: player.pos.x, z: player.pos.z, radius: G.gun.noise, source: 'gun' }); }
    return hit ? 'hit' : 'miss';
  }

  update(dt, player, checker, visible) {
    this.cool -= dt; this.shot -= dt; this.kick = Math.max(0, this.kick - dt * 5);
    this.flying = this.flying.filter(f => {
      const i = f.item; if (toss(f, this.nav.colliders, dt)) { this.audio.squeak(f.x, f.y, f.z); this.bus.emit(EV.NOISE_MADE, { x: f.x, z: f.z, radius: G.duck.noise, source: 'duck' }); }
      i.mesh.position.set(f.x, f.y, f.z); i.mesh.rotation.x = f.landed ? 0 : i.mesh.rotation.x - dt * 9; if (!f.rest) return true;
      Object.assign(i, { x: f.x, y: f.y + .08, z: f.z, used: false }); this.interactor.sync(); return false; // yenidən götürmək olar
    });
    const held = this.bag.has(this.bag.held) ? this.bag.held : ''; if (held !== this.shown && (this.up -= dt * 7) <= 0) { this.shown = held; this.up = 0; } else if (held === this.shown) this.up = Math.min(1, this.up + dt * 5);
    this.rig.visible = visible && !!this.shown; for (const k of SLOTS) this.models[k].visible = k === this.shown;
    this.sway += ((player.moving ? 1 : 0) - this.sway) * (1 - Math.exp(-8 * dt)); const c = this.camera, bob = this.sway * (player.sprinting ? .014 : .007), k = this.kick, down = 1 - this.up;
    this.rig.quaternion.copy(c.quaternion); this.rig.position.set(REST.x + Math.cos(player.bob) * bob, REST.y - Math.abs(Math.sin(player.bob)) * bob - down * down * .22 + k * .012, REST.z + k * .05).applyQuaternion(c.quaternion).add(c.position);
    const m = this.models[this.shown]; if (m) m.rotation.set(k * .22, this.shown === 'gun' ? .1 : 0, 0); this.dim(this.shot > 0 ? 1.3 : player.light ? .2 + .75 * player.power : .2);
    this.sparks(dt, checker, visible);
  }
  sparks(dt, checker, visible) {
    if ((this.sparkT -= dt) > 0) return; this.sparkT = .035; const arc = this.arc, p = checker.pos; arc.clear();
    if (this.shot > 0 && visible) { this.tip.set(0, .004, -.14).applyQuaternion(this.rig.quaternion).add(this.rig.position); for (let i = 0; i < 3; i++) arc.bolt(this.tip, this.end, 12, .22); }
    if (checker.stun > 0) { const dot = (v) => { const a = Math.random() * 6.283, r = .2 + Math.random() * .3; return v.set(p.x + Math.cos(a) * r, .3 + Math.random() * 1.8, p.z + Math.sin(a) * r); }; for (let i = 0; i < 4; i++) arc.bolt(dot(this.a), dot(this.b), 6, .2); }
    arc.show();
  }
}
