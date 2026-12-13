import { ENEMIES, TRAPS, trapActive, cellKey } from './content.js';

function poly(c,points,fill,stroke) {
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();
  if(stroke) {c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}
}

export function hunterMarkers(point, enemies, player) {
  const occupied = [point(player.x + .5, player.y + .5, 4)];
  return enemies.map(enemy => {
    const anchor = point(enemy.x + .5, enemy.y + .5, 4);
    const candidates = [anchor];
    for (const radius of [74, 108, 148, 190]) for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      candidates.push([anchor[0] + Math.cos(angle) * radius, anchor[1] + Math.sin(angle) * radius]);
    }
    const marker = candidates.find(p => occupied.every(q => Math.hypot(p[0]-q[0], p[1]-q[1]) >= 73)) || anchor;
    occupied.push(marker);
    return marker;
  });
}

export function drawHunter(enemy,time,player=null,marker=null) {
  const c=this.ctx, type=ENEMIES[enemy.type];
  const [ax,ay]=this.point(enemy.x+.5,enemy.y+.5,4);
  const [px,py]=marker || [ax,ay];
  // Screen-space marker separation preserves silhouettes; tethers retain actual tile positions.
  if(Math.hypot(px-ax,py-ay)>1) {
    c.save();c.strokeStyle=type.color;c.lineWidth=2;c.beginPath();c.moveTo(ax,ay);c.lineTo(px,py);c.stroke();c.beginPath();c.ellipse(ax,ay,7,3,0,0,Math.PI*2);c.stroke();c.restore();
  }
  c.save();c.translate(px,py);const scale=enemy.small?1.4:2.35;c.scale(scale,scale);
  const color=enemy.stunned?'#b6d8d4':type.color, bob=Math.sin(time*3+enemy.type)*1.5;
  this.glow(0,-8,enemy.alert?30:22,type.color+'66');
  c.fillStyle='#06111baa';c.beginPath();c.ellipse(0,4,11,5,0,0,Math.PI*2);c.fill();
  c.strokeStyle=enemy.alert?'#ffad7c':type.color;c.lineWidth=enemy.alert?2:1;c.beginPath();c.ellipse(0,3,14,6,0,0,Math.PI*2);c.stroke();
  c.fillStyle=color;
  const polygon=points=>poly(c,points,color,'#ffffff55');
  const ellipse=(x,y,rx,ry)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
  const line=points=>{c.strokeStyle=color;c.lineWidth=2;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
  switch(type.shape) {
    case 'crawler': ellipse(0,-3,8,5);for(let i=-1;i<=1;i++){line([[i*5,-3],[i*6-2,6]]);}line([[-5,-7],[-8,-12],[-2,-8],[3,-12],[5,-7]]);break;
    case 'wraith': polygon([[-7,4],[-6,-10],[0,-18+bob],[7,-9],[8,4],[3,1],[0,7]]);break;
    case 'moth': polygon([[0,-6],[-14,-15-bob],[-10,2],[0,-2],[10,2],[14,-15+bob]]);break;
    case 'hound': polygon([[-14,0],[-9,-7],[5,-7],[8,-15],[13,-11],[12,2],[8,2],[7,7],[4,6],[3,1],[-6,1],[-8,7],[-11,6]]);break;
    case 'leech': ellipse(0,-4,14,4);ellipse(-11,-2,5,6);line([[7,-5],[12,-13],[9,-11]]);break;
    case 'diver': ellipse(0,-12,8,8);polygon([[-9,-10],[9,-10],[11,2],[-11,2]]);line([[0,-20],[6,-24],[10,-20]]);break;
    case 'eye': ellipse(0,-8,12,7);c.fillStyle='#182135';c.beginPath();c.arc(0,-8,5,0,Math.PI*2);c.fill();line([[-8,-14],[-11,-19]]);line([[8,-14],[11,-19]]);break;
    case 'crystal': polygon([[-8,2],[-12,-8],[-5,-5],[0,-24-bob],[5,-7],[12,-13],[8,3]]);break;
    case 'clock': ellipse(0,-9,11,11);for(let a=0;a<8;a++)c.fillRect(Math.cos(a*Math.PI/4)*13-2,-11+Math.sin(a*Math.PI/4)*13,4,4);c.strokeStyle='#253346';c.lineWidth=2;c.beginPath();c.moveTo(0,-17);c.lineTo(0,-9);c.lineTo(6,-6);c.stroke();break;
    case 'revenant': polygon([[-12,5],[-7,-16],[-12,-23],[0,-18],[12,-23],[7,-16],[12,5],[0,0]]);break;
    case 'stalker': polygon([[-14,0],[-9,-7],[-6,-21],[-2,-10],[7,-8],[14,-21],[12,3],[6,6],[-7,4]]);break;
    case 'knight': polygon([[-7,4],[-9,-15],[0,-24],[9,-15],[7,4]]);polygon([[-9,-12],[-17,-9],[-14,2],[-8,4]]);line([[13,4],[13,-24]]);break;
    case 'spider': ellipse(0,-7,6,7);for(let i=0;i<4;i++){line([[-3,-10+i*3],[-12-i%2*3,-16+i*7]]);line([[3,-10+i*3],[12+i%2*3,-16+i*7]]);}break;
    case 'maw': ellipse(0,-9,11,12);poly(c,[[-9,-11],[0,-3],[9,-11],[5,3],[-5,3]],'#171529');line([[-8,-18],[-13,-24]]);line([[8,-18],[13,-24]]);break;
    case 'slime': c.beginPath();c.moveTo(-13,3);c.bezierCurveTo(-13,-22,2,-23,7,-9);c.bezierCurveTo(21,5,2,8,-13,3);c.fill();break;
    case 'kite': polygon([[0,-25],[-18,-1],[-3,-6],[0,8],[4,-6],[18,-1]]);break;
    case 'crab': polygon([[-10,2],[-8,-8],[8,-8],[10,2]]);polygon([[-8,-4],[-17,-9],[-12,-20],[-9,-12],[-4,-14]]);polygon([[8,-4],[17,-9],[12,-20],[9,-12],[4,-14]]);break;
    case 'twin': polygon([[-7,-21],[-15,-5],[-5,4],[0,-7]]);polygon([[7,-21],[15,-5],[5,4],[0,-7]]);break;
    case 'obelisk': polygon([[-6,4],[-6,-18],[0,-29],[6,-18],[6,4],[13,7],[-13,7]]);break;
    case 'mimic': c.fillRect(-8,-17,16,20);line([[-5,-17],[-5,-23],[5,-23],[5,-17]]);line([[-8,0],[-14,8]]);line([[8,0],[14,8]]);poly(c,[[-6,-7],[0,-2],[6,-7]],'#171529');break;
  }
  c.fillStyle='#fff5c4';c.fillRect(-4,-10,2,2);c.fillRect(3,-10,2,2);
  if(enemy.alert&&!enemy.stunned) {c.font='bold 12px Arial';c.textAlign='center';c.fillText('!',0,-34);}
  if(enemy.stunned) {c.strokeStyle='#bdf6ff';c.beginPath();c.ellipse(0,-30,8,3,0,0,Math.PI*2);c.stroke();}
  c.restore();
}

export function drawTrap(trap,elapsed,time) {
  const c=this.ctx, spec=TRAPS.find(t=>t.kind===trap.kind), active=trapActive(trap,elapsed);
  this.diamond(trap.x+.08,trap.y+.08,1,spec.color+(active?'a0':'36'),spec.color+'a0');
  const [x,y]=this.point(trap.x+.5,trap.y+.5,2);
  if(!active) {c.fillStyle=spec.color;c.fillRect(x-2,y-2,4,2);return;}
  this.glow(x,y-9,24,spec.color+'70');
  if(['vent','cinder','pollen','drain','rift'].includes(trap.kind)) {
    for(let i=0;i<5;i++) {const t=(time*1.9+i*.21+trap.phase)%1;const px=x+Math.sin(i*2.7+t)*8,py=y-t*32;poly(c,[[px-3,py],[px,py-8],[px+3,py]],spec.color);}
  } else if(['spike','hail','echo','gear','root'].includes(trap.kind)) {
    for(let i=-1;i<=1;i++)poly(c,[[x+i*7-4,y],[x+i*7,y-17-Math.sin(time*8)*3],[x+i*7+4,y]],spec.color,'#ffefff');
  } else {
    c.strokeStyle=spec.color;c.lineWidth=2;for(let i=0;i<3;i++){c.beginPath();c.ellipse(x,y-3-i*5,9+i*3,3,trap.kind==='wind'?.4:0,0,Math.PI*1.7);c.stroke();}
  }
}

export function wallOcclusion(f,player,x,y) {
  const cacheKey=`${player.x},${player.y},${f.switchOn},${f.vault.open}`;
  if(this.shadowFloor!==f||this.shadowKey!==cacheKey) {this.shadowFloor=f;this.shadowKey=cacheKey;this.shadowCache=new Map();}
  const key=cellKey(x,y);if(this.shadowCache.has(key))return this.shadowCache.get(key);
  let blocked=0;
  for(const offset of [-.3,0,.3]) {
    const dx=player.x-x+offset,dy=player.y-y-offset,steps=Math.ceil(Math.hypot(dx,dy)*2);
    for(let i=1;i<steps;i++){const px=Math.floor(x+.5+dx*i/steps),py=Math.floor(y+.5+dy*i/steps);if(f.grid[py]?.[px]){blocked++;break;}}
  }
  this.shadowCache.set(key,blocked/3);return blocked/3;
}

export function drawBoss(f,time) {
  const c=this.ctx, [x,y]=this.point(f.boss.x+.5,f.boss.y+.5,12), sealed=f.boss.sealed;
  const color=sealed?'#ffe4a1':'#c9a5ff';
  for(const [i,seal] of f.seals.entries()) {
    const [sx,sy]=this.point(seal.x+.5,seal.y+.5,8);
    this.glow(sx,sy,seal.active?42:26,seal.active?'#ffdf7daa':'#ba8aff77');
    c.strokeStyle=seal.active?'#ffdf7da0':'#b68bff66';c.lineWidth=2;c.setLineDash([4,6]);c.beginPath();c.moveTo(sx,sy);c.lineTo(x,y-25);c.stroke();c.setLineDash([]);
    c.beginPath();c.ellipse(sx,sy,15,7,0,0,Math.PI*2);c.stroke();c.fillStyle=color;c.font='bold 10px Arial';c.textAlign='center';c.fillText(`SEAL ${i+1}${seal.active?' / LIT':''}`,sx,sy+18);
  }
  this.glow(x,y-35,105,sealed?'#f9d07577':'#9456f277');
  c.save();c.translate(x,y+Math.sin(time*2)*3);
  poly(c,[[-41,5],[-31,-60],[-18,-82],[0,-72],[18,-82],[31,-60],[41,5],[25,15],[12,6],[0,19],[-12,6],[-25,15]],'#252239',color);
  poly(c,[[-25,-65],[-49,-103],[-40,-62],[-24,-44]],'#151829',color);
  poly(c,[[25,-65],[49,-103],[40,-62],[24,-44]],'#151829',color);
  poly(c,[[-30,-44],[-63,-26],[-73,6],[-57,0],[-49,10],[-45,-17],[-23,-20]],'#342b46',color);
  poly(c,[[30,-44],[63,-26],[73,6],[57,0],[49,10],[45,-17],[23,-20]],'#342b46',color);
  poly(c,[[-22,-58],[-7,-53],[-12,-47],[-24,-51]],'#ffda91');
  poly(c,[[22,-58],[7,-53],[12,-47],[24,-51]],'#ffda91');
  poly(c,[[-21,-36],[0,-29],[21,-36],[14,-9],[0,-3],[-14,-9]],'#090e1b','#c39dea');
  for(let i=-2;i<=2;i++)poly(c,[[i*6-2,-29],[i*6+2,-29],[i*6,-20]],'#fff0ba');
  this.glow(0,-18,28,'#ffd871aa');
  c.strokeStyle='#e8c881';c.lineWidth=2;c.strokeRect(-6,-23,12,17);c.fillStyle='#fff2af';c.fillRect(-3,-20,6,10);
  c.fillStyle='#fff0ca';c.font='bold 12px Arial';c.textAlign='center';c.fillText(sealed?'LANTERN EATER / SEALED':'THE LANTERN EATER',0,-117);
  c.restore();
}

export function drawVault(f,time) {
  const c=this.ctx,wall=f.vault.wall,[x,y]=this.point(wall.x+.5,wall.y+.5,12);
  if(!f.vault.open) {c.strokeStyle='#ffdc8a';c.lineWidth=2;c.beginPath();c.moveTo(x-4,y-13);c.lineTo(x+2,y-6);c.lineTo(x-2,y);c.lineTo(x+4,y+7);c.stroke();}
  else {
    for(const p of f.vault.tiles)this.diamond(p.x,p.y,1,'#e8b94b50','#f8d886');
    const [vx,vy]=this.point(1.5,1.5,6);this.glow(vx,vy,35,'#ffc65199');poly(c,[[vx-8,vy-6],[vx+8,vy-6],[vx+8,vy+3],[vx-8,vy+3]],f.vault.claimed?'#706446':'#edc369','#ffe9a4');
  }
}
