// Dawn Cast — entry point: canvas scaling, input (mouse, touch, keyboard),
// the animation loop, sound hooks, and staged scenes for screenshots
// (?shot=cast|fight|shop renders one frozen, seeded moment).

import { newGame, update, pressDown, pressUp, setSpot, buyGear } from './world.js';
import { draw, W, H } from './render.js';
import { SPECIES, WEATHERS } from './species.js';
import { wakeAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  canvas.style.left = `${(innerWidth - W * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - H * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fit);
fit();

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const game = newGame(shot ? seeded(20261214) : Math.random);

function stageShot(name) {
  game.hour = 6.4;
  game.coins = 137;
  game.log = [
    { name: 'Silver Minnow', kg: 0.18, price: 2, hour: 5.6, spot: 'Old Dock' },
    { name: 'Amber Perch', kg: 0.74, price: 14, hour: 5.9, spot: 'Old Dock' },
    { name: 'Dawn Trout', kg: 1.62, price: 38, hour: 6.2, spot: 'Reed Edge' },
    { name: 'Golden Carp', kg: 2.85, price: 83, hour: 6.35, spot: 'Deep Hole' },
  ];
  game.shadows = [
    { x: 0.52, y: 0.78, vx: 0.01, s: 1.1 },
    { x: 0.74, y: 0.86, vx: -0.01, s: 1.4 },
    { x: 0.88, y: 0.72, vx: 0.008, s: 0.8 },
  ];
  game.ripples = [
    { x: 0.66, y: 0.655, r: 16, a: 0.7 },
    { x: 0.66, y: 0.655, r: 30, a: 0.4 },
  ];
  game.album = { minnow: 0.18, perch: 0.74, trout: 1.62, carp: 2.85, koi: 1.4 };
  game.achievements = ['first', 'koi'];
  game.streak = 4;
  if (name === 'cast') {
    game.phase = 'bite';
    game.bobber = { x: 0.66, y: 0.65, tx: 0.66, t: 1 };
    game.message = 'It dips — click NOW to hook!';
  } else if (name === 'fight') {
    game.weather = WEATHERS[2];
    game.hour = 17.6;
    game.phase = 'fighting';
    game.reeling = true;
    game.fish = { species: SPECIES[9], kg: 9.6, stamina: 0.6, distance: 0.58, tension: 0.68, surge: 0.4, surgeAt: 1e9 };
    game.message = 'PERFECT HOOK! King Sturgeon — hold to reel, ease off on surges!';
  } else if (name === 'shop') {
    game.phase = 'shop';
    game.owned.add('rod2'); game.owned.add('bait2');
    game.rod = { id: 'rod2', name: 'Carbon Rod', power: 1.35 };
    game.message = '';
  }
  game.now = 42;
}
if (shot) stageShot(shot);

let lastPhase = game.phase;
let reelTick = 0;
function soundHooks() {
  if (game.phase !== lastPhase) {
    if (game.phase === 'flying') sfx.cast();
    if (game.phase === 'waiting') sfx.splash();
    if (game.phase === 'bite') sfx.bite();
    if (game.phase === 'fighting') sfx.hook();
    if (game.phase === 'caught') { sfx.caught(); setTimeout(() => sfx.coin(), 460); }
    if (game.phase === 'ready' && lastPhase === 'fighting') sfx.snap();
    status.textContent = game.message;
    lastPhase = game.phase;
  }
  if (game.phase === 'fighting' && game.reeling && game.now - reelTick > 0.09) {
    reelTick = game.now; sfx.reel();
  }
}

function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}

canvas.addEventListener('pointerdown', e => {
  wakeAudio();
  const p = toLogical(e);
  if (game.phase === 'shop') {
    const hit = (game.shopRects || []).find(r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    if (hit) { if (buyGear(game, hit.item)) sfx.coin(); }
    return;
  }
  if (p.y > 74 && p.y < 122 && p.x < 560 && game.phase === 'ready') {
    const i = Math.floor((p.x - 16) / 176);
    if (i >= 0 && i < 3) { setSpot(game, i); return; }
  }
  if (p.y > 122 && p.y < 170 && p.x < 190 && (game.phase === 'ready' || game.phase === 'caught')) {
    game.phase = 'shop'; game.message = ''; return;
  }
  pressDown(game);
});
addEventListener('pointerup', () => pressUp(game));

addEventListener('keydown', e => {
  wakeAudio();
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') { e.preventDefault(); pressDown(game); }
  else if (k >= '1' && k <= '3') setSpot(game, Number(k) - 1);
  else if (k === 's') {
    if (game.phase === 'shop') { game.phase = 'ready'; game.message = 'Hold to cast.'; }
    else if (game.phase === 'ready' || game.phase === 'caught') { game.phase = 'shop'; game.message = ''; }
  }
  else if (k === 'escape' && game.phase === 'shop') { game.phase = 'ready'; game.message = 'Hold to cast.'; }
  else if (k === 'r' && game.phase === 'dayend') {
    const coins = game.coins, owned = game.owned, rod = game.rod, bait = game.bait;
    Object.assign(game, newGame());
    game.coins = coins; game.owned = owned; game.rod = rod; game.bait = bait;
  }
});
addEventListener('keyup', e => { if (e.key === ' ') pressUp(game); });

let prev = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - prev) / 1000);
  prev = t;
  if (!shot) update(game, dt);
  soundHooks();
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
