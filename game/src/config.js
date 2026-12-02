// Configuration for Retro Space Shooter. 1280x720 logical coordinate space.

export const FIELD = { width: 1280, height: 720, groundY: 660 };

export const STEP = 1 / 60;

export const PLAYER = {
  width: 64,
  height: 36,
  speed: 620,
  invulnerable: 1.5,
  fireCooldown: 0.16,
};

export const LIVES = 3;

export const BULLET = {
  width: 6,
  height: 22,
  speed: 950,
};

export const ENEMY = {
  minWidth: 42,
  maxWidth: 68,
  height: 42,
  speed: 180,
  speedPerLevel: 22,
  speedJitter: 40,
  interval: 0.75,
  intervalScale: 0.92,
  minInterval: 0.22,
  scoreValue: 100,
};

export const LEVEL = { seconds: 15, max: 10 };

export const POOL_SIZE = 128;

export const PALETTE = {
  backdrop: '#080a10',
  space: '#101424',
  player: '#00f0ff',
  playerGlow: '#00a8ff',
  bullet: '#ff00ff',
  enemy1: '#ff3366',
  enemy2: '#ff9900',
  enemy3: '#9933ff',
  star: '#ffffff',
  text: '#ffffff',
  muted: '#a0aab8',
  panel: '#151926',
  accent: '#00ffcc',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'retro-shooter.best';
