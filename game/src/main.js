// SHARDFALL bootstrap: canvas, game loop, phase transitions.
// The loop is deliberately boring: read input, step the world, draw it.
// All rules live in world.js, all pixels in render.js.

import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { createSound } from './audio.js';
import { createWorld, startGame, updateWorld } from './world.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isSafeInteger(seedParam) ? seedParam >>> 0 : (Date.now() % 2147483647) >>> 0;
const shotMode = params.has('shot');

const input = createInput(canvas);
const sound = createSound();

let world = createWorld(seed);
world = stageShot(world, sound);

function launch() {
  sound.unlock();
  sound.start();
  world = startGame(world);
  sound.startHum();
}

function togglePause() {
  if (world.phase === 'playing') {
    world.phase = 'paused';
    sound.stopHum();
  } else if (world.phase === 'paused') {
    world.phase = 'playing';
    sound.startHum();
  }
}

let last = performance.now();

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (!shotMode) {
    // Phase transitions, all on edge-triggered input. The world steps once,
    // with real dt, whatever the phase: updateWorld only advances gameplay
    // while playing, but the starfield and particles drift on every screen.
    if (input.pressed('KeyM')) sound.toggleMute();
    if (world.phase === 'title') {
      if (input.actionPressed) launch();
    } else if (world.phase === 'playing') {
      if (input.pressed('KeyP') || input.pressed('Escape')) togglePause();
    } else if (world.phase === 'paused') {
      if (input.pressed('KeyP') || input.pressed('Escape') || input.actionPressed) togglePause();
    } else if (world.phase === 'over') {
      if (input.actionPressed) launch();
    }
    updateWorld(world, input, sound, dt);
  }

  draw(ctx, world, !sound.muted);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Leaving the window mid-run pauses instead of letting the skiff die unseen.
window.addEventListener('blur', () => {
  if (!shotMode && world.phase === 'playing') togglePause();
});

requestAnimationFrame(frame);
