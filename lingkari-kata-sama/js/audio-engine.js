/**
 * Lingkari Kata yang Sama — Audio & Voice Engine (ElevenLabs Synced)
 *
 * Fitur:
 * 1. BGM instrumental hangat & ceria berbasis Web Audio API (marimba + kalimba + bass empuk).
 * 2. SFX taktil ramah anak: goresan krayon, chime bintang, boing lembut, fanfare perayaan.
 * 3. Voice Engine tersinkron penuh dengan berkas MP3 ElevenLabs di:
 *    - `assets/audio/voice/*.mp3` (narasi intro, sapaan Kiko, pujian, coba lagi, halaman selesai, selebrasi)
 *    - `assets/audio/words/<kata>.mp3` (30 pengucapan kata)
 *    Menggunakan satu elemen Audio yang di-unlock di gestur pertama agar 100% stabil di Safari/Chrome HP,
 *    lengkap dengan ducking BGM otomatis dan fallback halus ke Web Speech API bila file tidak tersedia.
 */
(function (global) {
  const NS = (global.LingkariKata = global.LingkariKata || {});

  class KidsSoundEngine {
    constructor(options = {}) {
      this.useElevenLabsFiles = options.useElevenLabsFiles !== false;
      this.voiceMap = global.ELEVENLABS_VOICE_MAP || null;

      this.ctx = null;
      this.masterGain = null;
      this.bgmGain = null;
      this.sfxGain = null;

      this.musicEnabled = true;
      this.sfxEnabled = true;
      this.voiceEnabled = true;

      this.isPlayingBgm = false;
      this.baseBgmGain = 0.40;
      this._unlockBound = false;

      // Satu elemen HTMLAudioElement reusable agar pemutaran suara di HP (iOS/Android) selalu mulus
      this._voiceEl = new Audio();
      this._voiceEl.preload = 'auto';
      this._voiceEl.volume = 0.98;
      this._voiceToken = 0;
      this._voiceFallbackTimer = null;
      this._missingAudioCache = new Set();
      this._preloadedUrls = new Set();
      this._idVoice = null;

      this.introPlayedOnce = false;
      this.menuHelloPlayed = false;
      this._menuHelloUnlockBound = false;
      this._cheerIndex = 0;
      this._lastTryAgainAt = 0;

      // Sequencer ceria lembut (100 BPM, tangga nada F Mayor yang hangat & ramah telinga anak)
      this.tempo = 100;
      this.stepIndex = 0;
      this.nextNoteTime = 0;
      this.schedulerTimer = null;

      this.N = {
        F2: 87.31, G2: 98.00, A2: 110.00, Bb2: 116.54, C3: 130.81, D3: 146.83, E3: 164.81,
        F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, C4: 261.63, D4: 293.66, E4: 329.63,
        F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16, C5: 523.25, D5: 587.33, E5: 659.25,
        F5: 698.46, G5: 783.99, A5: 880.00
      };

      this.melody = [
        'A4', null, 'C5', 'D5', 'C5', null, 'A4', 'G4',
        'F4', null, 'A4', 'C5', 'A4', null, null, null,
        'Bb4', null, 'D5', 'C5', 'Bb4', null, 'A4', 'G4',
        'A4', null, 'C5', 'A4', 'G4', null, null, null,
        'A4', null, 'C5', 'D5', 'F5', null, 'D5', 'C5',
        'D5', null, 'C5', 'A4', 'C5', null, null, null,
        'Bb4', null, 'A4', 'G4', 'C5', null, 'Bb4', 'G4',
        'F4', null, 'A4', 'C5', 'F5', null, null, null
      ];

      this.chords = [
        ['F3', 'A3', 'C4'],
        ['D3', 'F3', 'A3'],
        ['Bb3', 'D4', 'F4'],
        ['C3', 'E3', 'G3'],
        ['F3', 'A3', 'C4'],
        ['A3', 'C4', 'F4'],
        ['G3', 'Bb3', 'D4'],
        ['C3', 'G3', 'Bb3']
      ];

      this.bass = ['F2', 'D3', 'Bb2', 'C3', 'F2', 'A2', 'G2', 'C3'];

      this._initSpeechVoices();

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
          this.stopVoice();
        } else if (this.musicEnabled && this.isPlayingBgm) {
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
        }
      });
    }

    _initSpeechVoices() {
      if (!('speechSynthesis' in global)) return;
      const pick = () => {
        const voices = global.speechSynthesis.getVoices() || [];
        this._idVoice =
          voices.find((v) => /^id[-_]?ID/i.test(v.lang) && /gadis|damayanti|google|female|aria/i.test(v.name)) ||
          voices.find((v) => /^id/i.test(v.lang)) ||
          voices.find((v) => /malay|ms[-_]/i.test(v.lang)) ||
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
        this.masterGain.gain.value = 0.9;
        this.masterGain.connect(this.ctx.destination);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.musicEnabled ? this.baseBgmGain : 0.0001;
        this.bgmGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxEnabled ? 0.8 : 0.0001;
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
        // Hangatkan preload narasi inti saat pertama disentuh
        this.preloadUrls([
          'assets/audio/voice/intro.mp3',
          'assets/audio/voice/correct-1.mp3',
          'assets/audio/voice/correct-2.mp3',
          'assets/audio/voice/correct-3.mp3',
          'assets/audio/voice/try-again.mp3',
          'assets/audio/voice/page-done.mp3',
          'assets/audio/voice/celebrate.mp3'
        ]);
      };
      ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evt) => {
        global.addEventListener(evt, unlock, { capture: true, passive: true });
      });
    }

    preloadUrls(urls) {
      if (!this.useElevenLabsFiles || !Array.isArray(urls)) return;
      urls.forEach((url) => {
        if (!url || this._preloadedUrls.has(url) || this._missingAudioCache.has(url)) return;
        this._preloadedUrls.add(url);
        const a = new Audio();
        a.preload = 'auto';
        a.src = url;
      });
    }

    preloadPackWords(words) {
      if (!Array.isArray(words)) return;
      this.preloadUrls(words.map((w) => `assets/audio/words/${w}.mp3?v=2`));
    }

    // ==================== BGM ENGINE ====================
    startBgm() {
      if (!this.musicEnabled) return;
      if (!this.ensureContext()) return;
      if (this.isPlayingBgm) return;
      this.isPlayingBgm = true;
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.08;
      this._scheduleLoop();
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
      if (this.musicEnabled) {
        this.startBgm();
      } else {
        this.stopBgm();
      }
    }

    setSfxAndVoiceEnabled(enabled) {
      this.sfxEnabled = Boolean(enabled);
      this.voiceEnabled = Boolean(enabled);
      if (this.sfxGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.sfxGain.gain.cancelScheduledValues(now);
        this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.8 : 0.0001, now, 0.04);
      }
      if (!enabled) {
        this.stopVoice();
      }
    }

    _duckBgm(ducked) {
      if (!this.bgmGain || !this.ctx || !this.musicEnabled) return;
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      const target = ducked ? this.baseBgmGain * 0.24 : this.baseBgmGain;
      this.bgmGain.gain.setTargetAtTime(target, now, ducked ? 0.045 : 0.14);
    }

    _scheduleLoop() {
      if (!this.isPlayingBgm || !this.ctx) return;
      const lookahead = 0.18;
      const stepDur = 60 / this.tempo / 2;

      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        this._playStep(this.stepIndex, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % this.melody.length;
      }
      this.schedulerTimer = setTimeout(() => this._scheduleLoop(), 50);
    }

    _playStep(step, time, stepDur) {
      const bar = Math.floor(step / 8);
      const beatInBar = step % 8;

      const note = this.melody[step];
      if (note && this.N[note]) {
        this._kalimbaNote(this.N[note], time, stepDur * 1.45, 0.24, this.bgmGain);
      }

      if (beatInBar === 2 || beatInBar === 6) {
        const chord = this.chords[bar] || this.chords[0];
        chord.forEach((n, i) => {
          if (this.N[n]) {
            this._pluckNote(this.N[n], time + i * 0.012, stepDur * 1.2, 0.055, this.bgmGain);
          }
        });
      }

      if (beatInBar === 0 || beatInBar === 4) {
        const bassNote = this.bass[bar] || 'F2';
        if (this.N[bassNote]) {
          this._softBass(this.N[bassNote], time, stepDur * 2.2, beatInBar === 0 ? 0.18 : 0.11, this.bgmGain);
        }
      }
    }

    _kalimbaNote(freq, time, dur, peak, dest) {
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, time);

      overGain.gain.setValueAtTime(0.08, time);
      overGain.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.35);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(dest);

      osc.start(time);
      overtone.start(time);
      osc.stop(time + dur + 0.03);
      overtone.stop(time + dur + 0.03);
    }

    _pluckNote(freq, time, dur, peak, dest) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    _softBass(freq, time, dur, peak, dest) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }

    // ==================== TACTILE SFX ====================
    playPop(pitch = 1) {
      if (!this.sfxEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(660 * pitch, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    playCrayonScratch() {
      if (!this.sfxEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const dur = 0.065;
      const bufferSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.45;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400 + Math.random() * 500, now);
      filter.Q.value = 1.8;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      noise.start(now);
      noise.stop(now + dur + 0.01);
    }

    playWordCueChime() {
      if (!this.sfxEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      this._kalimbaNote(587.33, now, 0.22, 0.22, this.sfxGain);
      this._kalimbaNote(783.99, now + 0.075, 0.26, 0.24, this.sfxGain);
    }

    playCorrect() {
      if (!this.sfxEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this._kalimbaNote(freq, now + idx * 0.065, 0.32, 0.26, this.sfxGain);
      });
    }

    playWrong() {
      if (!this.sfxEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(215, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(255, now + 0.22);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    playCelebrate() {
      if (!this.sfxEnabled || !this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const seq = [
        { f: 523.25, t: 0.00, d: 0.22 },
        { f: 659.25, t: 0.10, d: 0.22 },
        { f: 783.99, t: 0.20, d: 0.24 },
        { f: 1046.5, t: 0.32, d: 0.55 },
        { f: 880.00, t: 0.46, d: 0.25 },
        { f: 1046.5, t: 0.58, d: 0.72 }
      ];
      seq.forEach((n) => {
        this._kalimbaNote(n.f, now + n.t, n.d, 0.30, this.sfxGain);
      });
    }

    // ==================== ELEVENLABS VOICE ENGINE ====================
    stopVoice() {
      this._voiceToken++;
      if (this._voiceFallbackTimer) {
        clearTimeout(this._voiceFallbackTimer);
        this._voiceFallbackTimer = null;
      }
      this._voiceEl.onplaying = null;
      this._voiceEl.onended = null;
      this._voiceEl.onerror = null;
      try {
        this._voiceEl.pause();
        this._voiceEl.currentTime = 0;
      } catch (_) {}

      if ('speechSynthesis' in global) {
        try {
          global.speechSynthesis.cancel();
        } catch (_) {}
      }
      this._duckBgm(false);
    }

    speakWord(word, { playCue = true, onStart, onEnd } = {}) {
      if (!this.voiceEnabled) {
        if (onEnd) onEnd();
        return;
      }
      this.stopVoice();
      if (playCue) this.playWordCueChime();

      const src =
        (this.voiceMap && this.voiceMap.words && this.voiceMap.words[word]) ||
        (this.useElevenLabsFiles ? `assets/audio/words/${word}.mp3?v=2` : null);

      this._playVoiceWithFallback(src, word, onStart, onEnd);
    }

    speakPrompt(promptKey, fallbackText, { onStart, onEnd } = {}) {
      if (!this.voiceEnabled) {
        if (onEnd) onEnd();
        return;
      }
      this.stopVoice();

      const src =
        (this.voiceMap && this.voiceMap.prompts && this.voiceMap.prompts[promptKey]) ||
        (this.useElevenLabsFiles ? `assets/audio/voice/${promptKey}.mp3` : null);

      this._playVoiceWithFallback(src, fallbackText, onStart, onEnd);
    }

    playIntroOnce({ onStart, onEnd } = {}) {
      if (this.introPlayedOnce || !this.voiceEnabled) {
        if (onEnd) onEnd();
        return false;
      }
      this.introPlayedOnce = true;
      this.speakPrompt('intro', 'Ayo cari dan lingkari kata yang sama ya!', { onStart, onEnd });
      return true;
    }

    /**
     * Memutar sapaan awal Kiko otomatis saat halaman pertama dibuka.
     * Jika browser memblokir autoplay sebelum interaksi pertama, otomatis diputar
     * pada sentuhan pertama di area menu (tanpa mengganggu saat langsung klik kartu seri).
     */
    tryAutoPlayMenuHello({ shouldPlay, onStart, onEnd } = {}) {
      if (this.menuHelloPlayed || !this.voiceEnabled) return;

      const src =
        (this.voiceMap && this.voiceMap.prompts && this.voiceMap.prompts['menu-hello']) ||
        (this.useElevenLabsFiles ? 'assets/audio/voice/menu-hello.mp3' : null);
      if (!src || this._missingAudioCache.has(src)) return;

      const attemptPlay = (fromGesture) => {
        if (this.menuHelloPlayed || !this.voiceEnabled) return;
        if (typeof shouldPlay === 'function' && !shouldPlay()) return;

        const token = ++this._voiceToken;
        const el = this._voiceEl;
        let settled = false;

        const finish = () => {
          if (settled || token !== this._voiceToken) return;
          settled = true;
          clearTimeout(this._voiceFallbackTimer);
          this._duckBgm(false);
          if (onEnd) onEnd();
        };

        el.onplaying = () => {
          if (token !== this._voiceToken) return;
          this.menuHelloPlayed = true;
          this._duckBgm(true);
          if (onStart) onStart();
        };
        el.onended = finish;
        el.onerror = () => {
          if (settled || token !== this._voiceToken) return;
          settled = true;
          clearTimeout(this._voiceFallbackTimer);
          this._missingAudioCache.add(src);
          this._duckBgm(false);
          if (onEnd) onEnd();
        };

        this._voiceFallbackTimer = setTimeout(finish, 8000);
        el.src = src;
        el.load();
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.menuHelloPlayed = true;
          }).catch(() => {
            if (settled || token !== this._voiceToken) return;
            settled = true;
            clearTimeout(this._voiceFallbackTimer);
            el.onplaying = null;
            el.onended = null;
            el.onerror = null;
            this._duckBgm(false);
            if (!fromGesture) {
              this._bindMenuHelloGestureFallback(shouldPlay, attemptPlay);
            }
          });
        }
      };

      attemptPlay(false);
    }

    _bindMenuHelloGestureFallback(shouldPlay, attemptPlay) {
      if (this._menuHelloUnlockBound || this.menuHelloPlayed) return;
      this._menuHelloUnlockBound = true;

      const onGesture = (e) => {
        this._menuHelloUnlockBound = false;
        ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
          global.removeEventListener(evt, onGesture, true);
        });
        if (this.menuHelloPlayed || !this.voiceEnabled) return;
        if (typeof shouldPlay === 'function' && !shouldPlay()) return;

        // Jika gestur pertama langsung memilih kartu seri, matikan suara, atau mengetuk tombol maskot
        const target = e && e.target && e.target.closest ? e.target : null;
        if (target && target.closest('.pack-card, #btnMenuVoice, #btnMenuMusic, #btnMascotHello')) {
          return;
        }
        attemptPlay(true);
      };

      ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
        global.addEventListener(evt, onGesture, { capture: true, passive: true });
      });
    }

    playCorrectCheer({ onStart, onEnd } = {}) {
      const cheers = [
        { key: 'correct-1', text: 'Hebat!' },
        { key: 'correct-2', text: 'Pintar sekali!' },
        { key: 'correct-3', text: 'Wah, benar!' }
      ];
      const item = cheers[this._cheerIndex % cheers.length];
      this._cheerIndex++;
      this.speakPrompt(item.key, item.text, { onStart, onEnd });
    }

    playTryAgain({ onStart, onEnd } = {}) {
      const now = Date.now();
      if (now - this._lastTryAgainAt < 3800) {
        if (onEnd) onEnd();
        return;
      }
      this._lastTryAgainAt = now;
      this.speakPrompt('try-again', 'Ups, coba lihat lagi ya!', { onStart, onEnd });
    }

    _playVoiceWithFallback(src, fallbackText, onStart, onEnd) {
      const token = ++this._voiceToken;

      if (src && !this._missingAudioCache.has(src)) {
        const el = this._voiceEl;
        let settled = false;

        const finish = () => {
          if (settled || token !== this._voiceToken) return;
          settled = true;
          clearTimeout(this._voiceFallbackTimer);
          this._duckBgm(false);
          if (onEnd) onEnd();
        };

        const fallback = (markMissing) => {
          if (settled || token !== this._voiceToken) return;
          settled = true;
          clearTimeout(this._voiceFallbackTimer);
          if (markMissing) this._missingAudioCache.add(src);
          this._duckBgm(false);
          this._speakTtsFallback(fallbackText, token, onStart, onEnd);
        };

        el.onplaying = () => {
          if (token !== this._voiceToken) return;
          this._duckBgm(true);
          if (onStart) onStart();
        };
        el.onended = finish;
        el.onerror = () => fallback(true);

        // Pengaman bila pemutaran terhenti
        this._voiceFallbackTimer = setTimeout(finish, 7500);

        el.src = src;
        el.load();
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => fallback(false));
        }
      } else {
        this._speakTtsFallback(fallbackText, token, onStart, onEnd);
      }
    }

    _speakTtsFallback(text, token, onStart, onEnd) {
      if (token !== this._voiceToken) return;
      if (!text || !('speechSynthesis' in global)) {
        if (onStart) onStart();
        this._voiceFallbackTimer = setTimeout(() => {
          if (token === this._voiceToken && onEnd) onEnd();
        }, 420);
        return;
      }

      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'id-ID';
        utter.rate = 0.88;
        utter.pitch = 1.15;
        utter.volume = 0.95;
        if (this._idVoice) utter.voice = this._idVoice;

        let finished = false;
        const done = () => {
          if (finished || token !== this._voiceToken) return;
          finished = true;
          clearTimeout(this._voiceFallbackTimer);
          this._duckBgm(false);
          if (onEnd) onEnd();
        };

        utter.onstart = () => {
          if (token !== this._voiceToken) return;
          this._duckBgm(true);
          if (onStart) onStart();
        };
        utter.onend = done;
        utter.onerror = done;

        this._voiceFallbackTimer = setTimeout(done, 3200);
        global.speechSynthesis.speak(utter);
      } catch (_) {
        if (onEnd) onEnd();
      }
    }
  }

  NS.KidsSoundEngine = KidsSoundEngine;
})(window);
