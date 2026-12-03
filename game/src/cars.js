// TASK: car definitions (three genuinely different handling characters) and arcade physics.
// Velocity-lag model: velocity is split into forward and lateral parts; grip bleeds the lateral
// part away, so braking early and taking the line is measurably faster than charging in.
const CAR_DEFS = {
  KITE: {
    id: 'KITE', name: 'KITE', blurb: 'Featherweight. Darts through the hairpin.',
    topSpeed: 470, accel: 520, brake: 900, turn: 3.2, grip: 9.5, latAccel: 300,
    len: 36, wid: 19, color: '#27c2d8', trim: '#eafcff'
  },
  ANCHOR: {
    id: 'ANCHOR', name: 'ANCHOR', blurb: 'Heavyweight. Owns every straight, brakes early.',
    topSpeed: 560, accel: 340, brake: 760, turn: 2.2, grip: 7.2, latAccel: 235,
    len: 48, wid: 25, color: '#e06426', trim: '#ffe9d6'
  },
  VOLT: {
    id: 'VOLT', name: 'VOLT', blurb: 'All-rounder. Holds a draft like a magnet.',
    topSpeed: 515, accel: 430, brake: 840, turn: 2.8, grip: 8.6, latAccel: 272,
    len: 42, wid: 22, color: '#8a5fd6', trim: '#ffd94a'
  }
};
const CAR_ORDER = ['KITE', 'ANCHOR', 'VOLT'];
function createCar(defId, slot) {
  const def = CAR_DEFS[defId];
  return {
    def, slot, isPlayer: false,
    x: 0, y: 0, ang: 0, vx: 0, vy: 0, steer: 0,
    throttle: 0, braking: false, boosting: false,
    trackIdx: 0, lateral: 0, progress: 0, lastIdx: 0,
    lap: 1, finished: false, finishStep: -1,
    meter: 0, lockout: 0, boostTime: 0, drafting: false, dirtyAir: false, draftLeader: null,
    offroad: false, walled: false, slip: 0, personality: null, boostWanted: false
  };
}
function carSpeeds(car) {
  const fx = Math.cos(car.ang), fy = Math.sin(car.ang);
  return { fx, fy, vf: car.vx * fx + car.vy * fy, vl: car.vx * -fy + car.vy * fx };
}
function stepCarPhysics(car, input, dt, gripScale) {
  const def = car.def;
  const sp = carSpeeds(car);
  let vf = sp.vf, vl = sp.vl;
  car.steer = angleLerp(car.steer, input.steer, clamp(dt * 7, 0, 1)) ;
  if (Math.abs(input.steer) < Math.abs(car.steer)) car.steer = lerp(car.steer, input.steer, clamp(dt * 9, 0, 1));
  const speedFac = clamp(vf / 130, -1, 1);
  car.ang += car.steer * def.turn * speedFac * dt * (car.offroad ? 0.82 : 1);
  const fx = Math.cos(car.ang), fy = Math.sin(car.ang);
  car.braking = !!input.brake;
  if (input.throttle > 0) vf += def.accel * input.throttle * dt * (car.boosting ? 1.8 : 1);
  if (input.brake) vf -= def.brake * dt * (vf > 4 ? 1 : 0.35);
  vf -= vf * 0.32 * dt;
  if (car.offroad) vf -= vf * 1.15 * dt;
  vf = clamp(vf, -90, def.topSpeed * (car.boosting ? 1.12 : 1));
  const grip = def.grip * gripScale * (car.offroad ? 0.55 : 1);
  vl *= Math.exp(-grip * dt);
  car.slip = vl;
  car.vx = fx * vf + -fy * vl;
  car.vy = fy * vf + fx * vl;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.throttle = input.throttle;
  if (car.boostTime > 0) { car.boostTime -= dt; car.boosting = car.boostTime > 0; }
  if (car.lockout > 0) car.lockout -= dt;
}
function resolveBarrier(car, track) {
  const q = queryTrack(track, car.x, car.y, car.trackIdx);
  car.trackIdx = q.idx; car.lateral = q.lateral;
  const sm = track.samples[q.idx];
  const limit = TRACK_WIDTH / 2 + 58;
  car.offroad = Math.abs(q.lateral) > TRACK_WIDTH / 2 - 6;
  car.walled = false;
  if (Math.abs(q.lateral) > limit) {
    const over = Math.abs(q.lateral) - limit;
    const dir = Math.sign(q.lateral);
    car.x -= sm.nx * dir * over;
    car.y -= sm.ny * dir * over;
    const vn = car.vx * sm.nx + car.vy * sm.ny;
    if (vn * dir > 0) { car.vx -= sm.nx * vn * 1.4; car.vy -= sm.ny * vn * 1.4; }
    car.walled = true;
    car.lateral = dir * limit;
  }
  return q;
}
