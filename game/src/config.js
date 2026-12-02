// EMBERFALL — game tuning, palette and enemy table. One job: the numbers.
export const VIEW = { w: 960, h: 720 };
export const FROST_LINE = 632; // below this line embers pay triple and wisps quicken

export const PALETTE = {
  skyTop: '#0b1026',
  skyMid: '#14224d',
  skyLow: '#1d3a4a',
  ground: '#0a1f1a',
  frost: '#7fe7ff',
  amber: '#ffc233',
  ember: '#ffb347',
  emberHot: '#ffe9a8',
  moth: '#ffd76a',
  mothWing: '#ff9d5c',
  cinder: '#ff7a45',
  wisp: '#5ce1e6',
  splitter: '#9dff6e',
  brute: '#ff4d6d',
  spitter: '#c77dff',
  serpent: '#7dffb0',
  heart: '#ff5c7a',
  ink: '#f4ead8',
  dim: '#8fa3c8',
  danger: '#ff5964',
};

export const PLAYER = {
  radius: 14,
  speed: 305,
  fireCooldown: 0.16,
  oilCooldown: 0.07,
  boltSpeed: 640,
  boltRadius: 5,
  dashSpeed: 940,
  dashTime: 0.16,
  dashCooldown: 1.5,
  invulnTime: 1.2,
};

export const COMBO = { window: 2.5, maxMult: 10, perKill: 1 };
export const EMBER_VALUE = 25;
export const FROST_MULT = 3;
export const POINT_BLANK_DIST = 95;
export const POINT_BLANK_MULT = 2;

// Enemy table: every hostile in the game, one row each.
export const ENEMIES = {
  cinder:   { hp: 1, speed: 108, radius: 13, score: 100, color: PALETTE.cinder,   minWave: 1 },
  wisp:     { hp: 1, speed: 138, radius: 12, score: 150, color: PALETTE.wisp,     minWave: 1 },
  splitter: { hp: 2, speed: 58,  radius: 20, score: 200, color: PALETTE.splitter, minWave: 2 },
  spitter:  { hp: 2, speed: 72,  radius: 16, score: 300, color: PALETTE.spitter,  minWave: 3 },
  brute:    { hp: 6, speed: 40,  radius: 27, score: 450, color: PALETTE.brute,    minWave: 3 },
  serpent:  { hp: 4, speed: 84,  radius: 15, score: 500, color: PALETTE.serpent,  minWave: 4 },
};

export const PICKUPS = {
  oil:    { color: '#ffb347', label: 'OIL',    secs: 10, text: 'RAPID EMBERS!' },
  magnet: { color: '#5ce1e6', label: 'MAGNET', secs: 12, text: 'EMBER MAGNET!' },
  ward:   { color: '#c77dff', label: 'WARD',   secs: 0,  text: 'WARD UP!' },
  heart:  { color: '#ff5c7a', label: 'HEART',  secs: 0,  text: '+1 LIFE!' },
};

export const WAVES = {
  baseCount: 7,
  perWave: 3,
  spawnGap: 0.55,
  clearBonus: 250,
  harvestEvery: 5, // every 5th wave is a HARVEST MOON bonus round
  harvestSecs: 18,
};
