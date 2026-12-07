const TRANSMISSIONS = {
  inline3: { ratios: [0, 3.73, 2.05, 1.32, 0.97, 0.76], finalDrive: 4.24, shiftTime: 0.24 },
  inline4: { ratios: [0, 3.54, 2.13, 1.48, 1.12, 0.91, 0.74], finalDrive: 3.9, shiftTime: 0.20 },
  flat4: { ratios: [0, 3.64, 2.38, 1.76, 1.35, 1.06, 0.82], finalDrive: 4.10, shiftTime: 0.21 },
  inline5: { ratios: [0, 3.69, 2.15, 1.52, 1.12, 0.90, 0.74], finalDrive: 3.82, shiftTime: 0.19 },
  inline6: { ratios: [0, 4.06, 2.40, 1.65, 1.24, 1, 0.84, 0.69], finalDrive: 3.46, shiftTime: 0.16 },
  v6: { ratios: [0, 4.21, 2.64, 1.80, 1.38, 1, 0.78, 0.64], finalDrive: 3.56, shiftTime: 0.18 },
  v8: { ratios: [0, 4.56, 2.97, 2.08, 1.69, 1.27, 1, 0.85, 0.65], finalDrive: 3.25, shiftTime: 0.18 },
};
// Representative drag coefficients and frontal areas (m²) for each illustrated car.
const VEHICLE_AERODYNAMICS = {
  inline3: { cd: 0.34, area: 2.15 },
  inline4: { cd: 0.28, area: 2.24 },
  flat4: { cd: 0.33, area: 2.19 },
  inline5: { cd: 0.31, area: 2.24 },
  inline6: { cd: 0.26, area: 2.19 },
  v6: { cd: 0.28, area: 2.26 },
  v8: { cd: 0.32, area: 2.30 },
};
const AIR_DENSITY = 1.225; // kg/m³
const WHEEL_RADIUS = 0.31; // m
const MAX_BRAKE_FORCE = CHASSIS.mass * 8; // N
const CLUTCH = { bite: 0.14, full: 0.81, manualEngage: 0.045, release: 0.022, automatic: 0.12 };
const DRIVETRAINS = {
  fwd: { efficiency: 0.95, frontShare: 1 },
  rwd: { efficiency: 0.93, frontShare: 0 },
  awd: { efficiency: 0.87, frontShare: 0.5 },
};

class Gearbox {
  gear = 0;
  speed = 0; // m/s
  distance = 0; // m
  engagement = 0;
  shiftTime = 0;
  front = new DrivenAxle();
  rear = new DrivenAxle();
  chassis = new ChassisMotion();
  differential = DIFFERENTIALS.open;
  splitGrip = false;
  manualClutch = false;
  clutchPedal = 1;
  inputRpm = 0;
  clutchSlip = 0;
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
    const frontShare = this.drive === DRIVETRAINS.awd ? this.awdFrontShare : this.drive.frontShare;
    const slip = Math.max(frontShare > 0 ? this.front.slip : 0, frontShare < 1 ? this.rear.slip : 0);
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

