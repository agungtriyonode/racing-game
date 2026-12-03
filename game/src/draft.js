// TASK: PRESSURE DRAFT — the signature mechanic. Rule-based and testable:
// follow inside a trapezoid cone behind a rival to charge the meter; fire it only with a
// full meter, a near-straight wheel and tyres on the road, or the car refuses with a buzz.
// Sitting too close in dirty air before a corner bleeds grip instead.
const DRAFT_LEN = 260;
const DRAFT_FILL_TIME = 1.5;
function computeDraft(world, car) {
  car.drafting = false; car.dirtyAir = false; car.draftLeader = null;
  if (car.finished) return;
  const sp = carSpeeds(car);
  if (sp.vf < 140) return;
  let best = null, bestD = Infinity;
  for (const other of world.cars) {
    if (other === car || other.finished) continue;
    const dx = car.x - other.x, dy = car.y - other.y;
    const ofx = Math.cos(other.ang), ofy = Math.sin(other.ang);
    const behind = -(dx * ofx + dy * ofy);
    const lat = dx * -ofy + dy * ofx;
    if (behind <= 6 || behind > DRAFT_LEN) continue;
    const halfW = 18 + (behind / DRAFT_LEN) * 16;
    if (Math.abs(lat) > halfW) continue;
    if (behind < bestD) { bestD = behind; best = other; }
  }
  if (!best) return;
  car.draftLeader = best;
  car.drafting = true;
  const ahead = trackAt(world.track, (car.trackIdx + 26) % world.track.count);
  if (bestD < 70 && Math.abs(ahead.curv) > 0.0016) car.dirtyAir = true;
}
function fillPressure(world, car, dt) {
  if (car.drafting && !car.dirtyAir && car.lockout <= 0) {
    const rate = car.def.id === 'VOLT' ? 1.25 : 1;
    car.meter = clamp(car.meter + (dt / DRAFT_FILL_TIME) * rate, 0, 1);
  }
}
function tryFireBoost(world, car) {
  if (car.meter >= 1 && car.lockout <= 0 && !car.offroad && Math.abs(car.steer) <= 0.35) {
    car.meter = 0;
    car.boostTime = 1.4;
    car.boosting = true;
    car.lockout = 2;
    world.events.push({ type: 'boost', car });
    return true;
  }
  if (car.isPlayer) world.events.push({ type: 'buzz', car });
  return false;
}
