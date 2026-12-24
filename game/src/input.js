export function createInput(canvas) {
  const keysDown = new Set();
  const keysJustPressed = new Set();
  let clickTarget = null;

  const handleKeyDown = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!keysDown.has(e.code)) {
      keysJustPressed.add(e.code);
    }
    keysDown.add(e.code);
  };

  const handleKeyUp = (e) => {
    keysDown.delete(e.code);
  };

  const handleClick = (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    clickTarget = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  canvas.addEventListener('mousedown', handleClick);

  return {
    moveVector() {
      let x = 0;
      let y = 0;
      if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) y -= 1;
      if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) y += 1;
      if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) x -= 1;
      if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) x += 1;
      const len = Math.sqrt(x * x + y * y);
      if (len > 0) {
        x /= len;
        y /= len;
      }
      return { x, y };
    },

    sprintHeld() {
      return keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
    },

    consumeInteract() {
      if (keysJustPressed.has('KeyE')) {
        keysJustPressed.delete('KeyE');
        return true;
      }
      return false;
    },

    consumeBell() {
      if (keysJustPressed.has('Space')) {
        keysJustPressed.delete('Space');
        return true;
      }
      return false;
    },

    pressed(code) {
      if (keysJustPressed.has(code)) { keysJustPressed.delete(code); return true; }
      return false;
    },

    consumeAnyKey() {
      if (keysJustPressed.size > 0) {
        keysJustPressed.clear();
        return true;
      }
      return false;
    },

    clickTarget() {
      const target = clickTarget;
      clickTarget = null;
      return target;
    },

    clearClick() {
      clickTarget = null;
    }
  };
}
