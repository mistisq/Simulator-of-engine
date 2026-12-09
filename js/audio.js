const AUDIO_REFERENCE_RPM = 1800;
// Motor pitch, gear mesh, and how long the last compression pulses ring out.
const STARTUP_VOICES = {
  'Inline-3': { pitch: 142, mesh: 720, tail: 0.10, rasp: 0.44 },
  'Inline-4': { pitch: 118, mesh: 630, tail: 0.13, rasp: 0.35 },
  'Flat-4 boxer': { pitch: 94, mesh: 490, tail: 0.18, rasp: 0.55 },
  'Inline-5': { pitch: 113, mesh: 595, tail: 0.16, rasp: 0.47 },
  'Inline-6': { pitch: 104, mesh: 690, tail: 0.12, rasp: 0.22 },
  '60° V6': { pitch: 88, mesh: 530, tail: 0.19, rasp: 0.37 },
  '90° cross-plane V8': { pitch: 69, mesh: 405, tail: 0.23, rasp: 0.59 },
};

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
    this.lastUpdate = undefined;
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
    this.exhaustLevel = context.createGain();
    this.exhaustLevel.gain.value = 0;
    this.exhaustResonance = context.createBiquadFilter();
    this.exhaustResonance.type = 'peaking';
    this.exhaustResonance.Q.value = 0.9;
    this.exhaustTone.connect(rumbleCut).connect(this.exhaustResonance).connect(this.exhaustLevel).connect(this.volume);
    this.intakeTone = context.createBiquadFilter();
    this.intakeTone.type = 'bandpass';
    this.intakeTone.Q.value = 0.65;
    this.intakeLevel = context.createGain();
    this.intakeLevel.gain.value = 0;
    this.intakeTone.connect(this.intakeLevel).connect(this.volume);
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 5;
    this.volume.connect(limiter).connect(context.destination);

    const noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const noise = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
    this.loop(noiseBuffer, this.intakeTone);

    this.starter = context.createOscillator();
    this.starter.type = 'triangle';
    const starterTone = this.starterTone = context.createBiquadFilter();
    starterTone.type = 'lowpass';
    starterTone.frequency.value = 475;
    this.starterLevel = context.createGain();
    this.starterLevel.gain.value = 0;
    this.starter.connect(starterTone).connect(this.starterLevel).connect(this.volume);
    this.starter.start();
    this.starterGear = context.createOscillator();
    this.starterGear.type = 'sawtooth';
    this.starterGearLevel = context.createGain();
    this.starterGearLevel.gain.value = 0;
    this.starterGear.connect(this.starterGearLevel).connect(this.starterLevel);
    this.starterGear.start();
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
    const cycleFrames = Math.round(sampleRate * 120 / AUDIO_REFERENCE_RPM);
    const cycles = 16;
    const frames = cycleFrames * cycles;
    const buffer = this.context.createBuffer(config.banks ? 2 : 1, frames, sampleRate);
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, ch) => buffer.getChannelData(ch));
    const count = config.firingOrder.length;
    const bodyHz = config.resonanceHz ?? { 3: 108, 4: 130, 5: 112, 6: 157, 8: 86 }[count];
    const pulse = new Float32Array(Math.round(sampleRate * 0.049));

    let turbulence = 0;
    let seed = 7829;
    // A short pressure burst excites the lower exhaust resonance, then rings down.
    for (let i = 0; i < pulse.length; i++) {
      const t = i / sampleRate;
      const attack = 1 - Math.exp(-t * 1550);
      const body = Math.sin(TAU * bodyHz * t) * Math.exp(-t * 116);
      const bark = 0.29 * Math.sin(TAU * bodyHz * 2.35 * t) * Math.exp(-t * 295);
      const snap = 0.12 * Math.sin(TAU * 720 * t) * Math.exp(-t * 810);
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      turbulence = 0.72 * turbulence + 0.28 * (seed / 2147483648 - 1);
      const rush = 0.32 * turbulence * Math.exp(-t * 225);
      const reflected = Math.max(0, t - 0.0045);
      const echo = 0.24 * Math.sin(TAU * bodyHz * reflected) * Math.exp(-reflected * 180);
      pulse[i] = attack * (body + bark + snap + rush + echo) * (1 - (i / pulse.length) ** 4);
    }

    // Vary successive cycles slightly and keep each bank's pulse pattern in stereo.
    for (let cycle = 0; cycle < cycles; cycle++) {
      for (const [slot, cylinder] of config.firingOrder.entries()) {
        const farBank = config.banks?.[1].includes(cylinder);
        const event = cycle * count + slot;
        const variation = 0.63 * Math.sin(event * 2.17) + 0.37 * Math.sin(cycle * 1.29);
        const offset = Math.round(cycle * cycleFrames + slot * cycleFrames / count +
          sampleRate * (0.00055 * variation + (farBank ? 0.0021 : 0)));
        const level = 1 + 0.12 * variation + 0.04 * Math.sin(cylinder * 2);
        for (const [channel, samples] of channels.entries()) {
          const bankGain = config.banks && channel !== Number(farBank) ? 0.6 : 1;
          const gain = level * bankGain;
          for (let i = 0; i < pulse.length; i++) samples[(offset + i + frames) % frames] += gain * pulse[i];
        }
      }
    }

    const means = channels.map(samples => samples.reduce((sum, sample) => sum + sample, 0) / frames);
    let peak = 0;
    for (const [channel, samples] of channels.entries()) {
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample - means[channel]));
    }
    for (const [channel, samples] of channels.entries()) {
      for (let i = 0; i < frames; i++) samples[i] = 0.82 * (samples[i] - means[channel]) / peak;
    }
    return buffer;
  }

  update(engine) {
    if (!this.enabled || document.hidden) return;
    const { rpm, combustion, config, boost, state, lastThrottle, limiting } = engine;
    const now = this.context.currentTime;
    const changedConfig = this.config !== config;
    if (!changedConfig && now - (this.lastUpdate ?? -Infinity) < 0.022) return;
    const elapsed = Math.min(0.08, now - (this.lastUpdate ?? now));
    this.lastUpdate = now;
    const rate = Math.max(0.29, rpm / AUDIO_REFERENCE_RPM);
    if (changedConfig) {
      this.exhaust?.stop();
      if (!this.cycles.has(config)) this.cycles.set(config, this.exhaustCycle(config));
      this.exhaust = this.loop(this.cycles.get(config), this.exhaustTone, rate);
      this.config = config;
      this.crankPhase = 0;
    }

    const cranking = state === 'starting';
    const running = state === 'running';
    const idleTexture = Math.max(0, 1 - rpm / 1800);
    const idleFlutter = 1 + idleTexture * 0.018 * Math.sin(now * 26);
    const load = Math.sqrt(combustion * lastThrottle);
    const resonance = config.resonanceHz ?? { 3: 108, 4: 130, 5: 112, 6: 157, 8: 86 }[config.firingOrder.length];
    this.exhaust.playbackRate.setTargetAtTime(rate * idleFlutter, now, 0.026);
    this.exhaustResonance.frequency.setTargetAtTime(resonance, now, 0.05);
    this.exhaustResonance.gain.setTargetAtTime(2 + 4 * load, now, 0.05);
    this.exhaustTone.frequency.setTargetAtTime(310 + rpm * 0.1 + load * 850, now, 0.05);
    this.exhaustLevel.gain.setTargetAtTime(running && !limiting ? 0.16 + 0.39 * load + 0.12 * Math.sqrt(combustion) : 0, now, 0.026);
    this.intakeTone.frequency.setTargetAtTime(600 + rpm * 0.115 + boost * 7, now, 0.062);
    this.intakeLevel.gain.setTargetAtTime(running ? 0.022 + 0.32 * load + 0.0016 * boost : 0, now, 0.05);
    const voice = STARTUP_VOICES[config.name] ?? STARTUP_VOICES['Inline-4'];
    // Compression bumps follow cranking speed and cylinder count.
    if (cranking) this.crankPhase += elapsed * Math.max(110, rpm) * config.firingOrder.length / 120 * TAU;
    const compression = 0.76 + Math.sin(this.crankPhase) * (0.12 + voice.rasp * 0.24);
    this.starter.frequency.setTargetAtTime((voice.pitch + rpm * 0.1) * compression, now, 0.016);
    this.starterGear.frequency.setTargetAtTime(voice.mesh + rpm * 0.24, now, 0.02);
    this.starterTone.frequency.setTargetAtTime(voice.mesh * 0.88, now, 0.02);
    this.starterGearLevel.gain.setTargetAtTime(voice.rasp * 0.22, now, 0.02);
    this.starterLevel.gain.setTargetAtTime(cranking ? 0.26 * compression : 0, now,
      cranking ? 0.018 : running ? voice.tail / 3 : 0.024);
    this.volume.gain.setTargetAtTime(running || cranking ? 0.58 : 0, now, 0.035);
  }
}
