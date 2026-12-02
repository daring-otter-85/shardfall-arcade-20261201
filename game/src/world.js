// The game itself: phases, waves, spawning, movement, collisions and scoring.
// render.js draws whatever this module leaves in `world`; main.js just calls
// updateWorld once a frame and hands the world to the renderer.

import { CONFIG } from './config.js';
import { createRng } from './random.js';
import {
  addPopup,
  burst,
  createFalling,
  createPlayer,
  updateParticles,
  updatePopups,
} from './entities.js';

const BEST_KEY = 'shardfall.best';

export function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    /* storage unavailable: best score just does not persist */
  }
}

/** A fresh world: title screen, waiting for the player to start. */
export function createWorld(seed) {
  return {
    seed,
    rng: createRng(seed),
    phase: 'title', // title | playing | paused | over
    time: 0,
    score: 0,
    best: loadBest(),
    newBest: false,
    lives: CONFIG.player.startLives,
    wave: 1,
    combo: 0,
    chain: 0,
    chainTimer: 0,
    shardsCaught: 0,
    waveQuota: CONFIG.waves.quotaStart,
    caughtThisWave: 0,
    spawnTimer: 0.6,
    lullTimer: 0,
    shake: 0,
    banner: null, // { text, sub, age, life }
    player: createPlayer(),
    falling: [],
    particles: [],
    popups: [],
    stars: makeStars(createRng(seed ^ 0x9e3779b9)),
    elapsed: 0,
  };
}

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({
      x: rng.range(0, CONFIG.width),
      y: rng.range(0, CONFIG.height),
      z: rng.range(0.25, 1), // depth: nearer stars drift faster and shine brighter
      size: rng.range(0.6, 2.1),
      twinkle: rng.range(0, Math.PI * 2),
    });
  }
  return stars;
}

function showBanner(world, text, sub) {
  world.banner = { text, sub: sub || '', age: 0, life: 2.0 };
}

export function startGame(world) {
  const seed = (world.seed + 1) >>> 0;
  const fresh = createWorld(seed);
  fresh.phase = 'playing';
  fresh.best = world.best;
  showBanner(fresh, 'WAVE 1', 'catch the shards — dodge the mines');
  return fresh;
}

function fallSpeed(world) {
  return Math.min(
    CONFIG.falling.baseFallSpeed + (world.wave - 1) * CONFIG.falling.fallSpeedPerWave,
    CONFIG.falling.maxFallSpeed,
  );
}

function spawnInterval(world) {
  return Math.max(
    CONFIG.spawn.intervalStart - (world.wave - 1) * CONFIG.spawn.intervalPerWave,
    CONFIG.spawn.intervalMin,
  );
}

function pickKind(world) {
  const s = CONFIG.spawn;
  const mineWeight = Math.min(
    s.mineWeightBase + (world.wave - 1) * s.mineWeightPerWave,
    s.mineWeightMax,
  );
  return world.rng.weighted([
    ['shard', s.shardWeight],
    ['mine', mineWeight],
    ['prism', s.prismWeight],
    ['cell', s.cellWeight],
    ['magnet', s.magnetWeight],
  ]);
}

function spawnOne(world) {
  const margin = 24;
  const x = world.rng.range(margin, CONFIG.width - margin);
  world.falling.push(createFalling(pickKind(world), x, fallSpeed(world), world.rng));
}

function multiplier(world) {
  return Math.min(1 + Math.floor(world.chain / CONFIG.scoring.comboStep), CONFIG.scoring.comboMax);
}

function addScore(world, base, x, y, label) {
  const mult = multiplier(world);
  const gained = base * mult;
  world.score += gained;
  const text = label ? `${label} +${gained}` : `+${gained}`;
  addPopup(world.popups, x, y, text, mult > 1 ? '#ffd34d' : '#f2f6ff', mult >= 4);
  return gained;
}

