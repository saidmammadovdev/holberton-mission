// Açılış səhnəsindəki dostlar: oturub kod yazır, başını çevirir, qalxıb qaçır.
import * as THREE from 'three';

const LOOKS = [
  { hoodie: 0x7a1830, pants: 0x20242e, skin: 0xd9a07c, hair: 0x17110d, phones: true },
  { hoodie: 0x3c4658, pants: 0x16181d, skin: 0xc98f68, hair: 0x2b1a10, long: true },
  { hoodie: 0xb98a35, pants: 0x2a2f3a, skin: 0xe0ac88, hair: 0x100c0a },
  { hoodie: 0x1f5a5e, pants: 0x1b1d22, skin: 0xbd8159, hair: 0x15100c, long: true },
  { hoodie: 0xb9b5ad, pants: 0x262a33, skin: 0xd39b75, hair: 0x3a2415, phones: true },
  { hoodie: 0xd8d4c8, pants: 0x30343f, skin: 0xd6a27c, hair: 0x1a120d }, // introda koridorda qovulan
];
const mix = THREE.MathUtils.lerp;

export class Friend {
  constructor(scene, look) {
    const L = LOOKS[look], mat = (c, r = .9) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), cloth = mat(L.hoodie), pants = mat(L.pants), skin = mat(L.skin, .65), hair = mat(L.hair, .8), dark = mat(0x0d0e10, .5);
    const g = this.group = new THREE.Group(); g.rotation.order = 'YXZ'; const hips = this.hips = new THREE.Group(); g.add(hips);
    const add = (geo, m, x, y, z, p) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const torso = this.torso = new THREE.Group(); hips.add(torso);
    add(new THREE.CapsuleGeometry(.165, .27, 4, 12), cloth, 0, .29, 0, torso).scale.set(1.08, 1, .74);
    add(new THREE.CapsuleGeometry(.13, .06, 4, 10), pants, 0, .02, 0, torso).scale.set(1.15, .9, .9);
    const hood = add(new THREE.TorusGeometry(.095, .042, 7, 14), cloth, 0, .54, -.03, torso); hood.rotation.x = 1.25;
    add(new THREE.CylinderGeometry(.05, .055, .12, 9), skin, 0, .57, 0, torso);
    const h = this.head = new THREE.Group(); h.position.set(0, .7, .01); torso.add(h);
    add(new THREE.SphereGeometry(.108, 18, 14), skin, 0, 0, 0, h).scale.set(.92, 1.2, 1.02);
    const cap = add(new THREE.SphereGeometry(.119, 18, 10, 0, 6.3, 0, 1.65), hair, 0, .018, -.012, h); cap.scale.set(.96, 1.16, 1.04); cap.rotation.x = -.38;
    if (L.long) add(new THREE.CapsuleGeometry(.085, .16, 4, 10), hair, 0, -.08, -.075, h).scale.set(1.15, 1, .5);
    for (const s of [-1, 1]) { add(new THREE.SphereGeometry(.013, 8, 6), dark, s * .038, .016, .1, h); add(new THREE.BoxGeometry(.036, .007, .01), hair, s * .038, .045, .101, h); add(new THREE.SphereGeometry(.022, 8, 6), skin, s * .1, 0, -.005, h).scale.set(.5, 1.1, .8); }
    add(new THREE.ConeGeometry(.014, .04, 6), skin, 0, -.012, .112, h).rotation.x = -.35; this.mouth = add(new THREE.BoxGeometry(.036, .007, .01), mat(0x5c2822), 0, -.06, .096, h);
    if (L.phones) { add(new THREE.TorusGeometry(.128, .011, 6, 18, Math.PI), dark, 0, .02, 0, h); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.04, .04, .03, 12), dark, s * .115, 0, 0, h).rotation.z = Math.PI / 2; }
    const limb = (x, y, l1, l2, r, m1, m2, p) => {
      const a = new THREE.Group(); a.position.set(x, y, 0); p.add(a); add(new THREE.CapsuleGeometry(r, l1 - r, 3, 8), m1, 0, -l1 / 2, 0, a);
      const b = new THREE.Group(); b.position.y = -l1; a.add(b); add(new THREE.CapsuleGeometry(r * .82, l2 - r, 3, 8), m2, 0, -l2 / 2, 0, b); return { a, b };
    };
    this.arms = [-1, 1].map(s => { const l = limb(s * .215, .47, .28, .25, .05, cloth, cloth, torso); add(new THREE.SphereGeometry(.042, 9, 7), skin, 0, -.29, 0, l.b).scale.set(.9, 1.25, .6); return l; });
    this.legs = [-1, 1].map(s => { const l = limb(s * .09, 0, .44, .42, .068, pants, pants, hips); add(new THREE.BoxGeometry(.09, .07, .25), mat(0xd8d5cf, .7), 0, -.44, .05, l.b); return l; });
    scene.add(g); g.visible = false; this.phase = Math.random() * 6; this.reset(0, 0, 0);
  }

  reset(x, z, yaw) { this.x = x; this.z = z; this.yaw = this.want = yaw; this.stand = 0; this.t = 0; this.walk = 0; this.path = null; this.pace = 4.7; this.stay = false; this.gait = 1; this.typing = true; this.talk = false; this.look = 0; this.lookNow = 0; this.nod = .14; this.nodNow = .14; this.fear = 0; this.lean = this.leanNow = this.hang = this.lift = 0; this.to = null; }

  // Yalnız qara siluet kimi görünsün: fənər də üzünü işıqlandırmır
  shade(on) {
    if (!this.colors) { this.colors = new Map(); this.group.traverse(o => { if (o.isMesh) this.colors.set(o.material, o.material.color.clone()); }); }
    for (const [m, c] of this.colors) { m.color.copy(c); if (on) m.color.multiplyScalar(.012); }
  }

  // lean: büdrəyəndə qabağa əyilmə; hang (0..1) və lift (metr): havadan asılı qalır (açılış səhnəsi)
  // look: başın bədənə nisbətən bucağı
  run(path) { this.path = path; this.typing = this.talk = false; this.look = 0; }
  get gone() { return this.path && !this.path.length; }

  update(dt, onStep) {
    this.t += dt; const t = this.t + this.phase; let moved = 0;
    if (this.to) { // şəbəkədən idarə olunan avatar
      const d = Math.hypot(this.to.x - this.x, this.to.z - this.z); if (d > .002) moved = d; this.x = this.to.x; this.z = this.to.z; this.want = this.to.yaw; this.stand += (this.to.stand - this.stand) * Math.min(1, dt * 8);
    } else if (this.path) {
      this.stand = Math.min(1, this.stand + dt * 3.2);
      let left = this.stand > .55 ? this.pace * dt : 0;
      while (left > 1e-5 && this.path.length) { const p = this.path[0], dx = p.x - this.x, dz = p.z - this.z, l = Math.hypot(dx, dz); if (l < .03) { this.path.shift(); continue; } const s = Math.min(l, left); this.x += dx / l * s; this.z += dz / l * s; left -= s; moved += s; this.want = Math.atan2(dx, dz); }
      if (!this.path.length && !this.stay) this.group.visible = false;
    }
    const a = Math.atan2(Math.sin(this.want - this.yaw), Math.cos(this.want - this.yaw)); this.yaw += a * (1 - Math.exp(-9 * dt));
    const before = Math.floor(this.walk / Math.PI); this.walk += moved * 2.5; if (Math.floor(this.walk / Math.PI) !== before) onStep?.(this);
    this.lookNow = mix(this.lookNow, this.look, 1 - Math.exp(-6 * dt)); this.nodNow = mix(this.nodNow, this.nod, 1 - Math.exp(-6 * dt));

    const k = this.stand * this.stand * (3 - 2 * this.stand), run = moved > 0 ? 1 : 0, s = Math.sin(this.walk) * (this.gait += ((this.stay ? run : 1) - this.gait) * (1 - Math.exp(-9 * dt))), shake = this.fear * Math.sin(t * 43) * .012;
    this.group.position.set(this.x, 0, this.z); this.group.rotation.y = this.yaw;
    this.hips.position.y = mix(.53, .92, k) + run * Math.abs(Math.cos(this.walk)) * .05;
    this.torso.rotation.set(mix(.1 + Math.sin(t * 1.3) * .012, .3, k), 0, shake); this.head.rotation.set(this.nodNow * (1 - k) - k * .15 + (this.talk ? Math.sin(t * 7) * .05 : 0), this.lookNow, shake * 2);
    this.mouth.scale.y = this.talk ? 1 + Math.abs(Math.sin(t * 11)) * 2.6 : 1 + this.fear * 2;
    this.arms.forEach((l, i) => {
      const d = i ? 1 : -1, key = this.typing ? Math.max(0, Math.sin(t * (13 + i * 2.7) + i * 2)) * .09 : 0;
      l.a.rotation.set(mix(-.62, d * s * 1.05 - .1, k), 0, mix(-d * .12, d * .1, k)); l.b.rotation.x = mix(-.98 + key, -1.5, k); // əl klaviaturada
    });
    this.legs.forEach((l, i) => { const d = i ? -1 : 1; l.a.rotation.x = mix(-1.5, d * s * .95 - .25, k); l.b.rotation.x = mix(1.5, .35 + Math.max(0, -d * Math.cos(this.walk)) * 1.25 * this.gait, k); });
    this.leanNow = mix(this.leanNow, this.lean, 1 - Math.exp(-10 * dt)); const h = this.hang, sway = Math.sin(t * 2.3) * .07; this.group.rotation.x = this.leanNow * (1 - h) + sway * h; if (!h) return;
    this.group.position.y = this.lift; this.torso.rotation.x = mix(this.torso.rotation.x, .22, h); this.head.rotation.x = mix(this.head.rotation.x, .55, h); // baş sinəyə düşür, əl-ayaq sallanır
    this.arms.forEach((l, i) => { l.a.rotation.x = mix(l.a.rotation.x, -.3 - sway * (i ? 2 : 1), h); l.b.rotation.x = mix(l.b.rotation.x, -.2, h); });
    this.legs.forEach((l, i) => { const kick = this.fear * Math.sin(t * 11 + i * 3) * .3; l.a.rotation.x = mix(l.a.rotation.x, (i ? -.12 : .04) - sway * 1.5 + kick, h); l.b.rotation.x = mix(l.b.rotation.x, (i ? .4 : .22) + Math.max(0, kick), h); });
  }
}

