// Everything the player sees: the neon sky, the skiff, the falling things,
// the HUD (score top-centre, wave top-left, lives top-right) and the
// title / pause / game-over screens. All drawing is canvas 2D, no images.

import { CONFIG } from './config.js';

const C = CONFIG.colors;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight, font) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 700} ${size}px ${font || 'system-ui, sans-serif'}`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  g.addColorStop(0, C.backgroundTop);
  g.addColorStop(1, C.backgroundBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  // Two soft nebulae, fixed in the sky.
  nebula(ctx, 210, 130, 260, 'rgba(77, 232, 255, 0.10)');
  nebula(ctx, 760, 420, 300, 'rgba(255, 77, 109, 0.08)');
  nebula(ctx, 620, 90, 180, 'rgba(201, 139, 255, 0.09)');

  for (const s of world.stars) {
    const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(s.twinkle)) * s.z;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#dfeaff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // The dock floor the skiff hovers over.
  const floor = ctx.createLinearGradient(0, CONFIG.groundY, 0, CONFIG.height);
  floor.addColorStop(0, 'rgba(77, 232, 255, 0.16)');
  floor.addColorStop(1, 'rgba(77, 232, 255, 0.02)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, CONFIG.groundY, CONFIG.width, CONFIG.height - CONFIG.groundY);
  ctx.fillStyle = 'rgba(77, 232, 255, 0.55)';
  ctx.fillRect(0, CONFIG.groundY, CONFIG.width, 2);
}

function nebula(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawShip(ctx, world) {
  const p = world.player;
  if (!p.alive) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);

  // Blink while invulnerable after a hit.
  if (world.time < p.invulnUntil && Math.floor(world.time * 14) % 2 === 0) ctx.globalAlpha = 0.35;

  // Thruster flame.
  const flame = 10 + Math.sin(world.time * 31) * 4;
  ctx.fillStyle = 'rgba(255, 170, 60, 0.85)';
  ctx.beginPath();
  ctx.moveTo(-9, 12);
  ctx.lineTo(0, 12 + flame);
  ctx.lineTo(9, 12);
  ctx.closePath();
  ctx.fill();

  // Hull: a swept salvage skiff with a scoop at the front.
  ctx.fillStyle = C.ship;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(26, 8);
  ctx.lineTo(34, 12);
  ctx.lineTo(12, 14);
  ctx.lineTo(-12, 14);
  ctx.lineTo(-34, 12);
  ctx.lineTo(-26, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.shipAccent;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(10, 6);
  ctx.lineTo(-10, 6);
  ctx.closePath();
  ctx.fill();
  // Cockpit.
  ctx.fillStyle = '#0b1030';
  ctx.beginPath();
  ctx.arc(0, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9ff3ff';
  ctx.beginPath();
  ctx.arc(-1.5, -3.5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Shield ring.
  if (p.shield) {
    ctx.strokeStyle = 'rgba(125, 255, 138, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 44 + Math.sin(world.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Magnet aura.
  if (world.time < p.magnetUntil) {
    ctx.strokeStyle = 'rgba(201, 139, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 58 + Math.sin(world.time * 7) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawShard(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rot);
  ctx.shadowColor = C.shard;
  ctx.shadowBlur = 14;
  ctx.fillStyle = C.shard;
  ctx.beginPath();
  ctx.moveTo(0, -item.r);
  ctx.lineTo(item.r * 0.72, 0);
  ctx.lineTo(0, item.r);
  ctx.lineTo(-item.r * 0.72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = C.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -item.r * 0.5);
  ctx.lineTo(item.r * 0.36, 0);
  ctx.lineTo(0, item.r * 0.5);
  ctx.lineTo(-item.r * 0.36, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rot);
  ctx.shadowColor = C.mine;
  ctx.shadowBlur = 16;
  ctx.fillStyle = C.mine;
  // Spiked orb.
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rOut = item.r + 7;
    const rIn = item.r * 0.62;
    ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
    ctx.lineTo(Math.cos(a + Math.PI / 8) * rIn, Math.sin(a + Math.PI / 8) * rIn);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2a0612';
  ctx.beginPath();
  ctx.arc(0, 0, item.r * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.mineCore;
  ctx.beginPath();
  ctx.arc(0, 0, item.r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPrism(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rot * 0.6);
  ctx.shadowColor = C.prism;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = C.prism;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * item.r;
    const y = Math.sin(a) * item.r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(77, 232, 255, 0.25)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8fdff';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCell(ctx, item, color, glyph) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, item.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0b1030';
  ctx.font = `700 ${Math.round(item.r * 1.1)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 0, 1);
  ctx.restore();
}

