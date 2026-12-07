const TRANSMISSIONS = {
  inline3: { ratios: [0, 3.73, 2.05, 1.32, 0.97, 0.76], finalDrive: 4.24, shiftTime: 0.24 },
  inline4: { ratios: [0, 3.54, 2.13, 1.48, 1.12, 0.91, 0.74], finalDrive: 3.9, shiftTime: 0.20 },
  inline6: { ratios: [0, 4.06, 2.40, 1.65, 1.24, 1, 0.84, 0.69], finalDrive: 3.46, shiftTime: 0.16 },
  v8: { ratios: [0, 4.56, 2.97, 2.08, 1.69, 1.27, 1, 0.85, 0.65], finalDrive: 3.25, shiftTime: 0.18 },
};
// Representative drag coefficients and frontal areas (m²) for each illustrated car.
const VEHICLE_AERODYNAMICS = {
  inline3: { cd: 0.34, area: 2.15 },
  inline4: { cd: 0.28, area: 2.24 },
  inline6: { cd: 0.26, area: 2.19 },
  v8: { cd: 0.32, area: 2.30 },
};
const AIR_DENSITY = 1.225; // kg/m³
const WHEEL_RADIUS = 0.31; // m
const VEHICLE_MASS = 1320; // kg
const MAX_BRAKE_FORCE = VEHICLE_MASS * 8; // N
const DRIVETRAINS = {
  fwd: { efficiency: 0.95, frontShare: 1 },
  rwd: { efficiency: 0.93, frontShare: 0 },
  awd: { efficiency: 0.87, frontShare: 0.5 },
};
const GRAVITY = 9.81;
const FRONT_WEIGHT_SHARE = 0.54;
const CG_HEIGHT_TO_WHEELBASE = 0.21;

class Gearbox {
  gear = 0;
  speed = 0; // m/s
  distance = 0; // m
  engagement = 0;
  shiftTime = 0;
  front = new TireAxle();
  rear = new TireAxle();
  drive = DRIVETRAINS.rwd;
  awdFrontShare = 0.5;
  surface = ROAD_SURFACES.dry;
  tires = TIRE_PACKAGES.street;
  assist = TRACTION_ASSIST.off;
  time = 0;
  acceleration = 0;

  constructor(transmission = TRANSMISSIONS.inline4, aero = VEHICLE_AERODYNAMICS.inline4) {
    this.transmission = transmission;
    this.ratios = [...transmission.ratios];
    this.finalDrive = transmission.finalDrive;
    this.dragFactor = 0.5 * AIR_DENSITY * aero.cd * aero.area;
  }

  get throttleScale() {
    const slip = Math.max(this.front.slip, this.rear.slip);
    return 1 - 0.88 * this.assist * clamp(slip / 2.4, 0, 1);
  }
  get aeroDrag() { return this.dragFactor * this.speed ** 2; }
  get ratio() { return this.ratios[this.gear]; }
  get gearCount() { return this.ratios.length - 1; }

  shift(gear) {
    if (!Number.isInteger(gear) || gear < 0 || gear > this.gearCount || gear === this.gear) return;
    this.gear = gear;
    this.recouple();
  }

  setDrive(drive) {
    if (this.drive === drive) return;
    this.drive = drive;
    this.recouple();
  }

  setFinalDrive(ratio) {
    if (!Number.isFinite(ratio)) return;
    this.finalDrive = clamp(ratio, 2.5, 5);
    this.recouple();
  }

  setGearRatio(ratio) {
    if (!this.gear || !Number.isFinite(ratio)) return;
    this.ratios[this.gear] = clamp(ratio, 0.5, 5.5);
    this.recouple();
  }

  resetRatios() {
    this.ratios = [...this.transmission.ratios];
    this.finalDrive = this.transmission.finalDrive;
    this.recouple();
  }

  speedAtRpm(rpm) {
    return this.ratio ? rpm / RPM_PER_RADIAN * WHEEL_RADIUS / (this.ratio * this.finalDrive) : 0;
  }

  recouple() {
    this.engagement = 0;
    this.shiftTime = this.gear ? this.transmission.shiftTime : 0;
  }

  step(dt, engine, engineTorque, throttle, brake) {
    const ratio = this.ratio * this.finalDrive;
    const roadLoad = 155 + this.aeroDrag + brake * MAX_BRAKE_FORCE;
    const gearing = ratio / WHEEL_RADIUS;

    const { idle, redline, peakTorque, inertia } = engine.config;
    this.shiftTime = Math.max(0, this.shiftTime - dt);
    this.time += dt;
    const frontShare = this.drive === DRIVETRAINS.awd ? this.awdFrontShare : this.drive.frontShare;
    const rearShare = 1 - frontShare;
    const gripGearing = gearing * this.drive.efficiency;
    const roadShaftSpeed = this.speed * gearing;
    const axleSlip = frontShare * this.front.slip + rearShare * this.rear.slip;
    const shaftSpeed = Math.max(roadShaftSpeed, Math.min(engine.omega, roadShaftSpeed + axleSlip * gearing));
    const shaftRpm = roadShaftSpeed * RPM_PER_RADIAN;
    let clutchTorque = 0;

    if (ratio && !this.shiftTime && engine.state === 'running' && shaftRpm <= redline) {
      // Slip the clutch for takeoff and disengage near a stop to avoid stalling.
      const launch = clamp((engine.rpm / idle - 0.9) / 1.1, 0, 1) * clamp(throttle * 2, 0, 1);
      const rolling = clamp((shaftRpm / idle - 0.8) / 0.4, 0, 1);
      const target = Math.max(launch, rolling);
      this.engagement += (target - this.engagement) * (1 - Math.exp(-dt / 0.12));

      // Solve the torque needed to synchronize the two shafts in this step.
      // The clutch slips if that torque exceeds its current capacity.
      const slip = engine.omega - shaftSpeed;
      const syncTorque = (slip / dt + engineTorque / inertia + roadLoad * gearing / VEHICLE_MASS) /
        (1 / inertia + gearing * gripGearing / VEHICLE_MASS);
      const capacity = peakTorque * (1.5 + engine.tuning.targetBoost / 135) * this.engagement;
      clutchTorque = clamp(syncTorque, -capacity, brake > 0 ? 0 : capacity);
    } else {
      this.engagement = 0;
    }

    // Acceleration transfers normal force from the front axle toward the rear.
    const weight = VEHICLE_MASS * GRAVITY;
    const transfer = VEHICLE_MASS * this.acceleration * CG_HEIGHT_TO_WHEELBASE;
    const frontLoad = clamp(weight * FRONT_WEIGHT_SHARE - transfer, weight * 0.15, weight * 0.85);
    const requestedForce = clutchTorque * gripGearing;
    const frontForce = this.front.step(dt, requestedForce * frontShare, frontLoad,
      this.surface, this.tires, this.assist, this.speed, this.time, this.distance);
    const rearForce = this.rear.step(dt, requestedForce * rearShare, weight - frontLoad,
      this.surface, this.tires, this.assist, this.speed, this.time, this.distance);
    const nextSpeed = Math.max(0, this.speed + dt * (frontForce + rearForce - roadLoad) / VEHICLE_MASS);
    const actualAcceleration = (nextSpeed - this.speed) / dt;
    this.acceleration += (actualAcceleration - this.acceleration) * (1 - Math.exp(-dt / 0.09));
    this.distance += dt * (this.speed + nextSpeed) / 2;
    this.speed = nextSpeed;
    return clutchTorque;
  }
}
