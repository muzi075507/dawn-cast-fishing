// Game state and rules: casting, waiting for a bite, the hook timing,
// the reel fight with line tension, the catch log and the shop.
// Rendering lives in render.js; this file never touches the canvas.

import { SPOTS, GEAR, SPECIES, WEATHERS, speciesFor, rollWeight, priceOf } from './species.js';

export const DAY_START = 5;    // 05:00, first light
export const DAY_END = 20;     // 20:00, dusk: the day is sold and counted
export const DAY_SECONDS = 360; // one morning-to-dusk day in six real minutes

export function newGame(rng = Math.random) {
  return {
    rng,
    phase: 'ready',          // ready | charging | flying | waiting | bite | fighting | caught | shop | dayend
    spot: SPOTS[0],
    hour: DAY_START,
    coins: 0,
    rod: GEAR[0],
    bait: GEAR[3],
    owned: new Set(['rod1', 'bait1']),
    charge: 0,
    bobber: null,            // {x, y, vx, vy} in lake fractions while flying, then resting
    biteAt: 0,
    biteWindow: 0,
    fish: null,              // the hooked fish {species, kg, stamina, distance, tension, surge}
    log: [],                 // every catch {name, kg, price, hour, spot}
    message: 'Hold to charge your cast, release to throw.',
    messageAt: 0,
    now: 0,
    shadows: [],             // fish silhouettes drifting under the surface
    ripples: [],
    weather: WEATHERS[0],
    weatherUntil: DAY_START + 2,
    album: {},               // species id -> best kg caught
    achievements: [],
    streak: 0,
    perfects: 0,
  };
}

export function say(game, text) { game.message = text; game.messageAt = game.now; }

export function setSpot(game, index) {
  if (game.phase !== 'ready') return;
  game.spot = SPOTS[index];
  say(game, `${game.spot.name} — ${game.spot.blurb}. Hold to cast.`);
}

export function pressDown(game) {
  if (game.phase === 'ready') { game.phase = 'charging'; game.charge = 0; }
  else if (game.phase === 'bite') hookFish(game);
  else if (game.phase === 'fighting') game.reeling = true;
  else if (game.phase === 'caught') { game.phase = 'ready'; say(game, 'Hold to cast again.'); }
}

export function pressUp(game) {
  if (game.phase === 'charging') castLine(game);
  game.reeling = false;
}

function castLine(game) {
  const [lo, hi] = game.spot.castRange;
  const reach = lo + game.charge * (hi - lo);
  game.bobber = { x: 0.16, y: 0.52, tx: reach, t: 0 };
  game.phase = 'flying';
  say(game, '');
}

function hookFish(game) {
  game.perfect = game.biteWindow - game.now > 0.6;   // struck within ~0.25s of the dip
  const species = speciesFor(game.spot.id, game.hour, game.rng, game.weather.rare * (game.bait.id === 'bait3' ? 1.6 : 1));
  const kg = rollWeight(species, game.rng);
  game.fish = {
    species, kg,
    stamina: 1,
    distance: game.bobber.x,
    tension: 0.35,
    surge: 0,
    surgeAt: game.now + 0.8 + game.rng() * 1.6,
  };
  game.phase = 'fighting';
  say(game, game.perfect ? 'PERFECT HOOK! +50% price. Hold to reel!' : 'Hooked! Hold to reel — keep the tension needle in the green.');
}

export const ACHIEVEMENTS = [
  { id: 'first', name: 'First Cast', test: g => g.log.length >= 1 },
  { id: 'koi', name: 'Koi Hunter', test: g => !!g.album.koi },
  { id: 'heavy', name: 'Heavyweight 8kg+', test: g => g.log.some(c => c.kg >= 8) },
  { id: 'perfect3', name: 'Sharp Reflexes ×3', test: g => g.perfects >= 3 },
  { id: 'album7', name: 'Album 7/10', test: g => Object.keys(g.album).length >= 7 },
  { id: 'king', name: 'King Slayer', test: g => !!g.album.sturgeon },
  { id: 'rich', name: '500-Coin Day', test: g => g.log.reduce((a, c) => a + c.price, 0) >= 500 },
];

function landFish(game) {
  const { species, kg } = game.fish;
  let price = priceOf(species, kg);
  if (game.perfect) { price = Math.round(price * 1.5); game.perfects++; }
  game.streak++;
  const isNew = !game.album[species.id];
  if (!game.album[species.id] || kg > game.album[species.id]) game.album[species.id] = kg;
  game.log.push({ name: species.name, kg, price, hour: game.hour, spot: game.spot.name });
  game.lastCatch = { species, kg };
  game.coins += price;
  game.phase = 'caught';
  game.caughtAt = game.now;
  const fresh = ACHIEVEMENTS.filter(a => !game.achievements.includes(a.id) && a.test(game));
  for (const a of fresh) game.achievements.push(a.id);
  say(game, `${isNew ? 'NEW SPECIES! ' : ''}${species.name}, ${kg.toFixed(2)} kg — ${price} coins${fresh.length ? ` · 🏆 ${fresh.map(a => a.name).join(', ')}` : ''}. Click to cast again.`);
  game.fish = null;
  game.bobber = null;
}

