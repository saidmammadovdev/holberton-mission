// Digər oyunçular: avatar, ad, əlindəki fənər. Işıqlar yalnız co-op-da yanır (tək oyunda şeyderlər dəyişmir).
import * as THREE from 'three';
import { Friend } from './friends.js';

const DELAY = 120, FAR = 12; // ms: iki mövqe arasında hamar hərəkət üçün gecikmə
const LOOKS = [1, 2, 3];

function tag() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, fog: false, transparent: true })); s.scale.set(.8, .2, 1);
  s.userData.draw = (name) => { const g = c.getContext('2d'); g.clearRect(0, 0, 256, 64); g.font = '600 34px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText(name, 128, 32); g.fillStyle = '#9fe8b4'; g.fillText(name, 128, 32); map.needsUpdate = true; };
  return s;
}

export class Mates {
  constructor(scene, nav) {
    this.nav = nav;
    const metal = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: .5, metalness: .6 }), lens = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.6, 3.6), fog: false });
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc, transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const cone = new THREE.ConeGeometry(.5, 1, 14, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2); // ucu başlanğıcda, +z boyunca açılır
    this.slots = LOOKS.map(look => {
      const f = new Friend(scene, look), arm = f.arms[1].b;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(.028, .022, .13, 10), metal), glass = new THREE.Mesh(new THREE.CircleGeometry(.026, 10), lens);
      body.position.y = -.31; glass.position.y = -.377; glass.rotation.x = Math.PI / 2; arm.add(body, glass);
      const beam = new THREE.Mesh(cone, beamMat); f.group.add(beam);
      const name = tag(); name.position.y = 2; f.group.add(name); name.userData.draw('');
      const light = new THREE.SpotLight(0xfff3dc, 0, FAR, Math.PI / 7, .7, 2); light.visible = false; scene.add(light, light.target);
      return { f, beam, glass, name, light, id: 0, buf: [] };
    });
  }
  get groups() { return this.slots.map(s => s.f.group); }
  // Işıqların sayı dəyişir: çağıran tərəf ardınca warm() etməlidir
  enable(on) { for (const s of this.slots) s.light.visible = on; if (!on) this.clear(); }
  clear() { for (const s of this.slots) this.free(s); }
  free(s) { s.id = 0; s.buf.length = 0; s.f.group.visible = false; s.light.intensity = 0; }
  // Oyunda olan digər oyunçular
  roster(players, me) {
    const here = players.filter(p => p.in && p.id !== me);
    for (const s of this.slots) if (s.id && !here.some(p => p.id === s.id)) this.free(s);
    for (const p of here) if (!this.slots.some(s => s.id === p.id)) { const s = this.slots.find(s => !s.id); if (!s) break; s.id = p.id; s.who = p.name; s.name.userData.draw(p.name); }
  }
  pos(id) { const b = this.slots.find(s => s.id === id)?.buf.at(-1); return b ? { x: b.x, z: b.z } : null; }
  name(id) { return this.slots.find(s => s.id === id)?.who || ''; }
  push(m, now = performance.now()) {
    const s = this.slots.find(s => s.id === m.id); if (!s) return;
    if (!s.buf.length) { s.f.reset(m.x, m.z, m.a + Math.PI); s.f.stay = true; s.f.typing = false; s.f.nod = s.f.nodNow = 0; s.f.stand = m.c ? 0 : 1; }
    s.buf.push({ ...m, at: now }); if (s.buf.length > 12) s.buf.shift();
  }
  update(dt, now = performance.now()) {
    for (const s of this.slots) {
      const b = s.buf; if (!b.length) continue;
      const t = now - DELAY; while (b.length > 2 && b[1].at <= t) b.shift();
      const p = b[0], q = b[1] || p, k = q.at > p.at ? Math.max(0, Math.min(1, (t - p.at) / (q.at - p.at))) : 1, mix = (u, v) => u + (v - u) * k;
      const x = mix(p.x, q.x), z = mix(p.z, q.z), yaw = p.a + Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a)) * k, lit = q.l && !q.c;
      const f = s.f; f.group.visible = true; f.to = { x, z, yaw: yaw + Math.PI, stand: q.c ? 0 : 1 }; f.update(dt);
      f.group.scale.y = .65 + .35 * f.stand; // masanın altında yığılır
      s.glass.visible = s.beam.visible = !!lit;
      if (lit) { const a = f.arms[1]; a.a.rotation.set(-.55, 0, .08); a.b.rotation.x = -1; }
      const dx = -Math.sin(yaw), dz = -Math.cos(yaw), hx = x + dx * .35 - dz * .2, hz = z + dz * .35 + dx * .2, len = Math.min(FAR, this.nav.ray(x, z, dx, dz, FAR)), w = Math.min(2.2, len * .28);
      s.beam.position.set(-.2, 1.1, .45); s.beam.scale.set(w, w, Math.max(.01, Math.min(5, len - .6)));
      // Kölgə salmır, ona görə divara qədər kəsilir
      s.light.intensity = lit ? 40 : 0; s.light.distance = Math.max(.5, len + .5); s.light.position.set(hx, 1.15, hz); s.light.target.position.set(x + dx * 5, .8, z + dz * 5); s.light.target.updateMatrixWorld();
    }
  }
}
