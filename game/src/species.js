// The lake's inhabitants, the three fishing spots and the tackle shop.
// Every species has its own colour, size range, fight and price; spots and
// time of day change which of them will take the bait.

export const SPECIES = [
  { id: 'minnow',  name: 'Silver Minnow',  body: '#c8d6dd', fin: '#8fb3c7', kg: [0.05, 0.3],  value: 3,  fight: 0.25, spots: ['dock', 'reeds'],       hours: [5, 20] },
  { id: 'perch',   name: 'Amber Perch',    body: '#e0a458', fin: '#b56a2e', kg: [0.3, 1.2],   value: 9,  fight: 0.45, spots: ['dock', 'reeds'],       hours: [6, 19] },
  { id: 'trout',   name: 'Dawn Trout',     body: '#d98a9e', fin: '#a34a63', kg: [0.6, 2.4],   value: 18, fight: 0.65, spots: ['reeds', 'deep'],       hours: [5, 10] },
  { id: 'pike',    name: 'Reed Pike',      body: '#7fa653', fin: '#4c7031', kg: [1.2, 4.5],   value: 26, fight: 0.8,  spots: ['reeds'],               hours: [7, 18] },
  { id: 'carp',    name: 'Golden Carp',    body: '#e8c766', fin: '#c79a2e', kg: [1.5, 6.0],   value: 34, fight: 0.7,  spots: ['dock', 'deep'],        hours: [9, 17] },
  { id: 'catfish', name: 'Old Catfish',    body: '#6b7f8e', fin: '#42525f', kg: [3.0, 11.0],  value: 55, fight: 1.0,  spots: ['deep'],                hours: [16, 20] },
  { id: 'koi',     name: 'Moon Koi',       body: '#f2ede4', fin: '#d96a4a', kg: [0.8, 3.0],   value: 90, fight: 0.55, spots: ['deep', 'reeds'],       hours: [5, 7] },
  { id: 'eel',     name: 'Glass Eel',      body: '#bfe8e2', fin: '#5aa79b', kg: [0.4, 1.8],   value: 42, fight: 0.6,  spots: ['reeds', 'deep'],       hours: [17, 20] },
  { id: 'salmon',  name: 'Ember Salmon',   body: '#e8763c', fin: '#a34a1e', kg: [2.0, 7.5],   value: 68, fight: 0.95, spots: ['deep'],                hours: [5, 9] },
  { id: 'sturgeon',name: 'King Sturgeon',  body: '#8a7a5c', fin: '#5c4f36', kg: [6.0, 18.0],  value: 160, fight: 1.15, spots: ['deep'],               hours: [12, 20] },
];

export const WEATHERS = [
  { id: 'calm',   name: 'Calm',   icon: '☀', bite: 1.0, rare: 1.0, blurb: 'glass water' },
  { id: 'breeze', name: 'Breeze', icon: '🍃', bite: 1.15, rare: 1.2, blurb: 'ripples hide the line' },
  { id: 'rain',   name: 'Rain',   icon: '🌧', bite: 1.5, rare: 1.8, blurb: 'fish rise in the rain!' },
];

export const SPOTS = [
  { id: 'dock',  name: 'Old Dock',   key: '1', castRange: [0.30, 0.62], blurb: 'easy water, small fish' },
  { id: 'reeds', name: 'Reed Edge',  key: '2', castRange: [0.48, 0.82], blurb: 'pike hide in the reeds' },
  { id: 'deep',  name: 'Deep Hole',  key: '3', castRange: [0.66, 0.97], blurb: 'big fish, long casts' },
];

export const GEAR = [
  { id: 'rod1',  name: 'Bamboo Rod',    price: 0,   power: 1.0,  blurb: 'grandfather\u2019s spare' },
  { id: 'rod2',  name: 'Carbon Rod',    price: 60,  power: 1.35, blurb: 'reels 35% faster' },
  { id: 'rod3',  name: 'Moonlight Rod', price: 160, power: 1.8,  blurb: 'reels 80% faster, wider safe zone' },
  { id: 'bait1', name: 'Worms',         price: 0,   luck: 1.0,   blurb: 'they wiggle' },
  { id: 'bait2', name: 'Glow Lure',     price: 45,  luck: 1.6,   blurb: 'bites come 60% sooner' },
  { id: 'bait3', name: 'Moon Moth',     price: 120, luck: 2.4,   blurb: 'rare fish cannot resist' },
];

export function speciesFor(spotId, hour, rng, rareBoost = 1) {
  const pool = SPECIES.filter(s => s.spots.includes(spotId) && hour >= s.hours[0] && hour <= s.hours[1]);
  const list = pool.length ? pool : SPECIES.filter(s => s.spots.includes(spotId));
  // rarer, pricier fish bite less often
  const weights = list.map(s => (100 / (4 + s.value)) * (s.value >= 42 ? rareBoost : 1));
  let roll = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) { roll -= weights[i]; if (roll <= 0) return list[i]; }
  return list[list.length - 1];
}

export function rollWeight(species, rng) {
  const [lo, hi] = species.kg;
  return Math.round((lo + Math.pow(rng(), 1.6) * (hi - lo)) * 100) / 100;
}

export function priceOf(species, kg) {
  return Math.max(1, Math.round(species.value * (0.5 + kg)));
}
