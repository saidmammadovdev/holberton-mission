// Giriş nöqtəsi: modulları birləşdirir, oyun vəziyyətini və dövrü idarə edir.
import * as THREE from 'three';
import { PointerLockControls } from '../vendor/jsm/controls/PointerLockControls.js';
import { CFG, STATE } from './config.js';
import { EV, EventBus } from './events.js';
import { roomAt, EXIT, CLUE } from './layout.js';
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
import { makePlan, BASE_PLAN } from './plan.js';
import { FRIENDS, NEED } from './story.js';
import { settings, applyLevel, bindSettings } from './settings.js';
import { Objectives } from './objectives.js';
import { Biopods } from './biopods.js';
import { Companion } from './companion.js';
import { Terminal } from './terminal.js';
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
const world = buildWorld(scene), lights = new Lights(scene, world.checkLights, bus);
const player = new Player(camera, scene, nav, input, audio), checker = new Checker(scene, nav, bus);
const interactor = new Interactor(world.items, nav, camera), particles = new Particles(scene, bus, world), post = new Post(renderer, scene, camera), fx = new CameraFX(camera), intro = new Intro({ scene, camera, checker, lights, audio, world, nav, caption: (t, l) => hud.caption(t, l) });
const controls = new PointerLockControls(camera, canvas); controls.enabled = false; // yalnız kilid hadisələri üçündür, baxışı aşağıdakı turn() idarə edir
const mouse = new LookFilter(), sanity = new Sanity(audio, nav), objectives = new Objectives(nav), companion = new Companion(nav, audio), pods = new Biopods(scene, nav, audio); lights.add(pods.pods.map(p => p.lamp));
const placeSettings = bindSettings(() => { renderer.toneMappingExposure = CFG.light.exposure * settings.bright; audio.volume(settings.volume); }, () => { world.live.relabel(); room = ''; endText?.(); });
const showScreen = (name) => { placeSettings(name); hud.screen(name); };

let state = 'menu', time = CFG.time, checks = 0, solved = false, stage = STAGES[0], room = '', target = null, endT = 0, lastTick = 0, chased = false, endText = null;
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
    if (state === 'ready') { audio.start(); hud.screen(null); clock.getDelta(); return introSeen ? takeControl() : beginIntro(); }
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
world.live.warm(renderer); renderer.compile(scene, camera); // səhnənin ortasında donma olmasın
function beginIntro() { state = 'intro'; introSeen = true; hud.intro(true); intro.start(); introAt = performance.now(); }
function takeControl() {
  const fresh = state === 'intro';
  if (fresh) { intro.finish(!intro.titled); if (!intro.titled) hud.card(); }
  input.keys = {}; state = 'play'; hud.intro(false); player.reset(); fx.reset(); audio.flashlight();
  setTimeout(() => state === 'play' && !read && !term.isOpen && hud.message(t(CFG.arrow ? 'tip.start' : 'tip.startHard'), 9), fresh ? 1500 : 500);
}
function skipIntro() { if (state === 'intro' && performance.now() - introAt > 350) takeControl(); }
let introAt = 0;
$('skip').onclick = skipIntro;
document.addEventListener('mousedown', () => { if (document.pointerLockElement) skipIntro(); }); // kilidli siçanla düyməyə basmaq olmur

