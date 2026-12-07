const DIFFERENTIALS = PHYSICS_CONFIG.traction.differentials;

class DrivenAxle {
  left = new Tire();
  right = new Tire();
  longitudinal = 0;
  lateral = 0;

  get slip() { return Math.max(this.left.slip, this.right.slip); }
  get meanSlip() { return (this.left.slip + this.right.slip) / 2; }
  get temperature() { return (this.left.temperature + this.right.temperature) / 2; }

  prepare(load, transfer, surface, tires, speed, angle, splitGrip) {
    const leftLoad = clamp(load / 2 - transfer, load * 0.08, load * 0.92);
    const leftSurface = splitGrip ? ROAD_SURFACES.wet : surface;
    this.left.prepare(leftLoad, leftSurface, tires, speed, angle);
    this.right.prepare(load - leftLoad, surface, tires, speed, angle);
    this.lateral = this.left.lateral + this.right.lateral;
  }

  step(dt, force, diff, vehicle) {
    const { left, right } = this;
    const leftGrip = left.grip / (1 + left.slip * 0.035);
    const rightGrip = right.grip / (1 + right.slip * 0.035);
    const weaker = Math.min(left.grip, right.grip);
    const lowerGrip = Math.min(leftGrip, rightGrip);
    const higherGrip = Math.max(leftGrip, rightGrip);
    let leftForce = force / 2;
    let rightForce = force / 2;

    if (force > 0 && diff.lock) {
      const pressure = clamp((force / 2 - lowerGrip * diff.preload) / Math.max(1, lowerGrip * diff.pressureRange), 0, 1);
      const shift = (leftGrip / Math.max(1, leftGrip + rightGrip) - 0.5) * diff.lock * pressure;
      const minShare = 1 / (1 + diff.bias);
      const leftShare = clamp(0.5 + shift, minShare, 1 - minShare);
      leftForce = force * leftShare;
      rightForce = force - leftForce;
    } else if (force > 0 && lowerGrip < higherGrip * diff.gripMismatch) {
      // An open diff supplies equal torque, so the weak side limits both wheels.
      leftForce = rightForce = Math.min(force / 2, weaker * diff.spinReserve);
    }

    const { splitGrip, surface, tires, assist, speed, time, distance } = vehicle;
    left.step(dt, leftForce, splitGrip ? ROAD_SURFACES.wet : surface, tires, assist, speed, time, distance);
    right.step(dt, rightForce, surface, tires, assist, speed, time, distance);
    if (force > 0 && diff.lock) {
      // Locking resists a difference in axle speeds without changing their mean.
      const exchange = (left.slip - right.slip) * diff.lock * (1 - Math.exp(-dt / diff.lockTime)) / 2;
      left.slip -= exchange;
      right.slip += exchange;
    }
    this.longitudinal = left.longitudinal + right.longitudinal;
  }
}
