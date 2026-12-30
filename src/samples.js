// assets/audio/*.mp3 yükləyicisi. Tapılmayan fayl null qalır və audio.js onu sintezlə əvəz edir.
export const SAMPLES = ['ambience_hum', 'heartbeat', 'footstep_player', 'checker_step', 'door_creak', 'keyboard_error', 'flashlight_click', 'jumpscare'];

const bytes = async (name) => {
  const b64 = window.MISSION_AUDIO?.[name]; // file:// yığımı
  if (b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  if (location.protocol === 'file:') return null;
  const r = await fetch(`assets/audio/${name}.mp3`); return r.ok ? r.arrayBuffer() : null;
};
// Səhifə açılanda endirilir, dekod isə istifadəçi klikindən sonra (AudioContext yarananda) olur
const raw = SAMPLES.map(n => bytes(n).catch(() => null));

export async function decodeAll(ctx, onReady) {
  await Promise.all(SAMPLES.map(async (name, i) => {
    const data = await raw[i]; if (!data) { console.info(`[audio] ${name}.mp3 yoxdur, sintez işləyir`); return; }
    try { onReady(name, await ctx.decodeAudioData(data.slice(0))); } catch { console.info(`[audio] ${name}.mp3 oxunmadı, sintez işləyir`); }
  }));
}