// --- Vəziyyət keçidləri
let plan = BASE_PLAN, read = false, traces = 0, known = false, saved = false, final = false, heard = 0, knockT = 9;
const itemOf = (type, id) => world.items.find(i => i.type === type && i.id === id), hero = () => FRIENDS[plan.rescue.friend];
function arrange(p) {
  plan = p; world.arrange(p); nav.setLocks(p.locks); interactor.sync(); lights.arrange(p); pods.arrange(p.pods); audio.moveTerminal(p.terminal.x, p.terminal.y, p.terminal.z);
  read = known = saved = final = false; traces = heard = 0; knockT = 9; objectives.reset(); companion.reset();
}
function newGame() {
  applyLevel(); arrange(makePlan(Math.random, CFG.pod.count));
  time = CFG.time; checks = 0; solved = false; stage = STAGES[Math.random() * STAGES.length | 0]; room = ''; target = null; chased = false; lastTick = 0; input.keys = {};
  intro.reset(); world.reset(); player.reset(); fx.reset(); danger = 0; checker.reset(); hud.reset(); term.close();
  sanity.reset(); deniedAt = 0; state = 'ready'; audio.start(); lock();
}
function end(kind, why = '') {
  if (state !== 'dying' && state !== 'leaving') return;
  state = kind; audio.quiet(); showScreen(kind); controls.unlock();
  if (kind === 'win') {
    endText = () => {
      const name = hero().name; $('win-title').textContent = saved ? 'Merge successful.' : '100% Passed.'; $('win-lead').textContent = t(saved ? 'win.friend' : 'win.lead', { name });
      $('win-time').textContent = t('win.time', { time: fmt(time) }) + (saved ? '' : ' ' + t(known ? 'win.left' : 'win.hint', { name, n: traces, need: NEED }));
    };
  } else endText = () => { $('lose-why').textContent = t(why); };
  endText();
  $(kind).querySelector('button').focus();
}
function die(why) { if (state !== 'play') return; term.close(); state = 'dying'; endT = 0; hud.scan(0); deathWhy = why; audio.quiet(); hud.segfault(false); hud.glitch(); }
let deathWhy = '', byMonster = false, danger = 0;

function gainCheck(i) {
  checks++; if (checks === 3) startFinal(); bus.emit(EV.CHECK_FOUND, i); if (checks < 3) { world.live.haunt(checks); audio.screens(); sanity.shock(.12); } hud.message(checks < 3 ? t('msg.check', { n: checks }) : t('msg.final'), checks < 3 ? 4 : 6);
}
// --- Son qaçış: siren, qırmızı işıqlar, Checker iz üstündə
function startFinal() {
  final = true; lights.alarm = true; audio.siren(true); audio.screens(); world.live.haunt(3); player.stamina = 100; player.exhausted = false; player.rush = true; sanity.shock(.2);
  checker.startHunt(player, EXIT); setTimeout(() => final && hud.segfault(false), 2200);
}

