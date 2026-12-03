// TASK: rival drivers — physics-driven, follow the racing line and a braking speed profile,
// brake before corners, overtake each other, never teleport, capped rubber-banding.
function makeDriver(rng, skillBase) {
  return {
    lineBias: rngRange(rng, -13, 13),
    brakeBias: rngRange(rng, 0.94, 1.05),
    aggression: rngRange(rng, 0.35, 1),
    skill: skillBase * rngRange(rng, 0.97, 1.02),
    noisePhase: rngRange(rng, 0, 6.28)
  };
}
function driveAi(world, car, dt) {
  const track = world.track, def = car.def, p = car.personality;
  const profile = world.profiles[def.id];
  const sp = carSpeeds(car);
  if (Math.abs(sp.vf) < 14 && world.state === 'racing') car.stuckSteps = (car.stuckSteps || 0) + 1;
  else car.stuckSteps = 0;
  if (car.stuckSteps > 80) { car.recoverSteps = 55; car.stuckSteps = 0; }
  if (car.recoverSteps > 0) {
    car.recoverSteps--;
    const back = trackAt(track, car.trackIdx - 40);
    const awayAng = Math.atan2(car.y - back.y, car.x - back.x);
    return { steer: clamp(wrapAngle(awayAng - car.ang) * -2.2, -1, 1), throttle: 0, brake: true };
  }
  const look = clamp(Math.floor(sp.vf / track.ds * 0.55), 8, 60);
  const targetIdx = (car.trackIdx + look) % track.count;
  const line = world.racingLine;
  let wantLat = line[targetIdx] + p.lineBias;
  let carAhead = null, aheadGap = Infinity;
  for (const other of world.cars) {
    if (other === car) continue;
    const rel = (other.progress - car.progress + track.count * 3) % track.count;
    if (rel > 0 && rel < aheadGap) { aheadGap = rel; carAhead = other; }
  }
  if (carAhead && aheadGap < 26) {
    const side = carAhead.lateral >= wantLat ? -1 : 1;
    wantLat = clamp(carAhead.lateral + side * (30 + p.aggression * 14), -TRACK_WIDTH / 2 + 16, TRACK_WIDTH / 2 - 16);
  }
  const tp = trackAt(track, targetIdx);
  const wx = tp.x + tp.nx * wantLat, wy = tp.y + tp.ny * wantLat;
  const wantAng = Math.atan2(wy - car.y, wx - car.x);
  const steer = clamp(wrapAngle(wantAng - car.ang) * 2.4, -1, 1);
  let targetV = Infinity;
  const brakeScan = clamp(Math.floor(sp.vf / track.ds * 0.9), 10, 90);
  for (let o = 0; o < brakeScan; o += 3) {
    const pv = profile[(car.trackIdx + o) % track.count];
    if (pv < targetV) targetV = pv;
  }
  targetV *= p.brakeBias * p.skill;
  const player = world.cars[0];
  if (!car.isPlayer && player) {
    const gapSamples = (car.progress - player.progress) / track.count;
    const band = clamp(-gapSamples * 0.05, -0.04, 0.04);
    targetV *= 1 + band;
  }
  let throttle = 1, brake = false;
  if (sp.vf > targetV + 14) { throttle = 0; brake = true; }
  else if (sp.vf > targetV - 6) throttle = 0.25;
  if (carAhead && aheadGap < 7 && sp.vf > carSpeeds(carAhead).vf + 26) { throttle = 0; brake = true; }
  if (car.drafting && car.meter >= 1 && Math.abs(track.samples[car.trackIdx].curv) < 0.0006) {
    if (p.aggression > 0.4) car.boostWanted = true;
  }
  return { steer, throttle, brake };
}
