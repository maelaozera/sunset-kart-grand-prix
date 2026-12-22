// Kart state, arcade physics, AI drivers and race standings.
import { RACERS, TUNING, TOTAL_LAPS, clamp, wrapAngle } from "./config.js";
import { pointAt, nearestOnTrack, curvatureAhead } from "./track.js";

export function createKarts(track, playerStyle) {
  return RACERS.map((racer, i) => {
    const slot = track.gridSlots[i];
    const pos = pointAt(track, slot.s, slot.lateral);
    const style =
      i === 0
        ? { ...racer, ...playerStyle, name: "You" }
        : racer;
    return {
      id: i,
      name: style.name,
      color: style.color,
      accent: style.accent,
      helmet: style.helmet,
      skill: racer.skill,
      isPlayer: i === 0,
      x: pos.x,
      y: pos.y,
      angle: pos.angle,
      speed: 0,
      steerVis: 0,
      index: pos.index,
      s: ((slot.s % track.length) + track.length) % track.length,
      sDist: slot.s,
      lateral: slot.lateral,
      lap: 1,
      position: i + 1,
      offTrack: false,
      drifting: false,
      driftCharge: 0,
      driftDir: 0,
      boostT: 0,
      shieldT: 0,
      stunT: 0,
      spinT: 0,
      item: null,
      itemUseT: 0,
      finished: false,
      finishTime: null,
      lapStart: 0,
      lastLap: null,
      bestLap: null,
      lane: slot.lateral,
      lanePhase: i * 1.37,
      wobble: 0,
    };
  });
}

export function placeKartAt(track, kart, sDist, lateral, speed = 0) {
  const pos = pointAt(track, sDist, lateral);
  kart.x = pos.x;
  kart.y = pos.y;
  kart.angle = pos.angle;
  kart.index = pos.index;
  kart.s = ((sDist % track.length) + track.length) % track.length;
  kart.sDist = sDist;
  kart.lateral = lateral;
  kart.speed = speed;
  kart.lap = clamp(Math.floor(sDist / track.length) + 1, 1, TOTAL_LAPS);
}

function updateProgress(track, kart, raceTime) {
  const near = nearestOnTrack(track, kart.x, kart.y, kart.index);
  kart.index = near.index;
  kart.lateral = near.lateral;
  let delta = near.s - kart.s;
  if (delta > track.length / 2) delta -= track.length;
  if (delta < -track.length / 2) delta += track.length;
  if (Math.abs(delta) < 260) kart.sDist += delta;
  kart.s = near.s;
  kart.offTrack = Math.abs(near.lateral) > track.halfWidth + 6;
  const newLap = clamp(
    Math.floor(kart.sDist / track.length) + 1,
    1,
    TOTAL_LAPS,
  );
  if (newLap > kart.lap && raceTime > 0) {
    kart.lastLap = raceTime - kart.lapStart;
    if (kart.bestLap == null || kart.lastLap < kart.bestLap) {
      kart.bestLap = kart.lastLap;
    }
    kart.lapStart = raceTime;
    kart.lap = newLap;
    kart.justLapped = true;
  }
  if (!kart.finished && kart.sDist >= TOTAL_LAPS * track.length) {
    kart.finished = true;
    kart.finishTime = raceTime;
    kart.lap = TOTAL_LAPS;
  }
}

export function driveKart(track, kart, controls, dt, raceTime, particles) {
  const stunned = kart.stunT > 0 || kart.spinT > 0;
  if (kart.stunT > 0) kart.stunT -= dt;
  if (kart.spinT > 0) {
    kart.spinT -= dt;
    kart.angle += dt * 11;
    kart.speed = Math.max(0, kart.speed - 420 * dt);
  }
  if (kart.boostT > 0) kart.boostT -= dt;
  if (kart.shieldT > 0) kart.shieldT -= dt;

  const boosting = kart.boostT > 0;
  let topSpeed = TUNING.maxSpeed * (kart.isPlayer ? 1 : kart.skill);
  if (boosting) topSpeed = TUNING.boostSpeed;
  if (kart.offTrack && !boosting) topSpeed = Math.min(topSpeed, TUNING.offTrackSpeed);

  if (!stunned) {
    if (controls.throttle > 0) {
      kart.speed += TUNING.accel * controls.throttle * dt;
    } else if (controls.brake > 0) {
      if (kart.speed > 24) kart.speed -= TUNING.brake * dt;
      else kart.speed -= 210 * dt;
    } else {
      kart.speed -= kart.speed * TUNING.drag * dt;
    }
  }
  kart.speed = clamp(kart.speed, -TUNING.reverseSpeed, topSpeed + 60);
  if (!boosting && kart.speed > topSpeed) {
    kart.speed = Math.max(topSpeed, kart.speed - 260 * dt);
  }
  if (Math.abs(kart.speed) < 2 && controls.throttle === 0) kart.speed = 0;

  // Steering: sharper while drifting, scaled by speed so karts feel planted.
  const speedFactor = clamp(Math.abs(kart.speed) / 180, 0, 1);
  const wantDrift =
    controls.drift && Math.abs(controls.steer) > 0.15 && kart.speed > 152 && !stunned;
  if (wantDrift && !kart.drifting) {
    kart.drifting = true;
    kart.driftDir = Math.sign(controls.steer);
    kart.driftCharge = 0;
  }
  if (kart.drifting) {
    if (!controls.drift || kart.speed < 104 || stunned) {
      // Release: a charged drift pays out as a mini-turbo.
      if (kart.driftCharge > 0.55) kart.boostT = Math.max(kart.boostT, 0.85);
      else if (kart.driftCharge > 0.28) kart.boostT = Math.max(kart.boostT, 0.4);
      kart.drifting = false;
      kart.driftCharge = 0;
    } else {
      kart.driftCharge = Math.min(1, kart.driftCharge + dt * 0.75);
      kart.speed -= 26 * dt;
    }
  }
  const steerRate = kart.drifting ? TUNING.driftSteerRate : TUNING.steerRate;
  if (!stunned) {
    const dir = kart.speed < 0 ? -1 : 1;
    kart.angle += controls.steer * steerRate * speedFactor * dir * dt;
  }
  kart.steerVis += (controls.steer - kart.steerVis) * Math.min(1, dt * 10);

  kart.x += Math.cos(kart.angle) * kart.speed * dt;
  kart.y += Math.sin(kart.angle) * kart.speed * dt;
  kart.wobble += dt * (2 + Math.abs(kart.speed) / 60);

  spawnDriveParticles(kart, dt, particles);
  updateProgress(track, kart, raceTime);
}

