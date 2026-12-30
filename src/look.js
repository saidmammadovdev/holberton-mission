// Siçan süzgəci. Brauzerlər kilidli siçanda arabir bir hadisəlik nəhəng saxta hərəkət göndərir və kamera fırlanır.
// Şübhəli sıçrayış bir hadisə gözlədilir: davamı eyni istiqamətdədirsə, əsl sürətli dönüşdür və tam ötürülür, yoxsa atılır.
export class LookFilter {
  constructor() { this.reset(0); }
  reset(t) { this.quietUntil = t + 60; this.avg = 0; this.last = t; this.held = null; } // kilid təzə alınanda ilk hadisələr etibarsızdır
  push(x, y, t) {
    if (t < this.quietUntil) return [0, 0];
    const m = Math.hypot(x, y), h = this.held; this.held = null; if (t - this.last > 100) this.avg = 0; this.last = t;
    if (h && t - h.t < 120 && x * h.x + y * h.y > .7 * m * h.m && m > h.m * .25) { this.avg = m; return [x + h.x, y + h.y]; }
    if (m > 150 && m > this.avg * 4 + 60) { this.held = { x, y, m, t }; return [0, 0]; }
    this.avg += (m - this.avg) * .35; return [x, y];
  }
}
