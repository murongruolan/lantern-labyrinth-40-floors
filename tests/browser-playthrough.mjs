import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { findPath } from '../game/src/maze.js';
import { mkdirSync, writeFileSync, statSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'out/browser');
const baseURL = process.env.LANTERN_BASE_URL || 'http://127.0.0.1:8080';
mkdirSync(`${output}/screenshots`, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE, headless: true, args: ['--no-proxy-server'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const report = { errors: [], externalRequests: [], failedRequests: [], floors: [], screenshots: [], input: 'Playwright keyboard and mouse only; read-only snapshot used for route planning', clock: 'Playwright simulated browser clock' };
report.gameFiles = readdirSync(resolve(root, 'game'), { recursive: true }).filter(path => statSync(resolve(root, 'game', path)).isFile()).sort().map(path => ({ path: `game/${path.replaceAll('\\', '/')}`, sha256: createHash('sha256').update(readFileSync(resolve(root, 'game', path))).digest('hex') }));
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
  // Let the throttled HUD observe the same AI state as the rendered cover.
  if (name.startsWith('01')) await tick(160);
  const capture = await state();
  const expectedBiome = { '01-lantern-and-hunters': 'EMBERGLASS', '02-living-atlas': 'DROWNED', '03-turning-wall-and-sun-gate': 'AMETHYST', '04-expedition-complete': 'ECLIPSE' }[name];
  if (capture.floor.biome.short !== expectedBiome) throw new Error(`Wrong screenshot biome: ${name}`);
  if (name.startsWith('01')) {
    const visible = capture.floor.enemies.filter(e => capture.floor.seen.includes(key(e)));
    if (visible.length < 3 || !visible.some(e => e.alert && !e.stunned)) return false;
    if (!(await page.locator('#threat-status').textContent()).includes('IN PURSUIT')) return false;
  }
  if (name.startsWith('02') && (capture.floor.seen.length / capture.floor.size ** 2 < .42 || capture.floor.seen.length / capture.floor.size ** 2 > .65)) throw new Error('Atlas needs a genuinely half-charted floor');
  if (name.startsWith('03') && (!capture.floor.switchOn || !capture.floor.items.some(i => i.type === 'key' && !i.taken))) throw new Error('Puzzle shot needs an operated wall and uncollected key');
  const path = `${output}/screenshots/${name}.jpg`;
  await page.screenshot({ path, type: 'jpeg', quality: 88, animations: 'disabled' });
  const bytes = statSync(path).size;
  if (bytes > 262144) throw new Error(`Screenshot exceeds kit cap: ${name}: ${bytes}`);
  const surface = await page.evaluate(() => {
    const id = window.lanternAtlas.overlay();
    return id ? { id, opacity: getComputedStyle(document.getElementById(id)).opacity, background: getComputedStyle(document.querySelector(`#${id} .dialog`)).background, worldFilter: getComputedStyle(document.getElementById('world')).filter } : null;
  });
  if (surface && surface.opacity !== '1') throw new Error('Overlay captured before becoming opaque');
  report.screenshots.push({ name, bytes, surface, state: capture });
  console.log('SHOT', name);
}
async function walk(target) {
  let n = 0;
  while (n++ < 1200) {
    const s = await state();
    if (s.floor.index === 5 && !report.screenshots.some(shot => shot.name === '01-lantern-and-hunters')) {
      const visible = s.floor.enemies.filter(e => s.floor.seen.includes(key(e)));
      if (visible.length >= 3 && visible.some(e => e.alert && !e.stunned)) await shot('01-lantern-and-hunters');
    }
    if (s.floor.index === 10 && !report.screenshots.some(shot => shot.name === '02-living-atlas')) {
      const explored = s.floor.seen.length / s.floor.size ** 2;
      if (explored >= .42 && explored <= .65) {
        await press('m'); await shot('02-living-atlas'); await press('m');
      }
    }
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
    if (floor === 15) {
      await walk(s.floor.lever); await press('e');
      await press('z'); await shot('03-turning-wall-and-sun-gate'); await press('z');
    }
    for (const item of s.floor.items.filter(i=>i.type==='relic')) await walk(item);
    s=await state();
    if (floor !== 15) { await walk(s.floor.lever); await press('e'); }
    if (floor === 5 && !report.screenshots.some(shot => shot.name === '01-lantern-and-hunters')) {
      // Explore through actual input until three hunters have been sighted.
      for (let i = 0; i < 5 && !report.screenshots.some(shot => shot.name === '01-lantern-and-hunters'); i++) {
        s = await state(); await walk(s.floor.enemies[i]);
      }
      if (!report.screenshots.some(shot => shot.name === '01-lantern-and-hunters')) throw new Error('No genuine three-hunter chase captured');
    }
    if (floor === 10 && !report.screenshots.some(shot => shot.name === '02-living-atlas')) throw new Error('Half-explored Drowned atlas was not captured');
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
  if (report.screenshots.length !== 4) throw new Error('Four distinct screenshots required');
  await page.click('#again-button'); await tick(300);
  report.ghostLoaded=(await page.locator('#journey-stats').textContent()).includes('RACING');
  if (!report.ghostLoaded) throw new Error('Personal-best ghost did not load');
  report.passed=report.errors.length===0 && report.externalRequests.length===0 && report.failedRequests.length===0;
} catch(error) { report.passed=false; report.failure=error.stack; console.error(error); }
writeFileSync(`${output}/browser-playthrough.json`,JSON.stringify(report,null,2));
await context.close(); await browser.close();
if (!report.passed) process.exitCode=1;
