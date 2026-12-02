// EMBERFALL — autopilot. One job: play the game well enough for honest screenshots.
// It steers toward the nearest ember, keeps distance from enemies, aims at the
// nearest threat and fires, and dashes when something gets too close.
import { VIEW, FROST_LINE } from './config.js';
import { dist, angleTo } from './random.js';

export class Autopilot {
  constructor() {
    this.target = null;
  }

  drive(world, input) {
    const p = world.player;
    if (world.state !== 'playing') return;

    // Pick a target: nearest ember, unless an enemy is close — then run and shoot it.
    let nearestEnemy = null, nearestEnemyD = 1e9;
    for (const e of world.enemies) {
      const d = dist(e.x, e.y, p.x, p.y);
      if (d < nearestEnemyD) { nearestEnemyD = d; nearestEnemy = e; }
    }
    let nearestEmber = null, nearestEmberD = 1e9;
    for (const em of world.embers) {
      const d = dist(em.x, em.y, p.x, p.y);
      if (d < nearestEmberD) { nearestEmberD = d; nearestEmber = em; }
    }

    let tx = p.x, ty = p.y;
    if (nearestEnemy && nearestEnemyD < 170) {
      // Back away from the threat, toward open sky.
      const a = angleTo(nearestEnemy.x, nearestEnemy.y, p.x, p.y);
      tx = p.x + Math.cos(a) * 220;
      ty = p.y + Math.sin(a) * 220;
      if (nearestEnemyD < 80 && p.dashCooldown <= 0) input.keys.add('ShiftLeft');
    } else if (nearestEmber) {
      tx = nearestEmber.x;
      ty = nearestEmber.y;
      // Prefer embers below the frost line when they are close: triple pay.
      if (nearestEmber.y > FROST_LINE - 40 && nearestEmberD < 260) { tx = nearestEmber.x; ty = nearestEmber.y; }
    } else if (nearestEnemy) {
      // Drift toward mid-field to meet the next wave.
      tx = VIEW.w / 2;
      ty = 380;
    }
    tx = Math.max(30, Math.min(VIEW.w - 30, tx));
    ty = Math.max(90, Math.min(VIEW.h - 30, ty));

    const dx = tx - p.x, dy = ty - p.y;
    input.keys.delete('KeyW'); input.keys.delete('KeyA'); input.keys.delete('KeyS'); input.keys.delete('KeyD');
    if (dy < -14) input.keys.add('KeyW');
    if (dy > 14) input.keys.add('KeyS');
    if (dx < -14) input.keys.add('KeyA');
    if (dx > 14) input.keys.add('KeyD');

    // Aim at the nearest enemy and fire; otherwise aim at the nearest ember.
    const aimAt = nearestEnemy || nearestEmber;
    if (aimAt) {
      input.mouse.x = aimAt.x;
      input.mouse.y = aimAt.y;
      input.mouse.down = true;
    } else {
      input.mouse.down = false;
    }
  }
}
