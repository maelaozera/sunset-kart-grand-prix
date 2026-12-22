// Sunset Kart Grand Prix - game loop, state machine and screenshot poses.
import { PLAYER_COLORS, TOTAL_LAPS, clamp } from "./config.js";
import { buildTrack, pointAt } from "./track.js";
import {
  createKarts,
  placeKartAt,
  driveKart,
  aiControls,
  applyKartCollisions,
  computeStandings,
} from "./karts.js";
import {
  createItemBoxes,
  updateItemBoxes,
  updateHazards,
  updateAiItems,
  useItem,
  burst,
} from "./items.js";
import { createInput, playerControls, pointInRect } from "./input.js";
import { createAudio, playItemSound } from "./audio.js";
import { drawWorld, setRenderTime } from "./render.js";
import {
  drawHud,
  drawTitle,
  drawHowTo,
  drawPause,
  drawFinish,
  getButtons,
  getColorSwatches,
} from "./hud.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const audio = createAudio();
const track = buildTrack();

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");

const state = {
  track,
  karts: [],
  player: null,
  standings: [],
  boxes: [],
  hazards: [],
  hornWaves: [],
  particles: [],
  camera: { x: 0, y: -500, zoom: 0.92 },
  mode: "title",
  selectedColor: 0,
  countdown: 0,
  countdownText: "",
  countdownPulse: 0,
  lastCountShown: null,
  raceTime: 0,
  message: "",
  messageT: 0,
  itemPopup: null,
  itemPopupT: 0,
  shot: Boolean(shot),
  frozen: false,
  finishCelebrated: false,
  titleOrbit: 0,
};

function setupRace() {
  state.karts = createKarts(track, PLAYER_COLORS[state.selectedColor]);
  state.player = state.karts[0];
  state.boxes = createItemBoxes(track);
  state.hazards = [];
  state.hornWaves = [];
  state.particles = [];
  state.raceTime = 0;
  state.message = "";
  state.messageT = 0;
  state.itemPopup = null;
  state.itemPopupT = 0;
  state.finishCelebrated = false;
  state.standings = computeStandings(state.karts);
  snapCameraToPlayer();
}

function snapCameraToPlayer() {
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
}

function startCountdown() {
  setupRace();
  state.mode = "countdown";
  state.countdown = 3.6;
  state.lastCountShown = null;
  audio.ensure();
  audio.startEngine();
}

function showMessage(text, seconds = 2.2) {
  state.message = text;
  state.messageT = seconds;
}

function onPlayerPickup(itemId) {
  state.itemPopup = itemId;
  state.itemPopupT = 2.4;
  audio.pickup();
}

function usePlayerItem() {
  const used = useItem(state, state.player);
  if (used) {
    playItemSound(audio, used);
    state.itemPopupT = 0;
  }
}

function updateRace(dt) {
  state.raceTime += dt;
  const controls = playerControls(input);
  if (input.consume("Space") || input.consume("KeyE")) usePlayerItem();
  if (input.consumeClick()) usePlayerItem();
  driveKart(track, state.player, controls, dt, state.raceTime, state.particles);
  for (const kart of state.karts) {
    if (kart.isPlayer) continue;
    const ai = aiControls(track, kart, state.player, state.raceTime);
    driveKart(track, kart, ai, dt, state.raceTime, state.particles);
  }
  applyKartCollisions(state.karts);
  updateItemBoxes(state, dt, onPlayerPickup);
  updateAiItems(state, dt, (kart, used) => {
    if (Math.hypot(kart.x - state.player.x, kart.y - state.player.y) < 620) {
      playItemSound(audio, used);
    }
  });
  updateHazards(state, dt);
  state.standings = computeStandings(state.karts);
  handleLapEvents();
  updateParticles(dt);
  updateCamera(dt);
  audio.updateEngine(state.player.speed / 492, true);
  if (state.player.finished && !state.finishCelebrated) {
    state.finishCelebrated = true;
    state.mode = "finish";
    celebrateFinish();
    audio.fanfare();
    audio.stopEngine();
  }
}

