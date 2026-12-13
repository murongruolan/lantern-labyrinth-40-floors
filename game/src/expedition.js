import { ENEMIES, RELICS, TRAPS, ACHIEVEMENTS, trapActive, FLOORS, DIRECTIONS, distance, cellKey } from './content.js';
import { generateFloor, findPath } from './maze.js';
import { prepareFloor, award, relight, stealLight, useTool } from './shadow.js';

export class Expedition {
  constructor(notify = () => {}) {
    this.notify = () => {};
    this.reset('LANTERN-001', 'chapter', 0);
    this.status = 'ready';
    this.notify = notify;
  }

  reset(seed, mode = 'chapter', chapter = 0) {
    this.runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.seed = String(seed).slice(0, 40) || 'LANTERN-001';
    this.mode = mode;
    this.firstFloor = mode === 'campaign' ? 0 : chapter * 5;
    this.lastFloor = mode === 'campaign' ? 39 : this.firstFloor + 4;
    this.elapsed = 0;
    this.penalty = 0;
    this.steps = 0;
    this.deaths = 0;
    this.totalKeys = 0;
    this.relics = [];
    this.achievements = [];
    this.metrics = { bursts:0, stuns:0, vaults:0, treasures:0, switches:0, seals:0, stolen:0, relit:0, tools:0, oilFlasks:0 };
    this.tools = { flare:2, compass:2, pick:2, bell:2 };
    this.oil = 100;
    this.score = 0;
    this.combo = 0;
    this.lastScoreAt = -100;
    this.scorePopup = null;
    this.compassUntil = 0;
    this.theftVisual = 0;
    this.nextTheftBanner = 0;
    this.wrongTurnUntil = 0;
    this.bossTheftClock = 0;
    this.log = [];
    this.history = [];
    this.path = [];
    this.lastDirection = [1,0];
    this.effects = { light: 7, map: 0, armor: 1, speed: 1, fire: 1, water: 1, bridge: 1, ice: 1, cooldown: 1, pulse: 0, stun: 1, root:1, trap:1, wind:1, spike:1, pulseHeal:0, vaultReach:0, tonic:0, stealth:0, sealHeal:0, grace:0 };
    this.maxHealth = 100;
    this.health = 100;
    this.pulseCooldown = 0;
    this.pulseVisual = 0;
    this.invincible = 0;
    this.moveCooldown = 0;
    this.status = 'playing';
    this.loadFloor(this.firstFloor);
  }

  loadFloor(index) {
    this.floor = generateFloor(this.seed, index);
    this.player = { ...this.floor.start, renderX: this.floor.start.x, renderY: this.floor.start.y };
    this.keys = 0;
    this.floorStart = this.elapsed + this.penalty;
    this.floorStartSteps = this.steps;
    this.path = [];
    this.health = Math.min(this.maxHealth, this.health + 30);
    prepareFloor(this);
    this.invincible = 3;
    relight(this, Math.ceil(this.effects.light + this.effects.map));
    this.history.push({ t: this.elapsed, floor: index, x: this.player.x, y: this.player.y });
    this.notify('floor', this.floor.biome.name);
  }

  canEnter(point, knownOnly = false) {
    if (this.floor.grid[point.y]?.[point.x] !== 0) return false;
    if (distance(point, this.floor.door) === 0 && !this.floor.gateOpen) return false;
    return !knownOnly || this.floor.seen.has(cellKey(point.x, point.y));
  }

  move(dx, dy) {
    if (this.status !== 'playing' || this.moveCooldown > 0 || Math.abs(dx) + Math.abs(dy) !== 1) return false;
    const next = { x: this.player.x + dx, y: this.player.y + dy };
    if (!this.canEnter(next)) {
      if (!this.wrongTurnUntil || this.elapsed >= this.wrongTurnUntil) {
        this.penalty += 3;
        this.wrongTurnUntil = this.elapsed + 2;
        this.notify('wrong', 'WRONG TURN +3.0s');
      }
      if (distance(next, this.floor.door) === 0) this.notify('hint', this.keys >= 2 ? 'Press E to unlock the sun gate.' : 'The sun gate needs both brass keys.');
      this.moveCooldown = 0.08;
      return false;
    }
    this.player.x = next.x;
    this.player.y = next.y;
    this.lastDirection = [dx,dy];
    this.steps++;
    this.oil = Math.max(0, this.oil - 0.45);
    this.floor.trail.push({x:next.x,y:next.y});
    if (this.floor.trail.length > 240) this.floor.trail.shift();
    this.floor.turn++;
    const trap = this.floor.traps.find(p => distance(p, next) === 0);
    const slow = trap?.kind === 'water' ? 1 + 0.6 * this.effects.water : trap?.kind === 'ice' ? 1 + 0.4 * this.effects.ice : 1;
    this.moveCooldown = 0.115 * this.effects.speed * slow;
    this.history.push({ t: this.elapsed, floor: this.floor.index, x: next.x, y: next.y });
    relight(this, this.lightRadius);
    this.collectItems();
    this.checkAchievements();
    if (distance(next, this.floor.exit) === 0) this.notify('hint', 'The stairway is open. Press E to descend.');
    this.notify('step');
    return true;
  }

