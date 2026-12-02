// World simulation for Retro Space Shooter.

import { BULLET, ENEMY, FIELD, LEVEL, LIVES, PLAYER, POOL_SIZE } from './config.js';

export const KIND_ENEMY = 0;
export const KIND_BULLET = 1;
export const KIND_PARTICLE = 2;

export const EVENT_HIT = 1;
export const EVENT_SCORE = 2;
export const EVENT_SHOOT = 4;
export const EVENT_LEVEL = 8;
export const EVENT_OVER = 16;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: (FIELD.width - PLAYER.width) / 2,
    y: FIELD.groundY - PLAYER.height - 20,
    width: PLAYER.width,
    height: PLAYER.height,
    invulnerable: 0,
    cooldown: 0,
  };

  const items = [];
  for (let i = 0; i < POOL_SIZE; i++) {
    items.push({ active: false, kind: KIND_ENEMY, x: 0, y: 0, width: 0, height: 0, speed: 0, vx: 0, life: 1 });
  }

  const state = {
    player,
    items,
    score: 0,
    lives: LIVES,
    level: 1,
    elapsed: 0,
    enemyTimer: 0,
  };

  function reset() {
    player.x = (FIELD.width - player.width) / 2;
    player.y = FIELD.groundY - PLAYER.height - 20;
    player.invulnerable = 0;
    player.cooldown = 0;
    for (const item of items) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.enemyTimer = ENEMY.interval;
  }

  function freeItem() {
    for (let i = 0; i < items.length; i++) {
      if (!items[i].active) return items[i];
    }
    return null;
  }

  function spawnEnemy() {
    const item = freeItem();
    if (!item) return;
    item.active = true;
    item.kind = KIND_ENEMY;
    item.width = ENEMY.minWidth + random() * (ENEMY.maxWidth - ENEMY.minWidth);
    item.height = ENEMY.height;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = ENEMY.speed + ENEMY.speedPerLevel * (state.level - 1) + random() * ENEMY.speedJitter;
    item.vx = (random() - 0.5) * 60;
  }

  function spawnBullet() {
    const item = freeItem();
    if (!item) return;
    item.active = true;
    item.kind = KIND_BULLET;
    item.width = BULLET.width;
    item.height = BULLET.height;
    item.x = player.x + player.width / 2 - BULLET.width / 2;
    item.y = player.y - BULLET.height;
    item.speed = BULLET.speed;
    item.vx = 0;
  }

  function spawnExplosion(x, y) {
    for (let i = 0; i < 6; i++) {
      const p = freeItem();
      if (!p) break;
      p.active = true;
      p.kind = KIND_PARTICLE;
      p.width = 6 + random() * 6;
      p.height = p.width;
      p.x = x;
      p.y = y;
      const angle = random() * Math.PI * 2;
      const spd = 100 + random() * 200;
      p.vx = Math.cos(angle) * spd;
      p.speed = Math.sin(angle) * spd;
      p.life = 0.4;
    }
  }

  function enemyInterval() {
    return Math.max(ENEMY.minInterval, ENEMY.interval * ENEMY.intervalScale ** (state.level - 1));
  }

  function step(dt, direction, shooting, harmless) {
    let events = 0;
    const oldLevel = state.level;
    state.elapsed += dt;
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.elapsed / LEVEL.seconds));
    if (state.level > oldLevel) events |= EVENT_LEVEL;

    // Move player
    player.x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * dt));
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.cooldown > 0) player.cooldown = Math.max(0, player.cooldown - dt);

    // Fire bullets
    if ((shooting || harmless) && player.cooldown <= 0) {
      spawnBullet();
      player.cooldown = PLAYER.fireCooldown;
      events |= EVENT_SHOOT;
    }

    // Spawn enemies
    state.enemyTimer -= dt;
    if (state.enemyTimer <= 0) {
      spawnEnemy();
      state.enemyTimer += enemyInterval();
    }

    // Update items & collisions
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.active) continue;

      if (item.kind === KIND_BULLET) {
        item.y -= item.speed * dt;
        if (item.y + item.height < 0) {
          item.active = false;
          continue;
        }
        // Check bullet vs enemy collision
        for (let j = 0; j < items.length; j++) {
          const enemy = items[j];
          if (!enemy.active || enemy.kind !== KIND_ENEMY) continue;
          if (overlaps(item, enemy)) {
            item.active = false;
            enemy.active = false;
            spawnExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
            state.score += ENEMY.scoreValue * state.level;
            events |= EVENT_SCORE;
            break;
          }
        }
      } else if (item.kind === KIND_ENEMY) {
        item.y += item.speed * dt;
        item.x += (item.vx || 0) * dt;
        if (item.x < 0 || item.x + item.width > FIELD.width) item.vx = -(item.vx || 0);

        if (item.y > FIELD.groundY) {
          item.active = false;
          continue;
        }

        // Check enemy vs player collision
        if (!harmless && player.invulnerable <= 0 && overlaps(item, player)) {
          item.active = false;
          spawnExplosion(player.x + player.width / 2, player.y + player.height / 2);
          state.lives -= 1;
          player.invulnerable = PLAYER.invulnerable;
          events |= EVENT_HIT;
          if (state.lives <= 0) {
            events |= EVENT_OVER;
          }
        }
      } else if (item.kind === KIND_PARTICLE) {
        item.x += item.vx * dt;
        item.y += item.speed * dt;
        item.life -= dt;
        if (item.life <= 0) item.active = false;
      }
    }

    return events;
  }

  return { state, reset, step };
}
