// Hər oyunun təsadüfi planı: Çeklər, terminal, kilidli qapılar, kofelər, izlər və xilas ediləcək dost.
// Three.js-dən asılı deyil; test yüzlərlə planın keçilə bilən olduğunu yoxlayır.
import { START, CHECK_SPOTS, TERMINALS, DOORS, SIDE_DOORS, COFFEE_SPOTS, TRACE_SPOTS, ITEM_SPOTS, POD_SPOTS, LOST_SPOTS } from './layout.js';

const far = (a, b, d) => Math.hypot(a.x - b.x, a.z - b.z) >= d;

// Hər otaqda neçə açıq giriş qalır
export function exitsLeft(locks) {
  const n = { lab: 3, peer: 3, server: 2, kitchen: 2, event: 3, exit: 2 }; // exit: geniş giriş
  for (const id of locks) for (const r of DOORS.find(d => d.id === id).rooms) if (r in n) n[r]--;
  return n;
}

// Kameralar bir-birindən ən azı 6 m aralı olur
function pickPods(shuffle, n) {
  let best = []; for (let k = 0; k < 60 && best.length < n; k++) { const out = []; for (const i of shuffle(POD_SPOTS.map((_, i) => i))) if (out.length < n && out.every(j => far(POD_SPOTS[i], POD_SPOTS[j], 6))) out.push(i); if (out.length > best.length) best = out; }
  return best;
}

// 12 yer: 2 şoker patronu, 3 ördək, 4 fənər batareyası, 2 USB, 1 açar-kart
const deal = (s) => ({ cells: s.slice(0, 2), ducks: s.slice(2, 5), torches: s.slice(5, 9), usbs: s.slice(9, 11), cards: s.slice(11, 12) });

// Toxumlu təsadüf: co-op-da hamıda eyni plan
export const seeded = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function makePlan(rnd = Math.random, pods = 7) {
  const pick = (a) => a[rnd() * a.length | 0], shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (let k = 0; k < 300; k++) {
    const terminal = pick(TERMINALS), [a, b] = shuffle(CHECK_SPOTS), locks = shuffle(DOORS).slice(0, 3).map(d => d.id), n = exitsLeft(locks);
    if (a.room === b.room || a.room === terminal.room || b.room === terminal.room || !far(a, START, 7) || !far(b, START, 7) || !far(a, b, 9)) continue;
    // Terminal səs salır, ona görə onun otağından həmişə iki çıxış olmalıdır
    if (n[terminal.room] < 2 || n.lab < 2 || Object.values(n).some(v => v < 1)) continue;
    const busy = [a, b, terminal], free = (list, m) => { const out = []; for (const s of shuffle(list)) if (out.length < m && busy.every(o => far(s, o, 1))) { out.push(s); busy.push(s); } return out; };
    const coffees = free(COFFEE_SPOTS, 5), traces = free(TRACE_SPOTS, 5), extra = free(ITEM_SPOTS, 12), lost = free(LOST_SPOTS, 2);
    return { pods: pickPods(shuffle, pods), terminal, checks: [a, b], locks, coffees, traces, lost, ...deal(extra), rescue: { door: pick(SIDE_DOORS).id, friend: rnd() * 5 | 0 } };
  }
  return BASE_PLAN;
}
// Dəyişməz plan: ehtiyat və yoxlama üçün
export const BASE_PLAN = { pods: [], terminal: TERMINALS[0], checks: [CHECK_SPOTS[0], CHECK_SPOTS[1]], locks: ['kitchen-n', 'event-e'], coffees: COFFEE_SPOTS.slice(0, 5), traces: TRACE_SPOTS.slice(0, 5), lost: LOST_SPOTS.slice(0, 2), ...deal(ITEM_SPOTS), rescue: { door: 'storage', friend: 1 } };
