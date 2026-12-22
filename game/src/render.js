// World rendering: sunset ocean, sandy island, circuit, grandstand,
// item boxes, hazards, particles and detailed top-down karts.
import { PALETTE, roundedRectPath, shade } from "./config.js";
import { pointAt } from "./track.js";

export function drawWorld(ctx, state, w, h, time) {
  const cam = state.camera;
  drawOcean(ctx, w, h, cam, time);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawIsland(ctx, time);
  drawDecorations(ctx, state.track, cam, w, h);
  drawTrack(ctx, state.track, time);
  drawGrandstand(ctx, state.track, time);
  drawStartBanner(ctx, state.track);
  drawHazards(ctx, state, time);
  drawItemBoxes(ctx, state, time);
  drawParticles(ctx, state.particles, false);
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, time);
  drawParticles(ctx, state.particles, true);
  drawHornWaves(ctx, state);
  ctx.restore();
  drawSunsetVignette(ctx, w, h);
}

function drawOcean(ctx, w, h, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#2a6f9e");
  grad.addColorStop(0.45, PALETTE.ocean);
  grad.addColorStop(1, PALETTE.oceanDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Sunset glitter path on the water, drifting with the camera.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#ffb26b";
  const sunX = w * 0.78 - (cam.x % 900) * 0.12;
  ctx.beginPath();
  ctx.moveTo(sunX - 60, 0);
  ctx.lineTo(sunX + 60, 0);
  ctx.lineTo(sunX + 190, h);
  ctx.lineTo(sunX - 190, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Animated wave sparkles in world space so they scroll naturally.
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  const spacing = 150;
  const startX = Math.floor((cam.x - w / cam.zoom) / spacing) * spacing;
  const startY = Math.floor((cam.y - h / cam.zoom) / spacing) * spacing;
  for (let gx = startX; gx < cam.x + w / cam.zoom; gx += spacing) {
    for (let gy = startY; gy < cam.y + h / cam.zoom; gy += spacing) {
      const hash = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      const frac = hash - Math.floor(hash);
      if (frac < 0.45) continue;
      const sx = w / 2 + (gx + frac * 70 - cam.x) * cam.zoom;
      const sy =
        h / 2 + (gy + frac * 90 + Math.sin(time * 1.6 + frac * 9) * 4 - cam.y) * cam.zoom;
      const len = (16 + frac * 22) * cam.zoom;
      ctx.beginPath();
      ctx.moveTo(sx - len / 2, sy);
      ctx.quadraticCurveTo(sx, sy - 4 * cam.zoom, sx + len / 2, sy);
      ctx.stroke();
    }
  }
}

function islandPath(ctx, scale) {
  ctx.beginPath();
  const pts = [
    [-1520, -760],
    [-980, -1120],
    [-120, -1030],
    [760, -1120],
    [1420, -760],
    [1560, -80],
    [1400, 640],
    [820, 1080],
    [-60, 1030],
    [-900, 1100],
    [-1480, 620],
    [-1580, -120],
  ];
  ctx.moveTo(pts[0][0] * scale, pts[0][1] * scale);
  for (let i = 1; i <= pts.length; i++) {
    const p = pts[i % pts.length];
    const prev = pts[(i - 1) % pts.length];
    const mx = ((prev[0] + p[0]) / 2) * scale;
    const my = ((prev[1] + p[1]) / 2) * scale;
    ctx.quadraticCurveTo(prev[0] * scale, prev[1] * scale, mx, my);
  }
  ctx.closePath();
}

function drawIsland(ctx, time) {
  // Foam ring, wet sand, dry sand, then grass interior.
  islandPath(ctx, 1.045);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fill();
  islandPath(ctx, 1.02);
  ctx.fillStyle = PALETTE.sandDark;
  ctx.fill();
  islandPath(ctx, 0.985);
  ctx.fillStyle = PALETTE.sand;
  ctx.fill();
  islandPath(ctx, 0.9);
  const grass = ctx.createRadialGradient(0, -200, 200, 0, 0, 1500);
  grass.addColorStop(0, "#6fce7e");
  grass.addColorStop(1, PALETTE.grassDark);
  ctx.fillStyle = grass;
  ctx.fill();
  // Mowing stripes on the infield.
  ctx.save();
  islandPath(ctx, 0.9);
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let x = -1500; x < 1500; x += 190) {
    ctx.fillRect(x, -1150, 95, 2300);
  }
  // A little lagoon pond in the middle of the island.
  ctx.beginPath();
  ctx.ellipse(-60, 60, 300, 175, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.sand;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-60, 60, 272, 150, -0.25, 0, Math.PI * 2);
  const pond = ctx.createLinearGradient(-300, -80, 200, 200);
  pond.addColorStop(0, PALETTE.oceanLight);
  pond.addColorStop(1, PALETTE.ocean);
  ctx.fillStyle = pond;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const y = -30 + i * 42 + Math.sin(time * 2 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(-230 + i * 26, y);
    ctx.quadraticCurveTo(-60, y - 9, 120 - i * 18, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDecorations(ctx, track, cam, w, h) {
  const deco = track.decorations;
  const viewR = Math.max(w, h) / cam.zoom;
  const visible = (p) =>
    Math.abs(p.x - cam.x) < viewR && Math.abs(p.y - cam.y) < viewR;
  for (const flower of deco.flowers) {
    if (!visible(flower)) continue;
    ctx.fillStyle = flower.color;
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const rock of deco.rocks) {
    if (!visible(rock)) continue;
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = "rgba(36,19,50,0.18)";
    ctx.beginPath();
    ctx.ellipse(4, 7, rock.r, rock.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9a8fb0";
    ctx.beginPath();
    ctx.moveTo(-rock.r, rock.r * 0.5);
    ctx.lineTo(-rock.r * 0.4, -rock.r * 0.7);
    ctx.lineTo(rock.r * 0.55, -rock.r * 0.45);
    ctx.lineTo(rock.r, rock.r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#b7abcc";
    ctx.beginPath();
    ctx.moveTo(-rock.r * 0.4, -rock.r * 0.7);
    ctx.lineTo(rock.r * 0.55, -rock.r * 0.45);
    ctx.lineTo(0, rock.r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const umb of deco.umbrellas) {
    if (!visible(umb)) continue;
    ctx.fillStyle = "rgba(36,19,50,0.2)";
    ctx.beginPath();
    ctx.ellipse(umb.x + 12, umb.y + 16, 34, 13, 0.4, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? "#fff6e5" : umb.color;
      ctx.beginPath();
      ctx.moveTo(umb.x, umb.y);
      ctx.arc(umb.x, umb.y, 36, (i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#7a4a21";
    ctx.beginPath();
    ctx.arc(umb.x, umb.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const palm of deco.palms) {
    if (visible(palm)) drawPalm(ctx, palm, timeNow());
  }
}

let lastTime = 0;
function timeNow() {
  return lastTime;
}
export function setRenderTime(t) {
  lastTime = t;
}

function drawPalm(ctx, palm, time) {
  const s = palm.scale;
  ctx.save();
  ctx.translate(palm.x, palm.y);
  ctx.fillStyle = "rgba(36,19,50,0.22)";
  ctx.beginPath();
  ctx.ellipse(20 * s, 26 * s, 52 * s, 18 * s, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8a5a33";
  ctx.lineWidth = 9 * s;
  ctx.lineCap = "round";
  const leanX = Math.cos(palm.lean) * 22 * s;
  const leanY = Math.sin(palm.lean) * 14 * s - 26 * s;
  ctx.beginPath();
  ctx.moveTo(0, 10 * s);
  ctx.quadraticCurveTo(leanX * 0.4, leanY * 0.5, leanX, leanY);
  ctx.stroke();
  const sway = Math.sin(time * 1.4 + palm.x * 0.01) * 0.05;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + palm.lean + sway;
    const len = 58 * s;
    ctx.strokeStyle = i % 2 ? "#2f9e57" : "#3fbc68";
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(leanX, leanY);
    ctx.quadraticCurveTo(
      leanX + Math.cos(a) * len * 0.62,
      leanY + Math.sin(a) * len * 0.62 - 12 * s,
      leanX + Math.cos(a) * len,
      leanY + Math.sin(a) * len + 14 * s,
    );
    ctx.stroke();
  }
  ctx.fillStyle = "#6b4226";
  ctx.beginPath();
  ctx.arc(leanX - 6 * s, leanY + 5 * s, 6 * s, 0, Math.PI * 2);
  ctx.arc(leanX + 6 * s, leanY + 6 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function trackEdgePath(ctx, track, lateral) {
  const pts = track.points;
  ctx.beginPath();
  for (let i = 0; i <= pts.length; i += 2) {
    const p = pts[i % pts.length];
    const x = p.x + p.nx * lateral;
    const y = p.y + p.ny * lateral;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawTrack(ctx, track, time) {
  const half = track.halfWidth;
  // Sandy runoff shoulder, then kerbs, then asphalt.
  ctx.lineJoin = "round";
  trackEdgePath(ctx, track, 0);
  ctx.strokeStyle = "#e8c078";
  ctx.lineWidth = track.width + 56;
  ctx.stroke();
  trackEdgePath(ctx, track, 0);
  ctx.strokeStyle = "#f4f1ea";
  ctx.lineWidth = track.width + 22;
  ctx.stroke();
  // Red/white kerb dashes along both edges.
  const pts = track.points;
  for (let i = 0; i < pts.length; i += 4) {
    const p = pts[i];
    const q = pts[(i + 4) % pts.length];
    ctx.strokeStyle = (i / 4) % 2 === 0 ? "#e63946" : "#fff6e5";
    ctx.lineWidth = 13;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x + p.nx * half * side, p.y + p.ny * half * side);
      ctx.lineTo(q.x + q.nx * half * side, q.y + q.ny * half * side);
      ctx.stroke();
    }
  }
  trackEdgePath(ctx, track, 0);
  const asphalt = ctx.createLinearGradient(-1200, -900, 1200, 900);
  asphalt.addColorStop(0, PALETTE.asphaltLight);
  asphalt.addColorStop(0.5, PALETTE.asphalt);
  asphalt.addColorStop(1, "#332f47");
  ctx.strokeStyle = asphalt;
  ctx.lineWidth = track.width;
  ctx.stroke();
  // Tire-polished racing line sheen.
  trackEdgePath(ctx, track, 0);
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = track.width * 0.55;
  ctx.stroke();
  // Center dashes.
  ctx.strokeStyle = "rgba(255,246,229,0.75)";
  ctx.lineWidth = 5;
  ctx.setLineDash([34, 40]);
  trackEdgePath(ctx, track, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  // Direction chevrons in the corners.
  ctx.fillStyle = "rgba(255,197,61,0.85)";
  for (let i = 0; i < pts.length; i += 28) {
    const p = pts[i];
    if (p.curv < 0.012) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.ty, p.tx));
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, -15);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-8, 15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  drawFinishLine(ctx, track);
  drawGridSlots(ctx, track);
}

function drawFinishLine(ctx, track) {
  const half = track.halfWidth;
  const origin = pointAt(track, 0, 0);
  ctx.save();
  ctx.translate(origin.cx, origin.cy);
  ctx.rotate(origin.angle);
  const cols = 8;
  const rows = 3;
  const cellW = 23;
  const cellH = (half * 2) / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? "#241332" : "#fff6e5";
      ctx.fillRect(-cellW * 1.5 + r * cellW, -half + c * cellH, cellW, cellH);
    }
  }
  ctx.restore();
}

function drawGridSlots(ctx, track) {
  ctx.strokeStyle = "rgba(255,246,229,0.65)";
  ctx.lineWidth = 4;
  for (const slot of track.gridSlots) {
    const pos = pointAt(track, slot.s, slot.lateral);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(pos.angle);
    ctx.strokeRect(-34, -24, 68, 48);
    ctx.restore();
  }
}

function drawGrandstand(ctx, track, time) {
  // Grandstand outside the finish straight, full of bobbing fans.
  const base = pointAt(track, -40, -track.halfWidth - 108);
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.rotate(base.angle);
  ctx.fillStyle = "rgba(36,19,50,0.25)";
  roundedRectPath(ctx, -258, -18, 530, 128, 18);
  ctx.fill();
  roundedRectPath(ctx, -266, -96, 530, 128, 18);
  ctx.fillStyle = "#5b3a8e";
  ctx.fill();
  const fanColors = ["#ff4d6d", "#ffc53d", "#19c2b8", "#fff6e5", "#ff9f1c", "#57c7d8"];
  for (let row = 0; row < 4; row++) {
    ctx.fillStyle = row % 2 ? "#6d49a8" : "#65439e";
    ctx.fillRect(-256, -88 + row * 29, 510, 27);
    for (let i = 0; i < 34; i++) {
      const fx = -244 + i * 15 + ((row * 7) % 9);
      const bob = Math.sin(time * 5 + i * 1.7 + row) * 2.4;
      ctx.fillStyle = fanColors[(i + row * 3) % fanColors.length];
      ctx.beginPath();
      ctx.arc(fx, -74 + row * 29 + bob, 5.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Roof and sign.
  roundedRectPath(ctx, -282, -138, 562, 46, 14);
  ctx.fillStyle = "#ff7a45";
  ctx.fill();
  ctx.fillStyle = "#fff6e5";
  ctx.font = "900 30px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SUNSET GRAND PRIX", 0, -114);
  ctx.restore();
}

function drawStartBanner(ctx, track) {
  const origin = pointAt(track, 0, 0);
  ctx.save();
  ctx.translate(origin.cx, origin.cy);
  ctx.rotate(origin.angle);
  const half = track.halfWidth + 26;
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#241332";
    ctx.fillRect(-7, side * half - 7, 14, 14);
    ctx.fillStyle = "#ffc53d";
    ctx.beginPath();
    ctx.arc(0, side * half, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#241332";
  ctx.fillRect(-6, -half, 12, half * 2);
  const grad = ctx.createLinearGradient(0, -half, 0, half);
  grad.addColorStop(0, "#ff4d6d");
  grad.addColorStop(0.5, "#ff7a45");
  grad.addColorStop(1, "#ffc53d");
  ctx.fillStyle = grad;
  roundedRectPath(ctx, -23, -118, 46, 236, 12);
  ctx.fill();
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "#fff6e5";
  ctx.font = "900 34px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("START · FINISH", 0, 2);
  ctx.restore();
  ctx.restore();
}

function drawItemBoxes(ctx, state, time) {
  for (const box of state.boxes) {
    if (!box.active) continue;
    const bob = Math.sin(time * 3.2 + box.phase) * 5;
    const spin = time * 2.2 + box.phase;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
    glow.addColorStop(0, "rgba(255,197,61,0.75)");
    glow.addColorStop(1, "rgba(255,197,61,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(36,19,50,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 30 - bob, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(Math.sin(spin) * 0.35);
    const squash = 0.72 + Math.abs(Math.cos(spin)) * 0.28;
    ctx.scale(squash, 1);
    roundedRectPath(ctx, -25, -25, 50, 50, 11);
    const grad = ctx.createLinearGradient(-25, -25, 25, 25);
    grad.addColorStop(0, "#ffe66d");
    grad.addColorStop(0.55, "#ffc53d");
    grad.addColorStop(1, "#ff9f1c");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fff6e5";
    ctx.stroke();
    ctx.fillStyle = "#7b2d8b";
    ctx.font = "900 36px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", 0, 2);
    ctx.restore();
  }
}

function drawHazards(ctx, state, time) {
  for (const hazard of state.hazards) {
    ctx.save();
    ctx.translate(hazard.x, hazard.y);
    ctx.rotate(hazard.phase + Math.sin(time * 4 + hazard.phase) * 0.15);
    ctx.fillStyle = "rgba(36,19,50,0.28)";
    ctx.beginPath();
    ctx.ellipse(2, 7, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Mango peel: three curling orange strips.
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = i === 0 ? "#ff9f1c" : "#ffb703";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(i * 16, -12, i * 26, 2 + Math.abs(i) * 7);
      ctx.stroke();
    }
    ctx.fillStyle = "#2f9e57";
    ctx.beginPath();
    ctx.ellipse(0, 2, 8, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, particles, front) {
  for (const p of particles) {
    const isFront = p.kind === "confetti" || p.kind === "star";
    if (isFront !== front) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.kind === "confetti") {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawHornWaves(ctx, state) {
  for (const wave of state.hornWaves) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, wave.life * 1.4);
    ctx.strokeStyle = "#ff8fab";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#fff6e5";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Soft shadow, offset toward the sunset.
  ctx.fillStyle = "rgba(36,19,50,0.32)";
  ctx.beginPath();
  ctx.ellipse(7, 12, 40, 24, kart.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(kart.angle);
  const bounce = Math.sin(kart.wobble * 3) * Math.min(1.6, Math.abs(kart.speed) / 240);
  ctx.translate(0, bounce * 0.4);
  if (kart.drifting) ctx.rotate(kart.driftDir * 0.16);

  // Wheels (front pair turns with steering).
  const wheel = (x, y, steer) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(steer);
    roundedRectPath(ctx, -11, -7, 22, 14, 6);
    ctx.fillStyle = "#1d1a2e";
    ctx.fill();
    ctx.fillStyle = "#4c4766";
    ctx.beginPath();
    ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  wheel(24, -25, kart.steerVis * 0.42);
  wheel(24, 25, kart.steerVis * 0.42);
  wheel(-24, -27, 0);
  wheel(-24, 27, 0);

  // Rear spoiler.
  roundedRectPath(ctx, -42, -27, 13, 54, 5);
  ctx.fillStyle = shade(kart.color, -0.28);
  ctx.fill();
  ctx.fillStyle = kart.accent;
  ctx.fillRect(-42, -27, 5, 54);

  // Body shell with nose cone and side pods.
  const bodyGrad = ctx.createLinearGradient(-34, 0, 42, 0);
  bodyGrad.addColorStop(0, shade(kart.color, -0.18));
  bodyGrad.addColorStop(0.55, kart.color);
  bodyGrad.addColorStop(1, shade(kart.color, 0.22));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(44, 0);
  ctx.quadraticCurveTo(40, -17, 18, -20);
  ctx.lineTo(-16, -25);
  ctx.quadraticCurveTo(-36, -24, -36, -10);
  ctx.lineTo(-36, 10);
  ctx.quadraticCurveTo(-36, 24, -16, 25);
  ctx.lineTo(18, 20);
  ctx.quadraticCurveTo(40, 17, 44, 0);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(36,19,50,0.45)";
  ctx.stroke();
  // Racing stripes down the nose.
  ctx.fillStyle = kart.accent;
  ctx.beginPath();
  ctx.moveTo(42, -4);
  ctx.lineTo(8, -6);
  ctx.lineTo(8, 6);
  ctx.lineTo(42, 4);
  ctx.closePath();
  ctx.fill();
  // Side pods.
  ctx.fillStyle = shade(kart.color, -0.32);
  roundedRectPath(ctx, -14, -29, 30, 9, 4);
  ctx.fill();
  roundedRectPath(ctx, -14, 20, 30, 9, 4);
  ctx.fill();
  // Exhaust pipes.
  ctx.fillStyle = "#8d99ae";
  ctx.beginPath();
  ctx.arc(-38, -10, 4.4, 0, Math.PI * 2);
  ctx.arc(-38, 10, 4.4, 0, Math.PI * 2);
  ctx.fill();

  // Seat and driver torso.
  roundedRectPath(ctx, -24, -15, 30, 30, 9);
  ctx.fillStyle = "#241332";
  ctx.fill();
  ctx.fillStyle = kart.accent;
  ctx.beginPath();
  ctx.ellipse(-8, 0, 15, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Arms to the steering wheel.
  ctx.strokeStyle = shade(kart.accent, -0.15);
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -11);
  ctx.lineTo(11, -8);
  ctx.moveTo(-4, 11);
  ctx.lineTo(11, 8);
  ctx.stroke();
  ctx.strokeStyle = "#241332";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(14, 0, 6, 10, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Helmet with visor and stripe.
  const helmetGrad = ctx.createRadialGradient(-13, -6, 3, -8, 0, 17);
  helmetGrad.addColorStop(0, shade(kart.helmet, 0.25));
  helmetGrad.addColorStop(1, kart.helmet);
  ctx.fillStyle = helmetGrad;
  ctx.beginPath();
  ctx.arc(-8, 0, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(36,19,50,0.4)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = kart.color;
  ctx.beginPath();
  ctx.arc(-8, 0, 14.5, -0.42, 0.42);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#173f5f";
  roundedRectPath(ctx, 0, -9, 8, 18, 4);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillRect(3, -7, 2.4, 6);
  ctx.restore();

  // Shield bubble.
  if (kart.shieldT > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y);
    const pulse = 1 + Math.sin(time * 6) * 0.045;
    ctx.scale(pulse, pulse);
    const bubble = ctx.createRadialGradient(-14, -16, 6, 0, 0, 56);
    bubble.addColorStop(0, "rgba(255,255,255,0.5)");
    bubble.addColorStop(0.65, "rgba(87,199,216,0.18)");
    bubble.addColorStop(1, "rgba(87,199,216,0.45)");
    ctx.fillStyle = bubble;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(224,251,252,0.9)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  // Stun stars circling the helmet.
  if (kart.spinT > 0 || kart.stunT > 0) {
    ctx.save();
    ctx.translate(kart.x, kart.y - 34);
    ctx.fillStyle = "#ffc53d";
    ctx.font = "900 22px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < 3; i++) {
      const a = time * 7 + (i / 3) * Math.PI * 2;
      ctx.fillText("★", Math.cos(a) * 24, Math.sin(a) * 8);
    }
    ctx.restore();
  }
  drawNameTag(ctx, kart);
}

function drawNameTag(ctx, kart) {
  ctx.save();
  ctx.translate(kart.x, kart.y - 58);
  ctx.font = "800 15px 'Trebuchet MS', Verdana, sans-serif";
  const label = kart.isPlayer ? `▼ ${kart.name}` : kart.name;
  const w = ctx.measureText(label).width + 18;
  roundedRectPath(ctx, -w / 2, -13, w, 26, 13);
  ctx.fillStyle = kart.isPlayer ? "rgba(255,77,109,0.94)" : "rgba(36,19,50,0.72)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = kart.isPlayer ? "#fff6e5" : kart.color;
  ctx.stroke();
  ctx.fillStyle = "#fff6e5";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

function drawSunsetVignette(ctx, w, h) {
  const grad = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.52,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.78,
  );
  grad.addColorStop(0, "rgba(255,122,69,0)");
  grad.addColorStop(1, "rgba(59,20,74,0.34)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const top = ctx.createLinearGradient(0, 0, 0, 120);
  top.addColorStop(0, "rgba(255,138,76,0.20)");
  top.addColorStop(1, "rgba(255,138,76,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, 120);
}


