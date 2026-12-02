// A small additive-synthesis piano built on the Web Audio API.
// No samples to download: each note is a stack of slightly inharmonic
// partials, a felt "hammer" thump, a closing low-pass and a room reverb.

const PARTIALS = [
  [1, 1.0],
  [2, 0.42],
  [3, 0.2],
  [4, 0.11],
  [5, 0.06],
  [6, 0.035],
];

export class Piano {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.voices = new Map(); // midi -> voice
  }

  /** Must be called from a user gesture the first time. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const ctx = new AC({ latencyHint: 'interactive' });
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = 0.55;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 3;
      comp.attack.value = 0.004;
      comp.release.value = 0.25;

      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this.#impulse(2.6, 2.4);
      this.wet = ctx.createGain();
      this.wet.gain.value = 0.28;

      this.bus = ctx.createGain();
      this.bus.connect(this.master);
      this.bus.connect(this.reverb);
      this.reverb.connect(this.wet);
      this.wet.connect(this.master);
      this.master.connect(comp);
      comp.connect(ctx.destination);

      this.noise = this.#noiseBuffer(0.08);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  get ready() {
    return !!this.ctx && this.ctx.state === 'running' && this.enabled;
  }

  noteOn(midi, velocity = 0.8) {
    if (!this.ready) return;
    this.noteOff(midi, 0.05);

    const ctx = this.ctx;
    const t = ctx.currentTime + 0.005;
    const f0 = 440 * Math.pow(2, (midi - 69) / 12);
    const v = Math.min(1, Math.max(0.05, velocity));

    // Lower notes ring longer, like a real string.
    const decay = 1.2 + 5.5 * Math.pow(1 - (midi - 21) / 87, 1.6);
    const inharm = 0.00018 * Math.pow(2, (midi - 60) / 24);

    const voice = ctx.createGain();
    voice.gain.value = 0;
    voice.gain.setValueAtTime(0, t);
    voice.gain.linearRampToValueAtTime(0.32 * v, t + 0.006);
    voice.gain.setTargetAtTime(0.0001, t + 0.006, decay / 4.5);

    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.Q.value = 0.4;
    const bright = Math.min(16000, f0 * (5 + 9 * v));
    tone.frequency.setValueAtTime(bright, t);
    tone.frequency.setTargetAtTime(Math.max(f0 * 2.2, 500), t + 0.01, decay / 6);

    tone.connect(voice);
    voice.connect(this.bus);

    const oscs = [];
    for (const [n, amp] of PARTIALS) {
      const fn = f0 * n * Math.sqrt(1 + inharm * n * n);
      if (fn > 18000) break;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = fn;
      // Two slightly detuned strings per partial = natural chorus.
      osc.detune.value = (n % 2 ? 1 : -1) * 1.8;
      const g = ctx.createGain();
      const a = amp * (n === 1 ? 1 : 0.6 + 0.4 * v);
      g.gain.setValueAtTime(a, t);
      g.gain.setTargetAtTime(0, t + 0.01, decay / (2.5 + n * 1.3));
      osc.connect(g).connect(tone);
      osc.start(t);
      oscs.push(osc);
    }

    // Hammer felt thump
    const hammer = ctx.createBufferSource();
    hammer.buffer = this.noise;
    const hf = ctx.createBiquadFilter();
    hf.type = 'bandpass';
    hf.frequency.value = Math.min(6000, f0 * 3);
    hf.Q.value = 0.9;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.12 * v, t);
    hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    hammer.connect(hf).connect(hg).connect(this.bus);
    hammer.start(t);

    const stopAt = t + decay * 1.6;
    oscs.forEach((o) => o.stop(stopAt));

    const entry = { voice, oscs, stopAt };
    this.voices.set(midi, entry);
    oscs[0].onended = () => {
      if (this.voices.get(midi) === entry) this.voices.delete(midi);
      voice.disconnect();
    };

    // Keep polyphony sane on low-power devices.
    if (this.voices.size > 28) {
      const oldest = this.voices.keys().next().value;
      this.noteOff(oldest, 0.08);
    }
  }

  /** Release: the damper falls on the string. */
  noteOff(midi, release = 0.35) {
    const entry = this.voices.get(midi);
    if (!entry || !this.ctx) return;
    this.voices.delete(midi);
    const t = this.ctx.currentTime;
    entry.voice.gain.cancelScheduledValues(t);
    entry.voice.gain.setValueAtTime(entry.voice.gain.value, t);
    entry.voice.gain.setTargetAtTime(0, t, release / 4);
    const end = t + release * 1.5;
    if (end < entry.stopAt) entry.oscs.forEach((o) => o.stop(end));
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on && this.ctx) [...this.voices.keys()].forEach((m) => this.noteOff(m, 0.1));
  }

  #noiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    return buf;
  }

  #impulse(seconds, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const k = i / len;
        // Early reflections + diffuse tail
        const early = i < rate * 0.03 && Math.random() < 0.004 ? 0.6 : 0;
        d[i] = ((Math.random() * 2 - 1) * Math.pow(1 - k, decay) + early) * (c ? 0.95 : 1);
      }
    }
    return buf;
  }
}
