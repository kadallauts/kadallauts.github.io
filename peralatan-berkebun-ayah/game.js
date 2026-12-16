/* Mencari Peralatan Berkebun Ayah — Core Game Logic */
(function () {
  'use strict';

  /* ---------- YukSinau Play Counter Hook (safe no-op outside yuksinau.web.id iframe) ---------- */
  let playReported = false;
  function reportFirstPlay() {
    if (playReported || window.parent === window) return;
    if (location.origin !== 'https://yuksinau.web.id') return;
    window.parent.postMessage({ type: 'yuksinau:play-start' }, location.origin);
    playReported = true;
  }

  /* ---------- Tool Catalog (6 Gardening Tools with 6-7 Natural Spots Each) ---------- */
  const TOOLS = [
    {
      id: 'sekop',
      clipId: 'tool-sekop',
      name: 'Sekop Kecil',
      shortName: 'Sekop',
      desc: 'Untuk menggali tanah.',
      img: 'assets/tool-sekop.png',
      spots: [
        { x: 83.0, y: 57.5, w: 8.6, rot: 42 },
        { x: 27.8, y: 40.5, w: 7.4, rot: -22 },
        { x: 92.2, y: 38.5, w: 7.6, rot: -18 },
        { x: 80.5, y: 44.0, w: 7.4, rot: 54 },
        { x: 20.5, y: 44.8, w: 7.2, rot: -48 },
        { x: 48.5, y: 78.5, w: 8.4, rot: 68 },
        { x: 76.5, y: 55.8, w: 8.0, rot: -36 },
      ],
    },
    {
      id: 'penyiram',
      clipId: 'tool-penyiram',
      name: 'Penyiram Tanaman',
      shortName: 'Penyiram',
      desc: 'Untuk menyiram bunga.',
      img: 'assets/tool-gembor.png',
      spots: [
        { x: 56.5, y: 76.5, w: 12.2, rot: -2 },
        { x: 67.5, y: 81.5, w: 12.0, rot: 0 },
        { x: 15.8, y: 83.0, w: 11.4, rot: 2 },
        { x: 85.0, y: 53.5, w: 10.6, rot: -2 },
        { x: 46.8, y: 75.5, w: 11.8, rot: 2 },
        { x: 80.6, y: 28.5, w: 9.8, rot: -3 },
      ],
    },
    {
      id: 'gunting',
      clipId: 'tool-gunting',
      name: 'Gunting Tanaman',
      shortName: 'Gunting',
      desc: 'Untuk merapikan daun.',
      img: 'assets/tool-gunting.png',
      spots: [
        { x: 27.6, y: 40.5, w: 7.2, rot: -6 },
        { x: 84.5, y: 58.2, w: 6.8, rot: 78 },
        { x: 90.2, y: 34.5, w: 7.2, rot: 12 },
        { x: 80.6, y: 30.2, w: 7.0, rot: 64 },
        { x: 20.6, y: 31.2, w: 6.8, rot: -55 },
        { x: 91.5, y: 58.5, w: 7.0, rot: 82 },
        { x: 88.0, y: 69.8, w: 7.2, rot: 62 },
      ],
    },
    {
      id: 'sarung-tangan',
      clipId: 'tool-sarung-tangan',
      name: 'Sarung Tangan Kebun',
      shortName: 'Sarung Tangan',
      desc: 'Untuk melindungi tangan.',
      img: 'assets/tool-sarung-tangan.png',
      spots: [
        { x: 80.8, y: 29.8, w: 7.6, rot: -4 },
        { x: 92.0, y: 36.8, w: 8.0, rot: -6 },
        { x: 20.6, y: 30.8, w: 7.2, rot: 8 },
        { x: 77.5, y: 56.5, w: 7.8, rot: -14 },
        { x: 88.2, y: 70.2, w: 8.0, rot: 6 },
        { x: 26.5, y: 41.0, w: 7.4, rot: 5 },
        { x: 59.5, y: 79.5, w: 7.8, rot: -12 },
      ],
    },
    {
      id: 'garu',
      clipId: 'tool-garu',
      name: 'Garu Kecil',
      shortName: 'Garu',
      desc: 'Untuk meratakan tanah.',
      img: 'assets/tool-garu.png',
      spots: [
        { x: 92.2, y: 38.0, w: 7.4, rot: -38 },
        { x: 80.6, y: 44.0, w: 7.6, rot: 46 },
        { x: 28.2, y: 40.2, w: 7.2, rot: 22 },
        { x: 91.2, y: 58.0, w: 7.6, rot: -44 },
        { x: 20.5, y: 44.6, w: 7.2, rot: 52 },
        { x: 69.0, y: 70.0, w: 7.8, rot: -14 },
        { x: 46.5, y: 80.0, w: 8.0, rot: 66 },
      ],
    },
    {
      id: 'sepatu-bot',
      clipId: 'tool-sepatu-bot',
      name: 'Sepatu Bot Kebun',
      shortName: 'Sepatu Bot',
      desc: 'Untuk melindungi kaki.',
      img: 'assets/tool-sepatu-bot.png',
      spots: [
        { x: 15.6, y: 84.5, w: 10.6, rot: 2 },
        { x: 47.0, y: 75.5, w: 10.2, rot: -3 },
        { x: 66.8, y: 81.5, w: 10.4, rot: 2 },
        { x: 56.8, y: 76.8, w: 10.2, rot: -2 },
        { x: 87.8, y: 69.2, w: 9.6, rot: 2 },
        { x: 78.2, y: 54.0, w: 9.4, rot: -2 },
      ],
    },
  ];

  /* ---------- Playful Garage Distractors (aligned to garage-bg.jpg) ---------- */
  const DISTRACTORS = [
    {
      id: 'cat',
      label: 'Kucing tidur',
      x: 31.5,
      y: 86.5,
      w: 16,
      h: 15,
      sound: 'cat',
      text: 'Meong~ Sst, kucing lagi tidur!',
    },
    {
      id: 'ball',
      label: 'Bola pantai',
      x: 38.8,
      y: 80.2,
      w: 8.5,
      h: 12,
      sound: 'ball',
      text: 'Boing! Ini bola mainan, bukan alat berkebun!',
    },
    {
      id: 'bike',
      label: 'Sepeda merah',
      x: 25.0,
      y: 67.0,
      w: 15,
      h: 22,
      sound: 'bike',
      text: 'Kring-kring! Ini sepeda, bukan alat berkebun!',
    },
    {
      id: 'bucket',
      label: 'Ember biru',
      x: 13.0,
      y: 40.8,
      w: 6.5,
      h: 11,
      sound: 'bucket',
      text: 'Clung! Ini ember biru!',
    },
    {
      id: 'paint',
      label: 'Kaleng cat',
      x: 11.4,
      y: 58.2,
      w: 8.5,
      h: 12,
      sound: 'paint',
      text: 'Ini kaleng cat untuk mengecat tembok!',
    },
    {
      id: 'carpenter',
      label: 'Palu dan obeng',
      x: 72.0,
      y: 39.5,
      w: 9.5,
      h: 18,
      sound: 'paint',
      text: 'Ini palu dan obeng tukang, bukan alat berkebun!',
    },
    {
      id: 'tires',
      label: 'Ban bekas',
      x: 94.0,
      y: 86.5,
      w: 12,
      h: 20,
      sound: 'tire',
      text: 'Bup! Ini ban bekas, bukan alat berkebun!',
    },
  ];

  /* ---------- DOM References ---------- */
  const sceneStage = document.getElementById('scene-stage');
  const floatingControls = document.querySelector('.floating-controls');
  const toolsLayer = document.getElementById('tools-layer');
  const distractorsLayer = document.getElementById('distractors-layer');
  const fxLayer = document.getElementById('fx-layer');
  const flyLayer = document.getElementById('fly-layer');
  const hintBeacon = document.getElementById('hint-beacon');
  const sceneBubble = document.getElementById('scene-bubble');
  const stageTip = document.getElementById('stage-tip');
  const victoryAyah = document.getElementById('victory-ayah');
  const victoryAyahImg = victoryAyah.querySelector('.victory-ayah-img');
  const btnPlayAgain = document.getElementById('btn-play-again');

  const toolboxGrid = document.getElementById('toolbox-grid');
  const toolboxCounter = document.getElementById('toolbox-counter');
  const toolboxDots = document.getElementById('toolbox-dots');

  const btnHint = document.getElementById('btn-hint');
  const btnSound = document.getElementById('btn-sound');
  const btnReplayTop = document.getElementById('btn-replay-top');

  const introCinematic = document.getElementById('intro-cinematic');
  const introTypewriter = document.getElementById('intro-typewriter');
  const btnIntroTap = document.getElementById('btn-intro-tap');
  const btnStartGame = document.getElementById('btn-start-game');

  const toolDialog = document.getElementById('tool-dialog');
  const toolDialogImg = document.getElementById('tool-dialog-img');
  const toolDialogTitle = document.getElementById('tool-dialog-title');
  const toolDialogDesc = document.getElementById('tool-dialog-desc');

  const audio = window.YukSinauAudio;

  /* ---------- Game State ---------- */
  const state = {
    activeSpots: {},
    prevSpots: {},
    roundToken: 0,
    started: false,
    foundIds: new Set(),
    beamX: 50,
    beamY: 52,
    targetX: 50,
    targetY: 52,
    isPointerDragging: false,
    dragMoved: false,
    downClientX: 0,
    downClientY: 0,
    reviewedTool: null,
    hintTimerId: null,
    bubbleTimerId: null,
    tipResetTimerId: null,
    typewriterTimerId: null,
    introSequenceStarted: false,
    introWaitingForTap: false,
    victoryShown: false,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };

  /* ---------- Fallback for <dialog closedby="any"> where unsupported ---------- */
  function installClosedByFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) dialog.close();
      });
    }
  }

  /* ---------- Beam Radius in Real Pixels ---------- */
  function getBeamRadiusPx() {
    const rect = sceneStage.getBoundingClientRect();
    const isPortraitPhone = window.matchMedia('(max-width: 779px) and (orientation: portrait)').matches;
    const ratio = isPortraitPhone ? 0.21 : 0.155;
    return Math.max(72, Math.min(185, Math.round((rect.width || 960) * ratio)));
  }

  function syncBeamRadius() {
    sceneStage.style.setProperty('--fr-px', `${getBeamRadiusPx()}px`);
  }

  function applyBeamPosition() {
    sceneStage.style.setProperty('--fx', `${state.beamX.toFixed(2)}%`);
    sceneStage.style.setProperty('--fy', `${state.beamY.toFixed(2)}%`);
    updateIlluminationStates();
  }

  function animateBeamLoop() {
    const ease = state.reducedMotion ? 1 : 0.28;
    const dx = state.targetX - state.beamX;
    const dy = state.targetY - state.beamY;
    if (Math.abs(dx) > 0.04 || Math.abs(dy) > 0.04) {
      state.beamX += dx * ease;
      state.beamY += dy * ease;
      applyBeamPosition();
    }
    requestAnimationFrame(animateBeamLoop);
  }

  function isPointLit(xPct, yPct, paddingFactor = 1.0) {
    if (sceneStage.dataset.lit === 'true') return true;
    const rect = sceneStage.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const bx = (state.beamX / 100) * rect.width;
    const by = (state.beamY / 100) * rect.height;
    const tx = (xPct / 100) * rect.width;
    const ty = (yPct / 100) * rect.height;
    const radiusPx = getBeamRadiusPx() * paddingFactor;
    return Math.hypot(tx - bx, ty - by) <= radiusPx;
  }

  function updateIlluminationStates() {
    const isStageLit = sceneStage.dataset.lit === 'true';

    const toolEls = toolsLayer.querySelectorAll('.garage-tool');
    for (const el of toolEls) {
      const id = el.dataset.toolId;
      if (state.foundIds.has(id) || isStageLit) {
        el.classList.remove('is-lit');
        continue;
      }
      const x = parseFloat(el.dataset.x);
      const y = parseFloat(el.dataset.y);
      el.classList.toggle('is-lit', isPointLit(x, y, 0.96));
    }

    const distractorEls = distractorsLayer.querySelectorAll('.distractor-btn');
    for (const el of distractorEls) {
      if (isStageLit) {
        el.classList.remove('is-lit');
        continue;
      }
      const x = parseFloat(el.dataset.x);
      const y = parseFloat(el.dataset.y);
      // Same illumination radius as gardening tools so both glow identically
      el.classList.toggle('is-lit', isPointLit(x, y, 0.96));
    }
  }

  /* ---------- Collision-Free Random Tool Placement ---------- */
  function shuffleList(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function spotsOverlap(a, b, minDist) {
    return Math.hypot(a.x - b.x, a.y - b.y) < minDist;
  }

  function assignRandomSpots() {
    const prev = state.activeSpots || {};
    const orderedTools = shuffleList(TOOLS);
    const chosen = {};
    const placed = [];

    function solve(idx, minDist, avoidPrev) {
      if (idx >= orderedTools.length) return true;
      const tool = orderedTools[idx];
      const prevSpot = prev[tool.id];

      let candidates = shuffleList(tool.spots);
      if (avoidPrev && prevSpot) {
        const fresh = candidates.filter((s) => s.x !== prevSpot.x || s.y !== prevSpot.y);
        const same = candidates.filter((s) => s.x === prevSpot.x && s.y === prevSpot.y);
        candidates = fresh.concat(same);
      }

      for (const spot of candidates) {
        if (avoidPrev && prevSpot && spot.x === prevSpot.x && spot.y === prevSpot.y) {
          continue;
        }
        if (placed.some((p) => spotsOverlap(p, spot, minDist))) {
          continue;
        }
        chosen[tool.id] = spot;
        placed.push(spot);
        if (solve(idx + 1, minDist, avoidPrev)) return true;
        placed.pop();
        delete chosen[tool.id];
      }
      return false;
    }

    // Try strict non-overlapping + all tools moved from previous round; relax gracefully if needed
    const ok =
      solve(0, 11.5, true) ||
      solve(0, 9.5, true) ||
      solve(0, 9.5, false) ||
      solve(0, 7.0, false);

    if (!ok) {
      for (const tool of TOOLS) {
        chosen[tool.id] = tool.spots[Math.floor(Math.random() * tool.spots.length)];
      }
    }

    state.prevSpots = prev;
    state.activeSpots = chosen;
  }

  function getActiveSpot(tool) {
    return state.activeSpots[tool.id] || tool.spots[0];
  }

  /* ---------- Render Garage Tools, Distractors & Toolbox ---------- */
  function buildScene() {
    toolsLayer.innerHTML = '';
    distractorsLayer.innerHTML = '';

    // Distractors (with identical golden sparkle ring when illuminated!)
    for (const d of DISTRACTORS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'distractor-btn';
      btn.dataset.distractorId = d.id;
      btn.dataset.x = String(d.x);
      btn.dataset.y = String(d.y);
      btn.style.left = `${d.x}%`;
      btn.style.top = `${d.y}%`;
      btn.style.width = `${d.w}%`;
      btn.style.height = `${d.h}%`;
      btn.setAttribute('aria-label', d.label);

      const sparkle = document.createElement('span');
      sparkle.className = 'item-sparkle-ring';
      sparkle.setAttribute('aria-hidden', 'true');
      btn.appendChild(sparkle);

      btn.addEventListener('focus', () => {
        state.targetX = d.x;
        state.targetY = d.y;
      });

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.dragMoved) return;
        const lit = isPointLit(d.x, d.y, 1.02);
        if (!lit) {
          aimBeamAt(d.x, d.y);
          audio.sfxClick();
          return;
        }
        triggerDistractor(d, btn);
      });

      distractorsLayer.appendChild(btn);
    }

    // Gardening tools (using freshly randomized non-overlapping spots)
    for (const tool of TOOLS) {
      const spot = getActiveSpot(tool);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'garage-tool';
      btn.dataset.toolId = tool.id;
      btn.dataset.x = String(spot.x);
      btn.dataset.y = String(spot.y);
      btn.style.left = `${spot.x}%`;
      btn.style.top = `${spot.y}%`;
      btn.style.setProperty('--w', `${spot.w}%`);
      btn.style.setProperty('--rot', `${spot.rot}deg`);
      btn.setAttribute('aria-label', `${tool.name} di garasi`);

      const sparkle = document.createElement('span');
      sparkle.className = 'item-sparkle-ring';
      sparkle.setAttribute('aria-hidden', 'true');

      const img = document.createElement('img');
      img.src = tool.img;
      img.alt = '';
      img.draggable = false;

      btn.appendChild(sparkle);
      btn.appendChild(img);

      btn.addEventListener('focus', () => {
        if (!state.foundIds.has(tool.id)) {
          state.targetX = spot.x;
          state.targetY = spot.y;
        }
      });

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.dragMoved || state.foundIds.has(tool.id)) return;
        const lit = isPointLit(spot.x, spot.y, 1.02);
        if (!lit) {
          aimBeamAt(spot.x, spot.y);
          audio.sfxClick();
          return;
        }
        discoverAndTossTool(tool, btn, spot);
      });

      toolsLayer.appendChild(btn);
    }
  }

  function buildToolbox() {
    toolboxGrid.innerHTML = '';
    toolboxDots.innerHTML = '';

    for (const tool of TOOLS) {
      const dot = document.createElement('span');
      dot.className = 'progress-dot';
      dot.dataset.toolId = tool.id;
      toolboxDots.appendChild(dot);

      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'toolbox-slot';
      slot.dataset.slotId = tool.id;
      slot.disabled = true;
      slot.setAttribute('aria-label', `${tool.name} belum ditemukan`);

      const check = document.createElement('span');
      check.className = 'slot-check';
      check.setAttribute('aria-hidden', 'true');
      check.textContent = '✓';

      const img = document.createElement('img');
      img.className = 'slot-img';
      img.src = tool.img;
      img.alt = '';
      img.draggable = false;

      const label = document.createElement('span');
      label.className = 'slot-label';
      label.textContent = '?';

      slot.appendChild(check);
      slot.appendChild(img);
      slot.appendChild(label);

      // Popup opens ONLY when the user clicks a collected tool inside Kotak Perkakas
      slot.addEventListener('click', () => {
        if (!state.foundIds.has(tool.id)) return;
        openToolInfoDialog(tool);
      });

      toolboxGrid.appendChild(slot);
    }

    updateToolboxCounter();
  }

  function getDefaultStageTip() {
    const count = state.foundIds.size;
    if (count === TOOLS.length) {
      return 'Semua alat ketemu! Ketuk alat di Kotak Perkakas untuk melihat fungsinya.';
    }
    if (count > 0) {
      return `Bagus! Masih ada ${TOOLS.length - count} alat berkebun lagi di garasi.`;
    }
    return 'Geser senter untuk mencari, lalu ketuk alat berkebun!';
  }

  function updateToolboxCounter(temporaryMessage) {
    const count = state.foundIds.size;
    toolboxCounter.textContent = `${count} / ${TOOLS.length}`;
    clearTimeout(state.tipResetTimerId);
    if (temporaryMessage) {
      stageTip.textContent = temporaryMessage;
      state.tipResetTimerId = setTimeout(() => {
        stageTip.textContent = getDefaultStageTip();
      }, 3600);
    } else {
      stageTip.textContent = getDefaultStageTip();
    }
  }

  /* ---------- Pointer / Flashlight Controls ---------- */
  function clientToStagePercent(clientX, clientY, touchLiftPx = 0) {
    const rect = sceneStage.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - touchLiftPx - rect.top) / rect.height) * 100;
    return {
      x: Math.max(4, Math.min(96, x)),
      y: Math.max(6, Math.min(94, y)),
    };
  }

  function aimBeamAt(xPct, yPct) {
    state.targetX = xPct;
    state.targetY = yPct;
  }

  if (floatingControls) {
    floatingControls.addEventListener('pointerdown', (e) => e.stopPropagation());
    floatingControls.addEventListener('pointerup', (e) => e.stopPropagation());
  }

  sceneStage.addEventListener('pointerdown', (e) => {
    if (!state.started || sceneStage.dataset.lit === 'true') return;
    if (e.target.closest('.floating-controls')) return;
    state.isPointerDragging = true;
    state.dragMoved = false;
    state.downClientX = e.clientX;
    state.downClientY = e.clientY;
    audio.ensureContext();
  });

  sceneStage.addEventListener('pointermove', (e) => {
    if (!state.started || sceneStage.dataset.lit === 'true') return;
    if (e.pointerType === 'mouse') {
      const pos = clientToStagePercent(e.clientX, e.clientY, 0);
      aimBeamAt(pos.x, pos.y);
      return;
    }
    if (!state.isPointerDragging) return;
    const dist = Math.hypot(e.clientX - state.downClientX, e.clientY - state.downClientY);
    if (dist > 10) {
      state.dragMoved = true;
    }
    const lift = e.pointerType === 'touch' ? 14 : 0;
    const pos = clientToStagePercent(e.clientX, e.clientY, lift);
    aimBeamAt(pos.x, pos.y);
  });

  window.addEventListener('pointerup', (e) => {
    if (!state.isPointerDragging) return;
    state.isPointerDragging = false;
    if (!state.dragMoved && e.target === sceneStage && sceneStage.dataset.lit !== 'true') {
      const pos = clientToStagePercent(e.clientX, e.clientY, 0);
      aimBeamAt(pos.x, pos.y);
      audio.sfxClick();
    }
    setTimeout(() => {
      state.dragMoved = false;
    }, 40);
  });

  /* ---------- Distractor Feedback ---------- */
  function triggerDistractor(d, btnEl) {
    audio.sfxDistractor(d.sound);
    btnEl.classList.remove('is-bouncing');
    void btnEl.offsetWidth;
    btnEl.classList.add('is-bouncing');
    showSceneBubble(d.x, Math.max(20, d.y - d.h * 0.35), d.text);
  }

  function showSceneBubble(xPct, yPct, message) {
    clearTimeout(state.bubbleTimerId);
    const clampedX = Math.max(18, Math.min(82, xPct));
    const clampedY = Math.max(18, Math.min(84, yPct));
    sceneBubble.style.left = `${clampedX}%`;
    sceneBubble.style.top = `${clampedY}%`;
    sceneBubble.textContent = message;
    sceneBubble.hidden = false;
    state.bubbleTimerId = setTimeout(() => {
      sceneBubble.hidden = true;
    }, 2300);
  }

  /* ---------- Sparkle Particle Burst ---------- */
  function spawnSparkles(xPct, yPct) {
    if (state.reducedMotion) return;
    const count = 12;
    for (let i = 0; i < count; i++) {
      const star = document.createElement('span');
      star.className = 'spark-star';
      star.style.left = `${xPct}%`;
      star.style.top = `${yPct}%`;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 34 + Math.random() * 44;
      star.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
      star.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
      fxLayer.appendChild(star);
      setTimeout(() => star.remove(), 740);
    }
  }

  /* ---------- Direct Toss to Kotak Perkakas (No Popup on Garage Click) ---------- */
  function discoverAndTossTool(tool, btnEl, spot) {
    if (state.foundIds.has(tool.id)) return;
    state.foundIds.add(tool.id);

    hideHint();
    sceneBubble.hidden = true;

    const isLastTool = state.foundIds.size === TOOLS.length;
    const roundToken = state.roundToken;
    let landed = false;
    let audioFinished = !isLastTool;
    let victoryTimer = null;

    const maybeStartVictory = () => {
      if (!isLastTool || state.victoryShown || state.roundToken !== roundToken) return;
      if (!landed || !audioFinished) return;
      clearTimeout(victoryTimer);
      triggerVictory();
    };

    audio.sfxFound();
    audio.playNarration(tool.clipId, {
      onEnd: () => {
        audioFinished = true;
        maybeStartVictory();
      },
      onUnavailable: () => {
        audioFinished = true;
        maybeStartVictory();
      },
      onBlocked: () => {
        audioFinished = true;
        maybeStartVictory();
      },
    });

    if (isLastTool) {
      // Safety fallback in case browser skips ended event
      victoryTimer = setTimeout(() => {
        audioFinished = true;
        maybeStartVictory();
      }, 4500);
    }

    spawnSparkles(spot.x, spot.y);

    const slotEl = toolboxGrid.querySelector(`[data-slot-id="${tool.id}"]`);
    const dotEl = toolboxDots.querySelector(`[data-tool-id="${tool.id}"]`);
    const fromRect = btnEl.getBoundingClientRect();

    btnEl.classList.add('is-found');
    updateIlluminationStates();

    const finalizeLanding = () => {
      if (state.roundToken !== roundToken) return;
      if (slotEl) {
        slotEl.classList.add('is-collected');
        slotEl.disabled = false;
        slotEl.setAttribute('aria-label', `${tool.name} — ketuk untuk melihat fungsinya`);
        const label = slotEl.querySelector('.slot-label');
        if (label) label.textContent = tool.shortName;
        slotEl.classList.remove('just-landed');
        void slotEl.offsetWidth;
        slotEl.classList.add('just-landed');
      }
      if (dotEl) {
        dotEl.classList.add('is-filled');
      }
      updateToolboxCounter(`Ketemu ${tool.name}! ${tool.desc}`);
      scheduleAutoHint();

      landed = true;
      maybeStartVictory();
    };

    if (!state.reducedMotion && slotEl) {
      const toRect = slotEl.getBoundingClientRect();
      const flyer = document.createElement('img');
      flyer.src = tool.img;
      flyer.alt = '';
      flyer.className = 'flying-tool';
      flyer.style.left = `${fromRect.left}px`;
      flyer.style.top = `${fromRect.top}px`;
      flyer.style.width = `${fromRect.width}px`;
      flyer.style.height = `${fromRect.height}px`;
      flyLayer.appendChild(flyer);

      audio.sfxStore();

      const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
      const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);
      const midY = Math.min(0, dy * 0.35) - 72;

      const anim = flyer.animate(
        [
          { transform: 'translate(0px, 0px) scale(1.18) rotate(0deg)', opacity: 1 },
          { transform: `translate(${dx * 0.5}px, ${midY}px) scale(1.28) rotate(-12deg)`, opacity: 1, offset: 0.48 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.56) rotate(8deg)`, opacity: 0.96 },
        ],
        {
          duration: 600,
          easing: 'cubic-bezier(0.22, 0.85, 0.36, 1)',
          fill: 'forwards',
        }
      );

      anim.addEventListener('finish', () => {
        flyer.remove();
        finalizeLanding();
      });
    } else {
      audio.sfxStore();
      finalizeLanding();
    }
  }

  /* ---------- Tool Info Popup (Triggered from Kotak Perkakas) ---------- */
  function openToolInfoDialog(tool) {
    state.reviewedTool = tool;
    toolDialogImg.src = tool.img;
    toolDialogImg.alt = tool.name;
    toolDialogTitle.textContent = tool.name;
    toolDialogDesc.textContent = tool.desc;

    if (!toolDialog.open) {
      toolDialog.showModal();
    }
    audio.playNarration(tool.clipId);
  }

  toolDialogImg.addEventListener('click', () => {
    if (!state.reviewedTool) return;
    audio.playNarration(state.reviewedTool.clipId);
  });

  toolDialog.addEventListener('close', () => {
    audio.stopNarration();
    toolDialog.returnValue = '';
    state.reviewedTool = null;
  });

  /* ---------- Gentle Hint System ---------- */
  function hideHint() {
    hintBeacon.hidden = true;
  }

  function showHintForNextTool(playSound = true) {
    if (!state.started || state.foundIds.size >= TOOLS.length) return;
    const remaining = TOOLS.filter((t) => !state.foundIds.has(t.id));
    if (!remaining.length) return;
    const pick = remaining[0];
    const spot = getActiveSpot(pick);
    hintBeacon.style.left = `${spot.x}%`;
    hintBeacon.style.top = `${spot.y}%`;
    hintBeacon.hidden = false;
    if (playSound) {
      audio.sfxHint();
    }
  }

  function scheduleAutoHint() {
    clearTimeout(state.hintTimerId);
    if (!state.started || state.foundIds.size >= TOOLS.length) return;
    state.hintTimerId = setTimeout(() => {
      if (!toolDialog.open && introCinematic.hidden && state.foundIds.size < TOOLS.length) {
        showHintForNextTool(false);
      }
    }, 18000);
  }

  btnHint.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.ensureContext();
    showHintForNextTool(true);
  });

  /* ---------- Victory Sequence (Brighten Garage + Centered Ayah + Voice) ---------- */
  function triggerVictory() {
    state.victoryShown = true;
    clearTimeout(state.hintTimerId);
    clearTimeout(state.tipResetTimerId);
    hideHint();
    sceneBubble.hidden = true;

    // Slowly brighten the ceiling lamp & lift the darkness
    sceneStage.dataset.lit = 'true';
    updateIlluminationStates();

    victoryAyah.hidden = false;
    spawnSparkles(50, 44);
    audio.sfxVictory();
    audio.playNarration('victory');
  }

  if (victoryAyahImg) {
    victoryAyahImg.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.playNarration('victory');
    });
  }

  btnPlayAgain.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.sfxClick();
    resetGame(true);
  });

  /* ---------- Sound Mute Toggle & Replay ---------- */
  btnSound.addEventListener('click', (e) => {
    e.stopPropagation();
    const nextMuted = btnSound.getAttribute('aria-pressed') !== 'true';
    btnSound.setAttribute('aria-pressed', String(nextMuted));
    btnSound.setAttribute('aria-label', nextMuted ? 'Nyalakan suara' : 'Matikan suara');
    audio.setMuted(nextMuted);
    if (!nextMuted) {
      audio.sfxClick();
    }
  });

  btnReplayTop.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.sfxClick();
    resetGame(true);
  });

  /* ---------- Cinematic Intro Synced with Ayah's Voice ---------- */
  function finishTypewriter() {
    clearInterval(state.typewriterTimerId);
    state.typewriterTimerId = null;
    const fullText = introTypewriter.dataset.fullText || '';
    introTypewriter.textContent = fullText;
    introTypewriter.classList.remove('is-typing');
    btnStartGame.classList.add('is-ready');
  }

  function startTypewriter(durationSeconds) {
    const fullText = introTypewriter.dataset.fullText || '';
    btnIntroTap.hidden = true;
    btnStartGame.hidden = false;

    if (state.reducedMotion) {
      finishTypewriter();
      return;
    }

    clearInterval(state.typewriterTimerId);
    introTypewriter.textContent = '';
    introTypewriter.classList.add('is-typing');
    btnStartGame.classList.remove('is-ready');

    // Sync typing speed to Ayah's spoken clip duration when available
    const totalMs =
      durationSeconds && Number.isFinite(durationSeconds) && durationSeconds > 1
        ? Math.max(2200, (durationSeconds - 0.55) * 1000)
        : fullText.length * 52;
    const stepMs = Math.max(28, Math.min(95, Math.round(totalMs / Math.max(1, fullText.length))));

    let idx = 0;
    state.typewriterTimerId = setInterval(() => {
      idx += 1;
      introTypewriter.textContent = fullText.slice(0, idx);
      if (idx >= fullText.length) {
        finishTypewriter();
      }
    }, stepMs);
  }

  function launchSyncedIntro(isUserGesture) {
    if (state.introSequenceStarted) return;
    state.introSequenceStarted = true;
    state.introWaitingForTap = false;

    if (isUserGesture) {
      audio.ensureContext();
    }

    audio.playNarration('intro', {
      onPlay: (audioEl) => {
        startTypewriter(audioEl.duration);
        btnStartGame.focus();
      },
      onBlocked: () => {
        // Browser blocked autoplay before user gesture: wait for one tap so voice + text play together
        state.introSequenceStarted = false;
        state.introWaitingForTap = true;
        introTypewriter.textContent = '';
        btnStartGame.hidden = true;
        btnIntroTap.hidden = false;
        btnIntroTap.focus();
      },
      onUnavailable: () => {
        startTypewriter(null);
        btnStartGame.focus();
      },
    });
  }

  introCinematic.addEventListener('click', (e) => {
    if (state.introWaitingForTap) {
      e.preventDefault();
      launchSyncedIntro(true);
      return;
    }
    if (e.target === introTypewriter && state.typewriterTimerId) {
      finishTypewriter();
    }
  });

  btnStartGame.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.started) return;
    finishTypewriter();
    audio.stopNarration();
    state.started = true;
    audio.ensureContext();
    audio.sfxClick();
    audio.startBgm();
    reportFirstPlay();

    if (state.reducedMotion) {
      introCinematic.hidden = true;
    } else {
      introCinematic.classList.add('is-closing');
      setTimeout(() => {
        introCinematic.hidden = true;
        introCinematic.classList.remove('is-closing');
      }, 520);
    }

    scheduleAutoHint();
    updateIlluminationStates();
  });

  function resetGame(switchLayout) {
    state.roundToken += 1;
    clearTimeout(state.hintTimerId);
    clearTimeout(state.bubbleTimerId);
    clearTimeout(state.tipResetTimerId);
    audio.stopNarration();

    if (switchLayout) {
      assignRandomSpots();
    }

    state.foundIds.clear();
    state.victoryShown = false;
    state.reviewedTool = null;
    state.beamX = 50;
    state.beamY = 52;
    state.targetX = 50;
    state.targetY = 52;

    sceneStage.dataset.lit = 'false';
    sceneBubble.hidden = true;
    victoryAyah.hidden = true;
    hideHint();

    buildScene();
    buildToolbox();
    applyBeamPosition();

    state.started = true;
    audio.startBgm();
    scheduleAutoHint();
  }

  /* ---------- Init ---------- */
  installClosedByFallback();
  assignRandomSpots();
  buildScene();
  buildToolbox();
  syncBeamRadius();
  applyBeamPosition();
  requestAnimationFrame(animateBeamLoop);

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      syncBeamRadius();
      updateIlluminationStates();
    });
    ro.observe(sceneStage);
  }

  window.addEventListener('resize', () => {
    syncBeamRadius();
    updateIlluminationStates();
  });

  // Start synced cinematic storybook intro (voice + typewriter together)
  launchSyncedIntro(false);
})();
