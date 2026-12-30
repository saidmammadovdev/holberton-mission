// FOV və kamera titrəyişi. Titrəyiş yalnız render anında əlavə olunur, baxış bucağını dəyişmir.
import { CFG } from './config.js';

export class CameraFX {
  constructor(camera) { this.cam = camera; this.fov = CFG.camera.fov; this.t = 0; this.amp = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }
  update(dt, player, danger) {
    const C = CFG.camera, fast = player.sprinting && player.moving, want = C.fov + (fast ? (player.coffee ? C.coffeeFov : C.sprintFov) : 0);
    this.fov += (want - this.fov) * (1 - Math.exp(-(fast ? 6 : 4) * dt)); this.t += dt;
    this.amp += ((this.calm ? 0 : danger * danger * C.shake) - this.amp) * (1 - Math.exp(-5 * dt));
    if (Math.abs(this.cam.fov - this.fov) > .01) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); }
  }
  apply() {
    const { rotation: r, position: p } = this.cam, t = this.t, a = this.amp;
    this.rx = r.x; this.ry = r.y; this.rz = r.z; this.py = p.y;
    r.x += (Math.sin(t * 31) + Math.sin(t * 47.3) * .6) * a; r.y += (Math.sin(t * 27.7 + 1) + Math.sin(t * 53.1) * .5) * a; r.z += Math.sin(t * 23.3 + 2) * a * 1.3; p.y += Math.sin(t * 38) * a * .8;
  }
  restore() { this.cam.rotation.set(this.rx, this.ry, this.rz); this.cam.position.y = this.py; }
  reset() { this.amp = 0; this.fov = CFG.camera.fov; }
}
