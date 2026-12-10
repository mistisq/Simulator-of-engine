const FULL_TURN = 2 * Math.PI;

class EngineSoundProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rpm', defaultValue: 0, minValue: 0, maxValue: 12000 },
      { name: 'load', defaultValue: 0, minValue: 0, maxValue: 1 },
      { name: 'fuel', defaultValue: 0, minValue: 0, maxValue: 1 },
      { name: 'starter', defaultValue: 0, minValue: 0, maxValue: 1 },
    ];
  }

  constructor({ processorOptions } = {}) {
    super();
    const length = Math.ceil(sampleRate * 0.17);
    this.left = new Float32Array(length);
    this.right = new Float32Array(length);
    this.cursor = 0;
    this.phase = 0;
    this.slot = 0;
    this.noiseState = 25913;
    this.breath = 0;
    this.starterPhase = 0;
    this.previousFuel = 0;
    this.catch = 0;
    this.port.onmessage = ({ data }) => this.setVoice(data);
    if (processorOptions?.voice) this.setVoice(processorOptions.voice);
  }

  setVoice(voice) {
    this.voice = voice;
    this.slot = 0;
    this.phase = 0;
    this.catch = 0;
    this.previousFuel = 0;
    this.left.fill(0);
    this.right.fill(0);
    this.pulse = new Float32Array(Math.ceil(sampleRate * voice.tail * 4));
    this.crankPulse = new Float32Array(Math.ceil(sampleRate * 0.026));
    this.bankEvents = voice.firingOrder.map(cylinder =>
      voice.banks ? Number(voice.banks[1].includes(cylinder)) : -1);
    this.pipeDelay = Math.round(sampleRate * voice.pipe);
    for (let i = 0; i < this.pulse.length; i++) {
      const t = i / sampleRate;
      const pressure = 0.48 * (Math.exp(-t / 0.0031) - Math.exp(-t / 0.00045));
      const resonance = 0.51 * Math.sin(FULL_TURN * voice.body * t) * Math.exp(-t / voice.tail);
      const edge = 0.25 * Math.sin(FULL_TURN * voice.edge * t) * Math.exp(-t / (voice.tail * 0.27));
      const attack = 1 - Math.exp(-t / 0.00055);
      this.pulse[i] = attack * (pressure + resonance + edge) * (1 - (i / this.pulse.length) ** 4);
    }
    for (let i = 0; i < this.crankPulse.length; i++) {
      const t = i / sampleRate;
      const bump = Math.sin(FULL_TURN * (voice.body * 0.66) * t);
      this.crankPulse[i] = bump * Math.exp(-t / 0.005) * (1 - (i / this.crankPulse.length) ** 4);
    }
  }

  addPulse(pulse, gain, bank) {
    const { left, right, pipeDelay } = this;
    let direct = this.cursor;
    let reflected = (direct + pipeDelay) % left.length;
    // The two banks have different arrivals, even when summed to a mono speaker.
    const leftGain = bank === 1 ? 0.42 : 1;
    const rightGain = bank === 0 ? 0.42 : 1;
    const echoLeft = bank === 0 ? 0.18 : 0.42;
    const echoRight = bank === 1 ? 0.18 : 0.42;
    for (const sample of pulse) {
      const pressure = sample * gain;
      left[direct] += pressure * leftGain;
      right[direct] += pressure * rightGain;
      left[reflected] += pressure * echoLeft;
      right[reflected] += pressure * echoRight;
      if (++direct === left.length) direct = 0;
      if (++reflected === left.length) reflected = 0;
    }
  }

  nextNoise() {
    this.noiseState = (Math.imul(this.noiseState, 1664525) + 1013904223) >>> 0;
    return this.noiseState / 2147483648 - 1;
  }

  process(_inputs, outputs, params) {
    const output = outputs[0];
    if (!output?.length || !this.voice) return true;
    const [leftOut, rightOut = leftOut] = output;
    const { left, right, voice, bankEvents } = this;
    const { rpm, fuel, starter, load } = params;
    for (let frame = 0; frame < leftOut.length; frame++) {
      const speed = rpm[frame] ?? rpm[0];
      const burning = fuel[frame] ?? fuel[0];
      const cranking = starter[frame] ?? starter[0];
      const throttle = load[frame] ?? load[0];
      const noise = this.nextNoise();

      if (burning > 0.5 && this.previousFuel <= 0.5 && speed < voice.idle * 1.3) this.catch = 1;
      this.previousFuel = burning;
      this.catch *= 1 - 9 / sampleRate;
      const firingRate = speed * bankEvents.length / 120;
      this.phase += firingRate / sampleRate;
      if (this.phase >= 1) {
        this.phase -= 1;
        const bank = bankEvents[this.slot];
        const cylinder = voice.firingOrder[this.slot];
        this.slot = (this.slot + 1) % bankEvents.length;
        const unevenness = 1 + voice.roughness * (0.52 * noise + 0.48 * Math.sin(cylinder * 2.4));
        const density = 1 / Math.sqrt(Math.max(1, firingRate / 85));
        const pressure = burning * unevenness * density * (0.31 + 0.49 * throttle + 0.19 * this.catch);
        if (pressure > 0.001) this.addPulse(this.pulse, pressure, bank);
        if (cranking > 0.001) this.addPulse(this.crankPulse, cranking * 0.22 * unevenness, bank);
      }

      this.breath += (noise - this.breath) * 0.20;
      const intake = this.breath * burning * (0.018 + 0.15 * throttle);
      this.starterPhase += FULL_TURN * (voice.starter + speed * 0.35) / sampleRate;
      if (this.starterPhase >= FULL_TURN) this.starterPhase -= FULL_TURN;
      const motor = cranking * (0.037 * Math.sin(this.starterPhase) + 0.055 * this.breath);
      const i = this.cursor;
      leftOut[frame] = Math.tanh(left[i] + intake + motor);
      rightOut[frame] = Math.tanh(right[i] + intake + motor);
      left[i] = 0;
      right[i] = 0;
      this.cursor = (i + 1) % left.length;
    }
    return true;
  }
}

registerProcessor('engine-sound', EngineSoundProcessor);
