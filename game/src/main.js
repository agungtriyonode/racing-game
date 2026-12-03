// TASK: boot, keyboard and mouse input, car-select menu, camera, and the fixed-step main loop.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const keysDown = {};
let appMode = 'menu';
let menuPick = 2;
let world = null;
let baked = null;
let skid = null;
let lastCountMark = 99;
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keysDown[e.key.toLowerCase()] = true;
  ensureAudio();
  if (appMode === 'menu') {
    if (e.key === 'ArrowLeft') menuPick = (menuPick + CAR_ORDER.length - 1) % CAR_ORDER.length;
    if (e.key === 'ArrowRight') menuPick = (menuPick + 1) % CAR_ORDER.length;
    if (e.key === 'Enter') startRace(CAR_ORDER[menuPick]);
  } else if (world && world.state === 'finished' && (e.key === 'r' || e.key === 'R')) {
    startRace(world.cars[0].def.id);
  }
});
addEventListener('keyup', (e) => { keysDown[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keysDown) keysDown[k] = false; });
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  if (appMode !== 'menu') return;
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * (VIEW_W / r.width);
  const my = (e.clientY - r.top) * (VIEW_H / r.height);
  for (let i = 0; i < 3; i++) {
    const x = 65 + i * 290;
    if (mx >= x && mx <= x + 270 && my >= 205 && my <= 385) {
      menuPick = i;
      startRace(CAR_ORDER[i]);
    }
  }
});
function sampleInput() {
  const left = keysDown['a'] || keysDown['arrowleft'];
  const right = keysDown['d'] || keysDown['arrowright'];
  return {
    steer: (left ? -1 : 0) + (right ? 1 : 0),
    throttle: (keysDown['w'] || keysDown['arrowup']) ? 1 : 0,
    brake: !!(keysDown['s'] || keysDown['arrowdown']),
    boost: !!keysDown[' ']
  };
}
function startRace(defId) {
  world = createWorld(20261203, defId);
  baked = bakeTrackLayer(world);
  skid = makeSkidCanvas(world);
  lastCountMark = 99;
  appMode = 'race';
}
function camFor(world) {
  const p = world.cars[0];
  const sp = carSpeeds(p);
  return {
    x: p.x + sp.fx * sp.vf * 0.34,
    y: p.y + sp.fy * sp.vf * 0.34,
    zoom: lerp(1, 0.85, clamp(Math.abs(sp.vf) / 520, 0, 1))
  };
}
function drawMenu(g) {
  g.fillStyle = '#141a16';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.fillStyle = PALETTE.seaDeep;
  g.fillRect(0, 0, VIEW_W, 120);
  bigText(g, 'SLIPSTREAM', VIEW_W / 2, 72, 58, '#ffd94a', 'center');
  bigText(g, 'THE LAST CORNER — CLIFFSIDE RUN · 3 LAPS · 5 CARS', VIEW_W / 2, 104, 19, PALETTE.hudText, 'center');
  bigText(g, 'Follow a rival to charge PRESSURE — spend it on one boost. Too close into a corner? DIRTY AIR.', VIEW_W / 2, 152, 17, PALETTE.hudDim, 'center');
  bigText(g, 'CHOOSE YOUR CAR', VIEW_W / 2, 190, 20, PALETTE.hudText, 'center');
  CAR_ORDER.forEach((id, i) => {
    const def = CAR_DEFS[id];
    const x = 65 + i * 290, y = 205, w = 270, h = 180;
    g.fillStyle = i === menuPick ? 'rgba(255,217,74,0.14)' : 'rgba(255,255,255,0.05)';
    g.fillRect(x, y, w, h);
    g.strokeStyle = i === menuPick ? '#ffd94a' : 'rgba(255,255,255,0.3)';
    g.lineWidth = 2;
    g.strokeRect(x, y, w, h);
    g.save();
    g.translate(x + w / 2, y + 52);
    g.scale(1.7, 1.7);
    drawCarShape(g, { def, braking: false, boosting: false, isPlayer: false }, false);
    g.restore();
    bigText(g, def.name, x + w / 2, y + 108, 26, '#ffffff', 'center');
    const stats = [['TOP SPEED', def.topSpeed / 560], ['ACCEL', def.accel / 520], ['GRIP', def.latAccel / 300]];
    stats.forEach((row, r) => {
      bigText(g, row[0], x + 18, y + 132 + r * 16, 11, PALETTE.hudDim);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(x + 96, y + 124 + r * 16, 150, 8);
      g.fillStyle = def.color;
      g.fillRect(x + 96, y + 124 + r * 16, 150 * clamp(row[1], 0, 1), 8);
    });
  });
  bigText(g, 'W A S D / ARROWS — DRIVE · SPACE — PRESSURE BOOST · R — REMATCH', VIEW_W / 2, 428, 18, PALETTE.hudText, 'center');
  bigText(g, CAR_DEFS[CAR_ORDER[menuPick]].blurb, VIEW_W / 2, 462, 17, PALETTE.meterFill, 'center');
  bigText(g, 'CLICK A CAR OR ARROWS + ENTER', VIEW_W / 2, 500, 15, PALETTE.hudDim, 'center');
}
function frame(now) {
  requestAnimationFrame(frame);
  if (appMode === 'menu') { drawMenu(ctx); return; }
  if (!world) return;
  if (world.state === 'countdown') {
    const mark = Math.ceil(world.countSteps / 66);
    if (mark !== lastCountMark) { lastCountMark = mark; beep(440, 0.12, 'square', 0.07); }
  }
  const input = sampleInput();
  for (let i = 0; i < 2; i++) {
    stepWorld(world, input, SIM_DT);
    addSkids(world, skid);
  }
  if (world.state === 'racing' && lastCountMark !== 0) { lastCountMark = 0; beep(880, 0.3, 'square', 0.08); }
  drainAudioEvents(world);
  updateEngineAudio(world);
  drawScene(ctx, world, baked, skid, camFor(world));
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam && SHOT_SCRIPTS[shotParam]) {
  world = createWorld(20261203, 'VOLT');
  baked = bakeTrackLayer(world);
  skid = makeSkidCanvas(world);
  appMode = 'race';
  runShot(world, shotParam, skid);
  drawScene(ctx, world, baked, skid, camFor(world));
  window.__shotReady = true;
  document.documentElement.setAttribute('data-ready', '1');
} else {
  requestAnimationFrame(frame);
}