  collectItems() {
    const vault = this.floor.vault;
    if (vault?.open && !vault.claimed && vault.tiles.some(p=>distance(p,this.player)===0)) {
      vault.claimed = true;
      this.metrics.treasures++;
      this.health = Math.min(this.maxHealth, this.health+40);
      this.pulseCooldown = 0;
      award(this, 500, 'HIDDEN VAULT', false);
      this.notify('treasure', 'HIDDEN VAULT FOUND +500');
    }
    for (const item of this.floor.items) {
      if (item.taken || distance(item, this.player)) continue;
      item.taken = true;
      if (item.type === 'key') {
        this.keys++;
        this.totalKeys++;
        award(this, 150, 'BRASS KEY');
        this.notify('key', `${this.keys}/2 brass keys recovered.`);
      } else if (item.type === 'relic') {
        const relic = RELICS[item.relicId];
        this.relics.push(relic.id);
        award(this, 225, 'RELIC RECOVERED');
        if (relic.effect === 'health') { this.maxHealth += relic.value; this.health = Math.min(this.maxHealth, this.health + 35); }
        else if (relic.effect === 'dawn') { this.effects.light += relic.value; this.health = this.maxHealth; }
        else if (['light', 'map', 'pulse', 'pulseHeal', 'vaultReach', 'tonic', 'stealth', 'sealHeal', 'grace'].includes(relic.effect)) this.effects[relic.effect] += relic.value;
        else this.effects[relic.effect] *= relic.value;
        this.notify('relic', `${relic.name}: ${relic.description}`);
      } else if (item.type === 'oil') {
        this.oil = Math.min(100, this.oil + 45);
        this.metrics.oilFlasks++;
        relight(this, this.lightRadius);
        this.notify('oil', 'OIL FLASK / +45 LANTERN OIL');
      } else {
        this.health = Math.min(this.maxHealth, this.health + (item.type === 'tonic' ? 30+this.effects.tonic : 12));
        if (item.type === 'spark') this.pulseCooldown = Math.max(0, this.pulseCooldown - 3);
        this.notify('heal', item.type === 'tonic' ? 'A garden tonic restores vitality.' : 'A lost spark rekindles your lantern.');
      }
    }
  }

  interact() {
    if (this.status !== 'playing') return false;
    const f = this.floor;
    if (f.vault && !f.vault.open && distance(f.vault.wall,this.player)<=1+this.effects.vaultReach) {
      f.vault.open = true;
      f.grid[f.vault.wall.y][f.vault.wall.x] = 0;
      this.metrics.vaults++;
      relight(this,Math.ceil(this.effects.light+this.effects.map));
      this.checkAchievements();
      this.notify('vault','The cracked wall gives way. A hidden treasure room!');
      return true;
    }
    const seal = f.seals.find(p => !p.active && distance(p, this.player) <= 1);
    if (seal) { seal.active = true; this.metrics.seals++;this.health=Math.min(this.maxHealth,this.health+this.effects.sealHeal);f.boss.sealed=f.seals.every(s=>s.active);this.checkAchievements();this.notify('seal', `${f.seals.filter(s => s.active).length}/3 eclipse seals rekindled.`); return true; }
    if (distance(f.lever, this.player) <= 1) {
      if (!f.switchOn) {
        f.switchOn = true;
        this.metrics.switches++;
        this.checkAchievements();
        if (f.movingWall) {
          f.grid[f.movingWall.y][f.movingWall.x] = 0;
          relight(this, 2, f.movingWall);
        }
        this.notify('switch', 'The turning wall sinks. A new route opens.');
      } else this.notify('hint', 'The shortcut is already open.');
      return true;
    }
    if (distance(f.door, this.player) <= 1 && !f.gateOpen) {
      if (this.keys < 2) { this.notify('hint', 'Find both brass keys before opening this gate.'); return false; }
      if (f.seals.some(p => !p.active)) { this.notify('hint', 'Rekindle all three seals to break the eclipse.'); return false; }
      f.gateOpen = true;
      this.notify('gate', 'Sun gate unlocked. The stairway awaits.');
      return true;
    }
    if (distance(f.exit, this.player) === 0 && f.gateOpen) {
      const seconds = this.time - this.floorStart;
      award(this, 300 + Math.max(0, Math.floor(180 - seconds)) * 5, 'FLOOR CLEARED', false);
      this.log.push({ floor: f.index + 1, biome: f.biome.short, seconds: this.elapsed + this.penalty - this.floorStart, steps: this.steps - this.floorStartSteps, explored: Math.round(f.seen.size / (f.size * f.size) * 100), relics: this.relics.length, switchOn: f.switchOn });
      if (f.index >= this.lastFloor) {
        this.status = 'complete';
        this.path = [];
        this.checkAchievements();
        this.notify('complete', 'Every lantern you carried has become a star.');
      } else this.loadFloor(f.index + 1);
      return true;
    }
    this.notify('hint', 'E works beside a switch, a gate, a seal, or on the exit.');
    return false;
  }

