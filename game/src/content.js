export const TITLE = 'LABYRINTH OF A THOUSAND LANTERNS';
export const SUBTITLE = 'The Dark Steals Your Map Back: 40 Named Floors, 8 Biomes, 20 Hunters, 40 Relics, 5 Tools, 16 Traps, Hidden Vaults, Lantern Eater Boss, 30 Achievements, Daily Seed & Ghost Races';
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

// Distinct cadences, senses, damage and routing rules drive twenty adversaries.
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
  { name: 'Blink Spider', shape: 'spider', color: '#ff77de', speed: 2.8, sense: 12, rule: 'teleport', damage: 16 },
  { name: 'Light Eater', shape: 'maw', color: '#8675ff', speed: 1.3, sense: 9, rule: 'light-eater', damage: 16 },
  { name: 'Split Slime', shape: 'slime', color: '#63e3a4', speed: 1.6, sense: 8, rule: 'splitter', damage: 12 },
  { name: 'Wind Harrier', shape: 'kite', color: '#ffdf68', speed: 0.7, sense: 12, rule: 'intercept', damage: 17 },
  { name: 'Thorn Crab', shape: 'crab', color: '#fb7968', speed: 1.4, sense: 7, rule: 'guard', damage: 21 },
  { name: 'Mirror Twin', shape: 'twin', color: '#6ce4ee', speed: 1.1, sense: 10, rule: 'mirror', damage: 18 },
  { name: 'Grave Warden', shape: 'obelisk', color: '#e7a2ff', speed: 2.0, sense: 8, rule: 'summon', damage: 22 },
  { name: 'Lantern Mimic', shape: 'mimic', color: '#ff9a3d', speed: 0.85, sense: 5, rule: 'mimic', damage: 25 },
];
['crawler','wraith','moth','hound','leech','diver','eye','crystal','clock','revenant','stalker','knight'].forEach((shape, i) => ENEMIES[i].shape = shape);
['patrol','chase','orbit','charge','ambush','line','beam','flee','clockwork','trail','stalk','relentless'].forEach((rule, i) => ENEMIES[i].rule = rule);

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
  ['Bramble Locket', 'Root snare duration reduced by half.', 'root', 0.5],
  ['Ashen Mantle', 'All trap damage reduced by 20%.', 'trap', 0.8],
  ['Storm Anchor', 'Wind push interval doubles.', 'wind', 2],
  ['Crystal Soles', 'Spike damage reduced by half.', 'spike', 0.5],
  ['Blood Amber', 'Heal 2 vitality with each burst.', 'pulseHeal', 2],
  ['Vaultfinder', 'Cracked walls can be opened from two tiles.', 'vaultReach', 1],
  ['Dawn Chalice', 'Tonics heal 10 additional vitality.', 'tonic', 10],
  ['Quiet Bell', 'Hunter detection radius reduced by one.', 'stealth', 1],
  ['Ember Seed', 'Restore 35 vitality; maximum vitality +10.', 'health', 10],
  ['Night Compass', 'Reveal one extra map tile.', 'map', 1],
  ['Sunsteel Buckle', 'Enemy damage reduced by 10%.', 'armor', 0.9],
  ['Swift Feather', 'Movement cadence 5% faster.', 'speed', 0.95],
  ['Long Wick', 'Lantern radius increases by one.', 'light', 1],
  ['Sealkeeper', 'Activating a seal restores 15 vitality.', 'sealHeal', 15],
  ['Mercy Hourglass', 'Invulnerability after a hit lasts 0.5s longer.', 'grace', 0.5],
  ['Everlasting Flame', 'Burst cooldown reduced by 10%.', 'cooldown', 0.9],
].map(([name, description, effect, value], id) => ({ id, name, description, effect, value }));

