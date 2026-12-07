const CHASSIS = {
  mass: 1320, yawInertia: 2190, wheelbase: 2.62, frontWeight: 0.54,
  cgHeight: 0.55, track: 1.56, gravity: 9.81,
};

class ChassisMotion {
  steering = 0;
  stability = true;
  yawRate = 0;
  lateralSpeed = 0;
  lateralAcceleration = 0;
  stabilityBrake = 0;
  frontAngle = 0;
  rearAngle = 0;
  steeringAngle = 0;

  prepare(speed) {
    const { wheelbase, frontWeight } = CHASSIS;
    const frontArm = wheelbase * (1 - frontWeight);
    const rearArm = wheelbase * frontWeight;
    this.steeringAngle = this.steering * 0.48 / (1 + speed * 0.024);
    const rollout = clamp((speed - 0.35) / 2, 0, 1);
    this.frontAngle = rollout * (this.steeringAngle - Math.atan2(this.lateralSpeed + frontArm * this.yawRate, Math.max(1, speed)));
    this.rearAngle = rollout * -Math.atan2(this.lateralSpeed - rearArm * this.yawRate, Math.max(1, speed));
  }

  step(dt, speed, frontForce, rearForce, splitTorque, grip) {
    const { mass, wheelbase, frontWeight, yawInertia, gravity } = CHASSIS;
    const moving = clamp(speed / 2.5, 0, 1);
    const frontArm = wheelbase * (1 - frontWeight);
    const rearArm = wheelbase * frontWeight;
    const yawLimit = gravity * grip / Math.max(2.5, speed);
    const desiredYaw = clamp(speed * Math.tan(this.steeringAngle) / wheelbase, -yawLimit, yawLimit);
    const yawError = this.yawRate - desiredYaw;
    // Straight-line simulator: steer, yaw and side slip are simulated, with an ESP
    // yaw correction and longitudinal cost representing selective wheel braking.
    const correction = this.stability ? clamp(yawError * 4.8, -2.6, 2.6) * moving : 0;
    const sideAssist = this.stability ? this.lateralSpeed * 0.65 : 0;
    this.stabilityBrake = this.stability ? Math.min(850, Math.max(0, Math.abs(yawError) - 0.12) * 720) * moving : 0;
    this.lateralAcceleration = (frontForce + rearForce) / mass;
    this.yawRate += dt * ((frontForce * frontArm - rearForce * rearArm + splitTorque) / yawInertia -
      correction - (1 - moving) * this.yawRate * 5);
    this.lateralSpeed += dt * (this.lateralAcceleration - speed * this.yawRate -
      sideAssist - (1 - moving) * this.lateralSpeed * 5);
    this.yawRate = clamp(this.yawRate, -2.8, 2.8);
    this.lateralSpeed = clamp(this.lateralSpeed, -18, 18);
  }
}
