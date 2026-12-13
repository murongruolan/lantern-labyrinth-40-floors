import { dirname,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { findPath } from '../game/src/maze.js';
import { ENEMIES, trapActive, FLOORS } from '../game/src/content.js';
import { mkdirSync,writeFileSync,readFileSync,readdirSync,statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=resolve(root,'out/browser-v3');
const base=process.env.LANTERN_BASE_URL||'http://127.0.0.1:8080';
mkdirSync(`${out}/screenshots`,{recursive:true});
const report={errors:[],externalRequests:[],failedRequests:[],floors:[],screenshots:[],checks:[],input:'Normal keyboard and mouse; read-only diagnostics for route planning. No injected game state.',clock:'Playwright simulated clock, real update loop'};
report.gameFiles=readdirSync(resolve(root,'game'),{recursive:true}).filter(p=>statSync(resolve(root,'game',p)).isFile()).sort().map(p=>({path:`game/${p.replaceAll('\\','/')}`,sha256:createHash('sha256').update(readFileSync(resolve(root,'game',p))).digest('hex')}));
const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true,args:['--no-proxy-server']});
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
page.on('request',r=>{if(!r.url().startsWith(base+'/')&&!r.url().startsWith('data:'))report.externalRequests.push(r.url());});
page.on('requestfailed',r=>report.failedRequests.push(r.url()));
await page.clock.install();
await page.goto(base);await page.fill('#seed-input','LANTERN-001');await page.click('[data-mode="campaign"]');await page.click('#begin-button');
const state=()=>page.evaluate(()=>{const s=window.lanternAtlas.inspect();delete s.history;return s;});
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y),key=p=>`${p.x},${p.y}`;
async function tick(ms=240){for(let i=0,n=Math.ceil(ms/80);i<n;i++)await page.clock.fastForward(ms/n);}
async function press(k,ms=240){await page.keyboard.press(k);await tick(ms);}
async function shot(name){
  const s=await state(),overlay=await page.evaluate(()=>window.lanternAtlas.overlay());
  if(name.startsWith('01')) {
    const visible=s.floor.enemies.filter(e=>s.floor.seen.includes(key(e))&&e.alert&&!e.stunned);
    assert.ok(new Set(visible.map(e=>e.type)).size>=3,'three distinct actual pursuers');
    assert.ok(s.floor.traps.some(t=>s.floor.seen.includes(key(t))&&trapActive(t,s.elapsed)),'visible firing trap');
    assert.equal(s.floor.biome.short,'EMBERGLASS');
  }
  if(name.startsWith('02')){assert.equal(overlay,'map-overlay');assert.ok(s.floor.vault.open);assert.ok(s.floor.seen.length/s.floor.size**2>=.68&&s.floor.seen.length/s.floor.size**2<=.76);}
  if(name.startsWith('03')){assert.equal(s.floor.index,39);assert.equal(s.floor.seals.filter(t=>t.active).length,3);assert.ok(s.pulseVisual>.3);assert.ok(distance(s.player,s.floor.boss)<8);}
  if(name.startsWith('04')){assert.equal(s.status,'complete');assert.equal(s.log.length,40);assert.ok(await page.locator('#finish-badges .achievement-badge').count()>=3);}
  const path=`${out}/screenshots/${name}.jpg`;await page.screenshot({path,type:'jpeg',quality:86,animations:'disabled'});
  assert.ok(statSync(path).size<262144);
  report.screenshots.push({name,bytes:statSync(path).size,state:s,overlay});console.log('SHOT',name,s.floor.index+1,s.elapsed.toFixed(2));
}
async function atlasCheck(){
  const s=await state(),ratio=s.floor.seen.length/s.floor.size**2;
  if(s.floor.index===10&&s.floor.vault.open&&ratio>=.68&&ratio<=.76&&!report.screenshots.some(s=>s.name.startsWith('02'))){await press('m',500);await shot('02-living-atlas');await press('m');}
}
async function walk(target){
  for(let i=0;i<2000;i++){
    const s=await state();await atlasCheck();
    if(!distance(s.player,target))return;
    if(s.health<35&&s.pulseCooldown<=0)await press('Space',80);
    const route=findPath(s.floor,s.player,target,p=>s.floor.gateOpen||distance(p,s.floor.door)!==0);
    assert.ok(route.length,`route to ${key(target)} floor ${s.floor.index+1}`);
    const next=route[0],dx=next.x-s.player.x,dy=next.y-s.player.y;
    await press(dx===1?'ArrowRight':dx===-1?'ArrowLeft':dy===1?'ArrowDown':'ArrowUp',230);
    if(i&&i%250===0)console.log('WALK',s.floor.index+1,i,s.steps);
  }
  throw Error(`route budget ${key(target)}`);
}
try {
  await tick(320);await page.click('#sound-button');
  for(let index=0;index<40;index++){
    let s=await state();assert.equal(s.floor.index,index);
    assert.equal(await page.locator('#floor-name').textContent(),`${String(index+1).padStart(2,'0')} / 40 - ${FLOORS[index].name}`);
    assert.equal(await page.locator('#world-subtitle').textContent(),`${FLOORS[index].name.toUpperCase()} / FLOOR ${String(index+1).padStart(2,'0')}`);
    assert.ok(await page.locator('.left-rail,.right-rail').evaluateAll(rails=>rails.every(e=>e.scrollHeight<=e.clientHeight+1)),`Both HUD rails fit on floor ${index+1}`);
    if(index===5){
      let captured=false;
      for(let i=0;i<100;i++){
        await tick(100);s=await state();
        const chasing=s.floor.enemies.filter(e=>e.alert&&!e.stunned&&s.floor.seen.includes(key(e)));
        const banner=await page.locator('#threat-status').textContent();
        if(new Set(chasing.map(e=>e.type)).size>=3&&/^([3-9]|\d{2}) HUNTERS IN PURSUIT$/.test(banner)&&s.floor.traps.some(t=>s.floor.seen.includes(key(t))&&trapActive(t,s.elapsed))){await shot('01-lantern-and-hunters');captured=true;break;}
      }
      assert.ok(captured,'Foundry mixed-species ambush must be captured');
    }
    await walk({x:3,y:3});await press('e');s=await state();assert.ok(s.floor.vault.open);
    await walk({x:2,y:2});assert.ok((await state()).floor.vault.claimed);
    await walk(s.floor.lever);await press('e');assert.ok((await state()).floor.switchOn);
    s=await state();for(const item of s.floor.items.filter(i=>i.type==='relic'||i.type==='key'))if(!item.taken)await walk(item);
    if(index===10&&!report.screenshots.some(s=>s.name.startsWith('02'))){
      for(let y=1;y<s.floor.size-1;y+=2)for(let x=1;x<s.floor.size-1;x+=2){
        if(report.screenshots.some(s=>s.name.startsWith('02')))break;
        const now=await state();if(!now.floor.seen.includes(`${x},${y}`)&&now.floor.grid[y][x]===0)await walk({x,y});
      }
      assert.ok(report.screenshots.some(s=>s.name.startsWith('02')),'70% atlas capture');
    }
    s=await state();for(const seal of s.floor.seals){await walk(seal);await press('e');}
    if(index===39){
      await walk({x:19,y:24});s=await state();while(s.pulseCooldown>0){await tick(500);s=await state();}
      await press('z',250);await press('Space',160);await shot('03-lantern-eater');await press('z');
    }
    s=await state();const approach=[{x:s.floor.door.x+1,y:s.floor.door.y},{x:s.floor.door.x-1,y:s.floor.door.y},{x:s.floor.door.x,y:s.floor.door.y+1},{x:s.floor.door.x,y:s.floor.door.y-1}].find(p=>s.floor.grid[p.y]?.[p.x]===0&&findPath(s.floor,s.player,p,q=>distance(q,s.floor.door)!==0).length);
    assert.ok(approach);await walk(approach);await press('e');assert.ok((await state()).floor.gateOpen);
    await walk(s.floor.exit);await press('e');s=await state();report.floors.push(s.log.at(-1));console.log('FLOOR COMPLETE',JSON.stringify(s.log.at(-1)));
  }
  await tick(600);const final=await state();assert.equal(final.status,'complete');assert.equal(final.relics.length,40);assert.equal(final.totalKeys,80);
  report.final={status:final.status,elapsed:final.elapsed,penalty:final.penalty,steps:final.steps,deaths:final.deaths,totalKeys:final.totalKeys,relics:final.relics,metrics:final.metrics,achievements:final.achievements,log:final.log};
  await shot('04-expedition-complete');assert.equal(report.screenshots.length,4);
  const medal=await page.locator('#medal').evaluate(e=>({padding:parseFloat(getComputedStyle(e).paddingTop),disc:parseFloat(getComputedStyle(e,'::before').height),height:e.getBoundingClientRect().height}));assert.ok(medal.padding>medal.disc+8);report.checks.push('Medal label is below the disc with an explicit gap');
  const lifetime=await page.evaluate(()=>JSON.parse(localStorage.getItem('lantern-lifetime-v3')));
  assert.equal(lifetime.floors,40);assert.equal(lifetime.keys,80);assert.equal(lifetime.relics.length,40);assert.equal(lifetime.runs,1);
  await page.reload();await page.click('#stats-button');
  assert.ok((await page.locator('#lifetime-stats').textContent()).includes('40'));
  assert.equal(await page.locator('#achievement-list .unlocked').count(),lifetime.achievements.length);
  await page.keyboard.press('l');await page.fill('#seed-input','LANTERN-001');await page.click('[data-mode="campaign"]');await page.click('#begin-button');await tick(300);
  report.checks.push('Lifetime totals and unlocked badges survive a real page reload');
  assert.ok((await page.locator('#journey-stats').textContent()).includes('RACING'));report.ghostLoaded=true;
  report.passed=!report.errors.length&&!report.externalRequests.length&&!report.failedRequests.length;
}catch(e){report.passed=false;report.failure=e.stack;console.error(e);}
writeFileSync(`${out}/browser-playthrough.json`,JSON.stringify(report,null,2));await browser.close();if(!report.passed)process.exitCode=1;
