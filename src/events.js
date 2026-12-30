// Pub/Sub: modullar bir-birini tanımır, yalnız hadisələri tanıyır.
export const EV = {
  NOISE_MADE: 'NOISE_MADE',         // {x, z, radius, source}: Checker həmin nöqtəyə yönəlir
  PLAYER_SPOTTED: 'PLAYER_SPOTTED',
  PLAYER_LOST: 'PLAYER_LOST',
  PLAYER_CAUGHT: 'PLAYER_CAUGHT',
  CHECKER_ALERT: 'CHECKER_ALERT',   // {strength}
  CHECKER_WARP: 'CHECKER_WARP',     // teleport: true yoxa çıxır, false peyda olur
  CHECKER_STEP: 'CHECKER_STEP',
  CHECKER_ENTERED: 'CHECKER_ENTERED', // başqa otağa keçdi (qapı cırıltısı)
  CHECK_FOUND: 'CHECK_FOUND',       // {x, y, z}
  LAMP_FLICKER: 'LAMP_FLICKER',     // lampa obyekti
};

export class EventBus {
  constructor() { this.map = new Map(); }
  on(type, fn) { if (!this.map.has(type)) this.map.set(type, new Set()); this.map.get(type).add(fn); return () => this.map.get(type).delete(fn); }
  emit(type, payload) { const s = this.map.get(type); if (s) for (const fn of s) fn(payload); }
}
