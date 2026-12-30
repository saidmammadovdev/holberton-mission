// Giriş nöqtəsi: modulları birləşdirir, oyun vəziyyətini və dövrü idarə edir.
import * as THREE from 'three';
import { PointerLockControls } from '../vendor/jsm/controls/PointerLockControls.js';
import { CFG, STATE } from './config.js';
import { EV, EventBus } from './events.js';
import { roomAt, EXIT, CLUE, DOORS, SIDE_DOORS } from './layout.js';
import { Nav } from './nav.js';
import { buildWorld, environment } from './world.js';
import { Lights } from './lights.js';
import { Player } from './player.js';
import { Checker } from './checker.js';
import { Audio } from './audio.js';
import { Interactor } from './interaction.js';
import { Particles } from './particles.js';
import { Post } from './post.js';
import { CameraFX } from './camera-fx.js';
import { Intro } from './intro.js';
import { LookFilter } from './look.js';
import { Sanity } from './sanity.js';
import { t, lang } from './i18n.js';
import { makePlan, seeded, BASE_PLAN } from './plan.js';
import { FRIENDS, LOST, NEED } from './story.js';
import { settings, applyLevel, bindSettings } from './settings.js';
import { Objectives } from './objectives.js';
import { Biopods } from './biopods.js';
import { Companion } from './companion.js';
import { Lost } from './lost.js';
import { Caught } from './caught.js';
import { Whisper } from './whisper.js';
import { Terminal } from './terminal.js';
import { Occlusion } from './occlusion.js';
import { MapView, Radar } from './map.js';
import { Gear } from './gear.js';
import { SLOTS } from './items.js';
import { Mates } from './mates.js';
import { Coop } from './coop.js';
import { Team } from './team.js';
import { Hud, fmt } from './hud.js';
import { STAGES, isPush } from './puzzles.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { $('nogl').hidden = false; $('menu').hidden = true; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = CFG.light.exposure; renderer.info.autoReset = false;

const scene = new THREE.Scene(); scene.environment = environment(renderer); // fon, duman və ümumi işıq: lights.js + CFG.light
const camera = new THREE.PerspectiveCamera(74, 1, .05, 60); camera.rotation.order = 'YXZ';

const bus = new EventBus(), input = { keys: {} }, audio = new Audio(bus), nav = new Nav(), hud = new Hud(), term = new Terminal(audio);
const occ = new Occlusion(nav), world = buildWorld(scene);
// AO üçün yalnız iri, işıqlanan obyektlər: ekranlar, lövhələr və tavan kabelləri çıxılır
const moving = new Set(world.items.map(i => i.mesh)); // əşyaların yeri və görünməsi oyundan asılıdır, onlar aşağıda addMover ilə gedir
for (const o of scene.children) if (o.isMesh && o.visible && !moving.has(o)) { const s = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).getSize(new THREE.Vector3()); occ.addStatic(o, !o.material.isMeshBasicMaterial && !o.name.startsWith('trays') && Math.min(s.x + s.y, s.y + s.z, s.x + s.z) > .3); }
const lights = new Lights(scene, world.checkLights, bus);
const player = new Player(camera, scene, nav, input, audio), checker = new Checker(scene, nav, bus);
const interactor = new Interactor(world.items, nav, camera), particles = new Particles(scene, bus, world), post = new Post(renderer, scene, camera), fx = new CameraFX(camera), intro = new Intro({ scene, camera, checker, lights, audio, world, nav, caption: (t, l) => hud.caption(t, l) });
const controls = new PointerLockControls(camera, canvas); controls.enabled = false; // yalnız kilid hadisələri üçündür, baxışı aşağıdakı turn() idarə edir
const mouse = new LookFilter(), sanity = new Sanity(audio, nav), objectives = new Objectives(nav), companion = new Companion(nav, audio), pods = new Biopods(scene, nav, audio); lights.add(pods.pods.map(p => p.lamp));
const gear = new Gear({ scene, camera, nav, audio, bus, lights, interactor, pods }), map = new MapView(), radar = new Radar();
const lost = new Lost({ figure: intro.victim, lamp: lights.lost, nav, audio, item: world.items.find(i => i.type === 'lost'), onMove: () => interactor.sync() }), caught = new Caught({ camera, checker, player, nav, audio, calm: fx.calm ? .15 : 1 });
const whisper = new Whisper({ screen: world.whisper, monitors: world.monitors, nav, audio, sanity, name: () => settings.name || t('set.nobody') });
for (const i of world.items) if (i.mesh) occ.addMover(i.mesh);
for (const k in world.gates) occ.addMover(world.gates[k], { ao: true, reach: 2 });
occ.addMover(world.term); const mates = new Mates(scene, nav); for (const g of mates.groups) occ.addMover(g, { ao: true }); occ.addMover(checker.group, { ao: true, reach: 2 }); for (const f of intro.cast) occ.addMover(f.group, { ao: true }); occ.pin = () => state === 'intro' ? intro.actors : null;
for (const p of pods.pods) { occ.addMover(p.g, { only: (o) => o !== p.beam }); occ.addMover(p.g, { reach: 7, only: (o) => o === p.beam }); } // şüa 6.5 m uzanır
const placeSettings = bindSettings(() => { renderer.toneMappingExposure = CFG.light.exposure * settings.bright; audio.volume(settings.volume); }, () => { world.live.relabel(); room = ''; endText?.(); coop.draw(); });
const showScreen = (name) => { placeSettings(name); hud.screen(name); };

