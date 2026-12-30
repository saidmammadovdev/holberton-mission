// Oyunun bütün balans parametrləri bir yerdə.
// Checker-in vəziyyət maşını (FSM)
export const STATE = { PATROL: 'PATROL', INVESTIGATE_NOISE: 'INVESTIGATE_NOISE', CHASE: 'CHASE', SEARCH: 'SEARCH', AMBUSH: 'AMBUSH' };

export const CFG = {
  time: 300,                 // saniyə: 05:00 -> 00:00
  player: {
    height: 1.65, hideHeight: 0.5, radius: 0.28,
    walk: 2.7, sprint: 4.7, coffee: 5.6,
    drain: 20, regen: 13, regenDelay: 0.8, exhaustedUntil: 25,
    coffeeTime: 5, reach: 2.1, breath: 7, rush: .4, torch: 110, refill: .6, // torch: fənər batareyası (san), refill: bir batareyanın payı
    // breath: nəfəs saxlama (san), rush: son qaçışda stamina sərfi
  },
  // Əşyalar (1, 2, 3, 4). usb: kameraların sönük qaldığı vaxt (san). stun: donma (san), stunHunt: son qaçışda, noise: səsin eşidildiyi məsafə, coffee: cibə neçə stəkan sığır
  gear: { gun: { range: 7, radius: .6, start: 2, max: 3, cool: 1, stun: 5, stunHunt: 2.5, noise: 14 }, duck: { speed: 8.5, noise: 24 }, coffee: 3, usb: 20 },
  checker: {
    spawn: [42.5, 24.5],
    patrol: 1.8, investigate: 3.0, chase: 4.15, search: 2.0,
    viewLit: 13, viewDark: 7.5, viewCos: 0.42, senseRadius: 1.7,
    reaction: 0.35, memory: 1.4, searchTime: 9, catchDist: 0.95, headTrack: 18, hunt: 3.85, typeTime: 11, learnAt: 3, ambush: .22, ambushWait: [9, 17], hearBreath: 3.2, hearGasp: 9, // başın oyunçuya çevrildiyi məsafə
  },
  // Saniyədə artım/azalma. first, gap: yalançı səslərin arası (saniyə), stress artdıqca qısalır
  sanity: { rate: 1, dark: .045, near: 10, monster: .16, chase: .06, calm: .035, denied: .1, first: [18, 30], gap: [16, 38] },
  dark: 20,                                              // ikinci Yaşıl Çekdən sonra tam qaranlıq (san)
  cry: { first: [40, 60], gap: [38, 62], real: .5 },     // "Kömək edin!!!": saniyələr və əsl dostun payı (qalanı Checker-in təqlididir)
  whisper: { first: [22, 32], gap: [32, 55], show: 4.5 }, // oyunçuya yazan monitorlar
  noise: { door: 6, sprint: 13, walk: 2.6, puzzle: 200, wrong: 200 },
  camera: { fov: 74, sprintFov: 9, coffeeFov: 14, shake: .011 },
  // Atmosfer. lit: açılış səhnəsinin işıq sönənə qədərki hissəsi, dark: oyunun özü
  light: {
    color: 0x020204, exposure: .65,
    dark: { hemi: .04, env: .012, fog: .14 }, lit: { hemi: 2.4, env: .3, fog: .03 }, run: { hemi: .04, env: .012, fog: .06 },
    ceiling: { intensity: .4, distance: 6 }, ceilingLit: { intensity: 8, distance: 9 }, alarm: { intensity: 9, distance: 9 }, local: 4.5, // local: ekran, işarə və Yaşıl Çeklərin öz işığı
    flash: { intensity: 260, distance: 14, angle: Math.PI / 7, penumbra: .7, decay: 2 },
  },
  post: { ao: 1, bloom: .42, grain: .1, vignette: .96, aberration: .0025, aberrationDanger: .032, blur: .034 },
  pod: { max: 9, count: 5, range: 6.5, half: .38, time: 1.7, turn: .7, speed: .75, cool: 16, rest: 7, jump: .35 }, // divar kameraları: time - skan (san), jump - teleport ehtimalı
  arrow: true, map: true,
  poolLights: 6,
  maxPixelRatio: 1.5,
};
