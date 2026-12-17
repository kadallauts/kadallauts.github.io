/**
 * Peralatan Memasak Ibu — Audio & Dual-Voice Engine
 * - Musik latar akustik hangat (kalimba + pizzicato dapur ceria, Web Audio API)
 * - SFX dapur taktil: pintu kayu terbuka, laci bergeser, tirai kain, tudung saji,
 *   kucing meong lembut, toples kue kres, siulan teko, jam tik-tok, kilau temuan, fanfare menang
 * - Duet Suara ElevenLabs:
 *   * Suara Ibu (perempuan dewasa lembut): `audio/ibu-intro.mp3`, `audio/ibu-victory.mp3`
 *   * Suara Kak Ceria (pemandu ceria): `audio/tool-*.mp3`, `audio/peek-*.mp3`, `audio/egg-*.mp3`
 * - Otomatis memutar sapaan Ibu saat halaman dibuka + fallback gestur pertama bila browser memblokir autoplay.
 */
(function (global) {
  const NS = (global.DapurIbu = global.DapurIbu || {});

  class KitchenAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.bgmGain = null;
      this.sfxGain = null;

      this.musicEnabled = true;
      this.soundEnabled = true;
      this.isPlayingBgm = false;
      this.baseBgmGain = 0.34;
      this._unlockBound = false;

      // Single reusable HTMLAudioElement for reliable mobile Safari/Chrome playback
      this._voiceEl = new Audio();
      this._voiceEl.preload = 'auto';
      this._voiceEl.volume = 0.98;
      this._voiceToken = 0;
      this._voiceTimer = null;
      this._missingCache = new Set();
      this._preloaded = new Set();
      this._introPlayed = false;
      this._introUnlockBound = false;
      this._idVoice = null;

      // Warm cozy kitchen melody (96 BPM, G Major — bright, cozy, distinct from Lingkari Kata)
      this.tempo = 96;
      this.stepIndex = 0;
      this.nextNoteTime = 0;
      this.schedulerTimer = null;

      this.N = {
        G2: 98.00, A2: 110.00, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, Fs3: 185.00,
        G3: 196.00, A3: 220.00, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, Fs4: 369.99,
        G4: 392.00, A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99
      };

      this.melody = [
        'B4', null, 'D5', 'E5', 'D5', null, 'B4', 'A4',
        'G4', null, 'B4', 'D5', 'B4', null, null, null,
        'C5', null, 'E5', 'D5', 'C5', null, 'B4', 'A4',
        'A4', null, 'D5', 'B4', 'A4', null, null, null,
        'B4', null, 'D5', 'E5', 'G5', null, 'E5', 'D5',
        'E5', null, 'D5', 'B4', 'D5', null, null, null,
        'C5', null, 'B4', 'A4', 'D5', null, 'C5', 'A4',
        'G4', null, 'B4', 'D5', 'G5', null, null, null
      ];

      this.chords = [
        ['G3', 'B3', 'D4'],
        ['E3', 'G3', 'B3'],
        ['C3', 'E3', 'G3'],
        ['D3', 'Fs3', 'A3'],
        ['G3', 'B3', 'D4'],
        ['B3', 'D4', 'G4'],
        ['C3', 'E3', 'A3'],
        ['D3', 'A3', 'C4']
      ];

      this.bass = ['G2', 'E3', 'C3', 'D3', 'G2', 'B2', 'A2', 'D3'];

      this._initVoices();

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
          this.stopVoice();
        } else if (this.musicEnabled && this.isPlayingBgm) {
          if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        }
      });
    }

    _initVoices() {
      if (!('speechSynthesis' in global)) return;
      const pick = () => {
        const list = global.speechSynthesis.getVoices() || [];
        this._idVoice =
          list.find((v) => /^id[-_]?ID/i.test(v.lang) && /gadis|damayanti|google|female/i.test(v.name)) ||
          list.find((v) => /^id/i.test(v.lang)) ||
          null;
      };
      pick();
      if (typeof global.speechSynthesis.onvoiceschanged !== 'undefined') {
        global.speechSynthesis.onvoiceschanged = pick;
      }
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.92;
        this.masterGain.connect(this.ctx.destination);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.musicEnabled ? this.baseBgmGain : 0.0001;
        this.bgmGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.soundEnabled ? 0.82 : 0.0001;
        this.sfxGain.connect(this.masterGain);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    bindFirstGestureUnlock() {
      if (this._unlockBound) return;
      this._unlockBound = true;
      const unlock = () => {
        this._unlockBound = false;
        ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evt) => {
          global.removeEventListener(evt, unlock, true);
        });
        this.ensureContext();
        if (this.musicEnabled && !this.isPlayingBgm) {
          this.startBgm();
        }
        this.preloadClips([
          'ibu-intro', 'ibu-victory',
          'tool-wajan', 'tool-panci', 'tool-spatula', 'tool-centong', 'tool-talenan', 'tool-saringan',
          'peek-cat', 'peek-cookies', 'egg-kettle', 'egg-clock', 'egg-veggies'
        ]);
      };
      ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evt) => {
        global.addEventListener(evt, unlock, { capture: true, passive: true });
      });
    }

    preloadClips(ids) {
      ids.forEach((id) => {
        const url = `audio/${id}.mp3`;
        if (this._preloaded.has(url) || this._missingCache.has(url)) return;
        this._preloaded.add(url);
        const a = new Audio();
        a.preload = 'auto';
        a.src = url;
      });
    }

    // ==================== BGM ====================
    startBgm() {
      if (!this.musicEnabled || !this.ensureContext() || this.isPlayingBgm) return;
      this.isPlayingBgm = true;
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.08;
      this._schedule();
    }

    stopBgm() {
      this.isPlayingBgm = false;
      if (this.schedulerTimer) {
        clearTimeout(this.schedulerTimer);
        this.schedulerTimer = null;
      }
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = Boolean(enabled);
      if (this.bgmGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setTargetAtTime(this.musicEnabled ? this.baseBgmGain : 0.0001, now, 0.06);
      }
      if (this.musicEnabled) this.startBgm();
      else this.stopBgm();
    }

    setSoundEnabled(enabled) {
      this.soundEnabled = Boolean(enabled);
      if (this.sfxGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.sfxGain.gain.cancelScheduledValues(now);
        this.sfxGain.gain.setTargetAtTime(this.soundEnabled ? 0.82 : 0.0001, now, 0.04);
      }
      if (!enabled) this.stopVoice();
    }

    _duckBgm(ducked) {
      if (!this.bgmGain || !this.ctx || !this.musicEnabled) return;
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(ducked ? this.baseBgmGain * 0.22 : this.baseBgmGain, now, ducked ? 0.05 : 0.14);
    }

    _schedule() {
      if (!this.isPlayingBgm || !this.ctx) return;
      const stepDur = 60 / this.tempo / 2;
      while (this.nextNoteTime < this.ctx.currentTime + 0.18) {
        this._playStep(this.stepIndex, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % this.melody.length;
      }
      this.schedulerTimer = setTimeout(() => this._schedule(), 50);
    }

    _playStep(step, time, stepDur) {
      const bar = Math.floor(step / 8);
      const beat = step % 8;
      const note = this.melody[step];
      if (note && this.N[note]) {
        this._bellNote(this.N[note], time, stepDur * 1.45, 0.21, this.bgmGain);
      }
      if (beat === 2 || beat === 6) {
        (this.chords[bar] || this.chords[0]).forEach((n, i) => {
          if (this.N[n]) this._pluck(this.N[n], time + i * 0.014, stepDur * 1.15, 0.05, this.bgmGain);
        });
      }
      if (beat === 0 || beat === 4) {
        const bn = this.bass[bar] || 'G2';
        if (this.N[bn]) this._bass(this.N[bn], time, stepDur * 2.1, beat === 0 ? 0.17 : 0.10, this.bgmGain);
      }
    }

    _bellNote(freq, time, dur, peak, dest) {
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const g2 = this.ctx.createGain();
      o1.type = 'sine';
      o1.frequency.setValueAtTime(freq, time);
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(freq * 2, time);
      g2.gain.setValueAtTime(0.07, time);
      g2.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.35);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      o1.connect(g);
      o2.connect(g2);
      g2.connect(g);
      g.connect(dest);
      o1.start(time);
      o2.start(time);
      o1.stop(time + dur + 0.03);
      o2.stop(time + dur + 0.03);
    }

    _pluck(freq, time, dur, peak, dest) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      o.connect(g);
      g.connect(dest);
      o.start(time);
      o.stop(time + dur + 0.02);
    }

    _bass(freq, time, dur, peak, dest) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      o.connect(g);
      g.connect(dest);
      o.start(time);
      o.stop(time + dur + 0.03);
    }

    // ==================== TACTILE KITCHEN SFX ====================
    playDoorOpen(kind = 'door') {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      if (kind === 'drawer') {
        // Warm wooden slide whoosh
        this._noiseBurst(now, 0.14, 620, 0.14);
        this._toneSlide(now, 180, 290, 0.11, 0.16, 'triangle');
      } else if (kind === 'curtain' || kind === 'dome') {
        // Soft swish + cheerful pop
        this._noiseBurst(now, 0.11, 1300, 0.10);
        this._toneSlide(now + 0.03, 340, 560, 0.10, 0.18, 'sine');
      } else {
        // Cozy cabinet wood latch click + warm creak
        this._toneSlide(now, 260, 390, 0.08, 0.18, 'triangle');
        this._toneSlide(now + 0.06, 320, 460, 0.09, 0.12, 'sine');
      }
    }

    playDoorClose() {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      this._toneSlide(now, 300, 175, 0.09, 0.14, 'triangle');
    }

    playDiscover() {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      [587.33, 739.99, 880.0, 1174.66].forEach((f, idx) => {
        this._bellNote(f, now + idx * 0.065, 0.34, 0.28, this.sfxGain);
      });
    }

    playHintChime() {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      this._bellNote(783.99, now, 0.25, 0.24, this.sfxGain);
      this._bellNote(1046.5, now + 0.09, 0.32, 0.24, this.sfxGain);
    }

    playPop(pitch = 1) {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      this._toneSlide(now, 380 * pitch, 640 * pitch, 0.09, 0.22, 'sine');
    }

    playMeow() {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(520, now);
      o.frequency.exponentialRampToValueAtTime(790, now + 0.14);
      o.frequency.exponentialRampToValueAtTime(480, now + 0.34);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.38);
    }

    playCrunch() {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      this._noiseBurst(now, 0.06, 2200, 0.16);
      this._noiseBurst(now + 0.09, 0.07, 1900, 0.18);
    }

    playKettleWhistle() {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(860, now);
      o.frequency.exponentialRampToValueAtTime(1280, now + 0.22);
      o.frequency.exponentialRampToValueAtTime(1180, now + 0.42);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(now);
      o.stop(now + 0.48);
    }

    playClockTick() {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      this._toneSlide(now, 920, 620, 0.04, 0.20, 'triangle');
      this._toneSlide(now + 0.16, 760, 520, 0.04, 0.18, 'triangle');
    }

    playVictoryFanfare() {
      if (!this.soundEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const notes = [
        { f: 392.00, t: 0.00, d: 0.20 },
        { f: 493.88, t: 0.10, d: 0.20 },
        { f: 587.33, t: 0.20, d: 0.24 },
        { f: 783.99, t: 0.32, d: 0.50 },
        { f: 659.25, t: 0.48, d: 0.24 },
        { f: 783.99, t: 0.60, d: 0.72 }
      ];
      notes.forEach((n) => this._bellNote(n.f, now + n.t, n.d, 0.30, this.sfxGain));
    }

    _toneSlide(time, f1, f2, dur, peak, type = 'sine') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, time);
      o.frequency.exponentialRampToValueAtTime(f2, time + dur);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(time);
      o.stop(time + dur + 0.02);
    }

    _noiseBurst(time, dur, freq, peak) {
      const size = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(freq, time);
      flt.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxGain);
      src.start(time);
      src.stop(time + dur + 0.01);
    }

    // ==================== DUAL-VOICE ENGINE (IBU + KAK CERIA) ====================
    stopVoice() {
      this._voiceToken++;
      if (this._voiceTimer) {
        clearTimeout(this._voiceTimer);
        this._voiceTimer = null;
      }
      this._voiceEl.onplaying = null;
      this._voiceEl.onended = null;
      this._voiceEl.onerror = null;
      try {
        this._voiceEl.pause();
        this._voiceEl.currentTime = 0;
      } catch (_) {}
      if ('speechSynthesis' in global) {
        try { global.speechSynthesis.cancel(); } catch (_) {}
      }
      this._duckBgm(false);
    }

    playClip(clipId, fallbackText = '', { onStart, onEnd } = {}) {
      if (!this.soundEnabled) {
        if (onEnd) onEnd();
        return;
      }
      this.stopVoice();
      const token = ++this._voiceToken;
      const url = `audio/${clipId}.mp3`;

      if (!this._missingCache.has(url)) {
        const el = this._voiceEl;
        let settled = false;
        const finish = () => {
          if (settled || token !== this._voiceToken) return;
          settled = true;
          clearTimeout(this._voiceTimer);
          this._duckBgm(false);
          if (onEnd) onEnd();
        };
        const fallback = (markMissing) => {
          if (settled || token !== this._voiceToken) return;
          settled = true;
          clearTimeout(this._voiceTimer);
          if (markMissing) this._missingCache.add(url);
          this._duckBgm(false);
          this._speakFallback(fallbackText, token, onStart, onEnd);
        };

        el.onplaying = () => {
          if (token !== this._voiceToken) return;
          this._duckBgm(true);
          if (onStart) onStart();
        };
        el.onended = finish;
        el.onerror = () => fallback(true);
        this._voiceTimer = setTimeout(finish, 14500);

        el.src = url;
        el.load();
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => fallback(false));
        }
      } else {
        this._speakFallback(fallbackText, token, onStart, onEnd);
      }
    }

    tryAutoPlayIntro({ shouldPlay, onStart, onEnd } = {}) {
      if (this._introPlayed || !this.soundEnabled) return;
      const url = 'audio/ibu-intro.mp3';
      if (this._missingCache.has(url)) return;

      const attempt = (fromGesture) => {
        if (this._introPlayed || !this.soundEnabled) return;
        if (typeof shouldPlay === 'function' && !shouldPlay()) return;

        const token = ++this._voiceToken;
        const el = this._voiceEl;
        let settled = false;

        const finish = () => {
          if (settled || token !== this._voiceToken) return;
          settled = true;
          clearTimeout(this._voiceTimer);
          this._duckBgm(false);
          if (onEnd) onEnd();
        };

        el.onplaying = () => {
          if (token !== this._voiceToken) return;
          this._introPlayed = true;
          this._duckBgm(true);
          if (onStart) onStart();
        };
        el.onended = finish;
        el.onerror = () => {
          if (settled || token !== this._voiceToken) return;
          settled = true;
          clearTimeout(this._voiceTimer);
          this._missingCache.add(url);
          this._duckBgm(false);
          if (onEnd) onEnd();
        };

        this._voiceTimer = setTimeout(finish, 15000);
        el.src = url;
        el.load();
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this._introPlayed = true;
          }).catch(() => {
            if (settled || token !== this._voiceToken) return;
            settled = true;
            clearTimeout(this._voiceTimer);
            el.onplaying = null;
            el.onended = null;
            el.onerror = null;
            this._duckBgm(false);
            if (!fromGesture && !this._introUnlockBound) {
              this._introUnlockBound = true;
              const onGesture = (e) => {
                this._introUnlockBound = false;
                ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
                  global.removeEventListener(evt, onGesture, true);
                });
                const t = e && e.target && e.target.closest ? e.target : null;
                if (t && t.closest('#btnStartGame, #btnIntroIbu')) return;
                attempt(true);
              };
              ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
                global.addEventListener(evt, onGesture, { capture: true, passive: true });
              });
            }
          });
        }
      };

      attempt(false);
    }

    _speakFallback(text, token, onStart, onEnd) {
      if (token !== this._voiceToken) return;
      if (!text || !('speechSynthesis' in global)) {
        if (onStart) onStart();
        this._voiceTimer = setTimeout(() => {
          if (token === this._voiceToken && onEnd) onEnd();
        }, 450);
        return;
      }
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'id-ID';
        u.rate = 0.9;
        u.pitch = 1.1;
        if (this._idVoice) u.voice = this._idVoice;
        let doneFlag = false;
        const done = () => {
          if (doneFlag || token !== this._voiceToken) return;
          doneFlag = true;
          clearTimeout(this._voiceTimer);
          this._duckBgm(false);
          if (onEnd) onEnd();
        };
        u.onstart = () => {
          if (token !== this._voiceToken) return;
          this._duckBgm(true);
          if (onStart) onStart();
        };
        u.onend = done;
        u.onerror = done;
        this._voiceTimer = setTimeout(done, 4500);
        global.speechSynthesis.speak(u);
      } catch (_) {
        if (onEnd) onEnd();
      }
    }
  }

  NS.KitchenAudioEngine = KitchenAudioEngine;
})(window);
