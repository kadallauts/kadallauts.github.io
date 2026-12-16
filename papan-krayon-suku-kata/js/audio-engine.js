/**
 * Papan Krayon Suku Kata — Audio Engine
 * Primary BGM: assets/audio/bgm-kelas-ceria.wav (100% instrumental, NO narration)
 * Automatic seamless fallback to built-in Web Audio marimba/ukulele sequencer.
 * Tactile SFX: Web Audio API crayon stroke, marimba chime, soft boing, celebration fanfare.
 */

(function (global) {
  const NS = (global.PapanSukuKata = global.PapanSukuKata || {});

class KidsAudioEngine {
  constructor(bgmUrl = 'assets/audio/bgm-kelas-ceria.wav') {
    this.bgmUrl = bgmUrl;
    this.bgmAudio = null;
    this.usingFallbackBgm = false;
    this.introUrl = 'assets/audio/intro-kelinci.mp3';
    this.introEnabled = false;
    this.introAudio = null;
    this.introPlayedOnce = false;

    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;

    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.isPlayingBgm = false;
    this.bgmVolume = 0.72;
    this._unlockBound = false;

    // Fallback Web Audio sequencer parameters
    this.tempo = 104;
    this.stepIndex = 0;
    this.nextNoteTime = 0;
    this.schedulerTimer = null;

    this.N = {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
      C6: 1046.50
    };

    this.melody = [
      'E5', null, 'G5', 'A5', 'G5', null, 'E5', 'D5',
      'C5', null, 'E5', 'G5', 'E5', null, null, null,
      'F5', null, 'A5', 'G5', 'F5', null, 'E5', 'D5',
      'D5', null, 'G5', 'F5', 'E5', null, 'D5', null,
      'E5', null, 'G5', 'A5', 'C6', null, 'A5', 'G5',
      'B5', null, 'G5', 'E5', 'G5', null, null, null,
      'F5', null, 'E5', 'D5', 'G5', null, 'F5', 'D5',
      'C5', null, 'E5', 'G5', 'C6', null, null, null
    ];

    this.chords = [
      ['C4', 'E4', 'G4', 'C5'],
      ['A3', 'C4', 'E4', 'A4'],
      ['F3', 'A3', 'C4', 'F4'],
      ['G3', 'B3', 'D4', 'G4'],
      ['C4', 'E4', 'G4', 'C5'],
      ['E3', 'G3', 'B3', 'E4'],
      ['D3', 'F3', 'A3', 'D4'],
      ['C4', 'E4', 'G4', 'C5']
    ];
    this.chordBar7SecondHalf = ['G3', 'B3', 'D4', 'F4'];
    this.bass = ['C3', 'A3', 'F3', 'G3', 'C3', 'E3', 'D3', 'C3'];

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.bgmAudio && !this.bgmAudio.paused) this.bgmAudio.pause();
        if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
      } else if (this.musicEnabled && this.isPlayingBgm) {
        if (this.bgmAudio && !this.usingFallbackBgm) {
          this.bgmAudio.play().catch(() => {});
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      }
    });
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.92;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.musicEnabled ? 0.52 : 0.0001;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.78 : 0.0001;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _bindFirstGestureUnlock() {
    if (this._unlockBound) return;
    this._unlockBound = true;
    const unlock = () => {
      this._unlockBound = false;
      ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evt) => {
        window.removeEventListener(evt, unlock, true);
      });
      if (this.musicEnabled && !this.isPlayingBgm) {
        this.startBgm();
      } else if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evt) => {
      window.addEventListener(evt, unlock, { capture: true, passive: true });
    });
  }

  startBgm() {
    if (!this.musicEnabled) return;
    if (this.bgmAudio && !this.bgmAudio.paused && !this.usingFallbackBgm) {
      this.isPlayingBgm = true;
      return;
    }
    if (this.usingFallbackBgm && this.schedulerTimer) {
      this.ensureContext();
      this.isPlayingBgm = true;
      return;
    }

    if (!this.bgmAudio) {
      this.bgmAudio = new Audio(this.bgmUrl);
      this.bgmAudio.loop = true;
      this.bgmAudio.preload = 'auto';
      this.bgmAudio.volume = this.bgmVolume;
      this.bgmAudio.addEventListener('error', () => {
        if (this.musicEnabled && !this.usingFallbackBgm) {
          this._startFallbackBgm();
        }
      });
    } else {
      this.bgmAudio.volume = this.bgmVolume;
    }

    const playPromise = this.bgmAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.isPlayingBgm = true;
        })
        .catch((err) => {
          this.isPlayingBgm = false;
          // Autoplay blocked before user gesture: unlock automatically on first touch/click
          if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) {
            this._bindFirstGestureUnlock();
          } else {
            this._startFallbackBgm();
          }
        });
    } else {
      this.isPlayingBgm = true;
    }
  }

  _startFallbackBgm() {
    if (!this.ensureContext()) return;
    this.usingFallbackBgm = true;
    this.isPlayingBgm = true;
    if (this.schedulerTimer) return;
    this.stepIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.08;
    this.bgmGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.bgmGain.gain.setTargetAtTime(0.52, this.ctx.currentTime, 0.12);
    this.schedulerTimer = window.setInterval(() => this._schedule(), 35);
  }

  stopBgm() {
    this.isPlayingBgm = false;
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    this.ensureContext();

    if (this.musicEnabled) {
      if (this.usingFallbackBgm && this.bgmGain) {
        this.bgmGain.gain.setTargetAtTime(0.52, this.ctx.currentTime, 0.1);
        this.isPlayingBgm = true;
        if (!this.schedulerTimer) this._startFallbackBgm();
      } else {
        this.isPlayingBgm = false;
        this.startBgm();
      }
    } else {
      if (this.bgmAudio && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      this.isPlayingBgm = false;
    }
    return this.musicEnabled;
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.72 : 0.0001, now, 0.04);
    }
    if (this.sfxEnabled) this.playClick();
    return this.sfxEnabled;
  }

  playIntroVoice({ force = false, onStart, onEnd } = {}) {
    if (!this.introEnabled || !this.sfxEnabled) return;
    if (!force && this.introPlayedOnce) return;

    if (!this.introAudio) {
      this.introAudio = new Audio(this.introUrl);
      this.introAudio.preload = 'none';
      this.introAudio.volume = 0.96;
    }

    const restoreBgm = () => {
      if (this.bgmAudio && this.musicEnabled) {
        this.bgmAudio.volume = this.bgmVolume;
      }
      if (typeof onEnd === 'function') onEnd();
    };

    try {
      this.introAudio.pause();
      this.introAudio.currentTime = 0;
    } catch (_) {}

    this.introAudio.onended = restoreBgm;
    this.introAudio.onerror = restoreBgm;

    const p = this.introAudio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        this.introPlayedOnce = true;
        if (this.bgmAudio && this.musicEnabled) {
          this.bgmAudio.volume = Math.min(this.bgmVolume, 0.24);
        }
        if (typeof onStart === 'function') onStart();
      }).catch(() => {
        restoreBgm();
      });
    }
  }

  /* ===================== FALLBACK WEB AUDIO SEQUENCER ===================== */

  _schedule() {
    if (!this.ctx || !this.isPlayingBgm || !this.usingFallbackBgm) return;
    const eighthNoteDur = 60.0 / this.tempo / 2;
    while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
      if (this.musicEnabled) {
        this._playBgmStep(this.stepIndex, this.nextNoteTime);
      }
      this.nextNoteTime += eighthNoteDur;
      this.stepIndex = (this.stepIndex + 1) % this.melody.length;
    }
  }

  _playBgmStep(step, time) {
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;
    const noteName = this.melody[step];
    if (noteName && this.N[noteName]) {
      this._marimbaNote(this.N[noteName], time, 0.28, 0.24, this.bgmGain);
      if (beatInBar === 0 || beatInBar === 4) {
        this._celestaNote(this.N[noteName] * 2, time + 0.005, 0.04, 0.24, this.bgmGain);
      }
    }
    if (beatInBar === 0 || beatInBar === 3 || beatInBar === 4 || beatInBar === 6) {
      const chord = (bar === 6 && beatInBar >= 4) ? this.chordBar7SecondHalf : this.chords[bar];
      this._strumChord(chord, time, beatInBar === 0 ? 0.10 : 0.07, this.bgmGain);
    }
    if (beatInBar === 0 || beatInBar === 4) {
      const rootName = (bar === 6 && beatInBar === 4) ? 'G3' : this.bass[bar];
      let freq = this.N[rootName] * (beatInBar === 4 ? 1.5 : 1.0);
      if (freq > 280) freq /= 2;
      this._bassNote(freq, time, 0.15, 0.34, this.bgmGain);
    }
  }

  _marimbaNote(freq, time, vol, dur, dest) {
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const harmGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 4, time);

    harmGain.gain.setValueAtTime(vol * 0.17, time);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(gain);
    harm.connect(harmGain);
    harmGain.connect(dest);
    gain.connect(dest);

    osc.start(time);
    harm.start(time);
    osc.stop(time + dur + 0.03);
    harm.stop(time + 0.07);
  }

  _celestaNote(freq, time, vol, dur, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _strumChord(noteNames, time, vol, dest) {
    noteNames.forEach((n, idx) => {
      const freq = this.N[n];
      if (!freq) return;
      const t = time + idx * 0.011;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, t);
      filter.frequency.exponentialRampToValueAtTime(600, t + 0.24);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol * 0.55, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.30);
    });
  }

  _bassNote(freq, time, vol, dur, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  /* ===================== TACTILE SFX (NO NARRATION) ===================== */

  playClick() {
    if (!this.sfxEnabled || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.045);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playCrayonPick(colorIndex = 0) {
    if (!this.sfxEnabled || !this.ensureContext()) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
    this._marimbaNote(scale[colorIndex % scale.length], this.ctx.currentTime, 0.32, 0.22, this.sfxGain);
  }

  playCrayonStroke() {
    if (!this.sfxEnabled || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const dur = 0.20;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      const white = Math.random() * 2 - 1;
      last = 0.65 * last + 0.35 * white;
      data[i] = last * env * 0.85;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.linearRampToValueAtTime(2400, now + dur * 0.6);
    filter.frequency.linearRampToValueAtTime(1600, now + dur);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
  }

  playCorrect(streak = 1) {
    if (!this.sfxEnabled || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const shift = Math.min(streak - 1, 4) * 0.035;
    [523.25, 659.25, 783.99, 1046.50].forEach((base, idx) => {
      const freq = base * (1 + shift);
      this._marimbaNote(freq, now + idx * 0.06, 0.34, 0.32, this.sfxGain);
      this._celestaNote(freq * 2, now + idx * 0.06 + 0.01, 0.11, 0.34, this.sfxGain);
    });
  }

  playWrong() {
    if (!this.sfxEnabled || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(265, now + 0.22);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playFanfare() {
    if (!this.sfxEnabled || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0.00, d: 0.18 },
      { f: 659.25, t: 0.11, d: 0.18 },
      { f: 783.99, t: 0.22, d: 0.20 },
      { f: 1046.50, t: 0.36, d: 0.55 },
      { f: 880.00, t: 0.52, d: 0.22 },
      { f: 1046.50, t: 0.68, d: 0.70 }
    ];
    melody.forEach((n) => {
      this._marimbaNote(n.f, now + n.t, 0.40, n.d, this.sfxGain);
      this._celestaNote(n.f * 2, now + n.t + 0.01, 0.15, n.d + 0.15, this.sfxGain);
    });
    this._strumChord(['C4', 'E4', 'G4', 'C5'], now + 0.36, 0.22, this.sfxGain);
    this._strumChord(['C4', 'E4', 'G4', 'C5'], now + 0.68, 0.26, this.sfxGain);
  }
}

  NS.KidsAudioEngine = KidsAudioEngine;
})(window);
