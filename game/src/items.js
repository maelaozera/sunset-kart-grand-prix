// Item boxes, pickups and the four original power-ups.
import { ITEM_DEFS, ITEM_IDS } from "./config.js";
import { pointAt } from "./track.js";

export function createItemBoxes(track) {
  return track.itemBoxSpots.map((spot, i) => {
    const pos = pointAt(track, spot.s, spot.lateral);
    return {
      id: i,
      x: pos.x,
      y: pos.y,
      s: spot.s,
      lateral: spot.lateral,
      active: true,
      respawnT: 0,
      phase: i * 0.83,
    };
  });
}

export function randomItemFor(kart, standings) {
  // Racers further back draw stronger items, kart-racer tradition.
  const place = kart.position || 4;
  const weights =
    place <= 2
      ? { turbo: 2, shield: 4, peel: 4, horn: 1 }
      : place <= 5
        ? { turbo: 4, shield: 3, peel: 2, horn: 2 }
        : { turbo: 6, shield: 2, peel: 1, horn: 3 };
  let total = 0;
  for (const id of ITEM_IDS) total += weights[id];
  let roll = Math.random() * total;
  for (const id of ITEM_IDS) {
    roll -= weights[id];
    if (roll <= 0) return id;
  }
  return "turbo";
}

export function updateItemBoxes(state, dt, onPlayerPickup) {
  for (const box of state.boxes) {
    if (!box.active) {
      box.respawnT -= dt;
      if (box.respawnT <= 0) box.active = true;
      continue;
    }
    for (const kart of state.karts) {
      if (kart.item || kart.finished) continue;
      const dx = kart.x - box.x;
      const dy = kart.y - box.y;
      if (dx * dx + dy * dy < 44 * 44) {
        box.active = false;
        box.respawnT = 6;
        kart.item = randomItemFor(kart, state.standings);
        kart.itemUseT = kart.isPlayer ? 0 : 1.2 + Math.random() * 3.2;
        burst(state.particles, box.x, box.y, "#ffc53d", 16);
        if (kart.isPlayer && onPlayerPickup) onPlayerPickup(kart.item);
        break;
      }
    }
  }
}

export function burst(particles, x, y, color, count, speed = 170) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const v = speed * (0.45 + Math.random() * 0.75);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.55,
      maxLife: 0.55,
      size: 4 + Math.random() * 6,
      color,
      kind: "spark",
    });
  }
}

export function useItem(state, kart) {
  if (!kart.item) return null;
  const item = kart.item;
  kart.item = null;
  if (item === "turbo") {
    kart.boostT = Math.max(kart.boostT, 1.7);
    burst(state.particles, kart.x, kart.y, "#ffc53d", 18, 220);
  } else if (item === "shield") {
    kart.shieldT = 9;
    burst(state.particles, kart.x, kart.y, "#57c7d8", 14, 150);
  } else if (item === "peel") {
    const bx = kart.x - Math.cos(kart.angle) * 52;
    const by = kart.y - Math.sin(kart.angle) * 52;
    state.hazards.push({
      x: bx,
      y: by,
      ownerId: kart.id,
      age: 0,
      life: 26,
      phase: Math.random() * Math.PI * 2,
    });
  } else if (item === "horn") {
    state.hornWaves.push({ x: kart.x, y: kart.y, r: 20, life: 0.55, ownerId: kart.id });
    for (const other of state.karts) {
      if (other === kart) continue;
      const dx = other.x - kart.x;
      const dy = other.y - kart.y;
      if (dx * dx + dy * dy < 185 * 185) {
        hitKart(state, other, "horn");
      }
    }
  }
  return item;
}

export function hitKart(state, kart, cause) {
  if (kart.shieldT > 0) {
    kart.shieldT = 0;
    burst(state.particles, kart.x, kart.y, "#57c7d8", 20, 210);
    return "blocked";
  }
  kart.spinT = Math.max(kart.spinT, cause === "peel" ? 1.15 : 0.85);
  kart.boostT = 0;
  burst(state.particles, kart.x, kart.y, "#fff6e5", 14, 180);
  return "spun";
}

export function updateHazards(state, dt) {
  for (const wave of state.hornWaves) {
    wave.r += dt * 520;
    wave.life -= dt;
  }
  state.hornWaves = state.hornWaves.filter((w) => w.life > 0);

  const kept = [];
  for (const hazard of state.hazards) {
    hazard.age += dt;
    hazard.life -= dt;
    let consumed = false;
    if (hazard.age > 0.7) {
      for (const kart of state.karts) {
        if (kart.id === hazard.ownerId && hazard.age < 2.2) continue;
        const dx = kart.x - hazard.x;
        const dy = kart.y - hazard.y;
        if (dx * dx + dy * dy < 36 * 36) {
          hitKart(state, kart, "peel");
          consumed = true;
          break;
        }
      }
    }
    if (!consumed && hazard.life > 0) kept.push(hazard);
  }
  state.hazards = kept;
}

export function updateAiItems(state, dt, onUse) {
  for (const kart of state.karts) {
    if (kart.isPlayer || !kart.item || kart.finished) continue;
    kart.itemUseT -= dt;
    if (kart.itemUseT <= 0) {
      const used = useItem(state, kart);
      if (used && onUse) onUse(kart, used);
    }
  }
}

export function itemLabel(itemId) {
  return itemId ? ITEM_DEFS[itemId] : null;
}

