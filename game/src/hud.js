// HUD and menu screens: lap/position readouts, tower, minimap,
// speedometer, item slot, title, how-to, pause and podium.
import {
  GAME_TITLE,
  ITEM_DEFS,
  PLAYER_COLORS,
  TOTAL_LAPS,
  formatTime,
  ordinal,
  roundedRectPath,
} from "./config.js";

const FONT = "'Trebuchet MS', Verdana, sans-serif";

function panel(ctx, x, y, w, h, alpha = 0.78) {
  roundedRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = `rgba(36,19,50,${alpha})`;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(255,246,229,0.55)";
  ctx.stroke();
}

function bigText(ctx, text, x, y, size, color = "#fff6e5", align = "left") {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(3, size / 9);
  ctx.strokeStyle = "rgba(36,19,50,0.85)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, state, w, h, time) {
  const player = state.player;
  // Top-left: lap and position, big enough to read at thumbnail size.
  panel(ctx, 18, 16, 252, 104);
  bigText(ctx, `LAP ${player.lap}/${TOTAL_LAPS}`, 36, 48, 40, "#ffc53d");
  bigText(
    ctx,
    `${ordinal(player.position)} of 8`,
    36,
    94,
    30,
    player.position === 1 ? "#7bf1a8" : "#fff6e5",
  );
  // Top-center: race clock and best lap.
  panel(ctx, w / 2 - 128, 16, 256, 66);
  bigText(ctx, formatTime(state.raceTime), w / 2, 40, 34, "#fff6e5", "center");
  ctx.font = `700 16px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd6a5";
  ctx.fillText(
    player.bestLap ? `BEST LAP ${formatTime(player.bestLap)}` : "3 LAPS · BEAT THE SUNSET",
    w / 2,
    68,
  );
  drawPositionTower(ctx, state, w);
  drawMinimap(ctx, state, 18, h - 196, 218, 178);
  drawItemSlot(ctx, state, 252, h - 140, time);
  drawSpeedometer(ctx, state, w - 118, h - 104);
  drawCenterMessage(ctx, state, w, h, time);
  drawControlsHint(ctx, w, h, state);
}

function drawPositionTower(ctx, state, w) {
  const x = w - 218;
  const y = 16;
  panel(ctx, x, y, 200, 34 + 8 * 31);
  ctx.font = `900 17px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffc53d";
  ctx.fillText("POSITIONS", x + 16, y + 20);
  state.standings.forEach((kart, i) => {
    const rowY = y + 52 + i * 31;
    if (kart.isPlayer) {
      roundedRectPath(ctx, x + 8, rowY - 14, 184, 28, 9);
      ctx.fillStyle = "rgba(255,77,109,0.9)";
      ctx.fill();
    }
    ctx.font = `900 19px ${FONT}`;
    ctx.fillStyle = "#fff6e5";
    ctx.fillText(`${i + 1}`, x + 16, rowY);
    ctx.fillStyle = kart.color;
    ctx.beginPath();
    ctx.arc(x + 48, rowY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fff6e5";
    ctx.stroke();
    ctx.font = `800 17px ${FONT}`;
    ctx.fillStyle = "#fff6e5";
    ctx.fillText(kart.name, x + 66, rowY);
    if (kart.finished) {
      ctx.font = `700 13px ${FONT}`;
      ctx.fillStyle = "#7bf1a8";
      ctx.textAlign = "right";
      ctx.fillText(formatTime(kart.finishTime), x + 188, rowY);
      ctx.textAlign = "left";
    }
  });
}

function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h, 0.72);
  const pts = state.track.points;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const scale = Math.min((w - 30) / (maxX - minX), (h - 48) / (maxY - minY));
  const ox = x + w / 2 - ((minX + maxX) / 2) * scale;
  const oy = y + h / 2 + 12 - ((minY + maxY) / 2) * scale;
  const mapX = (wx) => ox + wx * scale;
  const mapY = (wy) => oy + wy * scale;
  ctx.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) ctx.moveTo(mapX(p.x), mapY(p.y));
    else ctx.lineTo(mapX(p.x), mapY(p.y));
  });
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#fff6e5";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = "#3d3a52";
  ctx.lineWidth = 5.5;
  ctx.stroke();
  // Finish tick.
  const start = pts[0];
  ctx.fillStyle = "#ffc53d";
  ctx.fillRect(mapX(start.x) - 3, mapY(start.y) - 8, 6, 16);
  for (const kart of state.karts) {
    ctx.fillStyle = kart.color;
    ctx.beginPath();
    ctx.arc(mapX(kart.x), mapY(kart.y), kart.isPlayer ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = kart.isPlayer ? "#ffffff" : "rgba(36,19,50,0.8)";
    ctx.stroke();
  }
  ctx.font = `900 13px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffc53d";
  ctx.fillText("TRACK MAP", x + 14, y + 17);
}

function drawItemSlot(ctx, state, x, y, time) {
  const size = 100;
  panel(ctx, x, y, size, size, 0.82);
  const item = state.player.item ? ITEM_DEFS[state.player.item] : null;
  if (item) {
    const pulse = 1 + Math.sin(time * 6) * 0.05;
    ctx.save();
    ctx.translate(x + size / 2, y + 40);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#fff6e5";
    ctx.stroke();
    bigText(ctx, item.icon, 0, 2, 36, "#241332", "center");
    ctx.restore();
    bigText(ctx, item.short, x + size / 2, y + 82, 19, "#fff6e5", "center");
  } else {
    ctx.font = `900 30px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,246,229,0.4)";
    ctx.fillText("?", x + size / 2, y + 42);
    ctx.font = `800 13px ${FONT}`;
    ctx.fillText("ITEM", x + size / 2, y + 80);
  }
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd6a5";
  ctx.fillText("SPACE = USE", x + size / 2, y + size + 13);
}