  step(dt, engine, engineTorque, pedal, brake) {
    const { mass, gravity, frontWeight, wheelbase, cgHeight, track } = CHASSIS;
    const { idle, redline, peakTorque, inertia } = engine.config;
    const ratio = this.ratio * this.finalDrive;
    const gearing = ratio / WHEEL_RADIUS;
    const gripGearing = gearing * this.drive.efficiency;
    const frontShare = this.drive === DRIVETRAINS.awd ? this.awdFrontShare : this.drive.frontShare;
    const rearShare = 1 - frontShare;
    const roadShaftSpeed = this.speed * gearing;
    const axleSlip = frontShare * this.front.meanSlip + rearShare * this.rear.meanSlip;
    const shaftSpeed = Math.max(roadShaftSpeed, Math.min(engine.omega, roadShaftSpeed + axleSlip * gearing));
    this.inputRpm = shaftSpeed * RPM_PER_RADIAN;
    this.clutchSlip = ratio ? engine.rpm - this.inputRpm : 0;
    this.shiftTime = Math.max(0, this.shiftTime - dt);
    this.time += dt;

    this.chassis.prepare(this.speed);
    const weight = mass * gravity;
    const transfer = mass * this.acceleration * cgHeight / wheelbase;
    const sideTransfer = mass * this.chassis.lateralAcceleration * cgHeight / track;
    const frontLoad = clamp(weight * frontWeight - transfer, weight * 0.15, weight * 0.85);
    this.front.prepare(frontLoad, sideTransfer * frontWeight, this.surface, this.tires,
      this.speed, this.chassis.frontAngle, this.splitGrip);
    this.rear.prepare(weight - frontLoad, sideTransfer * (1 - frontWeight), this.surface, this.tires,
      this.speed, this.chassis.rearAngle, this.splitGrip);
    const brakeGrip = this.front.left.grip + this.front.right.grip + this.rear.left.grip + this.rear.right.grip;
    const roadLoad = 155 + this.aeroDrag + brake * Math.min(MAX_BRAKE_FORCE, brakeGrip) + this.chassis.stabilityBrake;

    let clutchTorque = 0;
    const safeAutomaticShift = roadShaftSpeed * RPM_PER_RADIAN <= redline;
    const coupled = ratio && !this.shiftTime && engine.state === 'running' &&
      (this.manualClutch || safeAutomaticShift);
    if (coupled) {
      const launch = clamp((engine.rpm / idle - 0.90) / 1.1, 0, 1) * clamp(pedal * 2, 0, 1);
      const rolling = clamp((roadShaftSpeed * RPM_PER_RADIAN / idle - 0.8) / 0.4, 0, 1);
      const autoTarget = Math.max(launch, rolling);
      const manualTarget = clamp((1 - this.clutchPedal - CLUTCH.bite) / (CLUTCH.full - CLUTCH.bite), 0, 1);
      const target = this.manualClutch ? manualTarget : autoTarget;
      const response = this.manualClutch
        ? (target < this.engagement ? CLUTCH.release : CLUTCH.manualEngage)
        : CLUTCH.automatic;
      this.engagement += (target - this.engagement) * (1 - Math.exp(-dt / response));
      // Solve the synchronizing torque, then limit it by the clutch's engagement.
      const slip = engine.omega - shaftSpeed;
      const syncTorque = (slip / dt + engineTorque / inertia + roadLoad * gearing / mass) /
        (1 / inertia + gearing * gripGearing / mass);
      const capacity = peakTorque * (1.55 + engine.tuning.targetBoost / 145) * this.engagement;
      clutchTorque = clamp(syncTorque, -capacity, brake > 0 && !this.manualClutch ? 0 : capacity);
    } else {
      this.engagement = 0;
    }

    const force = clutchTorque * gripGearing;
    this.front.step(dt, force * frontShare, this.differential, this);
    this.rear.step(dt, force * rearShare, this.differential, this);
    const steerSin = Math.sin(this.chassis.steeringAngle);
    const steerCos = Math.cos(this.chassis.steeringAngle);
    const forwardForce = this.front.longitudinal * steerCos - this.front.lateral * steerSin + this.rear.longitudinal;
    const frontSideForce = this.front.lateral * steerCos + this.front.longitudinal * steerSin;
    const splitTorque = (this.front.right.longitudinal - this.front.left.longitudinal +
      this.rear.right.longitudinal - this.rear.left.longitudinal) * track / 2;
    const nextSpeed = Math.max(0, this.speed + dt * (forwardForce - roadLoad) / mass);
    const actualAcceleration = (nextSpeed - this.speed) / dt;
    this.acceleration += (actualAcceleration - this.acceleration) * (1 - Math.exp(-dt / 0.09));
    this.chassis.step(dt, this.speed, frontSideForce, this.rear.lateral, splitTorque, this.surface.grip);
    this.distance += dt * (this.speed + nextSpeed) / 2;
    this.speed = nextSpeed;
    return clutchTorque;
  }
}
