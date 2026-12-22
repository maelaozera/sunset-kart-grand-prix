// Circuit geometry: a closed Catmull-Rom spline sampled into points
// with tangents, normals, arc length and curvature for AI + rendering.
import { TRACK_WIDTH, mulberry32 } from "./config.js";

// Control points of the coastal loop. The first point is the finish line,
// on a fast straight in front of the grandstand.
const CONTROL = [
  [-350, -760],
  [250, -800],
  [820, -640],
  [1120, -260],
  [930, 90],
  [1180, 430],
  [760, 760],
  [180, 620],
  [-260, 860],
  [-820, 700],
  [-1120, 300],
  [-820, -40],
  [-1080, -430],
  [-760, -720],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1[0] +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    y:
      0.5 *
      (2 * p1[1] +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  };
}

export function buildTrack() {
  const perSegment = 44;
  const raw = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < perSegment; j++) {
      raw.push(catmull(p0, p1, p2, p3, j / perSegment));
    }
  }
  const points = [];
  let length = 0;
  for (let i = 0; i < raw.length; i++) {
    const prev = raw[(i - 1 + raw.length) % raw.length];
    const next = raw[(i + 1) % raw.length];
    const cur = raw[i];
    if (i > 0) {
      length += Math.hypot(cur.x - raw[i - 1].x, cur.y - raw[i - 1].y);
    }
    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    points.push({
      x: cur.x,
      y: cur.y,
      tx,
      ty,
      nx: -ty,
      ny: tx,
      s: length,
      curv: 0,
    });
  }
  const closing = Math.hypot(
    raw[0].x - raw[raw.length - 1].x,
    raw[0].y - raw[raw.length - 1].y,
  );
  const totalLength = length + closing;
  // Curvature from heading change, smoothed, for AI braking zones.
  const headings = points.map((p) => Math.atan2(p.ty, p.tx));
  for (let i = 0; i < points.length; i++) {
    let sum = 0;
    for (let k = -6; k <= 6; k++) {
      const a = headings[(i + k + points.length) % points.length];
      const b = headings[(i + k + 1 + points.length) % points.length];
      let d = b - a;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      sum += Math.abs(d);
    }
    points[i].curv = sum / 13;
  }

  const track = {
    points,
    length: totalLength,
    width: TRACK_WIDTH,
    halfWidth: TRACK_WIDTH / 2,
    checkpoints: [],
    itemBoxSpots: [],
    gridSlots: [],
    decorations: buildDecorations(points),
  };
  for (let i = 0; i < 12; i++) {
    track.checkpoints.push(pointAt(track, (totalLength / 12) * i, 0));
  }
  // Item boxes: rows of three across the road at lively spots.
  const boxRows = [0.045, 0.19, 0.34, 0.5, 0.65, 0.8, 0.93];
  for (const frac of boxRows) {
    for (const lateral of [-46, 0, 46]) {
      track.itemBoxSpots.push({ s: totalLength * frac, lateral });
    }
  }
  // Starting grid: two columns behind the finish line.
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    track.gridSlots.push({
      s: -76 - row * 98,
      lateral: col === 0 ? -43 : 43,
    });
  }
  return track;
}

export function wrapS(track, s) {
  const L = track.length;
  return ((s % L) + L) % L;
}

export function pointAt(track, s, lateral = 0) {
  const pts = track.points;
  const target = wrapS(track, s);
  // Binary search for the segment containing target arc length.
  let lo = 0;
  let hi = pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (pts[mid].s <= target) lo = mid;
    else hi = mid - 1;
  }
  const a = pts[lo];
  const b = pts[(lo + 1) % pts.length];
  const segLen = (lo === pts.length - 1 ? track.length : b.s) - a.s || 1;
  const t = Math.min(1, Math.max(0, (target - a.s) / segLen));
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const nx = a.nx + (b.nx - a.nx) * t;
  const ny = a.ny + (b.ny - a.ny) * t;
  return {
    x: x + nx * lateral,
    y: y + ny * lateral,
    cx: x,
    cy: y,
    tx: a.tx,
    ty: a.ty,
    nx,
    ny,
    angle: Math.atan2(a.ty, a.tx),
    curv: a.curv,
    index: lo,
  };
}

export function nearestOnTrack(track, x, y, hintIndex = 0) {
  const pts = track.points;
  const n = pts.length;
  let best = null;
  let bestD = Infinity;
  // Search a window around the hint; fall back to a full scan if far away.
  const scan = (from, to) => {
    for (let k = from; k <= to; k++) {
      const i = ((k % n) + n) % n;
      const p = pts[i];
      const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
  };
  scan(hintIndex - 40, hintIndex + 40);
  if (bestD > 320 * 320) {
    bestD = Infinity;
    scan(0, n - 1);
  }
  const p = pts[best];
  const dx = x - p.x;
  const dy = y - p.y;
  const lateral = dx * p.nx + dy * p.ny;
  const along = dx * p.tx + dy * p.ty;
  return {
    index: best,
    s: wrapS(track, p.s + along),
    lateral,
    distance: Math.sqrt(bestD),
    point: p,
  };
}

export function curvatureAhead(track, s, lookahead) {
  let worst = 0;
  for (let d = 40; d <= lookahead; d += 40) {
    const p = pointAt(track, s + d, 0);
    if (p.curv > worst) worst = p.curv;
  }
  return worst;
}

function buildDecorations(points) {
  const rng = mulberry32(20261223);
  const palms = [];
  const rocks = [];
  const umbrellas = [];
  const flowers = [];
  const nearTrack = (x, y, minDist) => {
    for (let i = 0; i < points.length; i += 6) {
      const p = points[i];
      const d2 = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d2 < minDist * minDist) return true;
    }
    return false;
  };
  let guard = 0;
  while (palms.length < 90 && guard++ < 4000) {
    const x = -1500 + rng() * 3000;
    const y = -1080 + rng() * 2160;
    if (nearTrack(x, y, 150)) continue;
    palms.push({ x, y, scale: 0.75 + rng() * 0.7, lean: rng() * Math.PI * 2, hue: rng() });
  }
  guard = 0;
  while (umbrellas.length < 26 && guard++ < 2000) {
    const x = -1450 + rng() * 2900;
    const y = -1020 + rng() * 2040;
    if (nearTrack(x, y, 165)) continue;
    umbrellas.push({ x, y, color: ["#ff4d6d", "#ffc53d", "#19c2b8", "#ff7a45"][umbrellas.length % 4] });
  }
  guard = 0;
  while (rocks.length < 40 && guard++ < 2000) {
    const x = -1550 + rng() * 3100;
    const y = -1120 + rng() * 2240;
    if (nearTrack(x, y, 130)) continue;
    rocks.push({ x, y, r: 12 + rng() * 26, rot: rng() * Math.PI });
  }
  guard = 0;
  while (flowers.length < 160 && guard++ < 4000) {
    const x = -1400 + rng() * 2800;
    const y = -980 + rng() * 1960;
    if (nearTrack(x, y, 118)) continue;
    flowers.push({
      x,
      y,
      color: ["#ff8fab", "#ffd166", "#ffffff", "#c77dff"][flowers.length % 4],
    });
  }
  return { palms, rocks, umbrellas, flowers };
}

