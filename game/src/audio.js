/**
 * audio.js
 * WebAudio synth SFX for TIDELINE COURIER.
 * Lazy context creation, master gain 0.25, safe no-ops.
 */
export function createAudio() {
  let audioCtx = null;
  let masterGain = null;
  let unlocked = false;
  // Only create the context after a real user gesture (no autoplay warnings).
  const unlock = () => { unlocked = true; };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  function initAudio() {
    if (audioCtx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.25;
      masterGain.connect(audioCtx.destination);
    } catch (e) {
      // Audio unavailable or blocked
    }
  }

  function play(fn) {
    if (!unlocked) return;
    initAudio();
    if (!audioCtx || !masterGain) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    fn(audioCtx, masterGain, audioCtx.currentTime);
  }

  function sfxPickup(ctx, dest, t) {
    // Two-note blip
    [500, 800].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = t + i * 0.08;
      gain.gain.setValueAtTime(0.6, start);
      gain.gain.exponentialRampToValueAtTime(0.01, start + 0.1);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + 0.1);
    });
  }

  function sfxDeliver(ctx, dest, t) {
    // Four-note jingle
    [400, 500, 600, 800].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = t + i * 0.1;
      gain.gain.setValueAtTime(0.5, start);
      gain.gain.exponentialRampToValueAtTime(0.01, start + 0.15);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  function sfxSplash(ctx, dest, t) {
    // Filtered noise burst
    const bufferSize = ctx.sampleRate * 0.3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1000, t);
    filter.frequency.exponentialRampToValueAtTime(200, t + 0.2);
    filter.Q.value = 1.5;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.8, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
    noise.connect(filter).connect(gain).connect(dest);
    noise.start(t);
    noise.stop(t + 0.3);
  }

  function sfxBell(ctx, dest, t) {
    // Sine + harmonic decay
    const freq = 300;
    [1, 2, 3].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      const vol = 0.3 / (i + 1);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 1.5);
      osc.connect(gain).connect(dest);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  function sfxCoin(ctx, dest, t) {
    // High ding
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(1800, t + 0.05);
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
    osc.connect(gain).connect(dest);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  function sfxDiscover(ctx, dest, t) {
    // Rising arpeggio
    [300, 400, 500, 600, 800].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const start = t + i * 0.06;
      gain.gain.setValueAtTime(0.2, start);
      gain.gain.exponentialRampToValueAtTime(0.01, start + 0.15);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  function sfxWin(ctx, dest, t) {
    // Fanfare arpeggio
    [400, 500, 600, 800, 1000, 1200].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      const start = t + i * 0.1;
      gain.gain.setValueAtTime(0.3, start);
      gain.gain.exponentialRampToValueAtTime(0.01, start + 0.3);
      osc.connect(gain).connect(dest);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  function sfxBoard(ctx, dest, t) {
    // Wooden knock + splash
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(150, t);
    osc1.frequency.exponentialRampToValueAtTime(50, t + 0.1);
    gain1.gain.setValueAtTime(0.6, t);
    gain1.gain.exponentialRampToValueAtTime(0.01, t + 0.12);
    osc1.connect(gain1).connect(dest);
    osc1.start(t);
    osc1.stop(t + 0.12);

    const bufferSize = ctx.sampleRate * 0.2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800;
    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.5, t + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.01, t + 0.35);
    noise.connect(filter).connect(gain2).connect(dest);
    noise.start(t + 0.15);
    noise.stop(t + 0.35);
  }

  return {
    pickup: () => play(sfxPickup),
    deliver: () => play(sfxDeliver),
    splash: () => play(sfxSplash),
    bell: () => play(sfxBell),
    coin: () => play(sfxCoin),
    discover: () => play(sfxDiscover),
    win: () => play(sfxWin),
    board: () => play(sfxBoard)
  };
}