let mp = null, state = 'menu', time = CFG.time, checks = 0, solved = false, stage = STAGES[0], room = '', target = null, endT = 0, lastTick = 0, chased = false, endText = null;
const tips = new Set(), roomName = (id) => t('room.' + id);
let ratio = Math.min(devicePixelRatio, CFG.maxPixelRatio);

function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); post.setSize(innerWidth, innerHeight, ratio); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// --- Pointer lock. Brauzer icazə vermirsə, siçanı basıb sürüşdürməklə baxış işləyir.
let everLocked = false, dragLook = false, resumeTo = 'play', introSeen = false;
// unadjustedMovement: Windows-un siçan sürətləndirməsi kənarda qalır, dönüş bərabər olur
let raw = false;
function plainLock() { raw = false; try { canvas.requestPointerLock()?.catch?.(lockFailed); } catch { lockFailed(); } }
function lock() {
  if (dragLook) return resume();
  try { raw = true; const p = canvas.requestPointerLock({ unadjustedMovement: true }); if (p?.then) p.then(() => { raw = false; }, (e) => { e?.name === 'NotSupportedError' ? plainLock() : (raw = false, lockFailed()); }); else raw = false; } catch { plainLock(); }
}
function turn(e, k) {
  const [x, y] = mouse.push(e.movementX, e.movementY, e.timeStamp); if (state !== 'play') return;
  camera.rotation.y -= x * k; camera.rotation.x = Math.max(-1.32, Math.min(1.32, camera.rotation.x - y * k));
}
document.addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) turn(e, .002 * settings.sens); });
function lockFailed() { if (!everLocked) { dragLook = true; resume(); hud.message(t('tip.drag'), 6); } }
function resume() { if (state === 'pause' || state === 'ready') {
    if (state === 'ready') { audio.start(); hud.screen(null); clock.getDelta(); return mp || introSeen ? takeControl() : beginIntro(); }
    state = resumeTo; hud.screen(null); hud.intro(state === 'intro'); audio.start(); clock.getDelta();
  } }
function pause() { if (state !== 'play' && state !== 'intro') return; term.close(); resumeTo = state; state = 'pause'; input.keys = {}; showScreen('pause'); if (resumeTo === 'intro') hud.intro(true); audio.suspend(); }
controls.addEventListener('lock', () => { everLocked = true; mouse.reset(performance.now()); resume(); });
controls.addEventListener('unlock', pause);
document.addEventListener('pointerlockerror', () => { if (!raw) lockFailed(); });
canvas.addEventListener('pointermove', (e) => {
  if (dragLook && (e.buttons & 1)) turn(e, .004 * settings.sens);
});

