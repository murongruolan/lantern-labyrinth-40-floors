import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TITLE, SUBTITLE, BIOMES, FLOORS, ENEMIES, RELICS, distance, cellKey } from '../game/src/content.js';
import { generateFloor, findPath, revealLanternFog } from '../game/src/maze.js';
import { Expedition } from '../game/src/expedition.js';

test('advertised scale is real: 8 biomes, 40 floors, 20 enemies, 40 relics', () => {
  assert.equal(BIOMES.length, 8);
  assert.equal(FLOORS.length, 40);
  assert.equal(ENEMIES.length, 20);
  assert.equal(RELICS.length, 40);
  assert.equal(new Set(FLOORS.filter(f => f.relic !== null).map(f => f.relic)).size, 40);
});

test('README title and in-game subtitle carry the same implemented feature counts', () => {
  const firstLine = readFileSync(new URL('../README.md', import.meta.url), 'utf8').split(/\r?\n/)[0];
  assert.equal(firstLine, `# ${TITLE} - ${SUBTITLE}`);
  const html = readFileSync(new URL('../game/index.html', import.meta.url), 'utf8').replaceAll('&amp;', '&');
  assert.ok(html.includes(`<p id="game-subtitle">${SUBTITLE}</p>`));
});

test('each chapter is larger, ending in a connected 39x39 boss labyrinth', () => {
  for (let chapter = 0; chapter < 8; chapter++) {
    assert.equal(FLOORS[chapter * 5].size, 25 + chapter * 2);
    assert.equal(FLOORS[chapter * 5 + 4].size, 25 + chapter * 2);
  }
  assert.ok(FLOORS[39].size ** 2 > FLOORS[0].size ** 2 * 2.4);
  const game = new Expedition();
  assert.equal(game.effects.light, 7);
});

test('chase indicators reflect actual hunter routing and lantern burst stuns them', () => {
  const game = new Expedition();
  game.reset('chase-visual', 'chapter', 1);
  const hunter = game.floor.enemies[0];hunter.type=3;
  Object.assign(hunter, { x: game.player.x + 1, y: game.player.y, clock: 2, stunned: 0 });
  game.updateEnemies(.1);
  assert.equal(hunter.alert, true);
  assert.equal(distance(hunter, game.player), 0);
  assert.ok(game.lanternPulse());
  assert.ok(hunter.stunned > 0);
});

test('all 40 floors of three seeds have reachable keys, seals, exit and switch', () => {
  for (const seed of ['LANTERN-001', 'DAILY-2026-12-13', 'edge-case-721']) for (let index = 0; index < 40; index++) {
    const floor = generateFloor(seed, index);
    const locked = p => distance(p, floor.door) !== 0;
    assert.ok(findPath(floor, floor.start, floor.exit).length, `${seed}/${index}: exit`);
    for (const target of [...floor.items.filter(i => i.type === 'key'), ...floor.seals, floor.lever]) {
      assert.ok(findPath(floor, floor.start, target, locked).length, `${seed}/${index}: objective ${JSON.stringify(target)}`);
    }
    assert.ok(floor.movingWall, `${seed}/${index}: moving wall`);
    assert.equal(floor.grid[floor.movingWall.y][floor.movingWall.x], 1);
  }
});

test('seeded generation is reproducible and fog is monotonic', () => {
  const a = generateFloor('repeat', 19), b = generateFloor('repeat', 19);
  assert.deepEqual(a.grid, b.grid);
  assert.deepEqual(a.items, b.items);
  revealLanternFog(a, a.start, 5);
  const before = new Set(a.seen);
  revealLanternFog(a, a.exit, 5);
  for (const key of before) assert.ok(a.seen.has(key));
  assert.ok(a.seen.size < a.size ** 2);
});

function walk(game, target) {
  for (let i=0;distance(game.player,target)&&i<5000;i++) {
    const path = findPath(game.floor, game.player, target, p => game.canEnter(p));
    assert.ok(path.length,'walkable objective');
    const next=path[0];
    game.moveCooldown = 0;
    assert.ok(game.move(next.x - game.player.x, next.y - game.player.y));
    game.update(0.02);
  }
  assert.equal(distance(game.player,target),0);
}

test('complete 40-floor campaign through normal movement and interactions', () => {
  const game = new Expedition();
  game.reset('LANTERN-001', 'campaign');
  while (game.status === 'playing') {
    const floor = game.floor;
    walk(game, floor.lever);
    assert.ok(game.interact());
    assert.equal(floor.switchOn, true);
    assert.equal(floor.grid[floor.movingWall.y][floor.movingWall.x], 0);
    for (const item of floor.items.filter(i => i.type === 'key' || i.type === 'relic')) if (!item.taken) walk(game, item);
    for (const seal of floor.seals) { walk(game, seal);game.interact();assert.ok(seal.active); }
    const gatePath = findPath(floor, game.player, floor.door, p => distance(p, floor.door) === 0 || game.canEnter(p));
    assert.ok(gatePath.length);
    for (const next of gatePath.slice(0, -1)) walk(game, next);
    assert.ok(game.interact());
    assert.ok(floor.gateOpen);
    walk(game, floor.exit);
    assert.ok(game.interact());
  }
  assert.equal(game.status, 'complete');
  assert.equal(game.log.length, 40);
  assert.equal(game.totalKeys, 80);
  assert.equal(game.relics.length, 40);
});

test('damage, death penalty, pulse and save restoration preserve run rules', () => {
  const game = new Expedition();game.reset('save');
  game.invincible = 0;game.damage(150, 'test');
  assert.equal(game.deaths, 1);assert.equal(game.penalty, 15);assert.equal(game.health, 100);
  assert.ok(game.lanternPulse());assert.equal(game.lanternPulse(), false);
  const saved = JSON.parse(JSON.stringify(game.snapshot()));
  const restored = new Expedition();assert.ok(restored.restore(saved));
  assert.deepEqual([...restored.floor.seen], [...game.floor.seen]);
  assert.equal(restored.deaths, 1);assert.equal(restored.time, game.time);
  assert.equal(restored.floor.seen.has(cellKey(game.player.x, game.player.y)), true);
});
