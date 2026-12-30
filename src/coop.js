// Lobby ekranı və oyun içi sinxronizasiya.
import { Net, serverUrl } from './net.js';
import { t } from './i18n.js';
import { settings } from './settings.js';

const $ = (id) => document.getElementById(id);
const RATE = .06; // saniyə: ~16 Hz

export class Coop {
  // hooks: start({seed, level, slot}), lost(), menu(), ready() (işıqlar və warm), claimed/ev/ck (team.js)
  constructor(mates, hooks) {
    this.mates = mates; this.hooks = hooks; this.room = null; this.playing = false; this.t = 0; this.note = ''; this.net = new Net((m) => this.message(m), () => this.closed());
    $('mp-create').onclick = () => this.enter({ t: 'create' });
    $('mp-join').onclick = () => this.enter({ t: 'join', code: $('mp-code').value });
    $('mp-code').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') $('mp-join').click(); };
    $('mp-ready').onclick = () => this.net.send({ t: 'ready', on: !this.me?.ready });
    $('mp-start').onclick = () => this.net.send({ t: 'start', level: settings.level });
    $('mp-leave').onclick = () => { this.leave(); this.draw(); };
    $('mp-close').onclick = () => { this.leave(); hooks.menu(); };
  }
  get me() { return this.room?.players.find(p => p.id === this.room.you); }
  async enter(msg) {
    this.say('mp.connecting');
    try { await this.net.connect(serverUrl(location)); } catch { return this.say('mp.offline'); }
    this.say(''); this.net.send({ ...msg, name: settings.name });
  }
  say(key) { this.note = key; this.draw(); }
  leave() { this.net.send({ t: 'leave' }); this.net.close(); this.room = null; this.playing = false; this.note = ''; this.mates.enable(false); }
  closed() { const had = this.room; this.room = null; this.playing = false; this.mates.enable(false); if (had) { this.note = 'mp.dropped'; this.hooks.lost(); } this.draw(); }
  message(m) {
    if (m.t === 's') return this.mates.push(m);
    if (m.t === 'claimed' || m.t === 'ev' || m.t === 'ck') { if (this.playing) this.hooks[m.t](m); return; }
    if (m.t === 'err') return this.say('mp.' + m.why);
    if (m.t === 'room') { const fresh = !this.room; this.room = m; this.note = ''; if (this.playing) this.mates.roster(m.players, m.you); if (fresh) this.hooks.ready(); return this.draw(); }
    if (m.t === 'start') { this.playing = true; this.mates.clear(); this.mates.roster(this.room.players, this.room.you); this.hooks.start({ seed: m.seed, level: m.level, slot: Math.max(0, m.order.indexOf(this.room.you)) }); }
  }
  // Oyun bitdi və ya oyunçu lobbiyə qayıtdı
  done() { if (!this.playing) return; this.playing = false; this.mates.clear(); this.net.send({ t: 'done' }); this.draw(); }
  claim(key) { if (this.playing) this.net.send({ t: 'claim', key }); }
  event(e, to) { if (this.playing) this.net.send({ t: 'ev', e, to }); }
  tick(dt, player, yaw, desk) {
    if (!this.playing || (this.t -= dt) > 0) return; this.t = RATE; const r = (v) => Math.round(v * 100) / 100;
    this.net.send({ t: 's', x: r(player.pos.x), y: r(player.y), z: r(player.pos.z), a: r(Math.atan2(Math.sin(yaw), Math.cos(yaw))), c: !!player.hidden, l: player.light && !player.dead && player.battery > 0, d: desk });
  }
  draw() {
    const r = this.room; $('mp-enter').hidden = !!r; $('mp-room').hidden = !r; $('mp-status').textContent = this.note ? t(this.note) : ''; if (!r) return;
    const host = r.host === r.you; $('mp-roomcode').textContent = r.code;
    $('mp-list').replaceChildren(...r.players.map(p => { const li = document.createElement('li'); li.textContent = p.name + (p.id === r.you ? ' ' + t('mp.you') : ''); const b = document.createElement('b'); b.textContent = t(p.in ? 'mp.ingame' : p.id === r.host ? 'mp.host' : p.ready ? 'mp.isready' : 'mp.waiting'); b.className = p.ready || p.id === r.host ? 'ok' : ''; li.append(b); return li; }));
    $('mp-ready').hidden = host; $('mp-ready').textContent = t(this.me?.ready ? 'mp.unready' : 'mp.ready'); $('mp-ready').disabled = r.playing;
    $('mp-start').hidden = !host; $('mp-start').disabled = r.playing || r.players.length < 2 || r.players.some(p => p.id !== r.you && !p.ready);
    $('mp-hint').textContent = t(r.playing ? 'mp.wait' : host ? 'mp.hosthint' : 'mp.guesthint');
  }
}
