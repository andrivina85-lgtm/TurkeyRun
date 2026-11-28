// Keyboard and mouse input. Actions are edge-triggered bits the loop takes once per frame;
// held keys are reported separately for the slide (hold to stay low).
// Keys: Space / ArrowUp / W = jump, ArrowDown / S = slide, H = hide, Enter = confirm,
// P = pause, M = mute, R = restart. Mouse: click the canvas = jump; the on-screen buttons
// below the canvas jump, slide and hide for players who prefer the mouse.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_HIDE = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;
export const ACTION_RESTART = 64;

export function createInput(canvas) {
  let actions = 0;
  let slideHeld = false;

  function press(bit) {
    actions |= bit;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    switch (event.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        event.preventDefault();
        press(ACTION_JUMP);
        break;
      case 'ArrowDown':
      case 'KeyS':
        event.preventDefault();
        press(ACTION_SLIDE);
        slideHeld = true;
        break;
      case 'KeyH':
        press(ACTION_HIDE);
        break;
      case 'Enter':
        press(ACTION_CONFIRM);
        break;
      case 'KeyP':
      case 'Escape':
        press(ACTION_PAUSE);
        break;
      case 'KeyM':
        press(ACTION_MUTE);
        break;
      case 'KeyR':
        press(ACTION_RESTART);
        break;
      default:
        break;
    }
  }

  function onKeyUp(event) {
    if (event.code === 'ArrowDown' || event.code === 'KeyS') slideHeld = false;
  }

  function onPointerDown(event) {
    // Clicking the canvas jumps; the on-screen buttons handle themselves.
    if (event.target === canvas) press(ACTION_JUMP);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    isSlideHeld() {
      return slideHeld;
    },
    bindButton(id, bit) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        press(bit);
        if (bit === ACTION_SLIDE) slideHeld = true;
      });
      el.addEventListener('pointerup', () => {
        if (bit === ACTION_SLIDE) slideHeld = false;
      });
      el.addEventListener('pointerleave', () => {
        if (bit === ACTION_SLIDE) slideHeld = false;
      });
    },
  };
}