function drawFalling(ctx, world) {
  for (const item of world.falling) {
    if (item.kind === 'shard') drawShard(ctx, item);
    else if (item.kind === 'mine') drawMine(ctx, item);
    else if (item.kind === 'prism') drawPrism(ctx, item);
    else if (item.kind === 'cell') drawCell(ctx, item, C.cell, '+');
    else if (item.kind === 'magnet') drawCell(ctx, item, C.magnet, 'M');
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  for (const p of world.popups) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = alpha;
    text(ctx, p.text, p.x, p.y, p.big ? 26 : 17, p.color, 'center', 800);
    ctx.globalAlpha = 1;
  }
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#ff5d7a';
    ctx.shadowColor = '#ff5d7a';
    ctx.shadowBlur = 8;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255, 93, 122, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar: wave left, score centre, lives right.
  text(ctx, `WAVE ${world.wave}`, 24, 30, 20, C.hudText, 'left', 800);
  text(ctx, `SHARDS ${world.caughtThisWave}/${world.waveQuota}`, 24, 54, 13, C.hudDim, 'left', 600);

  const scoreText = String(world.score).padStart(6, '0');
  text(ctx, scoreText, CONFIG.width / 2, 30, 30, C.hudText, 'center', 800);
  text(ctx, 'SCORE', CONFIG.width / 2, 56, 11, C.hudDim, 'center', 700);
  if (world.combo > 1) {
    text(ctx, `COMBO x${world.combo}`, CONFIG.width / 2, 82, 17, '#ffd34d', 'center', 800);
    // Combo timer bar.
    const w = 90;
    const frac = Math.max(0, world.chainTimer / CONFIG.scoring.comboWindowSeconds);
    ctx.fillStyle = 'rgba(255, 211, 77, 0.25)';
    roundRect(ctx, CONFIG.width / 2 - w / 2, 96, w, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#ffd34d';
    roundRect(ctx, CONFIG.width / 2 - w / 2, 96, w * frac, 5, 2.5);
    ctx.fill();
  }

  for (let i = 0; i < CONFIG.player.startLives; i++) {
    drawHeart(ctx, CONFIG.width - 28 - i * 30, 30, 17, i < world.lives);
  }
  text(ctx, 'LIVES', CONFIG.width - 24, 54, 11, C.hudDim, 'right', 700);
  if (world.player.shield) text(ctx, 'SHIELD', CONFIG.width - 24, 76, 12, '#7dff8a', 'right', 800);
  if (world.time < world.player.magnetUntil) {
    text(ctx, 'MAGNET', CONFIG.width - 24, world.player.shield ? 96 : 76, 12, '#c98bff', 'right', 800);
  }
  if (world.best > 0) text(ctx, `BEST ${world.best}`, CONFIG.width - 24, 118, 11, C.hudDim, 'right', 600);
}

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(5, 8, 24, ${alpha})`;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const b = world.banner;
  const alpha = Math.min(1, (b.life - b.age) * 2.5, b.age * 6);
  ctx.globalAlpha = Math.max(0, alpha);
  text(ctx, b.text, CONFIG.width / 2, 200, 44, '#f2f6ff', 'center', 800);
  if (b.sub) text(ctx, b.sub, CONFIG.width / 2, 238, 16, '#9fb2d8', 'center', 600);
  ctx.globalAlpha = 1;
}

/** A pulsing red edge when the skiff is down to its last life. */
function drawDangerVignette(ctx, world) {
  if (world.phase !== 'playing' || world.lives !== 1) return;
  const pulse = 0.10 + 0.06 * Math.sin(world.time * 5);
  const g = ctx.createRadialGradient(
    CONFIG.width / 2, CONFIG.height / 2, CONFIG.height * 0.35,
    CONFIG.width / 2, CONFIG.height / 2, CONFIG.height * 0.75,
  );
  g.addColorStop(0, 'rgba(255, 77, 109, 0)');
  g.addColorStop(1, `rgba(255, 77, 109, ${pulse.toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
}

function drawTitle(ctx, world) {
  dim(ctx, 0.45);
  text(ctx, 'S H A R D F A L L', CONFIG.width / 2, 168, 64, '#ffd34d', 'center', 900);
  text(ctx, 'a neon salvage arcade', CONFIG.width / 2, 214, 20, '#4de8ff', 'center', 600);
  text(ctx, 'Pilot the skiff. Catch falling star shards.', CONFIG.width / 2, 292, 18, C.hudText, 'center', 600);
  text(ctx, 'Dodge the red void mines — one hit costs a life.', CONFIG.width / 2, 320, 18, C.hudText, 'center', 600);
  text(ctx, 'Chain catches to raise the combo. Graze a mine for +25.', CONFIG.width / 2, 348, 18, C.hudText, 'center', 600);
  text(ctx, 'MOUSE or ← → to fly  •  P pause  •  M mute', CONFIG.width / 2, 396, 15, C.hudDim, 'center', 600);

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO LAUNCH', CONFIG.width / 2, 460, 22, '#ffffff', 'center', 800);
  ctx.globalAlpha = 1;
  if (world.best > 0) text(ctx, `BEST ${world.best}`, CONFIG.width / 2, 500, 15, C.hudDim, 'center', 600);
}

function drawPaused(ctx, world) {
  dim(ctx, 0.55);
  text(ctx, 'PAUSED', CONFIG.width / 2, 260, 48, C.hudText, 'center', 800);
  text(ctx, 'P or CLICK to resume', CONFIG.width / 2, 316, 18, C.hudDim, 'center', 600);
}

function drawGameOver(ctx, world) {
  dim(ctx, 0.6);
  text(ctx, 'SIGNAL LOST', CONFIG.width / 2, 150, 52, '#ff5d7a', 'center', 900);
  text(ctx, 'the skiff broke apart in the shard field', CONFIG.width / 2, 196, 17, C.hudDim, 'center', 600);
  text(ctx, 'FINAL SCORE', CONFIG.width / 2, 268, 15, C.hudDim, 'center', 700);
  text(ctx, String(world.score), CONFIG.width / 2, 316, 56, '#ffd34d', 'center', 800);
  if (world.newBest) text(ctx, '★ NEW BEST ★', CONFIG.width / 2, 362, 18, '#7dff8a', 'center', 800);
  text(ctx, `reached WAVE ${world.wave}  •  ${world.shardsCaught} shards salvaged`, CONFIG.width / 2, 404, 16, C.hudText, 'center', 600);
  text(ctx, `BEST ${world.best}`, CONFIG.width / 2, 434, 15, C.hudDim, 'center', 600);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'R OR CLICK — FLY AGAIN', CONFIG.width / 2, 492, 20, '#ffffff', 'center', 800);
  ctx.globalAlpha = 1;
}

/** Draw one frame. `soundOn` decides whether the mute hint shows M or muted. */
export function draw(ctx, world, soundOn) {
  ctx.save();
  if (world.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  drawFalling(ctx, world);
  drawParticles(ctx, world);
  drawShip(ctx, world);
  drawPopups(ctx, world);
  ctx.restore();

  if (world.phase === 'playing' || world.phase === 'paused') drawHud(ctx, world);
  drawBanner(ctx, world);
  drawDangerVignette(ctx, world);

  if (world.phase === 'title') drawTitle(ctx, world);
  else if (world.phase === 'paused') drawPaused(ctx, world);
  else if (world.phase === 'over') drawGameOver(ctx, world);

  text(ctx, soundOn ? 'M — SOUND ON' : 'M — MUTED', 24, CONFIG.height - 18, 11, 'rgba(159, 178, 216, 0.7)', 'left', 600);
}
