// TASK: race world — grid, countdown, progress and lap tracking, standings, finish.
function createWorld(seed, playerDefId) {
  const track = buildTrack();
  const racingLine = buildRacingLine(track);
  const profiles = {};
  for (const id of CAR_ORDER) profiles[id] = buildSpeedProfile(track, CAR_DEFS[id]);
  const rng = makeRng(seed);
  const world = {
    track, racingLine, profiles, seed,
    cars: [], events: [], step: 0,
    state: 'countdown', countSteps: 200, shotMode: false
  };
  const aiDefs = ['ANCHOR', 'KITE', 'VOLT', 'ANCHOR'];
  const player = createCar(playerDefId, 0);
  player.isPlayer = true;
  player.personality = makeDriver(makeStreamRng(seed, 9), 1);
  world.cars.push(player);
  for (let i = 0; i < 4; i++) {
    const c = createCar(aiDefs[i], i + 1);
    c.personality = makeDriver(makeStreamRng(seed, 20 + i), rngRange(rng, 0.985, 1.005));
    world.cars.push(c);
  }
  for (let i = 0; i < world.cars.length; i++) {
    const car = world.cars[i];
    const back = -150 - i * 26;
    placeCarAt(world, car, back, (i % 2 === 0 ? -34 : 34), 0);
    car.progress = back;
  }
  return world;
}
function placeCarAt(world, car, sSamples, lateral, speed) {
  const track = world.track, c = track.count;
  const idx = ((Math.round(sSamples) % c) + c) % c;
  const sm = track.samples[idx];
  car.x = sm.x + sm.nx * lateral;
  car.y = sm.y + sm.ny * lateral;
  car.ang = Math.atan2(sm.ty, sm.tx);
  car.vx = sm.tx * speed;
  car.vy = sm.ty * speed;
  car.trackIdx = idx; car.lastIdx = idx; car.lateral = lateral;
  car.steer = 0;
}
function updateProgress(world, car) {
  const c = world.track.count;
  let delta = car.trackIdx - car.lastIdx;
  if (delta > c / 2) delta -= c;
  if (delta < -c / 2) delta += c;
  car.progress += delta;
  car.lastIdx = car.trackIdx;
  car.lap = clamp(Math.floor(car.progress / c) + 1, 1, RACE_LAPS);
  if (!car.finished && car.progress >= c * RACE_LAPS) {
    car.finished = true;
    car.finishStep = world.step;
    if (car.isPlayer) world.state = 'finished';
  }
}
function sortStandings(world) {
  return world.cars.slice().sort((a, b) => {
    if (a.finished && b.finished) return (a.finishStep - b.finishStep) || (a.slot - b.slot);
    if (a.finished) return -1;
    if (b.finished) return 1;
    return (b.progress - a.progress) || (a.slot - b.slot);
  });
}
function playerPosition(world) {
  const st = sortStandings(world);
  for (let i = 0; i < st.length; i++) if (st[i].isPlayer) return i + 1;
  return st.length;
}
function stepWorld(world, playerInput, dt) {
  world.step++;
  if (world.state === 'countdown') {
    world.countSteps--;
    if (world.countSteps <= 0) world.state = 'racing';
    return;
  }
  if (world.state === 'finished') return;
  for (const car of world.cars) computeDraft(world, car);
  for (const car of world.cars) {
    if (car.finished) continue;
    let input;
    if (car.isPlayer && !world.shotMode && playerInput) input = playerInput;
    else input = driveAi(world, car, dt);
    if (car.boostWanted) { tryFireBoost(world, car); car.boostWanted = false; }
    if (car.isPlayer && playerInput && playerInput.boost) tryFireBoost(world, car);
    const gripScale = car.dirtyAir ? 0.72 : 1;
    stepCarPhysics(car, input, dt, gripScale);
    resolveBarrier(car, world.track);
    updateProgress(world, car);
    fillPressure(world, car, dt);
  }
}
function raceTimeText(steps) {
  const t = steps / SIM_FPS;
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}
