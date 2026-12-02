// Renderer for Retro Space Shooter.

import { FIELD, FONT, LIVES, PALETTE } from './config.js';
import { KIND_BULLET, KIND_ENEMY, KIND_PARTICLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 620, top: 140, line: 36, bottom: 80 };
const LIFE_SIZE = 22;
const LIFE_GAP = 10;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score: ');
  const levelLabel = cachedLabel('Level: ');
  const finalLabel = cachedLabel('Final Score: ');
  const bestLabel = cachedLabel('Best Score: ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawField(state) {
    // Space background
    context.fillStyle = PALETTE.space;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Grid / ground line
    context.strokeStyle = '#1e2640';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    context.lineTo(FIELD.width, FIELD.groundY);
    context.stroke();

    // Items (enemies, bullets, particles)
    const items = state.items;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.active) continue;

      if (item.kind === KIND_BULLET) {
        context.fillStyle = PALETTE.bullet;
        context.shadowColor = PALETTE.bullet;
        context.shadowBlur = 10;
        context.fillRect(item.x, item.y, item.width, item.height);
        context.shadowBlur = 0;
      } else if (item.kind === KIND_ENEMY) {
        context.fillStyle = PALETTE.enemy1;
        context.shadowColor = PALETTE.enemy1;
        context.shadowBlur = 8;
        context.fillRect(item.x, item.y, item.width, item.height);
        // Inner detail
        context.fillStyle = '#ffffff';
        context.fillRect(item.x + item.width / 4, item.y + item.height / 3, item.width / 2, 6);
        context.shadowBlur = 0;
      } else if (item.kind === KIND_PARTICLE) {
        context.fillStyle = PALETTE.accent;
        context.globalAlpha = Math.max(0, item.life * 2.5);
        context.fillRect(item.x, item.y, item.width, item.height);
        context.globalAlpha = 1.0;
      }
    }

    // Player ship
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 12) % 2 === 1) {
      context.save();
      context.translate(player.x + player.width / 2, player.y + player.height / 2);
      context.fillStyle = PALETTE.player;
      context.shadowColor = PALETTE.playerGlow;
      context.shadowBlur = 15;

      // Draw fighter spaceship
      context.beginPath();
      context.moveTo(0, -player.height / 2);
      context.lineTo(player.width / 2, player.height / 2);
      context.lineTo(0, player.height / 3);
      context.lineTo(-player.width / 2, player.height / 2);
      context.closePath();
      context.fill();
      context.shadowBlur = 0;
      context.restore();
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 32, 24, 28, PALETTE.text, 'left');
    text(levelLabel(state.level), FIELD.width / 2, 24, 28, PALETTE.accent, 'center');

    const firstLife = FIELD.width - 32 - LIVES * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
    text('Lives', firstLife - 16, 24, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life++) {
      context.fillStyle = life < state.lives ? PALETTE.player : '#333b52';
      context.fillRect(firstLife + life * (LIFE_SIZE + LIFE_GAP), 28, LIFE_SIZE, LIFE_SIZE);
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;

    context.fillStyle = PALETTE.panel;
    context.strokeStyle = PALETTE.player;
    context.lineWidth = 3;
    context.shadowColor = PALETTE.playerGlow;
    context.shadowBlur = 20;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeRect(x, y, PANEL.width, height);
    context.shadowBlur = 0;

    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 80, 52, PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i++) {
      text(lines[i], FIELD.width / 2, y + PANEL.top + i * PANEL.line, 24, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 44, 26, PALETTE.accent, 'center');
  }

  const TITLE_LINES = ['Destroy alien invaders. Dodge enemy craft.', 'Move: ← → or A D | Shoot: Space | Pause: P', ''];
  const PAUSED_LINES = ['The galaxy is waiting for your return.'];
  const OVER_LINES = ['', ''];

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);

    if (screen === SCREEN_TITLE) {
      TITLE_LINES[2] = bestLabel(best);
      drawPanel('RETRO STARFIGHTER', TITLE_LINES, 'Press Space or Click to Start');
      return;
    }

    drawHud(state);

    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', PAUSED_LINES, 'Press P to Resume');
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel('MISSION FAILED', OVER_LINES, 'Press Space or Click to Play Again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
