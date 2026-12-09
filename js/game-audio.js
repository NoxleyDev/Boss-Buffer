/* BOSS BUFFER 0.3.2 — supplied lounge music and synthesized sound effects. */
(() => {
  'use strict';

  const music = new Audio('assets/audio/boss-buffer-office-lounge.mp3');
  music.loop = true;
  music.preload = 'auto';
  music.volume = 0.24;

  let musicEnabled = true;
  let effectsEnabled = true;
  let audioContext = null;
  let musicStarted = false;

  function getContext() {
    if (!audioContext) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioContext = new Ctx();
    }
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  }

  function startMusic() {
    if (!musicEnabled) return Promise.resolve(false);
    musicStarted = true;
    return music.play().then(() => true).catch(() => false);
  }

  function toggleMusic() {
    musicEnabled = !musicEnabled;
    if (musicEnabled) startMusic();
    else music.pause();
    window.dispatchEvent(new CustomEvent('bossbuffer:audio-changed', { detail: getState() }));
    return musicEnabled;
  }

  function toggleEffects() {
    effectsEnabled = !effectsEnabled;
    window.dispatchEvent(new CustomEvent('bossbuffer:audio-changed', { detail: getState() }));
    return effectsEnabled;
  }

  function tone(startHz, endHz, duration, waveform = 'sine', volume = 0.055, delay = 0) {
    if (!effectsEnabled) return;
    const ctx = getContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(Math.max(1, startHz), start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endHz), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.012, duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.025);
  }

  function sfx(name) {
    if (!effectsEnabled) return;
    switch (name) {
      case 'tap': tone(900, 520, 0.045, 'square', 0.018); break;
      case 'start': tone(440, 660, 0.12, 'sine', 0.045); tone(660, 880, 0.14, 'sine', 0.035, 0.09); break;
      case 'eat': tone(520, 1040, 0.15, 'triangle', 0.06); tone(780, 1320, 0.13, 'sine', 0.035, 0.08); break;
      case 'life': tone(220, 95, 0.26, 'sawtooth', 0.05); break;
      case 'green': tone(740, 1180, 0.13, 'sine', 0.06); tone(980, 1480, 0.16, 'triangle', 0.035, 0.08); break;
      case 'wrong': tone(210, 115, 0.24, 'sawtooth', 0.055); break;
      case 'record': tone(600, 900, 0.12, 'triangle', 0.05); tone(900, 1320, 0.18, 'triangle', 0.045, 0.1); break;
      case 'gameover': tone(330, 165, 0.45, 'triangle', 0.05); tone(247, 110, 0.52, 'sine', 0.04, 0.16); break;
      default: tone(500, 650, 0.08, 'sine', 0.03); break;
    }
  }

  function getState() {
    return {
      musicEnabled,
      effectsEnabled,
      musicPlaying: !music.paused && !music.ended,
      musicStarted,
      volume: music.volume
    };
  }

  window.BossBufferAudio = Object.freeze({ startMusic, toggleMusic, toggleEffects, sfx, getState });
})();
