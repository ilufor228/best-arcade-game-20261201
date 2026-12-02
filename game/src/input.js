// Keyboard and pointer/touch input for Retro Space Shooter.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SHOOT = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SHOOT = new Set(['Space', 'KeyW', 'ArrowUp']);

export function createInput(target) {
  let left = false;
  let right = false;
  let shooting = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (SHOOT.has(event.code)) {
      shooting = true;
      if (!event.repeat) {
        actions |= ACTION_CONFIRM;
        actions |= ACTION_SHOOT;
      }
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (SHOOT.has(event.code)) shooting = false;
  });

  window.addEventListener('blur', () => {
    left = false;
    right = false;
    shooting = false;
  });

  target.addEventListener('pointerdown', (e) => {
    actions |= ACTION_CONFIRM;
    shooting = true;
    const rect = target.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width / 3) {
      left = true;
      right = false;
    } else if (x > (rect.width * 2) / 3) {
      right = true;
      left = false;
    }
  });

  target.addEventListener('pointerup', () => {
    left = false;
    right = false;
    shooting = false;
  });

  target.addEventListener('pointermove', (e) => {
    if (e.buttons > 0) {
      const rect = target.getBoundingClientRect();
      const x = e.clientX - rect.left;
      if (x < rect.width / 3) {
        left = true;
        right = false;
      } else if (x > (rect.width * 2) / 3) {
        right = true;
        left = false;
      } else {
        left = false;
        right = false;
      }
    }
  });

  return {
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    isShooting() {
      return shooting;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
