// Tavan lampaları. Real PointLight sayı sabitdir (hovuz): ən yaxın lampalara təyin olunur,
// ona görə 40+ lampa olsa da GPU yalnız bir neçə işıq hesablayır.
import * as THREE from 'three';
import { CFG } from './config.js';
import { LAMPS } from './layout.js';
import { EV } from './events.js';

export class Lights {
  constructor(scene, checks, bus) {
    this.bus = bus; this.scene = scene; const A = CFG.light; scene.background = new THREE.Color(A.color); scene.fog = new THREE.FogExp2(A.color, A.dark.fog); scene.environmentIntensity = A.dark.env;
    scene.add(this.hemi = new THREE.HemisphereLight(0x8fa3c4, 0x2a2420, A.dark.hemi)); this.stage = null; // açılış səhnəsi: 'on' | 'out' | null
    this.lamps = LAMPS.map(l => ({ ...l, on: 1, timer: Math.random() * 2, col: new THREE.Color(l.color) }));
    this.checks = checks;
    for (const c of checks) this.lamps.push({ x: c.x, z: c.z, y: c.y + .25, mode: 'steady', on: 1, power: .3, hidden: true, col: new THREE.Color(0x2bff7a), item: c });
    this.lamps.push(this.glow = { x: 12.9, z: 7.75, y: 1.4, mode: 'script', on: 0, power: .55, hidden: true, col: new THREE.Color(0xff2440) }); // qızaran ekranların işığı
    this.lamps.push(this.hall = { x: 15.3, z: 12.6, y: 2.5, mode: 'script', on: 0, power: 1, hidden: true, col: new THREE.Color(0xff6a52) }); // açılış səhnəsi: laboratoriya qapısının qabağı
    this.lamps.push(this.lost = { x: 0, z: 0, y: 1.35, mode: 'script', on: 0, power: 1.1, hidden: true, col: new THREE.Color(0x9fc0ff) }); // aparılan adamın arxasındakı zəif işıq (lost.js)
    this.tubes = this.lamps.filter(l => !l.hidden);
    const n = this.tubes.length;
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, .035, .07), new THREE.MeshBasicMaterial(), n);
    const house = new THREE.InstancedMesh(new THREE.BoxGeometry(1.44, .06, .09), new THREE.MeshLambertMaterial({ color: 0x8d8d8a }), n);
    const m = new THREE.Matrix4();
    this.tubes.forEach((l, i) => {
      m.makeRotationY(l.axis === 'z' ? Math.PI / 2 : 0); m.setPosition(l.x, l.y + .06, l.z); this.mesh.setMatrixAt(i, m); m.setPosition(l.x, l.y + .1, l.z); house.setMatrixAt(i, m); this.mesh.setColorAt(i, l.col);
    });
    this.mesh.frustumCulled = house.frustumCulled = false; scene.add(this.mesh, house);
    this.pool = Array.from({ length: CFG.poolLights }, () => { const p = new THREE.PointLight(0xffffff, 0, 6, 2); scene.add(p); return { p, lamp: null, k: 0 }; });
    this.tmp = new THREE.Color(); this.pick = 0; this.alarm = false; this.at = 0; this.red = new THREE.Color(0xff0c1c);
  }
  // Yeni plan: Çeklərin və terminalın işığı onların yanına köçür
  add(lamps) { this.lamps.push(...lamps); }
  arrange({ terminal: t }) {
    this.alarm = false; for (const l of this.lamps) { if (l.item) { l.x = l.item.x; l.y = l.item.y + .25; l.z = l.item.z; } if (l.id === 'terminal') { l.x = t.x; l.y = t.y + .25; l.z = t.z; } }
    for (const s of this.pool) s.lamp = null; this.pick = 0;
  }

  flash(k) { this.hemi.intensity += k; } // qısa parıltı, update() özü söndürür

  update(dt, px, pz, monster) {
    const air = this.stage === 'on' ? CFG.light.lit : this.stage === 'run' ? CFG.light.run : CFG.light.dark, ease = 1 - Math.exp(-25 * dt);
    this.hemi.intensity += (air.hemi - this.hemi.intensity) * ease; this.scene.environmentIntensity += (air.env - this.scene.environmentIntensity) * ease; this.scene.fog.density += (air.fog - this.scene.fog.density) * ease;
    this.at += dt; const wave = .08 + .92 * Math.max(0, Math.sin(this.at * 4.6)) ** 1.5; // siren: 0.7 Hz qırmızı nəbz
    for (const l of this.lamps) {
      if (l.mode === 'script') continue;
      if (this.alarm && !l.hidden) { l.on = wave; continue; }
      const near = monster && (l.x - monster.x) ** 2 + (l.z - monster.z) ** 2 < 30; // canavar yaxındırsa hər lampa əsir
      let mode = l.mode === 'dead' ? 'dead' : l.item ? (l.item.used ? 'dead' : 'steady') : l.hidden ? 'steady' : near && l.mode !== 'dead' ? 'panic' : l.mode;
      l.timer -= dt; const was = l.on;
      if (this.stage && !l.item) mode = this.stage === 'on' ? 'steady' : 'dead';
      if (mode === 'steady') l.on = 1;
      else if (mode === 'dead') l.on = 0;
      else if (l.timer <= 0) {
        if (mode === 'panic') { l.on = Math.random() < .5 ? .08 : .9; l.timer = .03 + Math.random() * .12; }
        else if (mode === 'flicker') { const off = Math.random() < .4; l.on = off ? .12 : 1; l.timer = off ? .03 + Math.random() * .12 : Math.random() < .5 ? .06 : .5 + Math.random() * 2.6; }
        else { const f = Math.random() < .35; l.on = f ? .7 : .03; l.timer = f ? .04 + Math.random() * .1 : .15 + Math.random() * 2; }
        if (was < .2 && l.on > .5) this.bus.emit(EV.LAMP_FLICKER, l);
      }
    }
    this.tubes.forEach((l, i) => this.mesh.setColorAt(i, this.tmp.copy(this.alarm ? this.red : l.col).multiplyScalar(l.on * (this.alarm ? 3 : this.stage === 'on' ? 1.6 : .5))));
    this.mesh.instanceColor.needsUpdate = true;

    if ((this.pick -= dt) <= 0) {
      this.pick = this.stage ? .05 : .2;
      const best = this.lamps.filter(l => (this.stage === 'on' ? !l.hidden : l.mode === 'script' ? l.on > 0 : this.alarm || l.mode !== 'dead') && !(l.item && l.item.used)).map(l => [l, (l.x - px) ** 2 + (l.z - pz) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, this.pool.length).map(a => a[0]);
      const free = best.filter(l => !this.pool.some(s => s.lamp === l));
      for (const s of this.pool) if (!best.includes(s.lamp)) { const l = free.shift(); if (!l) continue; s.lamp = l; s.k = 0; s.p.position.set(l.x, l.y - .1, l.z); s.p.color.copy(l.col); }
    }
    const C = this.alarm ? CFG.light.alarm : this.stage === 'on' ? CFG.light.ceilingLit : CFG.light.ceiling;
    for (const s of this.pool) { s.k = Math.min(1, s.k + dt * 3); if (!s.lamp) { s.p.intensity = 0; continue; } if (s.lamp === this.lost) s.p.position.set(s.lamp.x, s.lamp.y, s.lamp.z); s.p.color.copy(this.alarm && !s.lamp.hidden ? this.red : s.lamp.col); s.p.distance = s.lamp === this.glow ? 16 : C.distance; s.p.intensity = (s.lamp.hidden ? CFG.light.local : C.intensity) * s.lamp.power * s.lamp.on * s.k; }
  }
}
