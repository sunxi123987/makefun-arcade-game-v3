// EMBERFALL — main. One job: wire input, world, sound and rendering into a game loop.
// States: title -> playing <-> paused -> over -> playing. R / Enter restarts instantly.
import { VIEW } from './config.js';
import { makeRng, hashSeed } from './random.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';
import { Autopilot } from './autopilot.js';

const params = new URLSearchParams(location.search);
const seedText = params.get('seed') || String(Date.now() % 2147483647);
const rng = makeRng(hashSeed(seedText));
const shot = params.get('shot') || '';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const input = new Input(canvas);
const sound = new SoundBank();
const world = new World(rng);
const renderer = new Renderer(canvas);
const autopilot = new Autopilot();

let shotCfg = { autopilot: false, warmupSecs: 0 };
let warmupLeft = 0;
if (shot) {
  shotCfg = applyShot(world, shot, rng);
  warmupLeft = shotCfg.warmupSecs;
  if (shotCfg.autopilot) window.__autopilot = true;
}
window.__game = world; // for play-testing and screenshots

function startPlaying() {
  sound.ensure();
  world.startRun();
  sound.startMusic();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // Global keys.
  if (input.hit('KeyM')) {
    const muted = sound.toggleMute();
    world.popups.push({ x: VIEW.w / 2, y: 120, text: muted ? 'MUTED' : 'SOUND ON', life: 0.8, vy: -20 });
  }
  if (input.hit('KeyP') && world.state === 'playing') { world.state = 'paused'; sound.stopMusic(); }
  else if (input.hit('KeyP') && world.state === 'paused') { world.state = 'playing'; sound.startMusic(); }

  if (world.state === 'title') {
    if (input.hit('Enter') || input.hit('Space') || input.mouse.down) startPlaying();
  } else if (world.state === 'over') {
    if (input.hit('KeyR') || input.hit('Enter') || input.hit('Space')) startPlaying();
  } else if (world.state === 'playing') {
    if (input.hit('KeyR')) startPlaying();
    if (window.__autopilot) autopilot.drive(world, input);
    world.update(dt, input, sound);
  }

  // Screenshot warmup: let the autopilot play, then freeze the frame for capture.
  if (warmupLeft > 0) {
    warmupLeft -= dt;
    if (warmupLeft <= 0) {
      window.__shotReady = true;
      window.__autopilot = false;
    }
  } else if (shot && !shotCfg.autopilot) {
    window.__shotReady = true;
  }

  renderer.draw(world, world.time);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
