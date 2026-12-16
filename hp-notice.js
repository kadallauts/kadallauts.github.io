/* Pop-up saran perangkat: hanya untuk HP (Android & iPhone), muncul sekali per sesi
   ketika sebuah media dibuka (#main/... atau #penuh/...). */
(function () {
  "use strict";
  const KEY = "yuksinau-hp-notice";
  const ua = navigator.userAgent || "";
  // iPad & tablet Android tidak dihitung sebagai HP.
  const isPhone = navigator.userAgentData?.mobile === true ||
    /iPhone|iPod|Android.*Mobile|Mobile.*Android/i.test(ua);
  if (!isPhone) return;

  const seen = () => { try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; } };
  const remember = () => { try { sessionStorage.setItem(KEY, "1"); } catch {} };

  const art = `
<svg class="hpn-art" viewBox="0 0 240 150" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="hpn-pid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f4f9ff"/><stop offset="1" stop-color="#cfe4ff"/>
    </linearGradient>
    <linearGradient id="hpn-lap" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcebff"/>
    </linearGradient>
    <linearGradient id="hpn-base" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e3eefb"/><stop offset="1" stop-color="#b8cfeb"/>
    </linearGradient>
    <linearGradient id="hpn-star" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe577"/><stop offset=".65" stop-color="#ffb619"/>
    </linearGradient>
  </defs>
  <ellipse cx="122" cy="140" rx="108" ry="7" fill="#d6e6fa"/>

  <!-- Papan Interaktif Digital di atas stand -->
  <rect x="146" y="104" width="10" height="30" rx="3" fill="#9db9dd"/>
  <rect x="122" y="131" width="58" height="7" rx="3.5" fill="#7e9fcb"/>
  <circle cx="128" cy="139.5" r="2.6" fill="#5d7fae"/>
  <circle cx="174" cy="139.5" r="2.6" fill="#5d7fae"/>
  <rect x="70" y="6" width="162" height="102" rx="11" fill="#1d3a63"/>
  <rect x="77" y="13" width="148" height="84" rx="6" fill="url(#hpn-pid)"/>
  <rect x="88" y="22" width="52" height="7" rx="3.5" fill="#1958c1" opacity=".85"/>
  <rect x="88" y="33" width="34" height="5" rx="2.5" fill="#9dbbe3"/>
  <g font-family="Fredoka, ui-rounded, 'Arial Rounded MT Bold', sans-serif" font-weight="700" font-size="15" text-anchor="middle">
    <rect x="152" y="44" width="30" height="24" rx="7" fill="#fff" stroke="#cfdfef"/>
    <text x="167" y="61" fill="#112d50">ba</text>
    <rect x="188" y="44" width="30" height="24" rx="7" fill="#fff" stroke="#cfdfef"/>
    <text x="203" y="61" fill="#112d50">bi</text>
    <rect x="152" y="72" width="30" height="20" rx="7" fill="#fff" stroke="#cfdfef"/>
    <text x="167" y="87" fill="#112d50" font-size="13">bu</text>
    <rect x="188" y="72" width="30" height="20" rx="7" fill="#fff" stroke="#cfdfef"/>
    <text x="203" y="87" fill="#112d50" font-size="13">ba</text>
  </g>
  <ellipse cx="203" cy="82" rx="18" ry="13" fill="none" stroke="#e04f3e" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="96 8" transform="rotate(-8 203 82)"/>
  <circle cx="212" cy="20" r="3" fill="#7fd3a0"/>
  <circle cx="202" cy="20" r="3" fill="#ffc840"/>
  <circle cx="192" cy="20" r="3" fill="#ff8f99"/>

  <!-- Laptop -->
  <rect x="14" y="60" width="96" height="62" rx="7" fill="#2a4a78"/>
  <rect x="20" y="66" width="84" height="50" rx="3.5" fill="url(#hpn-lap)"/>
  <rect x="27" y="73" width="36" height="6" rx="3" fill="#1958c1"/>
  <rect x="27" y="84" width="70" height="25" rx="5" fill="#dfefff"/>
  <circle cx="40" cy="96.5" r="7" fill="#ffc840"/>
  <rect x="52" y="91" width="38" height="4.5" rx="2.25" fill="#7fa3d6"/>
  <rect x="52" y="99" width="26" height="4.5" rx="2.25" fill="#b4cbe8"/>
  <path d="M4 122h116l-7 11a4 4 0 0 1-3.4 2H14.4a4 4 0 0 1-3.4-2Z" fill="url(#hpn-base)"/>
  <rect x="50" y="122" width="24" height="3.5" rx="1.75" fill="#9db9dd"/>

  <!-- Bintang kilau khas yuksinau -->
  <path class="hpn-twinkle" fill="url(#hpn-star)" d="M57 32l3.6 8.2 8.4 3.8-8.4 3.4L57 56l-3.6-8.6-8.4-3.4 8.4-3.8Z"/>
  <path class="hpn-twinkle hpn-twinkle-2" fill="url(#hpn-star)" d="M30 40l2 4.6 4.7 2.1-4.7 1.9L30 53.4l-2-4.8-4.7-1.9 4.7-2.1Z"/>
</svg>`;

  let dialog = null;
  function build() {
    dialog = document.createElement("dialog");
    dialog.id = "hp-notice";
    dialog.setAttribute("aria-labelledby", "hp-notice-text");
    dialog.innerHTML = `
      <div class="hpn-scene">${art}</div>
      <div class="hpn-body">
        <p id="hp-notice-text" class="hpn-text">Untuk pengalaman terbaik, akses melalui perangkat <strong>komputer</strong> atau <strong>Papan Interaktif Digital</strong>.</p>
        <button type="button" class="hpn-ok" autofocus>Coba lewat HP saja</button>
      </div>`;
    dialog.querySelector(".hpn-ok").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", remember);
    document.body.append(dialog);
  }

  function check() {
    if (seen() || !/^#(main|penuh)\/./.test(location.hash)) return;
    if (!dialog) build();
    if (dialog.open) return;
    remember();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  window.addEventListener("hashchange", check);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", check);
  else check();
})();
