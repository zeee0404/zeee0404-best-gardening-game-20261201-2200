// Kebun Lentera — audio.js
// One clear job: tiny synthesized sounds with WebAudio — no audio files.
// Plant (soft pluck), water (falling drops), harvest (happy chime),
// coins (bright ding), error (low buzz). Everything is guarded so the
// game runs fine when audio is unavailable.

export function createAudio() {
  let ctx = null;
  let enabled = true;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }
  function tone(freq, dur, type, vol, when) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      const t = ac.currentTime + (when || 0);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(vol || 0.08, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    } catch {
      // Audio is decoration; never break the game.
    }
  }
  return {
    resume() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    plant() { tone(420, 0.18, 'triangle', 0.09); tone(630, 0.15, 'triangle', 0.06, 0.06); },
    water() {
      tone(900, 0.1, 'sine', 0.05);
      tone(700, 0.1, 'sine', 0.05, 0.08);
      tone(520, 0.14, 'sine', 0.05, 0.16);
    },
    harvest() { tone(523, 0.12, 'triangle', 0.09); tone(659, 0.12, 'triangle', 0.09, 0.07); tone(784, 0.2, 'triangle', 0.09, 0.14); },
    coin() { tone(988, 0.1, 'square', 0.04); tone(1319, 0.18, 'square', 0.04, 0.06); },
    error() { tone(160, 0.2, 'sawtooth', 0.05); },
    dayEnd() { tone(392, 0.25, 'sine', 0.07); tone(330, 0.3, 'sine', 0.07, 0.15); },
    festival() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.09, i * 0.1));
    },
  };
}
