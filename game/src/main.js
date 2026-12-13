import { TITLE, SUBTITLE, BIOMES, ENEMIES, RELICS, TRAPS, ACHIEVEMENTS, cellKey, distance } from './content.js';
import { mergeLifetime, achievementBadges } from './progression.js';
import { Expedition } from './expedition.js';
import { IsometricLanternRenderer, drawExploredMap } from './renderer.js';
import { LanternSound } from './sound.js';
import { TOOLS } from './shadow.js';

const $ = id => document.getElementById(id);
const sound = new LanternSound();
const renderer = new IsometricLanternRenderer($('world'));
const held = new Set();
const eventLog = [];
let mode = 'chapter';
let chapter = 0;
let activeOverlay = 'start-panel';
let lastFocus = null;
let toastUntil = 10;
let ghost = null;
let ghostIndex = 0;
let uiClock = 0;
let saveClock = 0;
let lastFrame = performance.now();
let bannerUntil = 0;
let bannerPriority = 0;
let lastPursuit = false;

function showBanner(text, priority = 1) {
  const now = performance.now()/1000;
  if(now<bannerUntil&&priority<bannerPriority)return;
  $('event-banner').querySelector('strong').textContent=text;
  bannerUntil=now+2.8;bannerPriority=priority;
  $('event-banner').classList.add('visible');
}

export const game = new Expedition((event, message) => {
  sound.play(event);
  if (['theft','treasure','wrong','switch','seal','vault','tool'].includes(event)) showBanner(event==='switch'?'WALL LOWERED - NEW ROUTE':message,event==='theft'?3:2);
  if (message) {
    $('toast').textContent = message;
    toastUntil = performance.now() / 1000 + 7;
    if (event !== 'hint') {
      eventLog.unshift(message);
      eventLog.length = Math.min(eventLog.length, 4);
      $('event-log').replaceChildren(...eventLog.map(text => { const p = document.createElement('p');p.textContent = text;return p; }));
    }
  }
  if (event === 'floor') updateFloorUI();
  if (event === 'complete') finishExpedition();
});

function readStorage(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}

function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

function timeText(seconds, tenths = false) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const rest = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${rest}${tenths ? '.' + Math.floor(seconds * 10 % 10) : ''}`;
}

function setOverlay(id) {
  if (activeOverlay) $(activeOverlay).classList.remove('open');
  held.clear();
  if (id) {
    lastFocus = document.activeElement;
    $(id).classList.add('open');
    const focusable = $(id).querySelector('button:not([disabled]),input');
    if (focusable) focusable.focus({ preventScroll: true });
  } else if (lastFocus && lastFocus !== document.body) lastFocus.focus({ preventScroll: true });
  else $('world').focus({ preventScroll: true });
  activeOverlay = id;
  $('app').dataset.overlay = id || '';
}

function updateFloorUI() {
  const f = game.floor;
  document.querySelectorAll('.left-rail,.right-rail').forEach(rail => { rail.scrollTop = 0; });
  document.documentElement.style.setProperty('--accent', f.biome.accent);
  $('app').dataset.biome = f.biome.short.toLowerCase();
  $('chapter-number').textContent = `CHAPTER ${['I','II','III','IV','V','VI','VII','VIII'][f.biome === undefined ? 0 : Math.floor(f.index / 5)]} / VIII`;
  $('biome-name').textContent = f.biome.name;
  $('floor-name').textContent = `${String(f.index + 1).padStart(2, '0')} / 40 - ${f.name}`;
  $('world-subtitle').textContent = `${f.name.toUpperCase()} / FLOOR ${String(f.index + 1).padStart(2, '0')}`;
  $('biome-rule').textContent = f.biome.hazard;
  $('floor-pips').innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${i === f.chapterFloor ? 'current' : i < f.chapterFloor ? 'past' : ''}"></i>`).join('');
  $('seed-label').textContent = `SEED: ${game.seed}`;
  $('biome-strip').innerHTML = BIOMES.map((b, i) => `<div class="biome-node ${i === Math.floor(f.index / 5) ? 'active' : i < Math.floor(f.index / 5) ? 'finished' : ''}"><b>${String(i + 1).padStart(2, '0')}</b><div><span>${b.short}</span><small>FLOORS ${i * 5 + 1}-${i * 5 + 5}</small></div></div>`).join('');
}

