// EMBERFALL — waves. One job: decide what spawns, in what shape, and when.
// A wave is a queue of spawn events; patterns keep each wave readable at a glance.
import { ENEMIES, WAVES } from './config.js';
import { pick, range } from './random.js';

export function unlockedTypes(wave) {
  return Object.keys(ENEMIES).filter((t) => ENEMIES[t].minWave <= wave);
}

export function isHarvestWave(wave) {
  return wave > 0 && wave % WAVES.harvestEvery === 0;
}

export function waveSize(wave) {
  return WAVES.baseCount + WAVES.perWave * wave;
}

// Build one wave's spawn queue: [delaySeconds, type, x, y] plus pattern tags.
export function buildWave(rng, wave) {
  const queue = [];
  const types = unlockedTypes(wave);
  const count = waveSize(wave);
  let t = 0.6;

  // Opening fan: a readable first shape so the player sees the wave coming.
  const opener = wave >= 4 && chance(rng, 0.5) ? 'serpent' : (wave >= 2 ? 'ring' : 'stream');
  if (opener === 'ring') {
    const cx = 480, cy = 200;
    const n = Math.min(6 + wave, 12);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      queue.push([t, 'wisp', cx + Math.cos(a) * 190, cy + Math.sin(a) * 90]);
    }
    t += 1.6;
  } else if (opener === 'serpent') {
    queue.push([t, 'serpent', 120, 90]);
    t += 2.2;
  } else {
    for (let i = 0; i < 5; i++) queue.push([t + i * 0.35, 'cinder', 140 + i * 170, 60]);
    t += 2.0;
  }

  // The bulk: mixed singles and small clusters, weighted toward the new unlocks.
  const rest = count - queue.length;
  for (let i = 0; i < rest; i++) {
    let type = pick(rng, types);
    if (wave >= 3 && chance(rng, 0.25)) type = 'brute';
    if (wave >= 4 && chance(rng, 0.18)) type = 'serpent';
    if (wave >= 3 && chance(rng, 0.2)) type = 'spitter';
    const edge = Math.floor(rng() * 3); // top, left, right
    let x, y;
    if (edge === 0) { x = range(rng, 60, 900); y = -30; }
    else if (edge === 1) { x = -30; y = range(rng, 60, 500); }
    else { x = 990; y = range(rng, 60, 500); }
    queue.push([t, type, x, y]);
    t += range(rng, 0.35, 0.8);
  }
  return queue;
}

function chance(rng, p) { return rng() < p; }