// --- Dostların izləri və xilas
function readTrace(i) {
  i.used = true; traces++; audio.click(); let s = FRIENDS[i.friend][lang()]; const name = hero().name;
  if (traces === NEED) { known = true; s += ' ' + t('msg.reveal', { name, door: plan.rescue.door }); } else if (traces < NEED) s += ' ' + t('msg.traces', { n: traces, need: NEED });
  hud.message(s, traces === NEED ? 10 : 7);
}
function openRescue(i) {
  const d = i.name; term.open({
    title: d, log: [`$ ls -l ${d}`, `---------- 1 root holberton 0 Dec 30 23:56 ${d}`, t('task.help', { name: hero().name })], task: t('task.door', { door: d }), cmd: CFG.arrow && `chmod +x ${d}`, hint: `chmod +_ ${d}`,
    ok: (c) => new RegExp(`^(sudo )?chmod (([ua]|ug|ugo)?\\+(x|rx|rwx)|0?7[0-7][0-7]) (\\./)?${d}$`).test(c.trim().replace(/\s+/g, ' ')),
    onOk() { saved = i.off = true; world.gates[i.id].userData.leaf.visible = false; audio.creak(i.x, i.z); companion.join(intro.friends[plan.rescue.friend], i.x, i.z - .4); noise(CFG.noise.sprint, 'door'); hud.message(t('msg.saved', { name: hero().name }), 5); },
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
  if (caught) { heard = 0; if (checker.inspect(player.desk)) hud.message(t('msg.breath'), 3); }
}

function goals() {
  if (final) return [{ text: t('goal.run'), at: EXIT }];
  const rows = !read ? [{ text: t('goal.readme'), at: CLUE }, { text: t('goal.checks', { n: checks }) }]
    : [...world.items.filter(i => i.type === 'check').map((i, k) => ({ text: t('goal.check', { room: roomName(plan.checks[k].room) }), done: i.used, at: i })), { text: t('goal.terminal', { room: roomName(plan.terminal.room) }), done: solved, at: plan.terminal }, { text: t('goal.exit') }];
  if (known) rows.push({ text: t('goal.rescue', { name: hero().name, door: plan.rescue.door }), done: saved, extra: true }); else rows.push({ text: t('goal.traces', { n: traces, need: NEED }), extra: true });
  return rows;
}
// Hər ipucu bir dəfə, lazım olan anda çıxır və başqa mesajı örtmür
function tip(key, sec, now) { if (tips.has(key) || (!now && hud.msgT > 0)) return; tips.add(key); hud.message(t(key), sec); }
// --- Divar kamerası
bus.on(EV.CHECKER_WARP, (out) => audio.warp(out));
function watchPods(dt) {
  const hit = pods.update(dt, player, !final && !chased && !checker.warp); hud.scan(pods.scan); if (pods.close && !final && !chased) tip('tip.pod', 5);
  if (!hit) return; const how = checker.summon(player); audio.podAlert(hit.x, hit.z); sanity.shock(.12); if (how) hud.message(t('msg.' + how), 4);
}
const noise = (radius, source) => bus.emit(EV.NOISE_MADE, { x: player.pos.x, z: player.pos.z, radius, source });
bus.on(EV.PLAYER_SPOTTED, () => { hud.segfault(true); chased = true; });
bus.on(EV.PLAYER_LOST, () => { chased = false; hud.segfault(false); hud.message(t('msg.lost'), 3); });
bus.on(EV.PLAYER_CAUGHT, () => { byMonster = true; die('lose.caught'); });

// --- Kilidli qapı: E ilə və ya qaçaraq çırpılanda
let deniedAt = 0;
function denied(i) {
  const now = performance.now(); if (now - deniedAt < 1200) return; deniedAt = now;
  audio.denied(); hud.denied(); sanity.shock(CFG.sanity.denied); noise(CFG.noise.door, 'door');
}
const lockedDoors = world.items.filter(i => i.type === 'locked');
function bumpDoors() {
  if (!player.sprinting) return; const p = player.pos;
  for (const i of lockedDoors) { const dx = i.x - p.x, dz = i.z - p.z; if (Math.abs(dx) < i.w / 2 + .34 && Math.abs(dz) < i.d / 2 + .34 && (i.w > i.d ? dz * player.dir.z > 0 && Math.abs(player.dir.z) > .5 : dx * player.dir.x > 0 && Math.abs(player.dir.x) > .5)) return denied(i); }
}

// --- Qarşılıqlı əlaqə
const fwd = new THREE.Vector3();
function findTarget() {
  if (player.hidden) return { type: 'unhide', label: 'do.unhide' };
  return interactor.pick(player);
}
function interact() {
  target = findTarget(); // düymə anındakı hədəf, əvvəlki kadrınkı yox
  if (target?.type === 'terminal' || target?.type === 'exit') hud.message('', 0);
  const i = target; if (!i) return;
  if (i.type === 'unhide') return player.unhide();
  if (i.type === 'trace') return readTrace(i);
  if (i.type === 'hide') { player.hide(i); const n = checker.noteHide(i); return n >= CFG.checker.learnAt ? hud.message(t('msg.known'), 4) : n === CFG.checker.learnAt - 1 ? hud.message(t('msg.habit'), 4) : tip('tip.breath', 6, true); }
  if (i.type === 'check') { i.used = true; i.mesh.visible = false; return gainCheck(i); }
  if (i.type === 'locked') return known && !saved && i.id === plan.rescue.door ? openRescue(i) : denied(i);
  if (i.type === 'coffee') { i.used = true; i.mesh.visible = false; player.drink(); return hud.message(t('msg.coffee'), 2.5); }
  if (i.type === 'clue') { audio.click(); read = true; objectives.reset(); return hud.message(t('msg.readme', { rooms: plan.checks.map(c => roomName(c.room)).join(', '), terminal: roomName(plan.terminal.room) }), 10); }
  if (i.type === 'terminal') {
    if (solved) return hud.message(t('msg.done'), 2.5);
    return term.open({
      title: plan.terminal.room, log: stage.log, task: t(stage.task), cmd: CFG.arrow && stage.accepts[0], hint: stage.hint, ok: stage.ok,
      onOk() { solved = true; i.used = true; gainCheck(i); noise(CFG.noise.puzzle, 'server'); setTimeout(() => state === 'play' && !final && hud.message(t('msg.signal'), 5), 900); },
      onWrong() { noise(CFG.noise.wrong, 'terminal'); },
    });
  }
  if (i.type === 'exit') {
    if (checks < 3) { audio.click(); return hud.message(t('msg.reject', { n: 3 - checks }), 3.5); }
    return term.open({
      title: 'main-exit', log: ['$ git status', "On branch main. Your branch is ahead of 'origin/main' by 3 checks."], task: t('task.push'), cmd: CFG.arrow && 'git push origin main', hint: 'git ____ origin main', ok: isPush,
      onOk() { state = 'leaving'; endT = 0; final = false; audio.quiet(); audio.win(); audio.creak(22, 33); hud.segfault(false); },
      onWrong() { noise(CFG.noise.wrong, 'terminal'); },
    });
  }
}

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyM' && state !== 'menu') hud.message(t(audio.mute() ? 'msg.mute' : 'msg.unmute'), 1.5);
  if (state === 'intro' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); return skipIntro(); }
  if (dragLook && state === 'intro' && e.code === 'Escape') return pause();
  if (state !== 'play' || term.isOpen) return;
  if (dragLook && e.code === 'Escape') return pause();
  if (/^(Key[WASDEF]|Arrow|Space|Shift)/.test(e.code)) e.preventDefault();
  input.keys[e.code] = true;
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyF' && !player.hidden) player.toggleLight();
});
addEventListener('keyup', (e) => { input.keys[e.code] = false; });
addEventListener('blur', () => { input.keys = {}; if (dragLook) pause(); });
$('start').onclick = newGame; $('resume').onclick = lock;
document.querySelectorAll('.restart').forEach(b => { b.onclick = newGame; });

