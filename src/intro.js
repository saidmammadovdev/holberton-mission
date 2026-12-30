// Açılış səhnəsi: dostlarla gecə kod yazırsan -> işıq sönür -> ekranlar error verir ->
// Checker koridordan keçir, qapıda dayanıb içəri baxır -> hamı qaçır, sən qalırsan.
import { t as text } from './i18n.js';
import * as THREE from 'three';
import { CFG } from './config.js';
import { START } from './layout.js';
import { Friend, makeHands, animateHands } from './friends.js';

const PI = Math.PI, SEAT = [12.92, 7.2];
// Saniyələrlə ssenari
const T = { flicker: 4.7, out: 5.3, errors: 5.75, dead: 6.9, creak: 7.0, walk: 6.7, stop: 9.45, go: 10.55, run: 11.05, title: 12.5, end: 13.7 };
// Kamera: [vaxt, yaw, pitch, x, y, z, fov]. pi = ekrana baxış, böyüyən yaw = sola
const CAM = [
  [0, PI, -.33, 12.92, 1.27, 7.0, 64], [1.3, PI, -.29, 12.92, 1.27, 7.04, 62],
  [1.95, 2.22, -.07, 12.95, 1.25, 7.12, 60], [2.85, 2.2, -.07, 12.95, 1.25, 7.12, 60],
  [3.55, 4.08, -.07, 12.9, 1.25, 7.12, 60], [4.55, 4.1, -.07, 12.9, 1.25, 7.12, 60],
  [5.05, PI + .1, -.12, 12.92, 1.25, 7.14, 58], [5.7, PI, -.13, 12.92, 1.24, 7.18, 56], [7.0, PI, -.13, 12.92, 1.22, 7.27, 48],
  [7.75, 3.6, -.01, 13.3, 1.33, 7.2, 46], [10.95, 3.57, .02, 13.3, 1.33, 7.2, 37],
  [11.75, 4.35, -.02, 13.05, 1.66, 6.8, 66], [12.5, 4.62, 0, START.x, CFG.player.height, START.z, 72], [T.end, PI * 1.5, 0, START.x, CFG.player.height, START.z, CFG.camera.fov],
];
// [oturacaq x, z, baxış, görünüş, qaçış gecikməsi, ara nöqtə]
const CREW = [
  [14.54, 7.36, 0, 0, 0, null], [11.3, 7.36, 0, 1, .12, [12.3, 5.3]], [11.3, 9.24, PI, 2, .3, null],
  [12.92, 4.24, PI, 3, .2, null], [14.54, 4.24, PI, 4, .05, null],
];
const LINES = [[1.45, 3.0, 'say.1'], [3.25, 4.75, 'say.2'], [5.95, 7.0, 'say.3'], [7.7, 9.3, 'say.4'], [T.run, 12.3, 'say.run']];

export class Intro {
  constructor(o) { // {scene, camera, checker, lights, audio, world, nav, caption}
    Object.assign(this, o); this.ear = { pos: { x: 0, z: 0 } }; this.dir = new THREE.Vector3(); this.danger = 0;
    this.friends = CREW.map(c => new Friend(this.scene, c[3])); this.hands = makeHands(this.scene); this.hands.position.set(12.92, .785, 7.66);
    this.onStep = (f) => this.audio.crowdStep(f.x, f.z);
  }

  start() {
    this.t = 0; this.did = {}; this.titled = false; this.active = true; this.key = 0;
    CREW.forEach(([x, z, yaw], i) => { const f = this.friends[i]; f.reset(x, z, yaw); f.group.visible = true; f.update(0); });
    this.hands.visible = true; this.world.live.show(true); this.lights.stage = 'on';
    const c = this.checker; [c.pos.x, c.pos.z] = [42.4, 22]; c.path = []; c.sync(0, 0); this.pose(); // gizlədilmir: fənəri söndürüb-yandırmaq bütün şeyderləri yenidən yığdırır və kadr donur
  }
  once(name, at, fn) { if (this.t >= at && !this.did[name]) { this.did[name] = true; fn(); } }

