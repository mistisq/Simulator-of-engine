const {
  surfaces: ROAD_SURFACES, compounds: TIRE_PACKAGES, assist: TRACTION_ASSIST,
  tire: TIRE_MODEL, smoke: TIRE_SMOKE,
} = PHYSICS_CONFIG.traction;

// Smooth grip peak and a lower sliding plateau for high slip ratios or angles.
function gripCurve(normalizedSlip) {
  if (normalizedSlip <= 1) return 1 - (1 - normalizedSlip) ** 2;
  const excess = (normalizedSlip - 1) ** 2;
  return 1 - (1 - TIRE_MODEL.slideGrip) * excess / (1 + excess);
}

class Tire {
  slip = 0; // tread speed above road speed (m/s)
  spinDistance = 0; // cumulative extra tread travel (m)
  temperature = ROAD_SURFACES.dry.temperature;
  smoke = [];
  emission = 0;
  puffIndex = 0;

  grip = 0;
  longitudinal = 0;
  lateral = 0;

  prepare(load, surface, compound, speed, angle) {
    const warmGrip = 1 + 0.045 * clamp((this.temperature - 25) / 40, -1, 1) -
      0.10 * clamp((this.temperature - 108) / 75, 0, 1);
    const widthGrip = 1 + 0.18 * (compound.width / 225 - 1);
    this.slipReference = Math.max(TIRE_MODEL.minSlipSpeedReference, speed);
    const ratio = this.slip / this.slipReference;
    const slide = gripCurve(Math.max(1, ratio / TIRE_MODEL.peakRatio));
    const peak = load * surface.grip * compound.grip * widthGrip;
    const sideRatio = Math.sign(angle) * gripCurve(Math.abs(angle) / TIRE_MODEL.peakAngle) * 0.94;
    this.lateral = peak * warmGrip * sideRatio * slide;
    // Reserve part of the grip for turning before applying engine or braking force.
    this.grip = peak * warmGrip * Math.sqrt(1 - sideRatio ** 2);
    this.angle = angle;
    this.slide = slide;
  }

  step(dt, requestedForce, surface, compound, assist, speed, time, distance) {
    const model = TIRE_MODEL;
    const positiveForce = Math.max(0, requestedForce);
    const excess = Math.max(0, positiveForce - this.grip);
    const intervention = assist * (excess * 0.90 + Math.max(0, this.slip - 0.24) * 470);
    const demand = Math.max(0, positiveForce - intervention);
    const limit = this.grip * this.slide;
    const contact = Math.min(demand, limit);
    const peakSpeed = model.peakRatio * this.slipReference;
    const utilization = clamp(demand / Math.max(1, limit), 0, 1);
    const rollingSlip = peakSpeed * (1 - Math.sqrt(1 - utilization));
    const excessSlip = Math.max(0, demand - limit) / Math.max(1, this.grip) *
      (8 + Math.min(speed * 0.65, 8));
    const targetSlip = Math.min(model.maxSlip, rollingSlip + excessSlip);
    const response = targetSlip > this.slip ? model.spinUp : model.spinDown;
    this.slip += (targetSlip - this.slip) * (1 - Math.exp(-dt / response));
    if (this.slip < 0.001) this.slip = 0;
    this.spinDistance += this.slip * dt;

    // A free-rolling tire may have residual slip or cornering heat, but no drive power.
    const slipPower = contact * Math.max(0, this.slip - peakSpeed * 0.45);
    const corneringPower = Math.abs(this.lateral * this.angle) * speed;
    const cooling = (model.cooling + speed * 0.003) * (this.temperature - surface.temperature);
    this.temperature = clamp(this.temperature +
      dt * ((slipPower + corneringPower) / (model.heatCapacity * compound.thermalMass) - cooling),
      Math.min(this.temperature, surface.temperature), model.maxTemperature);
    this.updateSmoke(dt, time, distance, slipPower);
    this.longitudinal = requestedForce < 0 ? Math.max(requestedForce, -limit) : contact;
  }

  updateSmoke(dt, time, distance, driveSlipPower) {
    const smoke = TIRE_SMOKE;
    while (this.smoke.length && time - this.smoke[0].time >= smoke.lifetime) this.smoke.shift();
    const threshold = Math.max(smoke.minSlipSpeed, TIRE_MODEL.peakRatio * this.slipReference);
    if (!(driveSlipPower > 0 && this.temperature > smoke.minTemperature && this.slip > threshold)) {
      this.emission = 0;
      return;
    }

    const heat = clamp((this.temperature - smoke.minTemperature) / smoke.temperatureRange, 0, 1);
    const slip = clamp((this.slip - threshold) / smoke.slipSpeedRange, 0, 1);
    const energy = clamp(driveSlipPower / smoke.fullPowerWatts, 0, 1);
    const density = heat * slip * energy;
    this.emission += dt * density * smoke.maxPuffsPerSecond;
    while (this.emission >= 1) {
      this.emission -= 1;
      if (this.smoke.length < smoke.maxPuffsPerTire) {
        this.smoke.push({ time, distance, density, index: this.puffIndex++ });
      }
    }
  }
}
