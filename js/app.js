(() => {
  const byId = (id) => document.getElementById(id);
  const canvas = byId('engine-view');
  const throttle = byId('throttle');
  const load = byId('load');
  const ignition = byId('ignition');
  const ignitionLabel = byId('ignition-label');
  const sound = byId('sound');
  const soundLabel = byId('sound-label');
  const status = byId('status');
  const rpm = byId('rpm');
  const torque = byId('torque');
  const power = byId('power');
  const temperature = byId('temperature');
  const speed = byId('speed');
  const gauge = byId('gauge-progress');
  const redline = document.querySelector('.gauge-redline');
  const firingOrder = byId('firing-order');
  const audio = new EngineAudio();
  const renderer = new EngineRenderer(canvas);
  const engine = new Engine();
  const gearbox = new Gearbox();
  const gearSelector = byId('gearbox');
  const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
  const gaugeMax = 8000;
  const statusLabels = {
    off: 'Ignition off', starting: 'Starting', running: 'Running',
    limiting: 'Rev limiter active', stalled: 'Stalled',
  };
  let limiterDisplay = 0;

  function bindRange(input) {
    const output = byId(input.id + '-value');
    const update = () => {
      output.value = input.value + '%';
      input.setAttribute('aria-valuetext', output.value);
    };
    input.addEventListener('input', update);
    update();
    return () => Number(input.value) / 100;
  }

  const getThrottle = bindRange(throttle);
  const getLoad = bindRange(load);

  function updateTelemetry() {
    rpm.textContent = numbers.format(engine.rpm);
    torque.textContent = numbers.format(engine.torque);
    power.textContent = numbers.format(engine.horsepower);
    temperature.textContent = numbers.format(engine.temperature);
    temperature.toggleAttribute('data-hot', engine.temperature >= 105);
    speed.textContent = numbers.format(gearbox.speed * 3.6);
    const state = engine.state === 'running' && limiterDisplay > 0 ? 'limiting' : engine.state;
    if (state !== status.dataset.state) {
      status.dataset.state = state;
      status.textContent = statusLabels[state];
    }
    ignition.setAttribute('aria-pressed', String(engine.ignition));
    ignitionLabel.textContent = engine.ignition ? 'Stop engine' : 'Start engine';
  }

  gearSelector.addEventListener('change', (event) => gearbox.shift(Number(event.target.value)));
  ignition.addEventListener('click', () => {
    engine.toggleIgnition();
    limiterDisplay = 0;
    updateTelemetry();
  });
  sound.addEventListener('click', async () => {
    sound.disabled = true;
    try {
      await audio.toggle();
      sound.setAttribute('aria-pressed', String(audio.enabled));
      soundLabel.textContent = audio.enabled ? 'Sound on' : 'Sound off';
    } catch {
      soundLabel.textContent = 'Audio unavailable';
    } finally {
      sound.disabled = false;
    }
  });

  let lastFrame;
  let lastReading = 0;
  let accumulator = 0;
  const step = 1 / 480;
  function frame(now) {
    const elapsed = Math.min((now - (lastFrame ?? now)) / 1000, 0.05);
    lastFrame = now;
    accumulator += elapsed;
    const requestedThrottle = getThrottle();
    const requestedLoad = getLoad();
    limiterDisplay = Math.max(0, limiterDisplay - elapsed);
    while (accumulator >= step) {
      const drivetrainTorque = gearbox.step(step, engine, requestedThrottle);
      engine.step(step, requestedThrottle, requestedLoad, drivetrainTorque, gearbox.speed);
      if (engine.limiting) limiterDisplay = 0.3;
      accumulator -= step;
    }

    renderer.draw(engine);
    audio.update(engine);
    const gaugePercent = clamp(engine.rpm / gaugeMax * 100, 0, 100);
    gauge.style.strokeDasharray = `${gaugePercent} 100`;
    if (now - lastReading >= 100) {
      updateTelemetry();
      lastReading = now;
    }
    requestAnimationFrame(frame);
  }

  // Release audio output when the tab is hidden and reset the frame clock.
  document.addEventListener('visibilitychange', () => {
    lastFrame = undefined;
    accumulator = 0;
    if (document.hidden) audio.silence();
  });

  gearbox.shift(Number(gearSelector.querySelector(':checked').value));
  firingOrder.textContent = INLINE_FOUR.firingOrder.join(' → ');
  const redStart = 100 * INLINE_FOUR.redline / gaugeMax;
  redline.style.strokeDasharray = `0 ${redStart} ${100 - redStart} 0`;
  updateTelemetry();
  requestAnimationFrame(frame);
})();