function loseFish(game, why) {
  game.streak = 0;
  game.phase = 'ready';
  game.fish = null;
  game.bobber = null;
  say(game, why);
}

export function buyGear(game, item) {
  if (game.owned.has(item.id)) {
    if (item.power) game.rod = item; else game.bait = item;
    say(game, `${item.name} equipped.`);
    return true;
  }
  if (game.coins < item.price) { say(game, `Not enough coins for the ${item.name}.`); return false; }
  game.coins -= item.price;
  game.owned.add(item.id);
  if (item.power) game.rod = item; else game.bait = item;
  say(game, `Bought the ${item.name}. ${item.blurb}.`);
  return true;
}

export function update(game, dt) {
  game.now += dt;
  if (game.phase !== 'dayend') {
    game.hour += dt * (DAY_END - DAY_START) / DAY_SECONDS;
    if (game.hour >= DAY_END) {
      game.hour = DAY_END;
      game.phase = 'dayend';
      say(game, 'Dusk. The lake closes its eyes.');
    }
  }

  if (game.hour >= game.weatherUntil && game.phase !== 'dayend') {
    game.weather = WEATHERS[Math.floor(game.rng() * WEATHERS.length)];
    game.weatherUntil = game.hour + 1.5 + game.rng() * 1.5;
    if (game.phase === 'ready') say(game, `${game.weather.icon} Weather turns: ${game.weather.name} — ${game.weather.blurb}.`);
  }

  // ambient fish shadows and ripples, purely for life
  if (game.rng() < dt * 0.5 && game.shadows.length < 6) {
    game.shadows.push({ x: 0.3 + game.rng() * 0.65, y: 0.66 + game.rng() * 0.26, vx: (game.rng() - 0.5) * 0.02, s: 0.6 + game.rng() });
  }
  for (const sh of game.shadows) sh.x += sh.vx * dt;
  game.shadows = game.shadows.filter(sh => sh.x > 0.2 && sh.x < 1.05);
  for (const r of game.ripples) { r.r += dt * 26; r.a -= dt * 0.5; }
  game.ripples = game.ripples.filter(r => r.a > 0);

  if (game.phase === 'charging') {
    game.charge = Math.min(1, game.charge + dt * 0.9);
  } else if (game.phase === 'flying') {
    const b = game.bobber;
    b.t += dt * 1.6;
    b.x = 0.16 + (b.tx - 0.16) * Math.min(1, b.t);
    b.y = 0.52 - Math.sin(Math.min(1, b.t) * Math.PI) * 0.16 + Math.min(1, b.t) * 0.13;
    if (b.t >= 1) {
      b.y = 0.65;
      game.phase = 'waiting';
      const luck = game.bait.luck || 1;
      game.biteAt = game.now + (2.2 + game.rng() * 5.5) / (luck * game.weather.bite);
      game.ripples.push({ x: b.x, y: 0.655, r: 4, a: 0.8 });
      say(game, 'The bobber settles. Watch it…');
    }
  } else if (game.phase === 'waiting') {
    if (game.rng() < dt * 0.7) game.ripples.push({ x: game.bobber.x, y: 0.655, r: 3, a: 0.55 });
    if (game.now >= game.biteAt) {
      game.phase = 'bite';
      game.biteWindow = game.now + 0.85;
      game.ripples.push({ x: game.bobber.x, y: 0.655, r: 6, a: 1 });
      say(game, 'It dips — click NOW to hook!');
    }
  } else if (game.phase === 'bite') {
    if (game.now > game.biteWindow) loseFish(game, 'Too slow — the fish took the bait and left.');
  } else if (game.phase === 'fighting') {
    updateFight(game, dt);
  }
}

function updateFight(game, dt) {
  const f = game.fish;
  const rod = game.rod;
  const safeHi = rod.id === 'rod3' ? 0.92 : 0.85;

  if (game.now >= f.surgeAt) {           // the fish lunges: tension spikes
    f.surge = 0.55 + game.rng() * 0.7 * f.species.fight;
    f.surgeAt = game.now + 1.1 + game.rng() * 2.0;
  }
  f.surge = Math.max(0, f.surge - dt * 0.9);

  if (game.reeling) {
    f.tension += dt * (0.55 + f.surge * 0.8);
    f.distance -= dt * 0.055 * rod.power * (1.15 - f.species.fight * 0.5);
    f.stamina -= dt * 0.10 * rod.power;
  } else {
    f.tension -= dt * 0.75;
    f.distance += dt * 0.012 * f.species.fight;   // it swims back out
    f.stamina -= dt * 0.015;
  }
  f.tension = Math.max(0, Math.min(1.15, f.tension));

  if (f.tension >= 1) return loseFish(game, 'Snap! The line broke — ease off when it surges.');
  if (f.tension <= 0.02 && f.distance > 0.3) return loseFish(game, 'Slack line… the hook slipped out.');
  if (f.distance <= 0.19 || f.stamina <= 0) return landFish(game);
  if (f.tension > safeHi) say(game, 'Too tight — let go!');
}
