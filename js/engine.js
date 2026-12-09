const TAU = 2 * Math.PI;
const CYCLE = 2 * TAU;
const RPM_PER_RADIAN = 60 / TAU;
const IGNITION_FLASH_SECONDS = 0.042;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const ENGINE_CONFIGS = {
  inline3: {
    name: 'Inline-3', firingOrder: [1, 2, 3], idle: 900, redline: 6600,
    inertia: 0.16, peakTorque: 144, torqueRipple: 0.16,
    curve: [[0, .39], [.22, .68], [.46, .96], [.59, 1], [.83, .90], [1, .64]],
  },
  inline4: {
    name: 'Inline-4', firingOrder: [1, 3, 4, 2], idle: 850, redline: 6900,
    inertia: 0.22, peakTorque: 205, torqueRipple: 0.12,
    curve: [[0, .40], [.21, .63], [.48, .93], [.64, 1], [.86, .90], [1, .67]],
  },
  flat4: {
    name: 'Flat-4 boxer', firingOrder: [1, 3, 2, 4], idle: 820, redline: 7000,
    inertia: 0.24, peakTorque: 225, torqueRipple: 0.11, resonanceHz: 105,
    curve: [[0, .38], [.20, .62], [.46, .90], [.61, 1], [.85, .91], [1, .67]],
    banks: [[1, 3], [2, 4]], bankDegrees: 180,
    crankName: 'Boxer crankshaft', crankNote: 'Opposing pistons · Separate pins',
  },
  inline5: {
    name: 'Inline-5', firingOrder: [1, 2, 4, 5, 3], idle: 810, redline: 7100,
    inertia: 0.27, peakTorque: 280, torqueRipple: 0.10, resonanceHz: 145,
    curve: [[0, .43], [.21, .65], [.45, .94], [.58, 1], [.85, .91], [1, .67]],
  },
  inline6: {
    name: 'Inline-6', firingOrder: [1, 5, 3, 6, 2, 4], idle: 750, redline: 7200,
    inertia: 0.32, peakTorque: 320, torqueRipple: 0.08,
    curve: [[0, .42], [.20, .66], [.45, .91], [.60, 1], [.86, .92], [1, .68]],
  },
  v6: {
    name: '60° V6', firingOrder: [1, 2, 3, 4, 5, 6], idle: 760, redline: 6800,
    inertia: 0.31, peakTorque: 350, torqueRipple: 0.09, resonanceHz: 128,
    curve: [[0, .44], [.20, .70], [.43, .95], [.60, 1], [.84, .91], [1, .66]],
    banks: [[2, 4, 6], [1, 3, 5]], bankDegrees: 60,
    crankName: 'Even-fire crankshaft', crankNote: 'Three pairs · Split crankpins',
  },
  v8: {
    name: '90° cross-plane V8', firingOrder: [1, 8, 7, 2, 6, 5, 4, 3], idle: 700, redline: 6500,
    inertia: 0.43, peakTorque: 540, torqueRipple: 0.06,
    curve: [[0, .48], [.18, .73], [.40, .95], [.53, 1], [.81, .95], [1, .65]],
    banks: [[1, 3, 5, 7], [2, 4, 6, 8]], bankDegrees: 90, sharedPins: true,
    crankName: 'Cross-plane crankshaft', crankNote: 'Four shared crankpins · 90° apart',
  },
};
const AMBIENT_TEMPERATURE = 22;
// Time is in seconds, inertia in kg·m², and torque in N·m.
const PHYSICS_CONFIG = {
  maxDt: 0.05,
  fixedStep: 1 / 480,
  engines: ENGINE_CONFIGS,
  transmissions: {
    inline3: { ratios: [0, 3.73, 2.05, 1.32, 0.97, 0.76], finalDrive: 4.24, shiftTime: 0.24 },
    inline4: { ratios: [0, 3.54, 2.13, 1.48, 1.12, 0.91, 0.74], finalDrive: 3.9, shiftTime: 0.20 },
    flat4: { ratios: [0, 3.64, 2.38, 1.76, 1.35, 1.06, 0.82], finalDrive: 4.10, shiftTime: 0.21 },
    inline5: { ratios: [0, 3.69, 2.15, 1.52, 1.12, 0.90, 0.74], finalDrive: 3.82, shiftTime: 0.19 },
    inline6: { ratios: [0, 4.06, 2.40, 1.65, 1.24, 1, 0.84, 0.69], finalDrive: 3.46, shiftTime: 0.16 },
    v6: { ratios: [0, 4.21, 2.64, 1.80, 1.38, 1, 0.78, 0.64], finalDrive: 3.56, shiftTime: 0.18 },
    v8: { ratios: [0, 4.56, 2.97, 2.08, 1.69, 1.27, 1, 0.85, 0.65], finalDrive: 3.25, shiftTime: 0.18 },
  },
  idle: { air: 0.15, gain: 0.85, maxAir: 0.37 },
  limiter: { hysteresisRpm: 170, maxRpmFactor: 3 },
  stall: { freeIdleFraction: 0.38, loadedIdleFraction: 0.54, manualIdleFraction: 0.64, engagement: 0.2, maxThrottle: 0.12, delay: 0.06 },
  engineBraking: { constant: 0.037, linear: 0.025, quadratic: 0.000035, pumpingBase: 0.020, pumpingRpm: 0.185 },
  clutch: { bite: 0.14, full: 0.81, manualEngage: 0.045, quickEngage: 0.012, release: 0.022, automatic: 0.12, capacity: 1.55, minSolveDt: 1e-6 },
  gearing: { minFinalDrive: 2.5, maxFinalDrive: 5, minRatio: 0.5, maxRatio: 5.5, maxRoadSpeed: 250 },
  traction: {
    drivetrains: {
      fwd: { efficiency: 0.95, frontShare: 1 },
      rwd: { efficiency: 0.93, frontShare: 0 },
      awd: { efficiency: 0.87, frontShare: 0.5 },
    },
    differentials: {
      open: { bias: 1, lock: 0, gripMismatch: 0.86, spinReserve: 1.38 },
      lsd: { bias: 3, lock: 0.76, preload: 0.78, pressureRange: 0.45, lockTime: 0.19 },
    },
    weather: { rain: { grip: 0.58, temperature: 17 }, snow: { grip: 0.28, temperature: -4 } },
    surfaces: {
      dry: { grip: 1, temperature: 26 },
      cold: { grip: 0.88, temperature: 9 },
      dusty: { grip: 0.70, temperature: 23 },
      smooth: { grip: 0.78, temperature: 24 },
      wet: { grip: 0.58, temperature: 17 },
    },
    compounds: {
      touring: { width: 195, grip: 0.91, thermalMass: 0.84 },
      street: { width: 225, grip: 1.03, thermalMass: 1 },
      sport: { width: 265, grip: 1.16, thermalMass: 1.24 },
    },
    assist: { off: 0, sport: 0.52, on: 1 },
    tire: {
      peakRatio: 0.13, peakAngle: 0.105, slideGrip: 0.75, maxSlip: 25, minSlipSpeedReference: 4.5,
      spinUp: 0.12, spinDown: 0.080, heatCapacity: 245, cooling: 0.13, maxTemperature: 230,
    },
    smoke: {
      minTemperature: 70, temperatureRange: 65, minSlipSpeed: 1.4, slipSpeedRange: 7,
      fullPowerWatts: 8000, maxPuffsPerSecond: 45, lifetime: 1.28, maxPuffsPerTire: 60,
    },
  },
  thermal: {
    thermostat: 86, derateAt: 108, fullDerateAt: 143, maxPowerLoss: 0.45, damageAt: 118, maxTemperature: 350,
    damageRange: 42, heatStressTime: 10, heatStressRecovery: 22, thermalDamageRate: 0.055,
    overRevDamageRate: 0.85,
    redlineStressTime: 8, redlineRecoveryTime: 4, redlineWear: 0.014,
  },
};

