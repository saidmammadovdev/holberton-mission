// file:// altında fetch bloklanır, ona görə mp3-lər və checker.glb (varsa) base64 kimi dist/audio.js-ə yığılır.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
const dir = new URL('../assets/audio/', import.meta.url), out = {};
for (const f of (await readdir(dir).catch(() => [])).filter(f => f.endsWith('.mp3'))) out[f.slice(0, -4)] = (await readFile(new URL(f, dir))).toString('base64');
const model = await readFile(new URL('../assets/models/checker.glb', import.meta.url)).catch(() => null);
await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
await writeFile(new URL('../dist/audio.js', import.meta.url), `window.MISSION_AUDIO=${JSON.stringify(out)};` + (model ? `window.MISSION_MODEL=${JSON.stringify(model.toString('base64'))};` : ''));
console.log(`dist/audio.js: ${Object.keys(out).length} səs${model ? ', checker.glb' : ''}`);