// --- Əsas dövr
const clock = new THREE.Clock(); let menuT = 0;
function step(dt) {
  const frozen = term.isOpen; time -= dt; player.update(dt, frozen);
  if (player.noise) noise(player.noise, 'step');
  breathing(dt); companion.update(dt, player); checker.slow = frozen; checker.atExit(frozen && final && Math.hypot(EXIT.x - player.pos.x, EXIT.z - player.pos.z) < 5, player); objectives.update(dt, goals(), player, camera.rotation.y);
  if (!saved && (knockT -= dt) <= 0) { // dost içəridən döyür
    const d = itemOf('locked', plan.rescue.door); knockT = 14 + Math.random() * 10; if (Math.hypot(d.x - player.pos.x, d.z - player.pos.z) < 13) for (const t of [0, .3, .6, 1.3]) sanity.queue.push({ kind: 'knock', x: d.x, z: d.z, in: t });
  }
  bumpDoors(); watchPods(dt); checker.update(dt, player); if (state !== 'play') return;
  if (time <= 0) { time = 0; byMonster = false; audio.scream(); return die('lose.time'); }
  if (time < 30 && Math.ceil(time) !== lastTick) { lastTick = Math.ceil(time); audio.tick(); }

  const d = Math.hypot(checker.pos.x - player.pos.x, checker.pos.z - player.pos.z); danger = Math.max(0, 1 - d / 9);
  audio.update(dt, camera, player.dir, player, checker, lights, nav);
  if (!final && !player.hidden && !frozen) { if (d < 10 && !chased) tip('tip.near', 5); else if (player.sprinting) tip('tip.run', 5); }
  sanity.update(dt, player, checker, lights, frozen);
  const r = roomAt(player.pos.x, player.pos.z); if (r && r.id !== room) { room = r.id; hud.room(roomName(r.id)); }
  target = term.isOpen ? null : findTarget();
  hud.update(dt, { time, checks, stamina: player.stamina, exhausted: player.exhausted, coffee: player.coffee, air: player.air, prompt: target?.label, danger: danger * .55, hidden: !!player.hidden });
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
      player.flash.intensity = 6;
      if (player.hidden) player.hidden = null;
      camera.getWorldDirection(fwd); look.copy(checker.model.headPos); mtx.lookAt(camera.position, look, UP); quat.setFromRotationMatrix(mtx); camera.quaternion.slerp(quat, 1 - Math.exp(-14 * dt));
      checker.want = checker.yaw = Math.atan2(player.pos.x - checker.pos.x, player.pos.z - checker.pos.z); checker.grab = true; checker.look = { x: camera.position.x, y: camera.position.y, z: camera.position.z }; checker.sync(dt, 0);
      camera.position.x += (Math.random() - .5) * .03; camera.position.y = 1.65 + (Math.random() - .5) * .03;
    }
    danger = byMonster ? 1.3 : 0; if (endT > 1.25) end('lose', deathWhy);
  } else if (state === 'leaving') {
    companion.update(dt, player); endT += dt; world.openDoors(Math.min(1, endT / 1.1)); term.close();
    look.set(22, 1.5, 36); mtx.lookAt(camera.position, look, UP); quat.setFromRotationMatrix(mtx); camera.quaternion.slerp(quat, 1 - Math.exp(-4 * dt));
    if (endT > .9) camera.position.lerp(look.set(22, 1.6, 34), 1 - Math.exp(-1.6 * dt)); player.flash.position.copy(camera.position);
    if (endT > 2.8) end('win');
  } else if (state === 'menu' || state === 'ready') { menuT += dt; camera.position.set(1.5 + Math.sin(menuT * .1) * .5, 1.7, 5.9); camera.rotation.set(-.05, -Math.PI / 2 + .12 + Math.sin(menuT * .16) * .12, 0); player.flash.intensity = 0; }
  if (state === 'play') intro.after(dt);
  if (state !== 'pause') {
    world.update(now); lights.update(dt, camera.position.x, camera.position.z, state === 'play' || state === 'intro' ? checker.pos : null);
    const el = CFG.time - time, mm = 55 + Math.floor(el / CFG.time * 5); world.clockTex.set(mm >= 60 ? '00:00' : `23:${mm}`);
    if (state === 'win' || state === 'lose' || state === 'menu') danger = 0;
    if (state !== 'intro') fx.update(dt, player, danger); post.update(dt, danger, state === 'play' ? sanity.value : 0); particles.update(dt, camera, player.flash, player.dir, innerHeight * ratio);
  }
}
function render() { renderer.info.reset(); fx.apply(); post.render(); fx.restore(); }

