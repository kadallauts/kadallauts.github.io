/**
 * Lingkari Kata yang Sama — 30 Ikon Vektor Kustom (SVG murni, TANPA emoji)
 * Setiap kata memiliki ikon geometris-ramah anak bergaya kartu Montessori
 * dengan proporsi viewBox 64x64 dan garis bulat konsisten.
 */
(function (global) {
  const NS = (global.LingkariKata = global.LingkariKata || {});

  const S = 'stroke="#3A281E" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';

  const WORD_ICONS = {
    // ================= SERI 1: HEWAN & ALAM =================
    sapi: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M16 20c-5-2-8-6-7-10 3 1 6 3 9 6" fill="#F2D0A4" ${S}/>
        <path d="M48 20c5-2 8-6 7-10-3 1-6 3-9 6" fill="#F2D0A4" ${S}/>
        <ellipse cx="14" cy="26" rx="7" ry="4.5" transform="rotate(-18 14 26)" fill="#FFF8EE" ${S}/>
        <ellipse cx="50" cy="26" rx="7" ry="4.5" transform="rotate(18 50 26)" fill="#FFF8EE" ${S}/>
        <rect x="16" y="16" width="32" height="34" rx="15" fill="#FFF8EE" ${S}/>
        <path d="M35 17c5 1 11 5 12 11-5 2-10-1-12-5-1-2-1-4 0-6z" fill="#4A3B32"/>
        <circle cx="25" cy="30" r="2.6" fill="#3A281E"/>
        <circle cx="39" cy="30" r="2.6" fill="#3A281E"/>
        <rect x="18" y="36" width="28" height="16" rx="8" fill="#F9B8C2" ${S}/>
        <circle cx="26" cy="43" r="2" fill="#8C4852"/>
        <circle cx="38" cy="43" r="2" fill="#8C4852"/>
      </svg>`,

    kuda: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M22 10l-4 12 10-4z" fill="#C97B42" ${S}/>
        <path d="M42 10l4 12-10-4z" fill="#C97B42" ${S}/>
        <path d="M28 11c3-2 7-2 9 2-3 2-5 4-5 7h-8c0-4 1-7 4-9z" fill="#6E3B1D" ${S}/>
        <path d="M18 24c0-7 6-11 14-11s14 4 14 11l3 16c1 7-4 13-12 13H27c-8 0-13-6-12-13l3-16z" fill="#D98B4E" ${S}/>
        <path d="M29 18h6v17h-6z" rx="3" fill="#FFF4E2"/>
        <circle cx="24" cy="29" r="2.5" fill="#3A281E"/>
        <circle cx="40" cy="29" r="2.5" fill="#3A281E"/>
        <ellipse cx="32" cy="44" rx="13" ry="8" fill="#F2C69B" ${S}/>
        <circle cx="27" cy="43" r="1.8" fill="#5A331C"/>
        <circle cx="37" cy="43" r="1.8" fill="#5A331C"/>
      </svg>`,

    rusa: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M23 20L17 9m0 0l-5 3m5-3l2-4" ${S}/>
        <path d="M41 20l6-11m0 0l5 3m-5-3l-2-4" ${S}/>
        <ellipse cx="14" cy="25" rx="6" ry="3.8" transform="rotate(-22 14 25)" fill="#D79658" ${S}/>
        <ellipse cx="50" cy="25" rx="6" ry="3.8" transform="rotate(22 50 25)" fill="#D79658" ${S}/>
        <path d="M19 23c0-5 6-9 13-9s13 4 13 9l-2 17c-1 8-6 13-11 13s-10-5-11-13l-2-17z" fill="#DF9E60" ${S}/>
        <ellipse cx="32" cy="43" rx="8" ry="6" fill="#FCE5C4"/>
        <circle cx="25" cy="31" r="2.5" fill="#3A281E"/>
        <circle cx="39" cy="31" r="2.5" fill="#3A281E"/>
        <ellipse cx="32" cy="41" rx="4.2" ry="3" fill="#4A2E20"/>
      </svg>`,

    kera: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="13" cy="31" r="7.5" fill="#A66538" ${S}/>
        <circle cx="13" cy="31" r="3.8" fill="#F4CFA5"/>
        <circle cx="51" cy="31" r="7.5" fill="#A66538" ${S}/>
        <circle cx="51" cy="31" r="3.8" fill="#F4CFA5"/>
        <circle cx="32" cy="33" r="19" fill="#A66538" ${S}/>
        <path d="M20 29c0-5 4-8 8-8 2 0 3 1 4 2 1-1 2-2 4-2 4 0 8 3 8 8 0 2-1 4-2 5 2 2 3 4 3 7 0 6-6 10-13 10s-13-4-13-10c0-3 1-5 3-7-1-1-2-3-2-5z" fill="#F4CFA5" ${S}/>
        <circle cx="26" cy="30" r="2.5" fill="#3A281E"/>
        <circle cx="38" cy="30" r="2.5" fill="#3A281E"/>
        <path d="M26 41c2 3 10 3 12 0" ${S}/>
      </svg>`,

    cumi: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M18 22L32 9l14 13z" fill="#F08DA5" ${S}/>
        <path d="M21 20h22v17c0 6-5 10-11 10s-11-4-11-10V20z" fill="#F6A5B8" ${S}/>
        <circle cx="27" cy="33" r="2.6" fill="#3A281E"/>
        <circle cx="37" cy="33" r="2.6" fill="#3A281E"/>
        <path d="M24 46c-2 5-5 8-3 10m7-9c0 5-1 8 1 10m6-10c0 5 1 8-1 10m5-11c2 5 5 8 3 10" stroke="#D96885" stroke-width="3.2" stroke-linecap="round"/>
      </svg>`,

    lele: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M47 32l11-9v18l-11-9z" fill="#637E96" ${S}/>
        <ellipse cx="30" cy="32" rx="20" ry="12" fill="#7D98B0" ${S}/>
        <path d="M22 22c4-5 11-5 15-1" fill="#637E96" ${S}/>
        <circle cx="19" cy="29" r="2.4" fill="#3A281E"/>
        <path d="M11 32H4m8 3l-6 4m6-10l-6-4" ${S}/>
        <path d="M28 34c2 2 5 2 7 0" stroke="#FFFDF7" stroke-width="2" stroke-linecap="round"/>
      </svg>`,

    naga: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M20 14l4 8m12-8l-3 7" stroke="#E8A235" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M16 26c0-8 7-13 16-13 10 0 18 7 18 17 0 11-7 19-18 19-9 0-16-6-16-14v-9z" fill="#4BA868" ${S}/>
        <path d="M46 25l8-4-3 9 6 3-8 4" fill="#E8A235" ${S}/>
        <ellipse cx="26" cy="38" rx="9" ry="7" fill="#9DE0AD"/>
        <circle cx="24" cy="26" r="2.6" fill="#3A281E"/>
        <circle cx="35" cy="26" r="2.6" fill="#3A281E"/>
        <circle cx="22" cy="36" r="1.6" fill="#3A281E"/>
        <circle cx="29" cy="36" r="1.6" fill="#3A281E"/>
      </svg>`,

    batu: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M11 46c-1-10 6-22 17-24 10-2 20 3 25 13 3 6 1 13-5 15H17c-4 0-6-1-6-4z" fill="#9AA4AE" ${S}/>
        <path d="M20 29c4-3 10-4 15-2" stroke="#D5DCE2" stroke-width="3" stroke-linecap="round"/>
        <path d="M35 48c2-6 8-10 14-8 4 1 7 5 6 8H35z" fill="#B6BFC8" ${S}/>
      </svg>`,

    kayu: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="10" y="23" width="38" height="22" rx="10" fill="#B87443" ${S}/>
        <ellipse cx="47" cy="34" rx="8" ry="11" fill="#F0CCA0" ${S}/>
        <ellipse cx="47" cy="34" rx="4" ry="5.5" stroke="#B87443" stroke-width="2"/>
        <path d="M17 30h16m-12 7h12" stroke="#7D4824" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M25 23l5-9 5 2-4 7" fill="#63A85A" ${S}/>
      </svg>`,

    padi: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M32 54V16" stroke="#8C6D23" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="25" cy="20" rx="5" ry="3.2" transform="rotate(-35 25 20)" fill="#F3C14B" ${S}/>
        <ellipse cx="39" cy="20" rx="5" ry="3.2" transform="rotate(35 39 20)" fill="#F3C14B" ${S}/>
        <ellipse cx="24" cy="30" rx="5.5" ry="3.4" transform="rotate(-35 24 30)" fill="#F3C14B" ${S}/>
        <ellipse cx="40" cy="30" rx="5.5" ry="3.4" transform="rotate(35 40 30)" fill="#F3C14B" ${S}/>
        <ellipse cx="25" cy="40" rx="5.5" ry="3.4" transform="rotate(-35 25 40)" fill="#F3C14B" ${S}/>
        <ellipse cx="39" cy="40" rx="5.5" ry="3.4" transform="rotate(35 39 40)" fill="#F3C14B" ${S}/>
        <ellipse cx="32" cy="13" rx="3.4" ry="5.5" fill="#F3C14B" ${S}/>
      </svg>`,

    // ================= SERI 2: MAKANAN & MINUMAN =================
    roti: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M14 27c-3-7 3-14 18-14s21 7 18 14v20c0 4-3 6-7 6H21c-4 0-7-2-7-6V27z" fill="#D58A44" ${S}/>
        <path d="M19 28c-2-5 3-10 13-10s15 5 13 10v17c0 2-2 3-4 3H23c-2 0-4-1-4-3V28z" fill="#FCE7BE"/>
        <circle cx="27" cy="33" r="2.1" fill="#3A281E"/>
        <circle cx="37" cy="33" r="2.1" fill="#3A281E"/>
        <path d="M29 38c2 2 4 2 6 0" ${S}/>
      </svg>`,

    susu: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M21 15h22l-3 38H24L21 15z" fill="#E3F2FA" ${S}/>
        <path d="M22.5 25h19l-2 26h-15l-2-26z" fill="#FFFFFF"/>
        <path d="M22 25c4 2 16 2 20 0" stroke="#74B5DE" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M36 24l6-14 6 1" stroke="#E4573D" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,

    keju: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M11 33l36-16 6 11v21H11V33z" fill="#F8C846" ${S}/>
        <path d="M11 33h42" ${S}/>
        <circle cx="24" cy="41" r="4" fill="#DE9B1E"/>
        <circle cx="38" cy="39" r="3" fill="#DE9B1E"/>
        <circle cx="44" cy="45" r="2.4" fill="#DE9B1E"/>
      </svg>`,

    sate: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M14 52L50 12" stroke="#C5935B" stroke-width="3.2" stroke-linecap="round"/>
        <rect x="20" y="34" width="12" height="9" rx="4" transform="rotate(-48 20 34)" fill="#9D542E" ${S}/>
        <rect x="29" y="24" width="12" height="9" rx="4" transform="rotate(-48 29 24)" fill="#B86538" ${S}/>
        <rect x="38" y="14" width="12" height="9" rx="4" transform="rotate(-48 38 14)" fill="#9D542E" ${S}/>
      </svg>`,

    soto: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M24 14c0 3 2 4 2 7m7-8c0 3 2 4 2 7m7-6c0 3 2 4 2 7" stroke="#9C8470" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M12 28h40c0 14-8 23-20 23S12 42 12 28z" fill="#2A948D" ${S}/>
        <ellipse cx="32" cy="28" rx="20" ry="5.5" fill="#F5CA5C" ${S}/>
        <circle cx="27" cy="28" r="2.4" fill="#4AA158"/>
        <circle cx="36" cy="29" r="2.2" fill="#E4573D"/>
        <path d="M24 51h16v4H24z" fill="#227973" ${S}/>
      </svg>`,

    gula: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="17" y="21" width="30" height="32" rx="7" fill="#FFFDF9" ${S}/>
        <rect x="20" y="13" width="24" height="8" rx="3" fill="#E6697B" ${S}/>
        <circle cx="32" cy="37" r="7" fill="#FDE4E8"/>
        <path d="M28 37h8m-4-4v8" stroke="#E6697B" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`,

    tahu: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M14 26l18-10 18 10v18L32 54 14 44V26z" fill="#F6D07C" ${S}/>
        <path d="M14 26l18 10 18-10" ${S}/>
        <path d="M32 36v18" ${S}/>
        <path d="M18 26l14-7 14 7-14 7-14-7z" fill="#FFF5DA"/>
      </svg>`,

    sawi: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M32 54c-9 0-16-8-16-20 0-12 7-22 16-22s16 10 16 22c0 12-7 20-16 20z" fill="#4FA85A" ${S}/>
        <path d="M23 52c2-9 5-15 9-15s7 6 9 15H23z" fill="#EDF6E5" ${S}/>
        <path d="M32 48V20m0 14l-7-5m7 1l7-5" stroke="#2D7537" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`,

    kopi: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M44 27h5a6 6 0 0 1 0 12h-5" ${S}/>
        <path d="M15 24h30v17c0 7-6 12-15 12s-15-5-15-12V24z" fill="#F29B4B" ${S}/>
        <ellipse cx="30" cy="24" rx="15" ry="4.5" fill="#6E4226" ${S}/>
        <path d="M25 13c0 3 2 3 2 6m7-7c0 3 2 3 2 6" stroke="#9C8470" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`,

    madu: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M20 22h24c4 5 6 11 5 18-1 8-6 13-17 13s-16-5-17-13c-1-7 1-13 5-18z" fill="#F3AE2E" ${S}/>
        <rect x="21" y="13" width="22" height="9" rx="4" fill="#D57226" ${S}/>
        <path d="M20 24c4 4 8 3 10 0 3 5 8 5 10 0 2 3 4 3 5 1" fill="#FBD566" ${S}/>
        <circle cx="32" cy="39" r="5" fill="#FFF2C2"/>
      </svg>`,

    // ================= SERI 3: BENDA & TUBUH =================
    topi: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M15 39c0-13 8-22 18-22 10 0 17 9 17 22H15z" fill="#F3B732" ${S}/>
        <path d="M13 39h41c3 0 4 4 0 5H13c-3 0-3-5 0-5z" fill="#E4573D" ${S}/>
        <circle cx="33" cy="15" r="3" fill="#E4573D" ${S}/>
      </svg>`,

    dasi: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M25 11h14l-3 9h-8l-3-9z" fill="#2589BD" ${S}/>
        <path d="M28 20h8l5 24-9 10-9-10 5-24z" fill="#3CA2D6" ${S}/>
        <path d="M26 30l12-4m-13 13l14-5" stroke="#E3F3FC" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`,

    pita: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M30 31L13 19c-4 6-4 18 0 24l17-12z" fill="#EA6B82" ${S}/>
        <path d="M34 31l17-12c4 6 4 18 0 24L34 31z" fill="#EA6B82" ${S}/>
        <path d="M29 36l-7 16 8-4m5-12l7 16-8-4" fill="#D45069" ${S}/>
        <circle cx="32" cy="31" r="6" fill="#F58EA0" ${S}/>
      </svg>`,

    palu: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="28" y="25" width="8" height="29" rx="4" fill="#C98349" ${S}/>
        <path d="M16 14h26c4 0 8 3 9 7l-6 4H16c-3 0-4-2-4-5v-2c0-2 1-4 4-4z" fill="#6D7E8F" ${S}/>
        <rect x="14" y="14" width="7" height="11" rx="2" fill="#8C9EAE" ${S}/>
      </svg>`,

    roda: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="20" fill="#525B66" ${S}/>
        <circle cx="32" cy="32" r="12" fill="#E8EEF2" ${S}/>
        <path d="M32 20v24M20 32h24" stroke="#7A8694" stroke-width="2.4"/>
        <circle cx="32" cy="32" r="4.5" fill="#E4573D" ${S}/>
      </svg>`,

    tali: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M16 44c0-10 8-14 16-14s16-4 16-12c0-5-5-8-10-6-6 2-8 10-8 18s-2 16-8 18c-4 1-6-1-6-4z" stroke="#D19552" stroke-width="7" stroke-linecap="round"/>
        <path d="M16 44c0-10 8-14 16-14s16-4 16-12c0-5-5-8-10-6-6 2-8 10-8 18s-2 16-8 18c-4 1-6-1-6-4z" stroke="#3A281E" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="5 5"/>
      </svg>`,

    kaca: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="16" y="11" width="32" height="42" rx="16" fill="#E69A4C" ${S}/>
        <rect x="21" y="16" width="22" height="32" rx="11" fill="#CBEBF7" ${S}/>
        <path d="M26 24l8-5m-9 15l13-9" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
      </svg>`,

    kaki: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M22 12h14v22l12 4c4 1 6 5 5 9-1 4-5 5-10 5H24c-5 0-7-4-7-9V17c0-3 2-5 5-5z" fill="#F5C49E" ${S}/>
        <path d="M17 34h19v18H24c-5 0-7-4-7-9v-9z" fill="#4AA0D5" ${S}/>
        <path d="M17 39h19" stroke="#FFFDF7" stroke-width="2.6"/>
      </svg>`,

    gigi: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M20 15c-6 0-10 5-10 12 0 11 4 25 9 25 4 0 5-9 9-9h8c4 0 5 9 9 9 5 0 9-14 9-25 0-7-4-12-10-12-5 0-8 3-12 3s-7-3-12-3z" fill="#FFFFFF" ${S}/>
        <path d="M18 23c1-2 3-3 5-3" stroke="#9BD3EC" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="26" cy="30" r="2" fill="#3A281E"/>
        <circle cx="38" cy="30" r="2" fill="#3A281E"/>
        <path d="M29 35c2 2 4 2 6 0" ${S}/>
      </svg>`,

    jari: `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M21 31V19a3 3 0 0 1 6 0v10m0-12a3 3 0 0 1 6 0v12m0-10a3 3 0 0 1 6 0v11m0-7a3 3 0 0 1 6 0v15c0 9-6 15-15 15h-3c-8 0-13-5-14-12l-2-8a3 3 0 0 1 6-1l2 5V31z" fill="#F5C49E" ${S}/>
      </svg>`
  };

  function getWordIconSvg(word) {
    return WORD_ICONS[word] || `
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="20" fill="#FDE4B0" ${S}/>
        <path d="M32 20l3.5 7.5 8 1-6 5.5 1.5 8-7-4-7 4 1.5-8-6-5.5 8-1L32 20z" fill="#E68A1E" ${S}/>
      </svg>`;
  }

  NS.WORD_ICONS = WORD_ICONS;
  NS.getWordIconSvg = getWordIconSvg;
})(window);