// --- Açılış səhnəsi: giriş bağlıdır (siçan, klaviatura, taymer), yalnız "Keç" işləyir
// Hər şeyi menyu açılmamış bir dəfə çəkir (gizli dostlar, Checker, əşyalar, kölgələr, post-processing): şeyder və buferlər oyunun ortasında yox, burada hazırlanır.
// Şeyder render target-dən asılıdır, ona görə compile də oyunun çəkdiyi target ilə getməlidir, yoxsa oyun hamısını yenidən yığır
// Three.js-in ortaq kölgə materialının şeyderi çəkiliş sırasından asılıdır və oyunda yenidən yığılır; hər növ mesh-in öz materialı olanda dəyişmir
const depth = Array.from({ length: 3 }, () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
async function warm() {
  const undo = [], set = (o, k, v) => { undo.push([o, k, o[k]]); o[k] = v; };
  scene.traverse(o => { if (o.isMesh && o.castShadow) o.customDepthMaterial = depth[o.isSkinnedMesh ? 2 : o.isInstancedMesh ? 1 : 0]; });
  scene.traverse(o => { if (!o.isLight) { set(o, 'visible', true); set(o, 'frustumCulled', false); } }); set(occ, 'on', false); // işıqların sayı dəyişsə, şeyder də dəyişir
  try {
    world.live.warm(renderer); renderer.setRenderTarget(post.composer.renderTarget1); const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await ready;
    checker.model.beam.shadow.needsUpdate = player.flash.shadow.needsUpdate = true; render();
  } catch (e) { console.warn('warm', e); }
  for (const [o, k, v] of undo.reverse()) o[k] = v;
}
function beginIntro() { state = 'intro'; introSeen = true; hud.intro(true); intro.start(); introAt = performance.now(); }
function takeControl() {
  const fresh = state === 'intro';
  if (fresh) { intro.finish(!intro.titled); if (!intro.titled) hud.card(); }
  input.keys = {}; state = 'play'; hud.intro(false); player.reset(); if (mp) spread(mp.slot); fx.reset(); audio.flashlight();
  setTimeout(() => state === 'play' && !read && !term.isOpen && hud.message(t(CFG.arrow ? 'tip.start' : 'tip.startHard'), 9), fresh ? 1500 : 500);
}
function skipIntro() { if (state === 'intro' && performance.now() - introAt > 350) takeControl(); }
let introAt = 0;
$('skip').onclick = skipIntro;
document.addEventListener('mousedown', (e) => { if (!document.pointerLockElement) return; if (state === 'intro') skipIntro(); else if (e.button === 0) useItem(); }); // kilidli siçanla düyməyə basmaq olmur

// --- Vəziyyət keçidləri
let plan = BASE_PLAN, read = false, traces = 0, known = false, saved = false, final = false, heard = 0, knockT = 9, called = false, cryT = 0, cryFake = false, cryMiss = 0, darkT = 0, darkK = 0;
const itemOf = (type, id) => world.items.find(i => i.type === type && i.id === id), hero = () => FRIENDS[plan.rescue.friend];
function arrange(p) {
  plan = p; world.arrange(p); nav.setLocks(p.locks); interactor.sync(); lights.arrange(p); pods.arrange(p.pods); audio.moveTerminal(p.terminal.x, p.terminal.y, p.terminal.z);
  read = known = saved = final = called = false; traces = heard = darkT = darkK = 0; knockT = 9; nextCry(CFG.cry.first); lost.arrange(p.lost); objectives.reset(); companion.reset();
}
// co: co-op oyunu {seed, level, slot}; boşdursa tək oyun
function newGame(co = null) {
  mp = co; if (!co && coop.room) coop.leave(); if (!co) mates.enable(false);
  for (const b of document.querySelectorAll('.restart')) { b.dataset.t = co ? 'mp.back' : b.closest('#win') ? 'again' : 'restart'; b.textContent = t(b.dataset.t); }
  const rnd = co ? seeded(co.seed) : Math.random;
  applyLevel(co?.level); arrange(makePlan(rnd, CFG.pod.count)); 
  time = CFG.time; checks = 0; solved = false; stage = STAGES[rnd() * STAGES.length | 0]; room = ''; target = null; chased = false; lastTick = 0; input.keys = {};
  team.stop(); intro.reset(); world.reset(); gear.reset(); map.close(); player.reset(); fx.reset(); danger = 0; checker.reset(); hud.reset(); term.close();
  sanity.reset(); caught.reset(); whisper.reset(); byMonster = false; deniedAt = 0; state = 'ready'; audio.start();
  if (!co) return lock();
  team.start(); showScreen('enter'); // siçanı kilidləmək üçün klik lazımdır
}
// Co-op: hamı eyni nöqtədə doğulmasın
function spread(slot) { const [x, z] = [[0, 0], [0, -.75], [0, .75], [-.75, 0]][slot] || [0, 0]; player.pos.x += x; player.pos.z += z; nav.resolve(player.pos, CFG.player.radius); player.sync(0); }
// Oyundan və ya son ekrandan otağa
function toLobby() { coop.done(); team.stop(); mp = null; term.close(); map.close(); audio.quiet(); intro.reset(); hud.reset(); state = 'menu'; input.keys = {}; controls.unlock(); showScreen('lobby'); coop.draw(); }
function end(kind, why = '') {
  if (state !== 'dying' && state !== 'leaving') return;
  state = kind; audio.quiet(); showScreen(kind); controls.unlock(); coop.done();
  if (kind === 'win') {
    endText = () => {
      const name = hero().name, found = lost.stage === 3; $('win').dataset.end = found ? 'secret' : saved ? 'friend' : 'alone'; $('win-secret').hidden = !found;
      $('win-title').textContent = found ? 'All branches merged.' : saved ? 'Merge successful.' : '100% Passed.'; $('win-lead').textContent = t(found ? (saved ? 'win.all' : 'win.lost') : saved ? 'win.friend' : 'win.alone', { name: found && !saved ? LOST.name : name, lost: LOST.name });
      $('win-time').textContent = [t('win.time', { time: fmt(time) }), !saved && t(known ? 'win.left' : 'win.hint', { name, n: traces, need: NEED }), !found && t(lost.stage ? 'win.lostLeft' : 'win.lostHint', { lost: LOST.name })].filter(Boolean).join(' ');
    }; if (lost.stage === 3) audio.dawn();
  } else endText = () => { $('lose-why').textContent = t(why); };
  endText();
  $(kind).querySelector('button').focus();
}
function die(why) { if (state !== 'play') return; term.close(); state = 'dying'; map.close(); hud.message('', 0); endT = 0; hud.scan(0); deathWhy = why; audio.quiet(); hud.segfault(false); hud.glitch(); }
let deathWhy = '', byMonster = false, danger = 0;

function gainCheck(i) {
  checks++; if (checks === 3) startFinal(); bus.emit(EV.CHECK_FOUND, i); if (checks === 2) blackout(); if (checks < 3) { world.live.haunt(checks); audio.screens(); sanity.shock(.12); } hud.message(checks < 3 ? t('msg.check', { n: checks }) + (checks === 2 ? '. ' + t('msg.dark') : '') : t('msg.final'), checks < 2 ? 4 : 6);
}
// --- İkinci Çekdən sonra bir dəfə tam qaranlıq: bütün işıqlar, ekranlar və fənər sönür, yalnız Checker-in gözləri görünür.
// Lampalar söndürülmür (şeyderlər dəyişməsin): ekspozisiya düşür, gözlər isə eyni qədər parlayır
function blackout() { darkT = CFG.dark; audio.powerDown(); pods.disable(Math.max(pods.down, CFG.dark)); checker.drift(player); }
function dusk(dt) {
  if (state === 'play' && darkT > 0 && (darkT -= dt) <= 0) { audio.flashlight(); audio.screens(); hud.message(t('msg.darkEnd'), 2.5); }
  darkK = darkT > 0 ? Math.min(1, darkK + dt * 7) : Math.max(0, darkK - dt / 1.2); player.dead = darkK > .5; const e = 1 - .98 * darkK; renderer.toneMappingExposure = CFG.light.exposure * settings.bright * e; checker.model.eyes = 1 / e;
}
// --- Son qaçış: siren, qırmızı işıqlar, Checker iz üstündə
function startFinal() {
  final = true; darkT = 0; whisper.hide(); lights.alarm = true; audio.siren(true); audio.screens(); world.live.haunt(3); player.stamina = 100; player.exhausted = false; player.rush = true; sanity.shock(.2);
  if (mp) team.hunt(); else checker.startHunt(player, EXIT); setTimeout(() => final && hud.segfault(false), 2200);
}

// --- Dostların izləri və xilas
function readTrace(i) {
  if (i.used) return; i.used = true; traces++; audio.click(); let s = FRIENDS[i.friend][lang()]; const name = hero().name;
  if (traces === NEED) { known = true; s += ' ' + t('msg.reveal', { name, door: plan.rescue.door }); } else if (traces < NEED) s += ' ' + t('msg.traces', { n: traces, need: NEED });
  hud.message(s, traces === NEED ? 10 : 7);
}
// Aparılan adam: telefon -> siluet -> özü
const lostRoom = () => roomName(lost.spot.room);
function readPhone(i) { i.used = true; i.mesh.visible = false; lost.next(); audio.click(); audio.buzz(); sanity.shock(.1); hud.message(LOST[lang()] + ' ' + t('msg.phone', { room: lostRoom() }), 9); }
function freeLost(i, owner = 0) { if (lost.stage === 3) return; lost.stage = 3; i.used = i.off = true; lost.lamp.on = 0; lost.figure.shade(false); lost.figure.group.visible = true; companion.join(lost.figure, i.x, i.z, owner); if (!owner) noise(CFG.noise.sprint, 'door'); hud.message(t('msg.lostSaved', { name: LOST.name }), 6); }

// --- "Kömək edin!!!": ya bağlı qalan dost, ya da koridorda susub gözləyən Checker. Saxta səs rəqəmsal cızıldayır
const between = ([a, b]) => a + Math.random() * (b - a);
function nextCry(gap) { cryT = between(gap); cryFake = saved || Math.random() > CFG.cry.real; cryMiss = 0; }
function cries(dt) {
  if (final || chased || darkT > 0 || term.isOpen || player.hidden || (cryT -= dt) > 0) return;
  const d = itemOf('locked', plan.rescue.door), from = cryFake ? checker.pos : d;
  if (cryFake && !checker.lure(player)) { cryT = 1.5; if (++cryMiss > 14 && !saved) cryFake = false; return; } // Checker uyğun koridorda deyil
  audio.cry(from.x, from.z - (cryFake ? 0 : .4), cryFake, plan.rescue.friend % 2 ? 1.3 : 1, lang()); if (!cryFake) called = true; sanity.shock(.08); hud.message(t(cryFake ? 'msg.cryFake' : 'msg.cry'), 3.5); heardCry = true; nextCry(CFG.cry.gap);
}
let heardCry = false;
function rescue(i, owner) {
  if (saved) return; saved = known = i.off = true; world.gates[i.id].userData.leaf.visible = false; audio.creak(i.x, i.z); companion.join(intro.friends[plan.rescue.friend], i.x, i.z - .4, owner); if (!owner) noise(CFG.noise.sprint, 'door'); hud.message(t('msg.saved', { name: hero().name }), 5);
}
function openRescue(i) {
  const d = i.name; term.open({
    title: d, log: [`$ ls -l ${d}`, `---------- 1 root holberton 0 Dec 30 23:56 ${d}`, t('task.help', { name: hero().name })], task: t('task.door', { door: d }), cmd: CFG.arrow && `chmod +x ${d}`, hint: `chmod +_ ${d}`,
    ok: (c) => new RegExp(`^(sudo )?chmod (([ua]|ug|ugo)?\\+(x|rx|rwx)|0?7[0-7][0-7]) (\\./)?${d}$`).test(c.trim().replace(/\s+/g, ' ')),
    onOk() { if (mp) return coop.claim('rescue'); rescue(i, 0); },
    onWrong() { noise(CFG.noise.sprint, 'door'); },
  });
}

// --- Gizlənəndə nəfəs: yaxındakı Checker adi nəfəsi də eşidir, bərk nəfəsi isə uzaqdan
function breathing(dt) {
  player.stress = sanity.value; if (!player.hidden) { heard = 0; return; }
  const C = CFG.checker, d = Math.hypot(checker.pos.x - player.pos.x, checker.pos.z - player.pos.z); let caught = false;
  if (player.gasp) { sanity.shock(.12); caught = d < C.hearGasp; }
  else if (!player.holding && d < C.hearBreath + sanity.value * 1.5 && nav.clear(player.pos.x, player.pos.z, checker.pos.x, checker.pos.z)) caught = (heard += dt * (.7 + sanity.value)) > 1.3;
  else heard = Math.max(0, heard - dt);
  if (caught) { heard = 0; if (mp ? team.inspect(player.desk) : checker.inspect(player.desk)) hud.message(t('msg.breath'), 3); }
}

function goals() {
  if (final) return [{ text: t('goal.run'), at: EXIT }];
  const rows = !read ? [{ text: t('goal.readme'), at: CLUE }, { text: t('goal.checks', { n: checks }) }]
    : [...world.items.filter(i => i.type === 'check').map((i, k) => ({ text: t('goal.check', { room: roomName(plan.checks[k].room) }), done: i.used, at: i })), { text: t('goal.terminal', { room: roomName(plan.terminal.room) }), done: solved, at: plan.terminal }, { text: t('goal.exit') }];
  if (known) rows.push({ text: t('goal.rescue', { name: hero().name, door: plan.rescue.door }), done: saved, extra: true }); else rows.push({ text: t('goal.traces', { n: traces, need: NEED }), extra: true });
  if (lost.stage) rows.push(lost.spot ? { text: t('goal.lost', { name: LOST.name, room: lostRoom() }), extra: true } : { text: t('goal.lostOut', { name: LOST.name }), done: true, extra: true });
  return rows;
}
// Hər ipucu bir dəfə, lazım olan anda çıxır və başqa mesajı örtmür
function tip(key, sec, now) { if (tips.has(key) || (!now && hud.msgT > 0)) return; tips.add(key); hud.message(t(key), sec); }
// --- Divar kamerası
bus.on(EV.CHECKER_WARP, (out) => audio.warp(out));
function watchPods(dt) {
  const hit = pods.update(dt, player, !final && !chased && !checker.warp); hud.scan(pods.scan); if (pods.close && !final && !chased) tip('tip.pod', 5);
  if (!hit) return; const how = mp ? team.summon() : checker.summon(player); audio.podAlert(hit.x, hit.z); sanity.shock(.12); if (how) hud.message(t('msg.' + how), 4);
}
const noise = (radius, source) => bus.emit(EV.NOISE_MADE, { x: player.pos.x, z: player.pos.z, radius, source });
bus.on(EV.PLAYER_SPOTTED, () => { hud.segfault(true); chased = true; });
bus.on(EV.PLAYER_LOST, () => { chased = false; hud.segfault(false); hud.message(t('msg.lost'), 3); });
bus.on(EV.PLAYER_CAUGHT, () => { if (mp && state === 'pause') { state = 'play'; hud.screen(null); } if (state !== 'play') return; byMonster = true; darkT = 0; whisper.hide(); die(caught.used ? 'lose.again' : 'lose.caught'); gear.bag.select(0); caught.start(gear.bag.gun && gear.bag.charge > 0); });
// Bıçaqdan şokerlə qurtulma: oyunda bir dəfə
function breakFree() {
  if (!byMonster || !caught.free()) return; if (mp) team.freed(checker.stun); gear.burst(checker); audio.fall(); state = 'play'; byMonster = chased = false; hud.glitch(false); hud.fade(0); hud.message(t('msg.free'), 5); if (final) audio.siren(true);
  if (!dragLook && document.pointerLockElement !== canvas) pause(); // səhnə vaxtı Esc basılıb
}

// --- Kilidli qapı: E ilə və ya qaçaraq çırpılanda
let deniedAt = 0;
function denied(i) {
  const now = performance.now(); if (now - deniedAt < 1200) return; deniedAt = now;
  audio.denied(); hud.denied(); sanity.shock(CFG.sanity.denied); noise(CFG.noise.door, 'door');
}
const lockedDoors = world.items.filter(i => i.type === 'locked');
function bumpDoors() {
  if (!player.sprinting) return; const p = player.pos;
  for (const i of lockedDoors) { if (i.off) continue; const dx = i.x - p.x, dz = i.z - p.z; if (Math.abs(dx) < i.w / 2 + .34 && Math.abs(dz) < i.d / 2 + .34 && (i.w > i.d ? dz * player.dir.z > 0 && Math.abs(player.dir.z) > .5 : dx * player.dir.x > 0 && Math.abs(player.dir.x) > .5)) return denied(i); }
}

// --- Qarşılıqlı əlaqə
function findTarget() {
  if (player.hidden) return { type: 'unhide', label: 'do.unhide' };
  return interactor.pick(player);
}
// --- Əşyalar: 1, 2, 3 və ya təkər seçir, sol klik və ya Q işlədir
function takeItem(i) {
  if (mp && SHARED.has(i.type)) { if (i.type === 'torch' && player.battery > .9) return hud.message(t('msg.torchFull'), 2); return claim(i); }
  grab(i);
}
function grab(i) {
  if (i.type === 'torch') { if (!player.refill()) return hud.message(t('msg.torchFull'), 2); }
  else if (!gear.bag.take(i)) return hud.message(t('msg.full'), 2);
  i.used = true; i.mesh.visible = false; audio.click(); const key = 'got.' + i.type; if (i.type === 'cell' || i.type === 'torch') hud.message(t(key), 2.5); else tip(key, 6, true); // izah yalnız ilk dəfə
}
function useItem() {
  if (state === 'dying') return breakFree(); if (state !== 'play' || term.isOpen) return; const how = gear.use(player, checker); if (mp && how === 'hit') team.zap(checker.stun); if (mp && how === 'usb') coop.event({ k: 'usb', sec: CFG.gear.usb });
  if (how === 'drink') hud.message(t('msg.coffee'), 2.5); else if (how && how !== 'throw') hud.message(t('msg.' + how), 2.5);
}
// --- Açar-kart: adi kilidli qapını açır, dostun qapısına düşmür
const lockedNow = () => DOORS.filter(d => !itemOf('locked', d.id).off), cardFits = (i) => i?.type === 'locked' && gear.bag.card && DOORS.some(d => d.id === i.id);
function unlock(i, mine = true) {
  gear.bag.card = false; i.off = true; world.gates[i.id].userData.leaf.visible = false; nav.setLocks(lockedNow().map(d => d.id)); audio.unlock(i.x, i.z); if (mine) noise(CFG.noise.door, 'door'); hud.message(t('msg.unlock'), 3);
}
function toggleMap() { if (CFG.map) map.toggle(); else hud.message(t('msg.noMap'), 2); }
function choose(n) { gear.bag.select(n); }
addEventListener('wheel', (e) => { if (state === 'play' && !term.isOpen && e.deltaY) choose(gear.bag.slot + Math.sign(e.deltaY)); }, { passive: true });
function takeCheck(i) { if (i.used) return; i.used = true; i.mesh.visible = false; gainCheck(i); }
function solve(i, mine) {
  if (solved) return; solved = true; i.used = true; gainCheck(i); if (!mine) return; noise(CFG.noise.puzzle, 'server'); setTimeout(() => state === 'play' && !final && hud.message((darkT > 0 ? t('msg.dark') + ' ' : '') + t('msg.signal'), 6), 900);
}
function leave() { term.close(); state = 'leaving'; map.close(); endT = 0; final = false; audio.quiet(); audio.win(); audio.creak(22, 33); hud.segfault(false); }
// --- Co-op: ortaq dünya. İstək serverə gedir, təsdiq hamıya gəlir
const SHARED = new Set(['torch', 'usb', 'card']);
const claim = (i) => coop.claim('item:' + world.items.indexOf(i));
function claimed({ key, id }) {
  if (!/^(ready|play|pause|dying)$/.test(state)) return; const mine = id === coop.room.you, [kind, arg] = key.split(':'), find = (type) => world.items.find(i => i.type === type);
  if (kind === 'item') {
    const i = world.items[arg]; if (!i || i.used) return;
    if (i.type === 'check') takeCheck(i); else if (i.type === 'trace') readTrace(i); else if (mine) grab(i); else if (SHARED.has(i.type)) { i.used = true; i.mesh.visible = false; }
  } else if (kind === 'terminal') { if (!mine && term.isOpen) term.close(); solve(find('terminal'), mine); }
  else if (kind === 'door') { const i = itemOf('locked', arg); if (!i || i.off) return; const card = gear.bag.card; unlock(i, mine); if (!mine) gear.bag.card = card; }
  else if (kind === 'rescue') { if (!mine && term.isOpen) term.close(); rescue(itemOf('locked', plan.rescue.door), mine ? 0 : id); }
  else if (kind === 'phone') { const i = find('phone'); if (!i.used) readPhone(i); }
  else if (kind === 'vanish') { if (lost.stage === 1) lost.next(); }
  else if (kind === 'freed') freeLost(find('lost'), mine ? 0 : id);
  else if (kind === 'exit' && state !== 'dying') { if (state === 'pause' || state === 'ready') hud.screen(null); leave(); }
}
function interact() {
  target = findTarget(); // düymə anındakı hədəf, əvvəlki kadrınkı yox
  if (target?.type === 'terminal' || target?.type === 'exit') hud.message('', 0);
  const i = target; if (!i) return;
  if (i.type === 'unhide') return player.unhide();
  if (i.type === 'trace') return mp ? claim(i) : readTrace(i);
  if (i.type === 'phone') return mp ? coop.claim('phone') : readPhone(i);
  if (i.type === 'lost') return mp ? coop.claim('freed') : freeLost(i);
  if (i.type === 'hide') { player.hide(i); const n = checker.noteHide(i); return n >= CFG.checker.learnAt ? hud.message(t('msg.known'), 4) : n === CFG.checker.learnAt - 1 ? hud.message(t('msg.habit'), 4) : tip('tip.breath', 6, true); }
  if (i.type === 'check') return mp ? claim(i) : takeCheck(i);
  if (cardFits(i)) return mp ? coop.claim('door:' + i.id) : unlock(i);
  if (i.type === 'locked') return (known || called) && !saved && i.id === plan.rescue.door ? openRescue(i) : denied(i);
  if (i.type === 'coffee' || i.type === 'gun' || i.type === 'cell' || i.type === 'duck' || i.type === 'torch' || i.type === 'usb' || i.type === 'card') return takeItem(i);
  if (i.type === 'clue') { audio.click(); read = true; objectives.reset(); return hud.message(t('msg.readme', { rooms: plan.checks.map(c => roomName(c.room)).join(', '), terminal: roomName(plan.terminal.room) }), 10); }
  if (i.type === 'terminal') {
    if (solved) return hud.message(t('msg.done'), 2.5);
    return term.open({
      title: plan.terminal.room, log: stage.log, task: t(stage.task), cmd: CFG.arrow && stage.accepts[0], hint: stage.hint, ok: stage.ok,
      onOk() { if (mp) return coop.claim('terminal'); solve(i, true); },
      onWrong() { noise(CFG.noise.wrong, 'terminal'); },
    });
  }
  if (i.type === 'exit') {
    if (checks < 3) { audio.click(); return hud.message(t('msg.reject', { n: 3 - checks }), 3.5); }
    return term.open({
      title: 'main-exit', log: ['$ git status', "On branch main. Your branch is ahead of 'origin/main' by 3 checks."], task: t('task.push'), cmd: CFG.arrow && 'git push origin main', hint: 'git ____ origin main', ok: isPush,
      onOk() { if (mp) return coop.claim('exit'); leave(); },
      onWrong() { noise(CFG.noise.wrong, 'terminal'); },
    });
  }
}

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyM' && state !== 'menu') hud.message(t(audio.mute() ? 'msg.mute' : 'msg.unmute'), 1.5);
  if (state === 'intro' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); return skipIntro(); }
  if (dragLook && state === 'intro' && e.code === 'Escape') return pause();
  if (state === 'dying') { input.keys[e.code] = true; if (/^(Tab|Space|Arrow)/.test(e.code)) e.preventDefault(); if (e.code === 'KeyQ') breakFree(); return; }
  if (state !== 'play' || term.isOpen) return;
  if (dragLook && e.code === 'Escape') return pause();
  if (/^(Key[WASDEF]|Arrow|Space|Shift)/.test(e.code)) e.preventDefault();
  input.keys[e.code] = true;
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyQ') useItem();
  if (e.code === 'Tab') { e.preventDefault(); toggleMap(); }
  const slot = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1]; if (slot <= SLOTS.length) choose(slot - 1);
  if (e.code === 'KeyF' && !player.hidden) player.toggleLight();
});
addEventListener('keyup', (e) => { input.keys[e.code] = false; });
addEventListener('blur', () => { input.keys = {}; if (dragLook) pause(); });
$('start').onclick = () => newGame(); $('resume').onclick = lock; $('enter-go').onclick = lock;
document.querySelectorAll('.restart').forEach(b => { b.onclick = () => mp ? toLobby() : newGame(); });
// --- Co-op. İşıqlar lobbidə əlavə olunur və şeyderlər orada yığılır ki, oyunda donma olmasın
let warming = Promise.resolve();
const coop = new Coop(mates, {
  start: (co) => newGame(co),
  ready: () => { mates.enable(true); warming = warming.then(warm); },
  lost: () => { if (state === 'menu') return showScreen('lobby'); toLobby(); },
  menu: () => showScreen('menu'),
  claimed: (m) => claimed(m), ev: (m) => team.event(m), ck: (m) => team.receive(m),
});
const team = new Team({ coop, mates, checker, player, world, bus, exit: EXIT, state: () => state, time: () => time, setTime: (v) => { time = v; } });
team.onCatch = (id) => { const name = mates.name(id); if (name) hud.message(t('mp.caught', { name }), 4); }; team.onUsb = (sec) => { pods.disable(sec); audio.camsOff(); };
companion.posOf = (id) => mates.pos(id);
$('coop').onclick = () => { audio.start(); showScreen('lobby'); coop.draw(); };

