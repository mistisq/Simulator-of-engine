const TAU = 2 * Math.PI;
const CYCLE = 2 * TAU;
const RPM_PER_RADIAN = 60 / TAU;
const IGNITION_FLASH_SECONDS = 0.042;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const ENGINE_CONFIGS = {
  inline3: {
    name: 'Inline-3', firingOrder: [1, 2, 3], idle: 900, redline: 6600,
    inertia: 0.16, peakTorque: 144, torqueRipple: 0.16,
  },
  inline4: {
    name: 'Inline-4', firingOrder: [1, 3, 4, 2], idle: 850, redline: 6900,
    inertia: 0.22, peakTorque: 205, torqueRipple: 0.12,
  },
  inline6: {
    name: 'Inline-6', firingOrder: [1, 5, 3, 6, 2, 4], idle: 750, redline: 7200,
    inertia: 0.32, peakTorque: 320, torqueRipple: 0.08,
  },
  v8: {
    name: '90° cross-plane V8', firingOrder: [1, 8, 7, 2, 6, 5, 4, 3], idle: 700, redline: 6500,
    inertia: 0.43, peakTorque: 540, torqueRipple: 0.06,
    banks: [[1, 3, 5, 7], [2, 4, 6, 8]],
  },
};
const AMBIENT_TEMPERATURE = 22;
const TUNING_PRESETS = {
  stock: { induction: 'na', targetBoost: 0, response: 50, sport: false },
  sport: { induction: 'na', targetBoost: 0, response: 82, sport: true },
  turbo: { induction: 'turbo', targetBoost: 65, response: 65, sport: false },
  supercharged: { induction: 'supercharged', targetBoost: 45, response: 75, sport: false },
};

// Typical normalized full-throttle torque for a naturally aspirated engine.
const TORQUE_CURVE = [[0, 0.42], [0.15, 0.66], [0.36, 0.89], [0.57, 1], [0.8, 0.89], [1.05, 0.65]];
function torqueFactor(speed) {
  for (let i = 1; i < TORQUE_CURVE.length; i++) {
    const [endSpeed, end] = TORQUE_CURVE[i];
    if (speed <= endSpeed) {
      const [startSpeed, start] = TORQUE_CURVE[i - 1];
      return start + (end - start) * (speed - startSpeed) / (endSpeed - startSpeed);
    }
  }
  return TORQUE_CURVE[TORQUE_CURVE.length - 1][1];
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
  }

  get rpm() { return this.omega * RPM_PER_RADIAN; }
  get horsepower() { return this.torque * this.omega / 745.7; }

  cyclePhase(cylinder, angle = this.angle) {
    const phase = angle - cylinder.fireAngle;
    return phase < 0 ? phase + CYCLE : phase;
  }

  toggleIgnition() {
    this.ignition = !this.ignition;
    this.limiting = false;
    this.starterTime = 0;
    this.state = this.ignition ? 'starting' : 'off';
  }

  step(dt, throttle, brake, gearbox) {
    throttle = brake > 0 ? 0 : throttle * gearbox.throttleScale;
    const { idle, redline, peakTorque, inertia, torqueRipple } = this.config;
    const rpm = this.rpm;
    const idleAir = clamp(0.12 + (idle - rpm) / idle * 0.62, 0, 0.32);
    const airTarget = this.ignition ? idleAir + throttle * (1 - idleAir) : 0;
    const { induction, targetBoost, response, sport } = this.tuning;
    const responseTime = 0.23 - response * 0.0018;
    this.air += (airTarget - this.air) * (1 - Math.exp(-dt / responseTime));

    if (this.state === 'starting') {
      this.starterTime += dt;
      if (rpm >= idle * 0.72) this.state = 'running';
      else if (this.starterTime > 1.8) this.stall();
    }
    if (this.state === 'running' && rpm < idle * 0.38) this.stall();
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
    const generated = firing ? this.air * peakTorque * torqueFactor(rpm / redline) * (1 + boostGain + sportGain) : 0;
    const starter = this.state === 'starting' ? peakTorque * 0.34 : 0;
    const blowerLoss = induction === 'supercharged' ? this.boost * 0.12 : 0;
    const friction = peakTorque * 0.046 + 0.025 * this.omega + 0.000035 * this.omega ** 2 + blowerLoss;
    const pulse = 1 + torqueRipple * Math.cos(this.angle * this.cylinders.length / 2 - 1);
    const previousOmega = this.omega;
    // Net torque divided by inertia gives angular acceleration in rad/s².
    const engineTorque = starter + generated * pulse - friction;
    const clutchTorque = gearbox.step(dt, this, engineTorque, throttle, brake);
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
    this.torque += (Math.max(0, generated - friction) - this.torque) * (1 - Math.exp(-dt / 0.11));

    // The thermostat gradually opens above 86 °C. Road speed increases radiator airflow.
    const heat = (firing ? 0.9 + 2.8 * generated / peakTorque : 0) + 0.55 * rpm / redline;
    const passiveCooling = 0.003 * (this.temperature - AMBIENT_TEMPERATURE);
    const radiatorCooling = Math.max(0, this.temperature - 86) * (0.12 + 0.006 * gearbox.speed);
    this.temperature = Math.max(AMBIENT_TEMPERATURE, this.temperature + dt * (heat - passiveCooling - radiatorCooling));
  }

  stall() {
    this.ignition = false;
    this.limiting = false;
    this.state = 'stalled';
  }
}
