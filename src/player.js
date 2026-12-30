// First-person oyunçu: hərəkət, stamina, kofe, fənər, gizlənmə.
import * as THREE from 'three';
import { CFG } from './config.js';
import { START } from './layout.js';
import { flashCookie } from './textures.js';

const P = CFG.player;

export class Player {
  constructor(camera, scene, nav, input, audio) {
    Object.assign(this, { camera, nav, input, audio });
    this.pos = { x: 0, z: 0 }; this.vel = { x: 0, z: 0 };
    const L = CFG.light.flash, f = this.flash = new THREE.SpotLight(0xfff3dc, 0, L.distance, L.angle, L.penumbra, L.decay);
    f.map = flashCookie(); f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.camera.near = .2; f.shadow.camera.far = L.distance; f.shadow.bias = -.002; f.shadow.normalBias = .02;
    scene.add(f, f.target); this.aim = new THREE.Vector3(); this.dir = new THREE.Vector3(); this.tmp = new THREE.Vector3();
    this.reset();
  }

  reset() {
    this.pos.x = START.x; this.pos.z = START.z; this.vel.x = this.vel.z = 0;
    this.camera.rotation.set(0, START.yaw, 0, 'YXZ');
    this.stamina = 100; this.rest = 0; this.exhausted = false; this.coffee = 0; this.light = true; this.hidden = null; this.y = P.height; this.bob = 0; this.sprinting = false; this.moving = false; this.noise = 0; this.air = 1; this.holding = this.gasp = this.rush = false; this.choke = 0; this.stress = 0; this.desk = null; this.battery = this.power = 1; this.dimT = 0; this.dead = false;
    this.sync(0); this.aim.copy(this.camera.position).add(this.dir); this.camera.updateMatrixWorld();
  }

  get lit() { return this.light && !this.dead && this.battery > 0; } // dead: tam qaranlıqda fənər də işləmir
  dip(sec) { this.power = .04; this.dimT = sec; }
  // Yalnız yananda xərclənir. Son 20%-də zəifləyib əsir; bitəndə çox zəif işıq qalır ki, oyunçu tam kor olmasın
  drain(dt) {
    if (this.light && !this.dead) this.battery = Math.max(0, this.battery - dt / P.torch);
    const b = this.battery, top = b > .2 ? 1 : .17 + b * 3; if ((this.dimT -= dt) <= 0) { const dip = b < .2 && Math.random() < .35; this.power = top * (dip ? .25 : 1); this.dimT = dip ? .05 + Math.random() * .08 : .1 + Math.random() * .7; }
  }
  refill() { if (this.battery > .9) return false; this.battery = Math.min(1, this.battery + P.refill); this.dimT = 0; return true; }
  toggleLight() { this.light = !this.light; this.audio.flashlight(); }
  drink() { this.coffee = P.coffeeTime; this.stamina = 100; this.exhausted = false; this.audio.sip(); }
  hide(item) { this.desk = item; this.air = 1; this.choke = 0; this.hidden = { x: this.pos.x, z: this.pos.z }; this.pos.x = item.x; this.pos.z = item.z; this.vel.x = this.vel.z = 0; this.wasLight = this.light; this.light = false; this.audio.rustle(); }
  unhide() { this.desk = null; this.holding = false; this.pos.x = this.hidden.x; this.pos.z = this.hidden.z; this.hidden = null; this.light = this.wasLight; this.audio.rustle(); }

  // Masanın altında Space nəfəsi saxlayır. Hava bitsə, bərk nəfəs çıxır (gasp) və bir müddət saxlamaq olmur
  breathe(dt) {
    this.gasp = false; const was = this.holding; this.choke -= dt; this.holding = !!(this.hidden && this.input.keys.Space && this.air > 0 && this.choke <= 0);
    if (!this.holding) { if (was && this.hidden) this.audio.exhale(.12); this.air = Math.min(1, this.air + dt / 4); return; }
    if ((this.air -= dt / (P.breath * (1 - .4 * this.stress))) <= 0) { this.air = 0; this.holding = false; this.gasp = true; this.choke = 1.6; this.audio.exhale(.5); }
  }