const patterns = [
  'The First Wick', 'Garden of Forking Paths', 'The Rootbound Lock', 'A Choir of Footsteps', 'The Verdant Keeper',
  'The Glass Furnace', 'Cinderwake Gallery', 'The Molten Stair', 'Ashes of the Bell', 'Heart of Emberglass',
  'The Sunken Index', 'Tidebound Scriptorium', 'Pearls in the Deep', 'The Drowning Bell', 'The Last Dry Page',
  'Prismwake Hall', 'The Violet Echo', 'A Thousand Facets', 'The Shattered Choir', 'Crown of Amethyst',
  'The Orrery Gate', 'Ivory Pendulum', 'The Starless Lens', 'Brass Constellations', 'The Watchers Zenith',
  'The Rustwind Causeway', 'Graves of the Gale', 'The Iron Orchard', 'Dustbound Procession', 'The Storm Reliquary',
  'The Frozen Compass', 'Aurora Crossing', 'The Glass Blizzard', 'The Still Meridian', 'The Winters Last Ember',
  'The Eclipse Vestibule', 'Shadows of the Crown', 'The Nightward Throne', 'Three Unbroken Seals', 'The Lantern Eater',
];
export const FLOORS = Array.from({ length: 40 }, (_, index) => ({
  index, biome: Math.floor(index / 5), chapterFloor: index % 5,
  name: patterns[index], size: 25 + Math.floor(index / 5) * 2,
  enemies: 4 + Math.floor(index / 5), keys: 2, seals: index === 39 ? 3 : 0,
  relic: index,
}));

export const TRAPS = [
  ['root', 'Grasping roots', '#91c96a', 4, 'root'], ['pollen', 'Venom pollen', '#d7dd56', 7, 'trap'],
  ['vent', 'Lava vent', '#ff773b', 12, 'fire'], ['cinder', 'Cinder jet', '#ffbe54', 9, 'fire'],
  ['water', 'Flood tile', '#53d1ff', 0, 'water'], ['whirlpool', 'Whirlpool', '#4393ef', 8, 'water'],
  ['spike', 'Crystal spikes', '#ed98ff', 12, 'spike'], ['echo', 'Resonant shard', '#a68bff', 7, 'spike'],
  ['beam', 'Astral beam', '#ffe9aa', 11, 'trap'], ['gear', 'Clockwork teeth', '#ccad61', 10, 'trap'],
  ['wind', 'Wind gust', '#bbdcbd', 0, 'wind'], ['bridge', 'Collapsing bridge', '#df977a', 12, 'bridge'],
  ['ice', 'Sliding ice', '#bbf3ff', 0, 'ice'], ['hail', 'Falling icicle', '#78c5f4', 11, 'ice'],
  ['rift', 'Eclipse rift', '#ba87ff', 14, 'trap'], ['drain', 'Wick siphon', '#e174af', 8, 'trap'],
].map(([kind, name, color, damage, resistance]) => ({kind, name, color, damage, resistance}));
export const trapActive = (trap, time) => (time + trap.phase) % 4 < 1.4;

export const ACHIEVEMENTS = [
  ['first-key','First Brass',s=>s.totalKeys>=1], ['keyring','Keyring',s=>s.totalKeys>=20], ['locksmith','Master Locksmith',s=>s.totalKeys>=80],
  ['relic','Relic Seeker',s=>s.relics.length>=1], ['collector','Collector',s=>s.relics.length>=20], ['museum','Living Museum',s=>s.relics.length>=40],
  ['steps','First Footprints',s=>s.steps>=100], ['walker','Wayfarer',s=>s.steps>=1000], ['pilgrim','Pilgrim',s=>s.steps>=5000],
  ['burst','Lightbringer',s=>s.metrics.bursts>=1], ['beacon','Beacon',s=>s.metrics.bursts>=20], ['stunner','Hunter Tamer',s=>s.metrics.stuns>=10],
  ['vault','Cracked Secret',s=>s.metrics.vaults>=1], ['vaults','Vault Cartographer',s=>s.metrics.vaults>=8], ['treasure','Treasure Keeper',s=>s.metrics.treasures>=5],
  ['switch','Turning Stone',s=>s.metrics.switches>=1], ['engineer','Maze Engineer',s=>s.metrics.switches>=40], ['rekindled','Rekindled',s=>s.deaths>=1],
  ...BIOMES.map((b,i)=>[`biome-${i}`,`${b.short} Keeper`,s=>s.log.some(l=>l.floor===(i+1)*5)]),
  ['seal','Seal Tender',s=>s.metrics.seals>=1], ['boss','Eater Sealed',s=>s.metrics.seals>=3],
  ['descent','Forty Flames',s=>s.log.length>=40], ['gold','Untarnished',s=>s.status==='complete'&&s.medal==='GOLD'],
].map(([id,name,test])=>({id,name,test}));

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