function drawSpeedometer(ctx, state, cx, cy) {
  const speed = Math.abs(state.player.speed);
  const kmh = Math.round(speed * 0.36);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, 84, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(36,19,50,0.8)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,246,229,0.55)";
  ctx.stroke();
  const startA = Math.PI * 0.78;
  const endA = Math.PI * 2.22;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,246,229,0.25)";
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(0, 0, 64, startA, endA);
  ctx.stroke();
  const frac = Math.min(1, speed / 492);
  const grad = ctx.createLinearGradient(-64, 0, 64, 0);
  grad.addColorStop(0, "#19c2b8");
  grad.addColorStop(0.6, "#ffc53d");
  grad.addColorStop(1, "#ff4d6d");
  ctx.strokeStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 64, startA, startA + (endA - startA) * frac);
  ctx.stroke();
  bigText(ctx, `${kmh}`, 0, -6, 46, "#fff6e5", "center");
  ctx.font = `800 15px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd6a5";
  ctx.fillText("km/h", 0, 26);
  if (state.player.boostT > 0) {
    bigText(ctx, "BOOST!", 0, 50, 19, "#ffc53d", "center");
  } else if (state.player.drifting) {
    bigText(ctx, "DRIFT!", 0, 50, 19, "#57c7d8", "center");
  }
  ctx.restore();
}

function drawControlsHint(ctx, w, h, state) {
  if (state.shot) return;
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,246,229,0.85)";
  ctx.fillText(
    "WASD / arrows drive · SHIFT drift · SPACE item · P pause · M mute",
    w / 2,
    h - 14,
  );
}

function drawCenterMessage(ctx, state, w, h, time) {
  if (state.countdownText) {
    const scale = 1 + Math.max(0, state.countdownPulse || 0) * 0.35;
    ctx.save();
    ctx.translate(w / 2, h * 0.29);
    ctx.scale(scale, scale);
    bigText(
      ctx,
      state.countdownText,
      0,
      0,
      state.countdownText === "GO!" ? 120 : 110,
      state.countdownText === "GO!" ? "#7bf1a8" : "#ffc53d",
      "center",
    );
    ctx.restore();
  }
  if (state.itemPopup && state.itemPopupT > 0) {
    const def = ITEM_DEFS[state.itemPopup];
    const pop = Math.min(1, (2.4 - state.itemPopupT) * 5);
    ctx.save();
    ctx.translate(w / 2, 128);
    ctx.scale(0.7 + pop * 0.3, 0.7 + pop * 0.3);
    panel(ctx, -238, -44, 476, 88, 0.88);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(-182, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#fff6e5";
    ctx.stroke();
    bigText(ctx, def.icon, -182, 2, 38, "#241332", "center");
    bigText(ctx, def.name.toUpperCase() + "!", 24, -13, 34, "#fff6e5", "center");
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd6a5";
    ctx.fillText(`${def.blurb}  Press SPACE!`, 24, 22);
    ctx.restore();
  } else if (state.message && state.messageT > 0) {
    bigText(ctx, state.message, w / 2, 132, 44, "#fff6e5", "center");
  }
}

export function getButtons(state, w, h) {
  if (state.mode === "title") {
    return [
      { id: "start", label: "▶  START RACE", x: w / 2 - 190, y: h * 0.545, w: 380, h: 68 },
      { id: "how", label: "HOW TO PLAY", x: w / 2 - 190, y: h * 0.545 + 84, w: 380, h: 56 },
    ];
  }
  if (state.mode === "how") {
    return [
      { id: "back", label: "◀  BACK", x: w / 2 - 150, y: h - 108, w: 300, h: 58 },
    ];
  }
  if (state.mode === "pause") {
    return [
      { id: "resume", label: "▶  RESUME", x: w / 2 - 170, y: h * 0.44, w: 340, h: 62 },
      { id: "restart", label: "↻  RESTART RACE", x: w / 2 - 170, y: h * 0.44 + 78, w: 340, h: 62 },
      { id: "title", label: "TITLE SCREEN", x: w / 2 - 170, y: h * 0.44 + 156, w: 340, h: 62 },
    ];
  }
  if (state.mode === "finish") {
    return [
      { id: "again", label: "↻  RACE AGAIN", x: w / 2 - 180, y: h - 96, w: 360, h: 64 },
    ];
  }
  return [];
}

export function getColorSwatches(w, h) {
  return PLAYER_COLORS.map((style, i) => ({
    index: i,
    style,
    x: w / 2 - 132 + i * 70,
    y: h * 0.545 + 162,
    r: 27,
  }));
}

function drawButtons(ctx, state, w, h, mouse) {
  for (const btn of getButtons(state, w, h)) {
    const hover =
      mouse.x >= btn.x && mouse.x <= btn.x + btn.w &&
      mouse.y >= btn.y && mouse.y <= btn.y + btn.h;
    ctx.save();
    if (hover) {
      ctx.translate(btn.x + btn.w / 2, btn.y + btn.h / 2);
      ctx.scale(1.045, 1.045);
      ctx.translate(-(btn.x + btn.w / 2), -(btn.y + btn.h / 2));
    }
    roundedRectPath(ctx, btn.x, btn.y + 6, btn.w, btn.h, 18);
    ctx.fillStyle = "rgba(36,19,50,0.55)";
    ctx.fill();
    const grad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
    if (btn.id === "start" || btn.id === "again" || btn.id === "resume") {
      grad.addColorStop(0, "#ff7a45");
      grad.addColorStop(1, "#ff4d6d");
    } else {
      grad.addColorStop(0, "#5b3a8e");
      grad.addColorStop(1, "#3d2766");
    }
    roundedRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 18);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#fff6e5";
    ctx.stroke();
    bigText(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 29, "#fff6e5", "center");
    ctx.restore();
  }
}

export function drawTitle(ctx, state, w, h, time, mouse) {
  const shadeGrad = ctx.createLinearGradient(0, 0, 0, h);
  shadeGrad.addColorStop(0, "rgba(59,20,74,0.42)");
  shadeGrad.addColorStop(0.55, "rgba(59,20,74,0.12)");
  shadeGrad.addColorStop(1, "rgba(36,19,50,0.55)");
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(0, 0, w, h);
  // Setting sun behind the title.
  const sunY = h * 0.3 + Math.sin(time * 0.8) * 4;
  const sun = ctx.createRadialGradient(w / 2, sunY, 10, w / 2, sunY, 210);
  sun.addColorStop(0, "rgba(255,214,120,0.95)");
  sun.addColorStop(0.45, "rgba(255,138,76,0.75)");
  sun.addColorStop(1, "rgba(255,77,109,0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(w / 2, sunY, 210, 0, Math.PI * 2);
  ctx.fill();
  bigText(ctx, "SUNSET KART", w / 2, h * 0.2, 92, "#fff6e5", "center");
  bigText(ctx, "GRAND PRIX", w / 2, h * 0.2 + 86, 92, "#ffc53d", "center");
  ctx.font = `800 24px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff6e5";
  ctx.fillText("8 racers · 3 laps · one golden sunset", w / 2, h * 0.2 + 148);
  drawButtons(ctx, state, w, h, mouse);
  // Kart color picker.
  ctx.font = `900 18px ${FONT}`;
  ctx.fillStyle = "#fff6e5";
  ctx.fillText("YOUR KART COLOR", w / 2, h * 0.545 + 152);
  for (const sw of getColorSwatches(w, h)) {
    const selected = state.selectedColor === sw.index;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y + 26, sw.r, 0, Math.PI * 2);
    ctx.fillStyle = sw.style.color;
    ctx.fill();
    ctx.lineWidth = selected ? 6 : 3;
    ctx.strokeStyle = selected ? "#ffffff" : "rgba(255,246,229,0.6)";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sw.x, sw.y + 26, 11, 0, Math.PI * 2);
    ctx.fillStyle = sw.style.accent;
    ctx.fill();
  }
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = "rgba(255,246,229,0.9)";
  ctx.fillText(
    "WASD / arrows drive · SHIFT drift · SPACE item · click canvas = item",
    w / 2,
    h - 26,
  );
}

