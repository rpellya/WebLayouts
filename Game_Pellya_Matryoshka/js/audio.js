(() => {
  'use strict';

  let audioCtx = null;

  function getContext() {
    const storage = window.MatryoshkaApp?.storage;
    if (storage && !storage.isSoundEnabled()) {
      return null;
    }
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = getContext();
    if (!ctx) {
      return;
    }
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playGood() {
    playTone(523.25, 0.11, 'triangle', 0.08, 0);
    playTone(659.25, 0.14, 'triangle', 0.08, 0.08);
  }

  function playBad() {
    playTone(210, 0.14, 'sawtooth', 0.06, 0);
    playTone(155, 0.18, 'sawtooth', 0.06, 0.09);
  }

  function playWoodTap() {
    playTone(380, 0.06, 'sine', 0.05, 0);
  }

  function playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      playTone(freq, 0.18, 'triangle', 0.09, idx * 0.09);
    });
  }

  window.MatryoshkaApp = window.MatryoshkaApp || {};
  window.MatryoshkaApp.audio = {
    playGood,
    playBad,
    playWoodTap,
    playVictory,
  };
})();
