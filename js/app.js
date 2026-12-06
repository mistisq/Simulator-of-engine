(() => {
  const byId = (id) => document.getElementById(id);
  const canvas = byId('engine-view');
  const configuration = byId('configuration');
  const v8Pair = byId('v8-pair');
  const preset = byId('tune-preset');
  const induction = byId('induction');
  const targetBoost = byId('target-boost');
  const response = byId('response');
  const boost = byId('boost');
  const airDrag = byId('air-drag');
  const engineHeading = byId('engine-heading');
  const slowButton = byId('slow-motion');
  const throttle = byId('throttle');
  const brake = byId('brake');
  const carCanvas = byId('car-view');
  const viewToggle = byId('view-toggle');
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
  const carRenderer = new CarRenderer(carCanvas);
  const gearSelector = byId('gearbox');
  const gearInputs = gearSelector.querySelectorAll('input');
  const gearboxLabel = byId('gearbox-label');
  const gearRatio = byId('gear-ratio');
  const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
  const gaugeMax = 8000;
  const statusLabels = {
    off: 'Ignition off', starting: 'Starting', running: 'Running',
    limiting: 'Rev limiter active', stalled: 'Stalled',
  };
  let limiterDisplay = 0;
  let engine;
  let gearbox;
  let slowMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let gaugePercent;
  let carView = false;
  let customTuning = { ...TUNING_PRESETS.stock };
  let tuning = TUNING_PRESETS.stock;

  function bindRange(input) {
    const output = byId(input.id + '-value');
    let value;
    const update = () => {
      value = input.valueAsNumber / 100;
      output.value = input.value + '%';
      input.setAttribute('aria-valuetext', output.value);
    };
    input.addEventListener('input', update);
    update();
    return () => value;
  }

  const getThrottle = bindRange(throttle);
  const getBrake = bindRange(brake);

  function reading(element, value) {
    const formatted = numbers.format(value);
    if (element.textContent !== formatted) element.textContent = formatted;
  }

  function selectEngine() {
    const config = ENGINE_CONFIGS[configuration.value];
    engine = new Engine(config);
    engine.tuning = tuning;
    gearbox = new Gearbox(TRANSMISSIONS[configuration.value], VEHICLE_AERODYNAMICS[configuration.value]);
    gearInputs[0].checked = true;
    gearSelector.dataset.gears = gearbox.gearCount;
    gearboxLabel.textContent = gearbox.gearCount + '-speed gearbox';
    updateGearRatio();
    for (const input of gearInputs) {
      const unavailable = Number(input.value) > gearbox.gearCount;
      input.disabled = unavailable;
      input.parentElement.hidden = unavailable;
    }
    limiterDisplay = 0;
    accumulator = 0;
    audio.silence();
    updateViewHeading();
    canvas.setAttribute('aria-label', config.name + ' cutaway showing pistons, connecting rods and crankshaft');
    firingOrder.textContent = config.firingOrder.join(' → ');
    const redStart = 100 * config.redline / gaugeMax;
    redline.style.strokeDasharray = `0 ${redStart} ${100 - redStart} 0`;
    updateTelemetry();
  }

  function updateTelemetry() {
    reading(rpm, engine.rpm);
    reading(torque, engine.torque);
    reading(power, engine.horsepower);
    reading(temperature, engine.temperature);
    temperature.toggleAttribute('data-hot', engine.temperature >= 105);
    reading(speed, gearbox.speed * 3.6);
    reading(boost, engine.boost);
    reading(airDrag, gearbox.aeroDrag);
    const state = engine.state === 'running' && limiterDisplay > 0 ? 'limiting' : engine.state;
    if (state !== status.dataset.state) {
      status.dataset.state = state;
      status.textContent = statusLabels[state];
    }
    if (ignition.getAttribute('aria-pressed') !== String(engine.ignition)) {
      ignition.setAttribute('aria-pressed', String(engine.ignition));
      ignitionLabel.textContent = engine.ignition ? 'Stop engine' : 'Start engine';
    }
  }

  function showTuning() {
    induction.value = tuning.induction;
    targetBoost.value = tuning.targetBoost;
    response.value = tuning.response;
    const boostText = tuning.targetBoost + ' kPa';
    const responseText = tuning.response + '%';
    byId('target-boost-value').value = boostText;
    byId('response-value').value = responseText;
    targetBoost.setAttribute('aria-valuetext', boostText);
    response.setAttribute('aria-valuetext', responseText);
    byId('boost-control').hidden = tuning.induction === 'na';
    byId('tune-summary').textContent = preset.selectedOptions[0].text;
    if (engine) engine.tuning = tuning;
  }

  preset.addEventListener('change', () => {
    tuning = TUNING_PRESETS[preset.value] ?? customTuning;
    showTuning();
  });

  function editTuning() {
    const forced = induction.value !== 'na';
    const boostTarget = targetBoost.valueAsNumber || (induction.value === 'turbo' ? 65 : 45);
    const changingInduction = tuning.induction !== induction.value;
    customTuning = {
      induction: induction.value,
      targetBoost: forced ? (changingInduction ? boostTarget : targetBoost.valueAsNumber) : 0,
      response: response.valueAsNumber,
      sport: false,
    };
    tuning = customTuning;
    preset.value = 'custom';
    showTuning();
  }
  induction.addEventListener('change', editTuning);
  targetBoost.addEventListener('input', editTuning);
  response.addEventListener('input', editTuning);

  function updateViewHeading() {
    const v8View = !carView && Boolean(engine.config.banks);
    byId('v8-pair-control').hidden = !v8View;
    canvas.parentElement.toggleAttribute('data-v8', v8View);
    engineHeading.textContent = carView ? CAR_DESIGNS[configuration.value].name : engine.config.name + ' cutaway';
    carCanvas.setAttribute('aria-label', CAR_DESIGNS[configuration.value].name + ' on a simulated road');
  }

  viewToggle.addEventListener('click', () => {
    carView = !carView;
    viewToggle.setAttribute('aria-pressed', String(carView));
    carCanvas.hidden = !carView;
    canvas.hidden = carView;
    byId('stroke-legend').hidden = carView;
    byId('firing-details').hidden = carView;
    updateViewHeading();
  });

  configuration.addEventListener('change', selectEngine);
  slowButton.addEventListener('click', () => {
    slowMotion = !slowMotion;
    slowButton.setAttribute('aria-pressed', String(slowMotion));
  });
  function updateGearRatio() {
    const drive = gearbox.transmission.finalDrive.toFixed(2);
    gearRatio.textContent = gearbox.gear
      ? 'Ratio ' + gearbox.ratio.toFixed(2) + ' · Final drive ' + drive
      : 'Neutral · Final drive ' + drive;
  }

  gearSelector.addEventListener('change', (event) => {
    gearbox.shift(Number(event.target.value));
    updateGearRatio();
  });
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
    const elapsed = Math.min((now - (lastFrame ?? now)) / 1000, 0.05) * (slowMotion ? 0.05 : 1);
    lastFrame = now;
    accumulator += elapsed;
    const requestedThrottle = getThrottle();
    const requestedBrake = getBrake();
    limiterDisplay = Math.max(0, limiterDisplay - elapsed);
    if (!engine.ignition && engine.omega === 0 && gearbox.speed === 0) {
      // Cooling and instrument decay can use one step when nothing is rotating.
      if (accumulator > 0) engine.step(accumulator, 0, requestedBrake, gearbox);
      accumulator = 0;
    } else {
      while (accumulator >= step) {
        engine.step(step, requestedThrottle, requestedBrake, gearbox);
        if (engine.limiting) limiterDisplay = 0.3;
        accumulator -= step;
      }
    }

    if (carView) carRenderer.draw(gearbox, requestedBrake, CAR_DESIGNS[configuration.value], slowMotion ? 0.05 : 1, now, accumulator);
    else renderer.draw(engine, slowMotion, Number(v8Pair.value), (engine.angle + engine.omega * accumulator) % CYCLE);
    audio.update(engine);
    const progress = clamp(Math.round(engine.rpm / gaugeMax * 1000), 0, 1000) / 10;
    if (gaugePercent !== progress) {
      gaugePercent = progress;
      gauge.style.strokeDasharray = `${progress} 100`;
    }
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

  slowButton.setAttribute('aria-pressed', String(slowMotion));
  tuning = TUNING_PRESETS[preset.value] ?? customTuning;
  showTuning();
  selectEngine();
  requestAnimationFrame(frame);
})();