function handleLapEvents() {
  const player = state.player;
  if (player.justLapped) {
    player.justLapped = false;
    if (player.lap === TOTAL_LAPS) {
      showMessage("FINAL LAP!", 2.4);
      audio.lap();
    } else if (player.lap > 1) {
      showMessage(`LAP ${player.lap}!`, 1.8);
      audio.lap();
    }
  }
  for (const kart of state.karts) kart.justLapped = false;
}

function celebrateFinish() {
  const colors = ["#ff4d6d", "#ffc53d", "#19c2b8", "#57c7d8", "#ff9f1c", "#fff6e5"];
  for (let i = 0; i < 170; i++) {
    state.particles.push({
      x: state.player.x + (Math.random() - 0.5) * 760,
      y: state.player.y - 260 - Math.random() * 260,
      vx: (Math.random() - 0.5) * 90,
      vy: 90 + Math.random() * 150,
      life: 2.6 + Math.random() * 1.6,
      maxLife: 4,
      size: 9 + Math.random() * 9,
      color: colors[i % colors.length],
      kind: "confetti",
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 9,
    });
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.kind === "confetti") {
      p.vy = Math.min(p.vy + 130 * dt, 210);
      p.vx += Math.sin(p.life * 6 + (p.rot || 0)) * 26 * dt;
      p.rot = (p.rot || 0) + (p.spin || 0) * dt;
    } else {
      p.vx *= 1 - dt * 2.4;
      p.vy *= 1 - dt * 2.4;
    }
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

function updateCamera(dt) {
  const player = state.player;
  const lookX = player.x + Math.cos(player.angle) * clamp(player.speed, 0, 460) * 0.34;
  const lookY = player.y + Math.sin(player.angle) * clamp(player.speed, 0, 460) * 0.34;
  const blend = Math.min(1, dt * 4.2);
  state.camera.x += (lookX - state.camera.x) * blend;
  state.camera.y += (lookY - state.camera.y) * blend;
  const targetZoom = player.boostT > 0 ? 0.84 : 0.94;
  state.camera.zoom += (targetZoom - state.camera.zoom) * Math.min(1, dt * 2);
}

function handleMenuClicks(w, h) {
  if (!input.consumeClick()) return;
  audio.ensure();
  if (state.mode === "title") {
    for (const sw of getColorSwatches(w, h)) {
      const dx = input.mouse.x - sw.x;
      const dy = input.mouse.y - (sw.y + 26);
      if (dx * dx + dy * dy < sw.r * sw.r) {
        state.selectedColor = sw.index;
        setupRace();
        audio.click();
        return;
      }
    }
  }
  for (const btn of getButtons(state, w, h)) {
    if (!pointInRect(input.mouse.x, input.mouse.y, btn)) continue;
    audio.click();
    if (btn.id === "start" || btn.id === "again" || btn.id === "restart") {
      startCountdown();
    } else if (btn.id === "how") {
      state.mode = "how";
    } else if (btn.id === "back" || btn.id === "title") {
      state.mode = "title";
      setupRace();
    } else if (btn.id === "resume") {
      state.mode = "race";
    }
    return;
  }
}

function update(dt, time) {
  if (state.frozen) return;
  if (input.consume("KeyM")) {
    audio.ensure();
    showMessage(audio.toggleMute() ? "SOUND OFF" : "SOUND ON", 1.2);
  }
  if (state.messageT > 0) state.messageT -= dt;
  if (state.itemPopupT > 0) state.itemPopupT -= dt;
  if (state.countdownPulse > 0) state.countdownPulse -= dt * 2.4;

  if (state.mode === "title" || state.mode === "how") {
    state.titleOrbit += dt * 0.07;
    const focus = pointAt(track, (Math.sin(state.titleOrbit) * 0.5 + 0.5) * track.length * 0.24, 0);
    state.camera.x += (focus.x - state.camera.x) * Math.min(1, dt * 1.4);
    state.camera.y += (focus.y - state.camera.y) * Math.min(1, dt * 1.4);
    state.camera.zoom += (0.72 - state.camera.zoom) * Math.min(1, dt * 1.4);
    updateParticles(dt);
    handleMenuClicks(canvas.width, canvas.height);
    if (state.mode === "title" && input.consume("Enter")) startCountdown();
    if (state.mode === "how" && input.consume("Escape")) state.mode = "title";
    return;
  }

  if (state.mode === "countdown") {
    state.countdown -= dt;
    const shown =
      state.countdown > 2.6 ? "3" :
      state.countdown > 1.6 ? "2" :
      state.countdown > 0.6 ? "1" :
      state.countdown > -0.7 ? "GO!" : "";
    if (shown !== state.lastCountShown) {
      state.lastCountShown = shown;
      state.countdownPulse = 1;
      if (shown) audio.countdown(shown === "GO!");
    }
    state.countdownText = shown;
    // Racers may rev but not move until GO.
    if (state.countdown <= 0.6 && state.mode === "countdown") {
      state.mode = "race";
    }
    updateCamera(dt);
    updateParticles(dt);
    return;
  }

  if (state.mode === "race") {
    if (state.countdownText === "GO!" && state.countdown > -0.7) {
      state.countdown -= dt;
      if (state.countdown <= -0.7) state.countdownText = "";
    }
    if (input.consume("KeyP") || input.consume("Escape")) {
      state.mode = "pause";
      audio.stopEngine();
      return;
    }
    updateRace(dt);
    return;
  }

  if (state.mode === "pause") {
    handleMenuClicks(canvas.width, canvas.height);
    if (input.consume("KeyP") || input.consume("Escape")) {
      state.mode = "race";
      audio.startEngine();
    }
    return;
  }

  if (state.mode === "finish") {
    // Rivals keep rolling home behind the podium.
    for (const kart of state.karts) {
      if (kart.isPlayer || kart.finished) continue;
      const ai = aiControls(track, kart, state.player, state.raceTime);
      driveKart(track, kart, ai, dt, state.raceTime, state.particles);
    }
    state.raceTime += dt;
    state.standings = computeStandings(state.karts);
    updateParticles(dt);
    handleMenuClicks(canvas.width, canvas.height);
    if (input.consume("Enter")) startCountdown();
  }
}

function render(time) {
  const w = canvas.width;
  const h = canvas.height;
  setRenderTime(time);
  drawWorld(ctx, state, w, h, time);
  if (state.mode === "title") {
    drawTitle(ctx, state, w, h, time, input.mouse);
  } else if (state.mode === "how") {
    drawHowTo(ctx, state, w, h, input.mouse);
  } else if (state.mode === "pause") {
    drawHud(ctx, state, w, h, time);
    drawPause(ctx, state, w, h, input.mouse);
  } else if (state.mode === "finish") {
    drawFinish(ctx, state, w, h, input.mouse, time);
  } else {
    drawHud(ctx, state, w, h, time);
  }
}

function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener("resize", resize);
resize();

setupRace();
if (shot) {
  document.body.classList.add("shot");
  poseScreenshot(shot);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt, now / 1000);
  render(state.frozen ? 12.5 : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Deterministic poses for the four dossier screenshots. Each scene is a
// real rendered frame of the game, frozen mid-action.
function poseScreenshot(kind) {
  state.frozen = true;
  const L = track.length;
  const place = (kart, sDist, lateral, speed) =>
    placeKartAt(track, kart, sDist, lateral, speed);

  if (kind === "grid") {
    state.mode = "countdown";
    state.countdownText = "GO!";
    state.countdownPulse = 0.4;
    state.raceTime = 0;
    state.karts.forEach((kart, i) => {
      const slot = track.gridSlots[i];
      place(kart, slot.s + 26, slot.lateral, 120);
      kart.boostT = i % 3 === 0 ? 0.6 : 0;
    });
    state.camera.zoom = 0.88;
    const focus = pointAt(track, -190, 0);
    state.camera.x = focus.x;
    state.camera.y = focus.y - 46;
  } else if (kind === "race") {
    state.mode = "race";
    state.raceTime = 41.6;
    const base = L + 150; // lap 2, just past the finish straight
    const layout = [
      [0, -18, 336],
      [168, 42, 398],
      [92, -54, 410],
      [-118, 46, 388],
      [-205, -42, 380],
      [292, -12, 394],
      [-330, 14, 372],
      [428, 44, 386],
    ];
    state.karts.forEach((kart, i) => {
      const [ds, lateral, speed] = layout[i];
      place(kart, base + ds, lateral, speed);
      kart.bestLap = 27.4;
      kart.lapStart = 27.4;
    });
    state.player.item = "turbo";
    state.karts[2].boostT = 1.1;
    state.karts[4].drifting = true;
    state.karts[4].driftDir = 1;
    state.karts[4].driftCharge = 0.8;
    state.karts[1].shieldT = 5;
    seedActionParticles();
    state.camera.zoom = 0.94;
    snapCameraToPlayer();
    state.camera.x += 90;
  } else if (kind === "item") {
    state.mode = "race";
    state.raceTime = 68.3;
    const base = L * 2 + L * 0.045 - 60; // final lap, at an item row
    const layout = [
      [0, -6, 438],
      [132, -48, 210],
      [228, 44, 392],
      [-150, -50, 386],
      [-252, 42, 378],
      [356, -14, 390],
      [-386, -8, 366],
      [486, 30, 384],
    ];
    state.karts.forEach((kart, i) => {
      const [ds, lateral, speed] = layout[i];
      place(kart, base + ds, lateral, speed);
      kart.bestLap = 26.8;
      kart.lapStart = 53.6;
    });
    state.player.item = "turbo";
    state.player.boostT = 1.5;
    state.itemPopup = "turbo";
    state.itemPopupT = 2.2;
    state.karts[1].spinT = 0.9;
    state.karts[1].angle += 0.9;
    state.karts[3].shieldT = 6;
    const peelPos = pointAt(track, base + 78, 18);
    state.hazards.push({
      x: peelPos.x,
      y: peelPos.y,
      ownerId: 0,
      age: 1,
      life: 20,
      phase: 0.7,
    });
    seedActionParticles();
    state.camera.zoom = 0.94;
    snapCameraToPlayer();
    state.camera.x += 70;
  } else if (kind === "finish") {
    state.mode = "finish";
    state.raceTime = 84.6;
    const base = L * TOTAL_LAPS + 90;
    const layout = [
      [0, 0, 340],
      [-150, 42, 396],
      [-268, -38, 388],
      [-420, 30, 380],
      [-560, -44, 372],
      [-700, 18, 366],
      [-850, -20, 358],
      [-1010, 36, 350],
    ];
    state.karts.forEach((kart, i) => {
      const [ds, lateral, speed] = layout[i];
      place(kart, base + ds, lateral, speed);
      kart.bestLap = 26.1;
      if (i === 0) {
        kart.finished = true;
        kart.finishTime = 84.6;
      }
    });
    state.player.boostT = 0.9;
    celebrateFinish();
    for (let i = 0; i < 34; i++) updateParticles(1 / 30);
    state.camera.zoom = 0.92;
    snapCameraToPlayer();
  }
  state.standings = computeStandings(state.karts);
}

function seedActionParticles() {
  for (const kart of state.karts) {
    if (kart.boostT > 0) {
      for (let i = 0; i < 26; i++) {
        const back = 30 + i * 7;
        state.particles.push({
          x: kart.x - Math.cos(kart.angle) * back + (Math.random() - 0.5) * 14,
          y: kart.y - Math.sin(kart.angle) * back + (Math.random() - 0.5) * 14,
          vx: 0,
          vy: 0,
          life: 0.34,
          maxLife: 0.34,
          size: 15 - i * 0.35,
          color: i % 2 ? "#ffc53d" : "#ff7a45",
          kind: "flame",
        });
      }
    }
    if (kart.drifting) {
      for (let i = 0; i < 20; i++) {
        state.particles.push({
          x: kart.x - Math.cos(kart.angle) * (26 + i * 4) + (Math.random() - 0.5) * 26,
          y: kart.y - Math.sin(kart.angle) * (26 + i * 4) + (Math.random() - 0.5) * 26,
          vx: 0,
          vy: 0,
          life: 0.4,
          maxLife: 0.4,
          size: 5 + Math.random() * 4,
          color: "#57c7d8",
          kind: "spark",
        });
      }
    }
  }
  burst(state.particles, state.player.x, state.player.y, "#ffc53d", 10, 120);
}