const finiteOr = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const physicsDt = (value) => clamp(finiteOr(value), 0, PHYSICS_CONFIG.maxDt);
const unitInput = (value) => clamp(finiteOr(value), 0, 1);
const TUNING_PRESETS = {
  stock: { induction: 'na', targetBoost: 0, response: 50, sport: false },
  sport: { induction: 'na', targetBoost: 0, response: 82, sport: true },
  turbo: { induction: 'turbo', targetBoost: 65, response: 65, sport: false },
  supercharged: { induction: 'supercharged', targetBoost: 45, response: 75, sport: false },
};

// The curve stores the fraction of peak torque at each fraction of redline.
function torqueFactor(curve, speed) {
  for (let i = 1; i < curve.length; i++) {
    const [endSpeed, end] = curve[i];
    if (speed <= endSpeed) {
      const [startSpeed, start] = curve[i - 1];
      return start + (end - start) * (speed - startSpeed) / (endSpeed - startSpeed);
    }
  }
  return curve[curve.length - 1][1];
}

class Engine {
  constructor(config = PHYSICS_CONFIG.engines.inline4) {
    this.config = config;
    const { firingOrder } = config;
    this.cylinders = [];
    firingOrder.forEach((number, index) => {
      this.cylinders[number - 1] = { number, fireAngle: index * CYCLE / firingOrder.length, flash: 0 };
    });
    this.ignition = false;
    this.state = 'off';
    this.limiting = false;
    this.starterTime = 0;
    this.stallTime = 0;
    this.angle = 0;
    this.omega = 0;
    this.air = 0;
    this.combustion = 0;
    this.torque = 0;
    this.temperature = AMBIENT_TEMPERATURE;
    this.heatStress = 0;
    this.tuning = TUNING_PRESETS.stock;
    this.boost = 0;
    this.health = 1;
    this.redlineStress = 0;
    this.lastThrottle = 0;
    this.tipIn = 0;
  }

