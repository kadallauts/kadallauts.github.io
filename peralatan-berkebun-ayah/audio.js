/* Audio Manager: Cozy Storybook BGM + Web Audio SFX + ElevenLabs-ready Narration Player */
(function (global) {
  'use strict';

  const NARRATION_FILES = {
    intro: 'audio/intro.mp3',
    'tool-sekop': 'audio/tool-sekop.mp3',
    'tool-penyiram': 'audio/tool-penyiram.mp3',
    'tool-gunting': 'audio/tool-gunting.mp3',
    'tool-sarung-tangan': 'audio/tool-sarung-tangan.mp3',
    'tool-garu': 'audio/tool-garu.mp3',
    'tool-sepatu-bot': 'audio/tool-sepatu-bot.mp3',
    victory: 'audio/victory.mp3',
  };

  // Balance perceived loudness between warm male voice (Ayah) and bright narrator (Kak Ceria)
  const NARRATION_VOLUMES = {
    intro: 1.0,
    victory: 1.0,
    'tool-sekop': 0.84,
    'tool-penyiram': 0.84,
    'tool-gunting': 0.84,
    'tool-sarung-tangan': 0.84,
    'tool-garu': 0.84,
    'tool-sepatu-bot': 0.84,
  };

  // Gentle F-major cozy storybook kalimba/marimba curiosity motif (32 eighth-note steps)
  const BGM_STEP_MS = 310;
  const BGM_MELODY = [
    // Bar 1: Fmaj7
    523.25, 0, 587.33, 659.25, 523.25, 0, 440.0, 523.25,
    // Bar 2: Dm7
    587.33, 0, 523.25, 440.0, 349.23, 0, 440.0, 0,
    // Bar 3: Bbmaj7
    466.16, 0, 587.33, 698.46, 659.25, 0, 587.33, 523.25,
    // Bar 4: C9sus4 -> C
    440.0, 0, 392.0, 440.0, 523.25, 0, 392.0, 0,
  ];
  const BGM_BASS = [
    174.61, 0, 0, 0, 261.63, 0, 0, 0, // F3 -> C4
    146.83, 0, 0, 0, 220.0, 0, 0, 0,  // D3 -> A3
    116.54, 0, 0, 0, 174.61, 0, 0, 0, // Bb2 -> F3
    130.81, 0, 0, 0, 196.0, 0, 0, 0,  // C3 -> G3
  ];
  const BGM_PAD = {
    0: [261.63, 329.63],  // C4 + E4 over F
    8: [220.0, 261.63],   // A3 + C4 over Dm
    16: [233.08, 293.66], // Bb3 + D4
    24: [196.0, 261.63],  // G3 + C4
  };

  class SoundManager {
    constructor() {
      this.muted = false;
      this.ctx = null;
      this.bgmGain = null;
      this.bgmFilter = null;
      this.bgmRunning = false;
      this.bgmTimerId = null;
      this.bgmStep = 0;
      this.bgmDucked = false;

      this.currentAudio = null;
      this.missingClips = new Set();
      this.onSpeakingChange = null;

      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (!this.muted) {
          this.ctx.resume().catch(() => {});
        }
      });
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.bgmFilter = this.ctx.createBiquadFilter();
          this.bgmFilter.type = 'lowpass';
          this.bgmFilter.frequency.value = 1480;
          this.bgmFilter.Q.value = 0.6;

          this.bgmGain = this.ctx.createGain();
          this.bgmGain.gain.value = 0.085;

          this.bgmFilter.connect(this.bgmGain);
          this.bgmGain.connect(this.ctx.destination);
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.muted) {
        this.stopNarration();
        if (this.bgmGain && this.ctx) {
          this.bgmGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
        }
      } else {
        this.ensureContext();
        this.updateBgmVolume();
        if (this.bgmRunning && !this.bgmTimerId) {
          this.scheduleBgmLoop();
        }
      }
    }

    updateBgmVolume() {
      if (!this.bgmGain || !this.ctx) return;
      const target = this.muted ? 0 : this.bgmDucked ? 0.025 : 0.085;
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.14);
    }

    duckBgm(ducked) {
      this.bgmDucked = Boolean(ducked);
      this.updateBgmVolume();
    }

    startBgm() {
      this.bgmRunning = true;
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.updateBgmVolume();
      if (!this.bgmTimerId) {
        this.scheduleBgmLoop();
      }
    }

    stopBgm() {
      this.bgmRunning = false;
      if (this.bgmTimerId) {
        clearInterval(this.bgmTimerId);
        this.bgmTimerId = null;
      }
    }

    scheduleBgmLoop() {
      if (this.bgmTimerId) clearInterval(this.bgmTimerId);
      const tick = () => {
        if (!this.bgmRunning || this.muted || document.hidden) return;
        const ctx = this.ctx;
        if (!ctx || ctx.state !== 'running' || !this.bgmFilter) return;

        const step = this.bgmStep % BGM_MELODY.length;
        const now = ctx.currentTime + 0.02;

        const mel = BGM_MELODY[step];
        if (mel) {
          this.playKalimbaNote(mel, now, 0.52, 0.45);
        }

        const bass = BGM_BASS[step];
        if (bass) {
          this.playWarmBassNote(bass, now, 0.72, 0.42);
        }

        const pad = BGM_PAD[step];
        if (pad) {
          pad.forEach((freq) => this.playSoftPadNote(freq, now, 2.35, 0.14));
        }

        this.bgmStep = (this.bgmStep + 1) % BGM_MELODY.length;
      };

      tick();
      this.bgmTimerId = setInterval(tick, BGM_STEP_MS);
    }

    playKalimbaNote(freq, startTime, duration, volume) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      harmGain.gain.setValueAtTime(0.0001, startTime);
      harmGain.gain.linearRampToValueAtTime(volume * 0.16, startTime + 0.008);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.35);

      osc.connect(gain);
      harmonic.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(this.bgmFilter);

      osc.start(startTime);
      harmonic.start(startTime);
      osc.stop(startTime + duration + 0.04);
      harmonic.stop(startTime + duration * 0.4 + 0.04);
    }

    playWarmBassNote(freq, startTime, duration, volume) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      osc.connect(gain);
      gain.connect(this.bgmFilter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    }

    playSoftPadNote(freq, startTime, duration, volume) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      osc.connect(gain);
      gain.connect(this.bgmFilter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.06);
    }

    /* ---------- Narration Player (ElevenLabs MP3-ready) ---------- */

    stopNarration() {
      if (this.currentAudio) {
        try {
          this.currentAudio.pause();
          this.currentAudio.currentTime = 0;
        } catch (_) {}
        this.currentAudio = null;
      }
      this.duckBgm(false);
      if (typeof this.onSpeakingChange === 'function') {
        this.onSpeakingChange(false);
      }
    }

    playNarration(clipId, callbacks = {}) {
      this.stopNarration();
      if (this.muted) {
        if (typeof callbacks.onUnavailable === 'function') callbacks.onUnavailable();
        return;
      }
      const src = NARRATION_FILES[clipId];
      if (!src || this.missingClips.has(clipId)) {
        if (typeof callbacks.onUnavailable === 'function') callbacks.onUnavailable();
        return;
      }

      const audio = new Audio();
      audio.preload = 'auto';
      audio.volume = NARRATION_VOLUMES[clipId] ?? 1.0;
      audio.src = src;
      this.currentAudio = audio;
      let started = false;

      const finish = () => {
        if (this.currentAudio === audio) {
          this.currentAudio = null;
        }
        this.duckBgm(false);
        if (typeof this.onSpeakingChange === 'function') {
          this.onSpeakingChange(false);
        }
        if (started && typeof callbacks.onEnd === 'function') {
          callbacks.onEnd();
        }
      };

      audio.addEventListener('playing', () => {
        started = true;
        this.duckBgm(true);
        if (typeof this.onSpeakingChange === 'function') {
          this.onSpeakingChange(true);
        }
        if (typeof callbacks.onPlay === 'function') {
          callbacks.onPlay(audio);
        }
      });
      audio.addEventListener('ended', finish);
      audio.addEventListener('error', () => {
        this.missingClips.add(clipId);
        finish();
        if (!started && typeof callbacks.onUnavailable === 'function') {
          callbacks.onUnavailable();
        }
      });

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          finish();
          if (err && err.name === 'NotAllowedError' && typeof callbacks.onBlocked === 'function') {
            callbacks.onBlocked();
          } else if (typeof callbacks.onUnavailable === 'function') {
            callbacks.onUnavailable();
          }
        });
      }
    }

    /* ---------- Synthesized Kid-Friendly Sound Effects ---------- */

    sfxClick() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.055);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    }

    sfxFound() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    sfxStore() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    }

    sfxHint() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [880, 1174.66].forEach((freq, i) => {
        const t = now + i * 0.11;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }

    sfxDistractor(kind) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (kind === 'cat') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.11);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.32);
        gain.gain.setValueAtTime(0.13, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
        return;
      }

      if (kind === 'bike') {
        [1480, 1760].forEach((freq, i) => {
          const t = now + i * 0.12;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.14, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.24);
        });
        return;
      }

      if (kind === 'ball') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.26);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
        return;
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const base = kind === 'tire' ? 160 : 320;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.65, now + 0.12);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    sfxVictory() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const melody = [
        { f: 523.25, t: 0.0, d: 0.16 },
        { f: 659.25, t: 0.13, d: 0.16 },
        { f: 783.99, t: 0.26, d: 0.16 },
        { f: 1046.5, t: 0.4, d: 0.22 },
        { f: 783.99, t: 0.58, d: 0.15 },
        { f: 1046.5, t: 0.72, d: 0.55 },
      ];
      melody.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        gain.gain.setValueAtTime(0.001, now + n.t);
        gain.gain.linearRampToValueAtTime(0.18, now + n.t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.03);
      });
    }
  }

  global.YukSinauAudio = new SoundManager();
})(window);