// --- Əsas dövr
const clock = new THREE.Clock(); let menuT = 0;
function step(dt) {
  const frozen = term.isOpen; time -= dt; player.update(dt, frozen);
  if (player.noise) noise(player.noise, 'step');
  breathing(dt); companion.update(dt, player); checker.slow = frozen; checker.atExit(frozen && final && Math.hypot(EXIT.x - player.pos.x, EXIT.z - player.pos.z) < 5, player); objectives.update(dt, goals(), player, camera.rotation.y);
  if (!saved && (knockT -= dt) <= 0) { // dost içəridən döyür
    const d = itemOf('locked', plan.rescue.door); knockT = 14 + Math.random() * 10; if (Math.hypot(d.x - player.pos.x, d.z - player.pos.z) < 13) for (const t of [0, .3, .6, 1.3]) sanity.queue.push({ kind: 'knock', x: d.x, z: d.z, in: t });
  }
  if (!mp) cries(dt); caught.relax(dt); whisper.update(dt, player, frozen || final || chased || darkT > 0 || !!player.hidden);
  if (lost.update(dt, player)) { if (mp) coop.claim('vanish'); audio.buzz(); sanity.shock(.15); hud.message(t('msg.vanish', { room: lostRoom() }), 6); }
  bumpDoors(); watchPods(dt); if (!mp) checker.update(dt, player); if (state !== 'play') return;
  if (time <= 0) { time = 0; byMonster = false; audio.scream(); return die('lose.time'); }
  if (time < 30 && Math.ceil(time) !== lastTick) { lastTick = Math.ceil(time); audio.tick(); }

  const d = Math.hypot(checker.pos.x - player.pos.x, checker.pos.z - player.pos.z); danger = Math.max(0, 1 - d / 9);
  audio.update(dt, camera, player.dir, player, checker, lights, nav);
  if (!final && !player.hidden && !frozen) { if (d < 10 && !chased) tip('tip.near', 5); else if (player.sprinting) tip('tip.run', 5); }
  sanity.update(dt, player, checker, lights, frozen);
  const r = roomAt(player.pos.x, player.pos.z); if (r && r.id !== room) { room = r.id; hud.room(roomName(r.id)); }
  target = term.isOpen ? null : findTarget(); hud.gear(gear.bag); hud.status(player.battery, player.light && !player.dead, pods.down);
  if (heardCry) tip('tip.cry', 6); if (player.battery < .25) tip('tip.torch', 5); else if (read && CFG.map) tip('tip.map', 4);
  if (frozen) map.close(); if (map.open) map.update(dt, { player: player.pos, yaw: camera.rotation.y, goals: goals().filter(g => g.at && !g.done).map(g => g.at), locks: lockedNow(), rescue: known && !saved ? SIDE_DOORS.find(d => d.id === plan.rescue.door) : null });
  radar.update(dt, CFG.map && (state === 'play' || state === 'pause'), () => ({ player: player.pos, yaw: camera.rotation.y, goals: goals().filter(g => g.at && !g.done).map(g => g.at), locks: lockedNow(), rescue: known && !saved ? SIDE_DOORS.find(d => d.id === plan.rescue.door) : null, mates: mp ? mates.slots.filter(s => s.id && s.f.group.visible).map(s => s.f) : [] }));
  hud.update(dt, { time, checks, stamina: player.stamina, exhausted: player.exhausted, coffee: player.coffee, air: player.air, prompt: cardFits(target) ? 'do.unlock' : target?.label, danger: danger * .55, hidden: !!player.hidden });
}

