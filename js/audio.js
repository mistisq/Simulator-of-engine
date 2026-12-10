// Each voice models exhaust body, upper resonance, pipe length, and starter pitch.
const ENGINE_VOICES = {
  inline3: { body: 118, edge: 490, tail: 0.013, pipe: 0.0018, starter: 540, roughness: 0.16 },
  inline4: { body: 135, edge: 610, tail: 0.012, pipe: 0.0026, starter: 480, roughness: 0.085 },
  flat4:   { body: 98,  edge: 430, tail: 0.016, pipe: 0.0052, starter: 390, roughness: 0.13 },
  inline5: { body: 110, edge: 570, tail: 0.015, pipe: 0.0036, starter: 435, roughness: 0.12 },
  inline6: { body: 105, edge: 395, tail: 0.017, pipe: 0.0022, starter: 365, roughness: 0.045 },
  v6:      { body: 125, edge: 510, tail: 0.014, pipe: 0.0030, starter: 410, roughness: 0.075 },
  v8:      { body: 76,  edge: 355, tail: 0.021, pipe: 0.0048, starter: 300, roughness: 0.16 },
};

class EngineAudio {
  enabled = false;

  async toggle(engine, car) {
    if (this.enabled) {
      this.enabled = false;
      this.silence();
      return;
    }
    if (!this.context) await this.create(engine, car);
    else await this.context.resume();
    if (this.context.state !== 'running') throw new Error('Audio context did not start');
    this.enabled = true;
  }

  async create(engine, car) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || !window.AudioWorkletNode) throw new Error('Web Audio is unavailable');
    const context = new Audio();
    try {
      await Promise.all([
        context.resume(),
        context.audioWorklet.addModule('js/engine-sound-processor.js'),
      ]);
      this.voice = new AudioWorkletNode(context, 'engine-sound', {
        numberOfInputs: 0, outputChannelCount: [2],
        processorOptions: { voice: this.engineVoice(engine, car) },
      });
      this.rpm = this.voice.parameters.get('rpm');
      this.load = this.voice.parameters.get('load');
      this.fuel = this.voice.parameters.get('fuel');
      this.starter = this.voice.parameters.get('starter');
      this.volume = context.createGain();
      this.volume.gain.value = 0;
      const speaker = context.createBiquadFilter();
      speaker.type = 'highpass';
      speaker.frequency.value = 52;
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -15;
      limiter.ratio.value = 4;
      this.voice.connect(speaker).connect(this.volume).connect(limiter).connect(context.destination);
      this.context = context;
      this.car = car;
    } catch (error) {
      await context.close();
      throw error;
    }
  }

  silence() {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.volume.gain.setTargetAtTime(0, now, 0.018);
    this.starter.setTargetAtTime(0, now, 0.02);
    this.fuel.setTargetAtTime(0, now, 0.02);
    this.lastUpdate = undefined;
  }

  engineVoice(engine, car) {
    const { firingOrder, banks, idle } = engine.config;
    return { ...ENGINE_VOICES[car], firingOrder, banks, idle };
  }

  update(engine, car) {
    if (!this.enabled || document.hidden) return;
    const now = this.context.currentTime;
    if (this.car !== car) {
      this.car = car;
      this.voice.port.postMessage(this.engineVoice(engine, car));
    } else if (now - (this.lastUpdate ?? -Infinity) < 0.025) {
      return;
    }
    this.lastUpdate = now;
    const cranking = engine.state === 'starting';
    const running = engine.state === 'running';
    this.rpm.setTargetAtTime(cranking ? Math.max(120, engine.rpm) : engine.rpm, now, 0.025);
    this.load.setTargetAtTime(running ? engine.combustion : 0, now, 0.044);
    this.fuel.setTargetAtTime(running && !engine.limiting ? 1 : 0, now, 0.012);
    this.starter.setTargetAtTime(Number(cranking), now, 0.025);
    this.volume.gain.setTargetAtTime(cranking || running ? 0.8 : 0, now, 0.035);
  }
}
