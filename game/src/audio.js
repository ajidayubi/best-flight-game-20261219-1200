// Synthesized sound: a puttering radial engine whose pitch follows the
// throttle, wind that rises with airspeed, a chime for each ring threaded,
// and a soft thud or crunch when the ground arrives. No audio files.

export class FlightAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);

    // Engine: two detuned saws through a lowpass, amplitude-chopped by an LFO
    // so it putters like a radial at idle and smooths out at full throttle.
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 620;
    this.oscA = ctx.createOscillator(); this.oscA.type = "sawtooth";
    this.oscB = ctx.createOscillator(); this.oscB.type = "square";
    this.chop = ctx.createOscillator(); this.chop.type = "sine";
    this.chopGain = ctx.createGain(); this.chopGain.gain.value = 0.35;
    this.chop.connect(this.chopGain); this.chopGain.connect(this.engineGain.gain);
    this.oscA.connect(lp); this.oscB.connect(lp);
    lp.connect(this.engineGain); this.engineGain.connect(this.master);
    this.oscA.start(); this.oscB.start(); this.chop.start();

    // Wind: looping filtered noise.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.94 + (Math.random() * 2 - 1) * 0.35; data[i] = last; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.6;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    src.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master);
    src.start();
  }

  update(throttle, speed, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rpm = flying ? 34 + throttle * 58 : 0;
    this.oscA.frequency.setTargetAtTime(rpm, t, 0.08);
    this.oscB.frequency.setTargetAtTime(rpm * 0.5 + 2, t, 0.08);
    this.chop.frequency.setTargetAtTime(rpm * 0.5, t, 0.08);
    this.engineGain.gain.setTargetAtTime(flying && !this.muted ? 0.10 + throttle * 0.13 : 0, t, 0.1);
    this.windGain.gain.setTargetAtTime(flying && !this.muted ? Math.min(0.16, speed / 900) : 0, t, 0.15);
  }

  tone(freq, dur, type = "sine", gain = 0.16, when = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  ringChime(streak) {
    const base = 660 * Math.pow(1.059, Math.min(streak, 6));
    this.tone(base, 0.5, "sine", 0.18);
    this.tone(base * 1.5, 0.65, "sine", 0.12, 0.07);
  }

  thud(hard) {
    this.tone(hard ? 55 : 82, hard ? 0.7 : 0.35, "triangle", 0.3);
    if (hard) this.tone(38, 1.0, "sawtooth", 0.18, 0.03);
  }

  stallBuzz() { this.tone(196, 0.16, "square", 0.05); }
}