function updateHUD() {
  const f = game.floor;
  $('score').textContent = game.score.toLocaleString('en-US');
  $('oil-label').textContent = `${Math.ceil(game.oil)}%`;
  $('oil-fill').style.width = `${game.oil}%`;
  $('oil-panel').classList.toggle('low',game.oil<20);
  $('forgotten-counter').textContent = `${f.forgotten.size} TILES FORGOTTEN`;
  $('forgotten-counter').classList.toggle('stolen',f.forgotten.size>0);
  $('event-banner').classList.toggle('visible',performance.now()/1000<bannerUntil);
  const popup=game.scorePopup;
  $('score-popup').textContent=popup&&popup.until>game.elapsed?popup.text:'';
  for(const tool of TOOLS){const button=$(`tool-${tool.id}`);button.querySelector('b').textContent=tool.id==='chalk'?'UNLIMITED':`x${game.tools[tool.id]}`;button.disabled=game.status!=='playing'||(tool.id!=='chalk'&&game.tools[tool.id]===0);}
  $('timer').textContent = timeText(game.time, true);
  $('steps').textContent = String(game.steps).padStart(4, '0');
  $('keys').textContent = `${game.keys} / 2`;
  $('deaths').textContent = String(game.deaths).padStart(2, '0');
  $('health-label').textContent = `${Math.ceil(game.health)} / ${game.maxHealth}`;
  $('health-fill').style.width = `${game.health / game.maxHealth * 100}%`;
  $('pulse-label').textContent = game.pulseCooldown > 0 ? `${game.pulseCooldown.toFixed(1)}s - recharging` : 'SPACE - repel hunters';
  $('pulse-button').disabled = game.pulseCooldown > 0 || game.status !== 'playing';
  $('explored').textContent = `${game.exploration}% CHARTED`;
  const alerted = f.enemies.filter(e => e.alert && !e.stunned && (f.seen.has(cellKey(e.x, e.y)) || distance(e,game.player)<8));
  if(alerted.length>=3&&!lastPursuit) showBanner(`${alerted.length} HUNTERS IN PURSUIT`,1);
  lastPursuit=alerted.length>=3;
  $('threat-status').textContent = alerted.length ? `${alerted.length} HUNTER${alerted.length > 1 ? 'S' : ''} IN PURSUIT` : `${f.size} x ${f.size} / ${f.biome.short}`;
  $('threat-status').classList.toggle('pursuit', alerted.length > 0);
  $('relic-count').textContent = `${game.relics.length} / 40`;
  $('relic-slots').innerHTML = RELICS.map(relic => `<span class="${game.relics.includes(relic.id) ? 'owned' : ''}" title="${relic.name}: ${relic.description}">${game.relics.includes(relic.id) ? '&#9670;' : '&#183;'}</span>`).join('');
  $('relic-latest').textContent = game.relics.length ? RELICS[game.relics.at(-1)].name : 'Every relic changes the journey.';
  const seals = f.seals.length ? `<li class="${f.seals.every(s => s.active) ? 'done' : ''}">Rekindle ${f.seals.filter(s => s.active).length}/3 seals</li>` : '';
  $('objectives').innerHTML = `<li class="${game.keys >= 2 ? 'done' : ''}">Recover both keys (${game.keys}/2)</li><li class="${f.switchOn ? 'done' : ''}">Turn the wall switch <kbd>E</kbd></li>${seals}<li class="${f.gateOpen ? 'done' : ''}">Unlock the sun gate <kbd>E</kbd></li><li class="${game.status === 'complete' ? 'done' : ''}">Find the exit stairway</li>`;
  $('journey-stats').innerHTML = `<div class="stat-row"><span>${game.mode === 'campaign' ? 'Grand descent' : game.mode === 'daily' ? 'Daily lantern' : 'Chapter expedition'}</span><b>${game.log.length} / ${game.lastFloor - game.firstFloor + 1}</b></div><div class="stat-row"><span>Hunters on this floor</span><b>${f.enemies.length}</b></div><div class="stat-row"><span>Rekindling penalty</span><b>+${game.penalty}s</b></div><div class="stat-row"><span>Speed-run ghost</span><b>${ghost ? 'RACING' : 'First journey'}</b></div>`;
  drawExploredMap($('minimap'), game);
  if (activeOverlay === 'map-overlay') {
    drawExploredMap($('atlas'), game, true);
    $('atlas-explored').textContent = `${f.forgotten.size} TILES FORGOTTEN / ${f.chalk.length} CHALK MARKS / FLOOR ${f.index+1}`;
  }
  $('toast').style.opacity = performance.now() / 1000 < toastUntil ? '1' : '.45';
}

function ghostKey() { return `lantern-ghost-v5:${game.seed}:${game.mode}:${game.firstFloor}`; }

