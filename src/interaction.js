// E düyməsi: ekranın mərkəzindən atılan şüa (THREE.Raycaster) görünməz hədəf qutularını yoxlayır.
import * as THREE from 'three';
import { CFG } from './config.js';

const SIZE = { check: [.6, .7, .6], coffee: [.32, .34, .32], terminal: [.9, 1, 1.4], exit: [.7, 1, .6], door: [2, 2.3, .3], clue: [.8, .7, .5], hide: [0, 1.5, 0], locked: [2, 2.3, .3], trace: [.55, .6, .55], gun: [.4, .34, .4], cell: [.32, .34, .32], duck: [.34, .36, .34], torch: [.32, .3, .32], usb: [.32, .3, .32], card: [.34, .3, .34], phone: [.55, .6, .55], lost: [.9, 1.9, .9] };

export class Interactor {
  constructor(items, nav, camera) {
    this.nav = nav; this.cam = camera; this.ray = new THREE.Raycaster(); this.ray.far = CFG.player.reach + .5; this.mid = new THREE.Vector2(); this.hits = [];
    const box = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshBasicMaterial();
    this.proxies = items.map(i => {
      const m = new THREE.Mesh(box, mat), s = SIZE[i.shape || i.type]; m.scale.set(i.w || s[0], s[1], i.d || s[2]); m.userData = i; return m;
    }); this.sync();
  }
  // Əşyaların yeri dəyişəndə hədəf qutuları da köçür
  sync() { for (const m of this.proxies) { const i = m.userData; m.position.set(i.x, i.type === 'hide' ? .75 : i.type === 'trace' || i.type === 'phone' ? .25 : i.y, i.z); m.updateMatrixWorld(); } }
  pick(player) {
    this.cam.updateMatrixWorld(); this.ray.setFromCamera(this.mid, this.cam); this.hits.length = 0; this.ray.intersectObjects(this.proxies, false, this.hits);
    let desk = null;
    for (const h of this.hits) {
      const i = h.object.userData; if (i.used || i.off || !this.nav.clear(player.pos.x, player.pos.z, h.point.x, h.point.z)) continue;
      if (i.type !== 'hide') return i; // əşya altındakı masadan üstündür
      desk = desk || i;
    }
    return desk;
  }
}
