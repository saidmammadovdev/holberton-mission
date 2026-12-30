// Çətinlik və ayarlar. Brauzerdə yadda qalır.
import { CFG } from './config.js';
import { TEXT, t, lang, setLang } from './i18n.js';

export const LEVELS = {
  easy: { torch: 160, map: true, stun: 7, pods: 4, scan: 2.3, jump: .15, time: 420, chase: 3.75, hunt: 3.5, type: 16, view: .8, learnAt: 4, ambush: .1, breath: 9, stress: .7, arrow: true },
  normal: { torch: 110, map: true, stun: 5, pods: 5, scan: 1.7, jump: .35, time: 300, chase: 4.15, hunt: 3.85, type: 11, view: 1, learnAt: 3, ambush: .22, breath: 7, stress: 1, arrow: true },
  nightmare: { torch: 80, map: false, stun: 3.5, pods: 8, scan: 1, jump: .6, time: 240, chase: 4.45, hunt: 4.2, type: 7.5, view: 1.2, learnAt: 2, ambush: .4, breath: 5, stress: 1.4, arrow: false },
};
const KEY = 'holberton-mission', view = [CFG.checker.viewLit, CFG.checker.viewDark];
export const settings = { level: 'normal', sens: 1, bright: 1, volume: 1, lang: '', name: '' }; // lang boşdursa, dil brauzerdən götürülür
try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; if (LEVELS[s.level]) settings.level = s.level; if (s.lang in TEXT) settings.lang = s.lang; if (typeof s.name === 'string') settings.name = s.name.slice(0, 12); for (const [k, a, b] of [['sens', .2, 3], ['bright', .5, 2.5], ['volume', 0, 1.25]]) if (Number.isFinite(s[k])) settings[k] = Math.max(a, Math.min(b, s[k])); } catch { /* yaddaş bağlıdır */ }
setLang(settings.lang);

export function applyLevel(level = settings.level) {
  const L = LEVELS[level] || LEVELS.normal, C = CFG.checker; CFG.time = L.time; CFG.player.breath = L.breath; CFG.sanity.rate = L.stress; CFG.arrow = L.arrow; CFG.map = L.map; CFG.player.torch = L.torch; Object.assign(CFG.gear.gun, { stun: L.stun, stunHunt: L.stun / 2 }); Object.assign(CFG.pod, { count: L.pods, time: L.scan, jump: L.jump });
  Object.assign(C, { chase: L.chase, hunt: L.hunt, typeTime: L.type, learnAt: L.learnAt, ambush: L.ambush, viewLit: view[0] * L.view, viewDark: view[1] * L.view });
}
// Eyni panel menyu, fasilə və son ekranlar arasında köçür
export function bindSettings(onChange, onLang) {
  const el = document.getElementById('settings'), save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* vacib deyil */ } onChange(); };
  const note = () => { document.getElementById('level-note').textContent = t('note.' + settings.level); }; note();
  for (const r of el.querySelectorAll('input[name=lang]')) { r.checked = r.value === lang(); r.onchange = () => { settings.lang = r.value; setLang(r.value); note(); save(); onLang(); }; }
  for (const r of el.querySelectorAll('input[name=level]')) { r.checked = r.value === settings.level; r.onchange = () => { settings.level = r.value; note(); save(); }; }
  el.onsubmit = (e) => e.preventDefault(); const who = el.querySelector('input[name=who]'); who.value = settings.name; who.oninput = () => { settings.name = who.value.trim(); save(); }; for (const k of ['keydown', 'keyup']) who.addEventListener(k, (e) => e.stopPropagation()); // hərflər oyunun düymələrinə düşməsin
  for (const i of el.querySelectorAll('input[type=range]')) { const o = i.nextElementSibling, show = () => { o.textContent = Math.round(i.value * 100) + '%'; }; i.value = settings[i.name]; show(); i.oninput = () => { settings[i.name] = +i.value; show(); save(); }; }
  onChange(); return (name) => { const s = document.querySelector(`#${name} .slot`); if (s) s.append(el); };
}
