// Yanından keçəndə bir monitor oyunçuya "yazır": git blame onun adı ilə, ya da "arxana baxma".
import { CFG } from './config.js';

const W = CFG.whisper, rnd = (a, b) => a + Math.random() * (b - a);

export class Whisper {
  constructor({ screen, monitors, nav, audio, sanity, name }) { Object.assign(this, { screen, monitors, nav, audio, sanity, name }); this.reset(); }
  reset() { this.next = rnd(...W.first); this.left = 0; this.kind = Math.random() < .5 ? 'blame' : 'behind'; this.screen.mesh.visible = false; }
  hide() { this.left = 0; this.screen.mesh.visible = false; }

  // Oyunçunun baxdığı, üzü ona tərəf olan ən yaxın monitor
  pick(player) {
    let best = null, near = 1e9;
    for (const m of this.monitors) {
      const dx = m.x - player.pos.x, dz = m.z - player.pos.z, d = Math.hypot(dx, dz) || 1e-6; if (d < 1.1 * m.size ** .5 || d > 4.2 * m.size ** .6 || d > near) continue;
      if ((dx * player.dir.x + dz * player.dir.z) / d < .72 || -(dx * Math.sin(m.ry) + dz * Math.cos(m.ry)) / d < .45 || !this.nav.los(player.pos.x, 1.6, player.pos.z, m.x + Math.sin(m.ry) * .1, m.y, m.z + Math.cos(m.ry) * .1)) continue;
      best = m; near = d;
    }
    return best;
  }
  show(m, player) {
    const k = this.kind, { mesh, draw } = this.screen; this.kind = k === 'blame' ? 'behind' : 'blame'; draw(k, this.name()); mesh.position.set(m.x + Math.sin(m.ry) * .008, m.y, m.z + Math.cos(m.ry) * .008); mesh.rotation.y = m.ry; mesh.scale.set(m.size, m.size * .9, 1); mesh.visible = true; this.left = W.show;
    const q = (kind, t, x, z) => this.sanity.queue.push({ kind, x, z, in: t }); for (let i = 0; i < 6; i++) q('key', i * .11, m.x, m.z);
    if (k === 'behind') for (let i = 0; i < 2; i++) q('step', 1.5 + i * .6, player.pos.x - player.dir.x * 2.2, player.pos.z - player.dir.z * 2.2); // arxada iki addım
    this.sanity.shock(.05);
  }
  update(dt, player, busy) {
    if (this.left > 0) { if ((this.left -= dt) <= 0 || busy) this.hide(); return; }
    if ((this.next -= dt) > 0 || busy) return; const m = this.pick(player); if (!m) { this.next = .25; return; } this.next = rnd(...W.gap); this.show(m, player);
  }
}
