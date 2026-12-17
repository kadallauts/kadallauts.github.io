/**
 * Peralatan Memasak Ibu — Core Peek-a-Boo Kitchen Game Logic
 * - Locked 16:9 Virtual Stage (1280 x 720) invariant across all browsers & phones
 * - 8 Tactile Openable Hiding Spots (Lemari, Laci, Tudung Saji, Keranjang, Tirai)
 * - 6 Cooking Tools (Wajan, Panci, Spatula, Sendok Sayur, Talenan, Saringan) + 2 Playful Surprises
 * - 3 Interactive Kitchen Easter Eggs (Jam Dinding, Teko di Kompor, Keranjang Sayur)
 * - Dual-Voice ElevenLabs Narration (Suara Ibu + Kak Ceria) & YukSinau Play Counter Hook
 */
(function (global) {
  'use strict';

  const NS = (global.DapurIbu = global.DapurIbu || {});
  const { KitchenAudioEngine } = NS;

  const STAGE_W = 1280;
  const STAGE_H = 720;

  // ==================== YUKSINAU PLAY COUNTER HOOK ====================
  let playReported = false;
  function reportFirstPlay() {
    if (playReported || global.parent === global) return;
    if (global.location.origin !== 'https://yuksinau.web.id') return;
    global.parent.postMessage({ type: 'yuksinau:play-start' }, global.location.origin);
    playReported = true;
  }

  // ==================== 6 COOKING TOOLS ====================
  const TOOLS = [
    {
      id: 'wajan',
      clipId: 'tool-wajan',
      name: 'Wajan',
      desc: 'Untuk menggoreng makanan.',
      spoken: 'Wah, ketemu Wajan! Wajan untuk menggoreng makanan.',
      img: 'assets/tool-wajan.png'
    },
    {
      id: 'panci',
      clipId: 'tool-panci',
      name: 'Panci',
      desc: 'Untuk merebus air dan memasak sup.',
      spoken: 'Asyik, ini Panci! Panci untuk merebus air dan memasak sup.',
      img: 'assets/tool-panci.png'
    },
    {
      id: 'spatula',
      clipId: 'tool-spatula',
      name: 'Spatula',
      desc: 'Untuk mengaduk dan membalik masakan.',
      spoken: 'Hore, Spatula! Spatula untuk mengaduk dan membalik masakan.',
      img: 'assets/tool-spatula.png'
    },
    {
      id: 'centong',
      clipId: 'tool-centong',
      name: 'Sendok Sayur',
      desc: 'Untuk menyendok kuah dan sayur.',
      spoken: 'Ketemu Sendok Sayur! Untuk menyendok kuah dan sayur.',
      img: 'assets/tool-centong.png'
    },
    {
      id: 'talenan',
      clipId: 'tool-talenan',
      name: 'Talenan',
      desc: 'Untuk alas memotong sayur dan buah.',
      spoken: 'Ini dia Talenan! Talenan untuk alas memotong sayur dan buah.',
      img: 'assets/tool-talenan.png'
    },
    {
      id: 'saringan',
      clipId: 'tool-saringan',
      name: 'Saringan',
      desc: 'Untuk menyaring air atau tepung.',
      spoken: 'Pintar, ini Saringan! Saringan untuk menyaring air atau tepung.',
      img: 'assets/tool-saringan.png'
    }
  ];

  // ==================== 2 PLAYFUL PEEK-A-BOO SURPRISES ====================
  const SURPRISES = [
    {
      id: 'cat',
      clipId: 'peek-cat',
      img: 'assets/surprise-cat.png',
      sfx: 'meow',
      text: 'Meong~ Hihi, ada kucing lucu ngintip!'
    },
    {
      id: 'cookies',
      clipId: 'peek-cookies',
      img: 'assets/surprise-cookies.png',
      sfx: 'crunch',
      text: 'Kres-kres! Ini toples kue, bukan alat masak!'
    }
  ];

  // ==================== 8 INTERACTIVE HIDING SPOTS (ALIGNED TO kitchen-bg.jpg) ====================
  const HIDING_SPOTS = [
    {
      id: 'lemari-atas',
      label: 'Buka lemari atas kiri',
      style: 'double-doors',
      theme: 'sage',
      sfxKind: 'door',
      left: 5.5, top: 13.5, width: 25.5, height: 32.5
    },
    {
      id: 'tudung-saji',
      label: 'Angkat tudung saji',
      style: 'dome',
      theme: 'terracotta',
      sfxKind: 'dome',
      left: 7.5, top: 49.5, width: 22.0, height: 19.5
    },
    {
      id: 'keranjang-rotan',
      label: 'Buka keranjang rotan',
      style: 'basket',
      theme: 'wood',
      sfxKind: 'dome',
      left: 39.5, top: 51.0, width: 19.5, height: 18.0
    },
    {
      id: 'lemari-bawah-kiri',
      label: 'Buka lemari bawah kiri',
      style: 'single-door',
      theme: 'cream',
      sfxKind: 'door',
      left: 6.5, top: 73.5, width: 18.5, height: 22.0
    },
    {
      id: 'laci-atas',
      label: 'Tarik laci atas',
      style: 'drawer',
      theme: 'wood',
      sfxKind: 'drawer',
      left: 26.5, top: 73.5, width: 18.5, height: 10.3
    },
    {
      id: 'laci-bawah',
      label: 'Tarik laci bawah',
      style: 'drawer',
      theme: 'wood',
      sfxKind: 'drawer',
      left: 26.5, top: 85.2, width: 18.5, height: 10.3
    },
    {
      id: 'tirai-dapur',
      label: 'Buka tirai kain dapur',
      style: 'curtain',
      theme: 'gingham',
      sfxKind: 'curtain',
      left: 46.5, top: 73.5, width: 20.5, height: 22.0
    },
    {
      id: 'lemari-bawah-kanan',
      label: 'Buka lemari bawah kanan',
      style: 'double-doors',
      theme: 'sage',
      sfxKind: 'door',
      left: 68.5, top: 73.5, width: 24.0, height: 22.0
    }
  ];

  // ==================== 3 AMBIENT KITCHEN EASTER EGGS ====================
  const EASTER_EGGS = [
    {
      id: 'clock',
      label: 'Ketuk jam dinding',
      clipId: 'egg-clock',
      sfx: 'clock',
      text: 'Tik-tok! Sebentar lagi waktunya makan!',
      left: 72.5, top: 21.5, width: 10.8, height: 17.5
    },
    {
      id: 'kettle',
      label: 'Ketuk teko di kompor',
      clipId: 'egg-kettle',
      sfx: 'kettle',
      text: 'Fiuuu~ Ini teko air di kompor Ibu!',
      left: 67.0, top: 53.0, width: 18.0, height: 17.5
    },
    {
      id: 'veggies',
      label: 'Ketuk keranjang sayur',
      clipId: 'egg-veggies',
      sfx: 'pop',
      text: 'Wah, wortel dan tomat segar untuk dimasak Ibu!',
      left: 85.8, top: 56.0, width: 11.2, height: 14.5
    }
  ];

  const STAR_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.2z"/></svg>`;
  const SPEAKER_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>`;
  const CHECK_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12.5 10 17.5 19 7.5"/></svg>`;

  // ==================== DOM REFERENCES ====================
  const dom = {
    viewportShell: document.getElementById('viewportShell'),
    stageFrame: document.getElementById('stageFrame'),
    stageRoot: document.getElementById('stageRoot'),
    confettiCanvas: document.getElementById('confettiCanvas'),

    btnIbuMini: document.getElementById('btnIbuMini'),
    topStarDots: document.getElementById('topStarDots'),
    topCounter: document.getElementById('topCounter'),
    btnHint: document.getElementById('btnHint'),
    btnMusic: document.getElementById('btnMusic'),
    btnSound: document.getElementById('btnSound'),
    btnReplay: document.getElementById('btnReplay'),
    btnFullscreen: document.getElementById('btnFullscreen'),

    kitchenStage: document.getElementById('kitchenStage'),
    easterEggsLayer: document.getElementById('easterEggsLayer'),
    spotsLayer: document.getElementById('spotsLayer'),
    fxLayer: document.getElementById('fxLayer'),
    sceneToast: document.getElementById('sceneToast'),

    victoryOverlay: document.getElementById('victoryOverlay'),
    btnPlayAgain: document.getElementById('btnPlayAgain'),

    rackCounter: document.getElementById('rackCounter'),
    rackGrid: document.getElementById('rackGrid'),
    flyLayer: document.getElementById('flyLayer'),

    introOverlay: document.getElementById('introOverlay'),
    btnIntroIbu: document.getElementById('btnIntroIbu'),
    btnStartGame: document.getElementById('btnStartGame'),

    spotlightOverlay: document.getElementById('spotlightOverlay'),
    spotlightBackdrop: document.getElementById('spotlightBackdrop'),
    btnCloseSpotlight: document.getElementById('btnCloseSpotlight'),
    spotlightImg: document.getElementById('spotlightImg'),
    spotlightTitle: document.getElementById('spotlightTitle'),
    spotlightDesc: document.getElementById('spotlightDesc'),
    btnReplayToolVoice: document.getElementById('btnReplayToolVoice'),

    rotateHint: document.getElementById('rotateHint'),
    btnDismissRotate: document.getElementById('btnDismissRotate')
  };

  // ==================== STATE ====================
  const state = {
    introVisible: true,
    stageScale: 1,
    rotateDismissed: false,
    foundIds: new Set(),
    assignments: new Map(), // spotId -> { type: 'tool'|'surprise', item, collected: bool, open: bool, autoCloseTimer }
    activeSpotlightTool: null,
    toastTimer: null,
    hintTimer: null,
    victoryTriggered: false
  };

  const audio = new KitchenAudioEngine();
  audio.bindFirstGestureUnlock();

  // ==================== LOCKED 16:9 STAGE SCALER ====================
  function updateStageScale() {
    const vv = global.visualViewport;
    const shellRect = dom.viewportShell.getBoundingClientRect();
    const cs = global.getComputedStyle(dom.viewportShell);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);

    const rawW = vv ? Math.min(shellRect.width || vv.width, vv.width) : (shellRect.width || global.innerWidth);
    const rawH = vv ? Math.min(shellRect.height || vv.height, vv.height) : (shellRect.height || global.innerHeight);
    const availW = Math.max(160, rawW - padX);
    const availH = Math.max(90, rawH - padY);

    state.stageScale = Math.max(0.15, Math.min(availW / STAGE_W, availH / STAGE_H));
    dom.stageFrame.style.width = `${Math.floor(STAGE_W * state.stageScale)}px`;
    dom.stageFrame.style.height = `${Math.floor(STAGE_H * state.stageScale)}px`;
    dom.stageRoot.style.setProperty('--stage-scale', String(state.stageScale));

    const isNarrowPortrait = availH > availW && availW < 640;
    dom.rotateHint.classList.toggle('is-shown', isNarrowPortrait && !state.rotateDismissed);
    dom.rotateHint.setAttribute('aria-hidden', String(!(isNarrowPortrait && !state.rotateDismissed)));
  }

  if ('ResizeObserver' in global) {
    new ResizeObserver(updateStageScale).observe(dom.viewportShell);
  }
  if (global.visualViewport) global.visualViewport.addEventListener('resize', updateStageScale);
  global.addEventListener('resize', updateStageScale);
  global.addEventListener('orientationchange', () => setTimeout(updateStageScale, 150));

  // ==================== CONFETTI ENGINE (1280 x 720 STAGE) ====================
  const confetti = {
    ctx: dom.confettiCanvas.getContext('2d'),
    particles: [],
    rafId: null,
    colors: ['#D96B4F', '#F2B705', '#6D9171', '#2A8C84', '#E8A23B', '#F4978E']
  };

  function burstConfetti(x, y, count = 26, spread = 8) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 3 + Math.random() * spread;
      confetti.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 3,
        size: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        color: confetti.colors[i % confetti.colors.length],
        shape: i % 3 === 0 ? 'circle' : 'rect',
        life: 1,
        decay: 0.015 + Math.random() * 0.012
      });
    }
    if (!confetti.rafId) confetti.rafId = requestAnimationFrame(tickConfetti);
  }

  function tickConfetti() {
    const ctx = confetti.ctx;
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);
    const next = [];
    for (let i = 0; i < confetti.particles.length; i++) {
      const p = confetti.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.vx *= 0.985;
      p.rot += p.vRot;
      p.life -= p.decay;
      if (p.life <= 0 || p.y > STAGE_H + 30) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      }
      ctx.restore();
      next.push(p);
    }
    confetti.particles = next;
    confetti.rafId = next.length ? requestAnimationFrame(tickConfetti) : null;
  }

  function stageCenterOf(el) {
    const sr = dom.stageRoot.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return {
      x: ((r.left + r.width / 2) - sr.left) * (STAGE_W / sr.width),
      y: ((r.top + r.height / 2) - sr.top) * (STAGE_H / sr.height)
    };
  }

  function spawnKitchenSparks(spotEl) {
    const kr = dom.kitchenStage.getBoundingClientRect();
    const r = spotEl.getBoundingClientRect();
    const cx = ((r.left + r.width / 2) - kr.left) * (dom.kitchenStage.clientWidth / kr.width);
    const cy = ((r.top + r.height / 2) - kr.top) * (dom.kitchenStage.clientHeight / kr.height);

    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.3;
      const dist = 36 + Math.random() * 32;
      const sp = document.createElement('span');
      sp.className = 'fx-spark';
      sp.style.left = `${cx}px`;
      sp.style.top = `${cy}px`;
      sp.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      sp.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
      sp.innerHTML = STAR_SVG;
      dom.fxLayer.appendChild(sp);
      setTimeout(() => sp.remove(), 760);
    }
  }

  // ==================== HELPERS ====================
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function showToast(text, duration = 2600) {
    clearTimeout(state.toastTimer);
    dom.sceneToast.textContent = text;
    dom.sceneToast.hidden = false;
    dom.sceneToast.style.animation = 'none';
    void dom.sceneToast.offsetWidth;
    dom.sceneToast.style.animation = '';
    state.toastTimer = setTimeout(() => {
      dom.sceneToast.hidden = true;
    }, duration);
  }

  function clearHints() {
    clearTimeout(state.hintTimer);
    dom.spotsLayer.querySelectorAll('.hiding-spot.is-hinted').forEach((el) => el.classList.remove('is-hinted'));
  }

  // ==================== RENDER PROGRESS & RACK ====================
  function renderProgress() {
    const count = state.foundIds.size;
    dom.topCounter.textContent = `${count}/${TOOLS.length}`;
    dom.rackCounter.textContent = `${count} / ${TOOLS.length}`;

    dom.topStarDots.innerHTML = '';
    for (let i = 0; i < TOOLS.length; i++) {
      const span = document.createElement('span');
      span.className = `star-dot ${i < count ? 'is-filled' : ''}`;
      span.innerHTML = STAR_SVG;
      dom.topStarDots.appendChild(span);
    }
  }

  function renderRack() {
    dom.rackGrid.innerHTML = '';
    TOOLS.forEach((tool) => {
      const found = state.foundIds.has(tool.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `rack-slot ${found ? 'is-found' : ''}`;
      btn.dataset.toolId = tool.id;
      btn.disabled = !found;
      btn.setAttribute('role', 'listitem');
      btn.setAttribute('aria-label', found ? `${tool.name}: ${tool.desc}` : 'Alat masak belum ditemukan');

      btn.innerHTML = `
        <span class="rack-slot-sound-dot" aria-hidden="true">${SPEAKER_SVG}</span>
        <span class="rack-slot-img-wrap">
          <img src="${tool.img}" alt="${found ? tool.name : ''}" class="rack-slot-img" width="74" height="74" draggable="false">
        </span>
        <span class="rack-slot-label">${tool.name}</span>
      `;

      btn.addEventListener('click', () => {
        if (state.foundIds.has(tool.id)) {
          openSpotlight(tool);
        }
      });

      dom.rackGrid.appendChild(btn);
    });
  }

  // ==================== RENDER 3 EASTER EGGS ====================
  function renderEasterEggs() {
    dom.easterEggsLayer.innerHTML = '';
    EASTER_EGGS.forEach((egg) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'easter-egg-btn';
      btn.style.left = `${egg.left}%`;
      btn.style.top = `${egg.top}%`;
      btn.style.width = `${egg.width}%`;
      btn.style.height = `${egg.height}%`;
      btn.setAttribute('aria-label', egg.label);

      btn.addEventListener('click', () => {
        btn.classList.remove('is-jiggling');
        void btn.offsetWidth;
        btn.classList.add('is-jiggling');

        if (egg.sfx === 'kettle') {
          audio.playKettleWhistle();
          spawnKettleSteam(btn);
        } else if (egg.sfx === 'clock') {
          audio.playClockTick();
        } else {
          audio.playPop(1.18);
        }

        showToast(egg.text, 2700);
        setTimeout(() => audio.playClip(egg.clipId, egg.text), 180);
      });

      dom.easterEggsLayer.appendChild(btn);
    });
  }

  function spawnKettleSteam(btn) {
    const kr = dom.kitchenStage.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    const x = ((r.left + r.width * 0.45) - kr.left) * (dom.kitchenStage.clientWidth / kr.width);
    const y = ((r.top + r.height * 0.15) - kr.top) * (dom.kitchenStage.clientHeight / kr.height);

    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        const puff = document.createElement('span');
        puff.className = 'steam-puff';
        puff.style.left = `${x + (Math.random() - 0.5) * 18}px`;
        puff.style.top = `${y}px`;
        dom.fxLayer.appendChild(puff);
        setTimeout(() => puff.remove(), 1150);
      }, i * 140);
    }
  }

  // ==================== RENDER 8 PEEK-A-BOO HIDING SPOTS ====================
  function buildCoverMarkup(spot) {
    if (spot.style === 'double-doors') {
      return `
        <span class="door-leaf door-left"><span class="door-inset-panel"></span><span class="door-knob"></span></span>
        <span class="door-leaf door-right"><span class="door-inset-panel"></span><span class="door-knob"></span></span>`;
    }
    if (spot.style === 'single-door') {
      return `<span class="door-leaf"><span class="door-inset-panel"></span><span class="door-knob"></span></span>`;
    }
    if (spot.style === 'drawer') {
      return `<span class="drawer-front"><span class="drawer-handle-bar"></span></span>`;
    }
    if (spot.style === 'dome') {
      return `<span class="dome-shell"><span class="dome-knob"></span><span class="dome-rim"></span></span>`;
    }
    if (spot.style === 'basket') {
      return `<span class="basket-lid"><span class="basket-lid-knob"></span></span>`;
    }
    if (spot.style === 'curtain') {
      return `<span class="curtain-rod"></span><span class="curtain-half curtain-left"></span><span class="curtain-half curtain-right"></span>`;
    }
    return '';
  }

  function renderHidingSpots() {
    dom.spotsLayer.innerHTML = '';

    HIDING_SPOTS.forEach((spot) => {
      const assign = state.assignments.get(spot.id);
      const wrap = document.createElement('div');
      wrap.className = `hiding-spot spot-${spot.style} spot-theme-${spot.theme}`;
      wrap.dataset.spotId = spot.id;
      wrap.style.left = `${spot.left}%`;
      wrap.style.top = `${spot.top}%`;
      wrap.style.width = `${spot.width}%`;
      wrap.style.height = `${spot.height}%`;

      const interior = document.createElement('div');
      interior.className = 'spot-interior';

      // Item inside (tool or surprise)
      const itemBtn = document.createElement('button');
      itemBtn.type = 'button';
      itemBtn.className = `spot-item-btn has-item ${assign.type === 'tool' ? 'is-tool' : 'is-surprise'}`;
      itemBtn.setAttribute('aria-label', assign.type === 'tool' ? `Ambil ${assign.item.name}` : 'Kejutan dapur');
      itemBtn.innerHTML = `<img src="${assign.item.img}" alt="${assign.type === 'tool' ? assign.item.name : ''}" class="spot-item-img" draggable="false">`;

      itemBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!assign.open) return;
        if (assign.type === 'tool' && !assign.collected) {
          collectTool(spot, assign, wrap, itemBtn);
        } else if (assign.type === 'surprise') {
          triggerSurpriseReaction(assign, wrap);
        }
      });

      const emptyBadge = document.createElement('span');
      emptyBadge.className = 'spot-empty-badge';
      emptyBadge.setAttribute('aria-hidden', 'true');
      emptyBadge.innerHTML = CHECK_SVG;

      interior.appendChild(itemBtn);
      interior.appendChild(emptyBadge);

      // Interactive Cover (Door / Drawer / Dome / Lid / Curtain)
      const coverBtn = document.createElement('button');
      coverBtn.type = 'button';
      coverBtn.className = 'spot-cover';
      coverBtn.setAttribute('aria-label', spot.label);
      coverBtn.innerHTML = buildCoverMarkup(spot);

      coverBtn.addEventListener('click', () => {
        openSpot(spot, assign, wrap);
      });

      wrap.appendChild(interior);
      wrap.appendChild(coverBtn);
      dom.spotsLayer.appendChild(wrap);
    });
  }

  function openSpot(spot, assign, wrapEl) {
    if (assign.open) return;
    clearHints();
    clearTimeout(assign.autoCloseTimer);

    assign.open = true;
    wrapEl.classList.add('is-open');
    audio.playDoorOpen(spot.sfxKind);

    if (assign.type === 'surprise') {
      setTimeout(() => triggerSurpriseReaction(assign, wrapEl), 160);
      // Gently close surprise compartment after 2.8s so toddler can peek again!
      assign.autoCloseTimer = setTimeout(() => {
        assign.open = false;
        wrapEl.classList.remove('is-open');
        audio.playDoorClose();
      }, 2800);
    }
  }

  function triggerSurpriseReaction(assign, wrapEl) {
    const s = assign.item;
    if (s.sfx === 'meow') audio.playMeow();
    else if (s.sfx === 'crunch') audio.playCrunch();
    else audio.playPop(1.1);

    showToast(s.text, 2500);
    setTimeout(() => audio.playClip(s.clipId, s.text), 200);
  }

  function collectTool(spot, assign, wrapEl, itemBtn) {
    if (assign.collected) return;
    assign.collected = true;
    clearHints();

    const tool = assign.item;
    state.foundIds.add(tool.id);

    // Hide inside spot and mark collected
    itemBtn.classList.remove('has-item');
    wrapEl.classList.add('is-collected');

    // Compute flying coordinates from spot to Rack slot
    const fromPt = stageCenterOf(itemBtn);
    const slotEl = dom.rackGrid.querySelector(`.rack-slot[data-tool-id="${tool.id}"]`);
    const toPt = slotEl ? stageCenterOf(slotEl) : { x: 1140, y: 360 };

    spawnKitchenSparks(wrapEl);
    burstConfetti(fromPt.x, fromPt.y, 22, 7.5);
    audio.playDiscover();
    showToast(`${tool.name} — ${tool.desc}`, 3600);

    // Animate flying tool sprite into Rak Dapur Ibu
    const flyImg = document.createElement('img');
    flyImg.src = tool.img;
    flyImg.alt = '';
    flyImg.className = 'flying-tool-img';
    flyImg.style.left = `${fromPt.x}px`;
    flyImg.style.top = `${fromPt.y}px`;
    dom.flyLayer.appendChild(flyImg);

    requestAnimationFrame(() => {
      flyImg.style.left = `${toPt.x}px`;
      flyImg.style.top = `${toPt.y}px`;
      flyImg.style.transform = 'translate(-50%, -50%) scale(0.75)';
    });

    setTimeout(() => {
      flyImg.remove();
      renderProgress();
      renderRack();
      const updatedSlot = dom.rackGrid.querySelector(`.rack-slot[data-tool-id="${tool.id}"]`);
      if (updatedSlot) updatedSlot.classList.add('is-just-found');
    }, 620);

    const allFound = state.foundIds.size >= TOOLS.length;

    // Speak Kak Ceria's discovery narration, and if this was the 6th tool, trigger Victory smoothly right after!
    setTimeout(() => {
      audio.playClip(tool.clipId, tool.spoken, {
        onEnd: () => {
          if (allFound && !state.victoryTriggered) {
            setTimeout(() => triggerVictory(), 380);
          }
        }
      });
    }, 240);
  }

  // ==================== SPOTLIGHT DIALOG ====================
  function openSpotlight(tool) {
    state.activeSpotlightTool = tool;
    dom.spotlightImg.src = tool.img;
    dom.spotlightImg.alt = tool.name;
    dom.spotlightTitle.textContent = tool.name;
    dom.spotlightDesc.textContent = tool.desc;
    dom.spotlightOverlay.hidden = false;
    audio.playPop(1.12);
    setTimeout(() => audio.playClip(tool.clipId, tool.spoken), 140);
  }

  function closeSpotlight() {
    dom.spotlightOverlay.hidden = true;
    state.activeSpotlightTool = null;
    audio.playPop(0.92);
  }

  // ==================== VICTORY ====================
  function triggerVictory() {
    if (state.victoryTriggered) return;
    state.victoryTriggered = true;
    dom.kitchenStage.classList.add('is-victory');
    dom.victoryOverlay.hidden = false;
    dom.sceneToast.hidden = true;

    audio.playVictoryFanfare();
    burstConfetti(320, 260, 42, 10);
    setTimeout(() => burstConfetti(720, 220, 42, 10), 220);
    setTimeout(() => burstConfetti(520, 180, 46, 11), 420);

    setTimeout(() => {
      audio.playClip(
        'ibu-victory',
        'Hore! Semua peralatan memasak Ibu sudah ketemu. Terima kasih banyak ya, sekarang Ibu bisa mulai memasak!'
      );
    }, 680);
  }

  // ==================== HINT SYSTEM ====================
  function showHint() {
    clearHints();
    // Prioritize a closed hiding spot containing an unfound tool; fallback to an open spot with uncollected tool
    const closedToolSpot = HIDING_SPOTS.find((s) => {
      const a = state.assignments.get(s.id);
      return a && a.type === 'tool' && !a.collected && !a.open;
    });
    const anyToolSpot = closedToolSpot || HIDING_SPOTS.find((s) => {
      const a = state.assignments.get(s.id);
      return a && a.type === 'tool' && !a.collected;
    });
    if (!anyToolSpot) return;

    const el = dom.spotsLayer.querySelector(`.hiding-spot[data-spot-id="${anyToolSpot.id}"]`);
    if (el) {
      el.classList.add('is-hinted');
      audio.playHintChime();
      state.hintTimer = setTimeout(() => el.classList.remove('is-hinted'), 3400);
    }
  }

  // ==================== SESSION INIT / RESET ====================
  function initSession() {
    clearHints();
    clearTimeout(state.toastTimer);
    state.assignments.forEach((a) => clearTimeout(a.autoCloseTimer));
    state.assignments.clear();
    state.foundIds.clear();
    state.victoryTriggered = false;

    dom.kitchenStage.classList.remove('is-victory');
    dom.victoryOverlay.hidden = true;
    dom.sceneToast.hidden = true;
    dom.spotlightOverlay.hidden = true;

    // Shuffle 6 tools + 2 surprises across the 8 hiding spots
    const pool = [
      ...TOOLS.map((item) => ({ type: 'tool', item })),
      ...SURPRISES.map((item) => ({ type: 'surprise', item }))
    ];
    const shuffledPool = shuffle(pool);
    HIDING_SPOTS.forEach((spot, idx) => {
      state.assignments.set(spot.id, {
        type: shuffledPool[idx].type,
        item: shuffledPool[idx].item,
        open: false,
        collected: false,
        autoCloseTimer: null
      });
    });

    renderProgress();
    renderRack();
    renderEasterEggs();
    renderHidingSpots();
  }

  // ==================== AUDIO & UI BINDINGS ====================
  function syncAudioButtons() {
    dom.btnMusic.classList.toggle('is-active', audio.musicEnabled);
    dom.btnMusic.classList.toggle('is-muted', !audio.musicEnabled);
    dom.btnMusic.setAttribute('aria-pressed', String(audio.musicEnabled));

    dom.btnSound.classList.toggle('is-active', audio.soundEnabled);
    dom.btnSound.classList.toggle('is-muted', !audio.soundEnabled);
    dom.btnSound.setAttribute('aria-pressed', String(audio.soundEnabled));
  }

  dom.btnMusic.addEventListener('click', () => {
    audio.setMusicEnabled(!audio.musicEnabled);
    if (audio.musicEnabled) audio.playPop(1.1);
    syncAudioButtons();
  });

  dom.btnSound.addEventListener('click', () => {
    const next = !audio.soundEnabled;
    audio.setSoundEnabled(next);
    if (!next) dom.btnIntroIbu.classList.remove('is-speaking');
    if (next) audio.playPop(1.15);
    syncAudioButtons();
  });

  dom.btnHint.addEventListener('click', showHint);

  dom.btnReplay.addEventListener('click', () => {
    audio.stopVoice();
    audio.playPop(1.08);
    initSession();
  });

  dom.btnPlayAgain.addEventListener('click', () => {
    audio.stopVoice();
    audio.playPop(1.15);
    initSession();
  });

  dom.btnFullscreen.addEventListener('click', () => {
    audio.playPop(1.05);
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', () => {
    document.body.classList.toggle('is-fullscreen', Boolean(document.fullscreenElement));
    setTimeout(updateStageScale, 80);
  });

  function playIbuGreetingManual() {
    audio._introPlayed = true;
    dom.btnIntroIbu.classList.remove('is-speaking');
    void dom.btnIntroIbu.offsetWidth;
    audio.playClip(
      'ibu-intro',
      'Halo sayang! Ibu mau memasak, tapi enam alat masak Ibu tersimpan di lemari dan laci dapur. Bantu Ibu buka dan cari semuanya ya!',
      {
        onStart: () => dom.btnIntroIbu.classList.add('is-speaking'),
        onEnd: () => dom.btnIntroIbu.classList.remove('is-speaking')
      }
    );
  }

  dom.btnIntroIbu.addEventListener('click', playIbuGreetingManual);
  dom.btnIbuMini.addEventListener('click', () => {
    audio.playPop(1.06);
    playIbuGreetingManual();
  });

  dom.btnStartGame.addEventListener('click', () => {
    reportFirstPlay();
    audio.playPop(1.18);
    audio.startBgm();
    state.introVisible = false;
    dom.btnIntroIbu.classList.remove('is-speaking');
    dom.introOverlay.classList.add('is-hidden');
  });

  dom.btnCloseSpotlight.addEventListener('click', closeSpotlight);
  dom.spotlightBackdrop.addEventListener('click', closeSpotlight);
  dom.btnReplayToolVoice.addEventListener('click', () => {
    if (state.activeSpotlightTool) {
      audio.playClip(state.activeSpotlightTool.clipId, state.activeSpotlightTool.spoken);
    }
  });

  global.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dom.spotlightOverlay.hidden) {
      closeSpotlight();
    }
  });

  dom.btnDismissRotate.addEventListener('click', () => {
    state.rotateDismissed = true;
    dom.rotateHint.classList.remove('is-shown');
    dom.rotateHint.setAttribute('aria-hidden', 'true');
  });

  // ==================== BOOTSTRAP ====================
  initSession();
  syncAudioButtons();
  updateStageScale();

  // Otomatis memutar sapaan suara Ibu saat halaman pertama dibuka
  setTimeout(() => {
    audio.tryAutoPlayIntro({
      shouldPlay: () => state.introVisible,
      onStart: () => dom.btnIntroIbu.classList.add('is-speaking'),
      onEnd: () => dom.btnIntroIbu.classList.remove('is-speaking')
    });
  }, 260);
})(window);