  get rpm() { return this.omega * RPM_PER_RADIAN; }
  get derating() {
    const { derateAt, fullDerateAt, maxPowerLoss } = PHYSICS_CONFIG.thermal;
    return 1 - maxPowerLoss * clamp((this.temperature - derateAt) / (fullDerateAt - derateAt), 0, 1);
  }
  get horsepower() { return this.torque * this.omega / 745.7; }

  cyclePhase(cylinder, angle = this.angle) {
    const phase = angle - cylinder.fireAngle;
    return phase < 0 ? phase + CYCLE : phase;
  }

  toggleIgnition() {
    if (!this.health) return;
    this.ignition = !this.ignition;
    this.limiting = false;
    this.starterTime = 0;
    this.stallTime = 0;
    this.state = this.ignition ? 'starting' : 'off';
  }

  step(dt, throttle, brake, gearbox) {
    dt = physicsDt(dt);
    if (!dt) return;
    throttle = unitInput(throttle);
    brake = unitInput(brake);
    const maxOmega = this.config.redline * PHYSICS_CONFIG.limiter.maxRpmFactor / RPM_PER_RADIAN;
    this.omega = clamp(finiteOr(this.omega), 0, maxOmega);
    if (!(this.angle >= 0 && this.angle < CYCLE)) {
      this.angle = (finiteOr(this.angle) % CYCLE + CYCLE) % CYCLE;
    }
    this.temperature = clamp(finiteOr(this.temperature, AMBIENT_TEMPERATURE),
      AMBIENT_TEMPERATURE, PHYSICS_CONFIG.thermal.maxTemperature);

    // Preserve the fixed solver step when stepping a slower caller or recovering from a pause.
    const moving = this.ignition || this.omega > 0 || gearbox.speed > 0;
    const steps = moving ? Math.ceil(dt / PHYSICS_CONFIG.fixedStep) : 1;
    for (let i = 0; i < steps; i++) this.integrate(dt / steps, throttle, brake, gearbox, maxOmega);
  }

