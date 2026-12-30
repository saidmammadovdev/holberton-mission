// Oyundaxili terminal pəncərəsi. Açıq olanda oyun davam edir: vaxt gedir, canavar gəzir.
import { t } from './i18n.js';
const $ = (id) => document.getElementById(id);

export class Terminal {
  constructor(audio) {
    this.audio = audio; this.el = $('terminal'); this.log = $('term-log'); this.input = $('term-input'); this.isOpen = false; this.history = [];
    $('term-form').addEventListener('submit', (e) => { e.preventDefault(); const v = this.input.value; this.input.value = ''; this.run(v); });
    this.input.addEventListener('keydown', (e) => {
      e.stopPropagation(); this.audio.key();
      if (e.code === 'ArrowUp' && this.history.length) { e.preventDefault(); this.input.value = this.history.at(-1); }
      if (e.code === 'Tab') e.preventDefault();
    });
    this.input.addEventListener('keyup', (e) => e.stopPropagation());
    this.input.addEventListener('blur', () => { if (this.isOpen) setTimeout(() => this.isOpen && this.input.focus(), 0); });
  }

  // cfg: { title, log[], task, cmd (göstərilən əmr, boş ola bilər), hint, ok(cmd), onOk(), onWrong(cmd), onClose() }
  open(cfg) {
    this.cfg = cfg; this.isOpen = true; this.log.textContent = ''; $('term-title').textContent = cfg.title; $('term-task').textContent = cfg.task; $('term-type').textContent = t(cfg.cmd ? 'term.type' : 'term.hard'); $('term-cmd').textContent = cfg.cmd || '';
    for (const l of cfg.log) this.print(l); this.el.hidden = false; this.input.value = ''; setTimeout(() => this.input.focus(), 0);
  }
  close() { if (!this.isOpen) return; this.isOpen = false; this.el.hidden = true; this.input.blur(); this.cfg.onClose?.(); }
  print(s, cls = '') { const p = document.createElement('div'); p.textContent = s || '\u00a0'; p.className = cls; this.log.append(p); this.log.scrollTop = 1e6; }

  run(raw) {
    const cmd = raw.trim(); if (cmd) { this.print('$ ' + cmd); this.history.push(cmd); }
    if (!cmd || cmd === 'exit') return this.close();
    if (cmd === 'help') return this.print(t('term.hint', { hint: this.cfg.cmd || this.cfg.hint }), 'dim');
    if (cmd === 'clear') { this.log.textContent = ''; return; }
    if (cmd === 'ls') return this.print('deploy.sh  green_check  main.c  README', 'dim');
    if (cmd === 'pwd') return this.print('/campus/baku/' + this.cfg.title, 'dim');
    if (cmd === 'whoami') return this.print(t('term.whoami'), 'dim');
    if (this.cfg.ok(cmd) || this.cfg.ok(cmd.toLowerCase())) { this.print(t('term.ok'), 'ok'); const c = this.cfg; setTimeout(() => { if (this.cfg === c) this.close(); }, 650); c.onOk(); return; }
    this.print(t('term.bad', { cmd: cmd.slice(0, 60) }), 'bad'); this.print(t('term.noise'), 'dim'); this.cfg.onWrong(cmd);
  }
}
