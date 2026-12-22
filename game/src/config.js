// Sunset Kart Grand Prix - shared constants and small math helpers.

export const GAME_TITLE = "Sunset Kart Grand Prix";
export const TOTAL_LAPS = 3;
export const TRACK_WIDTH = 168;
export const WORLD = { minX: -1750, maxX: 1750, minY: -1250, maxY: 1250 };

export const PALETTE = {
  ink: "#241332",
  cream: "#fff6e5",
  sunset: "#ff7a45",
  coral: "#ff4d6d",
  gold: "#ffc53d",
  teal: "#19c2b8",
  oceanDeep: "#155e8a",
  ocean: "#1b86b8",
  oceanLight: "#57c7d8",
  sand: "#f6d38a",
  sandDark: "#e8b96a",
  grass: "#58b368",
  grassDark: "#3f9155",
  asphalt: "#3d3a52",
  asphaltLight: "#4c4766",
};

export const RACERS = [
  { name: "You", color: "#ff4d6d", accent: "#ffd166", helmet: "#fff6e5", skill: 1.0 },
  { name: "Mango Mia", color: "#ff9f1c", accent: "#7b2d8b", helmet: "#ffe66d", skill: 0.972 },
  { name: "Coral Kai", color: "#19c2b8", accent: "#ff4d6d", helmet: "#e0fbfc", skill: 0.964 },
  { name: "Palm Pablo", color: "#58b368", accent: "#ffc53d", helmet: "#f1fa8c", skill: 0.956 },
  { name: "Violet Vale", color: "#7b2d8b", accent: "#57c7d8", helmet: "#f3c4fb", skill: 0.948 },
  { name: "Salsa Rosa", color: "#e63946", accent: "#fff6e5", helmet: "#ffd6a5", skill: 0.94 },
  { name: "Lagoon Leo", color: "#4361ee", accent: "#4cc9f0", helmet: "#caf0f8", skill: 0.932 },
  { name: "Banana Bea", color: "#ffd60a", accent: "#2a9d8f", helmet: "#fff3b0", skill: 0.924 },
];

export const PLAYER_COLORS = [
  { name: "Coral Pink", color: "#ff4d6d", accent: "#ffd166", helmet: "#fff6e5" },
  { name: "Lagoon Teal", color: "#19c2b8", accent: "#ff7a45", helmet: "#e0fbfc" },
  { name: "Sunset Gold", color: "#ffc53d", accent: "#7b2d8b", helmet: "#fff6e5" },
  { name: "Violet Dusk", color: "#7b2d8b", accent: "#57c7d8", helmet: "#f3c4fb" },
];

export const ITEM_DEFS = {
  turbo: {
    id: "turbo",
    name: "Starfruit Turbo",
    short: "TURBO",
    icon: "★",
    color: "#ffc53d",
    blurb: "A juicy burst of speed!",
  },
  shield: {
    id: "shield",
    name: "Coconut Shield",
    short: "SHIELD",
    icon: "◉",
    color: "#57c7d8",
    blurb: "Blocks one slip or stun.",
  },
  peel: {
    id: "peel",
    name: "Mango Peel",
    short: "PEEL",
    icon: "◠",
    color: "#ff9f1c",
    blurb: "Drop it behind your kart.",
  },
  horn: {
    id: "horn",
    name: "Bubble Horn",
    short: "HORN",
    icon: "♪",
    color: "#ff4d6d",
    blurb: "Stuns rivals beside you.",
  },
};

export const ITEM_IDS = Object.keys(ITEM_DEFS);

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds == null) return "--:--.-";
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  const whole = Math.floor(s);
  const tenth = Math.floor((s - whole) * 10);
  return `${m}:${String(whole).padStart(2, "0")}.${tenth}`;
}

export function ordinal(n) {
  if (n === 1) return "1st";
  if (n === 2) return "2nd";
  if (n === 3) return "3rd";
  return `${n}th`;
}

export const TUNING = {
  maxSpeed: 338,
  boostSpeed: 492,
  offTrackSpeed: 152,
  accel: 272,
  brake: 460,
  reverseSpeed: 105,
  drag: 0.55,
  steerRate: 2.55,
  driftSteerRate: 3.5,
  kartRadius: 26,
};

export function roundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (amount >= 0) {
    r = Math.round(r + (255 - r) * amount);
    g = Math.round(g + (255 - g) * amount);
    b = Math.round(b + (255 - b) * amount);
  } else {
    r = Math.round(r * (1 + amount));
    g = Math.round(g * (1 + amount));
    b = Math.round(b * (1 + amount));
  }
  return `rgb(${r},${g},${b})`;
}

