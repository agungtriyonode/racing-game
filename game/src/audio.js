// TASK: tiny synthesized audio — engine hum, countdown beeps, boost and refusal buzz. No files.
let audioCtx = null;
let engineOsc = null;
let engineGain = null;
function ensureAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = audioCtx.createOscillator();
    engineGain = audioCtx.createGain();
    engineOsc.type = 'sawtooth';
    engineGain.gain.value = 0;
    engineOsc.connect(engineGain);
    engineGain.connect(audioCtx.destination);
    engineOsc.start();
  } catch (e) { audioCtx = null; }
}
function beep(freq, dur, type, vol) {
  if (!audioCtx) return;
  try {
    const o = audioCtx.createOscillator(), gn = audioCtx.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    gn.gain.value = vol || 0.06;
    o.connect(gn); gn.connect(audioCtx.destination);
    o.start();
    gn.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio is decoration only */ }
}
function updateEngineAudio(world) {
  if (!audioCtx || !engineOsc) return;
  const sp = carSpeeds(world.cars[0]);
  const on = world.state === 'racing';
  engineOsc.frequency.value = 55 + Math.abs(sp.vf) * 0.32;
  engineGain.gain.value = on ? 0.028 : 0;
}
function drainAudioEvents(world) {
  for (const ev of world.events) {
    if (ev.type === 'boost' && ev.car.isPlayer) beep(220, 0.28, 'sawtooth', 0.09);
    if (ev.type === 'buzz') beep(88, 0.09, 'square', 0.07);
  }
  world.events.length = 0;
}
