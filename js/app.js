(() => {
  const byId = (id) => document.getElementById(id);
  const canvas = byId('engine-view');
  const configuration = byId('configuration');
  const bankPair = byId('bank-pair');
  const preset = byId('tune-preset');
  const induction = byId('induction');
  const targetBoost = byId('target-boost');
  const response = byId('response');
  const boost = byId('boost');
  const airDrag = byId('air-drag');
  const engineHealth = byId('engine-health');
  const yawRate = byId('yaw-rate');
  const engineHeading = byId('engine-heading');
  const slowButton = byId('slow-motion');
  const cutawayOptions = [
    [byId('part-labels'), 'showLabels'],
    [byId('show-flow'), 'showFlow'],
  ];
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
  const gearReading = byId('gear-reading');
  const driveLayout = byId('drive-layout');
  const awdBias = byId('awd-bias');
  const roadSurface = byId('road-surface');
  const weather = byId('weather');
  const timeOfDay = byId('time-of-day');
  const tirePackage = byId('tire-package');
  const tractionAssist = byId('traction-assist');
  const differential = byId('differential');
  const clutchMode = byId('clutch-mode');
  const clutchPedal = byId('clutch-pedal');
  const clutchReading = byId('clutch-reading');
  const splitGrip = byId('split-grip');
  const stabilityControl = byId('stability-control');
  const steering = byId('steering');
  const frontTire = byId('front-tire');
  const rearTire = byId('rear-tire');
  const finalDrive = byId('final-drive');
  const selectedRatio = byId('selected-ratio');
  const transmissionEdits = new Map();
  const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
  const healthNumbers = new Intl.NumberFormat(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const yawNumbers = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero',
  });
  const gaugeMax = 8000;
  const statusLabels = {
    off: 'Ignition off', starting: 'Starting', running: 'Running',
    limiting: 'Rev limiter active', stalled: 'Stalled', hot: 'Heat limiting power', failed: 'Engine failed', stress: 'High RPM stress',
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

  function reading(element, value, formatter = numbers) {
    const formatted = formatter.format(value);
    if (element.textContent !== formatted) element.textContent = formatted;
  }

  function selectEngine() {
    const config = ENGINE_CONFIGS[configuration.value];
    engine = new Engine(config);
    const [left, right] = config.banks ?? [[], []];
    bankPair.replaceChildren(...left.map((number, i) => new Option(
      (i + 1) + ' · Cylinders ' + number + ' / ' + right[i], String(i))));
    engine.tuning = tuning;
    gearbox = new Gearbox(TRANSMISSIONS[configuration.value], VEHICLE_AERODYNAMICS[configuration.value]);
    gearbox.setDrive(DRIVETRAINS[driveLayout.value]);
    applyTraction();
    for (const axle of [gearbox.front, gearbox.rear]) {
      axle.left.temperature = gearbox.splitGrip ? ROAD_SURFACES.wet.temperature : gearbox.surface.temperature;
      axle.right.temperature = gearbox.surface.temperature;
    }
    const saved = transmissionEdits.get(configuration.value);
    if (saved) {
      gearbox.ratios = [...saved.ratios];
      gearbox.finalDrive = saved.finalDrive;
    }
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
    reading(engineHealth, engine.health * 100, healthNumbers);
    engineHealth.toggleAttribute('data-worn', engine.health < 0.9995);
    engineHealth.toggleAttribute('data-failed', engine.health === 0);
    reading(yawRate, gearbox.chassis.yawRate * 180 / Math.PI, yawNumbers);
    const clutchText = 'Clutch ' + numbers.format(gearbox.engagement * 100) + '% engaged · Slip ' +
      numbers.format(Math.abs(gearbox.clutchSlip)) + ' RPM · Input ' + numbers.format(gearbox.inputRpm) + ' RPM';
    if (clutchReading.value !== clutchText) clutchReading.value = clutchText;
    showTire(frontTire, 'Front', gearbox.front);
    showTire(rearTire, 'Rear', gearbox.rear);
    let state = engine.state;
    if (state === 'running') {
      if (engine.derating < 1) state = 'hot';
      else if (engine.redlineStress >= 0.52) state = 'stress';
      else if (limiterDisplay > 0) state = 'limiting';
    }
    ignition.disabled = state === 'failed';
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
    induction.dispatchEvent(new Event('select-display'));
    preset.dispatchEvent(new Event('select-display'));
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
    const bankedView = !carView && Boolean(engine.config.banks);
    byId('bank-pair-control').hidden = !bankedView;
    canvas.parentElement.toggleAttribute('data-banked', bankedView);
    engineHeading.textContent = carView ? CAR_DESIGNS[configuration.value].name : engine.config.name + ' cutaway';
    carCanvas.setAttribute('aria-label', CAR_DESIGNS[configuration.value].name + ' on a simulated road');
  }

  viewToggle.addEventListener('click', () => {
    carView = !carView;
    viewToggle.setAttribute('aria-pressed', String(carView));
    carCanvas.hidden = !carView;
    for (const [button] of cutawayOptions) button.hidden = carView;
    canvas.hidden = carView;
    byId('stroke-legend').hidden = carView;
    byId('firing-details').hidden = carView;
    updateViewHeading();
  });

  configuration.addEventListener('change', selectEngine);
  for (const [button, option] of cutawayOptions) {
    button.addEventListener('click', () => {
      renderer[option] = !renderer[option];
      button.setAttribute('aria-pressed', String(renderer[option]));
    });
  }
  slowButton.addEventListener('click', () => {
    slowMotion = !slowMotion;
    slowButton.setAttribute('aria-pressed', String(slowMotion));
  });
  function showTire(output, axle, tire) {
    const text = axle + ' ' + numbers.format(tire.temperature) + ' °C · ' +
      tire.left.slip.toFixed(1) + '/' + tire.right.slip.toFixed(1) + ' m/s';
    if (output.value !== text) output.value = text;
  }

  function applyTraction() {
    const surface = ROAD_SURFACES[roadSurface.value];
    const conditions = WEATHER_SURFACES[weather.value];
    gearbox.surface = conditions ? {
      grip: Math.min(surface.grip, conditions.grip),
      temperature: Math.min(surface.temperature, conditions.temperature),
    } : surface;
    carRenderer.weather = weather.value;
    gearbox.tires = TIRE_PACKAGES[tirePackage.value];
    gearbox.assist = TRACTION_ASSIST[tractionAssist.value];
    gearbox.differential = DIFFERENTIALS[differential.value];
    gearbox.splitGrip = splitGrip.checked;
    gearbox.chassis.stability = stabilityControl.checked;
    gearbox.chassis.steering = steering.valueAsNumber / 100;
    const direction = gearbox.chassis.steering < 0 ? 'Left' : 'Right';
    const steeringText = gearbox.chassis.steering === 0 ? 'Center' : direction + ' ' + Math.abs(steering.valueAsNumber) + '%';
    byId('steering-value').value = steeringText;
    steering.setAttribute('aria-valuetext', steeringText);
    gearbox.manualClutch = clutchMode.value === 'manual';
    gearbox.clutchPedal = clutchPedal.valueAsNumber / 100;
    byId('clutch-control').hidden = !gearbox.manualClutch;
    const pedalText = clutchPedal.value + '%';
    byId('clutch-pedal-value').value = pedalText;
    clutchPedal.setAttribute('aria-valuetext', pedalText);
    gearbox.awdFrontShare = awdBias.valueAsNumber / 100;
    const split = awdBias.value + '%';
    byId('awd-bias-value').value = split;
    awdBias.setAttribute('aria-valuetext', split + ' front');
  }

  function updateGearRatio() {
    const drive = gearbox.finalDrive.toFixed(2);
    const layout = driveLayout.value.toUpperCase();
    const geared = gearbox.gear > 0;
    gearReading.value = geared ? String(gearbox.gear) : 'N';
    const revLimitSpeed = numbers.format(gearbox.speedAtRpm(engine.config.redline) * 3.6);
    gearRatio.textContent = geared
      ? layout + ' · Ratio ' + gearbox.ratio.toFixed(2) + ' · ' + revLimitSpeed + ' km/h at rev limit'
      : layout + ' · Neutral · Final drive ' + drive;
    byId('drive-summary').textContent = layout;
    byId('awd-bias-control').hidden = driveLayout.value !== 'awd';
    finalDrive.value = drive;
    byId('final-drive-value').value = drive;
    finalDrive.setAttribute('aria-valuetext', drive + ' to 1');
    selectedRatio.disabled = !geared;
    selectedRatio.value = geared ? gearbox.ratio.toFixed(2) : '';
  }

  function rememberRatios() {
    transmissionEdits.set(configuration.value, { ratios: [...gearbox.ratios], finalDrive: gearbox.finalDrive });
    updateGearRatio();
  }

  awdBias.addEventListener('input', applyTraction);
  steering.addEventListener('input', applyTraction);
  byId('center-steering').addEventListener('click', () => {
    steering.value = '0';
    applyTraction();
  });
  clutchPedal.addEventListener('input', applyTraction);
  clutchMode.addEventListener('change', () => {
    clutchPedal.value = '100';
    gearbox.recouple();
    applyTraction();
  });
  timeOfDay.addEventListener('change', () => { carRenderer.timeOfDay = timeOfDay.value; });
  for (const control of [weather, roadSurface, tirePackage, tractionAssist, differential, splitGrip, stabilityControl]) {
    control.addEventListener('change', applyTraction);
  }
  driveLayout.addEventListener('change', () => {
    gearbox.setDrive(DRIVETRAINS[driveLayout.value]);
    updateGearRatio();
  });
  finalDrive.addEventListener('input', () => {
    gearbox.setFinalDrive(finalDrive.valueAsNumber);
    rememberRatios();
  });
  selectedRatio.addEventListener('change', () => {
    gearbox.setGearRatio(selectedRatio.valueAsNumber);
    rememberRatios();
  });
  byId('reset-ratios').addEventListener('click', () => {
    gearbox.resetRatios();
    transmissionEdits.delete(configuration.value);
    updateGearRatio();
  });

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
      await audio.toggle(engine, configuration.value);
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
  const step = PHYSICS_CONFIG.fixedStep;
  function frame(now) {
    const elapsed = physicsDt((now - (lastFrame ?? now)) / 1000) * (slowMotion ? 0.05 : 1);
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

    if (carView) carRenderer.draw(gearbox, requestedBrake, CAR_DESIGNS[configuration.value], slowMotion ? 0.05 : 1, accumulator);
    else renderer.draw(engine, slowMotion, Number(bankPair.value), (engine.angle + engine.omega * accumulator) % CYCLE);
    audio.update(engine, configuration.value);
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
