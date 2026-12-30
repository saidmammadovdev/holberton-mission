// Prosedural teksturalar. Rənglər və naxışlar assets/reference/ fotolarından götürülüb.
import * as THREE from 'three';
import { t } from './i18n.js';

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function speckle(g, w, h, n, a) {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); }
}

// Boz-qəhvəyi zolaqlı xalça plitələri, növbə ilə 90° çevrilir (foto 01, 02)
export const carpet = () => canvas(512, 512, (g) => {
  const s = 128;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.save(); g.translate(x * s + s / 2, y * s + s / 2); if ((x + y) % 2) g.rotate(Math.PI / 2);
    const b = rnd(88, 100); g.fillStyle = `rgb(${b},${b - 5},${b - 10})`; g.fillRect(-s / 2, -s / 2, s, s);
    for (let i = 0; i < 16; i++) { const v = rnd(48, 72) | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 6})`; g.fillRect(-s / 2, -s / 2 + i * 8 + 2, s, rnd(2.5, 5)); }
    g.restore();
  }
  speckle(g, 512, 512, 9000, .1);
});
export const wall = (grime) => canvas(256, 256, (g) => { // köhnəlmiş boya: böyük ləkələr eyni fBm-dən gəlir
  const im = g.createImageData(256, 256); for (let i = 0; i < grime.length; i++) { const k = .9 + grime[(255 - (i >> 8)) * 256 + (i & 255)] * .16; im.data[i * 4] = 214 * k; im.data[i * 4 + 1] = 207 * k; im.data[i * 4 + 2] = 194 * k; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
});
export const tile = () => canvas(256, 256, (g) => {
  g.fillStyle = '#5b5a5a'; g.fillRect(0, 0, 256, 256);
  for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]]) { const v = rnd(120, 134) | 0; g.fillStyle = `rgb(${v},${v - 2},${v - 5})`; g.fillRect(x + 2, y + 2, 124, 124); }
  speckle(g, 256, 256, 2500, .1);
});
export const raised = () => canvas(256, 256, (g) => {
  g.fillStyle = '#2b2f34'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#6d747b'; g.fillRect(3, 3, 250, 250);
  g.fillStyle = '#23272b'; for (let y = 24; y < 250; y += 26) for (let x = 24; x < 250; x += 26) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  speckle(g, 256, 256, 1200, .1);
});
export const slats = () => canvas(256, 128, (g) => {
  g.fillStyle = '#15120f'; g.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 32) { const v = rnd(82, 98) | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 17})`; g.fillRect(x + 5, 0, 22, 128); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 5, 0, 2, 128); }
});
export const moss = () => canvas(256, 256, (g) => {
  g.fillStyle = '#17300f'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `hsl(${rnd(88, 116)},${rnd(40, 62)}%,${rnd(14, 36)}%)`; g.beginPath(); g.ellipse(rnd(0, 256), rnd(0, 256), rnd(2, 7), rnd(1, 4), rnd(0, 3), 0, 7); g.fill(); }
});

// Gecə pəncərəsi: bəzilərində bej jalüz endirilib (foto 10)
export const nightWindow = (blind) => canvas(512, 384, (g, w, h) => {
  if (blind) {
    const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#6a5c47'); k.addColorStop(1, '#4b4030'); g.fillStyle = k; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 1600, .05);
  } else {
    const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#05070f'); k.addColorStop(.6, '#111a2e'); k.addColorStop(1, '#1b1a22'); g.fillStyle = k; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,${rnd(170, 230) | 0},120,${rnd(.2, .8)})`; g.fillRect(rnd(0, w), rnd(h * .5, h * .72), 2, 3); }
    for (let i = 0; i < 9; i++) { const x = rnd(0, w), y = rnd(h * .35, h * .6); g.fillStyle = '#04070a'; for (let j = 0; j < 40; j++) { g.beginPath(); g.arc(x + rnd(-45, 45), y + rnd(0, 200), rnd(8, 26), 0, 7); g.fill(); } }
    const x = w * .3, s = g.createRadialGradient(x, h * .45, 1, x, h * .45, 60); s.addColorStop(0, 'rgba(255,214,140,.95)'); s.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = s; g.fillRect(x - 60, h * .45 - 60, 120, 120);
  }
});
export const hexScreen = () => canvas(256, 256, (g) => {
  g.fillStyle = '#3b352b'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#0c1220';
  for (let r = -1; r < 6; r++) for (let q = -1; q < 5; q++) { const cx = q * 64 + (r % 2 ? 32 : 0), cy = r * 51.2 + 16; g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g.lineTo(cx + 23 * Math.cos(a), cy + 23 * Math.sin(a)); } g.fill(); }
});