  lanternPulse() {
    if (this.status !== 'playing' || this.pulseCooldown > 0) return false;
    this.pulseCooldown = 8 * this.effects.cooldown;
    this.pulseVisual = 1;
    this.metrics.bursts++;
    this.health = Math.min(this.maxHealth,this.health+this.effects.pulseHeal);
    const reach = 5 + this.effects.pulse;
    for (const enemy of this.floor.enemies) if (distance(enemy, this.player) <= reach) { enemy.stunned = 4 * this.effects.stun;this.metrics.stuns++; }
    this.checkAchievements();
    relight(this, Math.ceil(this.effects.light + this.effects.map + 3));
    this.notify('pulse', 'Lantern burst: nearby hunters are stunned.');
    return true;
  }

  routeTo(target) {
    if (this.status !== 'playing' || !this.canEnter(target, true)) return false;
    this.path = findPath(this.floor, this.player, target, p => this.canEnter(p, true));
    return this.path.length > 0;
  }

  damage(amount, reason) {
    if (this.invincible > 0) return;
    this.health = Math.max(0, this.health - amount * this.effects.armor);
    this.invincible = 1.8+this.effects.grace;
    this.notify('hurt', reason);
    if (this.health <= 0) {
      this.deaths++;
      this.penalty += 15;
      this.health = this.maxHealth;
      this.player.x = this.floor.start.x;
      this.player.y = this.floor.start.y;
      this.path = [];
      this.invincible = 5;
      this.notify('death', 'Rekindled at the entrance. +15 seconds; keys and relics kept.');
    }
  }

