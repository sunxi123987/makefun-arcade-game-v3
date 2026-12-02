// EMBERFALL — world. One job: the simulation: player, enemies, embers, scoring.
// Everything the game is, updated here; nothing here draws a pixel.
import { VIEW, FROST_LINE, PLAYER, COMBO, EMBER_VALUE, FROST_MULT, POINT_BLANK_DIST, POINT_BLANK_MULT, ENEMIES, PICKUPS, WAVES } from './config.js';
import { range, pick, chance, angleTo, dist, clamp } from './random.js';
import { buildWave, isHarvestWave } from './waves.js';

let nextId = 1;

export class World {
  constructor(rng) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.state = 'title'; // title | playing | paused | over
    this.score = 0;
    this.lives = 3;
    this.wave = 0;
    this.kills = 0;
    this.embersCaught = 0;
    this.bestCombo = 0;
    this.chain = 0;
    this.chainTimer = 0;
    this.mult = 1;
    this.time = 0;
    this.waveTime = 0;
    this.waveActive = false;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.emberTimer = 0;
    this.harvestTimer = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.deathReason = '';
    this.player = this.freshPlayer();
    this.bolts = [];
    this.enemies = [];
    this.orbs = [];
    this.embers = [];
    this.pickups = [];
    this.particles = [];
    this.popups = [];
    this.fireflies = [];
    for (let i = 0; i < 26; i++) {
      this.fireflies.push({ x: range(this.rng, 0, VIEW.w), y: range(this.rng, 0, VIEW.h), s: range(this.rng, 0.4, 1.4), ph: range(this.rng, 0, 6.28) });
    }
  }

  freshPlayer() {
    return {
      x: VIEW.w / 2, y: VIEW.h - 150, vx: 0, vy: 0, aim: -Math.PI / 2,
      cooldown: 0, dashTimer: 0, dashCooldown: 0, dashDir: { x: 0, y: -1 },
      invuln: 0, oilTimer: 0, magnetTimer: 0, ward: false, wing: 0,
    };
  }

  startRun() {
    this.reset();
    this.state = 'playing';
    this.nextWave();
  }

  nextWave() {
    this.wave++;
    this.waveActive = true;
    this.waveTime = 0;
    if (isHarvestWave(this.wave)) {
      this.spawnQueue = [];
      this.harvestTimer = WAVES.harvestSecs;
      this.banner = 'HARVEST MOON — CATCH THEM ALL!';
      this.bannerTimer = 2.6;
      this.sound?.waveHorn();
    } else {
      this.spawnQueue = buildWave(this.rng, this.wave);
      this.banner = `WAVE ${this.wave}`;
      this.bannerTimer = 2.2;
      this.sound?.waveHorn();
    }
  }

  addScore(base, x, y, label) {
    const pts = Math.round(base * this.mult);
    this.score += pts;
    this.popups.push({ x, y, text: `+${pts}${label ? ' ' + label : ''}`, life: 1, vy: -46 });
    return pts;
  }

  bumpChain() {
    this.chain++;
    this.chainTimer = COMBO.window;
    this.mult = Math.min(1 + Math.floor(this.chain / 2), COMBO.maxMult);
    if (this.chain > this.bestCombo) this.bestCombo = this.chain;
  }

  spawnEmber(x, y) {
    this.embers.push({ id: nextId++, x: x ?? range(this.rng, 40, VIEW.w - 40), y: y ?? -12, vy: range(this.rng, 34, 62), sway: range(this.rng, 0, 6.28), swayAmp: range(this.rng, 8, 26), r: 8, frost: false, life: 14 });
  }

  spawnEnemy(type, x, y) {
    const def = ENEMIES[type];
    const e = {
      id: nextId++, type, x, y, hp: def.hp, maxHp: def.hp, radius: def.radius,
      speed: def.speed * range(this.rng, 0.9, 1.15), score: def.score,
      angle: 0, t: range(this.rng, 0, 6.28), fireTimer: range(this.rng, 1.5, 2.8),
      trail: [], zig: range(this.rng, 0, 6.28),
    };
    if (type === 'serpent') {
      for (let i = 0; i < 14; i++) e.trail.push({ x, y: y - i * 16 });
    }
    this.enemies.push(e);
  }

  dropPickup(x, y) {
    if (!chance(this.rng, 0.14)) return;
    let kind = pick(this.rng, ['oil', 'magnet', 'ward', 'heart']);
    if (kind === 'heart' && this.lives >= 5) kind = 'oil';
    this.pickups.push({ id: nextId++, kind, x, y, vy: 46, t: 0 });
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = range(this.rng, 0, Math.PI * 2);
      const s = range(this.rng, speed * 0.3, speed);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: range(this.rng, 0.35, 0.8), maxLife: 0.8, color, r: range(this.rng, 2, 4.5) });
    }
  }

  killEnemy(e, pointBlank) {
    this.kills++;
    this.bumpChain();
    const def = ENEMIES[e.type];
    let pts = e.score * (pointBlank ? POINT_BLANK_MULT : 1);
    this.addScore(pts, e.x, e.y, pointBlank ? 'POINT BLANK!' : '');
    this.burst(e.x, e.y, def.color, e.type === 'brute' ? 26 : 14, 200);
    this.burst(e.x, e.y, '#ffe9a8', 6, 120);
    this.shake = Math.max(this.shake, e.type === 'brute' ? 9 : 5);
    this.sound?.kill();
    if (pointBlank) this.sound?.pointBlank();
    if (e.type === 'splitter') {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + range(this.rng, -0.3, 0.3);
        this.spawnEnemy('cinder', e.x + Math.cos(a) * 22, e.y + Math.sin(a) * 22);
      }
    }
    this.dropPickup(e.x, e.y);
    this.enemies = this.enemies.filter((o) => o.id !== e.id);
  }

  hurtPlayer(source) {
    const p = this.player;
    if (p.invuln > 0 || p.dashTimer > 0 || this.state !== 'playing') return;
    if (p.ward) {
      p.ward = false;
      p.invuln = 1.0;
      this.popups.push({ x: p.x, y: p.y - 30, text: 'WARD HELD!', life: 1, vy: -40 });
      this.sound?.pickup();
      return;
    }
    this.lives--;
    this.chain = 0;
    this.mult = 1;
    this.chainTimer = 0;
    p.invuln = PLAYER.invulnTime;
    this.shake = 12;
    this.flash = 0.35;
    this.burst(p.x, p.y, '#ff5964', 22, 240);
    this.sound?.hurt();
    if (this.lives <= 0) {
      this.deathReason = source;
      this.state = 'over';
      this.sound?.gameOver();
      this.sound?.stopMusic();
      this.burst(p.x, p.y, '#ffd76a', 40, 320);
    }
  }

  update(dt, input, sound) {
    this.sound = sound;
    this.time += dt;
    sound.musicTick(dt);
    // Fireflies always drift, even on the title screen.
    for (const f of this.fireflies) {
      f.x += Math.sin(this.time * 0.6 + f.ph) * 6 * dt;
      f.y -= 4 * dt;
      if (f.y < -8) { f.y = VIEW.h + 8; f.x = range(this.rng, 0, VIEW.w); }
    }
    this.updateParticles(dt);
    this.updatePopups(dt);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);
    if (this.state !== 'playing') return;

    this.waveTime += dt;
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) { this.chain = 0; this.mult = 1; }
    }

    // Spawning
    if (isHarvestWave(this.wave)) {
      this.harvestTimer -= dt;
      this.emberTimer -= dt;
      if (this.emberTimer <= 0) {
        this.emberTimer = 0.28;
        for (let i = 0; i < 3; i++) this.spawnEmber();
      }
      if (this.harvestTimer <= 0 && this.enemies.length === 0) this.finishWave();
    } else {
      this.spawnTimer -= dt;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0][0] <= this.waveTime) {
        const [, type, x, y] = this.spawnQueue.shift();
        this.spawnEnemy(type, x, y);
      }
      this.emberTimer -= dt;
      if (this.emberTimer <= 0) { this.emberTimer = 0.95; this.spawnEmber(); }
      if (this.spawnQueue.length === 0 && this.enemies.length === 0) this.finishWave();
    }

    this.updatePlayer(dt, input, sound);
    this.updateEnemies(dt, sound);
    this.updateBolts(dt);
    this.updateOrbs(dt);
    this.updateEmbers(dt, sound);
    this.updatePickups(dt, sound);
  }

  finishWave() {
    if (!this.waveActive) return;
    this.waveActive = false;
    const bonus = WAVES.clearBonus * this.wave;
    this.score += bonus;
    this.popups.push({ x: VIEW.w / 2, y: 300, text: `WAVE BONUS +${bonus}`, life: 1.4, vy: -30 });
    this.banner = isHarvestWave(this.wave) ? 'MOON HARVESTED!' : `WAVE ${this.wave} CLEAR!`;
    this.bannerTimer = 2.0;
    this.sound?.waveClear();
    this.waveTime = 0;
    // Brief breather, then the next wave.
    this.spawnQueue = [];
    this.spawnTimer = 1.4;
    this.pendingNextWave = 1.4;
  }

  updatePlayer(dt, input, sound) {
    const p = this.player;
    if (this.pendingNextWave !== undefined) {
      this.pendingNextWave -= dt;
      if (this.pendingNextWave <= 0) { this.pendingNextWave = undefined; this.nextWave(); }
    }
    p.wing += dt * 14;
    if (p.cooldown > 0) p.cooldown -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.oilTimer > 0) p.oilTimer -= dt;
    if (p.magnetTimer > 0) p.magnetTimer -= dt;

    const mv = input.moveVector();
    p.aim = angleTo(p.x, p.y, input.mouse.x, input.mouse.y);

    // Dash: a short invulnerable blink in the move direction (or aim if still).
    if (input.dashing() && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      const d = (mv.x || mv.y) ? mv : { x: Math.cos(p.aim), y: Math.sin(p.aim) };
      p.dashDir = d;
      sound.dash();
      this.burst(p.x, p.y, '#ffd76a', 8, 140);
    }
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.x += p.dashDir.x * PLAYER.dashSpeed * dt;
      p.y += p.dashDir.y * PLAYER.dashSpeed * dt;
    } else {
      p.x += mv.x * PLAYER.speed * dt;
      p.y += mv.y * PLAYER.speed * dt;
    }
    p.x = clamp(p.x, 18, VIEW.w - 18);
    p.y = clamp(p.y, 60, VIEW.h - 14);

    // Fire ember bolts toward the mouse.
    const cd = p.oilTimer > 0 ? PLAYER.oilCooldown : PLAYER.fireCooldown;
    if (input.firing() && p.cooldown <= 0) {
      p.cooldown = cd;
      const spread = p.oilTimer > 0 ? 0.06 : 0.02;
      const a = p.aim + range(this.rng, -spread, spread);
      this.bolts.push({
        x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20,
        vx: Math.cos(a) * PLAYER.boltSpeed, vy: Math.sin(a) * PLAYER.boltSpeed,
        life: 1.1, r: PLAYER.boltRadius,
      });
      sound.shoot();
    }
  }

  updateEnemies(dt, sound) {
    const p = this.player;
    for (const e of this.enemies) {
      e.t += dt;
      const belowFrost = e.y > FROST_LINE;
      const sp = e.speed * (belowFrost ? 1.2 : 1);
      const d = dist(e.x, e.y, p.x, p.y);
      const a = angleTo(e.x, e.y, p.x, p.y);
      if (e.type === 'cinder') {
        e.x += Math.cos(a) * sp * dt;
        e.y += Math.sin(a) * sp * dt;
      } else if (e.type === 'wisp') {
        e.zig += dt * 5;
        const perp = a + Math.PI / 2;
        e.x += (Math.cos(a) * sp + Math.cos(perp) * Math.sin(e.zig) * 90) * dt;
        e.y += (Math.sin(a) * sp + Math.sin(perp) * Math.sin(e.zig) * 90) * dt;
      } else if (e.type === 'splitter' || e.type === 'brute') {
        e.x += Math.cos(a) * sp * dt;
        e.y += Math.sin(a) * sp * dt;
      } else if (e.type === 'spitter') {
        // Holds a ring around the player and lobs slow orbs.
        const want = 250;
        const radial = d > want + 20 ? 1 : d < want - 20 ? -1 : 0;
        const orbit = 0.5;
        e.x += (Math.cos(a) * radial * sp + Math.cos(a + Math.PI / 2) * orbit * sp) * dt;
        e.y += (Math.sin(a) * radial * sp + Math.sin(a + Math.PI / 2) * orbit * sp) * dt;
        e.fireTimer -= dt;
        if (e.fireTimer <= 0 && d < 520) {
          e.fireTimer = 2.6;
          this.orbs.push({ x: e.x, y: e.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 8, life: 5 });
          sound.tone(330, 0.12, 'square', 0.05, 180);
        }
      } else if (e.type === 'serpent') {
        // Slithers in a sine wave toward the player; the head leads, the body follows.
        const headSpeed = sp * 1.15;
        const wobble = Math.sin(e.t * 3.2) * 0.9;
        const dir = a + wobble * 0.35;
        e.x += Math.cos(dir) * headSpeed * dt;
        e.y += Math.sin(dir) * headSpeed * dt;
        e.trail.unshift({ x: e.x, y: e.y });
        if (e.trail.length > 14) e.trail.pop();
      }
      // Touching the player hurts.
      if (d < e.radius + PLAYER.radius - 2) this.hurtPlayer(`a ${e.type} got too close`);
      // Serpent body segments also hurt.
      if (e.type === 'serpent') {
        for (let i = 3; i < e.trail.length; i += 3) {
          const s = e.trail[i];
          if (dist(s.x, s.y, p.x, p.y) < 13 + PLAYER.radius - 2) { this.hurtPlayer('a serpent coil brushed you'); break; }
        }
      }
    }
    // Keep them on the field.
    for (const e of this.enemies) {
      e.x = clamp(e.x, -60, VIEW.w + 60);
      e.y = clamp(e.y, -60, VIEW.h + 60);
    }
  }

  updateBolts(dt) {
    for (const b of this.bolts) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    this.bolts = this.bolts.filter((b) => b.life > 0 && b.x > -20 && b.x < VIEW.w + 20 && b.y > -20 && b.y < VIEW.h + 20);
    // Bolt vs enemy.
    for (const b of [...this.bolts]) {
      for (const e of [...this.enemies]) {
        const hitR = e.radius + b.r;
        let hit = dist(b.x, b.y, e.x, e.y) < hitR;
        if (!hit && e.type === 'serpent') {
          for (let i = 3; i < e.trail.length; i += 3) {
            const s = e.trail[i];
            if (dist(b.x, b.y, s.x, s.y) < 13 + b.r) { hit = true; break; }
          }
        }
        if (!hit) continue;
        e.hp -= 1;
        this.bolts = this.bolts.filter((o) => o !== b);
        this.burst(b.x, b.y, '#ffe9a8', 4, 90);
        if (e.hp <= 0) {
          const pointBlank = dist(e.x, e.y, this.player.x, this.player.y) < POINT_BLANK_DIST;
          this.killEnemy(e, pointBlank);
        }
        break;
      }
    }
  }

  updateOrbs(dt) {
    for (const o of this.orbs) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
    }
    this.orbs = this.orbs.filter((o) => o.life > 0 && o.x > -20 && o.x < VIEW.w + 20 && o.y > -20 && o.y < VIEW.h + 20);
    for (const o of [...this.orbs]) {
      if (dist(o.x, o.y, this.player.x, this.player.y) < o.r + PLAYER.radius - 2) {
        this.orbs = this.orbs.filter((x) => x !== o);
        this.hurtPlayer('a spitter orb found you');
      }
    }
  }

  updateEmbers(dt, sound) {
    const p = this.player;
    for (const em of this.embers) {
      em.sway += dt * 2.2;
      em.y += em.vy * dt;
      em.x += Math.sin(em.sway) * em.swayAmp * dt;
      em.life -= dt;
      em.frost = em.y > FROST_LINE;
      // Magnet pulls embers in.
      if (p.magnetTimer > 0) {
        const d = dist(em.x, em.y, p.x, p.y);
        if (d < 240) {
          const a = angleTo(em.x, em.y, p.x, p.y);
          em.x += Math.cos(a) * 320 * dt;
          em.y += Math.sin(a) * 320 * dt;
        }
      }
      if (dist(em.x, em.y, p.x, p.y) < em.r + PLAYER.radius + 4) {
        this.embersCaught++;
        this.bumpChain();
        const base = EMBER_VALUE * (em.frost ? FROST_MULT : 1);
        this.addScore(base, em.x, em.y, em.frost ? 'FROST x3!' : '');
        this.burst(em.x, em.y, '#ffc233', 6, 110);
        if (em.frost) sound.frostEmber(); else sound.ember();
        this.embers = this.embers.filter((o) => o !== em);
      }
    }
    this.embers = this.embers.filter((em) => em.life > 0 && em.y < VIEW.h + 20);
  }

  updatePickups(dt, sound) {
    const p = this.player;
    for (const pk of this.pickups) {
      pk.t += dt;
      pk.y += pk.vy * dt;
      if (dist(pk.x, pk.y, p.x, p.y) < 22 + PLAYER.radius) {
        const def = PICKUPS[pk.kind];
        if (pk.kind === 'oil') p.oilTimer = def.secs;
        if (pk.kind === 'magnet') p.magnetTimer = def.secs;
        if (pk.kind === 'ward') p.ward = true;
        if (pk.kind === 'heart') this.lives = Math.min(5, this.lives + 1);
        this.popups.push({ x: pk.x, y: pk.y - 20, text: def.text, life: 1.1, vy: -40 });
        sound.pickup();
        this.pickups = this.pickups.filter((o) => o !== pk);
      }
    }
    this.pickups = this.pickups.filter((pk) => pk.y < VIEW.h + 20);
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  updatePopups(dt) {
    for (const pp of this.popups) {
      pp.y += pp.vy * dt;
      pp.life -= dt;
    }
    this.popups = this.popups.filter((pp) => pp.life > 0);
  }
}
