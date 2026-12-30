// Post-processing: səhnə -> GTAO -> Bloom -> tone mapping -> (aberration + grain + vignette bir keçiddə)
import * as THREE from 'three';
import { EffectComposer } from '../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/jsm/postprocessing/OutputPass.js';
import { GTAOPass } from '../vendor/jsm/postprocessing/GTAOPass.js';
import { CFG } from './config.js';
import { AO_LAYER } from './occlusion.js';

const Film = {
  name: 'FilmShader',
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, aberration: { value: 0 }, grain: { value: 0 }, vignette: { value: 0 }, blur: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time, aberration, grain, vignette, blur; varying vec2 vUv;
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main(){
      vec2 d = vUv - .5; float r2 = dot(d, d); vec2 o = d * (r2 * 2. + .15) * aberration;
      vec3 c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
      // Stress: kənarlar bulanır, mərkəz aydın qalır
      float edge = blur * smoothstep(.02, .22, r2);
      if (edge > .0004) { vec3 s = c; for (int i = 0; i < 10; i++) { float a = float(i) * 2.4, k = sqrt((float(i) + .5) / 10.) * edge; s += texture2D(tDiffuse, vUv + vec2(cos(a) * .6, sin(a)) * k).rgb; } c = s / 11.; }
      float n = hash(gl_FragCoord.xy + fract(time) * 917.) - .5, l = dot(c, vec3(.3, .59, .11));
      c += n * grain * (1.15 - l);
      c *= 1. - vignette * smoothstep(.07, .46, r2);
      gl_FragColor = vec4(c, 1.);
    }`,
};

export class Post {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    const c = this.composer = new EffectComposer(renderer, rt); c.addPass(new RenderPass(scene, camera));
    // Künc kölgələnməsi yarım ayırdetmədə hesablanır
    const ao = this.ao = new GTAOPass(scene, camera, 4, 4); const size = ao.setSize.bind(ao); ao.setSize = (w, h) => size(Math.max(2, w >> 1), Math.max(2, h >> 1));
    // Səhnənin ikinci çəkilişi: yalnız iri obyektlər, kölgə xəritələri isə artıq hazırdır
    const draw = ao._renderOverride.bind(ao); ao._renderOverride = (r, ...a) => { const mask = camera.layers.mask, shadow = r.shadowMap.autoUpdate; camera.layers.set(AO_LAYER); r.shadowMap.autoUpdate = false; draw(r, ...a); camera.layers.mask = mask; r.shadowMap.autoUpdate = shadow; };
    ao.updateGtaoMaterial({ radius: .55, distanceExponent: 1.4, thickness: 1, scale: 1.25, samples: 8 }); ao.blendIntensity = CFG.post.ao; c.addPass(ao);
    c.addPass(this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), CFG.post.bloom, .55, .78));
    c.addPass(new OutputPass()); c.addPass(this.film = new ShaderPass(Film));
    this.film.uniforms.grain.value = CFG.post.grain; this.film.uniforms.vignette.value = CFG.post.vignette;
    this.quality = 2; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.ca = 0;
  }
  setSize(w, h, ratio) { this.composer.setPixelRatio(ratio); this.composer.setSize(w, h); }
  // Yük artanda əvvəl AO, sonra bloom sönür
  lower() { if (!this.quality) return false; this.quality--; this.ao.enabled = this.quality > 1; this.bloom.enabled = this.quality > 0; return true; }
  update(dt, danger, stress = 0) {
    this.film.uniforms.blur.value = CFG.post.blur * Math.max(0, (stress - .15) / .85); this.film.uniforms.vignette.value = Math.min(1, CFG.post.vignette + stress * .04);
    this.ca += ((this.calm ? 0 : CFG.post.aberration + danger * danger * CFG.post.aberrationDanger) - this.ca) * (1 - Math.exp(-6 * dt));
    const u = this.film.uniforms; u.aberration.value = this.ca; if (!this.calm) u.time.value = (u.time.value + dt) % 10;
  }
  render() { this.composer.render(); }
}
