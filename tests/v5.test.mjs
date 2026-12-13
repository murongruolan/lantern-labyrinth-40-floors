import test from 'node:test';
import assert from 'node:assert/strict';
import { Expedition } from '../game/src/expedition.js';
import { stealLight, relight } from '../game/src/shadow.js';
import { revealLanternFog } from '../game/src/maze.js';

function game() {
  const g = new Expedition();
  g.reset('LANTERN-001', 'campaign');
  g.floor.enemies = [];
  g.floor.traps = [];
  revealLanternFog(g.floor, g.player, 18);
  return g;
}
const source = { x: 8, y: 6 };

test('v5 counts a tile once per run even after repeated theft and re-light cycles', () => {
  const g = game(), n = stealLight(g, source, 3);
  assert.ok(n > 0);
  assert.equal(stealLight(g, source, 3), 0);
  relight(g, 18);
  for (let i = 0; i < 100; i++) {
    assert.equal(stealLight(g, source, 3), n);
    assert.equal(g.floor.forgotten.size, n);
    relight(g, 18);
  }
  assert.equal(g.metrics.stolen, n);
  assert.equal(g.metrics.relit, n);
  assert.equal(g.floor.forgotten.size, 0);
});

test('v5 overlapping theft regions count only newly affected tiles', () => {
  const g = game();
  stealLight(g, source, 3);
  relight(g, 18);
  stealLight(g, { x: 10, y: 6 }, 3);
  assert.equal(g.metrics.stolen, g.floor.stolenTiles.size);
  relight(g, 18);
  assert.equal(g.metrics.relit, g.metrics.stolen);
});

test('v5 unique tile counts survive JSON save/reload without double counting', () => {
  const g = game(), n = stealLight(g, source, 3);
  relight(g, 18);
  stealLight(g, source, 3);
  const h = game();
  assert.ok(h.restore(JSON.parse(JSON.stringify(g.snapshot()))));
  assert.deepEqual([...h.floor.stolenTiles], [...g.floor.stolenTiles]);
  assert.deepEqual([...h.floor.relitTiles], [...g.floor.relitTiles]);
  relight(h, 18);
  stealLight(h, source, 3);
  relight(h, 18);
  assert.equal(h.metrics.stolen, n);
  assert.equal(h.metrics.relit, n);
});

test('v5 identical coordinates on different floors count independently and reset per run', () => {
  const g = game(), first = stealLight(g, source, 3);
  relight(g, 18);
  g.loadFloor(1);
  revealLanternFog(g.floor, g.player, 18);
  const second = stealLight(g, source, 3);
  relight(g, 18);
  assert.equal(g.metrics.stolen, first + second);
  assert.equal(g.metrics.relit, first + second);
  g.reset('NEW', 'campaign');
  assert.equal(g.metrics.stolen, 0);
  assert.equal(g.metrics.relit, 0);
  assert.equal(g.floor.stolenTiles.size, 0);
  assert.equal(g.floor.relitTiles.size, 0);
});

test('v5 burst re-lighting is included once in the same counters as walking and flare', () => {
  const g = game(), n = stealLight(g, { x: 7, y: 5 }, 3);
  assert.ok(g.lanternPulse());
  assert.equal(g.metrics.relit, n);
  stealLight(g, { x: 7, y: 5 }, 3);
  g.useTool('flare');
  assert.equal(g.metrics.relit, n);
});
