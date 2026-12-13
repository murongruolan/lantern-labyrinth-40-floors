import { ENEMIES, RELICS, DIRECTIONS, distance, cellKey } from './content.js';
import { generateFloor, findPath, revealLanternFog } from './maze.js';

export class Expedition {
  constructor(notify = () => {}) {
    this.notify = () => {};
    this.reset('LANTERN-001', 'chapter', 0);
    this.status = 'ready';
    this.notify = notify;
  }

  reset(seed, mode = 'chapter', chapter = 0) {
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
    this.log = [];
    this.history = [];
    this.path = [];
    this.effects = { light: 7, map: 0, armor: 1, speed: 1, fire: 1, water: 1, bridge: 1, ice: 1, cooldown: 1, pulse: 0, stun: 1 };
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
    this.invincible = 3;
    revealLanternFog(this.floor, this.player, Math.ceil(this.effects.light + this.effects.map));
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
      if (distance(next, this.floor.door) === 0) this.notify('hint', this.keys >= 2 ? 'Press E to unlock the sun gate.' : 'The sun gate needs both brass keys.');
      this.moveCooldown = 0.08;
      return false;
    }
    this.player.x = next.x;
    this.player.y = next.y;
    this.steps++;
    this.floor.turn++;
    const trap = this.floor.traps.find(p => distance(p, next) === 0);
    const slow = trap?.kind === 'water' ? 1 + 0.6 * this.effects.water : trap?.kind === 'ice' ? 1 + 0.4 * this.effects.ice : 1;
    this.moveCooldown = 0.115 * this.effects.speed * slow;
    this.history.push({ t: this.elapsed, floor: this.floor.index, x: next.x, y: next.y });
    revealLanternFog(this.floor, next, Math.ceil(this.effects.light + this.effects.map));
    this.collectItems();
    if (distance(next, this.floor.exit) === 0) this.notify('hint', 'The stairway is open. Press E to descend.');
    this.notify('step');
    return true;
  }

  collectItems() {
    for (const item of this.floor.items) {
      if (item.taken || distance(item, this.player)) continue;
      item.taken = true;
      if (item.type === 'key') {
        this.keys++;
        this.totalKeys++;
        this.notify('key', `${this.keys}/2 brass keys recovered.`);
      } else if (item.type === 'relic') {
        const relic = RELICS[item.relicId];
        this.relics.push(relic.id);
        if (relic.effect === 'health') { this.maxHealth += relic.value; this.health = Math.min(this.maxHealth, this.health + 35); }
        else if (relic.effect === 'dawn') { this.effects.light += relic.value; this.health = this.maxHealth; }
        else if (['light', 'map', 'pulse'].includes(relic.effect)) this.effects[relic.effect] += relic.value;
        else this.effects[relic.effect] *= relic.value;
        this.notify('relic', `${relic.name}: ${relic.description}`);
      } else {
        this.health = Math.min(this.maxHealth, this.health + (item.type === 'tonic' ? 30 : 12));
        if (item.type === 'spark') this.pulseCooldown = Math.max(0, this.pulseCooldown - 3);
        this.notify('heal', item.type === 'tonic' ? 'A garden tonic restores vitality.' : 'A lost spark rekindles your lantern.');
      }
    }
  }

  interact() {
    if (this.status !== 'playing') return false;
    const f = this.floor;
    const seal = f.seals.find(p => !p.active && distance(p, this.player) <= 1);
    if (seal) { seal.active = true; this.notify('seal', `${f.seals.filter(s => s.active).length}/3 eclipse seals rekindled.`); return true; }
    if (distance(f.lever, this.player) <= 1) {
      if (!f.switchOn) {
        f.switchOn = true;
        if (f.movingWall) {
          f.grid[f.movingWall.y][f.movingWall.x] = 0;
          revealLanternFog(f, f.movingWall, 2);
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
      this.log.push({ floor: f.index + 1, biome: f.biome.short, seconds: this.elapsed + this.penalty - this.floorStart, steps: this.steps - this.floorStartSteps, explored: Math.round(f.seen.size / (f.size * f.size) * 100), relics: this.relics.length, switchOn: f.switchOn });
      if (f.index >= this.lastFloor) {
        this.status = 'complete';
        this.path = [];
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
    const reach = 5 + this.effects.pulse;
    for (const enemy of this.floor.enemies) if (distance(enemy, this.player) <= reach) enemy.stunned = 4 * this.effects.stun;
    revealLanternFog(this.floor, this.player, Math.ceil(this.effects.light + this.effects.map + 3));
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
    this.invincible = 1.8;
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
        const inLine = enemy.x === this.player.x || enemy.y === this.player.y;
        let target = enemy.patrol;
        if (type.rule === 'chase' && d < type.sense) target = this.player;
        if (type.rule === 'line' && d < type.sense && inLine) target = this.player;
        if (type.rule === 'ambush') {
          if (d > type.sense) { enemy.alert = false;continue; }
          target = this.player;
        }
        if (type.rule === 'trail' && d < type.sense) target = this.history[Math.max(0, this.history.length - 5)] || this.player;
        if (type.rule === 'orbit') target = d < 2 ? enemy.home : d < type.sense ? this.player : enemy.patrol;
        enemy.alert = target === this.player || type.rule === 'trail' && d < type.sense;
        if (type.rule === 'flee' && d < type.sense) {
          const escapes = DIRECTIONS.map(([dx, dy]) => ({ x: enemy.x + dx, y: enemy.y + dy })).filter(p => this.canEnter(p));
          escapes.sort((a, b) => distance(b, this.player) - distance(a, this.player));
          if (escapes[0]) Object.assign(enemy, escapes[0]);
        } else {
          if (distance(enemy, enemy.patrol) < 1) enemy.patrol = distance(enemy, enemy.home) ? { ...enemy.home } : { ...f.exit };
          const route = findPath(f, enemy, target, p => this.canEnter(p));
          if (route[0]) Object.assign(enemy, route[0]);
        }
      }
      if (distance(enemy, this.player) === 0) this.damage(type.damage, `${type.name} struck your lantern. Space to repel it.`);
    }
    if (f.index === 39) {
      f.bossPhase = Math.floor(this.elapsed / 5) % 3;
      if (f.bossPhase === 2 && f.seals.some(s => !s.active) && distance(this.player, f.exit) < 6) this.damage(22, 'The Lantern Eater exhales. Break its three seals.');
    }
  }

  update(dt, direction = null) {
    if (this.status !== 'playing') return;
    dt = Math.min(dt, 0.1);
    this.elapsed += dt;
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
    for (const trap of this.floor.traps) {
      if (distance(trap, this.player) || trap.kind === 'ice' || trap.kind === 'water') continue;
      if ((this.elapsed + trap.phase) % 4 < 1.4) this.damage(trap.kind === 'vent' ? 12 * this.effects.fire : 10 * this.effects.bridge, 'The unstable floor burns. Wait for the dark interval.');
    }
  }

  get time() { return this.elapsed + this.penalty; }
  get medal() { const floors = this.log.length || this.lastFloor - this.firstFloor + 1; return this.time < floors * 150 && !this.deaths ? 'GOLD' : this.time < floors * 270 ? 'SILVER' : 'BRONZE'; }
  get exploration() { return Math.round(this.floor.seen.size / this.floor.size ** 2 * 100); }

  snapshot() {
    const { random, seen, visited, ...floor } = this.floor;
    return { version: 1, seed: this.seed, mode: this.mode, firstFloor: this.firstFloor, lastFloor: this.lastFloor, elapsed: this.elapsed, penalty: this.penalty, steps: this.steps, deaths: this.deaths, totalKeys: this.totalKeys, relics: this.relics, log: this.log, history: this.history, effects: this.effects, maxHealth: this.maxHealth, health: this.health, keys: this.keys, floorStart: this.floorStart, floorStartSteps: this.floorStartSteps, player: this.player, status: this.status, floor: { ...floor, seen: [...seen], visited: [...visited] } };
  }

  restore(saved) {
    if (saved.version !== 1 || !saved.floor?.grid || saved.floor.index < 0 || saved.floor.index > 39) return false;
    Object.assign(this, saved);
    this.floor.seen = new Set(saved.floor.seen);
    this.floor.visited = new Set(saved.floor.visited);
    this.path = [];
    this.moveCooldown = 0;
    this.invincible = 3;
    this.pulseCooldown = 0;
    this.pulseVisual = 0;
    this.status = 'playing';
    return true;
  }
}
