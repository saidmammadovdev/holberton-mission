// PBR xəritələri kodla: təkrarlanan fBm səs-küyü -> hündürlük -> normal / roughness / bump.
import * as THREE from 'three';

const N = 256;
// Kənarları birləşən dəyər səs-küyü (freq tam ədəd olduğundan tekstura tikişsiz təkrarlanır)
export function fbm(freq, octaves, gain = .5) {
  const out = new Float32Array(N * N); let amp = 1, sum = 0;
  for (let o = 0; o < octaves; o++, freq *= 2, amp *= gain) {
    const g = new Float32Array(freq * freq); for (let i = 0; i < g.length; i++) g[i] = Math.random();
    sum += amp;
    for (let y = 0; y < N; y++) {
      const fy = y / N * freq, y0 = fy | 0, y1 = (y0 + 1) % freq; let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < N; x++) {
        const fx = x / N * freq, x0 = fx | 0, x1 = (x0 + 1) % freq; let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
        const a = g[y0 * freq + x0], b = g[y0 * freq + x1], c = g[y1 * freq + x0], d = g[y1 * freq + x1];
        out[y * N + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

// Mövcud naxışın parlaqlığını hündürlük kimi oxuyur: xalçanın zolağı, plitənin tikişi relyeflə üst-üstə düşür
export function heightOf(tex, detail, amount = .25) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(tex.image, 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data, h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = ((N - 1 - y) * N + x) * 4, k = y * N + x; h[k] = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255 * (1 - amount) + detail[k] * amount; }
  return h;
}

const data = (px) => {
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
export function normalMap(h, strength) {
  const px = new Uint8Array(N * N * 4), w = N - 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (h[y * N + ((x - 1) & w)] - h[y * N + ((x + 1) & w)]) * strength, dy = (h[((y - 1) & w) * N + x] - h[((y + 1) & w) * N + x]) * strength, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    px[i] = (dx * l * .5 + .5) * 255; px[i + 1] = (dy * l * .5 + .5) * 255; px[i + 2] = (l * .5 + .5) * 255; px[i + 3] = 255;
  }
  return data(px);
}
// Çökək yer (h kiçik) daha kobud, çıxıntı daha hamar
export function grayMap(h, at0, at1) {
  const px = new Uint8Array(N * N * 4);
  for (let i = 0; i < h.length; i++) { const v = Math.max(0, Math.min(1, at0 + (at1 - at0) * h[i])) * 255; px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; px[i * 4 + 3] = 255; }
  return data(px);
}
// fn(i) -> [r, g, b] (0-255, sRGB)
export function colorMap(fn) {
  const px = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const c = fn(i); px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255; }
  const t = data(px); t.colorSpace = THREE.SRGBColorSpace; return t;
}
