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
    if (this.enabled) this.volume.gain.setTargetAtTime(0, this.context.currentTime, 0.025);
  }

  create() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Web Audio is unavailable');
    const context = new Audio();
    this.context = context;
    this.waves = new Map();
    this.oscillator = context.createOscillator();
    this.tone = context.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.Q.value = 0.75;
    this.volume = context.createGain();
    this.volume.gain.value = 0;
    this.oscillator.connect(this.tone).connect(this.volume).connect(context.destination);
    this.oscillator.start();
  }

  update(engine) {
    if (!this.enabled) return;
    const { config, rpm, combustion } = engine;
    const now = this.context.currentTime;
    if (!this.waves.has(config)) {
      const harmonics = new Float32Array([0, ...config.audioHarmonics]);
      this.waves.set(config, this.context.createPeriodicWave(new Float32Array(harmonics.length), harmonics));
    }
    if (this.config !== config) {
      this.oscillator.setPeriodicWave(this.waves.get(config));
      this.config = config;
    }

    // A four-stroke cylinder fires once every two revolutions.
    const firingHz = rpm * config.firingOrder.length / 120;
    this.oscillator.frequency.setTargetAtTime(Math.max(18, firingHz), now, 0.035);
    this.tone.frequency.setTargetAtTime(160 + firingHz * (1.8 + combustion * 2), now, 0.04);
    const level = combustion > 0 ? 0.025 + combustion * 0.13 : 0;
    this.volume.gain.setTargetAtTime(level, now, 0.025);
  }
}