function beginExpedition(race = false) {
  const utcDate = new Date().toISOString().slice(0, 10);
  const seed = race ? game.seed : mode === 'daily' ? `DAILY-${utcDate}` : $('seed-input').value.trim();
  eventLog.length = 0;
  lastPursuit=false;bannerUntil=0;
  game.reset(seed, race ? game.mode : mode, race ? game.firstFloor / 5 : chapter);
  ghost = readStorage(ghostKey());
  ghostIndex = 0;
  sound.unlock();
  setOverlay(null);
  updateFloorUI();
  updateHUD();
  saveGame();
}

function saveGame() {
  saveLifetime();
  if (game.status === 'playing') writeStorage('lantern-save-v5', game.snapshot());
}

function saveLifetime() { writeStorage('lantern-lifetime-v5',mergeLifetime(readStorage('lantern-lifetime-v5'),game)); }

function openStats() {
  saveLifetime();
  const stats = readStorage('lantern-lifetime-v5');
  $('lifetime-stats').innerHTML = [['FLOORS',stats.floors],['STEPS',stats.steps],['RUNS WON',stats.runs],['KEYS',stats.keys],['RELICS',`${stats.relics.length}/40`],['VAULTS',stats.vaults],['BURSTS',stats.bursts],['TIME',timeText(stats.seconds)],['DEATHS',stats.deaths]].map(([label,value])=>`<div><span>${label}</span><b>${value}</b></div>`).join('');
  $('achievement-count').textContent = `${stats.achievements.length} / 30 ACHIEVEMENTS`;
  $('achievement-list').innerHTML = ACHIEVEMENTS.map(a=>`<div class="achievement-badge ${stats.achievements.includes(a.id)?'unlocked':'locked'}">${stats.achievements.includes(a.id)?'&#10023;':'&#183;'} ${a.name}<small>${stats.achievements.includes(a.id)?'UNLOCKED':'LOCKED'}</small></div>`).join('');
  setOverlay('stats-overlay');
}

function finishExpedition() {
  saveLifetime();
  $('finish-badges').innerHTML = achievementBadges(game.achievements,5);
  const previous = readStorage(ghostKey());
  const best = !previous || game.time < previous.time;
  const saved = best ? writeStorage(ghostKey(), { time: game.time, history: game.history }) : true;
  try { localStorage.removeItem('lantern-save-v5'); } catch { /* Private browsing still supports a complete unsaved run. */ }
  $('finish-title').textContent = game.lastFloor === 39 && game.mode === 'campaign' ? 'All forty floors. A thousand lights restored.' : 'The light found its way home.';
  $('finish-context').textContent = game.lastFloor === 39 ? `${game.log.length} FLOORS CLEARED / LANTERN EATER SEALED` : 'EXPEDITION COMPLETE';
  $('medal').textContent = `${game.medal} MEDAL`;
  $('medal').dataset.rank = game.medal.toLowerCase();
  $('finish-stats').innerHTML = [['SCORE', game.score.toLocaleString('en-US')], ['RUN TIME', timeText(game.time, true)], ['STEPS', String(game.steps)], ['RELICS', `${game.relics.length} / 40`], ['KEYS', String(game.totalKeys)], ['DEATHS', String(game.deaths)]].map(([label, value]) => `<div><span>${label}</span><b>${value}</b></div>`).join('');
  $('finish-context').textContent += ` / ${game.metrics.stolen} TILES FORGOTTEN / ${game.metrics.relit} RE-LIT (UNIQUE / RUN)`;
  $('floor-log').innerHTML = `<div class="log-row"><span>FLR</span><span>BIOME / CHARTED</span><span>TIME</span><span>STEPS</span></div>` + game.log.map(row => `<div class="log-row"><b>${String(row.floor).padStart(2, '0')}</b><span>${row.biome} / ${row.explored}%</span><span>${timeText(row.seconds)}</span><span>${row.steps}</span></div>`).join('');
  $('finish-relics').textContent = game.relics.length ? game.relics.map(id => RELICS[id].name).join(' / ') : 'No relics recovered. A lighter pack, a harder journey.';
  $('ghost-summary').textContent = !saved ? 'Storage unavailable. This run remains visible until you leave.' : best ? 'Personal best. Your route is saved locally as a ghost for the next descent.' : `Personal best: ${timeText(previous.time)}. Your earlier ghost still holds the record.`;
  setOverlay('finish-overlay');
  updateHUD();
  $('floor-log').scrollTop = $('floor-log').scrollHeight;
}