function catchShard(world, item, sound) {
  world.chain += 1;
  world.chainTimer = CONFIG.scoring.comboWindowSeconds;
  world.combo = multiplier(world);
  world.shardsCaught += 1;
  world.caughtThisWave += 1;
  addScore(world, CONFIG.scoring.shard, item.x, item.y, world.combo > 1 ? `x${world.combo}` : '');
  burst(world.particles, item.x, item.y, CONFIG.colors.shard, CONFIG.fx.catchBurst, 190);
  sound.catchShard(world.combo);
  if (world.caughtThisWave >= world.waveQuota) clearWave(world, sound);
}

function clearWave(world, sound) {
  const bonus = CONFIG.scoring.waveClear * world.wave;
  world.score += bonus;
  addPopup(world.popups, CONFIG.width / 2, 220, `WAVE BONUS +${bonus}`, '#4de8ff', true);
  showBanner(world, `WAVE ${world.wave} CLEAR`, `bonus +${bonus}`);
  sound.waveClear();
  world.wave += 1;
  world.caughtThisWave = 0;
  world.waveQuota = CONFIG.waves.quotaStart + (world.wave - 1) * CONFIG.waves.quotaPerWave;
  world.lullTimer = CONFIG.waves.clearLullSeconds;
  world.falling.length = 0;
}

function hitMine(world, item, sound) {
  burst(world.particles, item.x, item.y, CONFIG.colors.mine, CONFIG.fx.explosionBurst, 300);
  world.shake = CONFIG.fx.shakeOnHit;
  world.chain = 0;
  world.combo = 0;
  const now = world.time;
  if (world.player.shield) {
    world.player.shield = false;
    addPopup(world.popups, world.player.x, world.player.y - 40, 'SHIELD DOWN', '#7dff8a', true);
    sound.shieldBreak();
    return;
  }
  sound.explosion();
  if (now < world.player.invulnUntil) return;
  world.lives -= 1;
  world.player.invulnUntil = now + CONFIG.player.invulnSeconds;
  if (world.lives <= 0) endGame(world, sound);
}

function endGame(world, sound) {
  world.phase = 'over';
  world.player.alive = false;
  sound.stopHum();
  sound.gameOver();
  if (world.score > world.best) {
    world.best = world.score;
    world.newBest = true;
    saveBest(world.score);
  }
}

function movePlayer(world, input, dt) {
  const p = world.player;
  const cfg = CONFIG.player;
  if (input.mouseActive && input.mouseX !== null) {
    // Mouse steers: glide toward the pointer, fast but not instant.
    const target = Math.max(cfg.halfWidth, Math.min(CONFIG.width - cfg.halfWidth, input.mouseX));
    const dx = target - p.x;
    p.vx = dx * 10;
    p.x += p.vx * dt;
  } else {
    if (input.left) p.vx -= cfg.accel * dt;
    if (input.right) p.vx += cfg.accel * dt;
    p.vx *= Math.exp(-cfg.friction * dt);
    p.vx = Math.max(-cfg.maxSpeed, Math.min(cfg.maxSpeed, p.vx));
    p.x += p.vx * dt;
  }
  p.x = Math.max(cfg.halfWidth, Math.min(CONFIG.width - cfg.halfWidth, p.x));
  p.tilt += ((p.vx / cfg.maxSpeed) * 0.28 - p.tilt) * Math.min(1, dt * 12);
}