const SERIF = 'Rockwell, "Roboto Slab", Georgia, serif', SANS = '"Segoe UI", Arial, sans-serif', MONO = 'Consolas, "Cascadia Mono", monospace';

// Divardakı söz buludu (foto 02)
export const wordCloud = () => canvas(1024, 820, (g) => {
  g.clearRect(0, 0, 1024, 820); g.textBaseline = 'middle'; g.textAlign = 'center';
  const t = (s, x, y, px, col, rot, f = SANS, wt = 700) => { g.save(); g.translate(x, y); if (rot) g.rotate(-Math.PI / 2); g.fillStyle = col; g.font = `${wt} ${px}px ${f}`; g.fillText(s, 0, 0); g.restore(); };
  const red = '#c21a35', navy = '#2c3556';
  t('Holberton', 440, 370, 158, red, 0, SERIF); t('SCHOOL', 650, 505, 118, red, 0);
  t('PYTHON', 390, 205, 54, navy); t('PROJECT-BASED LEARNING', 420, 252, 25, navy); t('LOW LEVEL AND ALGORITHMS', 520, 288, 31, navy);
  t('CHALLENGING', 170, 165, 48, navy, 1); t('REAL WORLD SUCCESS', 222, 150, 27, navy, 1); t('SUPPORTING', 850, 240, 54, navy, 1); t('COMPUTER SCIENCE', 800, 215, 26, navy, 1);
  t('DATA STRUCTURES', 235, 475, 45, navy); t('MACHINE LEARNING', 270, 520, 31, navy); t('NETWORK', 440, 640, 60, navy, 1); t('GLOBAL COMMUNITY', 494, 645, 29, navy, 1);
  t('SOFTWARE ENGINEER', 680, 590, 30, navy); t('INTERVIEWS', 660, 632, 42, navy);
});

export const sign = (text, sub = '', o = {}) => canvas(512, 256, (g, w, h) => {
  g.fillStyle = o.bg || '#5d1220'; g.fillRect(0, 0, w, h);
  g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = 74; do { g.font = `700 ${px}px ${SANS}`; px -= 4; } while (g.measureText(text).width > w - 50);
  g.fillText(text, w / 2, sub ? 105 : 128); if (sub) { g.font = `400 40px ${SANS}`; g.fillText(sub, w / 2, 185); }
});

function clue(g, w, h) {
  g.fillStyle = '#10131a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4183c'; g.fillRect(0, 0, w, 44); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `700 21px ${SANS}`; g.fillText(t('clue.title'), 16, 30);
  g.font = `700 26px ${SANS}`; for (let i = 1; i < 5; i++) { g.fillStyle = i === 4 ? '#ff5a6e' : '#e8e8ec'; g.fillText(t('clue.' + i), 24, 60 + i * 50); }
}
// Dil dəyişəndə README ekranı yenidən yazılır
export function repaintClue(map) { const c = map.image; clue(c.getContext('2d'), c.width, c.height); map.needsUpdate = true; }

