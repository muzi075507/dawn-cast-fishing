// All drawing: a dawn-to-dusk lake, the dock and angler, line and bobber,
// fish under the surface, and the HUD — clock, coins, catch log and shop.

import { SPOTS, GEAR, SPECIES } from './species.js';
import { ACHIEVEMENTS } from './world.js';

export const W = 1280, H = 720;
const WATER_Y = 468; // horizon line in logical pixels

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',')})`;
}

// sky palette keyframes by hour: [hour, top, horizon, water, sun]
const SKY = [
  [5,  [38, 48, 84],   [232, 150, 110], [52, 84, 104],  [255, 190, 130]],
  [8,  [96, 150, 196], [250, 214, 160], [64, 128, 150], [255, 226, 160]],
  [13, [110, 176, 220],[214, 238, 240], [58, 140, 164], [255, 244, 200]],
  [17, [92, 128, 188], [252, 196, 140], [56, 116, 142], [255, 210, 140]],
  [20, [40, 44, 88],   [226, 120, 96],  [44, 70, 96],   [255, 160, 110]],
];

function palette(hour) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h0, ...a] = SKY[i], [h1, ...b] = SKY[i + 1];
    if (hour <= h1) {
      const t = (hour - h0) / (h1 - h0);
      return { top: mix(a[0], b[0], t), horizon: mix(a[1], b[1], t), water: mix(a[2], b[2], t), sun: mix(a[3], b[3], t) };
    }
  }
  const last = SKY[SKY.length - 1];
  return { top: mix(last[1], last[1], 0), horizon: mix(last[2], last[2], 0), water: mix(last[3], last[3], 0), sun: mix(last[4], last[4], 0) };
}

export function draw(ctx, game) {
  const pal = palette(game.hour);
  drawSky(ctx, game, pal);
  drawWater(ctx, game, pal);
  drawShadows(ctx, game);
  drawDockAndAngler(ctx, game);
  drawLine(ctx, game);
  if (game.weather.id === 'rain') drawRain(ctx, game);
  drawHud(ctx, game);
  if (game.phase === 'shop') drawShop(ctx, game);
  if (game.phase === 'dayend') drawDayEnd(ctx, game);
}

function drawSky(ctx, game, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.top); g.addColorStop(1, pal.horizon);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y);

  const dayT = (game.hour - 5) / 15;
  const sunX = lerp(180, 1100, dayT);
  const sunY = WATER_Y - Math.sin(dayT * Math.PI) * 300 - 26;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath(); ctx.arc(sunX, sunY, 58, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  // far mountains, two ridges
  ridge(ctx, 0.62, '#5a6d8c', 11);
  ridge(ctx, 0.78, '#42536e', 29);
  // pine shore on the right
  ctx.fillStyle = '#2e4a3e';
  for (let i = 0; i < 26; i++) {
    const x = 1020 + i * 11 + Math.sin(i * 7.3) * 6;
    const h = 34 + ((i * 37) % 40);
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 9, WATER_Y - h); ctx.lineTo(x + 18, WATER_Y);
    ctx.closePath(); ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(30,40,60,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((game.now * 14 + i * 260) % (W + 120)) - 60;
    const by = 90 + i * 26 + Math.sin(game.now * 2 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by); ctx.quadraticCurveTo(bx - 3, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 6, bx + 9, by);
    ctx.stroke();
  }
}

function ridge(ctx, base, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) {
    const y = WATER_Y - (Math.sin(x * 0.004 + seed) * 0.5 + Math.sin(x * 0.011 + seed * 2) * 0.3 + base) * 150;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
}

function drawWater(ctx, game, pal) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.water); g.addColorStop(1, '#16303e');
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // sun glitter path
  const dayT = (game.hour - 5) / 15;
  const sunX = lerp(180, 1100, dayT);
  ctx.fillStyle = 'rgba(255,230,180,0.35)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 5.4;
    const wob = Math.sin(game.now * 2.2 + i * 1.7) * (10 + i * 0.8);
    const w = 16 + i * 2.6;
    ctx.fillRect(sunX + wob - w / 2, y, w, 2.4);
  }
  // gentle wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 26 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + game.now * 1.4 + row * 2) * 2.6;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // reeds at the reed edge
  if (game.spot.id === 'reeds') {
    ctx.strokeStyle = '#3d6b45'; ctx.lineWidth = 3;
    for (let i = 0; i < 34; i++) {
      const x = 600 + i * 15 + Math.sin(i * 3.1) * 5;
      const sway = Math.sin(game.now * 1.3 + i) * 5;
      ctx.beginPath(); ctx.moveTo(x, H - 60);
      ctx.quadraticCurveTo(x + sway, WATER_Y + 40, x + sway * 1.6, WATER_Y - 26 - (i % 5) * 9);
      ctx.stroke();
    }
  }
  for (const r of game.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.a)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x * W, r.y * H, r.r * 1.8, r.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawFishShape(ctx, x, y, size, species, flip = 1, alpha = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip * size, size); ctx.globalAlpha = alpha;
  ctx.fillStyle = species.body;
  ctx.beginPath(); // body
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-12, -17, 16, -12);
  ctx.quadraticCurveTo(36, -6, 40, 0);
  ctx.quadraticCurveTo(36, 6, 16, 12);
  ctx.quadraticCurveTo(-12, 17, -34, 0);
  ctx.fill();
  ctx.fillStyle = species.fin;
  ctx.beginPath(); // tail
  ctx.moveTo(-30, 0); ctx.lineTo(-50, -16); ctx.lineTo(-46, 0); ctx.lineTo(-50, 16);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); // dorsal fin
  ctx.moveTo(-6, -13); ctx.quadraticCurveTo(6, -26, 18, -12); ctx.closePath(); ctx.fill();
  ctx.beginPath(); // pectoral fin
  ctx.moveTo(8, 8); ctx.quadraticCurveTo(16, 20, 24, 10); ctx.closePath(); ctx.fill();
  if (species.id === 'perch' || species.id === 'koi') { // stripes / patches
    ctx.fillStyle = species.id === 'koi' ? '#d96a4a' : 'rgba(90,50,20,0.45)';
    for (const sx of [-14, 0, 14]) { ctx.beginPath(); ctx.ellipse(sx, 0, 4.5, 12, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  if (species.id === 'catfish') { // whiskers
    ctx.strokeStyle = species.fin; ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(38, s * 3);
      ctx.quadraticCurveTo(54, s * 8, 62, s * 16); ctx.stroke();
    }
  }
  ctx.fillStyle = '#14202a';
  ctx.beginPath(); ctx.arc(28, -3, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawShadows(ctx, game) {
  const ghost = { body: 'rgba(16,36,48,0.5)', fin: 'rgba(16,36,48,0.5)', id: 'ghost' };
  for (const sh of game.shadows) {
    drawFishShape(ctx, sh.x * W, sh.y * H, sh.s * 0.9, ghost, sh.vx >= 0 ? 1 : -1, 0.75);
  }
}

function drawDockAndAngler(ctx, game) {
  // dock planks
  ctx.fillStyle = '#6d4c33';
  ctx.fillRect(0, WATER_Y + 58, 300, 16);
  ctx.fillStyle = '#7d5a3d';
  for (let x = 6; x < 296; x += 34) ctx.fillRect(x, WATER_Y + 58, 28, 16);
  ctx.fillStyle = '#54382a';
  ctx.fillRect(36, WATER_Y + 74, 14, 90); ctx.fillRect(240, WATER_Y + 74, 14, 90);
  // bucket
  ctx.fillStyle = '#8a94a0';
  ctx.beginPath();
  ctx.moveTo(96, WATER_Y + 58); ctx.lineTo(104, WATER_Y + 24); ctx.lineTo(140, WATER_Y + 24); ctx.lineTo(148, WATER_Y + 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aeb8c2'; ctx.fillRect(102, WATER_Y + 20, 40, 7);

  // angler, sitting silhouette with a straw hat
  const ax = 196, ay = WATER_Y + 58;
  ctx.fillStyle = '#24344a';
  ctx.beginPath(); ctx.ellipse(ax, ay - 52, 21, 30, 0.12, 0, Math.PI * 2); ctx.fill(); // torso
  ctx.beginPath(); ctx.arc(ax + 4, ay - 92, 14, 0, Math.PI * 2); ctx.fill();          // head
  ctx.fillStyle = '#d9b96a';
  ctx.beginPath(); ctx.ellipse(ax + 4, ay - 100, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.beginPath(); ctx.ellipse(ax + 4, ay - 106, 14, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#24344a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 26); ctx.lineTo(ax + 44, ay - 8); ctx.lineTo(ax + 46, ay + 26); ctx.stroke(); // leg
  ctx.lineWidth = 9;
  const handX = ax + 34, handY = ay - 58;
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 70); ctx.lineTo(handX, handY); ctx.stroke(); // arm

  // rod, bending with charge and tension
  let bend = 0;
  if (game.phase === 'charging') bend = -game.charge * 46;
  if (game.phase === 'fighting') bend = game.fish.tension * 60;
  const tipX = handX + 168, tipY = handY - 118 + bend * 0.4;
  ctx.strokeStyle = game.rod.id === 'rod3' ? '#c9d6e8' : '#4a3423';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(handX - 16, handY + 12);
  ctx.quadraticCurveTo(handX + 92, handY - 84 + bend, tipX, tipY);
  ctx.stroke();
  game.rodTip = { x: tipX, y: tipY };
}

function drawLine(ctx, game) {
  const tip = game.rodTip || { x: 398, y: 350 };
  ctx.strokeStyle = 'rgba(240,248,255,0.85)'; ctx.lineWidth = 1.4;
  if (game.phase === 'fighting' && game.fish) {
    const fx = game.fish.distance * W;
    const fy = WATER_Y + 92 + Math.sin(game.now * 6) * 16;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.min(tip.y, fy) - 30, fx, fy);
    ctx.stroke();
    // the fish breaks the surface, thrashing
    const thrash = Math.sin(game.now * 9) * 0.25;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(thrash);
    drawFishShape(ctx, 0, 0, 0.7 + Math.min(1.6, game.fish.kg * 0.35), game.fish.species, -1);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 10; i++) {
      const sx = fx + Math.sin(game.now * 11 + i * 2.4) * 44;
      const sy = fy - Math.abs(Math.sin(game.now * 7 + i)) * 30;
      ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (game.bobber) {
    const bx = game.bobber.x * W;
    let by = game.bobber.y * H;
    if (game.phase === 'waiting') by += Math.sin(game.now * 2.4) * 3;
    if (game.phase === 'bite') by += 12;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 26, bx, by);
    ctx.stroke();
    ctx.fillStyle = '#e84a3c';
    ctx.beginPath(); ctx.arc(bx, by, 7, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6f2e8';
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI); ctx.fill();
    if (game.phase === 'bite') {
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('!', bx, by - 30);
    }
  } else if (game.phase === 'caught' && game.lastCatch) {
    drawFishShape(ctx, 330, WATER_Y - 6, 1.5, game.lastCatch.species, 1);
  }
}

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(14,26,38,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.stroke();
}

function clockText(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function drawRain(ctx, game) {
  ctx.strokeStyle = 'rgba(200,225,245,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = ((i * 137 + game.now * 320) % (W + 60)) - 30;
    const y = ((i * 89 + game.now * 640) % H);
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(40,60,90,0.18)'; ctx.fillRect(0, 0, W, H);
}

function drawHud(ctx, game) {
  ctx.textAlign = 'left';
  panel(ctx, 16, 14, 640, 54);
  ctx.fillStyle = '#f4ead2'; ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('Dawn Cast', 32, 49);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#cfe0ea';
  ctx.fillText(`${clockText(game.hour)}  ${game.weather.icon} ${game.weather.name}   🪙 ${game.coins}   🎣 ${game.log.length}${game.streak >= 3 ? `   🔥×${game.streak}` : ''}`, 196, 48);

  // spots
  SPOTS.forEach((spot, i) => {
    const x = 16 + i * 176, y = 78;
    panel(ctx, x, y, 164, 40, game.spot.id === spot.id ? 0.85 : 0.45);
    ctx.fillStyle = game.spot.id === spot.id ? '#ffd94a' : '#cfe0ea';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(`${spot.key}  ${spot.name}`, x + 14, y + 26);
  });
  panel(ctx, 16, 126, 164, 40, game.phase === 'shop' ? 0.85 : 0.45);
  ctx.fillStyle = '#cfe0ea'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('S  Tackle Shop', 30, 152);

  drawLog(ctx, game);

  // message ribbon
  if (game.message) {
    ctx.font = 'bold 23px Georgia, serif';
    const w = ctx.measureText(game.message).width + 44;
    panel(ctx, (W - w) / 2, H - 64, w, 46, 0.72);
    ctx.fillStyle = '#fdf6df'; ctx.textAlign = 'center';
    ctx.fillText(game.message, W / 2, H - 34);
    ctx.textAlign = 'left';
  }

  if (game.phase === 'charging') {
    panel(ctx, 470, H - 130, 340, 34, 0.7);
    ctx.fillStyle = '#3a5a74'; ctx.fillRect(484, H - 119, 312, 12);
    const grad = ctx.createLinearGradient(484, 0, 796, 0);
    grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.7, '#ffd94a'); grad.addColorStop(1, '#e84a3c');
    ctx.fillStyle = grad; ctx.fillRect(484, H - 119, 312 * game.charge, 12);
    ctx.fillStyle = '#fdf6df'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('CAST POWER', W / 2, H - 134 + 22);
    ctx.textAlign = 'left';
  }

  if (game.phase === 'fighting' && game.fish) {
    const f = game.fish;
    panel(ctx, 430, 92, 420, 96, 0.78);
    ctx.fillStyle = '#fdf6df'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(`${f.species.name} — ${f.kg.toFixed(2)} kg`, W / 2, 122);
    // tension gauge: green safe zone, red danger
    const gx = 462, gw = 356;
    ctx.fillStyle = '#274b63'; ctx.fillRect(gx, 136, gw, 16);
    ctx.fillStyle = '#57b96a'; ctx.fillRect(gx + gw * 0.08, 136, gw * 0.74, 16);
    ctx.fillStyle = '#e84a3c'; ctx.fillRect(gx + gw * 0.85, 136, gw * 0.15, 16);
    const nx = gx + gw * Math.min(1, f.tension);
    ctx.fillStyle = '#fff'; ctx.fillRect(nx - 3, 130, 6, 28);
    ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#cfe0ea';
    ctx.fillText(game.reeling ? 'REELING — watch the needle' : 'hold mouse / space to reel', W / 2, 176);
    ctx.textAlign = 'left';
  }
}

function drawLog(ctx, game) {
  const x = W - 292, y = 14, w = 276;
  const rows = game.log.slice(-7).reverse();
  panel(ctx, x, y, w, 64 + rows.length * 27);
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('Catch Log', x + 16, y + 30);
  ctx.fillStyle = '#cfe0ea'; ctx.font = '16px Georgia, serif'; ctx.textAlign = 'right';
  const total = game.log.reduce((a, c) => a + c.price, 0);
  ctx.fillText(`day: ${total} coins`, x + w - 14, y + 30);
  ctx.textAlign = 'left';
  rows.forEach((c, i) => {
    const ry = y + 58 + i * 27;
    ctx.fillStyle = '#f4ead2'; ctx.font = '16px Georgia, serif';
    ctx.fillText(`${c.name}`, x + 16, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = '#cfe0ea';
    ctx.fillText(`${c.kg.toFixed(2)}kg  +${c.price}`, x + w - 14, ry);
    ctx.textAlign = 'left';
  });
  if (!rows.length) {
    ctx.fillStyle = '#9db8c8'; ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText('Nothing yet. The lake is patient.', x + 16, y + 58);
  }
  // species album
  const ay = y + 76 + Math.max(rows.length, 1) * 27;
  panel(ctx, x, ay, w, 132, 0.55);
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`Species Album ${Object.keys(game.album).length}/${SPECIES.length}`, x + 16, ay + 26);
  SPECIES.forEach((sp, i) => {
    const cx = x + 30 + (i % 5) * 52, cy = ay + 56 + Math.floor(i / 5) * 38;
    const got = game.album[sp.id];
    drawFishShape(ctx, cx, cy, 0.42, got ? sp : { body: '#3a4a58', fin: '#2c3a46' }, 1, got ? 1 : 0.75);
    if (got) {
      ctx.fillStyle = '#cfe0ea'; ctx.font = '11px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(`${got.toFixed(1)}kg`, cx, cy + 24); ctx.textAlign = 'left';
    }
  });
}

function drawShop(ctx, game) {
  panel(ctx, 290, 96, 700, 470, 0.92);
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 32px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Tackle Shop', W / 2, 148);
  ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#cfe0ea';
  ctx.fillText(`You have ${game.coins} coins — click an item, S or Esc to leave`, W / 2, 178);
  ctx.textAlign = 'left';
  game.shopRects = GEAR.map((item, i) => {
    const x = 330 + (i % 3) * 222, y = 206 + Math.floor(i / 3) * 168, w = 206, h = 150;
    const owned = game.owned.has(item.id);
    const equipped = game.rod.id === item.id || game.bait.id === item.id;
    panel(ctx, x, y, w, h, equipped ? 0.95 : 0.55);
    ctx.fillStyle = equipped ? '#ffd94a' : '#f4ead2';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(item.name, x + 14, y + 32);
    ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#cfe0ea';
    wrapText(ctx, item.blurb, x + 14, y + 58, w - 28, 19);
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillStyle = owned ? '#7fd08a' : (game.coins >= item.price ? '#ffd94a' : '#e88a7a');
    ctx.fillText(equipped ? 'EQUIPPED' : owned ? 'click to equip' : `🪙 ${item.price}`, x + 14, y + h - 16);
    return { x, y, w, h, item };
  });
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += word + ' ';
  }
  ctx.fillText(line, x, yy);
}

function drawDayEnd(ctx, game) {
  panel(ctx, 320, 110, 640, 460, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('The Day Is Sold', W / 2, 196);
  const totalKg = game.log.reduce((a, c) => a + c.kg, 0);
  const total = game.log.reduce((a, c) => a + c.price, 0);
  const best = game.log.reduce((a, c) => (!a || c.price > a.price ? c : a), null);
  ctx.fillStyle = '#f4ead2'; ctx.font = '22px Georgia, serif';
  ctx.fillText(`${game.log.length} fish  ·  ${totalKg.toFixed(2)} kg  ·  ${total} coins`, W / 2, 248);
  if (best) ctx.fillText(`Best of the day: ${best.name}, ${best.kg.toFixed(2)} kg (+${best.price})`, W / 2, 290);
  ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#cfe0ea';
  game.log.slice(-6).forEach((c, i) => {
    ctx.fillText(`${clockText(c.hour)}  ${c.name}  ${c.kg.toFixed(2)} kg  +${c.price}`, W / 2, 338 + i * 30);
  });
  const rank = total >= 600 ? 'S — Legend of the Lake' : total >= 400 ? 'A — Master Angler' : total >= 250 ? 'B — Seasoned Hand' : total >= 120 ? 'C — Dock Regular' : 'D — Still Learning';
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`Rank ${rank}`, W / 2, 486);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = '#cfe0ea';
  const names = ACHIEVEMENTS.filter(a => game.achievements.includes(a.id)).map(a => a.name);
  ctx.fillText(names.length ? `🏆 ${names.join(' · ')}` : 'No achievements today — the lake keeps its secrets.', W / 2, 514);
  ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press R for a new dawn', W / 2, 546);
  ctx.textAlign = 'left';
}
