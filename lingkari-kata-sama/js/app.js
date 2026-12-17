/**
 * Lingkari Kata yang Sama — Aplikasi Utama
 * - Panggung rasio terkunci 16:9 (1280 × 720) yang presisi di semua browser
 * - Deteksi coretan lingkaran ramah motorik anak 3–6 tahun + Mode Ketuk
 * - Tampilan 5 Baris (Lembar) & 1 Baris Fokus (Balita 3–4 tahun)
 * - Integrasi Suara Kata (siap ElevenLabs) + Efek Visual & Konfeti
 */
(function (global) {
  const NS = (global.LingkariKata = global.LingkariKata || {});
  const { PACKS, CRAYON_PALETTE, buildPackSession, getWordIconSvg, KidsSoundEngine } = NS;

  const STAGE_W = 1280;
  const STAGE_H = 720;
  const STORAGE_KEY = 'lingkari_kata_sama_progress_v1';

  let playReported = false;
  function reportFirstPlay() {
    if (playReported || global.parent === global) return;
    if (global.location.origin !== 'https://yuksinau.web.id') return;
    global.parent.postMessage({ type: 'yuksinau:play-start' }, global.location.origin);
    playReported = true;
  }

  const STAR_SVG = `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.2l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.2z"/>
    </svg>`;

  const SPEAKER_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
      <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
    </svg>`;

  const ARROW_SVG = `
    <svg viewBox="0 0 36 20" fill="none" aria-hidden="true">
      <path d="M3 10h27m0 0l-7.5-7M30 10l-7.5 7" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;

  const PLAY_TRIANGLE_SVG = `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5.2v13.6a1.2 1.2 0 0 0 1.85 1l10.6-6.8a1.2 1.2 0 0 0 0-2L8.85 4.2A1.2 1.2 0 0 0 7 5.2z"/>
    </svg>`;

  // ==================== DOM REFERENCES ====================
  const dom = {
    viewportShell: document.getElementById('viewportShell'),
    stageFrame: document.getElementById('stageFrame'),
    stageRoot: document.getElementById('stageRoot'),
    confettiCanvas: document.getElementById('confettiCanvas'),
    topBar: document.getElementById('topBar'),

    btnHome: document.getElementById('btnHome'),
    activePackImg: document.getElementById('activePackImg'),
    starTrackDots: document.getElementById('starTrackDots'),
    progressCount: document.getElementById('progressCount'),

    btnMusic: document.getElementById('btnMusic'),
    btnVoice: document.getElementById('btnVoice'),
    btnFullscreen: document.getElementById('btnFullscreen'),
    btnMenuMusic: document.getElementById('btnMenuMusic'),
    btnMenuVoice: document.getElementById('btnMenuVoice'),
    btnMenuFullscreen: document.getElementById('btnMenuFullscreen'),

    screenMenu: document.getElementById('screenMenu'),
    screenPlay: document.getElementById('screenPlay'),
    screenCelebrate: document.getElementById('screenCelebrate'),

    btnMascotHello: document.getElementById('btnMascotHello'),
    packGrid: document.getElementById('packGrid'),

    btnPlayMascot: document.getElementById('btnPlayMascot'),
    visualCuePill: document.querySelector('.visual-cue-pill'),
    rowsStageWrap: document.getElementById('rowsStageWrap'),
    rowsStage: document.getElementById('rowsStage'),
    drawCanvas: document.getElementById('drawCanvas'),

    btnPrevPage: document.getElementById('btnPrevPage'),
    pageDots: document.getElementById('pageDots'),
    btnNextPage: document.getElementById('btnNextPage'),
    btnModeDraw: document.getElementById('btnModeDraw'),
    btnModeTap: document.getElementById('btnModeTap'),
    btnViewSheet: document.getElementById('btnViewSheet'),
    btnViewFocus: document.getElementById('btnViewFocus'),
    btnShuffle: document.getElementById('btnShuffle'),
    crayonTray: document.getElementById('crayonTray'),

    nextPackThumb: document.getElementById('nextPackThumb'),
    btnNextPack: document.getElementById('btnNextPack'),
    btnReplay: document.getElementById('btnReplay'),
    btnCelebrateHome: document.getElementById('btnCelebrateHome'),

    rotateHint: document.getElementById('rotateHint'),
    btnDismissRotate: document.getElementById('btnDismissRotate')
  };

  // ==================== APP STATE ====================
  const state = {
    screen: 'menu', // 'menu' | 'play' | 'celebrate'
    activePackIndex: 0,
    rows: [],
    viewMode: 'sheet', // 'sheet' (5 rows/page) | 'focus' (1 big row)
    inputMode: 'draw', // 'draw' | 'tap'
    pageIndex: 0,
    activeCrayon: CRAYON_PALETTE[0],
    stageScale: 1,
    rotateHintDismissed: false,
    progress: loadProgress(),
    autoAdvanceTimer: null
  };

  const audio = new KidsSoundEngine({
    useElevenLabsFiles: true
  });
  audio.bindFirstGestureUnlock();

  // ==================== PROGRESS STORAGE ====================
  function loadProgress() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveProgress(packId, solvedCount) {
    const prev = state.progress[packId] || 0;
    const next = Math.max(prev, solvedCount);
    state.progress[packId] = next;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch (_) {}
  }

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

    const scale = Math.min(availW / STAGE_W, availH / STAGE_H);
    state.stageScale = Math.max(0.15, scale);

    // Kunci dimensi layout pembungkus persis 16:9 agar di HP/tablet/desktop selalu terpusat tanpa terpotong
    const frameW = Math.floor(STAGE_W * state.stageScale);
    const frameH = Math.floor(STAGE_H * state.stageScale);
    dom.stageFrame.style.width = `${frameW}px`;
    dom.stageFrame.style.height = `${frameH}px`;
    dom.stageRoot.style.setProperty('--stage-scale', String(state.stageScale));

    // Tampilkan petunjuk ikon putar layar halus khusus HP sangat sempit posisi tegak
    const isNarrowPortrait = availH > availW && availW < 640;
    dom.rotateHint.classList.toggle('is-shown', isNarrowPortrait && !state.rotateHintDismissed);
    dom.rotateHint.setAttribute('aria-hidden', String(!(isNarrowPortrait && !state.rotateHintDismissed)));

    resizeDrawCanvas();
  }

  if ('ResizeObserver' in global) {
    const ro = new ResizeObserver(() => updateStageScale());
    ro.observe(dom.viewportShell);
  }
  if (global.visualViewport) {
    global.visualViewport.addEventListener('resize', updateStageScale);
  }
  global.addEventListener('resize', updateStageScale);
  global.addEventListener('orientationchange', () => setTimeout(updateStageScale, 150));

  // ==================== CONFETTI ENGINE (1280 x 720 STAGE SPACE) ====================
  const confetti = {
    ctx: dom.confettiCanvas.getContext('2d'),
    particles: [],
    rafId: null,
    colors: ['#E4573D', '#F2B705', '#2589BD', '#3A9D58', '#8454B8', '#FF9F68']
  };

  function burstConfetti(x, y, count = 28, spread = 8) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 3 + Math.random() * spread;
      confetti.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.2,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        color: confetti.colors[i % confetti.colors.length],
        shape: i % 3 === 0 ? 'circle' : 'rect',
        life: 1,
        decay: 0.014 + Math.random() * 0.012
      });
    }
    if (!confetti.rafId) {
      confetti.rafId = requestAnimationFrame(tickConfetti);
    }
  }

  function launchCelebrationConfetti() {
    burstConfetti(320, 260, 40, 10);
    setTimeout(() => burstConfetti(960, 240, 40, 10), 180);
    setTimeout(() => burstConfetti(640, 180, 48, 12), 360);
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
        ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.32, p.size, p.size * 0.64);
      }
      ctx.restore();
      next.push(p);
    }
    confetti.particles = next;
    if (next.length > 0) {
      confetti.rafId = requestAnimationFrame(tickConfetti);
    } else {
      confetti.rafId = null;
    }
  }

  function getElementStageCenter(el) {
    const stageRect = dom.stageRoot.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    return {
      x: ((elRect.left + elRect.width / 2) - stageRect.left) * (STAGE_W / stageRect.width),
      y: ((elRect.top + elRect.height / 2) - stageRect.top) * (STAGE_H / stageRect.height)
    };
  }

  // ==================== CRAYON DRAWING CANVAS ====================
  const drawState = {
    ctx: dom.drawCanvas.getContext('2d'),
    logicalW: 1160,
    logicalH: 440,
    isDrawing: false,
    pointerId: null,
    points: [],
    lastScratchTime: 0,
    fadeRaf: null
  };

  function resizeDrawCanvas() {
    const w = dom.rowsStageWrap.clientWidth || 1160;
    const h = dom.rowsStageWrap.clientHeight || 440;
    drawState.logicalW = w;
    drawState.logicalH = h;
    const dpr = Math.min(3, (global.devicePixelRatio || 1) * Math.max(1, state.stageScale));
    dom.drawCanvas.width = Math.round(w * dpr);
    dom.drawCanvas.height = Math.round(h * dpr);
    drawState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clearDrawCanvas() {
    if (drawState.fadeRaf) {
      cancelAnimationFrame(drawState.fadeRaf);
      drawState.fadeRaf = null;
    }
    drawState.ctx.clearRect(0, 0, drawState.logicalW, drawState.logicalH);
  }

  function clientToCanvasPoint(clientX, clientY) {
    const rect = dom.drawCanvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (drawState.logicalW / rect.width),
      y: (clientY - rect.top) * (drawState.logicalH / rect.height)
    };
  }

  function renderCrayonStroke(points, colorHex, alpha = 1) {
    const ctx = drawState.ctx;
    ctx.clearRect(0, 0, drawState.logicalW, drawState.logicalH);
    if (points.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = colorHex;

    // Lapisan inti krayon lembut
    ctx.globalAlpha = 0.85 * alpha;
    ctx.lineWidth = state.viewMode === 'focus' ? 9 : 7;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const mx = (points[i].x + points[i + 1].x) * 0.5;
      const my = (points[i].y + points[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();

    // Lapisan serat lilin krayon halus
    ctx.globalAlpha = 0.36 * alpha;
    ctx.lineWidth = state.viewMode === 'focus' ? 4.5 : 3.2;
    ctx.beginPath();
    ctx.moveTo(points[0].x + 1.4, points[0].y - 1.2);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x + (i % 2 === 0 ? 1.5 : -1.2), points[i].y + (i % 3 === 0 ? -1.4 : 1.1));
    }
    ctx.stroke();
    ctx.restore();
  }

  function fadeOutRawStroke(points, colorHex) {
    const snapshot = points.slice();
    let alpha = 0.92;
    const step = () => {
      alpha -= 0.14;
      if (alpha <= 0) {
        clearDrawCanvas();
        return;
      }
      renderCrayonStroke(snapshot, colorHex, alpha);
      drawState.fadeRaf = requestAnimationFrame(step);
    };
    drawState.fadeRaf = requestAnimationFrame(step);
  }

  function evaluateDrawnStroke(points) {
    if (points.length < 2) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let pathLen = 0;

    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
      if (i > 0) {
        pathLen += Math.hypot(pt.x - points[i - 1].x, pt.y - points[i - 1].y);
      }
    }

    const canvasRect = dom.drawCanvas.getBoundingClientRect();
    const scaleX = drawState.logicalW / canvasRect.width;
    const scaleY = drawState.logicalH / canvasRect.height;

    const cards = Array.from(dom.rowsStage.querySelectorAll('.choice-card:not(.is-locked)'));
    if (cards.length === 0) return;

    // Jika anak hanya mengetuk singkat saat di Mode Coret, beri isyarat cincin halus
    if (pathLen < 42) {
      const tapPt = points[points.length - 1];
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        const l = (r.left - canvasRect.left) * scaleX;
        const t = (r.top - canvasRect.top) * scaleY;
        const ri = (r.right - canvasRect.left) * scaleX;
        const b = (r.bottom - canvasRect.top) * scaleY;
        if (tapPt.x >= l && tapPt.x <= ri && tapPt.y >= t && tapPt.y <= b) {
          audio.playPop(0.95);
          card.classList.remove('is-nudge');
          void card.offsetWidth;
          card.classList.add('is-nudge');
          break;
        }
      }
      return;
    }

    // Evaluasi kartu pilihan paling cocok yang dilingkari/ditandai anak (sangat ramah motorik balita)
    const strokeCx = (minX + maxX) * 0.5;
    const strokeCy = (minY + maxY) * 0.5;
    let bestCard = null;
    let bestScore = 0;

    for (const card of cards) {
      const r = card.getBoundingClientRect();
      const left = (r.left - canvasRect.left) * scaleX;
      const top = (r.top - canvasRect.top) * scaleY;
      const right = (r.right - canvasRect.left) * scaleX;
      const bottom = (r.bottom - canvasRect.top) * scaleY;
      const cx = (left + right) * 0.5;
      const cy = (top + bottom) * 0.5;

      const pad = state.viewMode === 'focus' ? 30 : 22;
      const overlaps = !(maxX < left - pad || minX > right + pad || maxY < top - pad || minY > bottom + pad);
      if (!overlaps) continue;

      let nearCount = 0;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.x >= left - pad && p.x <= right + pad && p.y >= top - pad && p.y <= bottom + pad) {
          nearCount++;
        }
      }

      const ratio = nearCount / points.length;
      const centerInsideStroke = cx >= minX - 18 && cx <= maxX + 18 && cy >= minY - 18 && cy <= maxY + 18;
      const dist = Math.hypot(strokeCx - cx, strokeCy - cy);

      let score = ratio * 100;
      if (centerInsideStroke) score += 65;
      score -= dist * 0.35;

      if (score > bestScore && (centerInsideStroke || ratio >= 0.32)) {
        bestScore = score;
        bestCard = card;
      }
    }

    if (bestCard) {
      const rowIdx = Number(bestCard.dataset.rowIndex);
      const word = bestCard.dataset.word;
      handleChoiceAttempt(rowIdx, word, bestCard);
    }
  }

  dom.drawCanvas.addEventListener('pointerdown', (e) => {
    if (state.inputMode !== 'draw' || state.screen !== 'play') return;
    if (e.button && e.button !== 0) return;

    // Pengaman ekstra: jika jari menyentuh kotak target kata, langsung ucapkan katanya
    const targetBtns = dom.rowsStage.querySelectorAll('.target-btn');
    for (const tb of targetBtns) {
      const r = tb.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        speakTargetRow(Number(tb.dataset.rowIndex));
        return;
      }
    }

    e.preventDefault();
    dom.drawCanvas.setPointerCapture(e.pointerId);
    clearDrawCanvas();
    drawState.isDrawing = true;
    drawState.pointerId = e.pointerId;
    const pt = clientToCanvasPoint(e.clientX, e.clientY);
    drawState.points = [pt];
    audio.playCrayonScratch();
  });

  dom.drawCanvas.addEventListener('pointermove', (e) => {
    if (!drawState.isDrawing || e.pointerId !== drawState.pointerId) return;
    e.preventDefault();
    const pt = clientToCanvasPoint(e.clientX, e.clientY);
    const prev = drawState.points[drawState.points.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 3) {
      drawState.points.push(pt);
      renderCrayonStroke(drawState.points, state.activeCrayon.hex, 1);

      const now = performance.now();
      if (now - drawState.lastScratchTime > 120) {
        drawState.lastScratchTime = now;
        audio.playCrayonScratch();
      }
    }
  });

  function finishPointerDraw(e) {
    if (!drawState.isDrawing || e.pointerId !== drawState.pointerId) return;
    drawState.isDrawing = false;
    drawState.pointerId = null;
    try {
      dom.drawCanvas.releasePointerCapture(e.pointerId);
    } catch (_) {}

    const captured = drawState.points.slice();
    drawState.points = [];
    evaluateDrawnStroke(captured);
    fadeOutRawStroke(captured, state.activeCrayon.hex);
  }

  dom.drawCanvas.addEventListener('pointerup', finishPointerDraw);
  dom.drawCanvas.addEventListener('pointercancel', finishPointerDraw);

  // ==================== SCREEN ROUTING ====================
  function showScreen(screenName) {
    clearTimeout(state.autoAdvanceTimer);
    dom.btnMascotHello.classList.remove('is-speaking');
    state.screen = screenName;
    dom.screenMenu.classList.toggle('is-visible', screenName === 'menu');
    dom.screenPlay.classList.toggle('is-visible', screenName === 'play');
    dom.screenCelebrate.classList.toggle('is-visible', screenName === 'celebrate');
    dom.topBar.classList.toggle('is-hidden', screenName === 'menu');

    if (screenName === 'menu') {
      renderPackMenu();
    } else if (screenName === 'play') {
      requestAnimationFrame(() => resizeDrawCanvas());
    }
  }

  // ==================== MENU RENDERING ====================
  function renderPackMenu() {
    dom.packGrid.innerHTML = '';

    PACKS.forEach((pack, idx) => {
      const bestSolved = state.progress[pack.id] || 0;
      const litStars = Math.min(5, Math.floor(bestSolved / 2));
      const isComplete = bestSolved >= pack.rows.length;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'pack-card';
      card.setAttribute('role', 'listitem');
      card.setAttribute('aria-label', `Mainkan ${pack.title}`);
      card.style.setProperty('--pack-accent', pack.accent);
      card.style.setProperty('--pack-soft', pack.accentSoft);
      card.style.setProperty('--pack-border', pack.accentBorder);

      let starsHtml = '';
      for (let s = 0; s < 5; s++) {
        starsHtml += `<span class="pack-star-svg ${s < litStars ? 'is-lit' : ''}">${STAR_SVG}</span>`;
      }

      card.innerHTML = `
        ${isComplete ? `<span class="pack-done-badge" aria-hidden="true">${STAR_SVG}</span>` : ''}
        <div class="pack-art-frame">
          <img src="${pack.image}" alt="${pack.title}" class="pack-art-img" width="192" height="192">
        </div>
        <div class="pack-stars-row" aria-hidden="true">${starsHtml}</div>
        <div class="pack-play-btn" aria-hidden="true">${PLAY_TRIANGLE_SVG}</div>
      `;

      card.addEventListener('click', () => {
        audio.playPop(1.1);
        startPack(idx, false);
      });

      dom.packGrid.appendChild(card);
    });
  }

  // ==================== GAMEPLAY SESSION ====================
  function startPack(packIndex, shuffleRows = false) {
    reportFirstPlay();
    clearTimeout(state.autoAdvanceTimer);
    state.activePackIndex = packIndex % PACKS.length;
    const pack = PACKS[state.activePackIndex];
    state.rows = buildPackSession(pack, shuffleRows);
    state.pageIndex = 0;

    // Pilih warna krayon awal yang cocok dengan tema seri
    const preferred = CRAYON_PALETTE.find((c) => c.id === pack.defaultCrayon) || CRAYON_PALETTE[0];
    setActiveCrayon(preferred, false);

    dom.activePackImg.src = pack.image;
    dom.activePackImg.alt = pack.title;

    // Preload 10 audio kata seri aktif agar langsung responsif tanpa jeda
    audio.preloadPackWords(pack.rows.map((r) => r.word));

    showScreen('play');
    renderProgressTrack();
    renderPlayPage();

    // Putar narasi pembuka Kiko sekali saat pertama kali masuk papan bermain
    const playedIntro = audio.playIntroOnce({
      onStart: () => {
        triggerMascotReaction('happy');
        if (dom.visualCuePill) dom.visualCuePill.classList.add('is-intro-glow');
      },
      onEnd: () => {
        if (dom.visualCuePill) dom.visualCuePill.classList.remove('is-intro-glow');
        if (state.screen === 'play' && state.viewMode === 'focus' && state.rows[0] && !state.rows[0].solved) {
          setTimeout(() => {
            if (state.screen === 'play' && state.pageIndex === 0) speakTargetRow(0);
          }, 260);
        }
      }
    });

    // Jika intro sudah pernah diputar dan sedang di Mode Fokus, langsung ucapkan kata pertama
    if (!playedIntro && state.viewMode === 'focus' && state.rows[0]) {
      setTimeout(() => speakTargetRow(0), 280);
    }
  }

  function getRowsPerPage() {
    return state.viewMode === 'focus' ? 1 : 5;
  }

  function getTotalPages() {
    return Math.ceil(state.rows.length / getRowsPerPage());
  }

  function renderProgressTrack() {
    const solved = state.rows.filter((r) => r.solved).length;
    const total = state.rows.length;
    dom.progressCount.textContent = `${solved}/${total}`;

    dom.starTrackDots.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const span = document.createElement('span');
      span.className = `star-dot ${i < solved ? 'is-filled' : ''}`;
      span.innerHTML = STAR_SVG;
      dom.starTrackDots.appendChild(span);
    }
  }

  function renderPageNav() {
    const totalPages = getTotalPages();
    dom.btnPrevPage.disabled = state.pageIndex <= 0;
    dom.btnNextPage.disabled = state.pageIndex >= totalPages - 1;

    dom.pageDots.innerHTML = '';
    if (state.viewMode === 'sheet') {
      for (let p = 0; p < totalPages; p++) {
        const start = p * 5;
        const pageRows = state.rows.slice(start, start + 5);
        const pageDone = pageRows.length > 0 && pageRows.every((r) => r.solved);

        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `page-dot ${p === state.pageIndex ? 'is-active' : ''} ${pageDone ? 'is-done' : ''}`;
        dot.setAttribute('aria-label', `Halaman ${p + 1}`);
        dot.addEventListener('click', () => {
          if (state.pageIndex !== p) {
            audio.playPop(1.05);
            state.pageIndex = p;
            renderPlayPage();
          }
        });
        dom.pageDots.appendChild(dot);
      }
    } else {
      const counter = document.createElement('span');
      counter.className = 'page-counter-pill';
      counter.textContent = `${state.pageIndex + 1}/${totalPages}`;
      dom.pageDots.appendChild(counter);
    }
  }

  function buildSolvedCircleSvg(colorHex) {
    return `
      <svg class="crayon-circle-svg" viewBox="0 0 190 88" preserveAspectRatio="none" style="--solved-color:${colorHex}" aria-hidden="true">
        <path class="crayon-circle-path" d="M 38 14 C 84 4, 152 8, 174 30 C 190 46, 174 74, 126 80 C 72 86, 16 74, 12 46 C 9 24, 30 12, 66 11"/>
        <path class="crayon-circle-path-2" d="M 52 17 C 100 10, 158 15, 171 36 C 181 52, 160 72, 114 76 C 64 81, 20 68, 18 44 C 16 26, 36 16, 74 15"/>
      </svg>`;
  }

  function renderPlayPage() {
    clearDrawCanvas();
    const pack = PACKS[state.activePackIndex];
    const perPage = getRowsPerPage();
    const start = state.pageIndex * perPage;
    const slice = state.rows.slice(start, start + perPage);
    const isFocus = state.viewMode === 'focus';

    dom.rowsStageWrap.classList.toggle('is-focus-mode', isFocus);
    dom.rowsStageWrap.classList.toggle('is-tap-mode', state.inputMode === 'tap');
    dom.rowsStage.classList.toggle('is-focus-mode', isFocus);
    dom.rowsStage.innerHTML = '';

    slice.forEach((row) => {
      const rowEl = document.createElement('div');
      rowEl.className = `word-row ${isFocus ? 'is-focus' : ''} ${row.solved ? 'is-solved' : ''}`;
      rowEl.dataset.rowIndex = String(row.index);

      // Left: Target Word Card (SVG icon + Andika word + speaker icon)
      const targetBtn = document.createElement('button');
      targetBtn.type = 'button';
      targetBtn.className = 'target-btn';
      targetBtn.dataset.rowIndex = String(row.index);
      targetBtn.setAttribute('aria-label', `Dengarkan kata ${row.target}`);
      targetBtn.style.setProperty('--row-accent', pack.accent);
      targetBtn.style.setProperty('--row-soft', pack.accentSoft);
      targetBtn.style.setProperty('--row-border', pack.accentBorder);

      targetBtn.innerHTML = `
        <span class="target-icon-wrap">${getWordIconSvg(row.target)}</span>
        <span class="target-word-text">${row.target}</span>
        <span class="target-speaker-dot" aria-hidden="true">${SPEAKER_SVG}</span>
      `;
      targetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        speakTargetRow(row.index);
      });

      // Center: Arrow
      const arrowEl = document.createElement('div');
      arrowEl.className = 'row-arrow';
      arrowEl.innerHTML = ARROW_SVG;

      // Right: 4 Choice Cards (Word only — pure visual matching!)
      const choicesGrid = document.createElement('div');
      choicesGrid.className = 'choices-grid';

      row.options.forEach((optWord) => {
        const isCorrectOption = optWord === row.target;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'choice-card';
        card.dataset.rowIndex = String(row.index);
        card.dataset.word = optWord;
        card.setAttribute('aria-label', `Kata ${optWord}`);

        if (row.solved) {
          card.classList.add('is-locked');
          if (isCorrectOption) {
            card.classList.add('is-correct');
          } else {
            card.classList.add('is-dimmed');
          }
        }

        card.innerHTML = `
          <span class="choice-word">${optWord}</span>
          ${row.solved && isCorrectOption ? buildSolvedCircleSvg(row.solvedCrayonHex || state.activeCrayon.hex) : ''}
          ${row.solved && isCorrectOption ? `<span class="solved-star-chip" aria-hidden="true">${STAR_SVG}</span>` : ''}
        `;

        card.addEventListener('click', () => {
          if (state.inputMode === 'tap' && !row.solved) {
            handleChoiceAttempt(row.index, optWord, card);
          }
        });

        choicesGrid.appendChild(card);
      });

      rowEl.appendChild(targetBtn);
      rowEl.appendChild(arrowEl);
      rowEl.appendChild(choicesGrid);
      dom.rowsStage.appendChild(rowEl);
    });

    renderPageNav();
    requestAnimationFrame(() => resizeDrawCanvas());
  }

  function speakTargetRow(rowIndex) {
    const row = state.rows[rowIndex];
    if (!row) return;
    const btn = dom.rowsStage.querySelector(`.target-btn[data-row-index="${rowIndex}"]`);

    // Hapus state berbicara sebelumnya
    dom.rowsStage.querySelectorAll('.target-btn.is-speaking').forEach((el) => el.classList.remove('is-speaking'));

    audio.speakWord(row.target, {
      playCue: true,
      onStart: () => {
        if (btn) btn.classList.add('is-speaking');
      },
      onEnd: () => {
        if (btn) btn.classList.remove('is-speaking');
      }
    });
  }

  function triggerMascotReaction(mood) {
    const chip = dom.btnPlayMascot;
    chip.classList.remove('is-happy', 'is-oops');
    void chip.offsetWidth;
    chip.classList.add(mood === 'happy' ? 'is-happy' : 'is-oops');
  }

  function handleChoiceAttempt(rowIndex, chosenWord, cardEl) {
    const row = state.rows[rowIndex];
    if (!row || row.solved) return;

    if (chosenWord === row.target) {
      row.solved = true;
      row.solvedCrayonHex = state.activeCrayon.hex;

      // Perbarui tampilan baris langsung tanpa kedip
      const rowEl = cardEl.closest('.word-row');
      if (rowEl) {
        rowEl.classList.add('is-solved');
        rowEl.querySelectorAll('.choice-card').forEach((btn) => {
          btn.classList.add('is-locked');
          if (btn === cardEl) {
            btn.classList.add('is-correct');
            btn.insertAdjacentHTML('beforeend', buildSolvedCircleSvg(row.solvedCrayonHex));
            btn.insertAdjacentHTML('beforeend', `<span class="solved-star-chip" aria-hidden="true">${STAR_SVG}</span>`);
          } else {
            btn.classList.add('is-dimmed');
          }
        });
      }

      const center = getElementStageCenter(cardEl);
      burstConfetti(center.x, center.y, 26, 7.5);
      triggerMascotReaction('happy');
      audio.playCorrect();

      const solvedCount = state.rows.filter((r) => r.solved).length;
      saveProgress(PACKS[state.activePackIndex].id, solvedCount);
      renderProgressTrack();
      renderPageNav();

      const perPage = getRowsPerPage();
      const pageSlice = state.rows.slice(state.pageIndex * perPage, state.pageIndex * perPage + perPage);
      const pageComplete = pageSlice.every((r) => r.solved);
      const packComplete = solvedCount >= state.rows.length;

      // Sinkronkan narasi kata + pujian + perpindahan halaman tanpa memotong suara
      const afterWordSpoken = () => {
        if (state.screen !== 'play') return;

        if (packComplete) {
          state.autoAdvanceTimer = setTimeout(() => openCelebration(), 360);
          return;
        }

        if (pageComplete) {
          const nextUnsolvedIdx = state.rows.findIndex((r) => !r.solved);
          if (nextUnsolvedIdx !== -1) {
            const goNext = () => {
              if (state.screen !== 'play') return;
              state.pageIndex = Math.floor(nextUnsolvedIdx / perPage);
              renderPlayPage();
              if (state.viewMode === 'focus') {
                setTimeout(() => {
                  if (state.screen === 'play') speakTargetRow(nextUnsolvedIdx);
                }, 260);
              }
            };

            if (state.viewMode === 'sheet') {
              audio.speakPrompt('page-done', 'Asyik! Lanjut ke halaman berikutnya ya!', {
                onStart: () => triggerMascotReaction('happy'),
                onEnd: () => {
                  state.autoAdvanceTimer = setTimeout(goNext, 240);
                }
              });
            } else {
              state.autoAdvanceTimer = setTimeout(goNext, 380);
            }
          }
          return;
        }

        // Beri pujian singkat setiap beberapa jawaban benar agar terasa hangat & tidak ramai
        if (solvedCount % 2 === 0) {
          audio.playCorrectCheer({
            onStart: () => triggerMascotReaction('happy')
          });
        }
      };

      setTimeout(() => {
        if (state.screen !== 'play') return;
        audio.speakWord(row.target, {
          playCue: false,
          onEnd: afterWordSpoken
        });
      }, 240);
    } else {
      // Jawaban belum tepat: goyangan lembut + boing lucu + sorot kata target + suara penyemangat
      audio.playWrong();
      triggerMascotReaction('oops');
      cardEl.classList.remove('is-wrong');
      void cardEl.offsetWidth;
      cardEl.classList.add('is-wrong');

      const targetBtn = dom.rowsStage.querySelector(`.target-btn[data-row-index="${rowIndex}"]`);
      if (targetBtn) {
        targetBtn.classList.remove('is-hint-pulse');
        void targetBtn.offsetWidth;
        targetBtn.classList.add('is-hint-pulse');
      }

      setTimeout(() => {
        if (state.screen === 'play') audio.playTryAgain();
      }, 240);
    }
  }

  // ==================== CELEBRATION SCREEN ====================
  function openCelebration() {
    const nextPack = PACKS[(state.activePackIndex + 1) % PACKS.length];
    dom.nextPackThumb.src = nextPack.image;
    dom.nextPackThumb.alt = nextPack.title;

    showScreen('celebrate');
    audio.playCelebrate();
    launchCelebrationConfetti();

    setTimeout(() => {
      if (state.screen === 'celebrate') {
        audio.speakPrompt('celebrate', 'Hore! Kamu hebat sekali!');
      }
    }, 620);
  }

  // ==================== CRAYON PALETTE ====================
  function setActiveCrayon(crayon, playSound = true) {
    state.activeCrayon = crayon;
    document.documentElement.style.setProperty('--active-crayon', crayon.hex);
    document.documentElement.style.setProperty('--active-crayon-soft', crayon.soft);

    dom.crayonTray.querySelectorAll('.crayon-btn').forEach((btn) => {
      const active = btn.dataset.crayonId === crayon.id;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-checked', String(active));
    });

    if (playSound) audio.playPop(1.22);
  }

  function renderCrayonTray() {
    dom.crayonTray.innerHTML = '';
    CRAYON_PALETTE.forEach((crayon) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `crayon-btn ${crayon.id === state.activeCrayon.id ? 'is-selected' : ''}`;
      btn.dataset.crayonId = crayon.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(crayon.id === state.activeCrayon.id));
      btn.setAttribute('aria-label', crayon.label);
      btn.title = crayon.label;
      btn.style.setProperty('--c-hex', crayon.hex);
      btn.innerHTML = `<span class="crayon-tip"></span><span class="crayon-body"></span>`;
      btn.addEventListener('click', () => setActiveCrayon(crayon, true));
      dom.crayonTray.appendChild(btn);
    });
  }

  // ==================== AUDIO & FULLSCREEN TOGGLES ====================
  function syncAudioButtons() {
    const musicOn = audio.musicEnabled;
    const voiceOn = audio.sfxEnabled;

    [dom.btnMusic, dom.btnMenuMusic].forEach((btn) => {
      btn.classList.toggle('is-active', musicOn);
      btn.classList.toggle('is-muted', !musicOn);
      btn.setAttribute('aria-pressed', String(musicOn));
    });

    [dom.btnVoice, dom.btnMenuVoice].forEach((btn) => {
      btn.classList.toggle('is-active', voiceOn);
      btn.classList.toggle('is-muted', !voiceOn);
      btn.setAttribute('aria-pressed', String(voiceOn));
    });
  }

  function toggleMusic() {
    audio.setMusicEnabled(!audio.musicEnabled);
    if (audio.musicEnabled) audio.playPop(1.1);
    syncAudioButtons();
  }

  function toggleVoice() {
    const next = !audio.sfxEnabled;
    audio.setSfxAndVoiceEnabled(next);
    if (!next) dom.btnMascotHello.classList.remove('is-speaking');
    if (next) audio.playPop(1.15);
    syncAudioButtons();
  }

  function toggleFullscreen() {
    audio.playPop(1.05);
    if (!document.fullscreenElement) {
      const el = document.documentElement;
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  document.addEventListener('fullscreenchange', () => {
    document.body.classList.toggle('is-fullscreen', Boolean(document.fullscreenElement));
    setTimeout(updateStageScale, 80);
  });

  // ==================== MODE & VIEW SWITCHERS ====================
  function setInputMode(mode) {
    state.inputMode = mode;
    dom.btnModeDraw.classList.toggle('is-active', mode === 'draw');
    dom.btnModeDraw.setAttribute('aria-pressed', String(mode === 'draw'));
    dom.btnModeTap.classList.toggle('is-active', mode === 'tap');
    dom.btnModeTap.setAttribute('aria-pressed', String(mode === 'tap'));
    dom.rowsStageWrap.classList.toggle('is-tap-mode', mode === 'tap');
    clearDrawCanvas();
    audio.playPop(mode === 'draw' ? 1.15 : 1.0);
  }

  function setViewMode(mode) {
    if (state.viewMode === mode) return;
    state.viewMode = mode;
    dom.btnViewSheet.classList.toggle('is-active', mode === 'sheet');
    dom.btnViewSheet.setAttribute('aria-pressed', String(mode === 'sheet'));
    dom.btnViewFocus.classList.toggle('is-active', mode === 'focus');
    dom.btnViewFocus.setAttribute('aria-pressed', String(mode === 'focus'));

    // Lompat ke halaman yang memuat soal pertama yang belum selesai
    const nextUnsolved = state.rows.findIndex((r) => !r.solved);
    const targetIdx = nextUnsolved !== -1 ? nextUnsolved : 0;
    state.pageIndex = Math.floor(targetIdx / getRowsPerPage());

    audio.playPop(1.08);
    renderPlayPage();
    if (mode === 'focus' && state.rows[targetIdx]) {
      setTimeout(() => speakTargetRow(targetIdx), 260);
    }
  }

  // ==================== EVENT BINDINGS ====================
  dom.btnMusic.addEventListener('click', toggleMusic);
  dom.btnMenuMusic.addEventListener('click', toggleMusic);
  dom.btnVoice.addEventListener('click', toggleVoice);
  dom.btnMenuVoice.addEventListener('click', toggleVoice);
  dom.btnFullscreen.addEventListener('click', toggleFullscreen);
  dom.btnMenuFullscreen.addEventListener('click', toggleFullscreen);

  dom.btnHome.addEventListener('click', () => {
    audio.stopVoice();
    audio.playPop(0.95);
    showScreen('menu');
  });

  dom.btnMascotHello.addEventListener('click', () => {
    audio.menuHelloPlayed = true;
    dom.btnMascotHello.classList.remove('is-bouncing');
    void dom.btnMascotHello.offsetWidth;
    dom.btnMascotHello.classList.add('is-bouncing');
    audio.playWordCueChime();
    audio.speakPrompt('menu-hello', 'Halo teman kecil! Aku Kiko. Ayo pilih gambarnya untuk mulai bermain!', {
      onStart: () => dom.btnMascotHello.classList.add('is-speaking'),
      onEnd: () => dom.btnMascotHello.classList.remove('is-speaking')
    });
  });

  dom.btnPlayMascot.addEventListener('click', () => {
    triggerMascotReaction('happy');
    const perPage = getRowsPerPage();
    const start = state.pageIndex * perPage;
    const slice = state.rows.slice(start, start + perPage);
    const firstUnsolved = slice.find((r) => !r.solved) || slice[0];
    if (firstUnsolved) {
      speakTargetRow(firstUnsolved.index);
      const targetBtn = dom.rowsStage.querySelector(`.target-btn[data-row-index="${firstUnsolved.index}"]`);
      if (targetBtn) {
        targetBtn.classList.remove('is-hint-pulse');
        void targetBtn.offsetWidth;
        targetBtn.classList.add('is-hint-pulse');
      }
    }
  });

  dom.btnPrevPage.addEventListener('click', () => {
    if (state.pageIndex > 0) {
      clearTimeout(state.autoAdvanceTimer);
      audio.stopVoice();
      audio.playPop(0.96);
      state.pageIndex--;
      renderPlayPage();
      if (state.viewMode === 'focus') {
        setTimeout(() => speakTargetRow(state.pageIndex), 220);
      }
    }
  });

  dom.btnNextPage.addEventListener('click', () => {
    if (state.pageIndex < getTotalPages() - 1) {
      clearTimeout(state.autoAdvanceTimer);
      audio.stopVoice();
      audio.playPop(1.06);
      state.pageIndex++;
      renderPlayPage();
      if (state.viewMode === 'focus') {
        setTimeout(() => speakTargetRow(state.pageIndex), 220);
      }
    }
  });

  dom.btnModeDraw.addEventListener('click', () => setInputMode('draw'));
  dom.btnModeTap.addEventListener('click', () => setInputMode('tap'));
  dom.btnViewSheet.addEventListener('click', () => setViewMode('sheet'));
  dom.btnViewFocus.addEventListener('click', () => setViewMode('focus'));

  dom.btnShuffle.addEventListener('click', () => {
    audio.playPop(1.18);
    startPack(state.activePackIndex, true);
  });

  dom.btnNextPack.addEventListener('click', () => {
    audio.playPop(1.15);
    startPack((state.activePackIndex + 1) % PACKS.length, false);
  });

  dom.btnReplay.addEventListener('click', () => {
    audio.playPop(1.1);
    startPack(state.activePackIndex, true);
  });

  dom.btnCelebrateHome.addEventListener('click', () => {
    audio.stopVoice();
    audio.playPop(0.95);
    showScreen('menu');
  });

  dom.btnDismissRotate.addEventListener('click', () => {
    state.rotateHintDismissed = true;
    dom.rotateHint.classList.remove('is-shown');
    dom.rotateHint.setAttribute('aria-hidden', 'true');
  });

  // ==================== BOOTSTRAP ====================
  renderCrayonTray();
  renderPackMenu();
  syncAudioButtons();
  updateStageScale();

  // Putar suara sapaan awal Kiko otomatis saat media dibuka
  setTimeout(() => {
    audio.tryAutoPlayMenuHello({
      shouldPlay: () => state.screen === 'menu',
      onStart: () => {
        dom.btnMascotHello.classList.remove('is-bouncing');
        void dom.btnMascotHello.offsetWidth;
        dom.btnMascotHello.classList.add('is-bouncing', 'is-speaking');
      },
      onEnd: () => {
        dom.btnMascotHello.classList.remove('is-speaking');
      }
    });
  }, 280);
})(window);
