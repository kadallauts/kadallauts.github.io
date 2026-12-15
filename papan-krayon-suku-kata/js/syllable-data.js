/**
 * 100% Original Indonesian Syllable Learning Packs
 * Series: ba, da, ka, la, na, pa, ra, sa (distinct original set)
 */
(function (global) {
  const NS = (global.PapanSukuKata = global.PapanSukuKata || {});

  const CRAYON_PALETTE = [
    { id: 'coral',  name: 'Merah Stroberi', hex: '#E04F3E', soft: '#FCE8E5', dark: '#B43527' },
    { id: 'teal',   name: 'Biru Laut',      hex: '#1E8E8E', soft: '#E3F5F4', dark: '#136666' },
    { id: 'amber',  name: 'Oranye Jeruk',   hex: '#E2841B', soft: '#FEF2E0', dark: '#B5630A' },
    { id: 'green',  name: 'Hijau Apel',     hex: '#3E9B4F', soft: '#E7F6EA', dark: '#297236' },
    { id: 'plum',   name: 'Ungu Anggur',    hex: '#7C4DB5', soft: '#F1EAFA', dark: '#5B328E' },
    { id: 'berry',  name: 'Pink Permen',    hex: '#D6457E', soft: '#FBE8F0', dark: '#A62B5C' }
  ];

  const VOWELS = ['a', 'i', 'u', 'e', 'o'];

  function makeSeries(consonant) {
    return VOWELS.map((v) => consonant + v);
  }

  const SYLLABLE_PACKS = [
    {
      id: 'bd',
      title: 'Seri B & D',
      subtitle: 'ba bi bu be bo • da di du de do',
      badge: 'b • d',
      color: '#E04F3E',
      softBg: '#FFF0ED',
      groups: [
        { consonant: 'b', ringColor: '#1E8E8E', ringSoft: '#E3F5F4', syllables: makeSeries('b') },
        { consonant: 'd', ringColor: '#E04F3E', ringSoft: '#FCE8E5', syllables: makeSeries('d') }
      ]
    },
    {
      id: 'kl',
      title: 'Seri K & L',
      subtitle: 'ka ki ku ke ko • la li lu le lo',
      badge: 'k • l',
      color: '#1E8E8E',
      softBg: '#E8F7F6',
      groups: [
        { consonant: 'k', ringColor: '#7C4DB5', ringSoft: '#F1EAFA', syllables: makeSeries('k') },
        { consonant: 'l', ringColor: '#3E9B4F', ringSoft: '#E7F6EA', syllables: makeSeries('l') }
      ]
    },
    {
      id: 'np',
      title: 'Seri N & P',
      subtitle: 'na ni nu ne no • pa pi pu pe po',
      badge: 'n • p',
      color: '#E2841B',
      softBg: '#FFF4E5',
      groups: [
        { consonant: 'n', ringColor: '#E2841B', ringSoft: '#FEF2E0', syllables: makeSeries('n') },
        { consonant: 'p', ringColor: '#D6457E', ringSoft: '#FBE8F0', syllables: makeSeries('p') }
      ]
    },
    {
      id: 'rs',
      title: 'Seri R & S',
      subtitle: 'ra ri ru re ro • sa si su se so',
      badge: 'r • s',
      color: '#3E9B4F',
      softBg: '#EAF8EC',
      groups: [
        { consonant: 'r', ringColor: '#3E9B4F', ringSoft: '#E7F6EA', syllables: makeSeries('r') },
        { consonant: 's', ringColor: '#1E8E8E', ringSoft: '#E3F5F4', syllables: makeSeries('s') }
      ]
    },
    {
      id: 'campur',
      title: 'Campur Seru',
      subtitle: 'Acak dari semua seri b, d, k, l, n, p, r, s',
      badge: 'Acak',
      color: '#7C4DB5',
      softBg: '#F4EEFC',
      isMixed: true,
      consonants: ['b', 'd', 'k', 'l', 'n', 'p', 'r', 's']
    }
  ];

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildRowsForPack(packId) {
    const pack = SYLLABLE_PACKS.find((p) => p.id === packId) || SYLLABLE_PACKS[0];
    const rows = [];

    if (pack.isMixed) {
      const chosenConsonants = shuffle(pack.consonants);
      const paletteCycle = [
        { ringColor: '#E04F3E', ringSoft: '#FCE8E5' },
        { ringColor: '#1E8E8E', ringSoft: '#E3F5F4' },
        { ringColor: '#E2841B', ringSoft: '#FEF2E0' },
        { ringColor: '#3E9B4F', ringSoft: '#E7F6EA' },
        { ringColor: '#7C4DB5', ringSoft: '#F1EAFA' }
      ];
      for (let i = 0; i < 10; i++) {
        const c = chosenConsonants[i % chosenConsonants.length];
        const family = makeSeries(c);
        const target = family[Math.floor(Math.random() * family.length)];
        const style = paletteCycle[i % paletteCycle.length];
        rows.push({
          id: `row-${i}`,
          index: i,
          target,
          options: shuffle(family),
          ringColor: style.ringColor,
          ringSoft: style.ringSoft,
          solved: false,
          solvedCrayonHex: null
        });
      }
      return rows;
    }

    let idx = 0;
    pack.groups.forEach((group) => {
      group.syllables.forEach((target) => {
        rows.push({
          id: `row-${idx}`,
          index: idx,
          target,
          options: shuffle(group.syllables),
          ringColor: group.ringColor,
          ringSoft: group.ringSoft,
          solved: false,
          solvedCrayonHex: null
        });
        idx++;
      });
    });

    return rows;
  }

  NS.CRAYON_PALETTE = CRAYON_PALETTE;
  NS.SYLLABLE_PACKS = SYLLABLE_PACKS;
  NS.buildRowsForPack = buildRowsForPack;
})(window);
