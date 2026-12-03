// TASK: all drawing — baked cliffside track layer, skid marks, cars, draft ribbons, HUD, menus.
function bakeTrackLayer(world) {
  const track = world.track;
  const pad = 320;
  const w = Math.ceil(track.maxX - track.minX + pad * 2);
  const h = Math.ceil(track.maxY - track.minY + pad * 2);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  const ox = -track.minX + pad, oy = -track.minY + pad;
  g.fillStyle = PALETTE.grass;
  g.fillRect(0, 0, w, h);
  const rng = makeRng(777);
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = rng() > 0.5 ? PALETTE.grassDark : '#35562f';
    g.fillRect(rng() * w, rng() * h, 3, 3);
  }
  g.fillStyle = PALETTE.sea;
  g.beginPath();
  g.ellipse(track.maxX + ox - 60, 760 + oy, 560, 1050, 0.25, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PALETTE.seaDeep;
  g.beginPath();
  g.ellipse(track.maxX + ox + 190, 760 + oy, 430, 900, 0.25, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PALETTE.cliff;
  g.beginPath();
  g.ellipse(4870 + ox, 1120 + oy, 330, 260, 0.4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PALETTE.sand;
  g.beginPath();
  g.ellipse(4870 + ox, 1120 + oy, 210, 160, 0.4, 0, Math.PI * 2);
  g.fill();
  const path = new Path2D();
  track.samples.forEach((sm, i) => {
    if (i === 0) path.moveTo(sm.x + ox, sm.y + oy);
    else path.lineTo(sm.x + ox, sm.y + oy);
  });
  path.closePath();
  g.strokeStyle = PALETTE.asphaltEdge;
  g.lineWidth = TRACK_WIDTH + 22;
  g.lineJoin = 'round';
  g.stroke(path);
  for (const side of [-1, 1]) {
    for (const pass of [0, 1]) {
      const kerb = new Path2D();
      track.samples.forEach((sm, i) => {
        const px = sm.x + sm.nx * side * (TRACK_WIDTH / 2 + 5) + ox;
        const py = sm.y + sm.ny * side * (TRACK_WIDTH / 2 + 5) + oy;
        if (i === 0) kerb.moveTo(px, py); else kerb.lineTo(px, py);
      });
      kerb.closePath();
      g.strokeStyle = pass === 0 ? PALETTE.kerbRed : PALETTE.kerbWhite;
      g.lineWidth = 10;
      g.setLineDash([30, 30]);
      g.lineDashOffset = pass * 30;
      g.stroke(kerb);
    }
  }
  g.setLineDash([]);
  g.strokeStyle = PALETTE.asphalt;
  g.lineWidth = TRACK_WIDTH;
  g.stroke(path);
  g.strokeStyle = 'rgba(216,213,204,0.35)';
  g.lineWidth = 3;
  g.setLineDash([24, 30]);
  g.stroke(path);
  g.setLineDash([]);
  const s0 = track.samples[0];
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = (i + r) % 2 === 0 ? '#101114' : '#e8e4da';
      const lat = -TRACK_WIDTH / 2 + i * (TRACK_WIDTH / 8);
      const along = r * 9 - 4;
      g.fillRect(s0.x + s0.nx * lat + s0.tx * along + ox - 1, s0.y + s0.ny * lat + s0.ty * along + oy - 4, TRACK_WIDTH / 8, 9);
    }
  }
  for (const off of [-120, -80, -40]) {
    const bi = ((world.track.apexIdx + off) % track.count + track.count) % track.count;
    const bs = track.samples[bi];
    g.save();
    g.translate(bs.x + bs.nx * (TRACK_WIDTH / 2 + 34) + ox, bs.y + bs.ny * (TRACK_WIDTH / 2 + 34) + oy);
    g.fillStyle = '#e8e4da';
    g.fillRect(-13, -17, 26, 34);
    g.fillStyle = PALETTE.kerbRed;
    const bars = off === -120 ? 3 : (off === -80 ? 2 : 1);
    for (let b = 0; b < bars; b++) g.fillRect(-13, -17 + b * 11, 26, 6);
    g.restore();
  }
  return { canvas: cv, ox, oy };
}
function makeSkidCanvas(world) {
  const track = world.track, pad = 320;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(track.maxX - track.minX + pad * 2);
  cv.height = Math.ceil(track.maxY - track.minY + pad * 2);
  return { canvas: cv, ctx: cv.getContext('2d'), ox: -track.minX + pad, oy: -track.minY + pad };
}
function addSkids(world, skid) {
  const g = skid.ctx;
  g.strokeStyle = 'rgba(16,16,18,0.5)';
  g.lineWidth = 5;
  g.lineCap = 'round';
  for (const car of world.cars) {
    const sp = carSpeeds(car);
    if (Math.abs(sp.vl) > 38 && Math.abs(sp.vf) > 120 && car.skidX !== undefined) {
      const bx = car.x - Math.cos(car.ang) * car.def.len * 0.36;
      const by = car.y - Math.sin(car.ang) * car.def.len * 0.36;
      g.beginPath();
      g.moveTo(car.skidX + skid.ox, car.skidY + skid.oy);
      g.lineTo(bx + skid.ox, by + skid.oy);
      g.stroke();
      car.skidX = bx; car.skidY = by;
    } else if (Math.abs(sp.vl) > 38 && Math.abs(sp.vf) > 120) {
      car.skidX = car.x - Math.cos(car.ang) * car.def.len * 0.36;
      car.skidY = car.y - Math.sin(car.ang) * car.def.len * 0.36;
    } else {
      car.skidX = undefined; car.skidY = undefined;
    }
  }
}
function drawCarShape(g, car, flicker) {
  const def = car.def, L = def.len, W = def.wid;
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath(); g.ellipse(2, 4, L * 0.55, W * 0.62, 0, 0, Math.PI * 2); g.fill();
  if (car.boosting) {
    g.fillStyle = flicker ? '#ffb02e' : '#ff7a26';
    g.beginPath();
    g.moveTo(-L / 2, -5); g.lineTo(-L / 2 - 16 - (flicker ? 5 : 0), 0); g.lineTo(-L / 2, 5);
    g.closePath(); g.fill();
  }
  g.fillStyle = def.color;
  if (def.id === 'KITE') {
    g.beginPath();
    g.moveTo(L / 2, 0); g.lineTo(-L / 4, -W / 2); g.lineTo(-L / 2, -W * 0.28);
    g.lineTo(-L / 2, W * 0.28); g.lineTo(-L / 4, W / 2);
    g.closePath(); g.fill();
    g.fillRect(-L / 2 - 2, -W / 2 - 2, 6, W + 4);
  } else if (def.id === 'ANCHOR') {
    g.fillRect(-L / 2, -W / 2, L, W);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(-L * 0.05, -W * 0.32, L * 0.3, W * 0.64);
    g.fillStyle = def.color;
    g.fillRect(L * 0.28, -W / 2 - 2, 5, W + 4);
  } else {
    g.fillRect(-L / 2 + 3, -W / 2, L - 6, W);
    g.fillRect(-L * 0.28, -W / 2 - 5, L * 0.4, 6);
    g.fillRect(-L * 0.28, W / 2 - 1, L * 0.4, 6);
    g.fillRect(-L / 2 - 2, -W / 2 - 3, 6, W + 6);
  }
  g.fillStyle = def.trim;
  g.fillRect(-2, -W * 0.2, L * 0.22, W * 0.4);
  g.fillStyle = car.braking ? '#ff2a1e' : 'rgba(255,42,30,0.35)';
  g.fillRect(-L / 2 - 3, -W * 0.34, 4, 6);
  g.fillRect(-L / 2 - 3, W * 0.34 - 6, 4, 6);
  if (car.isPlayer) {
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.strokeRect(-L / 2 - 5, -W / 2 - 5, L + 10, W + 10);
  }
}
function drawDraftRibbons(g, world) {
  g.save();
  g.strokeStyle = 'rgba(140,220,255,0.55)';
  g.lineWidth = 2.5;
  for (const car of world.cars) {
    if (!car.drafting || !car.draftLeader) continue;
    const lead = car.draftLeader;
    for (const off of [-11, 0, 11]) {
      g.beginPath();
      const steps = 7;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const wob = Math.sin(t * 9 + world.step * 0.35 + off) * 5 * t;
        const px = lerp(lead.x - Math.cos(lead.ang) * lead.def.len / 2, car.x + Math.cos(car.ang) * car.def.len / 2, t) + -Math.sin(car.ang) * (off + wob);
        const py = lerp(lead.y - Math.sin(lead.ang) * lead.def.len / 2, car.y + Math.sin(car.ang) * car.def.len / 2, t) + Math.cos(car.ang) * (off + wob);
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.stroke();
    }
  }
  g.restore();
}
function bigText(g, text, x, y, size, color, align) {
  g.font = '900 ' + size + 'px Arial, sans-serif';
  g.textAlign = align || 'left';
  g.lineWidth = Math.max(3, size / 8);
  g.strokeStyle = 'rgba(10,10,14,0.85)';
  g.strokeText(text, x, y);
  g.fillStyle = color;
  g.fillText(text, x, y);
  g.textAlign = 'left';
}
function drawHud(g, world) {
  const player = world.cars[0];
  const pos = playerPosition(world);
  bigText(g, pos + ' / ' + world.cars.length, 22, 52, 44, PALETTE.hudText);
  bigText(g, 'POSITION', 24, 76, 15, PALETTE.hudDim);
  const lapShow = Math.min(player.lap, RACE_LAPS);
  bigText(g, 'LAP ' + lapShow + ' / ' + RACE_LAPS, VIEW_W / 2, 44, 30, PALETTE.hudText, 'center');
  if (player.lap >= RACE_LAPS && !player.finished && world.state === 'racing') {
    bigText(g, 'FINAL LAP', VIEW_W / 2, 76, 19, PALETTE.meterFill, 'center');
  }
  const sp = carSpeeds(player);
  bigText(g, String(Math.max(0, Math.round(sp.vf * 0.36))), VIEW_W - 118, VIEW_H - 26, 46, PALETTE.hudText);
  bigText(g, 'km/h', VIEW_W - 62, VIEW_H - 26, 17, PALETTE.hudDim);
  const mw = 300, mx = (VIEW_W - mw) / 2, my = VIEW_H - 40;
  g.fillStyle = PALETTE.meterBack;
  g.fillRect(mx, my, mw, 17);
  g.fillStyle = player.meter >= 1 ? (world.step % 20 < 12 ? '#ffd94a' : PALETTE.meterFill) : PALETTE.meterFill;
  g.fillRect(mx, my, mw * player.meter, 17);
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.strokeRect(mx, my, mw, 17);
  bigText(g, 'PRESSURE', mx - 8, my + 15, 16, PALETTE.hudText, 'right');
  if (player.meter >= 1 && world.state === 'racing') bigText(g, 'SPACE — BOOST!', VIEW_W / 2, my - 12, 19, '#ffd94a', 'center');
  if (player.dirtyAir) bigText(g, 'DIRTY AIR', VIEW_W / 2, my - 34, 17, '#ff5147', 'center');
  drawMinimap(g, world);
}
function drawMinimap(g, world) {
  const track = world.track;
  const mw = 176, mh = 116, mx = VIEW_W - mw - 16, my = 14;
  g.fillStyle = 'rgba(10,12,16,0.62)';
  g.fillRect(mx, my, mw, mh);
  const sx = mw / (track.maxX - track.minX), sy = mh / (track.maxY - track.minY);
  const sc = Math.min(sx, sy) * 0.92;
  g.strokeStyle = 'rgba(232,228,218,0.8)';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < track.count; i += 9) {
    const sm = track.samples[i];
    const px = mx + 6 + (sm.x - track.minX) * sc, py = my + 6 + (sm.y - track.minY) * sc;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.stroke();
  for (const car of world.cars) {
    g.fillStyle = car.isPlayer ? '#ffffff' : car.def.color;
    g.beginPath();
    g.arc(mx + 6 + (car.x - track.minX) * sc, my + 6 + (car.y - track.minY) * sc, car.isPlayer ? 4 : 3, 0, Math.PI * 2);
    g.fill();
  }
}
function drawCountdown(g, world) {
  const n = Math.ceil(world.countSteps / 66);
  g.fillStyle = 'rgba(8,8,12,0.35)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = world.countSteps < (3 - i) * 66 ? '#ff2a1e' : 'rgba(255,255,255,0.25)';
    g.beginPath(); g.arc(VIEW_W / 2 - 44 + i * 44, 150, 15, 0, Math.PI * 2); g.fill();
  }
  if (world.countSteps > 0) bigText(g, String(clamp(n, 1, 3)), VIEW_W / 2, 260, 90, '#ffffff', 'center');
}
function drawResults(g, world) {
  g.fillStyle = 'rgba(8,8,12,0.66)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  bigText(g, 'FINISH', VIEW_W / 2, 96, 52, '#ffd94a', 'center');
  const st = sortStandings(world);
  const player = world.cars[0];
  st.forEach((car, i) => {
    const y = 150 + i * 46;
    const label = (i + 1) + '.  ' + car.def.name + (car.isPlayer ? '  (YOU)' : '');
    let time;
    if (car.finished) time = raceTimeText(car.finishStep);
    else time = '+' + Math.max(0, (player.finishStep - world.step) / SIM_FPS + (player.progress - car.progress) * world.track.ds / 300).toFixed(1) + 's';
    bigText(g, label, VIEW_W / 2 - 190, y, 27, car.isPlayer ? '#ffffff' : PALETTE.hudDim);
    bigText(g, time, VIEW_W / 2 + 190, y, 27, car.isPlayer ? '#ffffff' : PALETTE.hudDim, 'right');
  });
  bigText(g, 'PRESS R — REMATCH', VIEW_W / 2, 420, 22, PALETTE.hudText, 'center');
}
function drawScene(g, world, baked, skid, cam) {
  const track = world.track, pad = 320;
  g.fillStyle = PALETTE.seaDeep;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.save();
  g.translate(VIEW_W / 2, VIEW_H / 2);
  g.scale(cam.zoom, cam.zoom);
  g.translate(-cam.x, -cam.y);
  g.drawImage(baked.canvas, track.minX - pad, track.minY - pad);
  g.drawImage(skid.canvas, track.minX - pad, track.minY - pad);
  drawDraftRibbons(g, world);
  for (const car of world.cars) {
    g.save();
    g.translate(car.x, car.y);
    g.rotate(car.ang);
    drawCarShape(g, car, world.step % 8 < 4);
    g.restore();
  }
  g.restore();
  drawHud(g, world);
  if (world.state === 'countdown') drawCountdown(g, world);
  if (world.state === 'finished') drawResults(g, world);
}
