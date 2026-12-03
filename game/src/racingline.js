// TASK: racing line offsets and per-car speed profiles (backward braking pass + forward accel pass).
function buildRacingLine(track) {
  const c = track.count, out = new Array(c);
  for (let i = 0; i < c; i++) {
    const curv = track.samples[i].curv;
    out[i] = clamp(-curv * 9000, -46, 46);
  }
  for (let pass = 0; pass < 3; pass++) {
    const copy = out.slice();
    for (let i = 0; i < c; i++) {
      let sum = 0;
      for (let o = -4; o <= 4; o++) sum += copy[(((i + o) % c) + c) % c];
      out[i] = sum / 9;
    }
  }
  return out;
}
function buildSpeedProfile(track, carDef) {
  const c = track.count, ds = track.ds;
  const v = new Array(c);
  for (let i = 0; i < c; i++) {
    const curv = Math.abs(track.samples[i].curv);
    const vc = Math.sqrt(carDef.latAccel / Math.max(curv, 0.00012));
    v[i] = Math.min(carDef.topSpeed, vc);
  }
  for (let i = c - 1; i >= -c; i--) {
    const idx = ((i % c) + c) % c, nxt = (((i + 1) % c) + c) % c;
    const allowed = Math.sqrt(v[nxt] * v[nxt] + 2 * carDef.brake * ds);
    if (allowed < v[idx]) v[idx] = allowed;
  }
  for (let i = 0; i < 2 * c; i++) {
    const idx = i % c, prv = (((i - 1) % c) + c) % c;
    const allowed = Math.sqrt(v[prv] * v[prv] + 2 * carDef.accel * ds);
    if (allowed < v[idx]) v[idx] = allowed;
  }
  return v;
}
