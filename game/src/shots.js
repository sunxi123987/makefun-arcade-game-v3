// EMBERFALL — screenshot scenes. One job: set up each ?shot= scene deterministically.
// The scenes are real play states of the same game, reached through its own code:
// start = title, play/late = autopilot mid-game, end = game over.
import { VIEW } from './config.js';
import { range } from './random.js';

export function applyShot(world, shot, rng) {
  if (shot === 'start') {
    world.state = 'title';
    world.best = 12480;
    // A few embers drift across the title for atmosphere.
    for (let i = 0; i < 7; i++) world.spawnEmber(range(rng, 60, VIEW.w - 60), range(rng, 60, 420));
    return { autopilot: false, warmupSecs: 0 };
  }
  if (shot === 'play') {
    world.startRun();
    world.wave = 2; // jump straight into a busy wave 3
    world.score = 5170;
    world.lives = 3;
    world.waveActive = true;
    world.waveTime = 0;
    world.spawnQueue = [];
    world.banner = 'WAVE 3';
    world.bannerTimer = 1.2;
    seedBattle(world, rng, 3);
    return { autopilot: true, warmupSecs: 7 };
  }
  if (shot === 'late') {
    world.startRun();
    world.wave = 5;
    world.score = 24830;
    world.lives = 2;
    world.chain = 9;
    world.mult = 5;
    world.chainTimer = 2.0;
    world.waveActive = true;
    world.waveTime = 0;
    world.spawnQueue = [];
    world.banner = 'WAVE 6';
    world.bannerTimer = 1.2;
    seedBattle(world, rng, 6);
    return { autopilot: true, warmupSecs: 8 };
  }
  if (shot === 'end') {
    world.startRun();
    world.score = 31240;
    world.wave = 7;
    world.kills = 148;
    world.embersCaught = 203;
    world.bestCombo = 14;
    world.deathReason = 'a brute cornered you below the frost line';
    world.best = 31240;
    world.state = 'over';
    world.player.x = VIEW.w / 2;
    world.player.y = VIEW.h - 120;
    world.burst(world.player.x, world.player.y, '#ffd76a', 30, 260);
    for (let i = 0; i < 5; i++) world.spawnEmber(range(rng, 80, VIEW.w - 80), range(rng, 120, 500));
    return { autopilot: false, warmupSecs: 0 };
  }
  return { autopilot: false, warmupSecs: 0 };
}

function seedBattle(world, rng, wave) {
  // A dense, readable mid-fight: mixed enemies, embers everywhere, one pickup.
  const types = wave >= 6
    ? ['cinder', 'cinder', 'wisp', 'wisp', 'splitter', 'spitter', 'brute', 'serpent']
    : ['cinder', 'cinder', 'wisp', 'wisp', 'splitter', 'spitter'];
  for (let i = 0; i < (wave >= 6 ? 11 : 8); i++) {
    const type = types[i % types.length];
    world.spawnEnemy(type, range(rng, 90, VIEW.w - 90), range(rng, 90, 420));
  }
  for (let i = 0; i < 9; i++) world.spawnEmber(range(rng, 60, VIEW.w - 60), range(rng, 80, 560));
  world.pickups.push({ id: 9001, kind: 'oil', x: 700, y: 420, vy: 0, t: 0 });
  world.player.x = 480;
  world.player.y = 470;
}
