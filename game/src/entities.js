// The things that move: the salvage skiff, the falling shards/mines/powerups,
// the particles they burst into and the floating score popups.
// Every entity is a plain object; world.js owns the rules, render.js the look.

import { CONFIG } from './config.js';

/** The player's salvage skiff. */
export function createPlayer() {
  return {
    x: CONFIG.width / 2,
    y: CONFIG.player.y,
    vx: 0,
    tilt: 0,
    shield: false,
    magnetUntil: 0,
    invulnUntil: 0,
    alive: true,
  };
}

/**
 * One falling object.
 * kind: 'shard' | 'mine' | 'prism' | 'cell' | 'magnet'
 */
export function createFalling(kind, x, speed, rng) {
  const radii = {
    shard: CONFIG.falling.shardRadius,
    mine: CONFIG.falling.mineRadius,
    prism: CONFIG.falling.prismRadius,
    cell: CONFIG.falling.cellRadius,
    magnet: CONFIG.falling.cellRadius,
  };
  return {
    kind,
    x,
    y: -30,
    vy: speed * rng.range(0.9, 1.15),
    vx: rng.range(-CONFIG.falling.drift, CONFIG.falling.drift),
    rot: rng.range(0, Math.PI * 2),
    vr: rng.range(-CONFIG.falling.spin, CONFIG.falling.spin),
    r: radii[kind],
    grazed: false,
    wobble: rng.range(0, Math.PI * 2),
  };
}

/** A burst of sparks. `particles` is the array they live in. */
export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 40,
      life: 0.5 + Math.random() * 0.4,
      age: 0,
      size: 2 + Math.random() * 3,
      color,
    });
  }
  // Never let a long chain of explosions grow the array without bound.
  if (particles.length > 400) particles.splice(0, particles.length - 400);
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    if (p.age >= p.life) particles.splice(i, 1);
  }
}

/** Floating score text ("+80", "GRAZE +25", "WAVE CLEAR"). */
export function addPopup(popups, x, y, text, color, big) {
  popups.push({ x, y, text, color, age: 0, life: big ? 1.4 : 0.9, big: !!big });
}

export function updatePopups(popups, dt) {
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.age += dt;
    p.y -= 46 * dt;
    if (p.age >= p.life) popups.splice(i, 1);
  }
}