  updateEnemies(dt) {
    const f = this.floor;
    for (const enemy of f.enemies) {
      enemy.stunned = Math.max(0, enemy.stunned - dt);
      if (enemy.stunned) continue;
      const type = ENEMIES[enemy.type];
      enemy.clock += dt;
      if (enemy.clock >= type.speed) {
        enemy.clock = 0;
        const d = distance(enemy, this.player);
        const sense = Math.max(2,type.sense-this.effects.stealth);
        const inLine = enemy.x === this.player.x || enemy.y === this.player.y;
        let target = enemy.patrol;
        if (type.rule === 'chase' && d < sense) target = this.player;
        if (type.rule === 'line' && d < sense && inLine) target = this.player;
        if (type.rule === 'ambush') {
          if (d > sense) { enemy.alert = false;continue; }
          target = this.player;
        }
        if (type.rule === 'trail' && d < type.sense) target = this.history[Math.max(0, this.history.length - 5)] || this.player;
        if (type.rule === 'orbit') target = d < 2 ? enemy.home : d < type.sense ? this.player : enemy.patrol;
        if (type.rule === 'charge' && d<sense) { target=this.player;enemy.clock=type.speed*.55; }
        if (type.rule === 'beam' && inLine && d<sense) { this.damage(type.damage,'Prism Eye fires down the corridor.');target=this.player; }
        if (type.rule === 'clockwork') target = Math.floor(this.elapsed/3)%2 ? this.player : enemy.home;
        if (type.rule === 'stalk') target = d>2 && d<sense ? this.player : enemy.home;
        if (type.rule === 'relentless') target = this.player;
        if (type.rule === 'teleport' && d<sense) {
          const landing=DIRECTIONS.map(([dx,dy])=>({x:this.player.x+dx*2,y:this.player.y+dy*2})).find(p=>this.canEnter(p)&&!f.enemies.some(e=>e!==enemy&&distance(e,p)===0));
          if (landing) Object.assign(enemy,landing);
          target=this.player;
        }
        if (type.rule === 'light-eater' && d<sense) { target=this.player;this.pulseCooldown=Math.min(10,this.pulseCooldown+1); }
        if (type.rule === 'splitter' && d<sense) {
          target=this.player;
          if (!enemy.split && f.enemies.length<24) { enemy.split=true;f.enemies.push({...enemy,home:{...enemy.home},patrol:{...enemy.patrol},small:true,clock:0,stunned:2}); }
        }
        if (type.rule === 'intercept' && d<sense) { const [dx,dy]=this.lastDirection||[1,0];const ahead={x:this.player.x+dx*2,y:this.player.y+dy*2};target=this.canEnter(ahead)?ahead:this.player; }
        if (type.rule === 'guard') target = distance(this.player,enemy.home)<sense ? this.player : enemy.home;
        if (type.rule === 'mirror') { const mirrored={x:f.size-1-this.player.x,y:this.player.y};target=this.canEnter(mirrored)?mirrored:enemy.patrol; }
        if (type.rule === 'summon' && d<sense) { target=this.player;for(const ally of f.enemies) if(ally!==enemy&&distance(ally,enemy)<6) {ally.patrol={...this.player};ally.clock+=.3;} }
        if (type.rule === 'mimic') { if(d>=sense) {enemy.alert=false;continue;}target=this.player;enemy.awake=true; }
        enemy.alert = target === this.player || ['trail','intercept','stalk','summon'].includes(type.rule) && d < sense;
        if (type.rule === 'flee' && d < type.sense) {
          const escapes = DIRECTIONS.map(([dx, dy]) => ({ x: enemy.x + dx, y: enemy.y + dy })).filter(p => this.canEnter(p));
          escapes.sort((a, b) => distance(b, this.player) - distance(a, this.player));
          if (escapes[0]) Object.assign(enemy, escapes[0]);
        } else {
          if (distance(enemy, enemy.patrol) < 1) enemy.patrol = distance(enemy, enemy.home) ? { ...enemy.home } : { ...f.exit };
          const route = findPath(f, enemy, target, p => this.canEnter(p)&&!f.enemies.some(e=>e!==enemy&&distance(e,p)===0));
          if (route[0]) Object.assign(enemy, route[0]);
        }
      }
      if (distance(enemy, this.player) === 0) this.damage(type.damage, `${type.name} struck your lantern. Space to repel it.`);
      if (type.name === 'Light Eater' && !enemy.stunned) stealLight(this, enemy, 3);
    }
    if (f.index === 39) {
      this.bossTheftClock += dt;
      if (this.bossTheftClock >= 2.5 && !f.boss.sealed) {
        this.bossTheftClock = 0;
        stealLight(this, f.boss, 7, true);
        this.oil = Math.max(0, this.oil - 4);
      }
      f.bossPhase = Math.floor(this.elapsed / 5) % 3;
      if (f.bossPhase === 2 && f.seals.some(s => !s.active) && distance(this.player, f.boss) < 7) this.damage(22, 'The Lantern Eater exhales. Break its three seals.');
    }
  }

  update(dt, direction = null) {
    if (this.status !== 'playing') return;
    dt = Math.min(dt, 0.1);
    this.elapsed += dt;
    this.theftVisual = Math.max(0, this.theftVisual - dt * .35);
    this.invincible = Math.max(0, this.invincible - dt);
    this.moveCooldown = Math.max(0, this.moveCooldown - dt);
    this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    this.pulseVisual = Math.max(0, this.pulseVisual - dt * 1.3);
    if (direction) { this.path = []; this.move(...direction); }
    else if (this.path.length && this.moveCooldown <= 0) {
      const next = this.path.shift();
      if (!this.move(next.x - this.player.x, next.y - this.player.y)) this.path = [];
    }
    const blend = 1 - Math.exp(-dt * 22);
    this.player.renderX += (this.player.x - this.player.renderX) * blend;
    this.player.renderY += (this.player.y - this.player.renderY) * blend;
    this.updateEnemies(dt);
    for (const trap of this.floor.traps) this.applyTrap(trap);
    this.checkAchievements();
  }

