// Xilas edilən dost: açılış səhnəsindəki model oyunçunun arxasınca gəlir.
export class Companion {
  constructor(nav, audio) { this.nav = nav; this.onStep = (f) => audio.crowdStep(f.x, f.z); this.friend = null; }
  reset() { if (this.friend) { this.friend.stay = false; this.friend.group.visible = false; } this.friend = null; }
  join(friend, x, z) { friend.reset(x, z, Math.PI); friend.stay = true; friend.stand = 1; friend.fear = .6; friend.run([]); friend.group.visible = true; this.friend = friend; this.t = 0; }
  update(dt, player) {
    const f = this.friend; if (!f) return; const d = Math.hypot(player.pos.x - f.x, player.pos.z - f.z);
    if ((this.t -= dt) <= 0) { this.t = .3; f.path = d > 2 ? this.nav.path(f.x, f.z, player.pos.x, player.pos.z) : []; f.pace = d > 3.5 ? 5 : 2.6; }
    if (d < 1.6) f.path = []; if (!f.path.length) f.want = Math.atan2(player.pos.x - f.x, player.pos.z - f.z);
    f.update(dt, this.onStep);
  }
}
