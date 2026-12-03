// TASK: CLIFFSIDE RUN track geometry — Catmull-Rom loop, dense samples, curvature, queries.
// One non-crossing coastal loop: long straight, braking zone, hairpin, S-bend, final straight.
const TRACK_POINTS = [
  [0, 0], [1500, 0], [3000, -40], [4250, 130], [4980, 520], [5260, 920],
  [5140, 1300], [4720, 1500], [4180, 1400], [3940, 1040], [3580, 1500],
  [3040, 1860], [2080, 1960], [1180, 1760], [580, 1300], [330, 790], [140, 330]
];
function catmullPoint(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
  ];
}
function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const per = 84;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < per; j++) raw.push(catmullPoint(p0, p1, p2, p3, j / per));
  }
  const count = raw.length;
  const samples = [];
  let total = 0;
  for (let i = 0; i < count; i++) {
    const prev = raw[(i + count - 1) % count], cur = raw[i], next = raw[(i + 1) % count];
    if (i > 0) total += Math.hypot(cur[0] - raw[i - 1][0], cur[1] - raw[i - 1][1]);
    const tx = next[0] - prev[0], ty = next[1] - prev[1];
    const tl = Math.hypot(tx, ty) || 1;
    samples.push({
      x: cur[0], y: cur[1],
      tx: tx / tl, ty: ty / tl,
      nx: -ty / tl, ny: tx / tl,
      s: total, curv: 0
    });
  }
  const ds = total / count;
  for (let i = 0; i < count; i++) {
    const a = samples[(i + count - 6) % count], b = samples[(i + 6) % count];
    const angA = Math.atan2(a.ty, a.tx), angB = Math.atan2(b.ty, b.tx);
    samples[i].curv = wrapAngle(angB - angA) / (12 * ds);
  }
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, apexIdx = 0, apexCurv = 0;
  for (let i = 0; i < count; i++) {
    const sm = samples[i];
    if (sm.x < minX) minX = sm.x; if (sm.x > maxX) maxX = sm.x;
    if (sm.y < minY) minY = sm.y; if (sm.y > maxY) maxY = sm.y;
    if (sm.x > 4400 && Math.abs(sm.curv) > apexCurv) { apexCurv = Math.abs(sm.curv); apexIdx = i; }
  }
  return { samples, count, length: total, ds, minX, minY, maxX, maxY, apexIdx };
}
function trackAt(track, idx) {
  const c = track.count;
  return track.samples[((idx % c) + c) % c];
}
function queryTrack(track, x, y, hintIdx) {
  const c = track.count, sm = track.samples;
  let best = -1, bestD = Infinity;
  if (hintIdx !== undefined && hintIdx >= 0) {
    for (let o = -50; o <= 50; o++) {
      const i = (((hintIdx + o) % c) + c) % c;
      const d = dist2(x, y, sm[i].x, sm[i].y);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (bestD < 400 * 400) return finishQuery(track, best, x, y);
  }
  for (let i = 0; i < c; i += 7) {
    const d = dist2(x, y, sm[i].x, sm[i].y);
    if (d < bestD) { bestD = d; best = i; }
  }
  for (let o = -7; o <= 7; o++) {
    const i = (((best + o) % c) + c) % c;
    const d = dist2(x, y, sm[i].x, sm[i].y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return finishQuery(track, best, x, y);
}
function finishQuery(track, idx, x, y) {
  const sm = track.samples[idx];
  const dx = x - sm.x, dy = y - sm.y;
  return { idx, s: sm.s, lateral: dx * sm.nx + dy * sm.ny, along: dx * sm.tx + dy * sm.ty, curv: sm.curv };
}
