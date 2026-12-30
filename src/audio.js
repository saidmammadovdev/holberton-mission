// Bütün səslər WebAudio ilə sintez olunur, fayl lazım deyil.
// 3D mənbələr: səs -> low-pass (divar arxasında boğuqlaşır) -> PannerNode (məsafə və istiqamət) -> çıxış.
import { EV } from './events.js';
import { STATE } from './config.js';
import { decodeAll } from './samples.js';

const OPEN = 18000, MUFFLED = 420;

export class Audio {
  constructor(bus) {
    this.muted = false; this.vol = 1; this.termAt = [43.2, 1.1, 9.6]; this.beat = 0; this.tickT = 0; this.lungT = 0; this.occT = 0; this.near = [null, null]; this.buf = {}; this.creakAt = 0;
    bus.on(EV.NOISE_MADE, (n) => { if (n.source === 'terminal') this.error(); if (n.source === 'server') this.alarm(); });
    bus.on(EV.PLAYER_SPOTTED, () => this.sting()); bus.on(EV.PLAYER_LOST, () => this.lost()); bus.on(EV.PLAYER_CAUGHT, () => this.scream());
    bus.on(EV.CHECKER_ALERT, (e) => this.alert(e.strength)); bus.on(EV.CHECKER_ENTERED, () => this.creak()); bus.on(EV.CHECKER_STEP, () => this.monsterStep()); bus.on(EV.CHECK_FOUND, () => this.pickup());
    bus.on(EV.LAMP_FLICKER, (l) => { const i = this.near.indexOf(l); if (this.ctx && i >= 0) this.noise(5200, .05, .5, 'highpass', 1, this.lamps[i].in); });
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .8 * this.vol;
    this.out.connect(c.createDynamicsCompressor()).connect(c.destination);
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const fan = this.loop(170, 'lowpass', 1, .14, this.out); this.osc(50, 'sine', .03, this.out); this.osc(38, 'sine', .035, this.out); // ventilyasiya fonu

    this.monster = this.emitter(1.6, 1.3); // canavar: statik xışıltı, xırıltı və addımlar eyni nöqtədən
    this.static = this.loop(1000, 'bandpass', 3, .22, this.monster.in); this.growl = this.osc(41, 'sawtooth', .16, this.monster.in);
    // Neon vızıltısı: iki ən yaxın yanan lampa (100 Hz + harmonikalar)
    this.lamps = [0, 1].map(() => { const e = this.emitter(.7, 1.8); e.hum = c.createGain(); e.hum.gain.value = 0; e.hum.connect(e.in); this.osc(100, 'sawtooth', .1, e.hum); this.osc(200, 'square', .03, e.hum); this.loop(4200, 'bandpass', 6, .09, e.hum); return e; });
    this.server = this.emitter(2, 1.5); this.place(this.server, 37.5, 1.2, 4.3); this.loop(620, 'bandpass', .7, .5, this.server.in); this.osc(118, 'triangle', .12, this.server.in);
    this.term = this.emitter(3, .8); this.place(this.term, ...this.termAt);
    this.vend = this.emitter(1, 2); this.place(this.vend, 19.6, 1, 12.6); this.osc(60, 'sawtooth', .1, this.vend.in); this.osc(121, 'sine', .12, this.vend.in);
    this.crowd = this.emitter(1.5, 1.2); this.hinge = this.emitter(2.2, 1.1); // cırıldayan qapı
    // Fayllar hazır olduqca sintezin yerini tutur
    decodeAll(c, (name, b) => {
      this.buf[name] = b;
      if (name === 'ambience_hum') { this.sampleLoop(b, .1); fan.setTargetAtTime(.05, c.currentTime, .5); }
      if (name === 'heartbeat') this.heart = this.sampleLoop(b, 0);
    });
    // Siren: LFO tonu qaldırıb-endirir
    this.wail = c.createGain(); this.wail.gain.value = 0; { const o = c.createOscillator(), l = c.createOscillator(), a = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 520; l.frequency.value = .37; a.gain.value = 190; f.type = 'lowpass'; f.frequency.value = 1300; l.connect(a).connect(o.frequency); o.connect(f).connect(this.wail).connect(this.out); o.start(); l.start(); }
    this.pod = this.emitter(2.4, 1); // divar kamerasının siqnalı
    this.toy = this.emitter(3, 1); // atılan ördək
    this.ghost = this.emitter(1.7, 1.2); // yalançı səslər
    this.voice = this.emitter(3.2, .85); this.voice.cut = 1500; // qışqıran dost: divar arxasından da sözlər seçilir
    this.ring = c.createGain(); this.ring.gain.value = 0; this.ring.connect(this.out); this.osc(6350, 'sine', .6, this.ring); this.osc(6388, 'sine', .4, this.ring); // qulaq cingiltisi
    this.spots = [this.ghost, this.monster, ...this.lamps, this.server, this.term, this.vend, this.hinge, this.crowd, this.toy, this.voice];
  }
  sampleLoop(buf, vol) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; g.gain.value = vol; s.connect(g).connect(this.out); s.start(); return { rate: s.playbackRate, gain: g.gain }; }
  // Fayl varsa çalır və true qaytarır; yoxdursa çağıran tərəf sintez edir
  play(name, vol = 1, rate = 1, dest = this.out) {
    const b = this.buf[name], c = this.ctx; if (!c) return true; if (!b) return false;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(dest); s.start(); return true;
  }

  // --- Qurucu hissələr
  emitter(ref, rolloff) {
    const c = this.ctx, e = { in: c.createGain(), lp: c.createBiquadFilter(), wall: c.createGain(), pan: c.createPanner(), x: 0, z: 0, blocked: false };
    e.lp.type = 'lowpass'; e.lp.frequency.value = OPEN; e.pan.panningModel = 'HRTF'; e.pan.distanceModel = 'inverse'; e.pan.refDistance = ref; e.pan.rolloffFactor = rolloff; e.pan.maxDistance = 60;
    e.in.connect(e.lp).connect(e.wall).connect(e.pan).connect(this.out); return e;
  }
  place(e, x, y, z) { e.x = x; e.z = z; const p = e.pan; if (p.positionX) { const t = this.ctx.currentTime; p.positionX.setTargetAtTime(x, t, .03); p.positionY.setTargetAtTime(y, t, .03); p.positionZ.setTargetAtTime(z, t, .03); } else p.setPosition(x, y, z); }
  occlude(e, blocked) {
    if (e.blocked === blocked) return; e.blocked = blocked; const t = this.ctx.currentTime;
    e.lp.frequency.setTargetAtTime(blocked ? e.cut || MUFFLED : OPEN, t, .09); e.wall.gain.setTargetAtTime(blocked ? .7 : 1, t, .09);
  }
  osc(freq, type, vol, dest) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq; g.gain.value = vol; o.connect(g).connect(dest); o.start(); return g.gain; }
  loop(freq, type, q, vol, dest) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f).connect(g).connect(dest); s.start(0, Math.random()); return g.gain; }

  // Hər kadr çağırılır; bahalı hissələr 20 Hz və 8 Hz ilə işləyir
  update(dt, cam, dir, player, checker, lights, nav) {
    if (!this.ctx) return; const c = this.ctx, d = Math.hypot(checker.pos.x - player.pos.x, checker.pos.z - player.pos.z), chase = checker.state === STATE.CHASE;
    if ((this.tickT -= dt) <= 0) {
      this.tickT = .05; const t = c.currentTime, l = c.listener, p = cam.position;
      if (l.positionX) { l.positionX.setTargetAtTime(p.x, t, .02); l.positionY.setTargetAtTime(p.y, t, .02); l.positionZ.setTargetAtTime(p.z, t, .02); l.forwardX.setTargetAtTime(dir.x, t, .02); l.forwardY.setTargetAtTime(dir.y, t, .02); l.forwardZ.setTargetAtTime(dir.z, t, .02); }
      else { l.setPosition(p.x, p.y, p.z); l.setOrientation(dir.x, dir.y, dir.z, 0, 1, 0); }
      this.place(this.monster, checker.pos.x, 1.7, checker.pos.z); const hush = checker.silent ? .04 : 1; this.growl.setTargetAtTime((chase ? .55 : .16) * hush, t, .25); this.static.setTargetAtTime((chase ? .4 : .22) * hush, t, .25);
      this.lamps.forEach((e, i) => e.hum.gain.setTargetAtTime(this.near[i] ? this.near[i].on : 0, t, .012));
    }
    if ((this.occT -= dt) <= 0) {
      this.occT = .12; this.pickLamps(lights.tubes, player.pos);
      for (const e of this.spots) this.occlude(e, !nav.clear(player.pos.x, player.pos.z, e.x, e.z));
    }
    // Ürək döyüntüsü: yaxınlaşdıqca həm tezləşir, həm güclənir
    const k = d < 14 || chase ? Math.max(chase ? .55 : 0, 1 - d / 14) : 0;
    if (this.heart) { const t = c.currentTime; this.heart.gain.setTargetAtTime(k ? .12 + k * .85 : 0, t, .2); this.heart.rate.setTargetAtTime(.95 + k * 1.25, t, .3); }
    else if (k && (this.beat -= dt) <= 0) { this.beat = 1.15 - k * .75; this.tone(58, .13, .1 + k * .4, 'sine', 36); this.tone(50, .14, .08 + k * .3, 'sine', 32, .15); }
  }
  pickLamps(tubes, p) {
    let a = null, b = null, da = 90, db = 90;
    for (const l of tubes) { if (l.mode === 'dead') continue; const d = (l.x - p.x) ** 2 + (l.z - p.z) ** 2; if (d < da) { b = a; db = da; a = l; da = d; } else if (d < db) { b = l; db = d; } }
    if (this.near[1] === a || this.near[0] === b) { const t = a; a = b; b = t; } // mənbələr yerini boş yerə dəyişməsin
    if (a !== this.near[0]) { this.near[0] = a; if (a) this.place(this.lamps[0], a.x, a.y, a.z); }
    if (b !== this.near[1]) { this.near[1] = b; if (b) this.place(this.lamps[1], b.x, b.y, b.z); }
  }

  mute() { this.muted = !this.muted; if (this.ctx) this.out.gain.setTargetAtTime(this.muted ? 0 : .8 * this.vol, this.ctx.currentTime, .02); return this.muted; }
  suspend() { this.ctx?.suspend(); }
  quiet() { if (!this.ctx) return; const t = this.ctx.currentTime; this.heart?.gain.setTargetAtTime(0, t, .1); this.ring.gain.setTargetAtTime(0, t, .1); this.siren(false); this.static.setTargetAtTime(0, t, .1); this.growl.setTargetAtTime(0, t, .1); for (const e of this.lamps) e.hum.gain.setTargetAtTime(0, t, .1); }

  // --- Birdəfəlik səslər
  tone(freq, dur, vol = .2, type = 'sine', to = freq, delay = 0, dest = this.out) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .02);
  }
  noise(freq, dur, vol = .2, type = 'lowpass', q = 1, dest = this.out) {
    const c = this.ctx; if (!c) return; const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * 1.5, dur + .02);
  }
  step(v) { if (this.play('footstep_player', .75 * v, .92 + Math.random() * .16)) return; this.noise(260 + Math.random() * 120, .13, .42 * v); this.tone(75, .08, .16 * v, 'sine', 45); }
  monsterStep() { if (!this.ctx) return; const to = this.monster.in; if (this.play('checker_step', 1.9, .86 + Math.random() * .12, to)) return; this.noise(190, .2, 2.4, 'lowpass', 1, to); this.tone(64, .16, 1.5, 'sine', 34, 0, to); this.noise(2600, .04, .5, 'bandpass', 3, to); }
  flashlight() { if (!this.play('flashlight_click', .7)) this.click(); }
  // x, z verilməsə canavarın yanındakı qapı; ard-arda cırıldamasın deyə 5 san fasilə
  creak(x = this.monster?.x, z = this.monster?.z) {
    const c = this.ctx; if (!c || (this.creakAt && c.currentTime - this.creakAt < 5)) return; this.creakAt = c.currentTime; this.place(this.hinge, x, 1.4, z); const to = this.hinge.in;
    if (this.play('door_creak', 1.1, .88 + Math.random() * .2, to)) return; for (let i = 0; i < 9; i++) this.tone(240 + Math.random() * 190, .16, .16, 'sawtooth', 200 + Math.random() * 260, i * .11, to);
  }
  crowdStep(x, z) { if (!this.ctx) return; this.place(this.crowd, x, .2, z); if (!this.play('footstep_player', 1, .85 + Math.random() * .35, this.crowd.in)) this.noise(300, .12, .6, 'lowpass', 1, this.crowd.in); }
  powerDown() { this.tone(210, 1.3, .28, 'sawtooth', 24); this.tone(70, .5, .6, 'sine', 30); this.noise(900, .12, .6); this.noise(3200, .5, .1, 'bandpass', 2); }
  chairs() { for (let i = 0; i < 4; i++) setTimeout(() => { this.noise(380 + i * 130, .35, .4, 'bandpass', 1.6); this.tone(95, .1, .3, 'sine', 50); }, i * 95); }
  // Stress: cingilti və nəfəs. Hər kadr çağırılır
  volume(v) { this.vol = v; if (this.ctx && !this.muted) this.out.gain.setTargetAtTime(.8 * v, this.ctx.currentTime, .02); }
  moveTerminal(x, y, z) { this.termAt = [x, y, z]; if (this.ctx) this.place(this.term, x, y, z); }
  siren(on) { if (this.ctx) this.wail.gain.setTargetAtTime(on ? .1 : 0, this.ctx.currentTime, .25); }
  scanBeep(x, z, k) { if (!this.ctx) return; this.place(this.pod, x, 2.3, z); this.tone(1150 + k * 900, .07, .3, 'square', 1150 + k * 900, 0, this.pod.in); }
  podAlert(x, z) { if (!this.ctx) return; this.place(this.pod, x, 2.3, z); for (let i = 0; i < 4; i++) { this.tone(1760, .11, .4, 'square', 1740, i * .24, this.pod.in); this.tone(1175, .11, .4, 'square', 1160, .12 + i * .24, this.pod.in); } this.tone(70, .9, .4, 'sine', 38); }
  // Teleport: rəqəmsal cırıltı canavarın yerindən gəlir
  warp(out) { if (!this.ctx) return; const d = this.monster.in; for (let i = 0; i < 6; i++) this.tone(200 + Math.random() * 2400, .05, .3, 'square', 90, i * .06, d); this.tone(out ? 900 : 60, .45, .6, 'sawtooth', out ? 50 : 700, 0, d); this.noise(2600, .4, .7, 'bandpass', 1.5, d); }
  // Açılış səhnəsi: bıçağın havanı yarması, boğuq zərbə və paslı porşenin qaldırması, Checker-in yerindən gəlir
  swing() { if (!this.ctx) return; const d = this.monster.in; this.noise(1500, .24, 1.6, 'bandpass', 1.4, d); this.tone(620, .22, .25, 'triangle', 150, 0, d); }
  blow() { if (!this.ctx) return; const d = this.monster.in; this.noise(230, .3, 3, 'lowpass', 1, d); this.tone(82, .5, .7, 'sine', 26); this.tone(1900, .5, .12, 'triangle', 1400, .02, d); this.play('jumpscare', .3, .7); }
  hoist() { if (!this.ctx) return; const d = this.monster.in; for (let i = 0; i < 7; i++) this.tone(170 + i * 16, .09, .5, 'sawtooth', 110 + i * 14, i * .1, d); this.noise(700, .8, .5, 'bandpass', 3, d); this.tone(44, 1.1, .4, 'sine', 58); }
  // "Kömək edin!!!": formant sintezi. Hər hissə: [müddət, F1, F2, F3, səs, ton, partlayış]. fake: Checker-in təqlidi, səs pillələnir və rəqəmsal cızıldayır
  cry(x, z, fake, pitch = 1, lang = 'en') {
    if (!this.ctx) return; const c = this.ctx, e = this.voice, t0 = c.currentTime + .06; this.place(e, x, 1.5, z);
    const say = lang === 'az' ? [[.05, 450, 1500, 2350, 0, 300, 1], [.2, 450, 1550, 2350, 1, 330], [.07, 260, 1050, 2200, .4, 350], [.2, 760, 1650, 2500, 1, 400], [.09, 600, 1800, 2500, 0, 400, 1], [.2, 520, 1950, 2650, 1, 450], [.05, 300, 1900, 2600, .15, 440, 1], [.62, 330, 2300, 3000, 1, 470], [.24, 260, 1500, 2500, .35, 340]]
      : [[.08, 550, 1800, 2500, .12, 320, 1], [.24, 560, 1850, 2550, 1, 390], [.1, 380, 1050, 2600, .6, 400], [.08, 300, 900, 2300, 0, 400, 1], [.08, 260, 1050, 2200, .4, 400], [.75, 320, 2300, 3000, 1, 460]];
    const o = c.createOscillator(), vib = c.createOscillator(), depth = c.createGain(), amp = c.createGain(), mix = c.createGain(), air = c.createBufferSource(), airG = c.createGain(), out = c.createGain(); out.gain.value = 2.1; o.type = 'sawtooth'; vib.frequency.value = 6.3; depth.gain.value = 11; vib.connect(depth).connect(o.frequency); air.buffer = this.noiseBuf; air.loop = true; airG.gain.value = .16; o.connect(amp); air.connect(airG).connect(amp); amp.gain.setValueAtTime(0, t0);
    const F = [1, .75, .4].map((v, i) => { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = 6 + i * 3; g.gain.value = v; amp.connect(f).connect(g).connect(mix); return f; }); let t = t0;
    for (const [d, a, b, k, v, p, pop] of say) { [a, b, k].forEach((h, i) => F[i].frequency.setTargetAtTime(h * (pitch > 1 ? 1.1 : 1), t, .022)); o.frequency.setTargetAtTime(p * pitch * (.98 + Math.random() * .04), t, .04); amp.gain.setTargetAtTime(v, t, v ? .025 : .012); if (pop) this.burst(t, b, e.in); t += d; }
    amp.gain.setTargetAtTime(0, t, .06); const end = t + .4;
    if (fake) { const s = c.createWaveShaper(), n = 7; s.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.round((i / 511.5 - 1) * n) / n); mix.connect(s).connect(out); for (const at of [.02, .46, .9, 1.32, 1.68]) for (let i = 0; i < 3; i++) this.tone(900 + Math.random() * 1500, .022, .32, 'square', 300, .06 + at + i * .03, e.in); } else mix.connect(out);
    out.connect(e.in); for (const n of [o, vib, air]) { n.start(t0); n.stop(end); }
  }
  burst(t, freq, dest) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.5; g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); s.connect(f).connect(g).connect(dest); s.start(t, Math.random(), .06); }
  vanish(x, z) { if (!this.ctx) return; const e = this.ghost; this.place(e, x, 1.2, z); this.noise(700, .5, .9, 'bandpass', 1.2, e.in); this.tone(190, .7, .5, 'sine', 48, 0, e.in); }
  buzz() { for (const d of [0, .32]) this.tone(150, .2, .22, 'square', 148, d); } // telefon titrəyir
  fall() { this.noise(210, .22, .9); this.tone(72, .25, .7, 'sine', 34); this.rustle(); }
  dawn() { [262, 330, 392, 523, 659, 784].forEach((f, i) => this.tone(f, 1.9, .1, 'triangle', f, i * .24)); } // gizli sonluq
  camsOff() { for (let i = 0; i < 4; i++) this.tone(1300 - i * 260, .12, .22, 'square', 1200 - i * 270, i * .11); this.tone(120, .7, .3, 'sine', 40, .4); }
  unlock(x, z) { this.tone(1500, .08, .25, 'square'); this.tone(2000, .12, .25, 'square', 2000, .11); this.creak(x, z); }
  zap() { this.noise(3800, .4, .6, 'highpass'); this.noise(900, .16, .7, 'bandpass', 1.2); for (let i = 0; i < 9; i++) this.tone(110 + Math.random() * 90, .035, .3, 'square', 60, i * .04); }
  squeak(x, y, z) { if (!this.ctx) return; this.place(this.toy, x, y, z); const d = this.toy.in; for (let i = 0; i < 3; i++) { this.tone(820, .1, .8, 'triangle', 1500, i * .3, d); this.tone(1450, .13, .7, 'triangle', 700, i * .3 + .1, d); } }
  exhale(v) { if (!this.ctx) return; this.sigh(620, .3 + v, .1 + v * .7, 0); if (v > .3) this.sigh(1100, .45, .3, .75); }
  stress(dt, v, holding) {
    if (!this.ctx) return; const k = Math.max(0, (v - .2) / .8); this.ring.gain.setTargetAtTime(k * k * .03, this.ctx.currentTime, .4);
    if (holding) this.lungT = .7; else if (k > .08 && (this.lungT -= dt) <= 0) { const T = 3.3 - k * 1.8; this.lungT = T; this.sigh(1050, T * .34, .05 + k * .13, 0); this.sigh(560, T * .42, .07 + k * .2, T * .45); }
  }
  sigh(freq, dur, vol, delay) {
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(freq * .8, t); f.frequency.linearRampToValueAtTime(freq * 1.15, t + dur * .5); f.frequency.linearRampToValueAtTime(freq * .7, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .4); g.gain.linearRampToValueAtTime(0, t + dur); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * .3, dur + .02);
  }
  ghostSound(kind, x, z) {
    if (!this.ctx) return; const e = this.ghost; this.place(e, x, kind === 'step' ? .2 : 1.2, z);
    if (kind === 'step') { if (!this.play('footstep_player', 1.3, .78 + Math.random() * .1, e.in)) this.noise(240, .14, .9, 'lowpass', 1, e.in); }
    else if (kind === 'knock') { this.tone(125, .12, 1.3, 'sine', 70, 0, e.in); this.noise(520, .07, 1.1, 'lowpass', 1, e.in); }
    else { this.noise(1700 + Math.random() * 1500, .03, .9, 'bandpass', 2, e.in); this.noise(320, .035, .5, 'lowpass', 1, e.in); }
  }
  denied() { for (const d of [0, .11, .2]) setTimeout(() => { this.noise(900, .06, .5, 'bandpass', 2); this.tone(140, .06, .35, 'square', 80); }, d * 1000); if (!this.play('keyboard_error', .5, 1.35)) this.tone(220, .22, .2, 'square', 110); }
  screens() { this.tone(1400, .5, .1, 'square', 60); this.noise(3000, .45, .16, 'bandpass', 3); this.tone(48, 1.1, .45, 'sine', 30, .4); }
  click() { this.noise(2600, .03, .25, 'highpass'); }
  key() { this.noise(1800 + Math.random() * 1400, .03, .16, 'bandpass', 2); this.noise(320, .035, .1); }
  rustle() { this.noise(700, .3, .22, 'bandpass', .8); }
  sip() { this.noise(1300, .35, .14, 'bandpass', 4); [330, 440, 660].forEach((f, i) => this.tone(f, .16, .09, 'triangle', f, .2 + i * .07)); }
  breath() { this.noise(520, .7, .2, 'bandpass', 1.2); }
  pickup() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .22, .13, 'triangle', f, i * .08)); }
  error() { if (!this.play('keyboard_error', .6)) this.tone(196, .3, .22, 'square', 98); this.alarm(4); }
  alarm(n = 9) { if (!this.ctx) return; for (let i = 0; i < n; i++) { this.tone(880, .16, .3, 'square', 860, .3 + i * .34, this.term.in); this.tone(622, .16, .3, 'square', 600, .47 + i * .34, this.term.in); } }
  alert(v) { this.tone(110, .9, .16 * v, 'sawtooth', 62); this.noise(420, .7, .14 * v, 'bandpass', 5); }
  sting() { if (this.play('jumpscare', .5, 1.12)) return; for (const f of [92, 98, 139, 147]) this.tone(f, 1.5, .15, 'sawtooth', f * .72); this.tone(1900, .7, .1, 'square', 210); this.noise(2400, .6, .28, 'bandpass', .7); }
  scream() { if (this.play('jumpscare', .95, .9)) { this.tone(55, 1.4, .5, 'sine', 28); return; } for (const f of [311, 330, 622, 659, 933]) this.tone(f, 1.3, .16, 'sawtooth', f * .45); this.noise(1500, 1.2, .5, 'bandpass', .5); this.tone(55, 1.4, .5, 'sine', 28); }
  lost() { this.tone(180, 1.1, .1, 'sawtooth', 70); }
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, .7, .13, 'triangle', f, i * .13)); }
  tick() { this.tone(1250, .035, .07, 'square'); }
}
