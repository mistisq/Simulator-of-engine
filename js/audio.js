const AUDIO_REFERENCE_RPM = 1800;

class EngineAudio {
  enabled = false;

  async toggle() {
    if (this.enabled) {
      this.silence();
      this.enabled = false;
      return;
    }
    if (!this.context) this.create();
    await this.context.resume();
    if (this.context.state !== 'running') throw new Error('Audio context did not start');
    this.enabled = true;
  }

  silence() {
    if (this.context) this.volume.gain.setTargetAtTime(0, this.context.currentTime, 0.024);
  }

  create() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Web Audio is unavailable');
    const context = new Audio();
    this.context = context;
    this.cycles = new Map();
    this.volume = context.createGain();
    this.volume.gain.value = 0;
    this.exhaustTone = context.createBiquadFilter();
    this.exhaustTone.type = 'lowpass';
    this.exhaustTone.Q.value = 0.3;
    const rumbleCut = context.createBiquadFilter();
    rumbleCut.type = 'highpass';
    rumbleCut.frequency.value = 36;
    rumbleCut.Q.value = 0.35;
    this.exhaustTone.connect(rumbleCut).connect(this.volume);
    this.intakeTone = context.createBiquadFilter();
    this.intakeTone.type = 'bandpass';
    this.intakeTone.Q.value = 0.65;
    this.intakeLevel = context.createGain();
    this.intakeLevel.gain.value = 0;
    this.intakeTone.connect(this.intakeLevel).connect(this.volume);
    this.volume.connect(context.destination);

    const noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const noise = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
    this.loop(noiseBuffer, this.intakeTone);
  }

  loop(buffer, destination, rate = 1) {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    source.connect(destination);
    source.start();
    return source;
  }

  exhaustCycle(config) {
    const sampleRate = this.context.sampleRate;
    const frames = Math.round(sampleRate * 120 / AUDIO_REFERENCE_RPM);
    const buffer = this.context.createBuffer(1, frames, sampleRate);
    const samples = buffer.getChannelData(0);
    const count = config.firingOrder.length;
    const bodyHz = { 3: 108, 4: 137, 6: 165, 8: 91 }[count];

    // Each exhaust pulse has a pressure transient and a damped resonant tail.
    // Wrap the tails across the 720° boundary so playback loops cleanly.
    for (const [slot, cylinder] of config.firingOrder.entries()) {
      const farBank = config.banks?.[1].includes(cylinder);
      const offset = Math.round(slot * frames / count + (farBank ? sampleRate * 0.0022 : 0));
      const strength = (farBank ? 0.74 : 1) * (1 + 0.05 * Math.sin(cylinder * 2));
      for (let i = 0; i < frames; i++) {
        const t = i / sampleRate;
        const attack = 1 - Math.exp(-t * 1800);
        const body = Math.sin(TAU * bodyHz * t) * Math.exp(-t * 145);
        const bark = 0.36 * Math.sin(TAU * bodyHz * 2.8 * t) * Math.exp(-t * 380);
        const snap = 0.15 * Math.sin(TAU * 830 * t) * Math.exp(-t * 850);
        samples[(offset + i) % frames] += strength * attack * (body + bark + snap);
      }
    }

    const mean = samples.reduce((sum, sample) => sum + sample, 0) / frames;
    const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample - mean)), 0);
    for (let i = 0; i < frames; i++) samples[i] = 0.8 * (samples[i] - mean) / peak;
    return buffer;
  }

  update(engine) {
    if (!this.enabled || document.hidden) return;
    const { rpm, combustion, config, boost } = engine;
    const now = this.context.currentTime;
    const rate = Math.max(0.35, rpm / AUDIO_REFERENCE_RPM);
    if (this.config !== config) {
      this.exhaust?.stop();
      if (!this.cycles.has(config)) this.cycles.set(config, this.exhaustCycle(config));
      this.exhaust = this.loop(this.cycles.get(config), this.exhaustTone, rate);
      this.config = config;
    }
    this.exhaust.playbackRate.setTargetAtTime(rate, now, 0.035);
    this.exhaustTone.frequency.setTargetAtTime(330 + rpm * 0.1 + combustion * 490, now, 0.055);
    this.intakeTone.frequency.setTargetAtTime(620 + rpm * 0.12 + boost * 8, now, 0.06);
    this.intakeLevel.gain.setTargetAtTime(0.05 + 0.24 * combustion + 0.002 * boost, now, 0.055);
    const loudness = combustion > 0 ? 0.13 + 0.2 * Math.sqrt(combustion) : 0;
    this.volume.gain.setTargetAtTime(loudness, now, 0.045);
  }
}
