const TRANSMISSIONS = PHYSICS_CONFIG.transmissions;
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
const CLUTCH = PHYSICS_CONFIG.clutch;
const DRIVETRAINS = PHYSICS_CONFIG.traction.drivetrains;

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
  awdFrontShare = DRIVETRAINS.awd.frontShare;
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

  get frontTorqueShare() {
    return this.drive === DRIVETRAINS.awd
      ? clamp(finiteOr(this.awdFrontShare, this.drive.frontShare), 0, 1)
      : this.drive.frontShare;
  }

  get throttleScale() {
    const frontShare = this.frontTorqueShare;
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
    this.finalDrive = clamp(ratio, PHYSICS_CONFIG.gearing.minFinalDrive, PHYSICS_CONFIG.gearing.maxFinalDrive);
    this.recouple();
  }

  setGearRatio(ratio) {
    if (!this.gear || !Number.isFinite(ratio)) return;
    this.ratios[this.gear] = clamp(ratio, PHYSICS_CONFIG.gearing.minRatio, PHYSICS_CONFIG.gearing.maxRatio);
    this.recouple();
  }

  resetRatios() {
    this.ratios = [...this.transmission.ratios];
    this.finalDrive = this.transmission.finalDrive;
    this.recouple();
  }

  speedAtRpm(rpm) {
    return this.ratio ? finiteOr(Math.max(0, rpm) / RPM_PER_RADIAN * WHEEL_RADIUS / (this.ratio * this.finalDrive)) : 0;
  }

  recouple() {
    this.engagement = 0;
    this.shiftTime = this.gear ? this.transmission.shiftTime : 0;
  }

  step(dt, engine, engineTorque, pedal, brake) {
    dt = physicsDt(dt);
    if (!dt) return 0;
    engineTorque = finiteOr(engineTorque);
    pedal = unitInput(pedal);
    brake = unitInput(brake);
    this.speed = clamp(finiteOr(this.speed), 0, PHYSICS_CONFIG.gearing.maxRoadSpeed);
    const { mass, gravity, frontWeight, wheelbase, cgHeight, track } = CHASSIS;
    const { idle, redline, peakTorque, inertia } = engine.config;
    const ratio = this.ratio * this.finalDrive;
    const gearing = ratio / WHEEL_RADIUS;
    const gripGearing = gearing * this.drive.efficiency;
    const frontShare = this.frontTorqueShare;
    const rearShare = 1 - frontShare;
    const roadShaftSpeed = this.speed * gearing;
    const axleSlip = frontShare * this.front.meanSlip + rearShare * this.rear.meanSlip;
    const tireShaftSpeed = roadShaftSpeed + axleSlip * gearing;
    const engineOmega = finiteOr(engine.omega);
    const shaftSpeed = Math.max(roadShaftSpeed, Math.min(engineOmega, tireShaftSpeed));
    this.inputRpm = tireShaftSpeed * RPM_PER_RADIAN;
    this.clutchSlip = ratio ? engineOmega * RPM_PER_RADIAN - this.inputRpm : 0;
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
      const gap = target - this.engagement;
      // A large pedal release applies clutch load faster, while small inputs ease through the bite point.
      let response = CLUTCH.automatic;
      if (this.manualClutch) {
        response = gap < 0 ? CLUTCH.release : CLUTCH.manualEngage + (CLUTCH.quickEngage - CLUTCH.manualEngage) * gap;
      }
      this.engagement += gap * (1 - Math.exp(-dt / response));
      // Solve the synchronizing torque, then limit it by the clutch's engagement.
      const slip = engineOmega - shaftSpeed;
      const syncTorque = (slip / Math.max(dt, CLUTCH.minSolveDt) + engineTorque / inertia + roadLoad * gearing / mass) /
        (1 / inertia + gearing * gripGearing / mass);
      const boost = clamp(finiteOr(engine.tuning.targetBoost), 0, 100);
      const capacity = peakTorque * (CLUTCH.capacity + boost / 145) * this.engagement;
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
    const nextSpeed = clamp(finiteOr(this.speed + dt * (forwardForce - roadLoad) / mass, this.speed),
      0, PHYSICS_CONFIG.gearing.maxRoadSpeed);
    const actualAcceleration = (nextSpeed - this.speed) / dt;
    this.acceleration += (actualAcceleration - this.acceleration) * (1 - Math.exp(-dt / 0.09));
    this.chassis.step(dt, this.speed, frontSideForce, this.rear.lateral, splitTorque, this.surface.grip);
    this.distance += dt * (this.speed + nextSpeed) / 2;
    this.speed = nextSpeed;
    return clutchTorque;
  }
}