function spawnDriveParticles(kart, dt, particles) {
  if (!particles) return;
  const backX = kart.x - Math.cos(kart.angle) * 26;
  const backY = kart.y - Math.sin(kart.angle) * 26;
  if (kart.boostT > 0 && Math.random() < 0.9) {
    particles.push({
      x: backX,
      y: backY,
      vx: -Math.cos(kart.angle) * 190 + (Math.random() - 0.5) * 60,
      vy: -Math.sin(kart.angle) * 190 + (Math.random() - 0.5) * 60,
      life: 0.34,
      maxLife: 0.34,
      size: 13 + Math.random() * 10,
      color: Math.random() < 0.5 ? "#ffc53d" : "#ff7a45",
      kind: "flame",
    });
  }
  if (kart.drifting && Math.random() < 0.85) {
    particles.push({
      x: backX + (Math.random() - 0.5) * 22,
      y: backY + (Math.random() - 0.5) * 22,
      vx: (Math.random() - 0.5) * 90,
      vy: (Math.random() - 0.5) * 90,
      life: 0.4,
      maxLife: 0.4,
      size: 4 + kart.driftCharge * 6,
      color: kart.driftCharge > 0.55 ? "#57c7d8" : "#fff6e5",
      kind: "spark",
    });
  }
  if (kart.offTrack && Math.abs(kart.speed) > 90 && Math.random() < 0.6) {
    particles.push({
      x: backX,
      y: backY,
      vx: (Math.random() - 0.5) * 70,
      vy: (Math.random() - 0.5) * 70 - 24,
      life: 0.55,
      maxLife: 0.55,
      size: 8 + Math.random() * 8,
      color: "rgba(246,211,138,0.75)",
      kind: "dust",
    });
  }
}

export function aiControls(track, kart, player, raceTime) {
  // Aim at a point on the racing line ahead, with a wandering lane offset
  // so the pack spreads out instead of forming a single-file train.
  const lookahead = 150 + Math.abs(kart.speed) * 0.55;
  const laneWander = Math.sin(raceTime * 0.35 + kart.lanePhase) * 34;
  const targetLane = clamp(kart.lane * 0.4 + laneWander, -56, 56);
  const target = pointAt(track, kart.s + lookahead, targetLane);
  const desired = Math.atan2(target.y - kart.y, target.x - kart.x);
  const diff = wrapAngle(desired - kart.angle);
  const steer = clamp(diff * 2.1, -1, 1);

  // Brake for curvature ahead; braver drivers brake later.
  const curv = curvatureAhead(track, kart.s, 330);
  const cornerSpeed = clamp(372 - curv * 2050 * (2 - kart.skill), 172, 362);
  // Gentle rubber-banding keeps the race close without feeling unfair.
  const gap = player.sDist - kart.sDist;
  const rubber = clamp(gap / 2600, -0.045, 0.055);
  const targetSpeed = Math.min(cornerSpeed, TUNING.maxSpeed * (kart.skill + rubber));
  let throttle = 0;
  let brake = 0;
  if (kart.speed < targetSpeed) throttle = 1;
  else if (kart.speed > targetSpeed + 55) brake = 0.8;
  const drift = Math.abs(diff) > 0.62 && kart.speed > 208;
  return { steer, throttle, brake, drift };
}

export function applyKartCollisions(karts) {
  const minDist = TUNING.kartRadius * 1.72;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 === 0 || d2 > minDist * minDist) continue;
      const d = Math.sqrt(d2);
      const push = ((minDist - d) / 2) * 0.72;
      const ux = dx / d;
      const uy = dy / d;
      a.x -= ux * push;
      a.y -= uy * push;
      b.x += ux * push;
      b.y += uy * push;
      const avg = (a.speed + b.speed) / 2;
      a.speed = a.speed * 0.82 + avg * 0.18;
      b.speed = b.speed * 0.82 + avg * 0.18;
    }
  }
}

export function computeStandings(karts) {
  const sorted = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.sDist - a.sDist;
  });
  sorted.forEach((kart, i) => {
    kart.position = i + 1;
  });
  return sorted;
}

