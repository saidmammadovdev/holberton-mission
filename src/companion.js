// Xilas edilənlər: açılış səhnəsindəki modellər oyunçunun arxasınca sıra ilə gəlir.
export class Companion {
  constructor(nav, audio) { this.nav = nav; this.onStep = (f) => audio.crowdStep(f.x, f.z); this.friends = []; }
  reset() { for (const f of this.friends) { f.stay = false; f.group.visible = false; } this.friends = []; }
  join(friend, x, z, owner = 0) { friend.reset(x, z, Math.PI); friend.owner = owner; // owner: co-op-da kimin arxasınca (0: özümün)
     friend.stay = true; friend.stand = 1; friend.fear = .6; friend.run([]); friend.group.visible = true; friend.think = 0; this.friends.push(friend); }
  update(dt, player) {
    const tails = new Map();
    for (const f of this.friends) {
      const lead = tails.get(f.owner) || (f.owner && this.posOf?.(f.owner)) || player.pos;
      const d = Math.hypot(lead.x - f.x, lead.z - f.z);
      if ((f.think -= dt) <= 0) { f.think = .3; f.path = d > 2 ? this.nav.path(f.x, f.z, lead.x, lead.z) : []; f.pace = d > 3.5 ? 5 : 2.6; }
      if (d < 1.6) f.path = []; if (!f.path.length) f.want = Math.atan2(lead.x - f.x, lead.z - f.z);
      f.update(dt, this.onStep); tails.set(f.owner, f);
    }
  }
}
