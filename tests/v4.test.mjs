import test from 'node:test';
import assert from 'node:assert/strict';
import { Expedition } from '../game/src/expedition.js';
import { TOOLS, award, stealLight, relight } from '../game/src/shadow.js';
import { revealLanternFog } from '../game/src/maze.js';
import { hunterMarkers } from '../game/src/v3-render.js';

function game() { const g=new Expedition();g.reset('LANTERN-001','campaign');g.floor.enemies=[];g.floor.traps=[];return g; }
function step(g,dx,dy) {g.moveCooldown=0;assert.equal(g.move(dx,dy),true);}

test('five keyed real tools have unique icons and finite supplies except chalk',()=>{
  assert.equal(TOOLS.length,5);assert.equal(new Set(TOOLS.map(t=>t.key)).size,5);assert.equal(new Set(TOOLS.map(t=>t.icon)).size,5);
  const g=game();for(const id of ['flare','compass','pick','bell'])assert.equal(g.tools[id],3);
});
test('chalk is unlimited, persistent, floor-bound and does not duplicate a mark',()=>{
  const g=game();assert.ok(g.useTool('chalk'));assert.equal(g.useTool('chalk'),false);step(g,1,0);assert.ok(g.useTool('chalk'));assert.equal(g.floor.chalk.length,2);assert.equal(g.tools.chalk,undefined);
  g.loadFloor(1);assert.equal(g.floor.chalk.length,0);
});
test('flare consumes once, reveals real fog and re-lights stolen tiles',()=>{
  const g=game();revealLanternFog(g.floor,g.player,12);stealLight(g,{x:7,y:5},3);assert.ok(g.floor.forgotten.size);
  const before=g.tools.flare,seen=g.floor.seen.size;g.oil=10;assert.ok(g.useTool('flare'));assert.equal(g.tools.flare,before-1);assert.equal(g.floor.forgotten.size,0);assert.ok(g.floor.seen.size>seen);assert.equal(g.oil,25);assert.ok(g.metrics.relit);
});
test('compass is temporary and consumes a charge',()=>{
  const g=game();g.elapsed=12;assert.ok(g.useTool('compass'));assert.equal(g.compassUntil,20);assert.equal(g.tools.compass,2);g.elapsed=21;assert.ok(g.compassUntil<g.elapsed);
});
test('pick breaks adjacent cracked wall once, never consumes on an invalid target',()=>{
  const g=game();const n=g.tools.pick;assert.ok(g.useTool('pick'));assert.equal(g.floor.grid[3][2],0);assert.equal(g.tools.pick,n-1);assert.equal(g.useTool('pick'),false);assert.equal(g.tools.pick,n-1);assert.equal(g.metrics.vaults,1);
});
test('bell stuns only nearby hunters for six seconds',()=>{
  const g=game();g.floor.enemies=[{x:4,y:3,stunned:0},{x:20,y:20,stunned:0}];assert.ok(g.useTool('bell'));assert.equal(g.floor.enemies[0].stunned,6);assert.equal(g.floor.enemies[1].stunned,0);assert.equal(g.tools.bell,2);
});
test('empty tools and tools outside active play do not mutate state',()=>{
  const g=game();g.tools.flare=0;const s=g.floor.seen.size;assert.equal(g.useTool('flare'),false);assert.equal(g.floor.seen.size,s);assert.equal(g.useTool('fake'),false);g.status='complete';assert.equal(g.useTool('chalk'),false);
});
test('oil drains on successful steps, never on blocked movement, and clamps at zero',()=>{
  const g=game();step(g,1,0);assert.equal(g.oil,99.55);
  g.oil=.1;step(g,-1,0);assert.equal(g.oil,0);assert.ok(g.lightRadius<Math.ceil(g.effects.light+g.effects.map));
  const h=game();const oil=h.oil;h.move(-1,0);assert.equal(h.oil,oil);
});
test('reachable oil flasks refill +45, clamp to 100, and collect once',()=>{
  const g=game();assert.equal(g.floor.items.filter(i=>i.type==='oil').length,3);g.floor.items=[{x:g.player.x,y:g.player.y,type:'oil',taken:false}];g.oil=20;g.collectItems();assert.equal(g.oil,65);g.collectItems();assert.equal(g.oil,65);assert.equal(g.metrics.oilFlasks,1);
  g.floor.items[0].taken=false;g.oil=85;g.collectItems();assert.equal(g.oil,100);
});
test('walked trail follows actual movement and is bounded to 240 tiles',()=>{
  const g=game();for(let i=0;i<250;i++)step(g,i%2?-1:1,0);assert.equal(g.floor.trail.length,240);assert.deepEqual(g.floor.trail.at(-1),{x:g.player.x,y:g.player.y});
});
test('shadow theft removes charted cells, keeps smudges separate from unknown fog',()=>{
  const g=game();revealLanternFog(g.floor,g.player,12);const before=g.floor.seen.size,n=stealLight(g,{x:8,y:6},3);
  assert.ok(n>0);assert.equal(g.floor.seen.size,before-n);assert.equal(g.floor.forgotten.size,n);assert.ok([...g.floor.forgotten].every(k=>!g.floor.seen.has(k)));assert.equal(stealLight(g,{x:8,y:6},3),0);assert.equal(g.metrics.stolen,n);
  relight(g,13);assert.equal(g.floor.forgotten.size,0);assert.equal(g.metrics.relit,n);
});
test('Light Eater movement steals real charted tiles and stun prevents theft',()=>{
  const g=game();revealLanternFog(g.floor,g.player,18);g.floor.enemies=[{x:5,y:5,type:13,clock:2,stunned:0,home:{x:5,y:5},patrol:{x:5,y:3}}];g.updateEnemies(.1);assert.ok(g.metrics.stolen);const n=g.metrics.stolen;g.floor.enemies[0].stunned=3;g.updateEnemies(.1);assert.equal(g.metrics.stolen,n);
});
test('floor 40 boss steals light and oil until all three seals are lit',()=>{
  const g=game();g.loadFloor(39);revealLanternFog(g.floor,g.floor.boss,9);g.floor.enemies=[];g.bossTheftClock=2.5;const oil=g.oil;g.updateEnemies(.1);assert.ok(g.floor.forgotten.size>30);assert.equal(g.oil,oil-4);g.floor.boss.sealed=true;const n=g.metrics.stolen;g.bossTheftClock=3;g.updateEnemies(.1);assert.equal(g.metrics.stolen,n);
});
test('score chains within twelve seconds, resets later, and caps combo at five',()=>{
  const g=game();award(g,150,'KEY');assert.equal(g.score,150);award(g,225,'RELIC');assert.equal(g.score,600);assert.equal(g.scorePopup.text,'+450 combo x2');for(let i=0;i<8;i++)award(g,1,'CHAIN');assert.equal(g.combo,5);g.elapsed=13;award(g,100,'RESET');assert.equal(g.combo,1);
});
test('keys, relics and vault rewards award score once',()=>{
  const g=game();g.player.x=5;g.collectItems();assert.equal(g.score,150);g.collectItems();assert.equal(g.score,150);g.player={x:3,y:3};g.useTool('pick');g.player={x:2,y:2};g.collectItems();assert.equal(g.score,650);g.collectItems();assert.equal(g.score,650);
});
test('wrong-turn penalty is three seconds with anti-repeat debounce',()=>{
  const g=game();g.move(-1,0);assert.equal(g.penalty,3);g.moveCooldown=0;g.move(-1,0);assert.equal(g.penalty,3);g.elapsed=3;g.moveCooldown=0;g.move(-1,0);assert.equal(g.penalty,6);
});
test('v4 JSON save roundtrip keeps tools, oil, score, chalk, trail and forgotten cells',()=>{
  const g=game();g.useTool('chalk');g.useTool('compass');step(g,1,0);award(g,225,'RELIC');revealLanternFog(g.floor,g.player,12);stealLight(g,{x:8,y:6},3);const saved=JSON.parse(JSON.stringify(g.snapshot())),h=game();assert.ok(h.restore(saved));assert.equal(h.score,g.score);assert.equal(h.oil,g.oil);assert.deepEqual(h.tools,g.tools);assert.deepEqual(h.floor.chalk,g.floor.chalk);assert.deepEqual([...h.floor.forgotten],[...g.floor.forgotten]);assert.deepEqual(h.floor.trail,g.floor.trail);
});
test('fast floor award uses actual floor time, not total run time',()=>{
  const g=game();g.elapsed=1000;g.floorStart=960;g.floor.gateOpen=true;g.player={...g.floor.exit};assert.ok(g.interact());assert.equal(g.score,1000);assert.equal(g.floor.index,1);assert.equal(g.log.length,1);assert.equal(g.log[0].seconds,40);
});
test('reset clears debounce and previous run score; new floors refill bounded supplies',()=>{
  const g=game();g.elapsed=10;g.move(-1,0);award(g,225,'RELIC');g.oil=0;g.tools.flare=9;g.loadFloor(1);assert.equal(g.oil,65);assert.equal(g.tools.flare,9);g.reset('new');assert.equal(g.score,0);assert.equal(g.combo,0);assert.equal(g.wrongTurnUntil,0);
});
test('all illumination paths clear stolen smudges, not only walking',()=>{
  const g=game();revealLanternFog(g.floor,g.player,12);stealLight(g,{x:7,y:5},3);assert.ok(g.floor.forgotten.size);revealLanternFog(g.floor,g.player,13);assert.equal(g.floor.forgotten.size,0);
});

test('hunter screen markers separate three contact attackers without mutating world coordinates',()=>{
  const enemies=[{x:2,y:2},{x:2,y:2},{x:3,y:2}],before=JSON.stringify(enemies),player={x:2,y:2};
  const point=(x,y)=>[x*30-y*30,(x+y)*15],markers=hunterMarkers(point,enemies,player),all=[point(2.5,2.5),...markers];
  assert.equal(JSON.stringify(enemies),before);
  for(let i=0;i<all.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(all[i][0]-all[j][0],all[i][1]-all[j][1])>=73);
});
