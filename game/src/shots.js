// TASK: screenshot staging — ?shot=name builds a world, places cars with real sim functions,
// then steps the real simulation until the named moment arrives. No mockups.
// Landmarks are found from the geometry itself, never guessed: the hairpin is the sharpest
// corner on the cliff side of the map, the long straight is the flattest low stretch.
function shotPlace(world, car, absSamples, lateral, speed) {
  placeCarAt(world, car, absSamples, lateral, speed);
  car.progress = absSamples;
  car.lap = clamp(Math.floor(absSamples / world.track.count) + 1, 1, RACE_LAPS);
}
function findHairpinIdx(track) {
  let best = 0, bestV = -1;
  for (let i = 0; i < track.count; i++) {
    const sm = track.samples[i];
    if (sm.x < 4400) continue;
    if (Math.abs(sm.curv) > bestV) { bestV = Math.abs(sm.curv); best = i; }
  }
  return best;
}
function findStraightIdx(track) {
  let best = 0, bestScore = Infinity;
  for (let i = 0; i < track.count; i += 4) {
    const sm = track.samples[i];
    if (sm.y > track.minY + 260) continue;
    let score = 0;
    for (let o = -50; o <= 80; o += 5) score += Math.abs(trackAt(track, i + o).curv);
    if (score < bestScore) { bestScore = score; best = i; }
  }
  return best;
}
const SHOT_SCRIPTS = {
  '01-cover': {
    setup(world) {
      const c = world.track.count, base = 2 * c, st = findStraightIdx(world.track);
      shotPlace(world, world.cars[1], base + st + 30, 6, 468);
      shotPlace(world, world.cars[0], base + st + 16, -2, 478);
      shotPlace(world, world.cars[2], base + st - 2, 18, 458);
      shotPlace(world, world.cars[3], base + st - 24, -22, 450);
      shotPlace(world, world.cars[4], base + st - 52, 0, 444);
    },
    until(world) { return world.step >= 55; }
  },
  '02-brake': {
    setup(world) {
      const apex = findHairpinIdx(world.track);
      world.track.apexIdx = apex;
      shotPlace(world, world.cars[0], apex - 235, -8, 545);
      shotPlace(world, world.cars[1], apex - 272, 20, 545);
      shotPlace(world, world.cars[2], apex - 430, 0, 330);
      shotPlace(world, world.cars[3], apex - 520, -14, 330);
      shotPlace(world, world.cars[4], apex - 640, 10, 330);
    },
    until(world) {
      const p = world.cars[0];
      const rel = (findHairpinIdx(world.track) - p.trackIdx + world.track.count) % world.track.count;
      return rel < 30 || world.step > 460;
    }
  },
  '03-draft': {
    setup(world) {
      const c = world.track.count, st = findStraightIdx(world.track);
      shotPlace(world, world.cars[1], st + 30, 4, 398);
      shotPlace(world, world.cars[0], st + 8, -3, 412);
      shotPlace(world, world.cars[2], st - 300, 0, 350);
      shotPlace(world, world.cars[3], st - 420, -12, 350);
      shotPlace(world, world.cars[4], st - 560, 8, 350);
      for (let i = 2; i < 5; i++) world.cars[i].progress -= c;
    },
    until(world) {
      const p = world.cars[0];
      return (p.boosting && p.boostTime > 1.24) || world.step > 1500;
    }
  },
  '04-finish': {
    setup(world) {
      const c = world.track.count, base = 2 * c;
      world.step = 7500;
      world.cars[1].def = CAR_DEFS.KITE;
      shotPlace(world, world.cars[1], base + c - 48, 8, 452);
      shotPlace(world, world.cars[0], base + c - 34, -14, 472);
      shotPlace(world, world.cars[2], base + c - 78, 20, 440);
      shotPlace(world, world.cars[3], base + c - 140, -20, 430);
      shotPlace(world, world.cars[4], base + c - 220, 0, 425);
    },
    until(world) { return world.cars[0].finished || world.step > 9100; }
  }
};
function runShot(world, name, skid) {
  const script = SHOT_SCRIPTS[name];
  if (!script) return false;
  world.shotMode = true;
  world.state = 'racing';
  script.setup(world);
  let guard = 0;
  while (!script.until(world) && guard < 4000) {
    stepWorld(world, null, SIM_DT);
    if (skid) addSkids(world, skid);
    guard++;
  }
  return true;
}
