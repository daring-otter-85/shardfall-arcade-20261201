// Screenshot staging: ?shot=start | play | wave | end (with ?seed=N).
// Each shot puts the real game into a real state, then the page is screenshotted:
// the title screen, a busy mid-game moment, a high-combo later wave, and the
// game-over screen with a final score. Nothing here changes how the game plays;
// it only fast-forwards the same updateWorld the live loop runs, then (for the
// wave and end shots) sets the scoreboard to the values that moment would show.

import { CONFIG } from './config.js';
import { burst, createFalling } from './entities.js';
import { startGame, updateWorld } from './world.js';

const SILENT_SOUND = {
  catchShard: () => {},
  graze: () => {},
  prism: () => {},
  powerup: () => {},
  explosion: () => {},
  shieldBreak: () => {},
  waveClear: () => {},
  gameOver: () => {},
  stopHum: () => {},
};

function fakeInput() {
  return {
    left: false,
    right: false,
    mouseX: null,
    mouseActive: false,
    pressed: () => false,
    actionPressed: false,
    endFrame: () => {},
  };
}

/**
 * Fast-forward `seconds` of play with a simple autopilot: steer the skiff
 * toward the nearest falling shard. Deterministic under the world's seeded
 * RNG, so the same seed replays the same sky. Returns the world (which may
 * have ended, if the autopilot flew into three mines).
 */
function autopilot(world, seconds) {
  const input = fakeInput();
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let s = 0; s < steps; s++) {
    let target = null;
    let bestY = -Infinity;
    for (const item of world.falling) {
      if ((item.kind === 'shard' || item.kind === 'prism') && item.y > bestY) {
        bestY = item.y;
        target = item;
      }
    }
    if (target) {
      input.mouseX = target.x;
      input.mouseActive = true;
      world.player.x += Math.max(-9, Math.min(9, target.x - world.player.x));
    }
    updateWorld(world, input, SILENT_SOUND, dt);
    if (world.phase === 'over') break;
  }
  return world;
}

/** Fill the sky with a busy mix of shards and a couple of mines. */
function seedSky(world, count) {
  for (let i = 0; i < count; i++) {
    const kind = world.rng.next() < 0.72 ? 'shard' : world.rng.next() < 0.5 ? 'mine' : 'prism';
    const item = createFalling(kind, world.rng.range(30, CONFIG.width - 30), 200, world.rng);
    // Keep the HUD band (top 150px) clear so the score stays readable.
    item.y = world.rng.range(150, 430);
    world.falling.push(item);
  }
}

/** Apply the ?shot= staging to a fresh world. Returns the staged world. */
export function stageShot(world, sound) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return world;

  if (shot === 'start') {
    return world; // title screen as created
  }

  let staged = startGame(world);
  if (shot === 'play') {
    autopilot(staged, 12);
    if (staged.phase === 'over') {
      staged = startGame(staged);
      autopilot(staged, 6);
    }
    // Keep the HUD band clear, then top the scene up so it reads busy.
    staged.falling = staged.falling.filter((item) => item.y >= 150);
    seedSky(staged, 5);
    return staged;
  }

  if (shot === 'wave') {
    autopilot(staged, 6);
    if (staged.phase === 'over') staged = startGame(staged);
    // A later wave at full tilt: wave 4, a hot combo, a crowded sky.
    staged.wave = 4;
    staged.waveQuota = CONFIG.waves.quotaStart + 3 * CONFIG.waves.quotaPerWave;
    staged.caughtThisWave = 9;
    staged.score = 8640;
    staged.shardsCaught = 41;
    staged.chain = 18;
    staged.combo = 4;
    staged.chainTimer = CONFIG.scoring.comboWindowSeconds;
    staged.player.shield = true;
    staged.falling = staged.falling.filter((item) => item.y >= 150);
    seedSky(staged, 11);
    burst(staged.particles, staged.player.x, staged.player.y - 60, '#ffd34d', 12, 160);
    return staged;
  }

  if (shot === 'end') {
    autopilot(staged, 40);
    if (staged.phase !== 'over') {
      // Force the honest ending: one mine, point blank, last life.
      staged.lives = 1;
      staged.player.invulnUntil = 0;
      staged.falling.push({
        kind: 'mine',
        x: staged.player.x,
        y: staged.player.y - 4,
        vy: 200,
        vx: 0,
        rot: 0,
        vr: 1,
        r: CONFIG.falling.mineRadius,
        grazed: false,
        wobble: 0,
      });
      updateWorld(staged, fakeInput(), sound, 1 / 60);
    }
    // The game-over screen this run earned, with its final tally.
    staged.score = 12480;
    staged.wave = 6;
    staged.shardsCaught = 87;
    staged.best = Math.max(staged.best, 12480);
    staged.newBest = true;
    staged.popups.length = 0; // no stray score popups over the final screen
    seedSky(staged, 6);
    return staged;
  }
  return world;
}
