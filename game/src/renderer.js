import { distance, cellKey } from './content.js';
import { drawHunter, hunterMarkers, drawTrap, drawBoss, drawVault, wallOcclusion } from './v3-render.js';

function polygon(ctx, points, fill, stroke = null) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.65; ctx.stroke(); }
}

export class IsometricLanternRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = 1280;
    this.height = 800;
    this.zoom = 1.65;
    this.pointer = null;
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    if (this.canvas.width !== this.width * ratio || this.canvas.height !== this.height * ratio) {
      this.canvas.width = this.width * ratio;
      this.canvas.height = this.height * ratio;
    }
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  projection(floor) {
    const availableWidth = this.width - 435;
    const availableHeight = this.height - 293;
    this.tw = Math.min(availableWidth / (floor.size + 1) / 2, availableHeight / (floor.size + 1) / 1.12) * this.zoom;
    this.th = this.tw * 0.53;
    this.ox = this.width / 2 - 8;
    this.oy = 181 + Math.max(0, availableHeight - floor.size * this.th * 2) * 0.27;
  }

  point(x, y, z = 0) { return [this.ox + (x - y) * this.tw, this.oy + (x + y) * this.th - z]; }
  tileAt(clientX, clientY) {
    const x = (clientX - this.ox) / this.tw;
    const y = (clientY - this.oy) / this.th;
    return { x: Math.floor((y + x) / 2), y: Math.floor((y - x) / 2) };
  }

  diamond(x, y, height, fill, stroke) {
    polygon(this.ctx, [this.point(x, y, height), this.point(x + 1, y, height), this.point(x + 1, y + 1, height), this.point(x, y + 1, height)], fill, stroke);
  }

  block(x, y, height, top, left, right) {
    const p = (a, b, z) => this.point(a, b, z);
    polygon(this.ctx, [p(x, y + 1, 0), p(x + 1, y + 1, 0), p(x + 1, y + 1, height), p(x, y + 1, height)], left);
    polygon(this.ctx, [p(x + 1, y, 0), p(x + 1, y + 1, 0), p(x + 1, y + 1, height), p(x + 1, y, height)], right);
    this.diamond(x, y, height, top, '#acc1aa22');
  }

  glow(x, y, radius, color, alpha = 1) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha *= alpha;
    const g = ctx.createRadialGradient(x, y, 1, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  drawBackground(time, biome) {
    const c = this.ctx;
    c.fillStyle = '#101b20';
    c.fillRect(0, 0, this.width, this.height);
    const g = c.createRadialGradient(this.width / 2, this.height / 2, 20, this.width / 2, this.height / 2, this.width / 2);
    g.addColorStop(0, biome.side);
    g.addColorStop(0.65, biome.floor + '66');
    g.addColorStop(1, '#101b20');
    c.fillStyle = g;
    c.fillRect(206, 97, this.width - 430, this.height - 198);
    c.strokeStyle = biome.accent + '19';
    c.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.ellipse(this.width / 2, this.height * 0.58, 100 + i * 53, 45 + i * 21, 0, 0, Math.PI * 2);
      c.stroke();
    }
    for (let i = 0; i < 95; i++) {
      const x = 220 + (i * 137.73 % Math.max(1, this.width - 455));
      const y = 140 + ((i * 67.31 - time * (2 + i % 3)) % Math.max(1, this.height - 280) + this.height - 280) % (this.height - 280);
      c.globalAlpha = 0.12 + (i % 5) * 0.035;
      c.fillStyle = biome.accent;
      c.fillRect(x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2);
    }
    c.globalAlpha = 1;
  }

  drawIsland(f) {
    const c = this.ctx;
    const p = (x, y, z) => this.point(x, y, z);
    const n = f.size;
    c.save();
    c.shadowColor = '#00000088';
    c.shadowBlur = 35;
    c.shadowOffsetY = 25;
    polygon(c, [p(-0.5, -0.5, -3), p(n + 0.5, -0.5, -3), p(n + 0.5, n + 0.5, -3), p(-0.5, n + 0.5, -3)], '#1a2827');
    c.restore();
    polygon(c, [p(-0.5, n + 0.5, -3), p(n + 0.5, n + 0.5, -3), p(n + 0.5, n + 0.5, -28), p(-0.5, n + 0.5, -28)], f.biome.side, f.biome.accent);
    polygon(c, [p(n + 0.5, -0.5, -3), p(n + 0.5, n + 0.5, -3), p(n + 0.5, n + 0.5, -28), p(n + 0.5, -0.5, -28)], f.biome.floor, f.biome.accent);
    for (let i = 1; i < n; i += 2) {
      const [x, y] = p(i, n + 0.5, -28);
      polygon(c, [[x - 6, y], [x + 4, y], [x + 1, y + 9 + i % 4 * 3]], '#243935');
      const [rx, ry] = p(n + 0.5, i, -28);
      polygon(c, [[rx - 5, ry], [rx + 3, ry], [rx - 2, ry + 12 + i % 3 * 4]], '#172a2b');
    }
  }

  drawWall(f, x, y, brightness, time) {
    const c = this.ctx;
    const boundary = x === 0 || y === 0 || x === f.size - 1 || y === f.size - 1;
    const tower = boundary && (x + y) % 5 === 0;
    const height = tower ? this.tw * 1.8 : this.tw * (boundary ? 1.05 : 0.88);
    c.globalAlpha = brightness;
    this.block(x + 0.025, y + 0.025, height, f.biome.wall, f.biome.side, f.biome.floor);
    if ((x * 13 + y * 7) % 4 === 0) {
      const [px, py] = this.point(x + 0.4, y + 0.5, height + 1);
      c.fillStyle = f.biome.accent;
      c.globalAlpha = brightness * 0.35;
      c.fillRect(px - 3, py - 1, 5, 2);
      c.fillRect(px + 2, py + 1, 3, 1);
    }
    if (tower) {
      this.block(x + 0.18, y + 0.18, height + 3, f.biome.wall, f.biome.side, f.biome.floor);
      const [px, py] = this.point(x + 0.65, y + 0.65, height);
      c.fillStyle = '#cfc19b';
      c.fillRect(px - 1, py - 2, 2, 4);
    }
    if (f.movingWall && x === f.movingWall.x && y === f.movingWall.y) {
      this.diamond(x, y, height + 1, '#a7975b', '#efcf83');
      const [px, py] = this.point(x + 0.5, y + 0.5, height + 3);
      c.fillStyle = '#f3d995';
      c.font = '10px Georgia';
      c.textAlign = 'center';
      c.fillText('III', px, py);
    }
    c.globalAlpha = 1;
  }

  drawLantern(x, y, time, small = false) {
    const c = this.ctx;
    const [px, py] = this.point(x + 0.5, y + 0.5);
    const height = small ? 9 : 20;
    this.glow(px, py - height, small ? 34 : 58, '#ffbb6888');
    this.glow(px, py - height, small ? 10 : 17, '#fff3b8c0');
    c.strokeStyle = '#7c7760';
    c.lineWidth = small ? 1 : 2;
    c.beginPath();c.moveTo(px, py);c.lineTo(px, py - height - 5);c.stroke();
    c.fillStyle = '#9c8860';c.fillRect(px - 3, py - height - 5, 6, 10);
    c.fillStyle = '#f4d698';c.fillRect(px - 2, py - height - 3, 4, 6);
    c.fillStyle = '#fff0c0';c.fillRect(px - 1, py - height - 2 - Math.sin(time * 7 + x) * 0.7, 2, 4);
  }

  drawKey(item, time) {
    const c = this.ctx;
    const [px, py] = this.point(item.x + 0.5, item.y + 0.5, 10 + Math.sin(time * 2 + item.x) * 2);
    this.glow(px, py, 28, '#e7c97944');
    c.strokeStyle = '#edcc83';c.lineWidth = 2;
    c.beginPath();c.arc(px - 3, py - 3, 3, 0, Math.PI * 2);c.moveTo(px, py);c.lineTo(px + 6, py + 6);c.lineTo(px + 8, py + 4);c.moveTo(px + 3, py + 3);c.lineTo(px + 5, py + 1);c.stroke();
  }

  drawRelic(item, time) {
    const c = this.ctx;
    const [px, py] = this.point(item.x + 0.5, item.y + 0.5, 10 + Math.sin(time * 2) * 2);
    this.glow(px, py, 29, '#b9d5c752');
    polygon(c, [[px, py - 9], [px + 7, py], [px, py + 6], [px - 7, py]], '#c8dbc0', '#e9e9bb');
    polygon(c, [[px, py - 9], [px, py + 6], [px - 7, py]], '#6c9b94');
  }

  drawEnemy(enemy,time,player,marker) { drawHunter.call(this,enemy,time,player,marker); }

  drawGate(f, time) {
    const c = this.ctx;
    const { x, y } = f.door;
    this.diamond(x, y, 1, '#a48b49', '#efd999');
    const [px, py] = this.point(x + 0.5, y + 0.5);
    const height = f.gateOpen ? 5 : 26;
    this.glow(px, py - 15, 45, '#d2b97744');
    c.strokeStyle = '#d8be7a';c.lineWidth = 3;
    c.beginPath();c.moveTo(px - 12, py + 1);c.lineTo(px - 12, py - 20);c.quadraticCurveTo(px, py - 37, px + 12, py - 20);c.lineTo(px + 12, py + 1);c.stroke();
    if (!f.gateOpen) {
      c.lineWidth = 1;
      for (let i = -2; i <= 2; i++) { c.beginPath();c.moveTo(px + i * 4, py - height + Math.abs(i) * 3);c.lineTo(px + i * 4, py);c.stroke(); }
      c.fillStyle = '#eee0aa';c.fillRect(px - 3, py - 15, 6, 7);
    }
    const [ex, ey] = this.point(f.exit.x + 0.5, f.exit.y + 0.5, 2);
    this.glow(ex, ey - 12, f.gateOpen ? 88 : 57, '#ffcf7b88');
    c.save();
    const beam = c.createLinearGradient(ex, ey - 90, ex, ey);
    beam.addColorStop(0, '#ffe49b00');beam.addColorStop(1, '#ffe49b77');
    polygon(c, [[ex - 22, ey - 90], [ex + 22, ey - 90], [ex + 7, ey], [ex - 7, ey]], beam);
    c.restore();
    c.strokeStyle = '#e6d49b';c.lineWidth = 1;
    for (let i = 0; i < 4; i++) { c.beginPath();c.ellipse(ex, ey - i * 3, 11 - i, 5 - i * 0.5, 0, 0, Math.PI * 2);c.stroke(); }
    c.font = 'bold 11px Arial';c.textAlign = 'center';c.fillStyle = '#fff0c0';
    c.fillText(f.gateOpen ? 'EXIT / E' : 'LOCKED EXIT / 2 KEYS', ex, ey - 43);
    c.beginPath();c.moveTo(ex, ey - 38);c.lineTo(ex, ey - 26);c.stroke();
  }

  drawLever(f) {
    const c = this.ctx;
    this.block(f.lever.x + 0.15, f.lever.y + 0.15, 5, '#8b997c', '#526153', '#394c47');
    const [x, y] = this.point(f.lever.x + 0.5, f.lever.y + 0.5, 6);
    c.strokeStyle = '#d6bd83';c.lineWidth = 3;c.beginPath();c.moveTo(x, y);c.lineTo(x + (f.switchOn ? 5 : -5), y - 13);c.stroke();
    c.fillStyle = f.switchOn ? '#b7d7ac' : '#e8c583';c.beginPath();c.arc(x + (f.switchOn ? 5 : -5), y - 13, 3, 0, Math.PI * 2);c.fill();
  }

  drawPlayer(game, time, ghost = null) {
    const c = this.ctx;
    const player = ghost || game.player;
    const [x, y] = this.point((player.renderX ?? player.x) + 0.5, (player.renderY ?? player.y) + 0.5);
    c.save();c.translate(x,y);c.scale(1.85,1.85);c.translate(-x,-y);
    if (ghost) c.globalAlpha = 0.35;
    c.fillStyle = '#070f13aa';c.beginPath();c.ellipse(x, y + 2, 9, 4, 0, 0, Math.PI * 2);c.fill();
    polygon(c, [[x - 6, y - 3], [x - 4, y - 16], [x + 3, y - 17], [x + 7, y - 2], [x + 1, y + 2]], ghost ? '#9fd8e3' : '#e2c48b', '#f3ddad');
    polygon(c, [[x - 4, y - 16], [x - 7, y - 4], [x, y - 1], [x + 1, y - 17]], ghost ? '#83c2d0' : '#7d6748');
    c.fillStyle = '#d1b27e';c.beginPath();c.arc(x, y - 21, 5, 0, Math.PI * 2);c.fill();
    c.fillStyle = '#344640';c.beginPath();c.ellipse(x, y - 22, 6, 4, 0, 0, Math.PI * 2);c.fill();
    if (!ghost) {
      this.glow(x + 10, y - 11, game.oil>0?100:35, '#ffcd8188');
      this.glow(x + 10, y - 11, 24, '#fff4c8bb');
      c.strokeStyle = '#d2c8a2';c.lineWidth = 1;c.beginPath();c.moveTo(x + 3, y - 14);c.lineTo(x + 10, y - 11);c.stroke();
      c.fillStyle = '#fff0bd';c.fillRect(x + 8, y - 12, 5, 7);
      c.font = 'bold 10px Arial';c.fillStyle = '#fff5d7';c.textAlign = 'center';c.fillText('YOU', x, y - 36);
      if (game.pulseVisual) {
        this.glow(x,y-8,95,'#ffec9a66',game.pulseVisual);
        c.save();c.strokeStyle='#fff0a5';c.globalAlpha=game.pulseVisual;c.lineWidth=3;
        const radius=45+(1-game.pulseVisual)*100;
        c.beginPath();c.ellipse(x,y,radius,radius*.53,0,0,Math.PI*2);c.stroke();
        c.strokeStyle='#a8ecff';c.lineWidth=1.5;c.beginPath();c.ellipse(x,y,radius+12,(radius+12)*.53,0,0,Math.PI*2);c.stroke();
        for(let i=0;i<12;i++){const a=i*Math.PI/6;c.fillStyle='#fff7d8';c.fillRect(x+Math.cos(a)*radius-2,y+Math.sin(a)*radius*.53-2,4,4);}
        c.restore();
        c.strokeStyle = '#e5d492';c.globalAlpha = game.pulseVisual * 0.7;c.lineWidth = 2;c.beginPath();c.ellipse(x, y, (1 - game.pulseVisual) * this.tw * 10, (1 - game.pulseVisual) * this.th * 10, 0, 0, Math.PI * 2);c.stroke();
      }
    }
    c.globalAlpha = 1;
    c.restore();
  }

  render(game, time, ghost = null) {
    this.resize();
    const f = game.floor;
    this.projection(f);
    if (this.zoom > 1) {
      const [px, py] = this.point(game.player.renderX + .5, game.player.renderY + .5);
      this.ox += this.width / 2 - px;
      this.oy += this.height * .51 - py;
    }
    time = this.reducedMotion ? 0 : time;
    this.drawBackground(time, f.biome);
    const c = this.ctx;
    c.save();c.beginPath();c.rect(218, 118, this.width - 451, this.height - 260);c.clip();
    this.drawIsland(f);
    const pathKeys = new Set(game.path.map(p => cellKey(p.x, p.y)));
    for (let sum = 0; sum <= (f.size - 1) * 2; sum++) {
      for (let x = Math.max(0, sum - f.size + 1); x < f.size && x <= sum; x++) {
        const y = sum - x;
        const key = cellKey(x, y);
        const seen = f.seen.has(key);
        const d = Math.hypot(x - game.player.x, y - game.player.y);
        const light = Math.max(0, 1 - d / (game.lightRadius + 5));
        const brightness = seen ? 0.83 + light * 0.17 : 0.53;
        c.globalAlpha = brightness;
        this.diamond(x, y, 0, f.biome.floor, '#b6b79719');
        if (f.visited.has(key) && seen) this.diamond(x + 0.2, y + 0.2, 0.5, '#efbf5155');
        if (f.grid[y][x]) this.drawWall(f, x, y, brightness, time);
        else {
          if(seen && d<game.effects.light+5) { const shade=wallOcclusion.call(this,f,game.player,x,y);if(shade)this.diamond(x,y,.2,`rgba(3,12,26,${shade*.42})`); }
          if (light > 0.1) this.diamond(x, y, 0.5, '#c6aa48' + Math.floor(light * 27).toString(16).padStart(2, '0'));
          if (pathKeys.has(key)) this.diamond(x + 0.36, y + 0.36, 1, '#e6d7a3');
          const trap = f.traps.find(t => t.x === x && t.y === y);
          if (trap) drawTrap.call(this,trap,game.elapsed,time);
          c.globalAlpha = seen ? 1 : 0.5;
          const lamp = f.lanterns.find(t => t.x === x && t.y === y);
          if (lamp) this.drawLantern(x, y, time);
          if ((x * 7 + y * 3) % 31 === 0 && distance({ x, y }, game.player) > 1) {
            const [px, py] = this.point(x + 0.5, y + 0.5);
            c.strokeStyle = f.biome.accent;c.lineWidth = 1;
            c.beginPath();c.moveTo(px, py);c.lineTo(px, py - 9);c.lineTo(px - 4, py - 5);c.moveTo(px, py - 3);c.lineTo(px + 4, py - 7);c.stroke();
          }
          if (x === f.lever.x && y === f.lever.y) this.drawLever(f);
          if (x === f.door.x && y === f.door.y) this.drawGate(f, time);
          const seal = f.seals.find(s => s.x === x && s.y === y);
          if (seal) { this.diamond(x + 0.1, y + 0.1, 2, seal.active ? '#dccb87' : '#684d61', '#dac594');this.drawLantern(x, y, time, true); }
          if (seen) {
            for (const item of f.items.filter(i => !i.taken && i.x === x && i.y === y)) {
              if (item.type === 'key') this.drawKey(item, time);
              else if (item.type === 'relic') this.drawRelic(item, time);
              else if(item.type==='oil') {
                const [px,py]=this.point(x+.5,y+.5,2);this.glow(px,py-6,20,'#f5ca7166');
                c.fillStyle='#9eced0';c.fillRect(px-4,py-12,8,12);c.fillStyle='#f5cd72';c.fillRect(px-3,py-5,6,4);c.fillStyle='#e4c99a';c.fillRect(px-2,py-15,4,4);
              } else this.drawLantern(x, y, time, true);
            }
          }
          if (ghost && ghost.x === x && ghost.y === y) this.drawPlayer(game, time, ghost);
        }
        c.globalAlpha = 1;
      }
    }
    // Floor-bound motes and emissive silhouettes stay readable above tall walls.
    this.drawShadow(game,time);
    this.drawTrail(game);
    this.drawAtmosphere(f, time);
    const visibleHunters = f.enemies.filter(enemy => f.seen.has(cellKey(enemy.x, enemy.y)) || distance(enemy,game.player)<8);
    const markers = hunterMarkers(this.point.bind(this), visibleHunters, game.player);
    visibleHunters.forEach((enemy,i) => this.drawEnemy(enemy, time, game.player, markers[i]));
    if(f.boss) drawBoss.call(this,f,time);
    this.drawPlayer(game, time);
    if (distance(f.lever, game.player) < 7 && f.enemies.filter(e=>e.alert&&!e.stunned).length<2) {
      const label = (p, text, lift = 30) => {
        const [x, y] = this.point(p.x + 0.5, p.y + 0.5);
        c.font = 'bold 10px Arial';c.textAlign = 'center';
        const width = c.measureText(text).width + 12;
        c.fillStyle = '#101e22ed';c.fillRect(x - width / 2, y - lift - 11, width, 15);
        c.fillStyle = '#e9d298';c.fillText(text, x, y - lift);
        c.strokeStyle = '#b8ad72';c.lineWidth = 0.7;c.beginPath();c.moveTo(x,y-lift+5);c.lineTo(x,y-7);c.stroke();
      };
      label(f.lever, f.switchOn ? 'SWITCH / OPEN' : 'WALL SWITCH / E', 43);
      if (f.movingWall) {
        this.diamond(f.movingWall.x, f.movingWall.y, 1, '#dab86233', '#e2c583');
        label(f.movingWall, f.switchOn ? 'WALL LOWERED' : 'TURNING WALL', f.switchOn ? 52 : 38);
      }
      for (const item of f.items.filter(i=>i.type==='key'&&!i.taken&&f.seen.has(cellKey(i.x,i.y)))) label(item, 'BRASS KEY', 22);
    }
    if (this.pointer && this.canHighlight(game, this.pointer)) {
      this.diamond(this.pointer.x, this.pointer.y, 2, '#e3d2a52a', '#e3d2a5');
    }
    if(f.vault) drawVault.call(this,f,time);
    c.restore();
  }

  drawAtmosphere(f, time) {
    const c = this.ctx;
    const water = f.biome.short === 'DROWNED';
    const ember = f.biome.short === 'EMBERGLASS';
    const crystal = f.biome.short === 'AMETHYST';
    for (let i = 0; i < f.lanterns.length * 3; i++) {
      const lamp = f.lanterns[i % f.lanterns.length];
      const phase = (time * (ember ? .35 : .18) + i * .317) % 1;
      const [x, y] = this.point(lamp.x + .5, lamp.y + .5, 5 + phase * 45);
      const drift = Math.sin(i * 1.7 + time) * 9;
      c.globalAlpha = Math.sin(phase * Math.PI) * .7;
      c.strokeStyle = f.biome.accent;c.fillStyle = ember ? '#ffd38a' : f.biome.accent;
      if (water) { c.beginPath();c.arc(x + drift, y, 2 + phase * 2, 0, Math.PI * 2);c.stroke(); }
      else if (crystal) polygon(c, [[x + drift, y - 4], [x + drift + 2, y], [x + drift, y + 4], [x + drift - 2, y]], f.biome.accent);
      else c.fillRect(x + drift, y, 2, ember ? 4 : 2);
    }
    c.globalAlpha = 1;
  }

  canHighlight(game, p) { return game.floor.seen.has(cellKey(p.x, p.y)) && game.floor.grid[p.y]?.[p.x] === 0; }

  drawTrail(game) {
    const c=this.ctx,f=game.floor;
    c.save();c.strokeStyle='#ffd56d';c.lineWidth=3;c.shadowColor='#ffc343';c.shadowBlur=12;c.lineJoin='round';
    for(let i=1;i<f.trail.length;i++) {
      const a=f.trail[i-1],b=f.trail[i];
      if(distance(a,b)!==1)continue;
      const [ax,ay]=this.point(a.x+.5,a.y+.5,2),[bx,by]=this.point(b.x+.5,b.y+.5,2);
      c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();
      if(i%3===0){const angle=Math.atan2(by-ay,bx-ax);c.save();c.translate((ax+bx)/2,(ay+by)/2);c.rotate(angle);c.beginPath();c.moveTo(-5,-4);c.lineTo(1,0);c.lineTo(-5,4);c.stroke();c.restore();}
    }
    c.shadowBlur=0;c.strokeStyle='#f5f5e5';c.lineWidth=3;
    for(const p of f.chalk){const [x,y]=this.point(p.x+.5,p.y+.5,3);c.beginPath();c.ellipse(x,y,10,5,0,0,Math.PI*2);c.moveTo(x-6,y-4);c.lineTo(x+6,y+4);c.moveTo(x+6,y-4);c.lineTo(x-6,y+4);c.stroke();}
    c.restore();
  }

  drawShadow(game,time) {
    const c=this.ctx,f=game.floor;
    c.save();
    for(const key of f.forgotten){const [x,y]=key.split(',').map(Number);this.diamond(x,y,2,'#100f21c9','#a875cf55');}
    if(game.theftVisual&&game.theftSource){
      const [sx,sy]=this.point(game.theftSource.x+.5,game.theftSource.y+.5,32),[px,py]=this.point(game.player.renderX+.5,game.player.renderY+.5,24);
      c.globalAlpha=game.theftVisual;c.strokeStyle='#d9a6ff';c.lineWidth=3;c.shadowBlur=17;c.shadowColor='#a16fff';
      for(let i=0;i<3;i++){c.beginPath();c.moveTo(px,py);c.quadraticCurveTo((px+sx)/2+Math.sin(time*3+i)*35,(py+sy)/2-25-i*12,sx,sy);c.stroke();}
    }
    if(game.compassUntil>game.elapsed){
      const [x,y]=this.point(game.player.x+.5,game.player.y+.5,70),[ex,ey]=this.point(f.exit.x+.5,f.exit.y+.5);
      c.globalAlpha=1;c.translate(x,y);c.rotate(Math.atan2(ey-y,ex-x));c.strokeStyle='#b8f7ff';c.lineWidth=4;c.beginPath();c.moveTo(-25,0);c.lineTo(30,0);c.lineTo(19,-10);c.moveTo(30,0);c.lineTo(19,10);c.stroke();
    }
    c.restore();
  }
}

