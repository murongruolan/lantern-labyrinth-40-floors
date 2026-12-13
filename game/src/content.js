export const TITLE = 'LABYRINTH OF A THOUSAND LANTERNS';
export const SUBTITLE = 'Isometric Lantern Maze Crawler: 40 Procedural Floors, 8 Biomes, 12 Hunter Types, 24 Relics, Moving Walls, Boss Seals, Daily Seed & Ghost Races';
export const BIOMES = [
  { name: 'The Verdant Archive', short: 'VERDANT', floor: '#28463f', wall: '#638176', side: '#344f48', accent: '#add4b1', hazard: 'Roots remember every footstep.', rule: 'GARDENS', loops: 7 },
  { name: 'Emberglass Foundry', short: 'EMBERGLASS', floor: '#713a2b', wall: '#d88955', side: '#914330', accent: '#ffbd70', hazard: 'Hot vents pulse every four seconds.', rule: 'VENTS', loops: 4 },
  { name: 'The Drowned Athenaeum', short: 'DROWNED', floor: '#245b7a', wall: '#72b9d7', side: '#2c6a91', accent: '#7ce5ff', hazard: 'Flooded corridors slow your passage.', rule: 'TIDES', loops: 8 },
  { name: 'Amethyst Sepulchre', short: 'AMETHYST', floor: '#533675', wall: '#b897e1', side: '#76549b', accent: '#d9afff', hazard: 'Crystal echoes draw the hunters.', rule: 'ECHOES', loops: 3 },
  { name: 'The Ivory Observatory', short: 'IVORY', floor: '#4b493b', wall: '#a3a089', side: '#62614e', accent: '#e0d6a5', hazard: 'Astral sentries see along corridors.', rule: 'SIGHTLINES', loops: 5 },
  { name: 'Rustwind Necropolis', short: 'RUSTWIND', floor: '#4b3436', wall: '#987b7b', side: '#614549', accent: '#d7a6a0', hazard: 'Unstable bridges punish hesitation.', rule: 'BRIDGES', loops: 10 },
  { name: 'The Frozen Meridian', short: 'MERIDIAN', floor: '#30464f', wall: '#8babb3', side: '#455f69', accent: '#b8e1e5', hazard: 'Frost makes long corridors treacherous.', rule: 'FROST', loops: 2 },
  { name: 'The Eclipse Citadel', short: 'ECLIPSE', floor: '#373354', wall: '#aaa0bf', side: '#615879', accent: '#ffe2a2', hazard: 'The Lantern Eater guards the final seal.', rule: 'ECLIPSE', loops: 6 },
];

// Distinct cadences, senses, damage and routing rules drive twelve adversaries.
export const ENEMIES = [
  { name: 'Mossling', shape: 'crawler', color: '#c2cb80', speed: 1.2, sense: 0, rule: 'patrol', damage: 13 },
  { name: 'Wick Wraith', shape: 'wraith', color: '#e5c493', speed: 1.05, sense: 6, rule: 'chase', damage: 17 },
  { name: 'Ember Moth', shape: 'moth', color: '#e7a078', speed: 0.65, sense: 4, rule: 'orbit', damage: 10 },
  { name: 'Cinder Hound', shape: 'hound', color: '#cd927b', speed: 0.8, sense: 8, rule: 'chase', damage: 20 },
  { name: 'Tide Leech', shape: 'crawler', color: '#8ccacb', speed: 1.55, sense: 3, rule: 'ambush', damage: 23 },
  { name: 'Bell Diver', shape: 'sentry', color: '#a3cad3', speed: 1.2, sense: 7, rule: 'line', damage: 18 },
  { name: 'Prism Eye', shape: 'eye', color: '#c8b2e0', speed: 1.4, sense: 9, rule: 'line', damage: 22 },
  { name: 'Shardling', shape: 'crystal', color: '#bdb1d0', speed: 0.75, sense: 5, rule: 'flee', damage: 12 },
  { name: 'Clock Sentinel', shape: 'sentry', color: '#d8cba8', speed: 1.65, sense: 10, rule: 'line', damage: 26 },
  { name: 'Rust Revenant', shape: 'wraith', color: '#d1a5a2', speed: 1.15, sense: 6, rule: 'trail', damage: 21 },
  { name: 'Frost Stalker', shape: 'hound', color: '#bad7df', speed: 0.9, sense: 7, rule: 'ambush', damage: 24 },
  { name: 'Eclipse Knight', shape: 'sentry', color: '#d8cda3', speed: 0.95, sense: 10, rule: 'chase', damage: 28 },
];

