// TASK: deterministic seeded random generators — the sim never uses Math.random.
function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function rngNext() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}
function makeStreamRng(seed, stream) {
  return makeRng((seed ^ (stream * 2654435761)) >>> 0);
}
function rngRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}
function rngPick(rng, arr) {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}
