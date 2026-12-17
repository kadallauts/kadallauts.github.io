/**
 * Lingkari Kata yang Sama — Bank Kata Orisinal (3 Seri × 10 Kata KVKV)
 * Target usia: 3–6 tahun (pra-membaca / literasi awal).
 * 100% kata baru & orisinal, terstruktur siap integrasi suara ElevenLabs.
 */
(function (global) {
  const NS = (global.LingkariKata = global.LingkariKata || {});

  const CRAYON_PALETTE = [
    { id: 'coral',  hex: '#E4573D', soft: '#FDEAE5', ink: '#9E2B19', wrapper: '#C94129', label: 'Merah Koral' },
    { id: 'sky',    hex: '#2589BD', soft: '#E3F3FC', ink: '#14557A', wrapper: '#1B6F9C', label: 'Biru Langit' },
    { id: 'leaf',   hex: '#3A9D58', soft: '#E4F6E9', ink: '#1F6635', wrapper: '#2B8045', label: 'Hijau Daun' },
    { id: 'honey',  hex: '#E68A1E', soft: '#FEF2DE', ink: '#945208', wrapper: '#C47010', label: 'Oranye Madu' },
    { id: 'berry',  hex: '#8454B8', soft: '#F1E9FA', ink: '#4F2B78', wrapper: '#6B3E9E', label: 'Ungu Berry' }
  ];

  const PACKS = [
    {
      id: 'hewan',
      title: 'Hewan & Alam',
      accent: '#E4573D',
      accentSoft: '#FDEAE5',
      accentBorder: '#F5B8AB',
      image: 'assets/images/pack-hewan.jpg',
      defaultCrayon: 'coral',
      rows: [
        { word: 'sapi', syllables: 'sa-pi', distractors: ['sawi', 'sepi', 'saku'] },
        { word: 'kuda', syllables: 'ku-da', distractors: ['kura', 'kutu', 'kayu'] },
        { word: 'rusa', syllables: 'ru-sa', distractors: ['rasa', 'roda', 'rupa'] },
        { word: 'kera', syllables: 'ke-ra', distractors: ['kura', 'kota', 'kayu'] },
        { word: 'cumi', syllables: 'cu-mi', distractors: ['cuci', 'cuka', 'duri'] },
        { word: 'lele', syllables: 'le-le', distractors: ['lupa', 'lima', 'luka'] },
        { word: 'naga', syllables: 'na-ga', distractors: ['nada', 'nama', 'nona'] },
        { word: 'batu', syllables: 'ba-tu', distractors: ['baru', 'bata', 'bahu'] },
        { word: 'kayu', syllables: 'ka-yu', distractors: ['kaki', 'kaca', 'kuda'] },
        { word: 'padi', syllables: 'pa-di', distractors: ['pagi', 'paku', 'palu'] }
      ]
    },
    {
      id: 'makanan',
      title: 'Makanan & Minuman',
      accent: '#1F8E88',
      accentSoft: '#E2F6F4',
      accentBorder: '#9FDCD6',
      image: 'assets/images/pack-makanan.jpg',
      defaultCrayon: 'sky',
      rows: [
        { word: 'roti', syllables: 'ro-ti', distractors: ['roda', 'rapi', 'ratu'] },
        { word: 'susu', syllables: 'su-su', distractors: ['suku', 'saku', 'soto'] },
        { word: 'keju', syllables: 'ke-ju', distractors: ['kayu', 'kera', 'kutu'] },
        { word: 'sate', syllables: 'sa-te', distractors: ['satu', 'sapi', 'sawi'] },
        { word: 'soto', syllables: 'so-to', distractors: ['sofa', 'susu', 'saku'] },
        { word: 'gula', syllables: 'gu-la', distractors: ['guru', 'gigi', 'guci'] },
        { word: 'tahu', syllables: 'ta-hu', distractors: ['tali', 'topi', 'tamu'] },
        { word: 'sawi', syllables: 'sa-wi', distractors: ['sapi', 'sate', 'saku'] },
        { word: 'kopi', syllables: 'ko-pi', distractors: ['kota', 'koki', 'kaki'] },
        { word: 'madu', syllables: 'ma-du', distractors: ['maju', 'mama', 'malu'] }
      ]
    },
    {
      id: 'benda',
      title: 'Benda & Tubuh',
      accent: '#D98218',
      accentSoft: '#FDF2DF',
      accentBorder: '#F3CD92',
      image: 'assets/images/pack-benda.jpg',
      defaultCrayon: 'honey',
      rows: [
        { word: 'topi', syllables: 'to-pi', distractors: ['tali', 'tahu', 'toko'] },
        { word: 'dasi', syllables: 'da-si', distractors: ['dadu', 'duri', 'dara'] },
        { word: 'pita', syllables: 'pi-ta', distractors: ['peta', 'padi', 'pipi'] },
        { word: 'palu', syllables: 'pa-lu', distractors: ['paku', 'padi', 'pipa'] },
        { word: 'roda', syllables: 'ro-da', distractors: ['roti', 'rusa', 'rasa'] },
        { word: 'tali', syllables: 'ta-li', distractors: ['topi', 'tahu', 'tari'] },
        { word: 'kaca', syllables: 'ka-ca', distractors: ['kaki', 'kayu', 'kata'] },
        { word: 'kaki', syllables: 'ka-ki', distractors: ['kaca', 'koki', 'kayu'] },
        { word: 'gigi', syllables: 'gi-gi', distractors: ['gula', 'guru', 'guci'] },
        { word: 'jari', syllables: 'ja-ri', distractors: ['jamu', 'jala', 'jahe'] }
      ]
    }
  ];

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * Membangun daftar soal teracak dengan posisi jawaban merata (tidak monoton di kolom yang sama).
   */
  function buildPackSession(pack, shuffleRows = false) {
    const baseRows = shuffleRows ? shuffleArray(pack.rows) : pack.rows.slice();
    let lastCorrectCol = -1;

    return baseRows.map((item, idx) => {
      let options = shuffleArray([item.word, ...item.distractors]);
      let correctIndex = options.indexOf(item.word);
      if (correctIndex === lastCorrectCol) {
        const swapWith = (correctIndex + 1 + Math.floor(Math.random() * 3)) % 4;
        const tmp = options[correctIndex];
        options[correctIndex] = options[swapWith];
        options[swapWith] = tmp;
        correctIndex = swapWith;
      }
      lastCorrectCol = correctIndex;

      return {
        id: `${pack.id}-${item.word}-${idx}`,
        index: idx,
        target: item.word,
        syllables: item.syllables,
        audioSrc: `assets/audio/words/${item.word}.mp3`,
        options,
        solved: false,
        solvedCrayonHex: null
      };
    });
  }

  NS.CRAYON_PALETTE = CRAYON_PALETTE;
  NS.PACKS = PACKS;
  NS.buildPackSession = buildPackSession;
})(window);