const look = new THREE.Vector3(), mtx = new THREE.Matrix4(), quat = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
function simulate(dt, now) {
  if (state === 'play') step(dt);
  else if (state === 'intro') {
    player.flash.intensity = 0; const done = intro.update(dt, () => hud.card());
    danger = intro.danger; audio.update(dt, camera, intro.dir, intro.ear, checker, lights, nav);
    if (done) takeControl();
  }
  else if (state === 'dying') {
    endT += dt;
    if (byMonster) {
      if (endT > .45) hud.glitch(false); const was = caught.aiming, dark = caught.update(dt); hud.fade(dark); if (caught.aiming !== was) hud.message(was ? '' : t('tip.shock'), 9);
      player.flash.intensity = .9; player.flash.position.copy(camera.position); player.flash.target.position.copy(checker.model.headPos); player.flash.target.updateMatrixWorld(); camera.getWorldDirection(player.dir); audio.update(dt, camera, player.dir, player, checker, lights, nav);
      danger = endT < .6 ? .5 : .5 + .7 * Math.exp(-(endT - .6) * 3); if (dark === 1) end('lose', deathWhy);
    } else { danger = 0; if (endT > 1.25) end('lose', deathWhy); }
  } else if (state === 'leaving') {
    companion.update(dt, player); endT += dt; world.openDoors(Math.min(1, endT / 1.1)); term.close();
    look.set(22, 1.5, 36); mtx.lookAt(camera.position, look, UP); quat.setFromRotationMatrix(mtx); camera.quaternion.slerp(quat, 1 - Math.exp(-4 * dt));
    if (endT > .9) camera.position.lerp(look.set(22, 1.6, 34), 1 - Math.exp(-1.6 * dt)); player.flash.position.copy(camera.position);
    if (endT > 2.8) end('win');
  } else if (state === 'menu' || state === 'ready') { menuT += dt; camera.position.set(1.5 + Math.sin(menuT * .1) * .5, 1.7, 5.9); camera.rotation.set(-.05, -Math.PI / 2 + .12 + Math.sin(menuT * .16) * .12, 0); player.flash.intensity = 0; }
  if (state === 'play') intro.after(dt);
  if (mp) { mates.update(dt); if (state === 'pause') { time -= dt; companion.update(dt, player); } team.update(dt); } // co-op-da dünya fasilədə də dayanmır
  if (state !== 'pause') {
    dusk(dt);
    world.update(now); lights.update(dt, camera.position.x, camera.position.z, state === 'play' || state === 'intro' ? checker.pos : null); if (mp && state === 'play') { const d = Math.hypot(checker.pos.x - player.pos.x, checker.pos.z - player.pos.z); danger = Math.max(danger, Math.max(0, 1 - d / 9)); }
    const el = CFG.time - time, mm = 55 + Math.floor(el / CFG.time * 5); world.clockTex.set(mm >= 60 ? '00:00' : `23:${mm}`);
    if (state === 'win' || state === 'lose' || state === 'menu') danger = 0;
    gear.update(dt, player, checker, state === 'play' ? !player.hidden && !term.isOpen : state === 'dying' && caught.aiming);
    if (state !== 'intro') fx.update(dt, player, danger); post.update(dt, danger, state === 'play' ? sanity.value : 0); particles.update(dt, camera, player.flash, player.dir, innerHeight * ratio);
  }
}
function render() { renderer.info.reset(); fx.apply(); occ.update(camera.position); post.render(); fx.restore(); }