// Zəif kompüterlərdə əvvəl AO, sonra bloom, sonra ayırdetmə azalır
let acc = 0, frames = 0;
function adapt(dt) {
  if (state !== 'play' || document.hidden || dt > .2) { acc = frames = 0; return; }
  acc += dt; frames++; if (acc < 1.5) return; const fps = frames / acc; acc = frames = 0;
  if (fps > 55 || post.lower()) return; if (ratio > .6) { ratio = Math.max(.6, ratio * .82); resize(); }
}
renderer.setAnimationLoop(() => { const raw = clock.getDelta(); adapt(raw); 
  // Sürət yalnız dt-dən asılıdır; uzun kadr kiçik addımlara bölünür ki, divardan keçmə olmasın
  for (let left = Math.min(raw, .25); left > 1e-4; left -= .05) simulate(Math.min(left, .05), clock.elapsedTime);
  render();
});
$('start').disabled = false; $('start').dataset.t = 'menu.start'; $('start').textContent = t('menu.start'); showScreen('menu');

// ?debug: konsoldan yoxlama üçün
if (new URLSearchParams(location.search).has('debug')) window.game = { arrange, BASE_PLAN, nextPlan: makePlan, companion, objectives, pods, get plan() { return plan; }, get flags() { return { read, traces, known, saved, final }; }, sanity, mouse, player, checker, world, term, nav, renderer, scene, camera, lights, input, bus, audio, post, fx, intro, skipIntro, particles, simulate, render, interact: () => { target = findTarget(); interact(); }, get target() { return findTarget(); }, get state() { return state; }, get checks() { return checks; }, get stage() { return stage; }, set time(v) { time = v; }, get time() { return time; } };