function openCodex() {
  $('codex-content').dataset.tools='1 Chalk: unlimited floor marks; 2 Flare: reveal radius 13 and +15 oil; 3 Compass: exit bearing for 8s; 4 Pick: break adjacent cracked wall; 5 Bell: stun hunters within 7 tiles for 6s.';
  $('codex-content').innerHTML = '<h3>20 HUNTERS / LEARN THEIR RHYTHMS</h3>' + ENEMIES.map(enemy => `<div class="codex-entry"><b style="color:${enemy.color}">${enemy.name}</b><p>${enemy.rule.toUpperCase()} - ${enemy.damage} damage - a step every ${enemy.speed}s - senses ${enemy.sense} tiles</p></div>`).join('') + '<h3>40 RELICS / STACK THEIR GIFTS</h3>' + RELICS.map(relic => `<div class="codex-entry ${game.relics.includes(relic.id) ? 'owned' : ''}"><b>${relic.name}</b><p>${relic.description}</p></div>`).join('') + '<h3>16 TRAPS / TWO PER BIOME</h3>'+TRAPS.map(t=>`<div class="codex-entry"><b>${t.name}</b><p>${t.kind.toUpperCase()} / ${t.damage} damage / active 1.4s, quiet 2.6s</p></div>`).join('')+'<h3>HIDDEN VAULTS</h3><p>Look for the fractured gold wall in the northwest chamber. Press E beside it, then step inside for healing and a refreshed burst.</p>';
  setOverlay('codex-overlay');
}

function toCamp() {
  if (game.status === 'playing') saveGame();
  $('resume-button').hidden = !readStorage('lantern-save-v5');
  setOverlay('start-panel');
}

document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
  mode = button.dataset.mode;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('selected', b === button));
  document.querySelectorAll('#chapter-picker button').forEach(b => b.disabled = mode === 'campaign');
  $('seed-input').disabled = mode === 'daily';
}));

$('chapter-picker').replaceChildren(...BIOMES.map((b, index) => {
  const button = document.createElement('button');
  button.textContent = String(index + 1).padStart(2, '0');
  button.title = b.name;
  button.className = index === 0 ? 'selected' : '';
  button.addEventListener('click', () => {
    chapter = index;
    document.querySelectorAll('#chapter-picker button').forEach(el => el.classList.toggle('selected', el === button));
  });
  return button;
}));

$('begin-button').addEventListener('click', () => beginExpedition());
$('again-button').addEventListener('click', () => beginExpedition(true));
$('resume-button').addEventListener('click', () => {
  const saved = readStorage('lantern-save-v5');
  if (saved && game.restore(saved)) { ghost = readStorage(ghostKey());ghostIndex = 0;setOverlay(null);updateFloorUI();updateHUD(); }
});
$('resume-button').hidden = !readStorage('lantern-save-v5');
$('map-button').addEventListener('click', () => { setOverlay('map-overlay');updateHUD(); });
$('codex-button').addEventListener('click', openCodex);
$('stats-button').addEventListener('click', openStats);
$('pause-button').addEventListener('click', () => { if (game.status === 'playing') setOverlay('pause-overlay'); });
$('continue-button').addEventListener('click', () => setOverlay(null));
$('save-button').addEventListener('click', toCamp);
$('new-button').addEventListener('click', toCamp);
$('camp-button').addEventListener('click', toCamp);
$('review-map-button').addEventListener('click', () => { setOverlay('map-overlay');updateHUD(); });
$('pulse-button').addEventListener('click', () => { if (!activeOverlay) game.lanternPulse(); });
$('sound-button').addEventListener('click', () => {
  sound.unlock();sound.enabled = !sound.enabled;
  $('sound-button').textContent = sound.enabled ? 'Sound on' : 'Sound off';
  $('sound-button').setAttribute('aria-pressed', String(sound.enabled));
  sound.play('key');
});
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => setOverlay(game.status === 'complete' ? 'finish-overlay' : game.status === 'ready' ? 'start-panel' : null)));

