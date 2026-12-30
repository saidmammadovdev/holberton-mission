// The Checker-in görünüşü: prosedural bədən və animasiya, assets/models/checker.glb varsa onun yerinə model.
// Davranış (FSM) checker.js-dədir, bura yalnız "nə qədər getdi, hansı vəziyyətdədir, hara baxır" gəlir.
import * as THREE from 'three';
import { STATE as S } from './config.js';
import { checkerFace } from './textures.js';
import { loadModel } from './checker-glb.js';
import { V, at, box, rod, limb, blob, shard, kit, fuse } from './biotech.js';

const { lerp, clamp, smoothstep } = THREE.MathUtils, TAU = Math.PI * 2;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a);
const LEG = [.58, .56], FOOT = .05, LIMP = .36; // LIMP: metal ayağın addımı dövrün 36%-i, qalanı sürünən canlı ayaqdır
const ratchet = (v, step = .17) => { const q = Math.floor(v / step), f = v / step - q; return (q + smoothstep(f, .45, 1)) * step; }; // mexaniki oynaq: hərəkət pillə-pillə keçir

export class CheckerModel {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group); this.headPos = V(0, 2, 0); this.build(); this.reset();
    loadModel().then(m => m && this.useModel(m));
  }

  build() {
    const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const body = this.body = joint(this.group, 0, 0, 0), hips = this.hips = joint(body, 0, 1.12, 0), torso = this.torso = joint(hips, 0, 0, 0);
    const spine = [V(0, -.06, 0), V(0, .18, -.06), V(0, .42, -.09), V(0, .64, -.02), V(0, .78, .12), V(0, .82, .22)], back = new THREE.CatmullRomCurve3(spine);

    // --- Gövdə: arıq, sinirli bədən paslı çərçivənin içindən çıxır
    const t = kit(torso);
    t.add('flesh', limb(spine, [.1, .066, .115, .16, .12, .07], 20, 14, .74));
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, c = Math.cos(a), s = Math.sin(a), w = rnd(.013, .026); t.add('flesh', limb([[c * .09, -.04, s * .07], [c * rnd(.055, .08), .18, s * .06 - .05], [c * .125, .45, s * .1 - .07], [c * .16, .66, s * .1], [c * .08, .8, .1 + s * .05]], [w, w * .7, w * 1.4, w, .01], 14, 6)); }
    t.add('rust', box(.25, .1, .16, 0, -.02, -.01, 0, 0, .06), box(.1, .2, .05, .09, .06, .07, .2, 0, .12));
    for (let i = 0; i < 9; i++) { const p = back.getPointAt(.1 + i * .098), r = 1.1 - i * .13; t.add('rust', box(.075, .05, .07, p.x, p.y, p.z - .11 + i * .004, r * .5, 0, (i % 2 - .5) * .15), at(new THREE.ConeGeometry(.016, .11 + (i % 3) * .035, 5), p.x, p.y + .02, p.z - .17, -1.9 + i * .1)); }
    for (let i = 0; i < 5; i++) { const y = .34 + i * .075, w = .17 + Math.sin(i / 4 * 3) * .025; t.add('rust', limb([[-.02, y + .05, -.19], [-w, y + .02, -.1], [-w * .95, y - .03, .07], [-.05, y - .05, .135]], [.014, .017, .015, .008], 10, 5)); if (i % 2) t.add('rust', limb([[.02, y + .05, -.19], [w, y + .02, -.1], [w * .9, y - .05, .05]], [.014, .015, .004], 8, 5)); }
    t.add('flesh', blob(.085, .07, .44, .06, [1, 1.3, .7]), blob(.06, .02, .3, .05), blob(.07, -.1, .66, .06, [1.2, .8, 1]));
    // Yaxalıq: boyunda metal halqa və kiçik ekran
    t.add('plate', box(.24, .1, .1, .02, .68, .16, .25, .1, .06), box(.09, .16, .05, -.13, .56, .13, .1, -.4, .1)).add('rust', at(new THREE.TorusGeometry(.115, .026, 8, 18), 0, .76, .15, 1.1));

    // Ağır çiyin: yıxılmış server bloku və yuxarı baxan metal silindr
    t.add('rust', box(.22, .15, .27, .27, .78, .0, 0, .1, -.3), rod(.062, .062, .3, 14, .33, .95, -.02, .15, 0, -.62)).add('plate', box(.2, .03, .24, .29, .868, .0, 0, .1, -.3), rod(.072, .072, .05, 14, .29, .892, -.03, .15, 0, -.62), rod(.075, .066, .07, 14, .415, 1.065, .0, .15, 0, -.62))
      .add('cable', ...[-1, 0, 1].map(i => box(.15, .024, .02, .285, .775 + i * .038, .14, 0, .1, -.3)), rod(.05, .05, .012, 14, .438, 1.098, .004, .15, 0, -.62));
    // Yüngül çiyin: şişmiş toxuma və ondan çıxan kristallar
    t.add('flesh', blob(.1, -.2, .7, .02), blob(.065, -.26, .76, -.04), blob(.05, -.18, .8, .02));
    for (const [w, l, x, y, z, rx, rz] of [[.026, .15, -.24, .77, 0, .1, .7], [.02, .11, -.2, .8, .05, .5, .35], [.022, .13, -.27, .73, -.04, -.3, 1.2], [.016, .09, -.17, .81, -.05, -.6, .1], [.015, .08, -.28, .7, .05, .5, 1.5], [.018, .1, -.23, .8, -.05, -.4, .6]]) t.add('crystal', shard(w, l, x, y, z, rx, 0, rz));
    // Bədəni dolanan kabellər
    for (const [p, r] of [[[[.3, .76, -.12], [.34, .5, -.26], [.16, .22, -.24], [.08, .02, -.1]], .016], [[[.24, .72, .13], [.27, .45, .2], [.12, .3, .16], [.1, .05, .1]], .013], [[[-.18, .7, -.1], [-.28, .48, -.24], [-.12, .2, -.2], [-.06, 0, -.1]], .014], [[[.1, .8, -.1], [.02, 1.0, -.16], [-.14, .92, -.12], [-.17, .72, -.08]], .012], [[[-.1, .6, .13], [-.2, .42, .17], [-.12, .18, .12], [0, .08, .09]], .01], [[[.36, .84, -.06], [.42, .62, -.16], [.28, .5, -.22], [.05, .56, -.2]], .012]]) t.add('cable', limb(p, r, 16, 6));
    t.done();
    // Sallanan qırılmış server kabelləri: bədəndən gecikərək yellənir
    this.tails = [[.03, .1, -.13, 8, .3, .72], [.27, .7, -.1, 5, .35, .8], [-.05, .02, .08, 5, .2, .46]].map(([x, y, z, n, lo, hi]) => { const g = joint(torso, x, y, z), k = kit(g, undefined, false); for (let i = 0; i < n; i++) { const a = i / n * TAU, l = rnd(lo, hi), X = Math.cos(a) * .07, Z = Math.sin(a) * .045; k.add(i % 3 ? 'cable' : 'flesh', limb([[X * .5, 0, Z * .5], [X * 1.6, -l * .35, Z * 1.8], [X * 1.2 + rnd(-.04, .04), -l * .75, Z], [X * 1.7, -l, Z * 1.5 + rnd(0, .05)]], [rnd(.009, .016), .011, .009, .004], 12, 5)); } k.done(); g.userData = { a: 0, v: 0, k: rnd(38, 60) }; return g; });

    // --- Canlı qol (-x): çox uzun, metal pəncəli
    const claw = (s) => [0, 1, 2, 3].map(i => { const x = (i - 1.5) * .03, l = i ? .3 - Math.abs(i - 2) * .04 : .19; return limb([[x, -.05, 0], [x * 1.7 + (i ? 0 : -s * .05), -.05 - l * .45, .055], [x * 1.9 + (i ? 0 : -s * .06), -.05 - l, -.03]], [.017, .015, .002], 8, 5); });
    const arm = (s, x, y, z, up, low) => { const a = joint(torso, x, y, z), b = joint(a, 0, -up, 0), h = joint(b, 0, -low, 0); return { a, b, h }; };
    const A = arm(-1, -.22, .69, .04, .6, .62), B = arm(1, .33, .74, .02, .54, .46); this.arms = [A, B];
    let k = kit(A.a).add('flesh', limb([[0, .03, 0], [-.015, -.18, -.02], [0, -.4, .01], [0, -.61, 0]], [.068, .05, .033, .042], 12, 9)).add('rust', rod(.05, .05, .11, 10, 0, -.6, 0, 0, 0, Math.PI / 2), rod(.013, .013, .42, 6, -.045, -.36, -.02));
    for (let i = 0; i < 4; i++) k.add('flesh', limb([[.04 * Math.cos(i * 1.6), 0, .04 * Math.sin(i * 1.6)], [.05 * Math.cos(i * 1.6 + 1), -.25, .05 * Math.sin(i * 1.6 + 1)], [.025 * Math.cos(i * 1.6 + 2), -.56, .025 * Math.sin(i * 1.6 + 2)]], [.012, .018, .008], 9, 5)); k.done();
    kit(A.b).add('flesh', limb([[0, .02, 0], [.01, -.17, .015], [0, -.4, 0], [0, -.61, 0]], [.044, .047, .03, .024], 12, 9)).add('plate', box(.055, .24, .02, -.01, -.24, .045, .04, -.2, 0), box(.05, .1, .02, .0, -.44, .035, .05, .15, 0)).add('rust', rod(.036, .036, .04, 10, 0, -.58, 0)).add('cable', limb([[.03, 0, -.03], [.075, -.25, -.05], [.02, -.56, -.02]], .009, 10, 5), limb([[-.03, .02, -.03], [-.08, -.2, -.03], [-.02, -.5, -.02]], .008, 10, 5)).done();
    kit(A.h).add('flesh', blob(.042, 0, -.03, 0, [1.2, 1, .7])).add('blade', ...claw(-1)).done();
    // --- Mexaniki qol (+x): porşen, burulmuş kabellər və oraq kimi bıçaq
    kit(B.a).add('rust', at(new THREE.SphereGeometry(.082, 12, 9), 0, 0, 0), rod(.048, .04, .48, 10, 0, -.27, 0), rod(.07, .07, .13, 12, 0, -.54, 0, 0, 0, Math.PI / 2)).add('plate', box(.11, .22, .035, .012, -.2, .055, .06, .1, 0)).add('blade', rod(.014, .014, .34, 8, .062, -.32, -.035)).add('rust', rod(.026, .026, .18, 8, .062, -.16, -.035)).add('cable', limb([[-.04, .03, -.05], [-.09, -.2, -.09], [-.03, -.5, -.06]], .015, 10, 6)).done();
    const twist = [0, 1, 2, 3, 4].map(i => limb(Array.from({ length: 8 }, (_, j) => { const u = j / 7, a = i / 5 * TAU + u * 7, r = lerp(.045, .026, u); return V(Math.cos(a) * r, -.04 - u * .5, Math.sin(a) * r); }), [.019, .022, .014], 26, 6));
    kit(B.b).add('cable', ...twist.slice(0, 3)).add('flesh', ...twist.slice(3)).add('rust', rod(.056, .05, .05, 12, 0, -.12, 0), rod(.045, .05, .06, 12, 0, -.45, 0)).done();
    const hook = new THREE.Shape(); hook.moveTo(-.045, .03); hook.quadraticCurveTo(-.15, -.36, .27, -.66); hook.quadraticCurveTo(.02, -.42, .055, .03); hook.closePath();
    const barb = new THREE.Shape([new THREE.Vector2(-.07, -.12), new THREE.Vector2(-.17, -.1), new THREE.Vector2(-.075, -.2)]), cut = (sh, d) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: .009, bevelSize: .008, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, -d / 2).rotateY(-Math.PI / 2);
    kit(B.h).add('blade', cut(hook, .012), cut(barb, .01)).add('rust', rod(.05, .042, .12, 10, 0, -.01, 0)).add('flesh', limb([[.02, .05, .03], [.03, -.12, .0], [.0, -.26, -.05]], [.02, .016, .003], 10, 6), limb([[-.02, .05, -.02], [-.03, -.1, .03], [-.01, -.2, .0]], [.018, .012, .003], 9, 6)).done();

    // --- Ayaqlar: sol metal, porşenli; sağ canlıdır, bükülmür və sürünür
    this.legs = [-1, 1].map(s => { const a = joint(hips, s * .1, 0, 0), b = joint(a, 0, -LEG[0], 0), f = joint(b, 0, -LEG[1], 0); return { a, b, f }; }); const [P, Q] = this.legs;
    kit(P.a).add('rust', at(new THREE.SphereGeometry(.07, 12, 8), 0, 0, 0), rod(.04, .034, .5, 9, 0, -.28, 0), rod(.055, .055, .12, 12, 0, -LEG[0], 0, 0, 0, Math.PI / 2), rod(.024, .024, .2, 8, 0, -.18, -.06, .08)).add('plate', box(.1, .3, .035, 0, -.24, .048, -.05)).add('blade', rod(.012, .012, .34, 8, 0, -.36, -.055, .08)).add('cable', limb([[-.04, 0, -.03], [-.09, -.25, -.05], [-.04, -.54, -.02]], .012, 9, 5)).done();
    kit(P.b).add('rust', rod(.03, .022, .5, 9, 0, -.28, 0), rod(.036, .036, .09, 10, 0, -LEG[1], 0, 0, 0, Math.PI / 2)).add('plate', box(.07, .3, .025, 0, -.2, .038, .04)).add('blade', rod(.01, .01, .4, 6, .0, -.28, -.045, -.05)).done();
    kit(P.f).add('rust', box(.09, .035, .2, 0, -.02, .05), box(.06, .06, .07, 0, .01, -.04)).add('blade', ...[-1, 0, 1].map(i => at(new THREE.ConeGeometry(.018, .14, 5), i * .032, -.03, .2, Math.PI / 2 + .1, 0, -i * .2))).done();
    k = kit(Q.a).add('flesh', limb([[0, .05, 0], [.015, -.2, .02], [.005, -.42, -.005], [0, -LEG[0], 0]], [.09, .07, .044, .05], 12, 9), blob(.055, .04, -.16, .03)).add('rust', at(new THREE.TorusGeometry(.066, .012, 6, 14), .01, -.3, .01, Math.PI / 2)); for (let i = 0; i < 3; i++) k.add('flesh', limb([[.05 * Math.cos(i * 2), .02, .05 * Math.sin(i * 2)], [.07 * Math.cos(i * 2 + .8), -.22, .07 * Math.sin(i * 2 + .8)], [.04 * Math.cos(i * 2 + 1.5), -.55, .04 * Math.sin(i * 2 + 1.5)]], [.014, .018, .01], 9, 5)); k.done();
    kit(Q.b).add('flesh', limb([[0, .02, .008], [.01, -.18, -.03], [0, -.4, -.01], [0, -LEG[1], 0]], [.05, .05, .03, .03], 12, 9)).add('cable', limb([[.05, 0, 0], [-.045, -.14, .045], [-.03, -.3, -.05], [.04, -.42, .02], [0, -.54, .035]], .011, 18, 5)).add('rust', rod(.01, .01, .44, 6, .05, -.26, .01)).done();
    kit(Q.f).add('flesh', limb([[0, .03, -.05], [0, -.012, .05], [.015, -.03, .24]], [.036, .042, .014], 8, 8), ...[-1, 1].map(i => limb([[0, -.015, .05], [i * .04, -.02, .14], [i * .06, -.035, .21]], [.024, .019, .004], 6, 5))).done();

    // --- Baş: canlı kəllə, üstündə iki linzalı, çatlamış metal vizor
    const h = this.head = joint(torso, 0, .93, .29); h.rotation.order = 'YXZ'; k = kit(h);
    k.add('flesh', blob(.115, 0, .05, -.06, [.92, 1.1, 1.3], .06), limb([[0, -.02, -.1], [0, -.1, -.07], [0, -.17, -.08]], [.09, .07, .06], 8, 9), blob(.062, 0, -.075, .05, [1, .9, .9], .2));
    // Ağız yerinə: cırılmış sinirlər və boyuna gedən tənəffüs şlanqı
    k.add('rust', rod(.05, .036, .07, 12, .008, -.09, .1, 1.1, 0, .1)); const hose = new THREE.CatmullRomCurve3([V(.01, -.1, .13), V(.02, -.17, .16), V(.05, -.24, .08), V(.06, -.26, -.03)]); k.add('cable', limb(hose.points, .026, 14, 8), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const u = .06 + i * .13, p = hose.getPointAt(u), d = hose.getTangentAt(u); return new THREE.TorusGeometry(.028, .007, 6, 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d)).translate(p.x, p.y, p.z); }));
    for (const [x, l, w] of [[-.075, .11, .013], [-.045, .06, .017], [.06, .08, .015], [.085, .15, .01], [.015, .05, .012]]) k.add('flesh', limb([[x, -.04, .07], [x * 1.05, -.05 - l * .5, .095], [x * .9, -.05 - l, .07]], [w, w * .8, .002], 8, 5));
    for (let i = 0; i < 5; i++) { const s = (i - 2) / 2; k.add(i % 2 ? 'cable' : 'flesh', limb([[s * .07, .1, .1], [s * .1, .215 + (i % 2) * .025, .0], [s * .1, .15, -.17], [s * .07, -.1, -.17]], [.013, .012, .011], 14, 5)); }
    const poly = (pts, z, rx, ry, rz) => at(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: .045, bevelEnabled: true, bevelThickness: .007, bevelSize: .006, bevelSegments: 1 }), 0, 0, z, rx, ry, rz);
    k.add('plate', poly([[-.175, .07], [-.03, .085], [-.012, .03], [-.03, -.05], [-.13, -.058], [-.18, -.01]], .085, 0, -.16, .02), poly([[-.02, .088], [.16, .078], [.185, .0], [.13, -.05], [.03, -.04], [.0, .025]], .09, .03, .16, -.03), poly([[-.022, -.05], [.022, -.045], [.03, -.075], [-.01, -.085]], .1, .1, .05, .1));
    // Maili metal qaşlar: linzaların üstünü kəsir, baxışı qəzəbli edir
    k.add('rust', box(.17, .032, .11, -.09, .083, .15, .12, -.1, -.24), box(.18, .036, .12, .098, .09, .15, .12, .1, .27), box(.03, .13, .05, .004, .1, .1, -.3, 0, .1));
    k.add('rust', box(.05, .09, .2, -.175, .04, .0, 0, .06, 0), box(.05, .09, .2, .175, .04, .0, 0, -.06, 0), box(.3, .035, .05, 0, .15, .07, .2), rod(.036, .04, .19, 12, .17, .19, .03, .1, 0, -.5)).add('plate', rod(.046, .046, .04, 12, .215, .27, .04, .1, 0, -.5)).add('cable', limb([[.19, .02, -.08], [.27, -.06, -.12], [.2, -.2, -.14], [.08, -.2, -.12]], .012, 12, 5), limb([[-.19, .02, -.08], [-.28, -.04, -.1], [-.2, -.2, -.12], [-.06, -.2, -.1]], .012, 12, 5));
    const EYES = [[-.086, .012, .043], [.09, .018, .037]];
    for (const [x, y, r] of EYES) k.add('rust', rod(r * 1.08, r * 1.3, .1, 18, x, y, .165, Math.PI / 2)).add('cable', at(new THREE.TorusGeometry(r, .009, 8, 22), x, y, .217)); k.done();
    // Linzalar: soldakı qırmızı, sağdakı çəhrayı-bənövşəyi çalarlı, bloom ilə parlayır
    this.lenses = EYES.map(([x, y, r], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * .86, 16, 10).scale(1, 1, .45), new THREE.MeshBasicMaterial({ color: 0xff0000, fog: false })), core = new THREE.Mesh(new THREE.SphereGeometry(r * .36, 12, 8).scale(1, 1, .4).translate(0, 0, r * .34), new THREE.MeshBasicMaterial({ fog: false })); m.position.set(x, y, .203); m.add(core); m.userData.tint = i ? [1, .03, .3] : [1.1, .02, .05]; h.add(m); return m; });
    kit(torso).add('flesh', limb([[0, .74, .06], [0, .84, .13], [0, .9, .2]], [.075, .06, .065], 8, 9)).add('cable', limb([[.09, .74, .1], [.14, .86, .1], [.08, .95, .16]], .014, 9, 5), limb([[-.09, .74, .1], [-.15, .84, .08], [-.08, .94, .16]], .014, 9, 5)).done();
    // Boyundakı ekran: "0%", təqibdə "FAIL"
    this.faces = { zero: checkerFace('0%'), fail: checkerFace('FAIL'), glitch: checkerFace(null) };
    this.screen = new THREE.Mesh(at(new THREE.PlaneGeometry(.17, .085), .02, .674, .217, .25, .1, .06), new THREE.MeshBasicMaterial({ map: this.faces.zero, color: new THREE.Color(4, 4, 4), fog: false })); torso.add(this.screen);
    this.flesh = fuse(body, new THREE.Sphere(V(0, 1.2, 0), 2.2)).flesh; // 50 hissə -> material sayı qədər mesh

    // Linzalardan çıxan qırmızı projektor. Kölgə salır, ona görə divardan keçmir
    this.beam = new THREE.SpotLight(0xff1a30, 130, 17, .46, .55, 1.35); this.beam.position.set(0, .04, .27); this.beam.target.position.set(0, -.21, 5); h.add(this.beam, this.beam.target);
    this.beam.castShadow = true; const sh = this.beam.shadow; sh.mapSize.set(512, 512); sh.camera.near = .2; sh.camera.far = 17; sh.bias = -.0005; /* böyük bias uzaqda işığı divardan keçirirdi */ sh.normalBias = .02; sh.autoUpdate = false;
    this.glow = new THREE.PointLight(0xff1838, 12, 8, 1.6); this.glow.position.set(-.35, 2.25, -.75); this.group.add(this.glow);
  }

  reset() { this.t = rnd(0, 50); this.phase = 0; this.rage = this.hunt = this.still = this.hush = this.duck = this.warp = this.bump = this.slip = 0; this.yaw = this.pitch = 0; this.twitchIn = 2; this.twitch = 0; this.frame = 0; this.shadowEvery = 1; this.raise = this.cut = this.hoist = 0; this.eyes = 1; this.speed = 0; for (const g of this.tails) g.userData.a = g.userData.v = 0; }

  // moved: bu kadrda getdiyi metr; look: {x, y, z} və ya null; warp: 0..1 teleport dağılması. Ayaq yerə dəyəndə true qaytarır
  update(dt, moved, { x, z, yaw, state, look, grab, viewer, quiet, bend, warp = 0 }) {
    this.t += dt; const t = this.t, ease = (k) => 1 - Math.exp(-k * dt), rage = this.rage += ((state === S.CHASE ? 1 : 0) - this.rage) * ease(5), hunt = this.hunt += ((state === S.SEARCH ? 1 : 0) - this.hunt) * ease(3);
    if (dt) this.speed += (moved / dt - this.speed) * ease(8); const go = clamp(this.speed / 1.2, 0, 1); this.still += ((grab ? 1 : 0) - this.still) * ease(12); this.warp = warp;

    this.hush += ((quiet ? 1 : 0) - this.hush) * ease(3); this.duck += ((bend ? 1 : 0) - this.duck) * ease(4); const lit = (1 - this.hush * .97) * (warp ? Math.random() * 1.3 : 1); // pusquda linzaları və işığı sönür
    // Axsaq ritm: iki addım dövrün bərabər yarıları deyil. Metal ayaq yerə ağır düşür
    const before = this.phase; this.phase += moved * .366; const heavy = Math.floor(this.phase) !== Math.floor(before), stepped = heavy || Math.floor(this.phase - LIMP) !== Math.floor(before - LIMP); if (stepped) this.bump = heavy ? 1 : .45; this.bump *= Math.exp(-7 * dt);
    // Təsadüfi 0.1 saniyəlik twitch; hər üçüncüsündə bədən yana "sürüşür"
    if (this.twitch > 0) this.twitch -= dt; else if ((this.twitchIn -= dt) <= 0) { this.twitch = .1; this.slip = Math.random() < .33 ? rnd(-.09, .09) : 0; this.twitchIn = rage > .5 ? rnd(.35, 1.5) : rnd(1.2, 4.5); }
    const tw = this.twitch > 0 || warp > 0, jerk = (k) => tw ? (Math.random() - .5) * k * (1 + warp) : 0, side = this.twitch > 0 ? this.slip : 0;

    this.group.position.set(x + Math.cos(yaw) * side + jerk(warp * .3), 0, z - Math.sin(yaw) * side + jerk(warp * .3)); this.group.rotation.y = yaw; this.body.scale.set(1 - warp * .9, 1 + warp * .3, 1 - warp * .9);
    if (this.model) this.poseModel(dt, state); else this.pose(dt, t, go, rage, hunt, jerk);
    this.aim(dt, x, z, yaw, look, rage, hunt, jerk);

    const mat = this.screen.material; mat.map = tw ? this.faces.glitch : rage > .5 || this.still > .5 || (hunt > .5 && t % 1.6 < .5) ? this.faces.fail : this.faces.zero; mat.color.setScalar(4 * lit);
    const eye = (this.eyes > 1 ? 1 : lit * (tw ? rnd(.2, 1.6) : 1)) * (1 + rage * .5) * this.eyes; // eyes: tam qaranlıqda ekspozisiyanın azalmasını əvəz edir
    for (const l of this.lenses) { l.material.color.setRGB(...l.userData.tint).multiplyScalar(eye); l.children[0].material.color.setRGB(9, 1.6, 1.4).multiplyScalar(eye); l.children[0].scale.setScalar(lerp(1 + Math.sin(t * 1.3) * .15, 1.6, rage)); }
    this.flesh.emissiveIntensity = (.8 + Math.sin(t * lerp(2.2, 7, rage)) * .45 + rage * .8) * lerp(1, .15, this.hush) + warp * 5; // damarlar nəbz kimi vurur
    this.glow.intensity = (12 + Math.sin(t * 7) * 1.4 + rage * 4) * lit; this.beam.intensity = (tw ? rnd(.1, 1.3) : 1) * lerp(130, 220, rage) * lit;
    // Uzaqda kölgə xəritəsi seyrək çəkilir
    const near = !viewer || Math.hypot(viewer.x - x, viewer.z - z) < 20; this.beam.shadow.needsUpdate = this.frame++ % (near ? this.shadowEvery : 10) === 0;
    return stepped;
  }

  pose(dt, t, go, rage, hunt, jerk) {
    const p = this.phase - Math.floor(this.phase), psi = TAU * (p < LIMP ? .5 * p / LIMP : .5 + .5 * (p - LIMP) / (1 - LIMP)), s = Math.sin(psi), c = Math.cos(psi), breath = Math.sin(t * 1.7) * .02, still = this.still, crouch = .24 + this.duck * .5 + hunt * .16 + rage * .1, bump = this.bump * go;
    // Metal ayaq pillə-pillə iri addım atır, canlı ayaq bükülmədən arxadan sürünür
    const L = this.legs, pose = [[ratchet(-crouch - .64 * s * go), ratchet(crouch * 1.9 + Math.max(0, c) * go)], [-.1 + .42 * s * go, .22 + .16 * Math.max(0, -c) * go]];
    let reach = 0; pose.forEach(([a, b], i) => { L[i].a.rotation.x = a; L[i].b.rotation.x = b; L[i].f.rotation.x = -(a + b) * (i ? .55 : .8); reach = Math.max(reach, LEG[0] * Math.cos(a) + LEG[1] * Math.cos(a + b)); });
    this.reach = lerp(this.reach ?? reach, reach, 1 - Math.exp(-30 * dt)); this.hips.position.y = this.reach + FOOT - bump * .035; // dayaq ayağı yerdədir, bədən hər ağır addımda çökür
    L[1].a.rotation.y = .3; L[1].a.rotation.z = .08;
    this.hips.rotation.set(0, s * .18 * go, -.05 - .13 * Math.max(0, -s) * go);
    this.torso.rotation.set(.2 + breath + rage * .22 + hunt * .16 - still * .3 + this.duck * .75 + bump * .07 + jerk(.22), -s * .22 * go + Math.sin(t * .6) * .05 * hunt, -.07 + .09 * s * go + jerk(.25)); // ağır çiyin tərəfə əyilir
    const [l, r] = this.arms, out = Math.max(rage, still), lag = Math.sin(psi - .7), grip = Math.sin(t * 9) * .1;
    // Canlı qol sərbəst yellənir, təqibdə oyunçuya uzanır
    l.a.rotation.set(lerp(-.2 + lag * .62 * go, -1.38 + lag * .22 + grip, out) + jerk(.5), 0, lerp(-.14, -.18, out)); l.b.rotation.x = lerp(-.34 - Math.max(0, -lag) * .4 * go, -.2 - grip, out); l.h.rotation.set(lerp(.15, -.5, out), 0, jerk(.8));
    // Bıçaqlı qol az və kəskin tərpənir: gəzəndə yerə yaxın sürünür, təqibdə zərbə üçün qalxır, tutanda enir
    const raise = rage * (1 - still); r.a.rotation.set(ratchet(lerp(lerp(-.1 - lag * .2 * go, -.95 - lag * .18, raise), -1.5, still), .11) + jerk(.3), 0, .16 + raise * .18); r.b.rotation.x = ratchet(lerp(lerp(-.42, -1.75, raise), -.5, still), .11); r.h.rotation.set(lerp(.1, .45, raise), 0, jerk(.5));
    // Açılış səhnəsi: raise qolu geri çəkir, cut bıçağı irəli keçirir, hoist yuxarı qaldırıb saxlayır (hamısı 0..1). Bucaqlar yerə görədir, gövdənin əyilməsi çıxılır
    if (this.raise) {
      const u = this.raise, d = this.cut, h = this.hoist, pick = (w, s, l) => lerp(lerp(w, s, d), l, h); this.torso.rotation.x = lerp(this.torso.rotation.x, pick(.05, .28, .1), u); this.torso.rotation.y *= 1 - u * .8;
      r.a.rotation.x = lerp(r.a.rotation.x, pick(.55, -.42, -.95) - this.torso.rotation.x, u); r.a.rotation.z *= 1 - u; r.b.rotation.x = lerp(r.b.rotation.x, pick(-1.9, -1.1, -1.08), u); r.h.rotation.x *= 1 - u;
    }
    // Kabellər: yaylı rəqqas
    for (const [i, g] of this.tails.entries()) { const u = g.userData, want = -this.torso.rotation.x * .9 + this.speed * .09; u.v += ((want - u.a) * u.k - u.v * 3.4 + bump * 9 + jerk(160)) * Math.min(dt, .05); u.a += u.v * Math.min(dt, .05); u.a = clamp(u.a, -1.2, 1.2); g.rotation.set(u.a, 0, -this.torso.rotation.z + Math.sin(psi + i) * .13 * go); }
  }

  // Bıçağın ortası dünya koordinatında
  grip(out) { const h = this.arms[1].h; h.updateWorldMatrix(true, false); return h.localToWorld(out.set(0, -.4, .02)); }

  // Baş bədəndən asılı olmadan hədəfə yavaş-yavaş çevrilir; hədəf yoxdursa koridoru tarayır
  aim(dt, x, z, yaw, look, rage, hunt, jerk) {
    const t = this.t, lean = this.model ? 0 : this.torso.rotation.x, twist = this.model ? 0 : this.torso.rotation.y + this.hips.rotation.y; let wy = Math.sin(t * .8) * lerp(.5, .95, hunt), wp = .06;
    this.head.getWorldPosition(this.headPos);
    if (look) { const dx = look.x - this.headPos.x, dz = look.z - this.headPos.z; wy = clamp(wrap(Math.atan2(look.x - x, look.z - z) - yaw), -1.5, 1.5) + Math.sin(t * 1.1) * .1 * (1 - rage); wp = clamp(Math.atan2(this.headPos.y - look.y, Math.max(.3, Math.hypot(dx, dz))), -.35, .6); }
    const k = 1 - Math.exp(-lerp(2, 8, Math.max(rage, this.still)) * dt); this.yaw += (wy - this.yaw) * k; this.pitch += (wp - this.pitch) * k;
    const ry = this.yaw - twist + jerk(.7), rx = this.pitch - lean + jerk(.4), rz = .08 + Math.sin(t * .7) * .1 + jerk(.6);
    if (this.model) return this.model.aim(this, yaw, this.yaw + jerk(.5), this.pitch + jerk(.3)); this.head.rotation.set(rx, ry, rz);
  }

  useModel(m) {
    this.model = m; this.body.visible = false; this.group.add(m.root);
    // İşıq silinib yenidən yaradılmır, sadəcə GLB-nin başına köçür
    this.head = new THREE.Group(); this.head.rotation.order = 'YXZ'; this.head.position.y = m.headY; this.head.add(this.beam, this.beam.target); this.group.add(this.head);
  }
  poseModel(dt, state) { this.model.play(state); this.model.update(dt, this.speed); }
}
