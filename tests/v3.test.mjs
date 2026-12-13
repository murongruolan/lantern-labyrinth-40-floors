import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, RELICS, FLOORS, TRAPS, ACHIEVEMENTS, distance, trapActive } from '../game/src/content.js';
import { Expedition } from '../game/src/expedition.js';
import { findPath, revealLanternFog } from '../game/src/maze.js';
import { mergeLifetime } from '../game/src/progression.js';

function arena(type=1) {
  const g=new Expedition();g.reset('v3-test','campaign');
  g.floor.grid=Array.from({length:25},(_,y)=>Array.from({length:25},(_,x)=>x===0||y===0||x===24||y===24?1:0));
  g.player={x:10,y:10,renderX:10,renderY:10};g.floor.enemies=[{x:12,y:10,type,clock:10,stunned:0,home:{x:12,y:10},patrol:{x:20,y:20}}];
  g.floor.traps=[];g.floor.items=[];g.invincible=0;return g;
}

test('40 unique floor names, 20 silhouettes/colors/rules, 16 biome traps, 30 achievements',()=>{
  for(const [items,field,count]of [[FLOORS,'name',40],[ENEMIES,'shape',20],[ENEMIES,'color',20],[ENEMIES,'rule',20],[TRAPS,'kind',16],[ACHIEVEMENTS,'id',30]])assert.equal(new Set(items.map(i=>i[field])).size,count);
  const g=new Expedition(),types=new Set(),traps=new Set();
  for(let i=0;i<40;i++){g.loadFloor(i);g.floor.enemies.forEach(e=>types.add(e.type));g.floor.traps.forEach(t=>traps.add(t.kind));assert.equal(g.floor.name,FLOORS[i].name);assert.equal(g.floor.items.find(i=>i.type==='relic').relicId,i);}
  assert.equal(types.size,20);assert.equal(traps.size,16);
});

for(const [i,type]of ENEMIES.entries())test(`hunter ${i+1}: ${type.name} / ${type.rule} executes its behavior`,()=>{
  const g=arena(i),e=g.floor.enemies[0];
  if(type.rule==='clockwork')g.elapsed=3;
  if(type.rule==='stalk'){e.x=13;e.home.x=13;}
  if(type.rule==='intercept')g.lastDirection=[0,1];
  g.updateEnemies(.1);
  assert.ok(g.canEnter(e));
  if(type.rule==='teleport')assert.ok(distance(e,g.player)<3);
  else if(type.rule==='light-eater')assert.equal(g.pulseCooldown,1);
  else if(type.rule==='splitter'){assert.equal(g.floor.enemies.length,2);g.updateEnemies(3);assert.equal(g.floor.enemies.length,2);}
  else if(type.rule==='mimic')assert.equal(e.awake,true);
  else if(type.rule==='beam')assert.ok(g.health<100);
  else if(type.rule==='stalk')assert.equal(e.x,12);
  else assert.ok(distance(e,{x:12,y:10})>0,`${type.rule} moved`);
  g.pulseCooldown=0;assert.equal(g.lanternPulse(),true);assert.ok(e.stunned>0);
});

for(const relic of RELICS)test(`relic ${relic.id+1}: ${relic.name} changes real state`,()=>{
  const g=arena(),before=JSON.stringify([g.effects,g.maxHealth,g.health]);g.health=40;
  g.floor.items=[{x:10,y:10,type:'relic',relicId:relic.id,taken:false}];g.collectItems();
  assert.ok(g.relics.includes(relic.id));assert.notEqual(JSON.stringify([g.effects,g.maxHealth,g.health]),before);
  if(relic.effect==='health')assert.equal(g.maxHealth,100+relic.value);
  else if(relic.effect==='dawn')assert.equal(g.effects.light,9);
  else assert.notEqual(g.effects[relic.effect],arena().effects[relic.effect]);
});

for(const trap of TRAPS)test(`trap: ${trap.name} affects damage, cadence or displacement`,()=>{
  const g=arena();g.elapsed=4;g.lastDirection=[1,0];g.floor.traps=[{x:10,y:10,kind:trap.kind,phase:0}];
  const t=g.floor.traps[0];assert.equal(trapActive(t,4),true);assert.equal(trapActive(t,2),false);
  const previous={...g.player};
  if(trap.kind==='water'){g.player.x=9;g.moveCooldown=0;g.move(1,0);assert.ok(g.moveCooldown>.115);}
  else {g.applyTrap(t);assert.ok(g.health<100||g.moveCooldown>0||distance(g.player,previous)>0||g.pulseCooldown>0);}
  if(trap.kind==='ice'||trap.kind==='wind'||trap.kind==='whirlpool')assert.ok(distance(g.player,previous)>0);
});

test('hidden vault is inaccessible and fogged until cracked wall interaction, reward only once',()=>{
  const g=new Expedition();g.reset('vault');const v=g.floor.vault;
  assert.equal(findPath(g.floor,g.player,{x:1,y:1}).length,0);
  revealLanternFog(g.floor,g.player,50);assert.equal(g.floor.seen.has('1,1'),false);
  assert.equal(g.interact(),true);assert.equal(v.open,true);assert.ok(findPath(g.floor,g.player,{x:1,y:1}).length);
  g.health=20;g.player.x=2;g.player.y=2;g.collectItems();assert.equal(g.health,60);g.collectItems();assert.equal(g.health,60);assert.equal(g.metrics.treasures,1);
  assert.ok(g.achievements.includes('vault'));
});

test('every achievement can unlock, remains idempotent, and survives save restore',()=>{
  const g=arena();g.totalKeys=80;g.relics=RELICS.map(r=>r.id);g.steps=5000;g.deaths=1;g.metrics={bursts:20,stuns:10,vaults:8,treasures:5,switches:40,seals:3};g.log=FLOORS.map(f=>({floor:f.index+1}));g.checkAchievements();g.deaths=0;g.status='complete';g.checkAchievements();assert.equal(g.achievements.length,30);
  g.checkAchievements();assert.equal(g.achievements.length,30);
  const restored=new Expedition();assert.ok(restored.restore(JSON.parse(JSON.stringify(g.snapshot()))));assert.deepEqual(restored.achievements,g.achievements);assert.deepEqual(restored.metrics,g.metrics);
});

test('lifetime counters merge deltas once, handle reload, and accumulate a new run',()=>{
  const g=arena();g.steps=100;g.elapsed=10;g.metrics.vaults=1;g.checkAchievements();
  const a=mergeLifetime(null,g),b=mergeLifetime(a,g);assert.deepEqual(a,b);
  g.steps=110;assert.equal(mergeLifetime(b,g).steps,110);
  const restored=new Expedition();restored.restore(JSON.parse(JSON.stringify(g.snapshot())));assert.equal(mergeLifetime(b,restored).steps,110);
  restored.runId='another';restored.steps=5;assert.equal(mergeLifetime(b,restored).steps,105);
});

test('boss is centered in a navigable arena with three independently reachable seals',()=>{
  const g=arena();g.loadFloor(39);assert.deepEqual(g.floor.boss,{x:19,y:19,sealed:false});
  for(const seal of g.floor.seals){assert.ok(findPath(g.floor,g.player,seal,p=>distance(p,g.floor.door)!==0).length);g.player={...seal};g.interact();}
  assert.equal(g.floor.boss.sealed,true);assert.equal(g.metrics.seals,3);
});
