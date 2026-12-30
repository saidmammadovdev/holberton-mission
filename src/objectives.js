// Sağ yuxarıdakı tapşırıq siyahısı və yol oxu. Ox A* yolunun növbəti döngəsini göstərir, ona görə kilidli qapıya aparmır.
import { CFG } from './config.js';
const $ = (id) => document.getElementById(id);

export class Objectives {
  constructor(nav) { this.nav = nav; this.reset(); }
  reset() { this.key = ''; this.t = 0; this.way = null; }

  // rows: [{ text, done, extra, at: {x, z} }]. İlk bitməmiş əsas tapşırıqlardan ən yaxını hədəfdir
  update(dt, rows, player, yaw) {
    if ((this.t -= dt) <= 0) {
      this.t = .4; this.way = null;
      for (const r of rows) {
        if (r.done || !r.at || r.extra) continue; const p = this.nav.path(player.pos.x, player.pos.z, r.at.x, r.at.z); let d = 0, a = player.pos; for (const q of p) { d += Math.hypot(q.x - a.x, q.z - a.z); a = q; }
        if (!this.way || d < this.way.d) this.way = { d, text: r.text, to: p.find(q => Math.hypot(q.x - player.pos.x, q.z - player.pos.z) > 1.2) || r.at };
      }
    }
    const cur = this.way?.text, key = rows.map(r => r.text + !!r.done).join('|') + cur;
    if (key !== this.key) { this.key = key; $('obj-list').replaceChildren(...rows.map(r => { const li = document.createElement('li'); li.textContent = r.text; li.className = (r.done ? 'done ' : '') + (r.extra ? 'extra ' : '') + (r.text === cur && !r.done ? 'now' : ''); return li; })); }
    const w = this.way, on = !!w && CFG.arrow; $('obj-dir').hidden = !on; if (!on) return;
    const a = Math.atan2(w.to.x - player.pos.x, -(w.to.z - player.pos.z)) + yaw; $('obj-arrow').style.transform = `rotate(${a.toFixed(2)}rad)`; const m = `${Math.max(1, Math.round(w.d))} m`; if ($('obj-dist').textContent !== m) $('obj-dist').textContent = m;
  }
}
