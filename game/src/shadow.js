import { cellKey, distance } from "./content.js";
import { revealLanternFog } from "./maze.js";

export const TOOLS = [
  { id: 'chalk', name: 'Chalk', key: '1', icon: 'M5 19 17 5l3 3L8 22z' },
  { id: 'flare', name: 'Flare', key: '2', icon: 'm12 2 2 7 7 3-7 2-2 8-2-8-8-2 8-3z' },
  { id: 'compass', name: 'Compass', key: '3', icon: 'm17 4-3 10-10 5 5-10z' },
  { id: 'pick', name: 'Pick', key: '4', icon: 'M4 7Q12 0 21 9M12 5 5 22' },
  { id: 'bell', name: 'Bell', key: '5', icon: 'M5 17h14l-3-5V8a4 4 0 0 0-8 0v4zM10 21h4' },
];

export function prepareFloor(game) {
  const f = game.floor;
  f.forgotten = new Set();
  f.stolenTiles = new Set();
  f.relitTiles = new Set();
  f.chalk = [];
  f.trail = [{ ...f.start }];
  game.oil = Math.max(game.oil, 65);
  for (const id of ['flare', 'compass', 'pick', 'bell']) game.tools[id] = Math.min(9, game.tools[id] + 1);
  for (const item of f.items) if (item.type === 'spark') item.type = 'oil';
}

export function award(game, points, label, chain = true) {
  game.combo = chain && game.elapsed - game.lastScoreAt < 12 ? Math.min(5, game.combo + 1) : 1;
  game.lastScoreAt = game.elapsed;
  const value = points * game.combo;
  game.score += value;
  game.scorePopup = { text: `+${value} combo x${game.combo}`, label, until: game.elapsed + 2.6 };
  game.notify('score', `${label} +${value} / combo x${game.combo}`);
}

export function relight(game, radius, source = game.player) {
  const f = game.floor;
  const before = new Set(f.forgotten);
  revealLanternFog(f, source, radius);
  for (const key of before) if (!f.forgotten.has(key) && !f.relitTiles.has(key)) {
    f.relitTiles.add(key);
    game.metrics.relit++;
  }
}

export function stealLight(game, source, radius = 2, boss = false) {
  const f = game.floor;
  let count = 0;
  for (let y = Math.max(0, source.y - radius); y <= Math.min(f.size - 1, source.y + radius); y++) {
    for (let x = Math.max(0, source.x - radius); x <= Math.min(f.size - 1, source.x + radius); x++) {
      const key = cellKey(x, y);
      if (Math.hypot(x - source.x, y - source.y) > radius || distance({x,y}, game.player) < 2) continue;
      if (f.seen.delete(key)) {
        f.forgotten.add(key);
        count++;
        // Count each floor tile once per run, not every reveal/theft cycle.
        if (!f.stolenTiles.has(key)) { f.stolenTiles.add(key); game.metrics.stolen++; }
      }
    }
  }
  if (count) {
    game.theftVisual = 1;
    game.theftSource = { x: source.x, y: source.y };
    if (game.elapsed >= (game.nextTheftBanner || 0)) {
      game.notify('theft', `THE ${boss ? 'LANTERN EATER' : 'LIGHT-EATER'} STOLE YOUR LIGHT - ${f.forgotten.size} TILES FORGOTTEN`);
      game.nextTheftBanner = game.elapsed + 3;
    }
  }
  return count;
}

export function useTool(game, id) {
  if (game.status !== 'playing' || !TOOLS.some(t => t.id === id)) return false;
  const f = game.floor;
  if (id !== 'chalk' && game.tools[id] <= 0) { game.notify('hint', `No ${id} remaining. Supplies refill on the next floor.`);return false; }
  if (id === 'chalk') {
    if (f.chalk.some(p => distance(p, game.player) === 0)) return false;
    f.chalk.push({ x: game.player.x, y: game.player.y });
  }
  if (id === 'flare') { relight(game, 13);game.oil = Math.min(100, game.oil + 15);game.pulseVisual = 1; }
  if (id === 'compass') game.compassUntil = game.elapsed + 8;
  if (id === 'pick') {
    if (!f.vault || f.vault.open || distance(f.vault.wall, game.player) > 1 + game.effects.vaultReach) {
      game.notify('hint', 'Stand beside a cracked gold wall to use the pick.');return false;
    }
    game.interact();
  }
  if (id === 'bell') {
    for (const e of f.enemies) if (distance(e, game.player) <= 7) { e.stunned = 6;game.metrics.stuns++; }
    game.pulseVisual = 1;
  }
  if (id !== 'chalk') game.tools[id]--;
  game.metrics.tools++;
  game.notify('tool', `${id.toUpperCase()} / ${id === 'chalk' ? 'JUNCTION MARKED' : id === 'flare' ? 'DARKNESS RE-LIT' : id === 'compass' ? 'EXIT BEARING / 8 SECONDS' : id === 'pick' ? 'CRACKED WALL BROKEN' : 'NEARBY HUNTERS STUNNED'}`);
  return true;
}
