// EMBERFALL — render. One job: every pixel the player sees.
// Canvas 2D only, no images: the whole look is drawn from shapes and gradients.
import { VIEW, FROST_LINE, PALETTE, PLAYER, ENEMIES, PICKUPS } from './config.js';
import { clamp } from './random.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    let seed = 1234567;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 110; i++) {
      this.stars.push({ x: rnd() * VIEW.w, y: rnd() * 420, r: rnd() * 1.6 + 0.4, tw: rnd() * 6.28, s: 0.5 + rnd() });
    }
    this.moonPulse = 0;
  }

  draw(world, time) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawSky(ctx, time, world);
    this.drawFrostLine(ctx, time, world);
    this.drawEmbers(ctx, world, time);
    this.drawPickups(ctx, world, time);
    this.drawEnemies(ctx, world, time);
    this.drawOrbs(ctx, world);
    this.drawBolts(ctx, world);
    this.drawPlayer(ctx, world, time);
    this.drawParticles(ctx, world);
    this.drawPopups(ctx, world);
    this.drawFireflies(ctx, world, time);
    ctx.restore();
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(255, 89, 100, ${world.flash * 0.5})`;
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    }
    if (world.state === 'playing' || world.state === 'paused') this.drawHud(ctx, world);
    if (world.state === 'title') this.drawTitle(ctx, world);
    if (world.state === 'paused') this.drawPaused(ctx);
    if (world.state === 'over') this.drawGameOver(ctx, world);
    if (world.bannerTimer > 0 && world.state === 'playing') this.drawBanner(ctx, world);
  }

  drawSky(ctx, time, world) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);

    // Stars.
    for (const s of this.stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(time * s.s + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe9ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Harvest moon, upper right but clear of the wave HUD, gently pulsing.
    const mx = 786, my = 152, mr = 40 + Math.sin(time * 0.8) * 1.5;
    const glow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.2);
    glow.addColorStop(0, 'rgba(255, 214, 106, 0.34)');
    glow.addColorStop(1, 'rgba(255, 214, 106, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(214, 164, 60, 0.5)';
    ctx.beginPath(); ctx.arc(mx - 14, my - 8, 9, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 12, my + 14, 6, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 18, my - 16, 4.5, 0, 6.283); ctx.fill();

    // Distant hills and a garden fence along the bottom.
    ctx.fillStyle = '#0d2a24';
    ctx.beginPath();
    ctx.moveTo(0, 668);
    ctx.quadraticCurveTo(240, 622, 480, 660);
    ctx.quadraticCurveTo(720, 690, 960, 652);
    ctx.lineTo(960, 720); ctx.lineTo(0, 720);
    ctx.fill();
    ctx.fillStyle = '#081a16';
    ctx.fillRect(0, 690, VIEW.w, 30);
    // Fence posts.
    ctx.fillStyle = '#0a241d';
    for (let x = 20; x < VIEW.w; x += 64) ctx.fillRect(x, 676, 8, 26);
    ctx.fillRect(0, 684, VIEW.w, 4);
  }

  drawFrostLine(ctx, time, world) {
    const pulse = 0.45 + 0.25 * Math.sin(time * 2.4);
    ctx.strokeStyle = `rgba(127, 231, 255, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(0, FROST_LINE);
    ctx.lineTo(VIEW.w, FROST_LINE);
    ctx.stroke();
    ctx.setLineDash([]);
    const fg = ctx.createLinearGradient(0, FROST_LINE, 0, VIEW.h);
    fg.addColorStop(0, 'rgba(127, 231, 255, 0.10)');
    fg.addColorStop(1, 'rgba(127, 231, 255, 0.02)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, FROST_LINE, VIEW.w, VIEW.h - FROST_LINE);
    ctx.fillStyle = `rgba(127, 231, 255, ${0.75})`;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FROST LINE — embers pay x3 below', 14, FROST_LINE - 8);
  }

  drawEmbers(ctx, world, time) {
    for (const em of world.embers) {
      const flicker = 0.75 + 0.25 * Math.sin(time * 9 + em.sway * 3);
      const r = em.r * flicker;
      const glow = ctx.createRadialGradient(em.x, em.y, 1, em.x, em.y, r * 3);
      const col = em.frost ? '127, 231, 255' : '255, 194, 51';
      glow.addColorStop(0, `rgba(${col}, 0.55)`);
      glow.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(em.x - r * 3, em.y - r * 3, r * 6, r * 6);
      ctx.fillStyle = em.frost ? '#bdf3ff' : '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(em.x, em.y - r);
      ctx.quadraticCurveTo(em.x + r, em.y, em.x, em.y + r);
      ctx.quadraticCurveTo(em.x - r, em.y, em.x, em.y - r);
      ctx.fill();
      ctx.fillStyle = em.frost ? '#7fe7ff' : '#ff9d2e';
      ctx.beginPath(); ctx.arc(em.x, em.y, r * 0.4, 0, 6.283); ctx.fill();
    }
  }

  drawPickups(ctx, world, time) {
    for (const pk of world.pickups) {
      const bob = Math.sin(pk.t * 5) * 3;
      const def = PICKUPS[pk.kind];
      const y = pk.y + bob;
      ctx.save();
      ctx.translate(pk.x, y);
      ctx.fillStyle = def.color;
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#10131f';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (pk.kind === 'heart') {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillText('♥', 0, 1);
      } else {
        ctx.fillText(def.label, 0, 0.5);
      }
      ctx.restore();
    }
  }

  enemyShape(ctx, e, time) {
    const x = e.x, y = e.y, r = e.radius;
    const def = ENEMIES[e.type];
    ctx.fillStyle = def.color;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.5;
    if (e.type === 'cinder') {
      // Burning coal with a tail.
      ctx.beginPath();
      ctx.moveTo(x + r * 1.4, y);
      ctx.lineTo(x - r * 0.7, y - r * 0.8);
      ctx.lineTo(x - r * 0.7, y + r * 0.8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff2c8';
      ctx.beginPath(); ctx.arc(x + r * 0.2, y, r * 0.32, 0, 6.283); ctx.fill();
    } else if (e.type === 'wisp') {
      // Zigzag ghost flame.
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r, y - r * 0.2, x + r * 0.5, y + r * 0.4);
      ctx.quadraticCurveTo(x, y + r, x - r * 0.5, y + r * 0.4);
      ctx.quadraticCurveTo(x - r, y - r * 0.2, x, y - r);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#08222b';
      ctx.beginPath(); ctx.arc(x - r * 0.28, y - r * 0.15, 2.4, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * 0.28, y - r * 0.15, 2.4, 0, 6.283); ctx.fill();
    } else if (e.type === 'splitter') {
      // Hexagon seed that bursts into three.
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + e.t * 0.6;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#12300e';
      ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, 6.283); ctx.fill();
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(x, y, r * 0.2, 0, 6.283); ctx.fill();
    } else if (e.type === 'brute') {
      // Armoured ember golem.
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + e.t * 0.25;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b0a12';
      ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.2, 3.4, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * 0.3, y - r * 0.2, 3.4, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#2b0a12';
      ctx.beginPath(); ctx.moveTo(x - r * 0.4, y + r * 0.35); ctx.lineTo(x + r * 0.4, y + r * 0.35); ctx.stroke();
      // HP pips.
      ctx.fillStyle = '#fff';
      for (let i = 0; i < e.hp; i++) {
        ctx.beginPath(); ctx.arc(x - (e.maxHp - 1) * 4 + i * 8, y - r - 9, 2.4, 0, 6.283); ctx.fill();
      }
    } else if (e.type === 'spitter') {
      // Diamond that lobs orbs.
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.15);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r * 1.15);
      ctx.lineTo(x - r, y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x, y, r * 0.3, 0, 6.283); ctx.fill();
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(x, y, r * 0.14, 0, 6.283); ctx.fill();
    } else if (e.type === 'serpent') {
      // Head of a slithering ember serpent.
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#062b14';
      ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.2, 3, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * 0.3, y - r * 0.2, 3, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#062b14';
      ctx.beginPath(); ctx.moveTo(x - r * 0.35, y + r * 0.4); ctx.lineTo(x + r * 0.35, y + r * 0.4); ctx.stroke();
    }
  }

  drawEnemies(ctx, world, time) {
    for (const e of world.enemies) {
      // Soft glow so the nearest threat reads first.
      const glow = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, e.radius * 2.4);
      glow.addColorStop(0, ENEMIES[e.type].color + '55');
      glow.addColorStop(1, ENEMIES[e.type].color + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(e.x - e.radius * 2.4, e.y - e.radius * 2.4, e.radius * 4.8, e.radius * 4.8);
      if (e.type === 'serpent') {
        // Body segments trail the head.
        for (let i = e.trail.length - 1; i >= 3; i -= 3) {
          const s = e.trail[i];
          const fade = 1 - i / e.trail.length;
          ctx.globalAlpha = 0.35 + fade * 0.6;
          ctx.fillStyle = ENEMIES.serpent.color;
          ctx.beginPath(); ctx.arc(s.x, s.y, 13 * (0.5 + fade * 0.5), 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      this.enemyShape(ctx, e, time);
    }
  }

  drawOrbs(ctx, world) {
    for (const o of world.orbs) {
      ctx.fillStyle = '#e9b6ff';
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#c77dff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 3, 0, 6.283); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.35, 0, 6.283); ctx.fill();
    }
  }

  drawBolts(ctx, world) {
    for (const b of world.bolts) {
      const a = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(a);
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(10, 0); ctx.lineTo(-6, -4); ctx.lineTo(-6, 4);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  drawPlayer(ctx, world, time) {
    const p = world.player;
    if (world.state === 'over' || world.state === 'title') return;
    const blink = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35; // invulnerability blink: dim, never vanish
    ctx.translate(p.x, p.y);

    // Dash cooldown ring.
    if (p.dashCooldown > 0) {
      const frac = 1 - p.dashCooldown / PLAYER.dashCooldown;
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
    }
    // Ward ring.
    if (p.ward) {
      ctx.strokeStyle = 'rgba(199, 125, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.283); ctx.stroke();
      ctx.setLineDash([]);
    }
    // Lantern glow.
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.5)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-46, -46, 92, 92);

    // Wings, flapping.
    const flap = Math.sin(p.wing) * 0.5;
    ctx.fillStyle = PALETTE.mothWing;
    ctx.save(); ctx.rotate(-0.5 - flap * 0.3);
    ctx.beginPath(); ctx.ellipse(-12, -6, 13, 7, -0.6, 0, 6.283); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.rotate(0.5 + flap * 0.3);
    ctx.beginPath(); ctx.ellipse(12, -6, 13, 7, 0.6, 0, 6.283); ctx.fill();
    ctx.restore();

    // Body: a little lantern moth, aimed by the mouse.
    ctx.rotate(p.aim + Math.PI / 2);
    ctx.fillStyle = PALETTE.moth;
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 12, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(0, -4, 4.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#3a2a00';
    ctx.beginPath(); ctx.arc(-2, -5, 1.4, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(2, -5, 1.4, 0, 6.283); ctx.fill();
    // Aim tick.
    ctx.strokeStyle = 'rgba(255, 233, 168, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, -24); ctx.stroke();
    ctx.restore();
  }

  drawParticles(ctx, world) {
    for (const pt of world.particles) {
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, world) {
    ctx.textAlign = 'center';
    for (const pp of world.popups) {
      ctx.globalAlpha = clamp(pp.life, 0, 1);
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;
  }

  drawFireflies(ctx, world, time) {
    for (const f of world.fireflies) {
      const a = 0.3 + 0.5 * Math.abs(Math.sin(time * 1.4 + f.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(f.x, f.y, 1.8 * f.s, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, world) {
    const p = world.player;
    // Score, top centre, big.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('S C O R E', VIEW.w / 2, 26);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), VIEW.w / 2, 62);
    // Combo under the score.
    if (world.mult > 1) {
      ctx.fillStyle = PALETTE.amber;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(`COMBO x${world.mult}`, VIEW.w / 2, 88);
      const frac = world.chainTimer / 2.5;
      ctx.fillStyle = 'rgba(255, 194, 51, 0.35)';
      ctx.fillRect(VIEW.w / 2 - 40, 96, 80, 4);
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(VIEW.w / 2 - 40, 96, 80 * frac, 4);
    }
    // Lives, top left.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('LIVES', 20, 26);
    for (let i = 0; i < Math.max(world.lives, 0); i++) {
      ctx.fillStyle = PALETTE.heart;
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('♥', 20 + i * 26, 52);
    }
    for (let i = Math.max(world.lives, 0); i < 3; i++) {
      ctx.fillStyle = 'rgba(143, 163, 200, 0.4)';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('♥', 20 + i * 26, 52);
    }
    // Active power-ups under the hearts.
    let py = 74;
    ctx.font = 'bold 13px system-ui, sans-serif';
    if (p.oilTimer > 0) { ctx.fillStyle = '#ffb347'; ctx.fillText(`OIL ${Math.ceil(p.oilTimer)}s`, 20, py); py += 18; }
    if (p.magnetTimer > 0) { ctx.fillStyle = '#5ce1e6'; ctx.fillText(`MAGNET ${Math.ceil(p.magnetTimer)}s`, 20, py); py += 18; }
    if (p.ward) { ctx.fillStyle = '#c77dff'; ctx.fillText('WARD', 20, py); py += 18; }
    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('WAVE', VIEW.w - 20, 26);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText(String(world.wave), VIEW.w - 20, 58);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    const hostiles = world.enemies.length + world.spawnQueue.length;
    ctx.fillText(`HOSTILES ${hostiles}`, VIEW.w - 20, 80);
    // Dash hint, bottom right.
    ctx.fillStyle = 'rgba(143, 163, 200, 0.7)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(p.dashCooldown > 0 ? `DASH ${p.dashCooldown.toFixed(1)}s` : 'SHIFT — DASH', VIEW.w - 20, VIEW.h - 12);
    ctx.fillText('SOUND — M', VIEW.w - 20, VIEW.h - 28);
  }

  drawBanner(ctx, world) {
    const a = clamp(world.bannerTimer / 0.15, 0, 1); // opaque until the last blink
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(world.banner, VIEW.w / 2, 180);
    ctx.restore();
  }

  drawTitle(ctx, world) {
    ctx.fillStyle = 'rgba(7, 10, 26, 0.45)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('EMBERFALL', VIEW.w / 2, 218);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Catch the light. Burn the dark.', VIEW.w / 2, 258);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Golden embers rain from the night sky — catch them before they fade.', VIEW.w / 2, 312);
    ctx.fillText('Ash-wisps hunt your lantern. Burn them with ember bolts,', VIEW.w / 2, 338);
    ctx.fillText('and dive below the frost line: embers there pay TRIPLE.', VIEW.w / 2, 364);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('WASD / arrows — fly      MOUSE — aim      CLICK / SPACE — fire      SHIFT — dash', VIEW.w / 2, 424);
    ctx.fillText('P — pause      M — mute      R — restart', VIEW.w / 2, 450);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    const blink = Math.floor(world.time * 1.6) % 2 === 0;
    if (blink) ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW.w / 2, 520);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '14px system-ui, sans-serif';
    if (world.best) ctx.fillText(`BEST  ${world.best}`, VIEW.w / 2, 566);
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(7, 10, 26, 0.6)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW.w / 2, 340);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('P to resume — R to restart', VIEW.w / 2, 380);
  }

  drawGameOver(ctx, world) {
    ctx.fillStyle = 'rgba(7, 10, 26, 0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('THE LIGHT FADES', VIEW.w / 2, 190);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', VIEW.w / 2, 240);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText(String(world.score), VIEW.w / 2, 306);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(`Wave ${world.wave}   ·   ${world.kills} wisps burned   ·   ${world.embersCaught} embers caught   ·   best combo x${world.bestCombo}`, VIEW.w / 2, 350);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(world.deathReason ? `Felled: ${world.deathReason}.` : '', VIEW.w / 2, 384);
    if (world.best && world.score >= world.best) {
      ctx.fillStyle = PALETTE.amber;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('★ NEW BEST ★', VIEW.w / 2, 424);
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    const blink = Math.floor(world.time * 1.6) % 2 === 0;
    if (blink) ctx.fillText('PRESS R OR ENTER TO FLY AGAIN', VIEW.w / 2, 486);
  }
}
