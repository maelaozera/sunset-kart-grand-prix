// Procedural WebAudio sounds: engine hum, pickups, boosts and fanfares.
// Everything is synthesized; the game loads no audio files.
export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let engineFilter = null;

  const audio = {
    muted: false,
    ensure() {
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume();
        return true;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = audio.muted ? 0 : 0.5;
      master.connect(ctx.destination);
      return true;
    },
    toggleMute() {
      audio.muted = !audio.muted;
      if (master) master.gain.value = audio.muted ? 0 : 0.5;
      return audio.muted;
    },
    tone(freq, dur, type = "sine", vol = 0.22, slideTo = null, delay = 0) {
      if (!audio.ensure()) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    },
    countdown(final) {
      audio.tone(final ? 880 : 440, final ? 0.5 : 0.22, "square", 0.16);
    },
    pickup() {
      audio.tone(660, 0.12, "triangle", 0.24);
      audio.tone(990, 0.16, "triangle", 0.24, null, 0.09);
      audio.tone(1320, 0.22, "triangle", 0.2, null, 0.18);
    },
    boost() {
      audio.tone(220, 0.55, "sawtooth", 0.13, 920);
    },
    horn() {
      audio.tone(392, 0.28, "square", 0.18);
      audio.tone(523, 0.28, "square", 0.14, null, 0.02);
    },
    slip() {
      audio.tone(900, 0.4, "sine", 0.2, 240);
    },
    shield() {
      audio.tone(523, 0.3, "sine", 0.2, 784);
    },
    click() {
      audio.tone(740, 0.07, "triangle", 0.16);
    },
    lap() {
      audio.tone(784, 0.14, "triangle", 0.22);
      audio.tone(1046, 0.2, "triangle", 0.22, null, 0.12);
    },
    fanfare() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((freq, i) => {
        audio.tone(freq, 0.34, "triangle", 0.24, null, i * 0.16);
      });
    },
    startEngine() {
      if (!audio.ensure() || engineOsc) return;
      engineOsc = ctx.createOscillator();
      engineOsc.type = "sawtooth";
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = "lowpass";
      engineFilter.frequency.value = 520;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      engineOsc.connect(engineFilter).connect(engineGain).connect(master);
      engineOsc.start();
    },
    updateEngine(speedRatio, racing) {
      if (!ctx || !engineOsc) return;
      const target = racing ? 0.035 + Math.abs(speedRatio) * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engineOsc.frequency.setTargetAtTime(
        62 + Math.abs(speedRatio) * 168,
        ctx.currentTime,
        0.06,
      );
      engineFilter.frequency.setTargetAtTime(
        420 + Math.abs(speedRatio) * 900,
        ctx.currentTime,
        0.08,
      );
    },
    stopEngine() {
      if (!ctx || !engineGain) return;
      engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    },
  };
  return audio;
}

// Maps an item id to its signature sound effect.
export function playItemSound(audio, itemId) {
  if (itemId === "turbo") audio.boost();
  else if (itemId === "shield") audio.shield();
  else if (itemId === "horn") audio.horn();
  else if (itemId === "peel") audio.tone(330, 0.16, "triangle", 0.18, 220);
}

