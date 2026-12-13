import { dirname,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { findPath } from '../game/src/maze.js';
import { ENEMIES, trapActive, FLOORS } from '../game/src/content.js';
import { mkdirSync,writeFileSync,readFileSync,readdirSync,statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=resolve(root,process.env.LANTERN_OUTPUT_DIR||'out/browser-v5');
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
  const fit=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const row=rect('.controls'),entry=rect('#event-log p:first-child');
    return {bottom:row.bottom,buttonBottom:rect('#new-button').bottom,height:innerHeight,
      toolHeight:rect('#tool-hotbar').height,journalBottom:rect('.journal').bottom,
      entryBottom:entry.bottom,ellipsis:getComputedStyle(document.querySelector('#event-log p:first-child')).textOverflow};
  });
  assert.ok(fit.bottom<=fit.height-6&&fit.buttonBottom<=fit.height-6);
  assert.equal(fit.toolHeight,57);assert.ok(fit.entryBottom<=fit.journalBottom);assert.equal(fit.ellipsis,'ellipsis');
  if(name.startsWith('01')) {
    const visible=s.floor.enemies.filter(e=>(s.floor.seen.includes(key(e))||distance(e,s.player)<8)&&e.alert&&!e.stunned);
    assert.ok(new Set(visible.map(e=>e.type)).size>=3,'three distinct actual pursuers');
    assert.ok(s.floor.trail.length>=5,'real walked trail');assert.ok(s.floor.chalk.length>=2,'real chalk marks');assert.ok(await page.locator('#event-banner.visible').isVisible());
    assert.equal(s.floor.biome.short,'EMBERGLASS');
  }
  if(name.startsWith('02')){assert.equal(overlay,'map-overlay');assert.ok(s.floor.forgotten.length>=6);assert.ok(s.floor.chalk.length>=2);}
  if(name.startsWith('03')){assert.equal(s.floor.index,39);assert.equal(s.floor.seals.filter(t=>t.active).length,2);assert.ok(!s.floor.boss.sealed);assert.ok(s.oil>=40&&s.oil<=70,`Boss oil must be healthy: ${s.oil}`);assert.ok(s.theftVisual>0);assert.ok(s.floor.forgotten.length>20);assert.ok(await page.locator('#event-banner.visible').isVisible());}
  if(name.startsWith('04')){assert.equal(s.status,'complete');assert.equal(s.log.length,40);assert.ok(await page.locator('#finish-badges .achievement-badge').count()>=3);}
  const path=`${out}/screenshots/${name}.jpg`;await page.screenshot({path,type:'jpeg',quality:86,animations:'disabled'});
  assert.ok(statSync(path).size<262144);
  report.screenshots.push({name,bytes:statSync(path).size,state:s,overlay});console.log('SHOT',name,s.floor.index+1,s.elapsed.toFixed(2));
}
async function atlasCheck(){
  const s=await state(),ratio=s.floor.seen.length/s.floor.size**2;
  if(s.floor.index===5&&s.floor.forgotten.length>=6&&s.floor.chalk.length>=2&&report.screenshots.some(s=>s.name.startsWith('01'))&&!report.screenshots.some(s=>s.name.startsWith('02'))){await press('m',350);await shot('02-living-atlas');await press('m');}
}
async function walk(target){
  for(let i=0;i<2000;i++){
    const s=await state();await atlasCheck();
    if(!distance(s.player,target))return;
    if(s.health<35&&s.pulseCooldown<=0)await press('Space',80);
    if(s.oil<12&&s.tools.flare>(s.floor.index>=35?4:0))await press('2',80);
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
    const rails=await page.locator('.left-rail,.right-rail').evaluateAll(rails=>rails.map(e=>({rail:e.className,height:e.clientHeight,content:e.scrollHeight})));
    assert.ok(rails.every(e=>e.content<=e.height+1),`Both HUD rails fit on floor ${index+1}: ${JSON.stringify(rails)}`);
    if(index===5){
      await press('1',20);for(let n=0;n<3;n++)await press('ArrowLeft',230);await press('1',20);for(let n=0;n<3;n++)await press('ArrowDown',230);await press('1',20);for(let n=0;n<2;n++)await press('ArrowRight',230);await press('1',20);
      let captured=false;
      for(let i=0;i<100;i++){
        await tick(100);s=await state();
        const chasing=s.floor.enemies.filter(e=>e.alert&&!e.stunned&&(s.floor.seen.includes(key(e))||distance(e,s.player)<8));
        const banner=await page.locator('#threat-status').textContent();
        if(new Set(chasing.map(e=>e.type)).size>=3&&/^([3-9]|\d{2}) HUNTERS IN PURSUIT$/.test(banner)&&await page.locator('#event-banner.visible').isVisible()){await shot('01-lantern-and-hunters');captured=true;break;}
      }
      assert.ok(captured,'Foundry mixed-species ambush must be captured');await atlasCheck();
    }
    await walk({x:3,y:3});await press('4');s=await state();assert.ok(s.floor.vault.open);
    await walk({x:2,y:2});assert.ok((await state()).floor.vault.claimed);
    await walk(s.floor.lever);await press('e');assert.ok((await state()).floor.switchOn);
    s=await state();for(const item of s.floor.items.filter(i=>i.type==='relic'||i.type==='key'))if(!item.taken)await walk(item);
    if(index===5&&!report.screenshots.some(s=>s.name.startsWith('02'))){
      for(let y=1;y<s.floor.size-1;y+=2)for(let x=1;x<s.floor.size-1;x+=2){
        if(report.screenshots.some(s=>s.name.startsWith('02')))break;
        const now=await state();if(!now.floor.seen.includes(`${x},${y}`)&&now.floor.grid[y][x]===0)await walk({x,y});
      }
      assert.ok(report.screenshots.some(s=>s.name.startsWith('02')),'stolen atlas capture');
    }
    s=await state();for(const seal of s.floor.seals.slice(0,2)){await walk(seal);await press('e');}
    if(index===39){
      await walk({x:19,y:23});await press('1',20);
      console.log('BOSS OIL BEFORE FLARES',JSON.stringify({oil:(await state()).oil,tools:(await state()).tools}));
      s=await state();while(s.oil<58&&s.tools.flare>0){await press('2',20);s=await state();}
      for(let i=0;i<100;i++){await tick(80);s=await state();const banner=await page.locator('#event-banner strong').textContent();if(s.theftVisual>0&&s.floor.forgotten.length>20&&banner.includes('LANTERN EATER')&&await page.locator('#event-banner.visible').isVisible())break;}
      await shot('03-lantern-eater');await walk(s.floor.seals[2]);await press('e');
    }
    s=await state();const approach=[{x:s.floor.door.x+1,y:s.floor.door.y},{x:s.floor.door.x-1,y:s.floor.door.y},{x:s.floor.door.x,y:s.floor.door.y+1},{x:s.floor.door.x,y:s.floor.door.y-1}].find(p=>s.floor.grid[p.y]?.[p.x]===0&&findPath(s.floor,s.player,p,q=>distance(q,s.floor.door)!==0).length);
    assert.ok(approach);await walk(approach);await press('e');assert.ok((await state()).floor.gateOpen);
    await walk(s.floor.exit);await press('e');s=await state();report.floors.push(s.log.at(-1));console.log('FLOOR COMPLETE',JSON.stringify(s.log.at(-1)));
  }
  await tick(600);const final=await state();assert.equal(final.status,'complete');assert.equal(final.relics.length,40);assert.equal(final.totalKeys,80);
  report.final={status:final.status,score:final.score,oil:final.oil,elapsed:final.elapsed,penalty:final.penalty,steps:final.steps,deaths:final.deaths,totalKeys:final.totalKeys,relics:final.relics,metrics:final.metrics,achievements:final.achievements,log:final.log};
  assert.ok(final.score>40000);assert.ok(final.metrics.stolen>0);assert.ok(final.metrics.relit>0);assert.ok(final.metrics.tools>=40);
  assert.ok((await page.locator('#finish-context').textContent()).includes(`${final.metrics.stolen} TILES FORGOTTEN / ${final.metrics.relit} RE-LIT (UNIQUE / RUN)`));
  await shot('04-expedition-complete');assert.equal(report.screenshots.length,4);
  const medal=await page.locator('#medal').evaluate(e=>({padding:parseFloat(getComputedStyle(e).paddingTop),disc:parseFloat(getComputedStyle(e,'::before').height),height:e.getBoundingClientRect().height}));assert.ok(medal.padding>medal.disc+8);report.checks.push('Medal label is below the disc with an explicit gap');
  const lifetime=await page.evaluate(()=>JSON.parse(localStorage.getItem('lantern-lifetime-v5')));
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
