// SHARDFALL tuning: one place for every number the game plays by.
// Change a value here and the whole game retunes; nothing else hard-codes
// speeds, sizes, scores or spawn rates.

export const CONFIG = {
  // Logical playfield. The canvas is always this size; CSS scales it.
  width: 960,
  height: 600,
  groundY: 548,

  player: {
    y: 540,
    halfWidth: 34,
    halfHeight: 14,
    accel: 3400,
    maxSpeed: 560,
    friction: 6.5,
    startLives: 3,
    invulnSeconds: 1.4,
    magnetSeconds: 6,
  },

  falling: {
    shardRadius: 13,
    mineRadius: 16,
    prismRadius: 15,
    cellRadius: 13,
    baseFallSpeed: 135,
    fallSpeedPerWave: 20,
    maxFallSpeed: 430,
    drift: 26,
    spin: 2.4,
  },

  spawn: {
    // Seconds between spawns at wave 1; shrinks as waves climb.
    intervalStart: 0.95,
    intervalMin: 0.30,
    intervalPerWave: 0.055,
    shardWeight: 62,
    // Mines start rare and get bolder every wave; wave 1 is for learning.
    mineWeightBase: 12,
    mineWeightPerWave: 4,
    mineWeightMax: 30,
    prismWeight: 5,
    cellWeight: 4,
    magnetWeight: 3,
  },

  scoring: {
    shard: 10,
    prism: 50,
    graze: 25,
    waveClear: 250,
    comboWindowSeconds: 1.4,
    comboStep: 5, // every 5 chained catches raises the multiplier
    comboMax: 8,
  },

  waves: {
    // Shards to catch before the wave clears and the next one begins.
    quotaStart: 10,
    quotaPerWave: 3,
    clearLullSeconds: 1.6,
  },

  fx: {
    shakeOnHit: 14,
    shakeDecay: 34,
    catchBurst: 14,
    explosionBurst: 26,
  },

  colors: {
    backgroundTop: '#0b1030',
    backgroundBottom: '#160a33',
    shard: '#ffd34d',
    shardCore: '#fff3c4',
    prism: '#4de8ff',
    mine: '#ff4d6d',
    mineCore: '#ff8ba0',
    cell: '#7dff8a',
    magnet: '#c98bff',
    ship: '#e8f4ff',
    shipAccent: '#4de8ff',
    hudText: '#f2f6ff',
    hudDim: '#9fb2d8',
    danger: '#ff5d7a',
  },
};
