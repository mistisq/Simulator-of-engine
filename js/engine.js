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
const ENGINE_THERMALS = {
  thermostat: 86, derateAt: 108, fullDerateAt: 143, damageAt: 123,
  thermalDamageRate: 0.105, overRevDamageRate: 0.85,
  redlineStressTime: 8, redlineRecoveryTime: 4, redlineWear: 0.014,
};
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
  constructor(config) {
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
    this.angle = 0;
    this.omega = 0;
    this.air = 0;
    this.combustion = 0;
    this.torque = 0;
    this.temperature = AMBIENT_TEMPERATURE;
    this.tuning = TUNING_PRESETS.stock;
    this.boost = 0;
    this.health = 1;
    this.redlineStress = 0;
    this.lastThrottle = 0;
    this.tipIn = 0;
  }

  get rpm() { return this.omega * RPM_PER_RADIAN; }
  get derating() {
    const { derateAt, fullDerateAt } = ENGINE_THERMALS;
    return 1 - 0.45 * clamp((this.temperature - derateAt) / (fullDerateAt - derateAt), 0, 1);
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
    this.state = this.ignition ? 'starting' : 'off';
  }

  step(dt, throttle, brake, gearbox) {
    const pedal = brake > 0 ? 0 : throttle;
    throttle = pedal * gearbox.throttleScale;
    const { idle, redline, peakTorque, inertia, torqueRipple, curve } = this.config;
    const rpm = this.rpm;
    const idleAir = clamp(0.15 + (idle - rpm) / idle * 0.85, 0, 0.37);
    // Rapid tip-in briefly outruns fuel delivery at low RPM.
    const opening = Math.max(0, pedal - this.lastThrottle);
    this.tipIn = clamp(this.tipIn * Math.exp(-dt / 0.085) + opening, 0, 1);
    this.lastThrottle = pedal;
    const airTarget = this.ignition ? idleAir + throttle * (1 - idleAir) : 0;
    const { induction, targetBoost, response, sport } = this.tuning;
    const responseTime = 0.23 - response * 0.0018;
    this.air += (airTarget - this.air) * (1 - Math.exp(-dt / responseTime));

    if (this.state === 'starting') {
      this.starterTime += dt;
      if (rpm >= idle * 0.72) this.state = 'running';
      else if (this.starterTime > 1.8) this.stall();
    }
    if (this.state === 'running' && rpm < idle * (gearbox.engagement > 0.2 ? 0.49 : 0.38)) this.stall();
    if (this.state === 'running') {
      // Hysteresis gives the fuel-cut limiter room to recover before re-firing.
      this.limiting = rpm >= (this.limiting ? redline - 170 : redline);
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
    const netTorque = engineTorque - clutchTorque;
    this.omega = Math.max(0, this.omega + dt * netTorque / inertia);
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
    const model = ENGINE_THERMALS;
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
    this.temperature = Math.max(AMBIENT_TEMPERATURE, this.temperature + dt * (heat - convection - radiator));

    const overheat = running ? clamp((this.temperature - model.damageAt) / 35, 0, 1.5) : 0;
    const overRev = Math.max(0, rpmFraction - 1.055);
    this.health = Math.max(0, this.health - dt *
      (overheat ** 2 * model.thermalDamageRate + overRev ** 2 * model.overRevDamageRate + redlineWear));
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
