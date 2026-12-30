// Tutulma: açılışdakı səhnə bu dəfə oyunçunun gözündən. Checker onu bıçağına götürüb aparır. Şokerin yükü varsa, bir dəfə atəş açıb qurtulmaq olur.
import * as THREE from 'three';
import { CFG, STATE } from './config.js';
import { WAYPOINTS } from './layout.js';

export const SHOW = { swing: .5, hit: .62, hoist: .85, aim: 1.5, leave: 2.1, late: 4, dark: 3.7, end: 5 }; // saniyə; aim..late: atəş açmaq olan vaxt
const UP = new THREE.Vector3(0, 1, 0), clamp = (v) => Math.max(0, Math.min(1, v));

export class Caught {
  constructor({ camera, checker, player, nav, audio, calm }) { Object.assign(this, { camera, checker, player, nav, audio, calm }); this.tip = new THREE.Vector3(); this.from = new THREE.Vector3(); this.look = new THREE.Vector3(); this.mtx = new THREE.Matrix4(); this.quat = new THREE.Quaternion(); this.reset(); }
  reset() { this.t = 0; this.did = {}; this.used = false; this.canFire = false; }
  // charged: şokerin yükü var. İkinci dəfə kömək etmir
  start(charged) {
    this.t = 0; this.did = {}; this.canFire = charged && !this.used; const c = this.checker, p = this.player; p.hidden = p.desk = null; p.holding = p.sprinting = p.moving = false; this.from.copy(this.camera.position);
    c.path = []; c.desk = null; c.silent = false; c.state = STATE.CHASE; this.yaw = Math.atan2(p.pos.x - c.pos.x, p.pos.z - c.pos.z);
  }
  get aiming() { return this.canFire && this.t > SHOW.aim && this.t < SHOW.late; }
  once(k, fn) { if (this.t >= SHOW[k] && !this.did[k]) { this.did[k] = true; fn(); } }

  // Qaralma dərəcəsini (0..1) qaytarır; 1-də səhnə bitib
  update(dt) {
    this.t += dt; const t = this.t, c = this.checker, m = c.model, cam = this.camera, ease = (a, d) => { const k = clamp((t - a) / d); return k * k * (3 - 2 * k); };
    this.once('swing', () => this.audio.swing()); this.once('hit', () => this.audio.blow()); this.once('hoist', () => this.audio.hoist());
    this.once('leave', () => { c.state = STATE.PATROL; const w = WAYPOINTS.reduce((a, b) => { const d = ([x, z]) => Math.abs(Math.hypot(x - c.pos.x, z - c.pos.z) - 14); return d(b) < d(a) ? b : a; }); c.go(...w); });
    m.raise = ease(0, .4); m.cut = ease(SHOW.swing, .13); m.hoist = ease(SHOW.hoist, .95); c.hold = this.did.leave ? null : this.yaw; c.viewer = c.pos; c.look = { x: cam.position.x, y: cam.position.y, z: cam.position.z };
    c.follow(dt, this.did.leave ? 1 : 0);
    // Göz bıçağın ucundan asılıdır; divara girməsin deyə məsafə kəsilir
    const g = m.grip(this.tip), ax = g.x - c.pos.x, az = g.z - c.pos.z, al = Math.hypot(ax, az) || 1e-6, dx = ax + az / al * .3, dz = az - ax / al * .3, l = Math.hypot(dx, dz) || 1e-6, far = Math.max(.3, Math.min(l + .22, this.nav.ray(c.pos.x, c.pos.z, dx / l, dz / l, 3) - .25)), k = ease(SHOW.hit - .1, .5), sway = Math.sin(t * 2.3) * .035 * this.calm;
    cam.position.set(this.from.x + (c.pos.x + dx / l * far - this.from.x) * k, this.from.y + (Math.min(2.95, g.y + .42) + sway - this.from.y) * k, this.from.z + (c.pos.z + dz / l * far - this.from.z) * k);
    this.look.copy(m.headPos); this.look.y -= .22 * k; this.mtx.lookAt(cam.position, this.look, UP); this.quat.setFromRotationMatrix(this.mtx); cam.quaternion.slerp(this.quat, 1 - Math.exp(-14 * dt));
    const jolt = t > SHOW.hit ? Math.exp(-(t - SHOW.hit) * 5) * this.calm : 0; if (jolt > .01) cam.rotateZ(Math.sin(t * 53) * .05 * jolt);
    this.player.pos.x = cam.position.x; this.player.pos.z = cam.position.z; return clamp((t - SHOW.dark) / (SHOW.end - SHOW.dark));
  }
  // Atəş: Checker donur, oyunçu yerə düşür. Uğurlu olsa true
  free() {
    if (!this.aiming) return false; const { checker: c, player: p, camera: cam, nav } = this, G = CFG.gear.gun; this.used = true; this.canFire = false;
    c.warp = null; c.stun = 0; c.hold = null; c.state = STATE.CHASE; c.zap(Math.max(4, c.hunt ? G.stunHunt : G.stun), p);
    const at = this.landing(cam.position);
    p.pos.x = at.x; p.pos.z = at.z; p.vel.x = p.vel.z = 0; p.y = cam.position.y; p.stamina = 100; p.exhausted = false; cam.rotation.set(Math.max(-1.2, Math.min(1.2, cam.rotation.x)), cam.rotation.y, 0); return true;
  }
  // Checker-in ətrafında, kameraya ən yaxın boş yer: divarın içinə və ya onun üstünə düşməsin
  landing(near) {
    const { checker: c, nav } = this; let best = nav.center(nav.nearestFree(c.pos.x, c.pos.z)), score = 1e9;
    for (let r = .9; r < 1.9; r += .3) for (let a = 0; a < 6.28; a += .3) {
      const x = c.pos.x + Math.cos(a) * r, z = c.pos.z + Math.sin(a) * r, d = Math.hypot(x - near.x, z - near.z); if (d < score && nav.free(x, z) && !nav.hits(x, z, CFG.player.radius) && nav.clear(c.pos.x, c.pos.z, x, z)) { score = d; best = { x, z }; }
    }
    return best;
  }
  // Oyun davam edəndə bıçaqlı qol yavaş-yavaş enir
  relax(dt) { const m = this.checker.model; if (m.raise > 0 && (m.raise = Math.max(0, m.raise - dt * 1.6)) === 0) m.cut = m.hoist = 0; }
}