  integrate(dt, throttle, brake, gearbox, maxOmega) {
    const pedal = brake > 0 ? 0 : throttle;
    throttle = pedal * unitInput(gearbox.throttleScale);
    const { idle, redline, peakTorque, inertia, torqueRipple, curve } = this.config;
    const rpm = this.rpm;
    const idleSettings = PHYSICS_CONFIG.idle;
    const idleAir = clamp(idleSettings.air + (idle - rpm) / idle * idleSettings.gain, 0, idleSettings.maxAir);
    // Rapid tip-in briefly outruns fuel delivery at low RPM.
    const opening = Math.max(0, pedal - this.lastThrottle);
    this.tipIn = clamp(this.tipIn * Math.exp(-dt / 0.085) + opening, 0, 1);
    this.lastThrottle = pedal;
    const airTarget = this.ignition ? idleAir + throttle * (1 - idleAir) : 0;
    const { induction, sport } = this.tuning;
    const targetBoost = clamp(finiteOr(this.tuning.targetBoost), 0, 100);
    const response = clamp(finiteOr(this.tuning.response, 50), 0, 100);
    const responseTime = 0.23 - response * 0.0018;
    this.air += (airTarget - this.air) * (1 - Math.exp(-dt / responseTime));

    if (this.state === 'starting') {
      this.starterTime += dt;
      if (rpm >= idle * 0.72) this.state = 'running';
      else if (this.starterTime > 1.8) this.stall();
    }
    const stall = PHYSICS_CONFIG.stall;
    const loadedIdle = gearbox.gear > 0 && gearbox.engagement > stall.engagement && pedal <= stall.maxThrottle;
    let stallFraction = stall.freeIdleFraction;
    if (loadedIdle) stallFraction = gearbox.manualClutch ? stall.manualIdleFraction : stall.loadedIdleFraction;
    const stallRpm = idle * stallFraction;
    this.stallTime = this.state === 'running' && rpm < stallRpm ? this.stallTime + dt : 0;
    if (this.stallTime >= stall.delay) this.stall();
    if (this.state === 'running') {
      // Hysteresis gives the fuel-cut limiter room to recover before re-firing.
      this.limiting = rpm >= (this.limiting ? redline - PHYSICS_CONFIG.limiter.hysteresisRpm : redline);
    }

    const firing = this.state === 'running' && !this.limiting;
    let requestedBoost = 0;
    if (this.state === 'running') {
      if (induction === 'turbo') requestedBoost = targetBoost * throttle * clamp((rpm - 1450) / 2100, 0, 1);
      if (induction === 'supercharged') requestedBoost = targetBoost * throttle * clamp(rpm / 1800, 0, 1);
    }
    const boostResponse = induction === 'turbo' && requestedBoost > this.boost ? 0.62 : 0.14;
    this.boost += (requestedBoost - this.boost) * (1 - Math.exp(-dt / boostResponse));
    const boostGain = this.boost / 135;
    const sportGain = sport ? 0.09 * clamp(rpm / redline, 0, 1) : 0;
    const tipInLoss = 0.62 * this.tipIn * clamp(1 - (rpm - idle) / 2600, 0, 1);
    const output = (1 - tipInLoss) * this.derating * (0.5 + 0.5 * this.health);
    const generated = firing ? this.air * peakTorque * torqueFactor(curve, rpm / redline) *
      (1 + boostGain + sportGain) * output : 0;
    const starter = this.state === 'starting' ? peakTorque * 0.34 : 0;
    const blowerLoss = induction === 'supercharged' ? this.boost * 0.12 : 0;
    const pumping = peakTorque * (0.020 + 0.185 * clamp(rpm / redline, 0, 1.25)) * (1 - this.air) ** 2;
    const friction = peakTorque * 0.037 + 0.025 * this.omega + 0.000035 * this.omega ** 2 + blowerLoss + pumping;
    const pulse = 1 + torqueRipple * Math.cos(this.angle * this.cylinders.length / 2 - 1);
    const previousOmega = this.omega;
    // Net torque divided by inertia gives angular acceleration in rad/s².
    const engineTorque = starter + generated * pulse - friction;
    const clutchTorque = gearbox.step(dt, this, engineTorque, pedal, brake);
    const netTorque = engineTorque - finiteOr(clutchTorque);
    this.omega = clamp(finiteOr(this.omega + dt * netTorque / inertia), 0, maxOmega);
    const advance = dt * (previousOmega + this.omega) / 2;
    for (const cylinder of this.cylinders) {
      cylinder.flash = Math.max(0, cylinder.flash - dt);
      const untilFire = CYCLE - this.cyclePhase(cylinder);
      if (firing && untilFire <= advance) cylinder.flash = IGNITION_FLASH_SECONDS;
    }
    this.angle = (this.angle + advance) % CYCLE;
    this.combustion = firing ? this.air : 0;
    const shaftTorque = this.omega > 1 ? generated - friction : 0;
    this.torque += (shaftTorque - this.torque) * (1 - Math.exp(-dt / 0.11));
    this.updateTemperature(dt, generated / peakTorque, rpm / redline, gearbox.speed, pedal);
  }

