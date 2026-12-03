// TASK: small math helpers used across sim and render.
function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function angleLerp(a, b, t) {
  return a + wrapAngle(b - a) * t;
}
function dist2(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
}
function smoothstep(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}
