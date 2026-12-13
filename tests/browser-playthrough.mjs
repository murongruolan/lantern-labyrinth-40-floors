import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
import { findPath } from '../game/src/maze.js';
import { mkdirSync, writeFileSync } from 'node:fs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'out/browser');
const baseURL = process.env.LANTERN_BASE_URL || 'http://127.0.0.1:8080';
mkdirSync(`${output}/screenshots`, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE, headless: true, args: ['--no-proxy-server'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const report = { errors: [], externalRequests: [], failedRequests: [], floors: [], screenshots: [], input: 'Playwright keyboard and mouse only; read-only snapshot used for route planning', clock: 'Playwright simulated browser clock' };
page.on('pageerror', error => report.errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); });
page.on('request', request => { if (!request.url().startsWith(baseURL + '/') && !request.url().startsWith('data:')) report.externalRequests.push(request.url()); });
page.on('requestfailed', request => report.failedRequests.push(request.url()));
await page.clock.install();
await page.goto(baseURL);
await page.fill('#seed-input', 'LANTERN-001');
await page.click('[data-mode="campaign"]');
await page.click('#begin-button');
await page.clock.runFor(200);
const state = () => page.evaluate(() => { const s=window.lanternAtlas.inspect();delete s.history;return s; });
const key = p => `${p.x},${p.y}`;
const distance = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
async function tick(ms=250) {
  const frames=Math.ceil(ms/80);
  for(let i=0;i<frames;i++) await page.clock.fastForward(ms/frames);
}
async function press(k) { await page.keyboard.press(k); await tick(); }
async function shot(name) {
  await tick(300);
  await page.screenshot({ path: `${output}/screenshots/${name}.jpg`, type: 'jpeg', quality: 88 });
  report.screenshots.push({ name, state: await state() });
  console.log('SHOT', name);
}
async function walk(target) {
  let n = 0;
  while (n++ < 1200) {
    const s = await state();
    if (!distance(s.player,target)) return;
    const route = findPath(s.floor,s.player,target,p => s.floor.gateOpen || distance(p,s.floor.door)!==0);
    if (!route.length) throw new Error(`No route to ${key(target)}`);
    const next=route[0], dx=next.x-s.player.x, dy=next.y-s.player.y;
    await page.keyboard.press(dx===1?'ArrowRight':dx===-1?'ArrowLeft':dy===1?'ArrowDown':'ArrowUp');
    await tick(230);
    if (n%100===0) console.log('WALK',s.floor.index+1,n,s.steps);
  }
  throw new Error('Route budget exceeded');
}
try {
  // Verify that map/pause are genuine pause states, then enable generated audio.
  const before = await state();
  await press('m');
  const mapStart = await state();
  await tick(1200);
  const paused = await state();
  if (paused.elapsed !== mapStart.elapsed || await page.evaluate(()=>window.lanternAtlas.overlay())!=='map-overlay') throw new Error('Map did not pause the run');
  await press('m');
  await page.click('#sound-button');
  for (let floor=0; floor<40; floor++) {
    let s = await state();
    // Exercise click-to-path on a revealed neighboring tile.
    if (floor===0) {
      const neighbor=findPath(s.floor,s.player,{x:5,y:3})[0];
      const p=await page.evaluate(() => window.lanternAtlas.projection());
      await page.mouse.click(p.ox+(neighbor.x-neighbor.y)*p.tw,p.oy+(neighbor.x+neighbor.y+1)*p.th);
      await tick(600);
      report.mousePathWorked=distance((await state()).player,before.player)>0;
    }
    for (const item of s.floor.items.filter(i=>i.type==='relic')) await walk(item);
    s=await state();
    if (floor===0) {
      // A genuinely explored atlas, taken before completing the key objective.
      for (const enemy of s.floor.enemies.slice(0,1)) await walk(enemy);
      await shot('01-lantern-and-hunters');
      await press('m'); await shot('02-living-atlas'); await press('m');
      await walk(s.floor.lever); await press('e');
      await shot('03-turning-wall-and-sun-gate');
    } else { await walk(s.floor.lever); await press('e'); }
    s=await state();
    for (const item of s.floor.items.filter(i=>i.type==='key'&&!i.taken)) await walk(item);
    s=await state();
    for (const seal of s.floor.seals) { await walk(seal); await press('e'); }
    s=await state();
    const neighbor=[{x:s.floor.door.x+1,y:s.floor.door.y},{x:s.floor.door.x-1,y:s.floor.door.y},{x:s.floor.door.x,y:s.floor.door.y+1},{x:s.floor.door.x,y:s.floor.door.y-1}].find(p=>s.floor.grid[p.y]?.[p.x]===0 && findPath(s.floor,s.player,p,q=>distance(q,s.floor.door)!==0).length);
    if (!neighbor) throw new Error('No gate approach');
    await walk(neighbor); await press('e');
    if (!(await state()).floor.gateOpen) throw new Error('Gate did not unlock');
    await walk(s.floor.exit); await press('e');
    s=await state();
    report.floors.push(s.log.at(-1));
    console.log('FLOOR COMPLETE',JSON.stringify(report.floors.at(-1)));
  }
  const final=await state();
  if (final.status!=='complete' || final.log.length!==40 || final.relics.length!==24) throw new Error('Full campaign did not complete');
  report.final={ status: final.status, elapsed: final.elapsed, penalty: final.penalty, steps:final.steps, deaths:final.deaths, totalKeys:final.totalKeys, relics:final.relics, log:final.log };
  await shot('04-expedition-complete');
  await page.click('#again-button'); await tick(300);
  report.ghostLoaded=(await page.locator('#journey-stats').textContent()).includes('RACING');
  if (!report.ghostLoaded) throw new Error('Personal-best ghost did not load');
  report.passed=report.errors.length===0 && report.externalRequests.length===0 && report.failedRequests.length===0;
} catch(error) { report.passed=false; report.failure=error.stack; console.error(error); }
writeFileSync(`${output}/browser-playthrough.json`,JSON.stringify(report,null,2));
await context.close(); await browser.close();
if (!report.passed) process.exitCode=1;