export function drawHowTo(ctx, state, w, h, mouse) {
  ctx.fillStyle = "rgba(36,19,50,0.72)";
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 430, 54, 860, h - 190, 0.92);
  bigText(ctx, "HOW TO PLAY", w / 2, 104, 48, "#ffc53d", "center");
  const lines = [
    ["W A S D / Arrow keys", "Accelerate, steer and brake"],
    ["SHIFT (while turning)", "Drift — release for a mini-turbo"],
    ["SPACE / E / mouse click", "Use the item in your slot"],
    ["P", "Pause        M  Mute sound"],
    ["", ""],
    ["★ Starfruit Turbo", "A juicy burst of speed"],
    ["◉ Coconut Shield", "Blocks one slip or stun"],
    ["◠ Mango Peel", "Drop it behind you — rivals spin!"],
    ["♪ Bubble Horn", "Stuns every rival beside you"],
    ["", ""],
    ["Golden ? boxes", "Drive through them to grab an item"],
    ["Sand & grass", "Slow you down — stay on the asphalt!"],
    ["3 laps, 8 racers", "First across the finish line wins"],
  ];
  ctx.textBaseline = "middle";
  lines.forEach(([left, right], i) => {
    const y = 158 + i * 34;
    ctx.font = `900 21px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillStyle = "#7bf1a8";
    ctx.fillText(left, w / 2 - 24, y);
    ctx.font = `700 21px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff6e5";
    ctx.fillText(right, w / 2 + 24, y);
  });
  drawButtons(ctx, state, w, h, mouse);
}

