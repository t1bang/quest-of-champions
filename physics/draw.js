import {renderScale} from './touch.js?v=touch-1';
import {texture,spot,beam,sparks,blend} from './sports-art.js?v=art-1';
import { laneAt, litRing, plush, rings, releaseSpeed } from './simulation.js?v=hall-1';

export const sizes={bowling:[480,740],roller:[460,820],claw:[500,560]};
const gold='#ffd24a', ink='#180f23', milk='#fff6d6', cyan='#59edff', rose='#ff3769';
function rect(c,x,y,w,h,col,r=0){
  c.fillStyle=col;
  if(!r){c.fillRect(x,y,w,h);return}
  c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function disc(c,x,y,r,col,h=r){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,2*Math.PI);c.fill();
}
function path(c,xy,col,width=0){
  c.beginPath();
  for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
  else{c.fillStyle=col;c.closePath();c.fill()}
}
function label(c,value,x,y,size,col=milk){
  c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
  c.font=size+'px Bungee, Impact, sans-serif';c.fillText(value,x,y);
}
function grad(c,x,y,x1,y1,...colors){
  const g=c.createLinearGradient(x,y,x1,y1);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
function star(c,x,y,r,col){
  path(c,[x,y-r,x+r*.25,y-r*.22,x+r,y,x+r*.25,y+r*.22,x,y+r,x-r*.25,y+r*.22,x-r,y,x-r*.25,y-r*.22],col);
}
function marble(c,x,y,r,col,shade){
  disc(c,x+1,y+3,r+1,'#19061573');
  const g=c.createRadialGradient(x-r*.32,y-r*.46,0,x,y,r);
  g.addColorStop(0,'#fff');g.addColorStop(.25,col);g.addColorStop(.65,col);g.addColorStop(1,shade);
  disc(c,x,y,r,g);
  disc(c,x-r*.33,y-r*.49,r*.19,'#ffffffb0',r*.1);
}
function bulbs(c,x,y,n,dx,dy,col=gold){
  for(let i=0;i<n;i++){
    disc(c,x+i*dx,y+i*dy,5,col);disc(c,x+i*dx,y+i*dy,3,'#ffffef');
  }
}
// Bowling uses the same projection for the lane, the hooks and the moving pins.
const bx=(x,y)=>240+x*(.77+y*.00055), by=y=>90+y*.55;
function alley(c){
  rect(c,0,0,480,740,grad(c,0,0,0,740,'#07041c','#38136d','#130a33','#04061c'));
  spot(c,0,110,260,280,'#ff199a77');spot(c,480,130,245,300,'#255dff8a');
  for(const side of [-1,1]){
    const tint=side>0?cyan:'#ff328d';
    const edge=240+side*244;
    for(let i=0;i<5;i++){
      path(c,[edge,32+i*86,240,156,edge,55+i*86],'#140b2a93');
      path(c,[edge,32+i*86,240,156],tint+'92',2.5);
    }
    for(let i=0;i<55;i++){
      const x=240+side*(137+(i*71%107)),y=(i*137)%604;
      disc(c,x,y,i%3+1,i%3? tint+'83':'#ffffffb5');
    }
  }
  rect(c,78,10,324,130,grad(c,78,0,402,0,rose,'#b963ff',cyan),17);
  rect(c,82,14,316,122,'#0f0930',14);
  for(const y of [21,75])beam(c,118,y,244,3,y<30?rose:cyan);
  c.save();c.shadowBlur=14;c.shadowColor='#fb3aae';
  label(c,'BANG LANES',240,48,31,'#ff65a5');label(c,'BANG LANES',240,45,31);
  c.restore();
  for(const x of [111,369])star(c,x,47,14,gold);
  for(let i=0;i<21;i++)disc(c,100+i*14,91,2.5,milk);
  rect(c,99,101,282,29,grad(c,0,101,0,130,'#040117','#442679'),5);
  function strip(a,b,y,t,color){
    path(c,[bx(a,y),by(y),bx(b,y),by(y),bx(b,t),by(t),bx(a,t),by(t)],color);
  }
  for(const [w,col] of [[174,rose],[170,milk],[166,'#141029'],[159,'#42335b'],[151,ink],[139,'#ffe2a1']])strip(-w,w,80,1100,col);
  for(const side of [-1,1]){
    const col=side>0?cyan:'#ff328d';
    c.save();c.shadowColor=col;c.shadowBlur=22;
    strip(side*166,side*177,80,1100,col);c.restore();
    strip(side*170,side*172,80,1100,'#fff9f8');
    strip(side*145,side*148,80,1100,col+'6b');
  }
  for(let i=0;i<18;i++){
    const x=-138+i*15.35;
    strip(x,x+15.35,80,1100,['#ecaa58','#fac774','#efb364','#ffd388','#f5bc69'][i%5]);
    for(let j=0;j<4;j++){
      const y=105+(i*79)%170+230*j;
      strip(x,x+15.35,y,y+2,'#90432242');strip(x+2,x+2.9,y,y+120,'#994b2826');
    }
  }
  strip(-138,138,80,1100,grad(c,0,130,0,696,'#698aff44','#ffffff3b','#bbb7f100','#924b1c33'));
  c.save();
  c.clip();
  for(const side of [-1,1]){
    const tint=side<0?'#fc349b':'#4aacff';
    for(let i=0;i<7;i++){
      const x=side*(137-i*4);
      strip(x,x-side*4,80,1100,tint+['99','84','69','50','38','25','12'][i]);
    }
    for(const y of [280,502,631])spot(c,bx(side*96,y),by(y),41,121,'#fffcee7d');
  }
  strip(-138,138,80,260,grad(c,0,134,0,235,'#461467bb','#b5276200'));
  c.restore();
  for(let i=-3;i<=3;i++){
    const x=bx(i*34,580), y=by(520+Math.abs(i)*39);
    path(c,[x,y-10,x+7,y+6,x,y+2,x-7,y+6],'#78472e');
    disc(c,bx(i*33,883),by(883),i===0?5:3,'#793621');
  }
  strip(-138,138,936,944,'#a92334');
  for(let j=0;j<15;j++)for(const side of [-1,1]){
    const y=122+j*66;disc(c,bx(side*171,y),by(y),2.7,milk);
  }
}
function pin(c,p,reflection=false){
  const x=bx(p.x,p.y), y=by(p.y), s=.77+p.y*.00055;
  c.save();c.translate(x,y);c.scale(s,s);
  if(reflection){c.scale(1,-.62);c.globalAlpha=.22}
  else{
    disc(c,4,-1,19,'#35121d37',7);
    disc(c,1,0,13,'#37101b9e',3);
  }
  c.rotate((p.turn+Math.PI/2)*p.tilt);c.scale(1,1-p.tilt*.4);
  const g=grad(c,-13,0,13,0,'#df569b','#ecd2e2','#fff','#fff7ea','#cbcce7','#70699c','#75eaff');
  c.fillStyle=g;c.beginPath();c.moveTo(-8,0);c.bezierCurveTo(-23,-23,0,-37,-7,-53);
  c.bezierCurveTo(-16,-73,16,-73,7,-53);c.bezierCurveTo(0,-37,23,-23,8,0);c.fill();
  c.clip();
  for(const y of [-50,-44])rect(c,-8,y,16,4,grad(c,-8,0,8,0,'#761329','#ff3d50','#e80327','#7e0528'));
  disc(c,-5,-60,2,'#fff',4);disc(c,-6,-19,2,'#fffd',10);
  rect(c,-10,-3,20,3,'#20183955');
  c.restore();
}
// Roll the resin under a stationary highlight so the overhead lamps stay put.
function bowlingBall(c,x,y,r,spin,resin){
  c.save();c.translate(x,y);c.scale(r,r);
  disc(c,0,1.07,.91,'#45136b76',.27);
  disc(c,0,0,1,'#241156');
  c.clip();
  if(resin){
    c.save();c.rotate(.32);
    const roll=spin/Math.PI%2;
    // Mirror the next half rotation to keep the grain continuous at the seam.
    for(let i=0;i<3;i++){
      c.save();c.translate(0,(i-roll)*2);if(i%2)c.scale(1,-1);
      c.drawImage(resin,-1,-1.002,2,2.004);c.restore();
    }
    c.restore();
  }else disc(c,0,0,1,'#8127e8');
  disc(c,0,0,1,blend(c.createRadialGradient(-.27,-.4,.04,0,0,1),'#ffbfff83','#bc74ff10','#240b5c11','#130538a0','#060329ed'));
  c.lineWidth=.06;
  for(const [a,b,col] of [[.4,1.45,'#ac66ff'],[2.54,4.1,'#ff68be'],[5.01,6.32,'#61faff']]){
    c.beginPath();c.arc(0,0,.94,a,b);c.strokeStyle=col;c.stroke()
  }
  c.rotate(-.5);
  disc(c,0,-.64,.28,'#ffffffe0',.065);disc(c,.38,-.57,.065,'#efffff');
  c.restore();
}
function bowling(c,m,resin,reduced){
  if(m.phase==='aim'){
    for(const side of [-1,1]){
      const x=bx(side*17,291),y=by(291);
      path(c,[x-6,y+11,x,y,x+6,y+11],'#b8283c',3);
    }
    for(let y=954;y>=245;y-=38){
      const x=laneAt(m,y);
      if(Math.abs(x)<137){disc(c,bx(x,y),by(y),4,ink);disc(c,bx(x,y),by(y),2.5,cyan)}
    }
  }
  const visible=m.pins.filter(p=>p.y>65&&Math.abs(p.x)<168).sort((a,b)=>a.y-b.y);
  for(const p of visible)if(!p.down)pin(c,p,true);
  for(const p of visible)pin(c,p);
  if(!reduced){
    const hit=visible.find(p=>p.tilt>0&&p.tilt<1);
    if(hit)sparks(c,bx(hit.x,hit.y),by(hit.y)-12,hit.tilt,'#ffe393',82);
  }
  const b=m.ball||{x:m.offset,y:1020,spin:0};
  if(b.y>58){
    const x=bx(b.x,b.y),y=by(b.y)-12,r=23*(.77+b.y*.00055);
    disc(c,x,y+r*.75,r*1.1,'#4414356b',r*.45);
    bowlingBall(c,x,y,r,b.spin,resin);
    c.save();c.translate(x,y);c.rotate(.32);
    for(const [u,v] of [[-.21,-.24],[.2,-.24],[0,.27]]){
      const a=b.spin+v;
      if(Math.cos(a)>0)disc(c,u*r,-Math.sin(a)*r,r*.108,'#130e39',r*.108*Math.cos(a));
    }
    c.restore();
  }
  for(let i=0;i<3;i++){
    const f=m.frames[i]||[], x=8+i*156;
    rect(c,x,696,152,39,i===m.frames.length-1?gold:'#452557',6);
    const color=i===m.frames.length-1?ink:milk;
    label(c,'0'+(i+1),x+23,716,15,color);
    let start=true;
    const marks=f.map((n,j)=>{
      const v=start&&n===10?'X':!start&&f[j-1]+n===10?'/':n||'–';
      start=!start||n===10;return v;
    });
    label(c,marks.join('  ')||'·',x+93,716,22,color);
  }
}

function ramp(c){
  rect(c,0,0,460,820,grad(c,0,0,460,600,'#6b2165','#181139','#842549'));
  for(const side of [-1,1]){
    const x=230+side*203;
    rect(c,x-13,15,26,790,ink,12);
    bulbs(c,x,33,36,0,21.4,side>0?cyan:rose);
  }
  rect(c,38,15,384,790,gold,28);
  rect(c,43,20,374,780,grad(c,0,20,0,420,'#341045','#a42663','#270e39'),24);
  label(c,'★   BIG BANG   ★',230,46,23);
  c.save();c.translate(230,0);
  for(const {x,y,r,value} of rings){
    const trim=value===100?gold:value===50?rose:cyan;
    disc(c,x,y+6,r+4,ink);disc(c,x,y,r+3,trim);disc(c,x,y,r-1,milk);
    disc(c,x,y,r-6,'#692047');disc(c,x,y+2,r-9,ink);
    label(c,value,x,y+3,24,trim);
  }
  for(const side of [-1,1]){
    label(c,'10',side*120,355,27,milk);
    star(c,side*158,181,10,gold);star(c,side*83,153,6,rose);
  }
  c.restore();
  rect(c,42,390,376,409,grad(c,0,390,0,800,'#ffc681','#d66c28','#ffd379','#ffae49'),15);
  for(let x=57;x<417;x+=24){
    rect(c,x,399,2,393,'#88441d30');
    rect(c,x+5,399+(x*173)%240,1,142,'#82301433');
  }
  rect(c,42,389,376,9,'#ffefe3',4);
  rect(c,42,400,376,4,rose);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=230+side*139,y=494+i*27;
      path(c,[x-19,y,x,y-11,x+19,y],i%2?ink:rose,7);
    }
  }
  label(c,'ROLL',230,614,57,'#a02d227a');label(c,'UP THE RAMP',230,660,18,'#a02d228a');
  rect(c,58,702,344,5,'#ab322a');
}
function ctxRing(c,x,y,r,color,width){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function roller(c,m){
  const ring=litRing(m);
  if(ring){
    const x=230+ring.x;
    c.save();c.shadowBlur=19;c.shadowColor='#4aff9f';
    ctxRing(c,x,ring.y,ring.r+4,'#45ff9b',7);
    ctxRing(c,x,ring.y,ring.r+5,'#efffe8',2);
    c.restore();
  }
  if(m.phase==='aim'){
    const k=206*m.aim/releaseSpeed(m.power);
    for(let y=710;y>=380;y-=26){
      const x=230+k*(750-y);
      if(Math.abs(x-230)>174)break;
      disc(c,x,y,5,ink);disc(c,x,y,3,milk);
    }
  }
  const b=m.ball||{x:0,y:750,z:0},x=b.x+230;
  disc(c,x,b.y+10,19+b.z*.09,'#3d0b1f73',11);
  marble(c,x,b.y-b.z*.6,17+b.z*.09,'#ff5041','#700a2e');
}

export function toy(c,id,x,y,s=1){
  const [,color,type]=plush[id];
  c.save();c.translate(x,y);c.scale(s,s);
  const fur=(x,y,w,h)=>{
    disc(c,x,y,w+2,ink,h+2);
    disc(c,x,y,w,grad(c,x,y-h,x,y+h,milk,color,color,'#8b3c6d'),h);
  };
  for(const a of [-1,1]){
    if(type==='cat'){
      path(c,[a*32,-10,a*31,-41,a*5,-22],ink);
      path(c,[a*29,-10,a*29,-36,a*8,-19],color);
      path(c,[a*25,-18,a*26,-30,a*15,-22],'#e15875');
    }else if(type==='bunny'){
      fur(a*14,-30,9,20);disc(c,a*14,-32,4,'#e57190',12);
    }else fur(a*19,-24,12,12);
  }
  fur(0,14,25,22);disc(c,0,17,15,milk,14);
  for(const a of [-1,1]){
    fur(a*17,29,10,8);fur(a*25,11,8,10);
  }
  fur(0,-6,33,24);
  for(const a of [-1,1]){
    const y=type==='frog'?-22:-9, x=type==='frog'?18:14;
    if(type==='frog')disc(c,a*x,y,10,milk);
    disc(c,a*x,y,4.3,ink,5.8);disc(c,a*x-1,y-2,1.5,'white');
    disc(c,a*21,0,5,'#fa6388',3);
  }
  if(type!=='frog')disc(c,0,0,9,milk,7);
  path(c,[-5,0,0,3,5,0],ink,2.5);
  star(c,0,23,5,'#f98635');
  c.restore();
}
function booth(c){
  rect(c,0,0,500,560,grad(c,0,0,0,560,'#831b56','#f14f83','#490d43'));
  rect(c,10,10,480,538,ink,18);
  rect(c,17,18,466,486,grad(c,0,0,350,530,'#213475','#6b37a6','#fb7cc6'),13);
  for(let i=0;i<45;i++)star(c,37+(i*257)%435,86+(i*71)%383,3+i%8,'#fff5');
  label(c,'PRIZE',250,240,74,'#fbcfff44');label(c,'CLAW',250,302,74,'#fbcfff44');
  rect(c,20,41,460,14,ink,7);rect(c,20,44,460,5,cyan);
  bulbs(c,35,27,21,21.5,0);
  rect(c,17,408,84,96,ink,8);rect(c,95,392,10,112,cyan,4);
  for(let i=0;i<3;i++)path(c,[39,418+20*i,58,428+20*i,77,418+20*i],gold,5);
  label(c,'OUT',58,524,19,gold);label(c,'BIG BANG  ★  TOY CO.',290,525,21,milk);
}
function claw(c,m){
  if(m.phase==='aim'||m.phase==='drop'){
    c.save();c.setLineDash([6,7]);path(c,[m.aim,65,m.aim,489],gold,2.6);c.restore();
    path(c,[m.aim-11,318,m.aim,328,m.aim+11,318],milk,5);
  }
  for(const t of m.toys)if(!t.collected&&t!==m.held)toy(c,t.id,t.x,t.y,.94);
  if(m.held)toy(c,m.held.id,m.held.x,m.held.y,.94);
  const x=m.bob,y=m.y;
  path(c,[m.car,48,x,y],ink,9);path(c,[m.car,48,x,y],milk,3);
  rect(c,m.car-30,34,60,28,ink,9);
  rect(c,m.car-25,38,50,20,gold,6);
  for(const side of [-1,1]){
    const edge=side*(46-11*m.grip), pts=[x,y,x+edge,y+30,x+edge,y+61,x+side*(32-19*m.grip),y+78];
    c.lineJoin='round';path(c,pts,ink,13);path(c,pts,'#b3f6ff',7);
    disc(c,x+edge,y+30,6,gold);
  }
  rect(c,x-19,y-20,38,35,ink,9);rect(c,x-16,y-17,32,29,rose,7);
  star(c,x,y-3,11,milk);
}
const art={bowling:[alley,bowling],roller:[ramp,roller],claw:[booth,claw]};
export function renderer(canvas,kind,invalidate){
  const reduced=kind==='bowling' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let resin;
  if(kind==='bowling')texture('marble',img=>{resin=img;invalidate?.()});
  const [w,h]=sizes[kind], back=document.createElement('canvas');
  const scale=renderScale();
  back.width=canvas.width=w*scale;back.height=canvas.height=h*scale;
  const base=back.getContext('2d'), c=canvas.getContext('2d');
  base.scale(scale,scale);c.scale(scale,scale);
  const [background,draw]=art[kind];background(base);
  return (m,paused)=>{
    c.clearRect(0,0,w,h);c.drawImage(back,0,0,w,h);
    draw(c,m,resin,reduced);
    if(paused||m.phase==='over'){
      rect(c,16,h/2-60,w-32,120,'#16091bf5',12);
      label(c,paused?'PAUSED':'ROUND OVER',w/2,h/2-21,31,gold);
      label(c,paused?'PRESS RESUME':m.score+(kind==='claw'?' WON':' POINTS'),w/2,h/2+24,23);
    }
  };
}