export const RELICS = [
  ['Seed of Dawn', 'The lantern reaches one tile farther.', 'light', 1],
  ['Mossbound Heart', 'Restore 35 vitality; maximum vitality +10.', 'health', 10],
  ['Root Compass', 'Reveal a wider ring of the living map.', 'map', 1],
  ['Cinder Crown', 'Vent damage reduced by 50%.', 'fire', 0.5],
  ['Furnace Bell', 'Lantern pulse cooldown reduced by 15%.', 'cooldown', 0.85],
  ['Glass Sandals', 'Movement cadence 8% faster.', 'speed', 0.92],
  ['Pearl of Stillness', 'Flood slowdown reduced by 50%.', 'water', 0.5],
  ['Diver Seal', 'Restore 35 vitality; maximum vitality +15.', 'health', 15],
  ['Tidal Mirror', 'Lantern pulse has one extra tile of reach.', 'pulse', 1],
  ['Prism of Mercy', 'Enemy damage reduced by 12%.', 'armor', 0.88],
  ['Echo Vessel', 'Stuns from your pulse last 30% longer.', 'stun', 1.3],
  ['Amethyst Thread', 'The lantern reaches one tile farther.', 'light', 1],
  ['Astral Lens', 'Reveal a wider ring of the living map.', 'map', 1],
  ['Ivory Gear', 'Movement cadence 8% faster.', 'speed', 0.92],
  ['Star Phial', 'Restore 35 vitality; maximum vitality +15.', 'health', 15],
  ['Revenant Coin', 'Enemy damage reduced by 12%.', 'armor', 0.88],
  ['Iron Petal', 'Bridge damage reduced by 50%.', 'bridge', 0.5],
  ['Rustwind Chime', 'Lantern pulse cooldown reduced by 15%.', 'cooldown', 0.85],
  ['Aurora Shard', 'Lantern pulse has one extra tile of reach.', 'pulse', 1],
  ['Winter Heart', 'Restore 35 vitality; maximum vitality +20.', 'health', 20],
  ['Hoarfrost Ring', 'Frost slowdown reduced by 50%.', 'ice', 0.5],
  ['Eclipse Sigil', 'Enemy damage reduced by 12%.', 'armor', 0.88],
  ['Last Wick', 'Stuns from your pulse last 30% longer.', 'stun', 1.3],
  ['Thousandth Lantern', 'Restore all vitality; lantern radius +2.', 'dawn', 2],
].map(([name, description, effect, value], id) => ({ id, name, description, effect, value }));

const patterns = ['The First Wick', 'Garden of Forking Paths', 'The Turning Lock', 'A Choir of Footsteps', 'Keeper of the Threshold'];
export const FLOORS = Array.from({ length: 40 }, (_, index) => ({
  index, biome: Math.floor(index / 5), chapterFloor: index % 5,
  name: patterns[index % 5], size: 25 + Math.floor(index / 5) * 2,
  enemies: 4 + Math.floor(index / 5), keys: 2, seals: index === 39 ? 3 : 0,
  relic: index % 5 < 3 ? Math.floor(index / 5) * 3 + index % 5 : null,
}));

export function seededRandom(seed) {
  let state = 2166136261;
  for (const character of String(seed)) state = Math.imul(state ^ character.charCodeAt(0), 16777619);
  return () => {
    state += 0x6D2B79F5;
    let n = Math.imul(state ^ state >>> 15, 1 | state);
    n ^= n + Math.imul(n ^ n >>> 7, 61 | n);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

export const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const cellKey = (x, y) => `${x},${y}`;