// Zəif kompüterlərdə əvvəl AO, sonra bloom, sonra ayırdetmə azalır
let acc = 0, frames = 0;
function adapt(dt) {
  if (state !== 'play' || document.hidden || dt > .2) { acc = frames = 0; return; }
  acc += dt; frames++; if (acc < 1.5) return; const fps = frames / acc; acc = frames = 0;
  if (fps > 55 || post.lower()) return; if (ratio > .6) { ratio = Math.max(.6, ratio * .82); resize(); }
}
const loop = () => { const raw = clock.getDelta(); adapt(raw); 
  if (mp && /^(play|pause|dying|leaving)$/.test(state)) coop.tick(raw, player, camera.rotation.y, player.desk ? world.items.indexOf(player.desk) : -1);
  // Sürət yalnız dt-dən asılıdır; uzun kadr kiçik addımlara bölünür ki, divardan keçmə olmasın
  for (let left = Math.min(raw, state === 'intro' ? .1 : .25); left > 1e-4; left -= .05) simulate(Math.min(left, .05), clock.elapsedTime);
  render();
};
warm().then(() => { clock.getDelta(); renderer.setAnimationLoop(loop); $('start').disabled = false; $('start').dataset.t = 'menu.start'; $('start').textContent = t('menu.start'); $('coop').disabled = false; showScreen('menu'); });

// ?debug: konsoldan yoxlama üçün
if (new URLSearchParams(location.search).has('debug')) window.game = { team, claimed, coop, mates, lost, caught, whisper, blackout, forceCry: (fake) => { cryFake = fake; cryT = 0; }, get dark() { return darkT; }, get saidCry() { return called; }, end, occ, gear, map, useItem, arrange, BASE_PLAN, nextPlan: makePlan, companion, objectives, pods, get plan() { return plan; }, get flags() { return { read, traces, known, saved, final }; }, sanity, mouse, player, checker, world, term, nav, renderer, scene, camera, lights, input, bus, audio, post, fx, intro, skipIntro, particles, simulate, render, interact: () => { target = findTarget(); interact(); }, get target() { return findTarget(); }, get state() { return state; }, get checks() { return checks; }, get stage() { return stage; }, set time(v) { time = v; }, get time() { return time; } };