  pose() {
    let i = 0; while (i < CAM.length - 2 && this.t > CAM[i + 1][0]) i++;
    const a = CAM[i], b = CAM[i + 1], t = this.t; let k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); k = k * k * (3 - 2 * k);
    const m = (n) => a[n] + (b[n] - a[n]) * k, cam = this.camera, calm = 1 - Math.max(0, Math.min(1, (t - 12.5) / 1.2)), jolt = t > T.run && t < 12.5 ? Math.sin(t * 19) * .014 : 0;
    cam.position.set(m(3), m(4) + Math.sin(t * 1.6) * .006 * calm + Math.abs(jolt), m(5));
    cam.rotation.set(m(2) + Math.sin(t * .9) * .008 * calm + jolt * .5, m(1) + Math.sin(t * .7) * .01 * calm, jolt * .6);
    cam.fov = m(6); cam.updateProjectionMatrix(); cam.getWorldDirection(this.dir); this.ear.pos.x = cam.position.x; this.ear.pos.z = cam.position.z;
  }

  // true qaytaranda səhnə bitib
  update(dt, onTitle) {
    this.t += dt; const t = this.t, F = this.friends, { audio, lights, world, checker: c } = this;
    // 1. Adi gecə: hamı yazır, söhbət edir
    if (t < T.out && (this.key -= dt) <= 0) { this.key = .05 + Math.random() * .16; audio.key(); }
    this.once('r', 1.3, () => { F[1].look = 1.15; F[1].nod = 0; F[1].talk = true; F[1].typing = false; }); this.once('r2', 3.1, () => { F[1].look = 0; F[1].nod = .14; F[1].talk = false; F[1].typing = true; });
    this.once('l', 3.0, () => { F[0].look = -1.15; F[0].nod = 0; F[0].talk = true; F[0].typing = false; }); this.once('l2', 4.7, () => { F[0].look = -.2; F[0].nod = -.25; F[0].talk = false; });
    // 2. İşıq kəsilir, ekranlar qızarır
    if (t > T.flicker && t < T.out) lights.stage = Math.sin(t * 17) > -.2 ? 'on' : 'out';
    this.once('out', T.out, () => { lights.stage = 'out'; world.live.blackout(); audio.powerDown(); for (const f of F) { f.typing = false; f.fear = .5; f.nod = -.3; } });
    this.once('err', T.errors, () => { world.live.panic(true); audio.error(); lights.glow.on = 2.2; for (const f of F) f.nod = .05; });
    if (t > T.errors && t < T.run) lights.glow.on = 1.9 + Math.sin(t * 23) * .4;
    world.live.update(t, t < T.out ? 'code' : t < T.errors ? 'off' : t < T.dead ? 'errors' : 'dead');
    // 3. Koridorda o keçir
    this.once('creak', T.creak, () => { audio.creak(16, 12); });
    this.once('turn', 7.3, () => { F[0].look = .1; F[1].look = .55; F[2].look = 2.2; F[3].look = -2; F[4].look = 2; for (const f of F) { f.nod = -.05; f.fear = 1; } });
    this.once('enter', T.walk, () => { [c.pos.x, c.pos.z] = [22, 13.55]; c.yaw = c.want = -PI / 2; c.path = [{ x: 15.05, z: 13.45 }]; });
    if (t > T.walk) {
      const stopped = t > T.stop && t < T.go; c.viewer = this.ear.pos; c.look = t > T.stop - .7 && t < T.go + .5 ? this.camera.position : null; // baş bədəndən əvvəl çevrilir
     
      if (stopped) { c.want = Math.atan2(this.ear.pos.x - c.pos.x, this.ear.pos.z - c.pos.z); this.once('sting', T.stop + .3, () => audio.play('jumpscare', .4, .8)); }
      this.once('leave', T.go, () => { c.path = [{ x: 8, z: 13.5 }, { x: 1.5, z: 13.6 }]; });
      if (stopped && !c.path.length) c.turnTo(dt, c.want); else c.follow(dt, 2.5);
    }
    // Qaçışda ekranların işığı otağı doldurur ki, dostlar görünsün
    if (t > T.run) { lights.stage = 'run'; lights.glow.on = 16 + Math.sin(t * 9) * 3; }
    this.danger = Math.max(0, .55 - Math.abs(t - 10) * .28);
    // 4. Hamı qaçır
    this.once('run', T.run, () => { this.hands.visible = false; audio.chairs(); });
    CREW.forEach(([, , , , delay, via], i) => this.once('run' + i, T.run + delay, () => {
      const f = F[i], a = via ? this.nav.path(f.x, f.z, ...via) : [], p = a.at(-1) || f; f.run([...a, ...this.nav.path(p.x, p.z, 30.6, 10.8)]);
    }));
    for (const f of F) f.update(dt, this.onStep); if (this.hands.visible) animateHands(this.hands, t, t < T.out);
    const line = LINES.find(l => t >= l[0] && t < l[1]); this.caption(line ? text(line[2]) : '', line?.[2] === 'say.run');
    this.once('title', T.title, () => { this.titled = true; onTitle(); });
    this.pose(); return t >= T.end;
  }

  // Oyun başlayandan sonra dostlar qaranlıqda itənə qədər qaçmağa davam edir
  after(dt) { if (!this.active) return; let any = false; for (const f of this.friends) if (f.path && !f.gone) { f.update(dt, this.onStep); any = true; } if (!any) this.active = false; }

  // Normal bitmə və "Keç" eyni vəziyyətə gətirir: canavar uzaqdadır, işıqlar qəza rejimində
  finish(skipped) {
    this.stop(); if (skipped) for (const f of this.friends) f.group.visible = false; else this.active = true;
    const c = this.checker; c.pos.x = 1.5; c.pos.z = 20; c.go(10, 24.5); c.sync(0, 0);
  }
  stop() { this.active = false; this.hands.visible = false; this.lights.stage = null; this.lights.glow.on = 0; this.world.live.show(false); this.caption(''); this.danger = 0; }
  reset() { this.stop(); for (const f of this.friends) f.group.visible = false; }
}