export const SCREENS = ['login', 'login2', 'code', 'fail', 'purple', 'clue'];
export const screen = (kind) => canvas(512, 304, (g, w, h) => {
  const fill = c => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
  if (kind === 'login' || kind === 'login2') {
    fill('#b3163a'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 62px ${SERIF}`; g.fillText('Holberton', w / 2, 140); g.font = `600 17px ${SANS}`; g.fillText('A Z E R B A I J A N', w / 2, 172);
    if (kind === 'login2') { g.fillStyle = '#fff'; g.fillRect(166, 200, 180, 26); g.fillStyle = '#7d0d28'; g.fillRect(166, 234, 180, 26); }
  } else if (kind === 'code' || kind === 'purple') {
    fill(kind === 'code' ? '#0d1117' : '#2b0b3a'); g.font = `14px ${MONO}`; const cols = ['#7ee787', '#79c0ff', '#ff7b72', '#d2a8ff', '#c9d1d9'];
    const src = ['#include "main.h"', '/**', ' * main - escape the campus', ' * Return: 0 or never', ' */', 'int main(void)', '{', '    char *door = NULL;', '', '    while (!passed(checks))', '        run(from_checker);', '    *door = \'o\';', '    return (0);', '}', '', '$ gcc -Wall -Werror *.c', '$ ./a.out'];
    src.forEach((l, i) => { g.fillStyle = cols[(i * 7) % 5]; g.fillText(l, 14, 22 + i * 17); });
  } else if (kind === 'fail') {
    fill('#f4f4f6'); g.fillStyle = '#c4183c'; g.fillRect(0, 0, w, 40); g.fillStyle = '#fff'; g.font = `700 20px ${SANS}`; g.fillText('Checker', 16, 27);
    for (let i = 0; i < 8; i++) { g.fillStyle = '#d9dade'; g.fillRect(60, 58 + i * 30, 300 - (i * 37) % 120, 12); g.fillStyle = '#d5213f'; g.font = `700 24px ${SANS}`; g.fillText('✗', 26, 74 + i * 30); }
  } else {
    clue(g, w, h);
  }
});

export const rack = () => canvas(256, 640, (g, w, h) => {
  g.fillStyle = '#0b0d10'; g.fillRect(0, 0, w, h);
  for (let y = 14; y < h - 20; y += 34) { g.fillStyle = '#1b1f25'; g.fillRect(12, y, w - 24, 28); g.fillStyle = '#0e1013'; for (let x = 70; x < 200; x += 9) g.fillRect(x, y + 6, 5, 16); }
});
export const rackLeds = () => canvas(256, 640, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  for (let y = 14; y < h - 20; y += 34) for (let i = 0; i < 5; i++) { if (Math.random() < .3) continue; g.fillStyle = ['#2bd4ff', '#36ff86', '#2b7bff', '#36ff86', '#ff3344'][Math.random() < .9 ? i % 4 : 4]; g.fillRect(20 + i * 9, y + 11, 5, 5); g.fillRect(210 + (i % 3) * 9, y + 11, 5, 5); }
});
export const vending = () => canvas(256, 512, (g) => {
  g.fillStyle = '#8f1029'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#160a0c'; g.fillRect(18, 40, 170, 330);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { g.fillStyle = `hsl(${rnd(0, 360)},65%,52%)`; g.fillRect(28 + x * 31, 56 + y * 64, 20, 40); g.fillStyle = '#555'; g.fillRect(20, 100 + y * 64, 166, 4); }
  g.fillStyle = '#111'; g.fillRect(40, 400, 130, 60); g.fillStyle = '#7dffb0'; g.font = `700 20px ${MONO}`; g.fillText('23:55', 194, 92); g.fillStyle = '#ddd'; for (let i = 0; i < 9; i++) g.fillRect(200 + (i % 3) * 15, 120 + ((i / 3) | 0) * 18, 10, 12);
});
// Canavarın ekranı: "0%", "FAIL" və ya null (glitch kadrı)
export const checkerFace = (text) => canvas(512, 368, (g, w, h) => {
  const fail = text === 'FAIL', r = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * .62); r.addColorStop(0, fail ? '#c4001f' : '#5e0010'); r.addColorStop(1, '#0c0002'); g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.shadowColor = '#ff1f3a'; g.shadowBlur = 26;
  if (text) {
    g.font = `700 ${fail ? 176 : 210}px ${MONO}`; g.fillStyle = fail ? '#fff' : '#ff4259'; g.fillText(text, w / 2, 236);
    g.font = `22px ${MONO}`; g.shadowBlur = 8; g.fillStyle = '#ff9aa6'; g.textAlign = 'left'; g.fillText(fail ? 'signal 11: SIGSEGV' : '$ ./checker --all', 34, 48); g.fillText(fail ? 'target acquired' : 'searching student...', 34, h - 32);
  } else for (let y = 0; y < h; y += rnd(8, 30)) { g.fillStyle = Math.random() < .3 ? '#fff' : Math.random() < .6 ? '#ff2644' : '#1a0004'; g.fillRect(rnd(-60, w * .7), y, rnd(60, w), rnd(3, 16)); if (Math.random() < .3) { g.font = `700 ${rnd(40, 120)}px ${MONO}`; g.fillText('0%F#'[Math.random() * 4 | 0], rnd(0, w), y); } }
  g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.34)'; for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 2);
});
export const flashCookie = () => canvas(256, 256, (g) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const k = g.createRadialGradient(128, 128, 4, 128, 128, 126);
  for (const [s, v] of [[0, 255], [.3, 225], [.46, 185], [.54, 190], [.8, 160], [1, 130]]) k.addColorStop(s, `rgb(${v},${v},${v * .97 | 0})`); g.fillStyle = k; g.fillRect(0, 0, 256, 256);
});
// Canlı rəqəmsal saat
export function clock() {
  let last = '';
  const t = canvas(256, 96, () => { });
  t.set = (s) => { if (s === last) return; last = s; const g = t.image.getContext('2d'); g.fillStyle = '#0a0506'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ff2d45'; g.font = `700 72px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 128, 52); t.needsUpdate = true; };
  t.set('23:55'); return t;
}
// Yaşıl Çekdən sonra bütün monitorlar buna çevrilir
export const runScreen = () => canvas(512, 304, (g, w, h) => {
  g.fillStyle = '#3a0009'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#ff2f4e'; g.font = `700 74px ${MONO}`; g.fillText('[ 0% ]', w / 2, 126); g.fillStyle = '#fff'; g.font = `700 118px ${MONO}`; g.fillText('RUN', w / 2, 240);
  g.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.6);
});

