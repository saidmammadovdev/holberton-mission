// HUD və tam ekran pəncərələr (DOM).
import { t } from './i18n.js';
const $ = (id) => document.getElementById(id);
const show = (id, on) => { $(id).hidden = !on; };
export const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

export class Hud {
  constructor() { this.cache = {}; this.msgT = 0; this.roomT = 0; }
  set(id, v) { if (this.cache[id] !== v) { this.cache[id] = v; $(id).textContent = v; } }
  reset() { this.cache = {}; this.msgT = this.roomT = 0; this.message('', 0); this.segfault(false); $('danger').style.opacity = 0; $('glitch').hidden = true; clearTimeout(this.cardT); show('card', false); clearTimeout(this.denT); show('denied', false); this.scan(0); show('intro', false); show('room', false); }

  update(dt, s) {
    this.set('timer', fmt(s.time)); $('timer').classList.toggle('low', s.time <= 60);
    this.set('check-count', `${s.checks}/3`); document.querySelectorAll('#checks i').forEach((e, i) => e.classList.toggle('on', i < s.checks));
    const bar = $('stamina-fill'); bar.style.transform = `scaleX(${s.hidden ? s.air : s.coffee ? s.coffee / 5 : s.stamina / 100})`;
    const cls = s.hidden ? (s.air < .3 ? 'tired' : 'air') : s.coffee ? 'coffee' : s.exhausted ? 'tired' : ''; if (bar.className !== cls) bar.className = cls;
    this.set('stamina-label', t(s.hidden ? 'bar.breath' : s.coffee ? 'bar.coffee' : 'bar.stamina')); $('stamina').style.opacity = s.hidden || s.coffee || s.stamina < 99.5 ? 1 : .35;
    this.set('prompt', s.prompt ? t(s.prompt) : ''); show('prompt-wrap', !!s.prompt); $('cross').classList.toggle('hot', !!s.prompt);
    $('danger').style.opacity = s.danger.toFixed(2); $('hide-veil').style.opacity = s.hidden ? 1 : 0;
    if (this.msgT > 0 && (this.msgT -= dt) <= 0) $('message').classList.remove('in');
    if (this.roomT > 0 && (this.roomT -= dt) <= 0) show('room', false);
  }
  message(s, sec = 4) { const m = $('message'); if (s) m.textContent = s; m.classList.toggle('in', !!s); this.msgT = sec; }
  room(n) { $('room').textContent = n; show('room', true); this.roomT = 2.2; }
  segfault(on) { show('segfault', on); }
  // Kameranın skanı: 0 olanda gizlənir
  scan(k) { show('scan', k > .02); $('scan-fill').style.transform = `scaleX(${k.toFixed(2)})`; }
  glitch() { $('glitch').hidden = false; }
  intro(on) { show('intro', on); show('hud', !on); }
  caption(s, loud) { const c = $('caption'); if (c.textContent !== s) { c.textContent = s; c.className = loud ? 'loud' : ''; } }
  denied() { const d = $('denied'); d.hidden = true; void d.offsetWidth; d.hidden = false; clearTimeout(this.denT); this.denT = setTimeout(() => { d.hidden = true; }, 1500); }
  card() { const c = $('card'); c.hidden = true; void c.offsetWidth; c.hidden = false; clearTimeout(this.cardT); this.cardT = setTimeout(() => { c.hidden = true; }, 3400); }
  screen(name) { for (const s of ['menu', 'pause', 'win', 'lose']) show(s, s === name); show('hud', !name || name === 'pause'); }
}
