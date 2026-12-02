// All sound is synthesized with WebAudio: no audio files, nothing to load.
// The context is created on the first user gesture (browsers demand it);
// until then every call is a silent no-op, which is also how headless runs stay quiet.

export function createSound() {
  let ctx = null;
  let master = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    /** Call from any user gesture; safe to call any time. */
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },

    /** Catch blip: pitch climbs with the combo, so a hot streak sounds hot. */
    catchShard(combo) {
      const base = 520 + Math.min(combo, 12) * 45;
      tone(base, 0.09, 'sine', 0.35, base * 1.6);
      tone(base * 2, 0.06, 'triangle', 0.12);
    },
    graze() {
      tone(1180, 0.07, 'sine', 0.22, 1700);
    },
    prism() {
      tone(660, 0.12, 'sine', 0.3, 990);
      setTimeout(() => tone(990, 0.14, 'sine', 0.25, 1320), 70);
    },
    powerup() {
      tone(440, 0.1, 'triangle', 0.3, 660);
      setTimeout(() => tone(660, 0.12, 'triangle', 0.3, 880), 80);
    },
    explosion() {
      noise(0.45, 0.5, 900);
      tone(140, 0.4, 'sawtooth', 0.3, 40);
    },
    /** A shield absorbing a mine: a metallic clank, not a full explosion. */
    shieldBreak() {
      tone(880, 0.08, 'square', 0.18, 620);
      noise(0.12, 0.25, 2400);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.28), i * 90));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'sawtooth', 0.2), i * 160));
    },
    start() {
      tone(262, 0.1, 'triangle', 0.3, 392);
      setTimeout(() => tone(523, 0.14, 'triangle', 0.3), 90);
    },

    /** Low ambient hum while playing; stopped on game over. */
    startHum() {
      if (!ensure() || hum) return;
      try {
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        const gain = ctx.createGain();
        oscA.type = 'sine';
        oscB.type = 'sine';
        oscA.frequency.value = 55;
        oscB.frequency.value = 55.7;
        gain.gain.value = 0.045;
        oscA.connect(gain);
        oscB.connect(gain);
        gain.connect(master);
        oscA.start();
        oscB.start();
        hum = { oscA, oscB, gain };
      } catch {
        hum = null;
      }
    },
    stopHum() {
      if (!hum) return;
      try {
        hum.oscA.stop();
        hum.oscB.stop();
      } catch {
        /* already stopped */
      }
      hum = null;
    },
  };
}