// Dostların izləri: telefon, laptop və vərəq
export const traceScreen = (kind) => kind === 'phone' ? canvas(128, 256, (g, w, h) => {
  g.fillStyle = '#0e1a24'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 30px ${SANS}`; g.textAlign = 'center'; g.fillText('23:56', w / 2, 50); g.fillStyle = '#2b6cb0'; g.fillRect(12, 90, 92, 34); g.fillRect(12, 132, 70, 26); g.fillStyle = '#d11f45'; g.fillRect(30, 176, 86, 34);
}) : kind === 'laptop' ? canvas(256, 160, (g, w, h) => {
  g.fillStyle = '#0d1117'; g.fillRect(0, 0, w, h); g.font = `700 16px ${MONO}`; ['$ git log --oneline', '4f04b0f  wip', '0dead00  wip', 'e4a4e51  help', '$ _'].forEach((l, i) => { g.fillStyle = i % 4 ? '#ffb454' : '#7ee787'; g.fillText(l, 12, 32 + i * 27); });
}) : canvas(128, 160, (g, w, h) => { g.fillStyle = '#e9e2cf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6d1020'; g.lineWidth = 3; for (let y = 26; y < 120; y += 16) { g.beginPath(); g.moveTo(12, y); for (let x = 12; x < rnd(70, 116); x += 7) g.lineTo(x, y + rnd(-4, 4)); g.stroke(); } });

// Aparılan adamın telefonu: yarımçıq mesaj
const paintPhone = (g, w, h) => {
  g.fillStyle = '#0b1118'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `700 44px ${SANS}`; g.fillText('23:57', w / 2, 70);
  g.fillStyle = '#2b6cb0'; g.fillRect(16, 150, 224, 78); g.fillStyle = '#fff'; g.font = `700 ${t('clue.phone').length > 13 ? 25 : 33}px ${SANS}`; g.fillText(t('clue.phone'), w / 2, 200); g.fillStyle = '#ff5a6e'; g.font = `600 21px ${SANS}`; g.fillText(t('clue.unsent'), w / 2, 262);
  g.fillStyle = '#1c2733'; g.fillRect(16, 430, 224, 50); g.fillStyle = '#8fa0b2'; g.fillRect(30, 442, 3, 26);
};
export const lostPhone = () => canvas(256, 512, paintPhone);
export function repaintPhone(map) { const c = map.image; paintPhone(c.getContext('2d'), c.width, c.height); map.needsUpdate = true; }
// Oyunçuya yazan monitor
export function whisperScreen() {
  const W = 768, H = 456, map = canvas(W, H, () => { }), g = map.image.getContext('2d');
  map.draw = (kind, who) => {
    if (kind === 'behind') {
      g.fillStyle = '#050002'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.fillStyle = '#ff2f4e'; const s = t('clue.behind'); let px = 96; do g.font = `700 ${px -= 4}px ${MONO}`; while (g.measureText(s).width > W - 60); g.fillText(s, W / 2, H / 2 + px * .35);
    } else {
      g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H); g.textAlign = 'left'; const pad = (n) => n.padEnd(Math.max(7, who.length) + 1), rows = [['#7ee787', '$ git blame'], ['#ffb454', pad(who) + 'hide();'], ['#ffb454', pad(who) + 'run();'], ['#ff2f4e', `${pad('Checker')}found(${who});`]];
      let px = 60; do g.font = `700 ${px -= 2}px ${MONO}`; while (g.measureText(rows[3][1]).width > W - 60); rows.forEach(([c, s], i) => { g.fillStyle = c; g.fillText(s, 30, 95 + i * 98); });
    }
    map.needsUpdate = true;
  };
  map.draw('behind', ''); return map;
}

// Panika ekranı: işıq sönəndə bütün monitorlarda görünür
export const panic = () => canvas(512, 304, (g, w, h) => {
  g.fillStyle = '#4a0010'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff2f4e'; g.textAlign = 'center'; g.font = `700 150px ${SANS}`; g.fillText('✗', w / 2, 168); g.font = `700 34px ${MONO}`; g.fillStyle = '#fff'; g.fillText('SEGMENTATION FAULT', w / 2, 225); g.font = `22px ${MONO}`; g.fillText('core dumped', w / 2, 260);
});

const CODE = `#include "main.h"

/**
 * main - son task
 * Return: Always 0
 */
int main(void)
{
    int i, passed = 0;

    for (i = 0; i < 3; i++)
        passed += check(i);

    if (passed == 3)
        go_home();

    return (0);
}`, ERR = ['main.c:11: error: check() did not return', 'fatal: unable to access origin/main', '[KO] Task 0 ............. 0%', '[KO] Task 1 ............. 0%', '[KO] Task 2 ............. 0%', 'Segmentation fault (core dumped)', 'checker: process 2355 is awake', 'checker: who is still in the building?'];
// Oyunçunun öz ekranı: kod canlı yazılır, sonra errorlar axır
export function liveScreen() {
  const W = 1024, H = 600, t = canvas(W, H, () => { }), g = t.image.getContext('2d'); let last = '';
  t.draw = (time, mode) => {
    const n = mode === 'code' ? 60 + (time * 26 | 0) : mode === 'errors' ? (time * 22 | 0) : time * 6 | 0, id = mode + n; if (id === last) return; last = id; g.textAlign = 'left';
    if (mode === 'off') { g.fillStyle = '#020203'; g.fillRect(0, 0, W, H); }
    else if (mode === 'code') {
      g.fillStyle = '#0d1117'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a212b'; g.fillRect(0, 0, W, 38); g.font = `20px ${MONO}`; g.fillStyle = '#c9d1d9'; g.fillText('main.c', 20, 26); g.fillStyle = '#ff7b8e'; g.fillText('checker: 0%', W - 160, 26);
      g.font = `25px ${MONO}`; const lines = CODE.slice(0, n).split('\n');
      lines.forEach((l, i) => { const y = 72 + i * 29; g.fillStyle = '#56606c'; g.fillText(String(i + 1).padStart(2), 18, y); g.fillStyle = /^(\/| \*)/.test(l) ? '#8b949e' : /#|return|for|if|int/.test(l) ? '#ff9d92' : '#a5d6ff'; g.fillText(l, 70, y); });
      if (n % 14 < 8) { g.fillStyle = '#fff'; g.fillRect(72 + lines.at(-1).length * 13.75, 72 + (lines.length - 1) * 29 - 21, 12, 26); }
    } else if (mode === 'errors') {
      g.fillStyle = '#120005'; g.fillRect(0, 0, W, H); g.font = `700 27px ${MONO}`; for (let i = 0; i < 17; i++) { const e = ERR[(n + i) % ERR.length]; g.fillStyle = /KO|Seg/.test(e) ? '#ff2f4e' : '#ffb3bd'; g.fillText(e, 24 + ((n * 7 + i * 13) % 3) * 4, 46 + i * 33); }
    } else {
      g.fillStyle = n % 2 ? '#5a0013' : '#43000e'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.fillStyle = '#ff3a58'; g.font = `700 270px ${SANS}`; g.fillText('✗', W / 2, 330); g.fillStyle = '#fff'; g.font = `700 74px ${MONO}`; g.fillText('0% PASSED', W / 2, 470);
    }
    t.needsUpdate = true;
  };
  return t;
}
