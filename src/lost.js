// Açılış səhnəsində aparılan adam. Telefonu tapılanda qaranlıq bir otaqda silueti görünür, yaxınlaşanda yox olur; ikinci yerdə isə özüdür.

export class Lost {
  constructor({ figure, lamp, nav, audio, item, onMove }) { Object.assign(this, { figure, lamp, nav, audio, item, onMove }); this.arrange([]); }
  // stage. 0: telefon tapılmayıb, 1: siluet, 2: özü gözləyir, 3: oyunçu ilə gedir
  arrange(spots) { this.spots = spots; this.stage = 0; this.seen = this.gone = this.t = 0; this.lamp.on = 0; this.item.off = true; this.figure.group.visible = false; this.figure.shade(false); }
  get spot() { return this.stage === 1 || this.stage === 2 ? this.spots[this.stage - 1] : null; }

  next() {
    this.stage++; const s = this.spot, f = this.figure; this.seen = this.gone = 0; this.lamp.on = 0; this.item.off = this.stage !== 2; if (!s) return;
    f.shade(this.stage === 1); f.reset(s.x, s.z, s.yaw); f.stay = true; f.stand = 1; f.gait = 0; f.typing = false; f.hang = .55; f.fear = .25; f.group.visible = true; f.update(0); // başı aşağı, üzü divara
    Object.assign(this.lamp, { x: s.x + Math.sin(s.yaw) * .6, y: 1.35, z: s.z + Math.cos(s.yaw) * .6 }); Object.assign(this.item, { x: s.x, z: s.z }); this.onMove(); // işıq onunla divarın arasındadır, ona görə yalnız silueti görünür
  }
  // Siluet yox olan kadrda true qaytarır
  update(dt, player) {
    const s = this.spot; if (!s) return false; this.t += dt; this.figure.update(dt);
    if (this.gone) { if ((this.gone -= dt) > 0) return false; this.figure.group.visible = false; this.next(); return true; }
    this.lamp.on = .85 + Math.sin(this.t * 1.7) * .15; if (this.stage !== 1) return false;
    const dx = s.x - player.pos.x, dz = s.z - player.pos.z, d = Math.hypot(dx, dz), facing = (dx * player.dir.x + dz * player.dir.z) / (d || 1) > .6;
    if (d < 7 && facing && this.nav.clear(player.pos.x, player.pos.z, s.x, s.z)) this.seen += dt;
    if (this.seen > .3 && d < 2.8 || this.seen > 1.6 && d < 5) { this.gone = .22; this.lamp.on = 0; player.dip(.5); this.audio.vanish(s.x, s.z); }
    return false;
  }
}
