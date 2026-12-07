const ROAD_SURFACES = {
  dry: { grip: 1, temperature: 26 },
  cold: { grip: 0.88, temperature: 9 },
  dusty: { grip: 0.70, temperature: 23 },
  smooth: { grip: 0.78, temperature: 24 },
};
const TIRE_PACKAGES = {
  touring: { width: 195, grip: 0.91, thermalMass: 0.84 },
  street: { width: 225, grip: 1.03, thermalMass: 1 },
  sport: { width: 265, grip: 1.16, thermalMass: 1.24 },
};
const TRACTION_ASSIST = { off: 0, sport: 0.52, on: 1 };
const TIRE_MODEL = {
  peakSlip: 0.55, slideSlip: 8, slideGrip: 0.76, maxSlip: 22,
  spinUp: 0.12, spinDown: 0.080, heatCapacity: 245, cooling: 0.13,
  smokeTemperature: 70, smokeSlip: 1.4, smokeWatts: 8000, maxPuffsPerSecond: 45,
  puffLifetime: 1.28, maxPuffsPerAxle: 60,
};

class TireAxle {
  slip = 0; // tread speed above road speed (m/s)
  spinDistance = 0; // cumulative extra tread travel (m)
  temperature = ROAD_SURFACES.dry.temperature;
  smoke = [];
  emission = 0;
  puffIndex = 0;

  step(dt, requestedForce, load, surface, tire, assist, speed, time, distance) {
    const model = TIRE_MODEL;
    const warmGrip = 1 + 0.045 * clamp((this.temperature - 25) / 40, -1, 1) -
      0.10 * clamp((this.temperature - 108) / 75, 0, 1);
    const widthGrip = 1 + 0.18 * (tire.width / 225 - 1);
    const peak = load * surface.grip * tire.grip * widthGrip * warmGrip;
    const sliding = clamp((this.slip - model.peakSlip) / (model.slideSlip - model.peakSlip), 0, 1);
    const limit = peak * (1 - (1 - model.slideGrip) * sliding);

    // Traction control also applies a simulated brake to a spinning driven axle.
    const positiveForce = Math.max(0, requestedForce);
    const excess = Math.max(0, positiveForce - peak);
    const intervention = assist * (excess * 0.90 + Math.max(0, this.slip - 0.24) * 880);
    const demand = Math.max(0, positiveForce - intervention);
    const contact = Math.min(demand, limit);
    const targetSlip = clamp((demand - limit) / Math.max(1, peak) * 14, 0, model.maxSlip);
    const response = targetSlip > this.slip ? model.spinUp : model.spinDown;
    this.slip += (targetSlip - this.slip) * (1 - Math.exp(-dt / response));
    if (this.slip < 0.001) this.slip = 0;
    this.spinDistance += this.slip * dt;

    const slipPower = positiveForce > 0 ? contact * this.slip : 0;
    const cooling = (model.cooling + speed * 0.003) * (this.temperature - surface.temperature);
    this.temperature = clamp(this.temperature +
      dt * (slipPower / (model.heatCapacity * tire.thermalMass) - cooling),
    Math.min(this.temperature, surface.temperature), 230);
    this.updateSmoke(dt, time, distance, slipPower);
    return requestedForce < 0 ? Math.max(requestedForce, -peak) : contact;
  }

  updateSmoke(dt, time, distance, power) {
    const model = TIRE_MODEL;
    while (this.smoke.length && time - this.smoke[0].time >= model.puffLifetime) this.smoke.shift();
    const heat = clamp((this.temperature - model.smokeTemperature) / 65, 0, 1);
    const slip = clamp((this.slip - model.smokeSlip) / 7, 0, 1);
    const energy = clamp(power / model.smokeWatts, 0, 1);
    const density = heat * slip * energy;
    if (!density) {
      this.emission = 0;
      return;
    }
    this.emission += dt * density * model.maxPuffsPerSecond;
    while (this.emission >= 1) {
      this.emission -= 1;
      if (this.smoke.length < model.maxPuffsPerAxle) {
        this.smoke.push({ time, distance, density, index: this.puffIndex++ });
      }
    }
  }
}