// Oyunçunun öz əlləri: klaviaturada görünür
export function makeHands(scene) {
  const g = new THREE.Group(), cloth = new THREE.MeshStandardMaterial({ color: 0x22252c, roughness: .95 }), skin = new THREE.MeshStandardMaterial({ color: 0xcf9872, roughness: .65 });
  g.userData.hands = [-1, 1].map(s => {
    const h = new THREE.Group(), add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; h.add(o); return o; };
    add(new THREE.CapsuleGeometry(.042, .26, 4, 10), cloth, 0, .025, -.24, 1.42); add(new THREE.SphereGeometry(.045, 12, 9), skin, 0, 0, 0).scale.set(.95, .42, 1.15);
    h.userData.f = [-1.5, -.5, .5, 1.5].map(i => { const f = new THREE.Group(); f.position.set(i * .02, .004, .04); const m = new THREE.Mesh(new THREE.CapsuleGeometry(.0095, .055 - Math.abs(i) * .006, 3, 7), skin); m.rotation.x = 1.75; m.position.z = .032; m.castShadow = true; f.add(m); h.add(f); return f; });
    h.position.set(s * .105, 0, 0); h.rotation.y = -s * .22; g.add(h); return h;
  });
  g.visible = false; scene.add(g); return g;
}
export function animateHands(g, t, typing) {
  g.userData.hands.forEach((h, i) => { h.position.y = typing ? Math.sin(t * 9 + i * 2) * .004 : 0; h.userData.f.forEach((f, j) => { f.rotation.x = typing ? Math.max(0, Math.sin(t * (15 + j) + j * 1.9 + i * 2.6)) * .38 - .1 : -.05; }); });
}