  updateTemperature(dt, load, rpmFraction, speed, pedal) {
    const model = PHYSICS_CONFIG.thermal;
    const running = this.state === 'running';
    // Fuel cut prevents runaway RPM, but repeatedly leaning on the limiter still
    // stresses the engine. Ramp wear in only after sustained high-RPM demand.
    const demand = running ? clamp((rpmFraction - 0.92) / 0.06, 0, 1) *
      clamp((pedal - 0.8) / 0.2, 0, 1) : 0;
    const timeConstant = demand > this.redlineStress ? model.redlineStressTime : model.redlineRecoveryTime;
    this.redlineStress += (demand - this.redlineStress) * (1 - Math.exp(-dt / timeConstant));
    const redlineWear = model.redlineWear * demand * clamp((this.redlineStress - 0.52) / 0.48, 0, 1) ** 2;
    const heat = running ? 0.62 + load * (2.5 + 3.8 * rpmFraction ** 2) + 3.5 * rpmFraction ** 3 : 0;
    const convection = 0.003 * (this.temperature - AMBIENT_TEMPERATURE);
    const radiator = Math.max(0, this.temperature - model.thermostat) * (0.093 + 0.0024 * speed);
    this.temperature = clamp(this.temperature + dt * (heat - convection - radiator), AMBIENT_TEMPERATURE, model.maxTemperature);

    // Coolant can spike before internal parts heat up, and those parts cool more slowly.
    const overheat = clamp((this.temperature - model.damageAt) / model.damageRange, 0, 1.5);
    const heatTime = overheat > this.heatStress ? model.heatStressTime : model.heatStressRecovery;
    this.heatStress += (overheat - this.heatStress) * (1 - Math.exp(-dt / heatTime));
    const mechanicalDemand = clamp(0.22 + 0.5 * load + 0.55 * rpmFraction, 0, 1);
    const thermalWear = running
      ? model.thermalDamageRate * this.heatStress ** 2 * mechanicalDemand
      : 0;
    const overRev = Math.max(0, rpmFraction - 1.055);
    this.health = Math.max(0, this.health - dt *
      (thermalWear + overRev ** 2 * model.overRevDamageRate + redlineWear));
    if (!this.health) {
      this.ignition = false;
      this.limiting = false;
      this.state = 'failed';
    }
  }

  stall() {
    this.ignition = false;
    this.limiting = false;
    this.state = 'stalled';
  }
}
