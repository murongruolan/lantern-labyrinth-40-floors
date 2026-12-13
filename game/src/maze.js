import { BIOMES, ENEMIES, FLOORS, TRAPS, DIRECTIONS, seededRandom, distance, cellKey } from './content.js';

export function findPath(floor, start, target, canEnter = () => true) {
  const queue = [start];
  const parents = new Map([[cellKey(start.x, start.y), null]]);
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    if (current.x === target.x && current.y === target.y) {
      const path = [];
      let node = current;
      while (node) { path.push(node); node = parents.get(cellKey(node.x, node.y)); }
      return path.reverse().slice(1);
    }
    for (const [dx, dy] of DIRECTIONS) {
      const next = { x: current.x + dx, y: current.y + dy };
      const key = cellKey(next.x, next.y);
      if (floor.grid[next.y]?.[next.x] === 0 && !parents.has(key) && canEnter(next)) {
        parents.set(key, current);
        queue.push(next);
      }
    }
  }
  return [];
}

// A spanning tree guarantees connectivity. Loops and a switch shortcut add
// choices without ever making a required key depend on its own locked door.
export function generateFloor(seed, index) {
  const spec = FLOORS[index];
  const biome = BIOMES[spec.biome];
  const random = seededRandom(`${seed}:floor:${index}`);
  const n = spec.size;
  const grid = Array.from({ length: n }, () => Array(n).fill(1));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = 0;
  while (stack.length) {
    const here = stack[stack.length - 1];
    const options = DIRECTIONS.map(([dx, dy]) => ({ x: here.x + dx * 2, y: here.y + dy * 2, dx, dy }))
      .filter(p => p.x > 0 && p.y > 0 && p.x < n - 1 && p.y < n - 1 && grid[p.y][p.x]);
    if (!options.length) { stack.pop(); continue; }
    const next = options[Math.floor(random() * options.length)];
    grid[here.y + next.dy][here.x + next.dx] = 0;
    grid[next.y][next.x] = 0;
    stack.push(next);
  }
  for (let y = 1; y <= 5; y++) for (let x = 1; x <= 5; x++) grid[y][x] = 0;
  // A sealed 2x2 vault reuses a corner of the safe entrance chamber.
  // Its boundary cannot cut the procedural maze's through routes.
  for (const [x,y] of [[3,1],[3,2],[1,3],[2,3]]) grid[y][x] = 1;
  if (index === 5) for (let y = 12; y <= 16; y++) for (let x = 12; x <= 16; x++) grid[y][x] = 0;
  if (index === 39) for (let y = 14; y <= 24; y++) for (let x = 14; x <= 24; x++) grid[y][x] = 0;
  const shortcuts = [];
  for (let y = 2; y < n - 2; y++) for (let x = 2; x < n - 2; x++) {
    if (x <= 3 && y <= 3) continue;
    if (grid[y][x] && ((grid[y][x - 1] === 0 && grid[y][x + 1] === 0) || (grid[y - 1][x] === 0 && grid[y + 1][x] === 0))) shortcuts.push({ x, y });
  }
  for (let count = 0; count < biome.loops + spec.chapterFloor; count++) {
    const wall = shortcuts.splice(Math.floor(random() * shortcuts.length), 1)[0];
    if (wall) grid[wall.y][wall.x] = 0;
  }
  const floor = { ...spec, grid, biome, random, items: [], enemies: [], traps: [], lanterns: [], seals: [], seen: new Set(), visited: new Set(), switchOn: false, gateOpen: false, turn: 0 };
  floor.vault = { wall: {x:2,y:3}, tiles: [{x:1,y:1},{x:2,y:1},{x:1,y:2},{x:2,y:2}], open:false, claimed:false };
  floor.boss = index === 39 ? {x:19,y:19, sealed:false} : null;
  const start = index === 5 ? {x:14,y:14} : { x: 3, y: 3 };
  floor.start = start;
  const cells = [];
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) if (!grid[y][x] && !(x<3&&y<3)) cells.push({ x, y });
  const ranked = cells.map(p => ({ ...p, route: findPath(floor, start, p).length })).sort((a, b) => b.route - a.route);
  floor.exit = { x: ranked[0].x, y: ranked[0].y };
  const finalPath = findPath(floor, start, floor.exit);
  floor.door = { ...finalPath[finalPath.length - 2] };
  const occupied = new Set([cellKey(start.x, start.y), cellKey(floor.exit.x, floor.exit.y), cellKey(floor.door.x, floor.door.y)]);
  const reserve = point => { occupied.add(cellKey(point.x, point.y)); return { x: point.x, y: point.y }; };
  const pick = (fraction = 0.5) => {
    const eligible = ranked.filter(p => !occupied.has(cellKey(p.x, p.y)) && p.route > 8 && p.route < ranked[0].route * fraction);
    const selected = eligible[Math.floor(random() * eligible.length)] || cells.find(p => !occupied.has(cellKey(p.x, p.y)));
    return reserve(selected);
  };
  floor.items.push({ ...reserve({ x: 5, y: 3 }), type: 'key', taken: false });
  let key2 = pick(0.85);
  if (!findPath(floor, start, key2, p => distance(p, floor.door) !== 0).length) key2 = reserve(finalPath[Math.floor(finalPath.length * 0.45)]);
  floor.items.push({ ...key2, type: 'key', taken: false });
  floor.lever = reserve({ x: 3, y: 5 });
  floor.movingWall = shortcuts.find(p => grid[p.y][p.x] && distance(p, floor.lever) < 7) || shortcuts.find(p => grid[p.y][p.x]);
  if (floor.movingWall) floor.movingWall = { ...floor.movingWall };
  if (spec.relic !== null) floor.items.push({ ...pick(0.75), type: 'relic', relicId: spec.relic, taken: false });
  for (let i = 0; i < 5; i++) floor.items.push({ ...pick(0.95), type: i % 2 ? 'tonic' : 'spark', taken: false });
  for (let i = 0; i < 8 + spec.biome; i++) floor.lanterns.push(pick(1.1));
  for (let i = 0; i < spec.enemies; i++) {
    const type = (index * 3 + i) % ENEMIES.length;
    const origin = pick(1.1);
    floor.enemies.push({ ...origin, home: { ...origin }, type, clock: random(), stunned: 0, direction: i % 4, patrol: pick(1.1) });
  }
  for (let i = 0; i < 6 + spec.biome; i++) floor.traps.push({ ...pick(1.1), phase: random() * 4, kind: TRAPS[spec.biome*2+i%2].kind });
  // The first foundry opens in a central mixed-species furnace arena.
  if (index === 5) {
    [{x:16,y:14,type:12},{x:16,y:16,type:13},{x:14,y:16,type:15}].forEach((p,i)=>Object.assign(floor.enemies[i],p,{home:{x:p.x,y:p.y},clock:0}));
    Object.assign(floor.traps[0],{x:15,y:15,kind:'vent',phase:0});
  }
  for (let i = 0; i < spec.seals; i++) floor.seals.push({ ...reserve([{x:14,y:20},{x:20,y:14},{x:23,y:23}][i]), active: false });
  return floor;
}

export function revealLanternFog(floor, player, radius) {
  for (let y = Math.max(0, player.y - radius); y <= Math.min(floor.size - 1, player.y + radius); y++) {
    for (let x = Math.max(0, player.x - radius); x <= Math.min(floor.size - 1, player.x + radius); x++) {
      if (x<3 && y<3 && !floor.vault?.open) continue;
      if (Math.hypot(x - player.x, y - player.y) <= radius) {
        const key=cellKey(x,y);
        floor.seen.add(key);
        floor.forgotten?.delete(key);
      }
    }
  }
  floor.visited.add(cellKey(player.x, player.y));
}