const keys = { w: [0,-1], ArrowUp: [0,-1], d: [1,0], ArrowRight: [1,0], s: [0,1], ArrowDown: [0,1], a: [-1,0], ArrowLeft: [-1,0] };
addEventListener('keydown', event => {
  if (event.target instanceof HTMLInputElement) return;
  if (event.key === 'Tab' && activeOverlay) {
    const nodes = [...$(activeOverlay).querySelectorAll('button:not([disabled]):not([hidden]),input:not([disabled])')];
    const first = nodes[0], last = nodes.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault();last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault();first.focus(); }
    return;
  }
  if (keys[event.key] || event.code === 'Space') event.preventDefault();
  if (event.repeat && !keys[event.key]) return;
  if (event.key === 'Escape') {
    if (activeOverlay && activeOverlay !== 'start-panel' && activeOverlay !== 'finish-overlay') setOverlay(game.status === 'complete' ? 'finish-overlay' : game.status === 'ready' ? 'start-panel' : null);
    else if (!activeOverlay) setOverlay('pause-overlay');
    return;
  }
  if (event.key.toLowerCase() === 'm' && activeOverlay !== 'start-panel') { setOverlay(activeOverlay === 'map-overlay' ? game.status === 'complete' ? 'finish-overlay' : null : 'map-overlay');updateHUD();return; }
  if (event.key.toLowerCase() === 'j' && activeOverlay !== 'start-panel') { if (activeOverlay === 'codex-overlay') setOverlay(null);else openCodex();return; }
  if (event.key.toLowerCase() === 'l') { if (activeOverlay === 'stats-overlay') setOverlay(game.status==='complete'?'finish-overlay':game.status==='ready'?'start-panel':null);else openStats();return; }
  if (activeOverlay) return;
  if (keys[event.key]) { held.add(event.key);game.path = [];game.move(...keys[event.key]); }
  if (event.key.toLowerCase() === 'e') game.interact();
  if (event.key.toLowerCase() === 'z') renderer.zoom = renderer.zoom === 1 ? 1.65 : 1;
  const tool=TOOLS.find(t=>t.key===event.key);
  if(tool)game.useTool(tool.id);
  if (event.code === 'Space') game.lanternPulse();
});
addEventListener('keyup', event => held.delete(event.key));
addEventListener('blur', () => { held.clear();if (!activeOverlay && game.status === 'playing') setOverlay('pause-overlay'); });
addEventListener('beforeunload', saveGame);
$('world').addEventListener('pointermove', event => renderer.pointer = renderer.tileAt(event.clientX, event.clientY));
$('world').addEventListener('pointerleave', () => renderer.pointer = null);
$('world').addEventListener('click', event => {
  if (activeOverlay) return;
  sound.unlock();
  const target = renderer.tileAt(event.clientX, event.clientY);
  if (!game.routeTo(target)) { $('toast').textContent = 'Choose a connected, revealed floor tile. Explore the dark on foot.';toastUntil = performance.now() / 1000 + 4; }
});
$('atlas').addEventListener('click', event => {
  if (game.status !== 'playing') return;
  const bounds = $('atlas').getBoundingClientRect();
  const scale = $('atlas').width / bounds.width;
  const unit = ($('atlas').width - 28) / game.floor.size;
  const target = { x: Math.floor(((event.clientX - bounds.left) * scale - 14) / unit), y: Math.floor(((event.clientY - bounds.top) * scale - 14) / unit) };
  if (game.routeTo(target)) setOverlay(null);
});

function animationFrame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  if (!activeOverlay) game.update(dt, keys[[...held].at(-1)] || null);
  uiClock += dt;
  saveClock += dt;
  if (uiClock > 0.1) { updateHUD();uiClock = 0; }
  if (saveClock > 5 && !activeOverlay) { saveGame();saveClock = 0; }
  let ghostPosition = null;
  if (ghost?.history?.length && game.status === 'playing') {
    while (ghostIndex < ghost.history.length - 1 && ghost.history[ghostIndex + 1].t <= game.elapsed) ghostIndex++;
    if (ghost.history[ghostIndex].floor === game.floor.index) ghostPosition = ghost.history[ghostIndex];
  }
  renderer.render(game, now / 1000, ghostPosition);
  requestAnimationFrame(animationFrame);
}

$('tool-hotbar').innerHTML=TOOLS.map(t=>`<button id="tool-${t.id}" title="${t.name} / ${t.key}" aria-label="Use ${t.name}, key ${t.key}"><kbd>${t.key}</kbd><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t.icon}"/></svg><span>${t.name}<b></b></span></button>`).join('');
document.querySelector('.map-panel').append($('forgotten-counter'));
for(const tool of TOOLS)$(`tool-${tool.id}`).addEventListener('click',()=>{if(!activeOverlay)game.useTool(tool.id);});
$('game-subtitle').textContent = SUBTITLE;
$('game-subtitle').title = `${TITLE} - ${SUBTITLE}`;
document.title = `${TITLE} - ${SUBTITLE}`;
updateFloorUI();
updateHUD();
requestAnimationFrame(animationFrame);

// Read-only diagnostics for reproducible play-tests; actions remain normal UI inputs.
window.lanternAtlas = { inspect: () => game.snapshot(), projection: () => ({ ox: renderer.ox, oy: renderer.oy, tw: renderer.tw, th: renderer.th }), overlay: () => activeOverlay };