  update(dt, frozen) {
    this.breathe(dt); this.drain(dt);
    const k = this.input.keys; let ix = 0, iz = 0;
    if (!frozen && !this.hidden) {
      ix = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); iz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    }
    const len = Math.hypot(ix, iz) || 1, yaw = this.camera.rotation.y, s = Math.sin(yaw), c = Math.cos(yaw);
    this.coffee = Math.max(0, this.coffee - dt);
    const want = (ix || iz) && (k.ShiftLeft || k.ShiftRight);
    this.sprinting = !!(want && (this.coffee > 0 || (!this.exhausted && this.stamina > 0)));
    if (this.sprinting && !this.coffee) { this.stamina -= P.drain * (this.rush ? P.rush : 1) * dt; this.rest = P.regenDelay; if (this.stamina <= 0) { this.stamina = 0; this.exhausted = true; this.audio.breath(); } }
    else if ((this.rest -= dt) <= 0) { this.stamina = Math.min(100, this.stamina + P.regen * dt); if (this.stamina >= P.exhaustedUntil) this.exhausted = false; }
    const sp = this.sprinting ? (this.coffee ? P.coffee : P.sprint) : P.walk, a = 1 - Math.exp(-11 * dt);
    this.vel.x += ((ix * c + iz * s) / len * sp - this.vel.x) * a; this.vel.z += ((-ix * s + iz * c) / len * sp - this.vel.z) * a;
    if (!this.hidden) {
      const ox = this.pos.x, oz = this.pos.z, n = Math.ceil(Math.hypot(this.vel.x, this.vel.z) * dt / .1) || 1;
      for (let i = 0; i < n; i++) { this.pos.x += this.vel.x * dt / n; this.pos.z += this.vel.z * dt / n; this.nav.resolve(this.pos, P.radius); }
      const d = Math.hypot(this.pos.x - ox, this.pos.z - oz), before = Math.floor(this.bob / Math.PI);
      this.moving = d > .004; this.bob += d * (this.sprinting ? 1.75 : 2.1);
      this.noise = 0;
      if (Math.floor(this.bob / Math.PI) !== before) { this.noise = this.sprinting ? CFG.noise.sprint : CFG.noise.walk; this.audio.step(this.sprinting ? 1 : .4); }
    } else { this.moving = false; this.noise = 0; }
    const ty = this.hidden ? P.hideHeight : P.height; this.y += (ty - this.y) * (1 - Math.exp(-10 * dt));
    this.sync(dt);
  }

  sync(dt) {
    const cam = this.camera, amp = this.sprinting ? .045 : .022;
    cam.position.set(this.pos.x, this.y + (this.hidden ? 0 : Math.abs(Math.sin(this.bob)) * amp - amp / 2), this.pos.z);
    cam.getWorldDirection(this.dir);
    // Fənər əldədir: kameradan bir az geri qalır
    this.aim.lerp(this.tmp.copy(cam.position).addScaledVector(this.dir, 6), dt ? 1 - Math.exp(-14 * dt) : 1);
    const r = this.camera.rotation.y; this.flash.position.set(cam.position.x + Math.cos(r) * .16, cam.position.y - .16, cam.position.z - Math.sin(r) * .16);
    this.flash.target.position.copy(this.aim); this.flash.target.updateMatrixWorld();
    // Göz uyğunlaşması: yaxın səthə baxanda şüa zəifləyir ki, divar və qapı ağarıb itməsin
    const v = this.dir, flat = Math.hypot(v.x, v.z) || 1e-6, wall = this.nav.ray(this.pos.x, this.pos.z, v.x / flat, v.z / flat, 12) / flat, ground = v.y < -.05 ? cam.position.y / -v.y : 12, desk = this.nav.tabletop(cam.position.x, cam.position.y, cam.position.z, v, 20) * .6; // ağ masa xalçadan qat-qat parlaqdır
    const near = Math.max(.028, Math.min(1, (Math.min(wall, ground, desk) / 6) ** 1.6)); this.near = dt ? this.near + (near - this.near) * (1 - Math.exp(-9 * dt)) : near;
    this.flash.intensity = this.light && !this.dead ? CFG.light.flash.intensity * this.near * this.power : 0; this.flash.shadow.autoUpdate = this.light && !this.dead; // sönülü fənər kölgə xəritəsi çəkdirmir
  }
}
