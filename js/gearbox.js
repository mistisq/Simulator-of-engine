const GEAR_RATIOS = [0, 3.54, 2.13, 1.36, 1.03, 0.81];
const FINAL_DRIVE_RATIO = 3.9;
const WHEEL_RADIUS = 0.31; // m
const VEHICLE_MASS = 1320; // kg

class Gearbox {
  gear = 0;
  speed = 0; // m/s
  engagement = 0;

  shift(gear) {
    if (gear === this.gear) return;
    this.gear = gear;
    this.engagement = 0;
  }

  step(dt, engine, throttle) {
    const ratio = GEAR_RATIOS[this.gear] * FINAL_DRIVE_RATIO;
    let clutchTorque = 0;
    if (ratio && engine.state === 'running') {
      const { idle, peakTorque } = engine.config;
      const aboveIdle = clamp((engine.rpm / idle - 0.72) / 0.65, 0, 1);
      const launch = clamp(Math.max(throttle * 3, this.speed / 5), 0, 1);
      const target = aboveIdle * launch;
      this.engagement += (target - this.engagement) * (1 - Math.exp(-dt / 0.17));
      const gearboxInputSpeed = this.speed / WHEEL_RADIUS * ratio;
      const slip = engine.omega - gearboxInputSpeed;
      const clutchCapacity = peakTorque * 1.03;
      clutchTorque = this.engagement * clamp(2.4 * slip, -clutchCapacity, clutchCapacity);
    } else {
      this.engagement = 0;
    }

    // Clutch torque accelerates the car or back-drives the engine when coasting in gear.
    const wheelForce = clutchTorque * ratio / WHEEL_RADIUS;
    const resistance = 155 + 0.41 * this.speed ** 2;
    this.speed = Math.max(0, this.speed + dt * (wheelForce - resistance) / VEHICLE_MASS);
    return clutchTorque;
  }
}