export function drawPause(ctx, state, w, h, mouse) {
  ctx.fillStyle = "rgba(36,19,50,0.66)";
  ctx.fillRect(0, 0, w, h);
  bigText(ctx, "PAUSED", w / 2, h * 0.3, 76, "#ffc53d", "center");
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff6e5";
  ctx.fillText(
    `Lap ${state.player.lap}/${TOTAL_LAPS} · ${ordinal(state.player.position)} of 8 · ${formatTime(state.raceTime)}`,
    w / 2,
    h * 0.3 + 58,
  );
  drawButtons(ctx, state, w, h, mouse);
}

export function drawFinish(ctx, state, w, h, mouse, time) {
  ctx.fillStyle = "rgba(36,19,50,0.45)";
  ctx.fillRect(0, 0, w, h);
  const player = state.player;
  const won = player.position === 1;
  bigText(
    ctx,
    won ? "🏆 YOU WIN!" : `FINISHED ${ordinal(player.position).toUpperCase()}!`,
    w / 2,
    74,
    72,
    won ? "#ffc53d" : "#fff6e5",
    "center",
  );
  ctx.font = `800 23px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff6e5";
  ctx.fillText(
    won
      ? "First across the line as the sun sets — champion of the coast!"
      : "The sunset waits for no kart. Run it back?",
    w / 2,
    122,
  );
  // Podium steps for the top three.
  const top = state.standings.slice(0, 3);
  const steps = [
    { kart: top[1], x: w / 2 - 300, hgt: 96, medal: "🥈" },
    { kart: top[0], x: w / 2 - 105, hgt: 142, medal: "🥇" },
    { kart: top[2], x: w / 2 + 90, hgt: 68, medal: "🥉" },
  ];
  const baseY = 356;
  for (const step of steps) {
    if (!step.kart) continue;
    roundedRectPath(ctx, step.x, baseY - step.hgt, 195, step.hgt, 12);
    ctx.fillStyle = step.kart.isPlayer ? "rgba(255,77,109,0.92)" : "rgba(91,58,142,0.92)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fff6e5";
    ctx.stroke();
    bigText(ctx, step.medal, step.x + 168, baseY - step.hgt + 26, 34, "#fff6e5", "center");
    ctx.fillStyle = step.kart.color;
    ctx.beginPath();
    ctx.arc(step.x + 97, baseY - step.hgt - 6, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#fff6e5";
    ctx.stroke();
    bigText(ctx, step.kart.name, step.x + 97, baseY - step.hgt + 30, 24, "#fff6e5", "center");
    ctx.font = `700 17px ${FONT}`;
    ctx.fillStyle = "#ffd6a5";
    ctx.textAlign = "center";
    ctx.fillText(
      step.kart.finishTime ? formatTime(step.kart.finishTime) : "racing…",
      step.x + 97,
      baseY - step.hgt + 58,
    );
  }
  // Full results table under the podium.
  panel(ctx, w / 2 - 330, 372, 660, 8 * 26 + 18, 0.9);
  state.standings.forEach((kart, i) => {
    const y = 372 + 28 + i * 26;
    ctx.font = `900 18px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillStyle = kart.isPlayer ? "#ffc53d" : "#fff6e5";
    ctx.fillText(`${i + 1}.`, w / 2 - 300, y);
    ctx.fillStyle = kart.color;
    ctx.beginPath();
    ctx.arc(w / 2 - 252, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = kart.isPlayer ? "#ffc53d" : "#fff6e5";
    ctx.fillText(kart.name, w / 2 - 232, y);
    ctx.textAlign = "right";
    ctx.fillText(
      kart.finishTime ? formatTime(kart.finishTime) : `Lap ${kart.lap}`,
      w / 2 + 300,
      y,
    );
  });
  drawButtons(ctx, state, w, h, mouse);
}

