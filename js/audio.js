const STARTUP_CROSSFADE = 0.18;

class EngineAudio {
  enabled = false;
  recordings = new Map();

  async toggle(car) {
    if (this.enabled) {
      this.enabled = false;
      this.silence();
      return;
    }
    if (!this.context) this.create();
    await this.context.resume();
    if (this.context.state !== 'running') throw new Error('Audio context did not start');
    await this.load(car);
    this.enabled = true;
  }

  create() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Web Audio is unavailable');
    this.context = new Audio();
    this.tone = this.context.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.Q.value = 0.3;
    this.volume = this.context.createGain();
    this.volume.gain.value = 0;
    this.tone.connect(this.volume).connect(this.context.destination);
  }

  load(car) {
    if (!this.recordings.has(car)) {
      const files = ['start', 'run'].map(async part => {
        const response = await fetch('assets/audio/' + car + '-' + part + '.mp3');
        if (!response.ok) throw new Error('Engine recording unavailable');
        return this.context.decodeAudioData(await response.arrayBuffer());
      });
      const recording = { ready: null, buffers: null };
      recording.ready = Promise.all(files).then(buffers => {
        recording.buffers = buffers;
        return buffers;
      }).catch(error => {
        this.recordings.delete(car);
        throw error;
      });
      this.recordings.set(car, recording);
    }
    return this.recordings.get(car).ready;
  }

  silence() {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.volume.gain.setTargetAtTime(0, now, 0.018);
    this.source?.stop(now + 0.06);
    this.outgoing?.stop(now + 0.06);
    this.outgoing = null;
    this.source = null;
    this.part = null;
  }

  play(buffer, part, when, fadeIn = 0.025) {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = part === 'run';
    const envelope = this.context.createGain();
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(1, when + fadeIn);
    source.connect(envelope).connect(this.tone);
    source.addEventListener('ended', () => {
      source.disconnect();
      envelope.disconnect();
      if (this.outgoing === source) this.outgoing = null;
    }, { once: true });
    source.start(when);
    this.source = source;
    this.envelope = envelope.gain;
    this.sourceStartedAt = when;
    this.part = part;
  }

  update(engine, car) {
    if (!this.enabled || document.hidden) return;
    if (this.car !== car) {
      this.silence();
      this.car = car;
      this.load(car).catch(() => {});
    }

    const running = engine.state === 'running';
    if (!running && engine.state !== 'starting') {
      if (this.source) this.silence();
      return;
    }
    const buffers = this.recordings.get(car)?.buffers;
    if (!buffers) return;

    const now = this.context.currentTime;
    if (!this.source && !running) this.play(buffers[0], 'start', now);
    if (running && this.part !== 'run') {
      if (this.part === 'start') {
        const end = this.sourceStartedAt + buffers[0].duration;
        const when = Math.max(now, end - STARTUP_CROSSFADE);
        const overlap = Math.max(0, end - when);
        if (overlap) {
          this.outgoing = this.source;
          this.envelope.setValueAtTime(1, when);
          this.envelope.linearRampToValueAtTime(0, end);
        }
        this.play(buffers[1], 'run', when, overlap || 0.025);
      } else {
        this.play(buffers[1], 'run', now);
      }
    }
    // Change the playback of the recording with speed and load.
    if (this.part === 'run') {
      const ratio = clamp((engine.rpm / engine.config.idle) ** 0.69, 0.62, 4.5);
      this.source.playbackRate.setTargetAtTime(ratio, now, 0.035);
    }
    this.tone.frequency.setTargetAtTime(900 + engine.rpm * 0.16 + engine.combustion * 2400, now, 0.06);
    this.volume.gain.setTargetAtTime(this.part === 'start' || now < this.sourceStartedAt
      ? 0.48 : 0.25 + 0.35 * Math.sqrt(engine.combustion), now, 0.04);
  }
}