/** One frame of the game. Called with real elapsed seconds (clamped by main.js). */
export function updateWorld(world, input, sound, dt) {
  world.time += dt;
  world.shake = Math.max(0, world.shake - CONFIG.fx.shakeDecay * dt);
  if (world.banner) {
    world.banner.age += dt;
    if (world.banner.age >= world.banner.life) world.banner = null;
  }
  updateParticles(world.particles, dt);
  updatePopups(world.popups, dt);

  // Starfield always drifts, even on the title screen.
  for (const s of world.stars) {
    s.y += (6 + s.z * 22) * dt;
    s.twinkle += dt * 2;
    if (s.y > CONFIG.height + 2) {
      s.y = -2;
      s.x = world.rng.range(0, CONFIG.width);
    }
  }

  // On the title and game-over screens, staged falling things drift slowly
  // as decoration; no collisions run there, so nothing can be caught or hit.
  if (world.phase === 'title' || world.phase === 'over') {
    for (const item of world.falling) {
      item.y += 42 * dt;
      item.rot += item.vr * dt * 0.5;
      if (item.y > CONFIG.height + 40) {
        item.y = -30;
        item.x = world.rng.range(24, CONFIG.width - 24);
      }
    }
  }

  if (world.phase === 'playing') {
    world.elapsed += dt;
    if (world.chainTimer > 0) {
      world.chainTimer -= dt;
      if (world.chainTimer <= 0) {
        world.chain = 0;
        world.combo = 0;
      }
    }
    movePlayer(world, input, dt);

    if (world.lullTimer > 0) {
      world.lullTimer -= dt;
      if (world.lullTimer <= 0) showBanner(world, `WAVE ${world.wave}`, 'good luck, salvager');
    } else {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        spawnOne(world);
        world.spawnTimer = spawnInterval(world) * world.rng.range(0.75, 1.25);
      }
    }

    const p = world.player;
    const now = world.time;
    const magnetOn = now < p.magnetUntil;
    for (let i = world.falling.length - 1; i >= 0; i--) {
      const item = world.falling[i];
      item.y += item.vy * dt;
      item.x += item.vx * dt + Math.sin(world.time * 2 + item.wobble) * 8 * dt;
      item.rot += item.vr * dt;
      if (magnetOn && (item.kind === 'shard' || item.kind === 'prism')) {
        const dx = p.x - item.x;
        item.x += dx * 3.2 * dt;
        item.y += 60 * dt;
      }
      if (item.x < item.r) item.x = item.r;
      if (item.x > CONFIG.width - item.r) item.x = CONFIG.width - item.r;

      const dx = item.x - p.x;
      const dy = item.y - p.y;
      const dist = Math.hypot(dx, dy);
      // Mines use a tighter hitbox than the scoop: dodging must feel fair.
      const catchDist =
        item.kind === 'mine' ? item.r + 20 : item.r + CONFIG.player.halfWidth * 0.9;
      const catchDepth = CONFIG.player.halfHeight + item.r + (item.kind === 'mine' ? -4 : 4);

      if (dist < catchDist && Math.abs(dy) < catchDepth) {
        // Caught by the skiff's scoop.
        if (item.kind === 'shard') catchShard(world, item, sound);
        else if (item.kind === 'prism') {
          addScore(world, CONFIG.scoring.prism, item.x, item.y, 'PRISM');
          burst(world.particles, item.x, item.y, CONFIG.colors.prism, 18, 220);
          sound.prism();
        } else if (item.kind === 'cell') {
          p.shield = true;
          addPopup(world.popups, p.x, p.y - 44, 'SHIELD UP', '#7dff8a', true);
          sound.powerup();
        } else if (item.kind === 'magnet') {
          p.magnetUntil = now + CONFIG.player.magnetSeconds;
          addPopup(world.popups, p.x, p.y - 44, 'MAGNET 6s', '#c98bff', true);
          sound.powerup();
        } else if (item.kind === 'mine') {
          hitMine(world, item, sound);
        }
        world.falling.splice(i, 1);
        continue;
      }

      // Graze: a mine that screams past the hull pays for the nerve.
      if (item.kind === 'mine' && !item.grazed && item.y > p.y - 6 && dist < catchDist + 34) {
        item.grazed = true;
        world.score += CONFIG.scoring.graze;
        addPopup(world.popups, item.x, item.y - 18, `GRAZE +${CONFIG.scoring.graze}`, '#ff8ba0', false);
        sound.graze();
      }

      if (item.y > CONFIG.height + 40) world.falling.splice(i, 1);
    }
  }
}
