// Ekrana çıxan bütün mətnlər, iki dildə. Yeni dil: TEXT-ə eyni açarlarla bölmə və index.html-dəki lang seçiminə düymə əlavə et.
export const TEXT = {
  az: {
    'menu.lead': 'Gecə kampusda tək qalmısan. Saat 00:00-dan əvvəl çıx!',
    'menu.step1': '3 Yaşıl Çek tap. Qırmızı ox yolu göstərir.', 'menu.step2': 'Çıxışa get və ekranda yazılan əmri yaz.', 'menu.step3': 'Checker səni axtarır. Yaxınlaşsa, masanın altında gizlən.',
    'menu.start': 'Oyuna başla', 'menu.fail': 'Yükləmə alınmadı',
    'key.move': 'yeri', 'key.look': 'ətrafa bax', 'key.run': 'qaç (səs salır)', 'key.use': 'götür, aç, gizlən', 'key.breath': 'gizlənəndə nəfəsini saxla', 'key.light': 'fənər', 'key.mute': 'səsi söndür', 'key.pause': 'fasilə',
    'pause.title': 'Fasilə', 'pause.lead': 'Oyun dayanıb.', 'pause.resume': 'Davam et', restart: 'Yenidən başla', again: 'Yenidən oyna', skip: 'Keç',
    'set.lang': 'Dil', 'set.level': 'Çətinlik (yeni oyundan)', 'set.sens': 'Siçan', 'set.bright': 'Parlaqlıq', 'set.volume': 'Səs',
    'level.easy': 'Asan', 'level.normal': 'Normal', 'level.nightmare': 'Kabus',
    'note.easy': '7 dəqiqə vaxt. Checker yavaşdır.', 'note.normal': '5 dəqiqə vaxt.', 'note.nightmare': '4 dəqiqə vaxt. Ox yoxdur, əmrləri özün bilməlisən.',
    'nogl.title': 'Oyun açılmadı', 'nogl.lead': 'Brauzerin ayarlarında aparat sürətləndirməsini (hardware acceleration) yandır və səhifəni yenilə.',

    'room.lab': 'Main Lab', 'room.peer': 'Peer Learning', 'room.server': 'Server Room', 'room.kitchen': 'Coffee Zone', 'room.event': 'Event Hall', 'room.exit': 'Main Exit',
    'room.corA': 'Koridor A', 'room.corB': 'Koridor B', 'room.corW': 'Qərb keçidi', 'room.corM': 'Orta keçid', 'room.corE': 'Şərq keçidi',

    'goal.readme': 'README ekranını oxu', 'goal.checks': 'Yaşıl Çek tap: {n}/3', 'goal.check': 'Yaşıl Çek: {room}', 'goal.terminal': 'Kompüterdə əmr yaz: {room}', 'goal.exit': 'Sonra çıxışa get', 'goal.run': 'QAÇ! Çıxışa get və əmri yaz',
    'goal.traces': 'Əlavə: dostlarının yerdəki əşyaları {n}/{need}', 'goal.rescue': 'Əlavə: {name} adlı dostunu xilas et, Koridor B, "{door}" qapısı',

    'do.check': 'Yaşıl Çeki götür', 'do.coffee': 'Kofe iç (5 saniyə sürətli qaç)', 'do.locked': 'Qapını aç', 'do.terminal': 'Kompüterdə əmr yaz', 'do.exit': 'Çıxış əmrini yaz', 'do.clue': 'README oxu', 'do.hide': 'Masanın altında gizlən', 'do.trace': 'Bax', 'do.unhide': 'Çıx',
    'bar.stamina': 'Güc', 'bar.coffee': 'Kofe', 'bar.breath': 'Nəfəs (Space düyməsini basıb saxla)',

    'tip.start': 'Yeri: W A S D. Ətrafa bax: siçan. Qırmızı oxa tərəf get və README ekranını oxu.', 'tip.startHard': 'Yeri: W A S D. Ətrafa bax: siçan. Arxandakı README ekranını oxu.',
    'tip.near': 'Checker yaxındadır! Uzaqlaş və ya masanın altında gizlən (E).', 'tip.run': 'Qaçanda səs çıxır, Checker eşidir. Gücün də azalır.', 'tip.breath': 'Checker yaxınlaşanda Space düyməsini basıb saxla: nəfəsini eşitməsin.', 'tip.drag': 'Ətrafa baxmaq üçün siçanın düyməsini basıb sürüşdür.',
    'msg.readme': '2 Yaşıl Çek bu otaqlardadır: {rooms}. Üçüncüsü üçün kompüterdə əmr yaz: {terminal}. Siyahı sağ yuxarıdadır.',
    'msg.check': 'Yaşıl Çek {n}/3', 'msg.final': '3/3! İndi çıxışa qaç! Checker arxandadır!', 'msg.lost': 'Checker səni itirdi, amma hələ axtarır.',
    'msg.breath': 'Checker nəfəsini eşitdi! Çıx və qaç!', 'msg.known': 'Checker bu masanı tanıyır! Başqa masa tap.', 'msg.habit': 'Eyni masada çox gizlənmə. Checker yadda saxlayır.',
    'msg.coffee': '5 saniyə çox sürətli qaça bilərsən!', 'msg.done': 'Bu kompüterdə iş bitib.', 'msg.signal': 'Kompüter səs saldı, Checker gəlir. Gizlən!', 'msg.reject': 'Qapı hələ açılmır. Tapılmalı Yaşıl Çek: {n}.', 'msg.mute': 'Səs söndürüldü', 'msg.unmute': 'Səs yandırıldı',
    'msg.traces': 'Tapılan əşyalar: {n}/{need}.', 'msg.reveal': '{name} sağdır! O, Koridor B-də "{door}" qapısının arxasındadır.', 'msg.saved': '{name}: "Gəldin! Gedək burdan!"',
    'warn.scan': 'Qırmızı işıqdan çıx!', 'tip.pod': 'Divarda kamera var! Qırmızı işığı yana çəkiləndə keç.', 'msg.walk': 'Kamera səni tapdı! Checker bura gəlir. Uzaqlaş!', 'msg.jump': 'Kamera səni tapdı! Checker yaxınlığa sıçradı!',
    'warn.denied': 'Qapı kilidlidir. Başqa yol tap.', 'warn.seen': 'Səni gördü! QAÇ!',

    'term.type': 'Bu əmri yaz və Enter bas:', 'term.hard': 'Lazımi əmri yaz və Enter bas. İpucu: help', 'term.foot': 'Çıxmaq üçün exit yaz.', 'term.hint': 'İpucu: {hint}', 'term.ok': '[OK] Əla!', 'term.bad': 'Səhv əmr: {cmd}', 'term.noise': 'Səs çıxdı, Checker eşidə bilər. Yenidən yaz.', 'term.whoami': 'hələ də buradasan',
    'task.run': 'Faylı işə salmağa icazə ver.', 'task.add': 'main.c faylını git-ə əlavə et.', 'task.branch': '"escape" adlı yeni branch yarat və ona keç.', 'task.read': 'green_check faylını oxumağa icazə ver.', 'task.push': 'Qapını açmaq üçün kodu göndər.', 'task.door': '"{door}" qapısını aç.', 'task.help': '{name}: "Kimsə var? Qapını aç!"',

    'say.1': 'Bir tapşırıq qaldı. Bitirək, gedək evə.', 'say.2': 'Checker yenə 0% göstərir.', 'say.3': 'Nə oldu? İşıqlar niyə söndü?', 'say.4': 'Sss... Koridorda kimsə var.', 'say.run': 'QAÇIN!',
    'win.lead': 'Çıxdın! Evə get və yat.', 'win.friend': 'Sən və {name} evə birlikdə gedirsiniz.', 'win.time': 'Qalan vaxt: {time}.', 'win.left': '{name} içəridə qaldı. Növbəti dəfə onu da xilas et.', 'win.hint': 'Dostlarından biri hələ içəridədir. Yerdəki əşyaları tap ({n}/{need}), onun yerini öyrənəcəksən.',
    'lose.lead': 'Həmişəlik kampusda qaldın.', 'lose.caught': 'Checker səni tutdu. Məsləhət: yaxınlaşanda masanın altında gizlən və nəfəsini saxla.', 'lose.time': 'Vaxt bitdi, qapılar bağlandı. Məsləhət: kofe iç, 5 saniyə çox sürətli qaçırsan.',
    'clue.title': 'README  (oxunmamış)', 'clue.1': 'Vaxt: 00:00-a qədər', 'clue.2': '3 Yaşıl Çek tap.', 'clue.3': 'Sonra çıxışa get.', 'clue.4': 'Checker səsə gəlir!',
  },
  en: {
    'menu.lead': 'You are alone on campus at night. Get out before 00:00!',
    'menu.step1': 'Find 3 Green Checks. The red arrow shows the way.', 'menu.step2': 'Go to the exit and type the command on the screen.', 'menu.step3': 'The Checker is looking for you. If it gets close, hide under a desk.',
    'menu.start': 'Start game', 'menu.fail': 'Could not load the game',
    'key.move': 'walk', 'key.look': 'look around', 'key.run': 'run (makes noise)', 'key.use': 'take, open, hide', 'key.breath': 'hold your breath while hiding', 'key.light': 'flashlight', 'key.mute': 'sound off', 'key.pause': 'pause',
    'pause.title': 'Paused', 'pause.lead': 'The game is stopped.', 'pause.resume': 'Continue', restart: 'Start again', again: 'Play again', skip: 'Skip',
    'set.lang': 'Language', 'set.level': 'Difficulty (from the next game)', 'set.sens': 'Mouse', 'set.bright': 'Brightness', 'set.volume': 'Sound',
    'level.easy': 'Easy', 'level.normal': 'Normal', 'level.nightmare': 'Nightmare',
    'note.easy': '7 minutes. The Checker is slow.', 'note.normal': '5 minutes.', 'note.nightmare': '4 minutes. No arrow, and you must know the commands.',
    'nogl.title': 'The game could not start', 'nogl.lead': 'Turn on hardware acceleration in your browser settings and reload the page.',

    'room.lab': 'Main Lab', 'room.peer': 'Peer Learning', 'room.server': 'Server Room', 'room.kitchen': 'Coffee Zone', 'room.event': 'Event Hall', 'room.exit': 'Main Exit',
    'room.corA': 'Corridor A', 'room.corB': 'Corridor B', 'room.corW': 'West passage', 'room.corM': 'Middle passage', 'room.corE': 'East passage',

    'goal.readme': 'Read the README screen', 'goal.checks': 'Find Green Checks: {n}/3', 'goal.check': 'Green Check: {room}', 'goal.terminal': 'Type a command: {room}', 'goal.exit': 'Then go to the exit', 'goal.run': 'RUN! Go to the exit and type the command',
    'goal.traces': "Extra: your friends' things on the floor {n}/{need}", 'goal.rescue': 'Extra: save your friend {name}, Corridor B, "{door}" door',

    'do.check': 'Take the Green Check', 'do.coffee': 'Drink coffee (run fast for 5 seconds)', 'do.locked': 'Open the door', 'do.terminal': 'Type a command', 'do.exit': 'Type the exit command', 'do.clue': 'Read README', 'do.hide': 'Hide under the desk', 'do.trace': 'Look', 'do.unhide': 'Come out',
    'bar.stamina': 'Energy', 'bar.coffee': 'Coffee', 'bar.breath': 'Breath (hold Space)',

    'tip.start': 'Walk: W A S D. Look around: mouse. Follow the red arrow and read the README screen.', 'tip.startHard': 'Walk: W A S D. Look around: mouse. Read the README screen behind you.',
    'tip.near': 'The Checker is close! Move away or hide under a desk (E).', 'tip.run': 'Running makes noise and the Checker hears it. It also uses energy.', 'tip.breath': 'When the Checker comes close, hold Space so it cannot hear you breathe.', 'tip.drag': 'To look around, hold the mouse button and drag.',
    'msg.readme': '2 Green Checks are in these rooms: {rooms}. For the third, type a command on the computer: {terminal}. Your list is at the top right.',
    'msg.check': 'Green Check {n}/3', 'msg.final': '3/3! Run to the exit now! The Checker is behind you!', 'msg.lost': 'The Checker lost you, but it is still looking.',
    'msg.breath': 'The Checker heard you breathe! Get out and run!', 'msg.known': 'The Checker knows this desk! Find another one.', 'msg.habit': 'Do not hide under the same desk too often. The Checker remembers.',
    'msg.coffee': 'You can run very fast for 5 seconds!', 'msg.done': 'This computer is done.', 'msg.signal': 'The computer made a noise and the Checker is coming. Hide!', 'msg.reject': 'The door will not open yet. Green Checks left to find: {n}.', 'msg.mute': 'Sound off', 'msg.unmute': 'Sound on',
    'msg.traces': 'Things found: {n}/{need}.', 'msg.reveal': '{name} is alive! Look behind the "{door}" door in Corridor B.', 'msg.saved': '{name}: "You came! Let\'s get out of here!"',
    'warn.scan': 'Get out of the red light!', 'tip.pod': 'There is a camera on the wall! Pass when its red light turns away.', 'msg.walk': 'A camera found you! The Checker is coming. Move away!', 'msg.jump': 'A camera found you! The Checker jumped close to you!',
    'warn.denied': 'This door is locked. Find another way.', 'warn.seen': 'It saw you! RUN!',

    'term.type': 'Type this command and press Enter:', 'term.hard': 'Type the right command and press Enter. For a hint: help', 'term.foot': 'To leave, type exit.', 'term.hint': 'Hint: {hint}', 'term.ok': '[OK] Great!', 'term.bad': 'Wrong command: {cmd}', 'term.noise': 'That made a noise. The Checker may hear it. Try again.', 'term.whoami': 'you are still here',
    'task.run': 'Allow this file to run.', 'task.add': 'Add main.c to git.', 'task.branch': 'Create a new branch called "escape" and switch to it.', 'task.read': 'Allow green_check to be read.', 'task.push': 'Send your code to open the door.', 'task.door': 'Open the "{door}" door.', 'task.help': '{name}: "Is anyone there? Open the door!"',

    'say.1': 'One task left. Let\'s finish it and go home.', 'say.2': 'The Checker still says 0%.', 'say.3': 'What happened? Why did the lights go out?', 'say.4': 'Shh... Someone is in the corridor.', 'say.run': 'RUN!',
    'win.lead': 'You got out! Go home and sleep.', 'win.friend': 'You and {name} go home together.', 'win.time': 'Time left: {time}.', 'win.left': '{name} is still inside. Save them next time.', 'win.hint': 'One of your friends is still inside. Find the things on the floor ({n}/{need}) to learn where.',
    'lose.lead': 'You are stuck in the campus forever.', 'lose.caught': 'The Checker caught you. Tip: when it gets close, hide under a desk and hold your breath.', 'lose.time': 'Time is up and the doors are locked. Tip: drink coffee to run very fast for 5 seconds.',
    'clue.title': 'README  (unread)', 'clue.1': 'Deadline: 00:00', 'clue.2': 'Find 3 Green Checks.', 'clue.3': 'Then go to the exit.', 'clue.4': 'The Checker hears you!',
  },
};

// Brauzerin dil siyahısında dəstəklədiyimiz ilk dil; heç biri yoxdursa, ingiliscə
export function detect(list = globalThis.navigator?.languages?.length ? navigator.languages : [globalThis.navigator?.language || 'en']) {
  for (const l of list) { const k = String(l).toLowerCase().split('-')[0]; if (k in TEXT) return k; }
  return 'en';
}
let now = detect();
export const lang = () => now;
export const t = (key, v = {}) => (TEXT[now][key] ?? key).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
export function setLang(l) {
  now = l in TEXT ? l : detect(); document.documentElement.lang = now;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
}
