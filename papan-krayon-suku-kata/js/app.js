/**
 * Papan Krayon Suku Kata — Main Interactive Application
 * Supports Tap-to-Circle ("Ketuk") + Manual Freehand Circling ("Coret")
 * Supports 5-Row Playboard View & 1-Row Focus View
 * Instrumental BGM + Tactile SFX only (NO voice narration)
 */
(function (global) {
  const { CRAYON_PALETTE, SYLLABLE_PACKS, buildRowsForPack, KidsAudioEngine } = global.PapanSukuKata;

  const CHEER_MESSAGES = [
    'Hebat sekali!',
    'Pintar banget!',
    'Tepat sekali!',
    'Keren, lanjut!',
    'Jempol dua!',
    'Wah, jago!'
  ];

  const NUDGE_MESSAGES = [
    'Coba lihat lagi yuk!',
    'Hampir tepat, coba lagi!',
    'Cari yang hurufnya sama ya!'
  ];

  const state = {
    screen: 'menu',          // 'menu' | 'play' | 'celebrate'
    packId: 'bd',
    rows: [],
    pageIndex: 0,
    viewMode: 'board',       // 'board' (5 rows/page) | 'focus' (1 row/page)
    interactMode: 'draw',    // 'draw' (default) | 'tap'
    selectedCrayon: CRAYON_PALETTE[0],
    streak: 0,
    autoAdvanceTimer: null
  };

  const audio = new KidsAudioEngine('assets/audio/bgm-kelas-ceria.wav');

  // YukSinau play counter integration (reports once per session inside YukSinau iframe)
  let playReported = false;
  function reportFirstPlay() {
    if (playReported || window.parent === window) return;
    if (location.origin !== 'https://yuksinau.web.id') return;
    window.parent.postMessage({ type: 'yuksinau:play-start' }, location.origin);
    playReported = true;
  }

  // DOM Elements
  const el = {
    topBar: document.getElementById('topBar'),
    screenMenu: document.getElementById('screenMenu'),
    screenPlay: document.getElementById('screenPlay'),
    screenCelebrate: document.getElementById('screenCelebrate'),

    packGrid: document.getElementById('packGrid'),
    packDot: document.getElementById('packDot'),
    activePackTitle: document.getElementById('activePackTitle'),
    progressText: document.getElementById('progressText'),

    modeHintText: document.getElementById('modeHintText'),
    mascotBubble: document.getElementById('mascotBubble'),
    mascotMini: document.getElementById('mascotMini'),
    mascotHome: document.querySelector('.mascot-stage-img'),

    rowsStageWrap: document.getElementById('rowsStageWrap'),
    rowsStage: document.getElementById('rowsStage'),
    drawCanvas: document.getElementById('drawCanvas'),

    btnHome: document.getElementById('btnHome'),
    btnModeTap: document.getElementById('btnModeTap'),
    btnModeDraw: document.getElementById('btnModeDraw'),
    btnViewToggle: document.getElementById('btnViewToggle'),
    viewToggleLabel: document.getElementById('viewToggleLabel'),
    btnShuffle: document.getElementById('btnShuffle'),
    btnMusic: document.getElementById('btnMusic'),
    btnMenuMusic: document.getElementById('btnMenuMusic'),
    btnSfx: document.getElementById('btnSfx'),
    btnFullscreen: document.getElementById('btnFullscreen'),
    btnMenuFullscreen: document.getElementById('btnMenuFullscreen'),

    btnPrevPage: document.getElementById('btnPrevPage'),
    btnNextPage: document.getElementById('btnNextPage'),
    pageLabel: document.getElementById('pageLabel'),
    crayonTray: document.getElementById('crayonTray'),

    celebrateHeading: document.getElementById('celebrateHeading'),
    celebrateSub: document.getElementById('celebrateSub'),
    btnNextPack: document.getElementById('btnNextPack'),
    btnReplay: document.getElementById('btnReplay'),
    btnBackMenu: document.getElementById('btnBackMenu'),

    confettiCanvas: document.getElementById('confettiCanvas')
  };

  /* ===================== SVG ART HELPERS ===================== */

  function createTargetRingSvg(color, softBg) {
    return `
      <svg class="target-ring-svg" viewBox="0 0 88 68" fill="none" aria-hidden="true">
        <ellipse cx="44" cy="34" rx="38" ry="28" fill="${softBg}" />
        <path
          d="M15 24 C 24 6, 66 5, 76 23 C 85 40, 72 60, 44 61 C 17 62, 6 44, 13 26 C 17 17, 29 11, 43 10"
          stroke="${color}"
          stroke-width="4.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    `;
  }

  function createCrayonLoopSvg(colorHex) {
    return `
      <svg class="crayon-loop-svg" viewBox="0 0 100 72" fill="none" preserveAspectRatio="none" aria-hidden="true">
        <path
          class="crayon-loop-path"
          style="--loop-color: ${colorHex}"
          d="M22 14 C 46 3, 86 8, 91 31 C 96 54, 71 66, 44 65 C 16 64, 5 49, 10 29 C 14 14, 34 8, 52 10"
        />
      </svg>
      <svg class="solved-star-pop" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.5l2.85 5.77 6.37.93-4.61 4.49 1.09 6.34L12 17.04l-5.7 2.99 1.09-6.34-4.61-4.49 6.37-.93L12 2.5z"/>
      </svg>
    `;
  }

  function createCrayonSvg(crayon) {
    return `
      <svg viewBox="0 0 34 92" fill="none" aria-hidden="true">
        <!-- Wax Conical Tip -->
        <path d="M13 4 C14.6 1.8, 19.4 1.8, 21 4 L30.5 26 L3.5 26 Z" fill="${crayon.hex}" stroke="${crayon.dark}" stroke-width="1.6" stroke-linejoin="round"/>
        <!-- Tip Gloss -->
        <path d="M14.2 7 L8.2 24 L12 24 L16 7 Z" fill="#FFFFFF" fill-opacity="0.35"/>
        <!-- Chunky Full-Width Crayon Body -->
        <rect x="1.5" y="25" width="31" height="65" rx="3.5" fill="${crayon.hex}" stroke="${crayon.dark}" stroke-width="1.6"/>
        <!-- Paper Wrapper -->
        <rect x="2.3" y="34" width="29.4" height="42" fill="#FFFBF0" fill-opacity="0.82"/>
        <!-- Top & Bottom Wrapper Stripes -->
        <rect x="2.3" y="38" width="29.4" height="4" fill="${crayon.dark}" fill-opacity="0.72"/>
        <rect x="2.3" y="44" width="29.4" height="1.8" fill="${crayon.dark}" fill-opacity="0.45"/>
        <rect x="2.3" y="68" width="29.4" height="4" fill="${crayon.dark}" fill-opacity="0.72"/>
        <rect x="2.3" y="64.2" width="29.4" height="1.8" fill="${crayon.dark}" fill-opacity="0.45"/>
        <!-- Center Color Oval -->
        <ellipse cx="17" cy="55" rx="6.8" ry="7.6" fill="${crayon.hex}"/>
        <!-- 3D Cylindrical Shading -->
        <rect x="5" y="26.5" width="4.6" height="62" rx="2.3" fill="#FFFFFF" fill-opacity="0.30"/>
        <rect x="25.5" y="26.5" width="5.2" height="62" rx="2.3" fill="${crayon.dark}" fill-opacity="0.22"/>
      </svg>
    `;
  }

  /* ===================== CONFETTI ENGINE ===================== */

  const confetti = {
    particles: [],
    rafId: null,
    burst(count = 75) {
      const canvas = el.confettiCanvas;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const colors = CRAYON_PALETTE.map((c) => c.hex).concat(['#F2B705']);
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
        const speed = 5 + Math.random() * 9;
        this.particles.push({
          x: window.innerWidth * (0.2 + Math.random() * 0.6),
          y: window.innerHeight * 0.45 + (Math.random() - 0.5) * 80,
          vx: Math.cos(angle) * speed * (0.7 + Math.random() * 0.8),
          vy: Math.sin(angle) * speed - Math.random() * 3,
          size: 7 + Math.random() * 7,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.24,
          shape: Math.random() > 0.4 ? 'rect' : 'circle',
          life: 1.0
        });
      }
      if (!this.rafId) this._loop();
    },
    _loop() {
      const canvas = el.confettiCanvas;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      this.particles = this.particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 40);
      this.particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.vx *= 0.99;
        p.rot += p.vrot;
        p.life -= 0.011;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      if (this.particles.length > 0) {
        this.rafId = requestAnimationFrame(() => this._loop());
      } else {
        this.rafId = null;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    }
  };

  /* ===================== MANUAL DRAW-A-CIRCLE CANVAS ===================== */

  const drawer = {
    isDrawing: false,
    points: [],
    fadeTimer: null,

    resize() {
      const rect = el.rowsStageWrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.drawCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      el.drawCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = el.drawCanvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },

    clear() {
      const ctx = el.drawCanvas.getContext('2d');
      ctx.clearRect(0, 0, el.drawCanvas.width, el.drawCanvas.height);
    },

    getLocalPoint(evt) {
      const rect = el.drawCanvas.getBoundingClientRect();
      return {
        x: evt.clientX - rect.left,
        y: evt.clientY - rect.top
      };
    },

    drawWaxSegment(ctx, p1, p2, color) {
      // Main textured wax stroke
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.globalAlpha = 0.86;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Subtle second offset grain line for authentic crayon texture
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(p1.x + 1.4, p1.y - 1.2);
      ctx.lineTo(p2.x + 1.4, p2.y - 1.2);
      ctx.stroke();
      ctx.restore();
    },

    onPointerDown(evt) {
      if (state.interactMode !== 'draw' || state.screen !== 'play') return;
      evt.preventDefault();
      if (this.fadeTimer) {
        clearTimeout(this.fadeTimer);
        this.fadeTimer = null;
      }
      this.resize();
      this.clear();
      this.isDrawing = true;
      el.drawCanvas.setPointerCapture(evt.pointerId);
      const pt = this.getLocalPoint(evt);
      this.points = [pt];
      audio.playCrayonStroke();
    },

    onPointerMove(evt) {
      if (!this.isDrawing) return;
      evt.preventDefault();
      const pt = this.getLocalPoint(evt);
      const prev = this.points[this.points.length - 1];
      const dx = pt.x - prev.x;
      const dy = pt.y - prev.y;
      if (dx * dx + dy * dy < 9) return; // gentle smoothing
      this.points.push(pt);
      const ctx = el.drawCanvas.getContext('2d');
      this.drawWaxSegment(ctx, prev, pt, state.selectedCrayon.hex);
    },

    onPointerUp(evt) {
      if (!this.isDrawing) return;
      this.isDrawing = false;
      try {
        el.drawCanvas.releasePointerCapture(evt.pointerId);
      } catch (_) {}
      this.evaluateStroke();
    },

    evaluateStroke() {
      if (this.points.length < 8) {
        this.clear();
        setMascotMessage('Lingkari bulat di sekeliling suku kata ya!', 'nudge');
        return;
      }

      const stageRect = el.drawCanvas.getBoundingClientRect();
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      let pathLen = 0;

      for (let i = 0; i < this.points.length; i++) {
        const p = this.points[i];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        if (i > 0) {
          pathLen += Math.hypot(p.x - this.points[i - 1].x, p.y - this.points[i - 1].y);
        }
      }

      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const strokeW = maxX - minX;
      const strokeH = maxY - minY;
      const rx = strokeW / 2;
      const ry = strokeH / 2;

      if (pathLen < 90 || strokeW < 28 || strokeH < 28) {
        this.fadeTimer = setTimeout(() => this.clear(), 240);
        setMascotMessage('Buat lingkaran lebih besar dan bulat ya!', 'nudge');
        return;
      }

      // 1. Check circularity / oval roundness of the drawn path itself
      const aspectRatio = Math.min(rx, ry) / Math.max(rx, ry);
      // Sample evenly along segments to compute radial consistency around (cx, cy)
      const SECTORS = 36;
      const coveredSectors = new Set();
      let radialErrSum = 0;
      let sampleCount = 0;

      for (let i = 1; i < this.points.length; i++) {
        const p0 = this.points[i - 1];
        const p1 = this.points[i];
        const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const steps = Math.max(1, Math.ceil(segLen / 4));
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const x = p0.x + (p1.x - p0.x) * t;
          const y = p0.y + (p1.y - p0.y) * t;
          const nx = (x - cx) / Math.max(rx, 1);
          const ny = (y - cy) / Math.max(ry, 1);
          const normDist = Math.hypot(nx, ny);
          radialErrSum += Math.abs(normDist - 1.0);
          sampleCount++;

          const angle = Math.atan2(y - cy, x - cx); // -PI..PI
          const sector = Math.floor(((angle + Math.PI) / (2 * Math.PI)) * SECTORS) % SECTORS;
          coveredSectors.add(sector);
        }
      }

      const angularCoverage = coveredSectors.size / SECTORS; // 0..1 (0.75 = 270 deg)
      const meanRadialErr = sampleCount > 0 ? radialErrSum / sampleCount : 1;
      const radialRoundness = Math.max(0, 1 - meanRadialErr);

      // Must achieve >= 75% circle coverage AND >= 75% contour roundness AND reasonable oval aspect
      const isGoodCircle =
        angularCoverage >= 0.75 &&
        radialRoundness >= 0.75 &&
        aspectRatio >= 0.45;

      // Find the unsolved option button enclosed by this circle
      const optionButtons = Array.from(el.rowsStage.querySelectorAll('.syllable-option:not(:disabled)'));
      let bestBtn = null;
      let bestDist = Infinity;

      optionButtons.forEach((btn) => {
        const r = btn.getBoundingClientRect();
        const bx1 = r.left - stageRect.left;
        const by1 = r.top - stageRect.top;
        const bx2 = r.right - stageRect.left;
        const by2 = r.bottom - stageRect.top;
        const bcx = (bx1 + bx2) / 2;
        const bcy = (by1 + by2) / 2;

        // The tile center must sit inside the drawn circle's interior
        const centerInside =
          bcx >= minX + strokeW * 0.12 &&
          bcx <= maxX - strokeW * 0.12 &&
          bcy >= minY + strokeH * 0.12 &&
          bcy <= maxY - strokeH * 0.12;

        if (!centerInside) return;

        // Prevent giant loops covering multiple tiles at once
        const notTooGiant = strokeW <= r.width * 1.9 && strokeH <= r.height * 2.15;
        if (!notTooGiant) return;

        const dist = Math.hypot(cx - bcx, cy - bcy);
        if (dist < bestDist) {
          bestDist = dist;
          bestBtn = btn;
        }
      });

      if (!isGoodCircle) {
        this.fadeTimer = setTimeout(() => this.clear(), 320);
        if (angularCoverage >= 0.45 && angularCoverage < 0.75) {
          setMascotMessage('Tutup lingkarannya sampai lebih bulat ya!', 'nudge');
        } else {
          setMascotMessage('Lingkari bulat penuh mengelilingi suku kata!', 'nudge');
        }
        return;
      }

      if (!bestBtn) {
        this.fadeTimer = setTimeout(() => this.clear(), 280);
        setMascotMessage('Lingkari tepat di satu suku kata ya!', 'nudge');
        return;
      }

      const rowIndex = Number(bestBtn.dataset.rowIndex);
      const syllable = bestBtn.dataset.syllable;
      const isCorrect = handleOptionSelection(rowIndex, syllable, bestBtn, true);

      if (isCorrect) {
        // Clear raw canvas right as the crisp animated SVG crayon loop takes over
        this.clear();
      } else {
        this.fadeTimer = setTimeout(() => this.clear(), 320);
      }
    }
  };

  /* ===================== SCREEN & STATE NAVIGATION ===================== */

  function showScreen(name) {
    state.screen = name;
    el.screenMenu.classList.toggle('is-visible', name === 'menu');
    el.screenPlay.classList.toggle('is-visible', name === 'play');
    el.screenCelebrate.classList.toggle('is-visible', name === 'celebrate');
    el.topBar.classList.toggle('is-hidden', name === 'menu');
  }

  function startPack(packId) {
    if (state.autoAdvanceTimer) {
      clearTimeout(state.autoAdvanceTimer);
      state.autoAdvanceTimer = null;
    }
    state.packId = packId;
    state.rows = buildRowsForPack(packId);
    state.pageIndex = 0;
    state.streak = 0;

    const pack = SYLLABLE_PACKS.find((p) => p.id === packId) || SYLLABLE_PACKS[0];
    el.activePackTitle.textContent = pack.title;
    el.packDot.style.background = pack.color;

    audio.startBgm();
    audio.playClick();
    reportFirstPlay();

    showScreen('play');
    setMascotMessage(
      state.interactMode === 'draw' ? 'Lingkari suku kata yang sama!' : 'Ketuk suku kata yang sama!',
      'normal'
    );
    renderBoard();
    updateProgress();

    // Play bunny intro greeting once on first game start (ducks BGM smoothly)
    audio.playIntroVoice({
      onStart: () => {
        el.mascotMini?.classList.add('is-speaking');
        setMascotMessage('Yuk main lingkari suku kata yang sama!', 'cheer');
      },
      onEnd: () => {
        el.mascotMini?.classList.remove('is-speaking');
      }
    });
  }

  function getRowsPerPage() {
    return state.viewMode === 'focus' ? 1 : 5;
  }

  function getTotalPages() {
    return Math.ceil(state.rows.length / getRowsPerPage());
  }

  function setMascotMessage(text, tone = 'normal') {
    el.mascotBubble.textContent = text;
    el.mascotBubble.classList.remove('is-cheer', 'is-nudge');
    if (tone === 'cheer') el.mascotBubble.classList.add('is-cheer');
    if (tone === 'nudge') el.mascotBubble.classList.add('is-nudge');

    if (tone === 'cheer') {
      el.mascotMini.classList.remove('is-hop');
      void el.mascotMini.offsetWidth;
      el.mascotMini.classList.add('is-hop');
    }
  }

  function updateProgress() {
    const solvedCount = state.rows.filter((r) => r.solved).length;
    el.progressText.textContent = `${solvedCount} / ${state.rows.length}`;
  }

  function updateInteractModeUI() {
    const isDraw = state.interactMode === 'draw';
    el.btnModeTap.classList.toggle('is-active', !isDraw);
    el.btnModeTap.setAttribute('aria-pressed', String(!isDraw));
    el.btnModeDraw.classList.toggle('is-active', isDraw);
    el.btnModeDraw.setAttribute('aria-pressed', String(isDraw));
    el.rowsStageWrap.classList.toggle('is-draw-mode', isDraw);

    if (el.modeHintText) {
      el.modeHintText.textContent = isDraw
        ? 'Gambar lingkaran dengan krayon mengelilingi suku kata yang sama!'
        : 'Ketuk suku kata yang sama seperti di lingkaran sebelah kiri.';
    }

    if (isDraw) {
      requestAnimationFrame(() => drawer.resize());
    } else {
      drawer.clear();
    }
  }

  function updateViewModeUI() {
    const isFocus = state.viewMode === 'focus';
    el.btnViewToggle.classList.toggle('is-active', isFocus);
    el.btnViewToggle.setAttribute('aria-pressed', String(isFocus));
    el.viewToggleLabel.textContent = isFocus ? '1 Baris' : '5 Baris';
    el.rowsStage.classList.toggle('is-focus-mode', isFocus);
  }

  /* ===================== RENDERING ===================== */

  function renderPackMenu() {
    el.packGrid.innerHTML = '';
    SYLLABLE_PACKS.forEach((pack, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pack-card' + (idx === SYLLABLE_PACKS.length - 1 ? ' pack-card--wide' : '');
      btn.style.setProperty('--pack-color', pack.color);
      btn.style.setProperty('--pack-soft', pack.softBg);
      btn.setAttribute('role', 'listitem');
      btn.innerHTML = `
        <span class="pack-card-main">
          <span class="pack-badge">${pack.badge}</span>
          <span class="pack-info">
            <span class="pack-name">${pack.title}</span>
          </span>
        </span>
        <span class="pack-play-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <polygon points="7 4 20 12 7 20 7 4" />
          </svg>
        </span>
      `;
      btn.addEventListener('click', () => startPack(pack.id));
      el.packGrid.appendChild(btn);
    });
  }

  function renderCrayonTray() {
    const label = el.crayonTray.querySelector('.crayon-tray-label');
    el.crayonTray.innerHTML = '';
    if (label) el.crayonTray.appendChild(label);

    CRAYON_PALETTE.forEach((crayon, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'crayon-btn' + (state.selectedCrayon.id === crayon.id ? ' is-selected' : '');
      btn.style.setProperty('--crayon-hex', crayon.hex);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(state.selectedCrayon.id === crayon.id));
      btn.setAttribute('aria-label', `Krayon ${crayon.name}`);
      btn.title = crayon.name;
      btn.innerHTML = createCrayonSvg(crayon);

      btn.addEventListener('click', () => {
        state.selectedCrayon = crayon;
        document.documentElement.style.setProperty('--active-crayon', crayon.hex);
        document.documentElement.style.setProperty('--active-crayon-soft', crayon.soft);
        audio.playCrayonPick(idx);
        renderCrayonTray();
      });

      el.crayonTray.appendChild(btn);
    });
  }

  function renderBoard() {
    const perPage = getRowsPerPage();
    const totalPages = getTotalPages();
    state.pageIndex = Math.max(0, Math.min(state.pageIndex, totalPages - 1));

    const start = state.pageIndex * perPage;
    const slice = state.rows.slice(start, start + perPage);

    el.rowsStage.innerHTML = '';

    slice.forEach((row) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'syllable-row' + (row.solved ? ' is-solved' : '');
      rowEl.dataset.rowIndex = String(row.index);

      // Left target token
      const targetWrap = document.createElement('div');
      targetWrap.className = 'target-token';
      targetWrap.setAttribute('aria-label', `Suku kata target: ${row.target}`);
      targetWrap.innerHTML = `
        ${createTargetRingSvg(row.ringColor, row.ringSoft)}
        <span class="target-text">${row.target}</span>
      `;

      // Arrow
      const arrowWrap = document.createElement('div');
      arrowWrap.className = 'row-arrow';
      arrowWrap.setAttribute('aria-hidden', 'true');
      arrowWrap.innerHTML = `
        <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 10 H27" />
          <path d="M21 4 L28 10 L21 16" />
        </svg>
      `;

      // 5 Options
      const optsWrap = document.createElement('div');
      optsWrap.className = 'options-row';

      row.options.forEach((syl) => {
        const optBtn = document.createElement('button');
        optBtn.type = 'button';
        optBtn.className = 'syllable-option';
        optBtn.dataset.rowIndex = String(row.index);
        optBtn.dataset.syllable = syl;
        optBtn.textContent = syl;
        optBtn.setAttribute('aria-label', `Pilih suku kata ${syl}`);

        if (row.solved) {
          optBtn.disabled = true;
          if (syl === row.target) {
            optBtn.insertAdjacentHTML('beforeend', createCrayonLoopSvg(row.solvedCrayonHex || state.selectedCrayon.hex));
          } else {
            optBtn.classList.add('is-dimmed');
          }
        } else {
          optBtn.addEventListener('click', () => {
            if (state.interactMode === 'tap') {
              handleOptionSelection(row.index, syl, optBtn, false);
            }
          });
        }

        optsWrap.appendChild(optBtn);
      });

      rowEl.appendChild(targetWrap);
      rowEl.appendChild(arrowWrap);
      rowEl.appendChild(optsWrap);
      el.rowsStage.appendChild(rowEl);
    });

    // Update pagination UI
    el.pageLabel.textContent =
      state.viewMode === 'focus'
        ? `Soal ${state.pageIndex + 1} / ${totalPages}`
        : `Lembar ${state.pageIndex + 1} / ${totalPages}`;
    el.btnPrevPage.disabled = state.pageIndex === 0;
    el.btnNextPage.disabled = state.pageIndex >= totalPages - 1;

    updateViewModeUI();
    updateInteractModeUI();
    requestAnimationFrame(() => drawer.resize());
  }

  /* ===================== ANSWER EVALUATION ===================== */

  function handleOptionSelection(rowIndex, syllable, btnEl, fromDraw = false) {
    const row = state.rows[rowIndex];
    if (!row || row.solved) return false;

    if (syllable === row.target) {
      row.solved = true;
      row.solvedCrayonHex = state.selectedCrayon.hex;
      state.streak += 1;

      if (!fromDraw) audio.playCrayonStroke();
      setTimeout(() => audio.playCorrect(state.streak), 85);

      const rowEl = btnEl.closest('.syllable-row');
      if (rowEl) {
        rowEl.classList.add('is-solved');
        rowEl.querySelectorAll('.syllable-option').forEach((b) => {
          b.disabled = true;
          if (b === btnEl) {
            b.insertAdjacentHTML('beforeend', createCrayonLoopSvg(row.solvedCrayonHex));
          } else {
            b.classList.add('is-dimmed');
          }
        });
      }

      const msg = CHEER_MESSAGES[(state.streak - 1) % CHEER_MESSAGES.length];
      setMascotMessage(msg, 'cheer');
      updateProgress();

      checkPageOrPackCompletion();
      return true;
    } else {
      state.streak = 0;
      audio.playWrong();
      btnEl.classList.remove('is-wrong');
      void btnEl.offsetWidth;
      btnEl.classList.add('is-wrong');
      const nudge = NUDGE_MESSAGES[Math.floor(Math.random() * NUDGE_MESSAGES.length)];
      setMascotMessage(nudge, 'nudge');
      return false;
    }
  }

  function checkPageOrPackCompletion() {
    const allSolved = state.rows.every((r) => r.solved);
    if (allSolved) {
      state.autoAdvanceTimer = setTimeout(() => {
        showCelebration();
      }, 850);
      return;
    }

    // Check if all rows on the CURRENT visible page are solved -> advance smoothly
    const perPage = getRowsPerPage();
    const start = state.pageIndex * perPage;
    const currentSlice = state.rows.slice(start, start + perPage);
    if (currentSlice.every((r) => r.solved)) {
      const nextUnsolvedIndex = state.rows.findIndex((r) => !r.solved);
      if (nextUnsolvedIndex !== -1) {
        confetti.burst(32);
        state.autoAdvanceTimer = setTimeout(() => {
          state.pageIndex = Math.floor(nextUnsolvedIndex / perPage);
          renderBoard();
          setMascotMessage('Lanjut lembar berikutnya!', 'normal');
        }, 900);
      }
    }
  }

  function showCelebration() {
    const packIdx = SYLLABLE_PACKS.findIndex((p) => p.id === state.packId);
    const pack = SYLLABLE_PACKS[packIdx] || SYLLABLE_PACKS[0];
    const nextPack = SYLLABLE_PACKS[(packIdx + 1) % SYLLABLE_PACKS.length];

    el.celebrateHeading.textContent = 'Hebat Sekali!';
    el.celebrateSub.textContent = `Semua 10 suku kata di ${pack.title} sudah berhasil dilingkari dengan tepat.`;
    el.btnNextPack.querySelector('span').textContent = `Lanjut ${nextPack.title}`;

    showScreen('celebrate');
    audio.playFanfare();
    confetti.burst(110);
  }

  /* ===================== AUDIO & FULLSCREEN SYNC ===================== */

  function syncMusicButtons(enabled) {
    [el.btnMusic, el.btnMenuMusic].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('is-active', enabled);
      btn.classList.toggle('is-muted', !enabled);
      btn.setAttribute('aria-pressed', String(enabled));
      btn.setAttribute('aria-label', enabled ? 'Musik latar aktif' : 'Musik latar dimatikan');
    });
  }

  function toggleFullscreen() {
    audio.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  /* ===================== EVENT WIRING ===================== */

  function initEvents() {
    el.btnHome.addEventListener('click', () => {
      audio.playClick();
      if (state.autoAdvanceTimer) clearTimeout(state.autoAdvanceTimer);
      showScreen('menu');
    });

    el.btnModeTap.addEventListener('click', () => {
      audio.playClick();
      state.interactMode = 'tap';
      updateInteractModeUI();
      setMascotMessage('Ketuk suku kata yang sama!', 'normal');
    });

    el.btnModeDraw.addEventListener('click', () => {
      audio.playClick();
      state.interactMode = 'draw';
      updateInteractModeUI();
      setMascotMessage('Yuk lingkari manual pakai krayon!', 'normal');
    });

    el.btnViewToggle.addEventListener('click', () => {
      audio.playClick();
      // Keep the first unsolved row visible when switching layout mode
      const firstUnsolved = state.rows.findIndex((r) => !r.solved);
      const anchor = firstUnsolved === -1 ? 0 : firstUnsolved;
      state.viewMode = state.viewMode === 'board' ? 'focus' : 'board';
      state.pageIndex = Math.floor(anchor / getRowsPerPage());
      renderBoard();
    });

    el.btnShuffle.addEventListener('click', () => {
      audio.playClick();
      state.rows = buildRowsForPack(state.packId);
      state.pageIndex = 0;
      state.streak = 0;
      setMascotMessage('Soal sudah diacak baru!', 'normal');
      updateProgress();
      renderBoard();
    });

    const handleMusicToggle = () => {
      const enabled = audio.toggleMusic();
      syncMusicButtons(enabled);
    };
    el.btnMusic.addEventListener('click', handleMusicToggle);
    el.btnMenuMusic.addEventListener('click', handleMusicToggle);

    el.btnSfx.addEventListener('click', () => {
      const enabled = audio.toggleSfx();
      el.btnSfx.classList.toggle('is-active', enabled);
      el.btnSfx.classList.toggle('is-muted', !enabled);
      el.btnSfx.setAttribute('aria-pressed', String(enabled));
      el.btnSfx.setAttribute('aria-label', enabled ? 'Efek suara aktif' : 'Efek suara dimatikan');
    });

    el.btnFullscreen.addEventListener('click', toggleFullscreen);
    el.btnMenuFullscreen.addEventListener('click', toggleFullscreen);

    el.btnPrevPage.addEventListener('click', () => {
      if (state.pageIndex > 0) {
        audio.playClick();
        state.pageIndex -= 1;
        renderBoard();
      }
    });

    el.btnNextPage.addEventListener('click', () => {
      if (state.pageIndex < getTotalPages() - 1) {
        audio.playClick();
        state.pageIndex += 1;
        renderBoard();
      }
    });

    el.btnReplay.addEventListener('click', () => startPack(state.packId));

    el.btnNextPack.addEventListener('click', () => {
      const packIdx = SYLLABLE_PACKS.findIndex((p) => p.id === state.packId);
      const nextPack = SYLLABLE_PACKS[(packIdx + 1) % SYLLABLE_PACKS.length];
      startPack(nextPack.id);
    });

    el.btnBackMenu.addEventListener('click', () => {
      audio.playClick();
      showScreen('menu');
    });

    // Tapping the bunny replays the greeting
    const replayBunnyGreeting = () => {
      audio.playIntroVoice({
        force: true,
        onStart: () => {
          el.mascotHome?.classList.add('is-speaking');
          el.mascotMini?.classList.add('is-speaking');
          if (state.screen === 'play') {
            setMascotMessage('Yuk main lingkari suku kata yang sama!', 'cheer');
          }
        },
        onEnd: () => {
          el.mascotHome?.classList.remove('is-speaking');
          el.mascotMini?.classList.remove('is-speaking');
        }
      });
    };
    el.mascotHome?.addEventListener('click', replayBunnyGreeting);
    el.mascotMini?.addEventListener('click', replayBunnyGreeting);

    // Manual Drawing Canvas Pointer Events
    el.drawCanvas.addEventListener('pointerdown', (e) => drawer.onPointerDown(e));
    el.drawCanvas.addEventListener('pointermove', (e) => drawer.onPointerMove(e));
    el.drawCanvas.addEventListener('pointerup', (e) => drawer.onPointerUp(e));
    el.drawCanvas.addEventListener('pointercancel', (e) => drawer.onPointerUp(e));

    window.addEventListener('resize', () => {
      if (state.screen === 'play') drawer.resize();
    });
  }

  /* ===================== BOOTSTRAP ===================== */

  renderPackMenu();
  renderCrayonTray();
  syncMusicButtons(true);
  initEvents();
  audio.startBgm();
  // Try greeting right as the game opens (works inside YukSinau allow="autoplay" iframe);
  // if blocked before gesture, startPack() will trigger it automatically on first tap.
  audio.playIntroVoice({
    onStart: () => {
      el.mascotHome?.classList.add('is-speaking');
    },
    onEnd: () => {
      el.mascotHome?.classList.remove('is-speaking');
    }
  });
})(window);
