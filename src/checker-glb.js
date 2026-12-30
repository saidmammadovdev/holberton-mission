// İstəyə bağlı xarici model: assets/models/checker.glb. Yoxdursa null qaytarır və prosedural bədən qalır.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import { STATE as S } from './config.js';

const URL_ = 'assets/models/checker.glb', HEIGHT = 2.25, FADE = .35;
// Klip adları (Mixamo və s.) vəziyyətə görə axtarılır, birinci tapılan götürülür
const CLIPS = {
  [S.PATROL]: [/patrol/i, /walk/i, /limp/i], [S.INVESTIGATE_NOISE]: [/investigate/i, /patrol/i, /walk/i],
  [S.CHASE]: [/chase/i, /run/i, /sprint/i, /attack/i], [S.SEARCH]: [/search/i, /look/i, /idle/i, /walk/i], [S.AMBUSH]: [/idle/i, /look/i, /search/i, /walk/i],
};
const PACE = { [S.PATROL]: 1.8, [S.INVESTIGATE_NOISE]: 3, [S.CHASE]: 4.15, [S.SEARCH]: 2, [S.AMBUSH]: 1.8 };

async function bytes() {
  const b64 = window.MISSION_MODEL; if (b64) return Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer; // file:// yığımı
  if (location.protocol === 'file:') return null;
  const r = await fetch(URL_); return r.status === 200 ? r.arrayBuffer() : null;
}

export async function loadModel() {
  try { const data = await bytes(); return data && wrapModel(await new GLTFLoader().parseAsync(data, '')); }
  catch (e) { console.info('[model] checker.glb oxunmadı, prosedural model qalır:', e.message); return null; }
}

function wrapModel({ scene, animations }) {
  const root = new THREE.Group(), box = new THREE.Box3().setFromObject(scene), k = HEIGHT / (box.max.y - box.min.y || 1); scene.scale.multiplyScalar(k); scene.position.y -= box.min.y * k; root.add(scene);
  let bone = null; scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } if (!bone && /head/i.test(o.name) && !/end|top/i.test(o.name)) bone = o; });
  const mixer = new THREE.AnimationMixer(scene), actions = {}; let now = null, state = null;
  for (const s in CLIPS) { const clip = CLIPS[s].map(r => animations.find(a => r.test(a.name))).find(Boolean) || animations[0]; if (clip) actions[s] = mixer.clipAction(clip); }
  const q = new THREE.Quaternion(), pq = new THREE.Quaternion(), pos = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  return {
    root, headY: HEIGHT * .88, get clip() { return now?.getClip().name; },
    play(s) {
      if (s === state) return; state = s; const next = actions[s]; if (!next || next === now) return;
      next.reset().setEffectiveWeight(1).play(); if (now) now.crossFadeTo(next, FADE, true); now = next;
    },
    update(dt, speed) { mixer.timeScale = speed > .2 ? Math.max(.4, speed / PACE[state]) : /idle|search|look/i.test(this.clip || '') ? 1 : .15; mixer.update(dt); },
    // Klipin üstündən baş sümüyünü hədəfə döndərir və projektoru başa bağlayır
    aim(m, bodyYaw, yaw, pitch) {
      m.head.rotation.set(pitch, yaw, 0); if (!bone) return;
      e.set(0, bodyYaw + yaw, 0); q.setFromEuler(e); e.set(pitch, 0, 0); q.multiply(new THREE.Quaternion().setFromEuler(e)); e.set(0, -bodyYaw, 0); q.multiply(new THREE.Quaternion().setFromEuler(e));
      bone.parent.updateWorldMatrix(true, false); bone.parent.getWorldQuaternion(pq); bone.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
      bone.getWorldPosition(pos); m.group.worldToLocal(pos); m.head.position.copy(pos);
    },
  };
}