export function drawExploredMap(canvas, game, full = false) {
  const c = canvas.getContext('2d');
  const f = game.floor;
  const pad = full ? 14 : 6;
  const cell = (canvas.width - pad * 2) / f.size;
  c.fillStyle = '#0b181d';c.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < f.size; y++) for (let x = 0; x < f.size; x++) {
    const seen = f.seen.has(cellKey(x, y));
    const stolen=f.forgotten.has(cellKey(x,y));
    c.fillStyle = stolen ? '#120d21' : !seen ? '#09131f' : f.grid[y][x] ? f.biome.wall : f.visited.has(cellKey(x, y)) ? '#ddbd77' : f.biome.floor;
    c.fillRect(pad + x * cell, pad + y * cell, Math.ceil(cell) - (full ? 1 : 0), Math.ceil(cell) - (full ? 1 : 0));
    if(stolen){c.fillStyle='#271735';c.beginPath();c.ellipse(pad+(x+.5)*cell,pad+(y+.5)*cell,cell*.7,cell*.6,0,0,Math.PI*2);c.fill();if(full&&(x+y)%3===0){c.strokeStyle='#b980cd';c.lineWidth=1;c.beginPath();c.moveTo(pad+x*cell,pad+y*cell);c.lineTo(pad+(x+1)*cell,pad+(y+1)*cell);c.stroke();}}
    if (!seen && full && (x + y) % 4 === 0) { c.fillStyle = '#304148';c.fillRect(pad + x * cell + cell / 2, pad + y * cell + cell / 2, 1, 1); }
  }
  const dot = (p, color, kind = 'dot') => {
    const x = pad + (p.x + 0.5) * cell;
    const y = pad + (p.y + 0.5) * cell;
    const r = full ? cell * 0.36 : cell * 0.42;
    c.strokeStyle = color;c.fillStyle = color;c.lineWidth = full ? 2 : 1;
    if (kind === 'exit') polygon(c, [[x, y - r * 1.7], [x + r * 1.7, y], [x, y + r * 1.7], [x - r * 1.7, y]], color);
    else if (kind === 'key') { c.beginPath();c.arc(x - r / 2, y - r / 2, r / 2, 0, Math.PI * 2);c.moveTo(x, y);c.lineTo(x + r, y + r);c.stroke(); }
    else { c.beginPath();c.arc(x, y, r, 0, Math.PI * 2);c.fill(); }
  };
  for (const item of f.items) if (!item.taken && f.seen.has(cellKey(item.x, item.y))) dot(item, item.type === 'key' ? '#e6c581' : '#b8d9cb', item.type === 'key' ? 'key' : 'dot');
  for (const enemy of f.enemies) if (f.seen.has(cellKey(enemy.x, enemy.y))) dot(enemy, '#db9296');
  for (const p of f.chalk) {const x=pad+(p.x+.5)*cell,y=pad+(p.y+.5)*cell;c.strokeStyle='#fffbe4';c.lineWidth=2;c.beginPath();c.arc(x,y,cell*.55,0,Math.PI*2);c.moveTo(x-cell*.45,y-cell*.45);c.lineTo(x+cell*.45,y+cell*.45);c.stroke();}
  if (f.seen.has(cellKey(f.lever.x, f.lever.y))) dot(f.lever, f.switchOn ? '#b0d6a5' : '#c2a876');
  for (const seal of f.seals) dot(seal, seal.active ? '#d7ca90' : '#9b6d97');
  if(f.vault.open) { for(const p of f.vault.tiles) {c.fillStyle='#f8d178';c.fillRect(pad+p.x*cell,pad+p.y*cell,cell,cell);} if(full){ c.fillStyle='#ffe5a2';c.font='bold 10px Arial';c.textAlign='left';c.fillText('HIDDEN VAULT',pad+4*cell,pad+2*cell); } }
  if(f.boss) dot(f.boss,'#d8a7ff','exit');
  dot(f.exit, '#eacb83', 'exit');
  dot(game.player, '#f5f2d7');
  c.strokeStyle = '#dccb8b';c.lineWidth = 1;
  const px = pad + (game.player.x + 0.5) * cell;
  const py = pad + (game.player.y + 0.5) * cell;
  c.beginPath();c.arc(px, py, cell * 1.1, 0, Math.PI * 2);c.stroke();
  if (full) { c.font = 'bold 12px Arial';c.fillStyle = '#f1c5ff';c.textAlign = 'left';c.fillText('N', 2, 11);c.textAlign = 'right';c.fillText(`${f.forgotten.size} TILES FORGOTTEN`, canvas.width - 12, 11); }
}
