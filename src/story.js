// Dostların adları və qoyub getdikləri əşyalar. Adları və mətnləri istədiyin kimi dəyiş, sonra npm run build.
// Sıra açılış səhnəsindəki dostlarla eynidir. kind: phone | note | laptop
export const FRIENDS = [
  { name: 'Elvin', kind: 'phone', az: 'Elvinin telefonu. Göndərilməmiş mesaj: "Qapıya çatdım, amma o burad..."', en: 'Elvin\'s phone. Unsent message: "I reached the door, but it is alrea..."' },
  { name: 'Nigar', kind: 'laptop', az: 'Nigarın laptopu. Son yazısı: "Heç kim tək qalmasın."', en: 'Nigar\'s laptop. The last note says: "Nobody stays alone."' },
  { name: 'Tural', kind: 'note', az: 'Turalın yazdığı vərəq: "O, səsə gəlir. Qaçmayın. Nəfəsinizi sax..."', en: 'A note from Tural: "It follows noise. Do not run. Hold your bre..."' },
  { name: 'Aysel', kind: 'phone', az: 'Ayselin telefonu. 7 buraxılmış zəng, hamısı 0000 nömrəsindən.', en: 'Aysel\'s phone. 7 missed calls, all from the number 0000.' },
  { name: 'Rauf', kind: 'laptop', az: 'Raufun laptopu. Son yazısı: "O, ekrandan mənə baxır."', en: 'Rauf\'s laptop. The last note says: "It is looking at me from the screen."' },
];
// Açılışda Checker-in apardığı adam. Telefonunu və özünü tapmaq gizli sonluğu açır (lost.js)
export const LOST = { name: 'Samir', az: 'Samirin telefonu. Göndərilməmiş mesaj: "arxamdadır". Checker onu aparmışdı!', en: 'Samir\'s phone. Unsent message: "it is behind me". The Checker took him!' };
export const NEED = 3; // neçə əşyadan sonra dostun yeri məlum olur
