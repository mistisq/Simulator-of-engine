class EngineAudio {
  enabled = false;

  async toggle() {
    if (this.enabled) {
      this.silence();
      this.enabled = false;
      return;
    }

    // Create and resume the context inside the user's button gesture.
    if (!this.context) this.create();
    await this.context.resume();
    if (this.context.state !== 'running') throw new Error('Audio context did not start');
    this.enabled = true;
  }

  silence() {
    if (this.enabled) {
      this.volume.gain.setTargetAtTime(0, this.context.currentTime, 0.025);
      this.lastCombustion = undefined;
    }
  }

  create() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Web Audio is unavailable');
    const context = new Audio();
    this.context = context;
    this.oscillator = context.createOscillator();
    const harmonics = new Float32Array([0, 1, 0.72, 0.44, 0.30, 0.18, 0.12]);
    this.inlineWave = context.createPeriodicWave(new Float32Array(harmonics.length), harmonics);
    this.tone = context.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.Q.value = 0.75;
    this.volume = context.createGain();
    this.volume.gain.value = 0;
    this.oscillator.connect(this.tone).connect(this.volume).connect(context.destination);
    this.oscillator.start();
  }

  crossPlaneWave(config) {
    const real = new Float32Array(33);
    const imaginary = new Float32Array(real.length);
    const leftBank = config.banks[0];
    // An uneven pulse train on each bank gives the two exhaust outlets a different cadence.
    for (let bin = 1; bin < real.length; bin++) {
      for (const [slot, cylinder] of config.firingOrder.entries()) {
        const onLeft = leftBank.includes(cylinder);
        const angle = bin * TAU * (slot / config.firingOrder.length + (onLeft ? 0 : 0.022));
        const strength = (onLeft ? 1 : 0.77) / (1 + (bin / 12) ** 2);
        real[bin] += strength * Math.cos(angle);
        imaginary[bin] += strength * Math.sin(angle);
      }
    }
    return this.context.createPeriodicWave(real, imaginary);
  }

  update(engine) {
    if (!this.enabled) return;
    const { rpm, combustion } = engine;
    const count = engine.cylinders.length;
    if (rpm === this.lastRpm && combustion === this.lastCombustion && count === this.lastCount) return;
    this.lastRpm = rpm;
    this.lastCombustion = combustion;
    if (this.lastCount !== count) {
      if (engine.config.banks) this.v8Wave ??= this.crossPlaneWave(engine.config);
      this.oscillator.setPeriodicWave(engine.config.banks ? this.v8Wave : this.inlineWave);
    }
    this.lastCount = count;
    const now = this.context.currentTime;

    // A four-stroke cylinder fires once every two revolutions.
    const firingHz = rpm * count / 120;
    const waveHz = engine.config.banks ? rpm / 120 : firingHz;
    this.oscillator.frequency.setTargetAtTime(Math.max(1, waveHz), now, 0.035);
    this.tone.frequency.setTargetAtTime(160 + firingHz * (1.8 + combustion * 2), now, 0.04);
    const level = combustion > 0 ? 0.025 + combustion * 0.13 : 0;
    this.volume.gain.setTargetAtTime(level, now, 0.025);
  }
}
