// Keyboard and mouse input. Controls:
//   W / Up accelerate, S / Down brake + reverse, A D / arrows steer,
//   Shift drift, Space or E use item, P pause, M mute, Enter start.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    keys,
    mouse: { x: 0, y: 0, down: false, clicked: false },
    steer: 0,
    throttle: 0,
    brake: 0,
    drift: false,
    consume(code) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
      return false;
    },
    consumeClick() {
      const was = input.mouse.clicked;
      input.mouse.clicked = false;
      return was;
    },
    poll() {
      const left = keys.has("ArrowLeft") || keys.has("KeyA");
      const right = keys.has("ArrowRight") || keys.has("KeyD");
      input.steer = (right ? 1 : 0) - (left ? 1 : 0);
      input.throttle = keys.has("ArrowUp") || keys.has("KeyW") ? 1 : 0;
      input.brake = keys.has("ArrowDown") || keys.has("KeyS") ? 1 : 0;
      input.drift = keys.has("ShiftLeft") || keys.has("ShiftRight");
      return input;
    },
  };

  window.addEventListener("keydown", (event) => {
    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
        event.code,
      )
    ) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener("keyup", (event) => {
    keys.delete(event.code);
  });
  window.addEventListener("blur", () => {
    keys.clear();
  });

  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  canvas.addEventListener("mousemove", toCanvas);
  canvas.addEventListener("mousedown", (event) => {
    toCanvas(event);
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener("mouseup", () => {
    input.mouse.down = false;
  });
  return input;
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function playerControls(input) {
  input.poll();
  return {
    steer: input.steer,
    throttle: input.throttle,
    brake: input.brake,
    drift: input.drift,
  };
}