  applyTrap(trap) {
    if (distance(trap,this.player) || !trapActive(trap,this.elapsed)) return;
    const spec=TRAPS.find(t=>t.kind===trap.kind);
    if (spec.damage) this.damage(spec.damage*(spec.resistance==='trap'?1:this.effects[spec.resistance])*this.effects.trap, `${spec.name}: wait for the dark interval.`);
    if (trap.kind==='root') this.moveCooldown=Math.max(this.moveCooldown,.45*this.effects.root);
    if (trap.kind==='drain') this.pulseCooldown=Math.min(10,this.pulseCooldown+.15);
    if (trap.kind==='echo') for(const e of this.floor.enemies) e.patrol={...this.player};
    if (trap.kind==='ice' || trap.kind==='wind' || trap.kind==='whirlpool') {
      if (this.elapsed-(trap.lastPush??-10)<.65*this.effects.wind) return;
      trap.lastPush=this.elapsed;
      const [dx,dy]=trap.kind==='ice' ? this.lastDirection||[1,0] : trap.kind==='wind' ? [1,0] : [0,1];
      const next={x:this.player.x+dx,y:this.player.y+dy};
      if (this.canEnter(next)) {this.player.x=next.x;this.player.y=next.y;this.path=[];this.collectItems();relight(this,Math.ceil(this.effects.light+this.effects.map));}
    }
  }

  checkAchievements() {
    for(const a of ACHIEVEMENTS) if(!this.achievements.includes(a.id)&&a.test(this)) {this.achievements.push(a.id);this.notify('achievement',`Achievement: ${a.name}`);}
  }

  get time() { return this.elapsed + this.penalty; }
  get lightRadius() { return Math.ceil((this.effects.light + this.effects.map) * (this.oil > 0 ? 1 : .45)); }
  useTool(id) { return useTool(this, id); }
  get medal() { const floors = this.log.length || this.lastFloor - this.firstFloor + 1; return this.time < floors * 150 && !this.deaths ? 'GOLD' : this.time < floors * 270 ? 'SILVER' : 'BRONZE'; }
  get exploration() { return Math.round(this.floor.seen.size / this.floor.size ** 2 * 100); }

  snapshot() {
    const { random, seen, visited, forgotten, stolenTiles, relitTiles, ...floor } = this.floor;
    floor.forgotten = [...forgotten];
    floor.stolenTiles = [...stolenTiles];
    floor.relitTiles = [...relitTiles];
    floor.v4 = Object.fromEntries(['tools','oil','score','combo','lastScoreAt','scorePopup','compassUntil','theftVisual','theftSource','nextTheftBanner','bossTheftClock','wrongTurnUntil'].map(k => [k,this[k]]));
    floor.runId = this.runId;
    return { version: 2, ...floor.v4, pulseVisual:this.pulseVisual, pulseCooldown:this.pulseCooldown, metrics:this.metrics, achievements:this.achievements, lastDirection:this.lastDirection, seed: this.seed, mode: this.mode, firstFloor: this.firstFloor, lastFloor: this.lastFloor, elapsed: this.elapsed, penalty: this.penalty, steps: this.steps, deaths: this.deaths, totalKeys: this.totalKeys, relics: this.relics, log: this.log, history: this.history, effects: this.effects, maxHealth: this.maxHealth, health: this.health, keys: this.keys, floorStart: this.floorStart, floorStartSteps: this.floorStartSteps, player: this.player, status: this.status, floor: { ...floor, seen: [...seen], visited: [...visited] } };
  }

  restore(saved) {
    if (saved.version !== 2 || !saved.floor?.grid || saved.floor.index < 0 || saved.floor.index > 39) return false;
    Object.assign(this, saved);
    Object.assign(this, saved.floor.v4 || {});
    this.runId = saved.floor.runId;
    this.floor.seen = new Set(saved.floor.seen);
    this.floor.visited = new Set(saved.floor.visited);
    this.floor.forgotten = new Set(saved.floor.forgotten || []);
    this.floor.stolenTiles = new Set(saved.floor.stolenTiles || []);
    this.floor.relitTiles = new Set(saved.floor.relitTiles || []);
    this.floor.name = FLOORS[this.floor.index].name;
    this.path = [];
    this.moveCooldown = 0;
    this.invincible = 3;
    this.pulseCooldown = 0;
    this.pulseVisual = 0;
    this.status = 'playing';
    return true;
  }
}
