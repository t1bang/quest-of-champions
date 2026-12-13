import { guide, holes, laneAt, plush, rings, releaseSpeed } from './simulation.js';

export const sizes={bowling:[480,740],pool:[462,746],roller:[460,820],claw:[500,560]};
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
  rect(c,0,0,480,740,grad(c,0,0,0,740,'#190e2a','#432479','#100e2e'));
  for(let i=0;i<8;i++){
    path(c,[0,i*80+80,240,170,480,i*80+80],'#fa4674',2);
  }
  rect(c,73,12,334,126,ink,14);
  rect(c,83,18,314,51,'#af173e',7);
  label(c,'BANG LANES',240,42,32);
  for(const x of [109,371])star(c,x,42,14,gold);
  bulbs(c,95,79,21,14.5,0);
  function strip(a,b,y,t,color){
    path(c,[bx(a,y),by(y),bx(b,y),by(y),bx(b,t),by(t),bx(a,t),by(t)],color);
  }
  for(const [w,col] of [[174,rose],[170,milk],[166,'#141029'],[159,'#42335b'],[151,ink],[139,'#ffe2a1']])strip(-w,w,80,1100,col);
  for(let i=0;i<18;i++){
    const x=-138+i*15.35;
    strip(x,x+15.35,80,1100,['#ecaa58','#fac774','#efb364','#ffd388','#f5bc69'][i%5]);
    for(let j=0;j<4;j++){
      const y=105+(i*79)%170+230*j;
      strip(x,x+15.35,y,y+2,'#90432242');strip(x+2,x+2.9,y,y+120,'#994b2826');
    }
  }
  strip(-138,138,80,1100,grad(c,0,130,0,696,'#698aff44','#ffffff3b','#bbb7f100','#924b1c33'));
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
function pin(c,p){
  const x=bx(p.x,p.y), y=by(p.y), s=.77+p.y*.00055;
  c.save();c.translate(x,y);c.scale(s,s);
  disc(c,2,0,15,'#5f281459',5);
  c.rotate((p.turn+Math.PI/2)*p.tilt);c.scale(1,1-p.tilt*.4);
  const g=grad(c,-13,0,13,0,'#c2a5a4','#fffcf6','#fff','#b3a7ac');
  c.fillStyle=g;c.beginPath();c.moveTo(-8,0);c.bezierCurveTo(-23,-23,0,-37,-7,-53);
  c.bezierCurveTo(-16,-73,16,-73,7,-53);c.bezierCurveTo(0,-37,23,-23,8,0);c.fill();
  for(const y of [-50,-44])rect(c,-6.2,y,12.4,4,'#ec1936',1);
  c.restore();
}
function bowling(c,m){
  if(m.phase==='aim'){
    for(let y=954;y>=245;y-=38){
      const x=laneAt(m,y);
      if(Math.abs(x)<137){disc(c,bx(x,y),by(y),4,ink);disc(c,bx(x,y),by(y),2.5,cyan)}
    }
  }
  for(const p of [...m.pins].sort((a,b)=>a.y-b.y))if(p.y>65&&Math.abs(p.x)<168)pin(c,p);
  const b=m.ball||{x:m.offset,y:1020,spin:0};
  if(b.y>58){
    const x=bx(b.x,b.y),y=by(b.y)-12,r=23*(.77+b.y*.00055);
    disc(c,x,y+r*.75,r*1.1,'#4414356b',r*.45);
    marble(c,x,y,r,'#4783ff','#140744');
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

function table(c){
  rect(c,0,0,462,746,ink,34);
  rect(c,4,4,454,738,grad(c,0,0,462,746,'#fab969','#692219','#cb693b','#451525'),32);
  rect(c,23,23,416,700,'#00383a',27);
  rect(c,27,27,408,692,'#249978',24);
  rect(c,42,42,378,662,'#003735',12);
  rect(c,44,44,374,658,grad(c,44,44,360,663,'#0a725f','#189577','#086357'),10);
  for(let i=47;i<702;i+=4)path(c,[47,i,415,i],'#fff1',.35);
  for(const x of [14,448])for(let n=1;n<8;n++)if(n!==4)star(c,x,44+82.25*n,5,milk);
  for(const y of [14,732])for(let n=1;n<4;n++)star(c,44+93.5*n,y,5,milk);
  for(const [x,y] of holes){
    disc(c,x,y,30,'#d19547');disc(c,x,y,27,'#49192b');disc(c,x,y+1,23,'#0c0814');
  }
  path(c,[44,549,418,549],'#fff4',1);
  label(c,'BIG BANG',231,357,33,'#06493455');
  label(c,'POOL CLUB',231,388,17,'#fff3');
}
const billiard=['#fcfcff','#ffcb23','#2856de','#f52a40','#9444d2','#ff7a18','#18ad73','#b7354c','#1b1425','#ffe9bc'];
function pool(c,m){
  const b=m.balls[0];
  if(m.phase==='aim'){
    const a=guide(m);
    c.save();c.setLineDash([7,6]);path(c,[b.x,b.y,a.x,a.y],milk,2);c.restore();
    c.beginPath();c.arc(a.x,a.y,16,0,Math.PI*2);c.strokeStyle='#fff9';c.lineWidth=2;c.stroke();
    if(a.target){
      const {x,y}=a.target;
      path(c,[x,y,x+2.8*(x-a.x),y+2.8*(y-a.y)],gold,3);
    }
    c.save();c.translate(b.x,b.y);c.rotate(m.aim);
    const k=22+m.power*26;
    path(c,[-3,k,3,k,7,k+152,-7,k+152],'#f7ca8e');
    rect(c,-3,k,6,5,cyan);rect(c,-6,k+108,12,48,'#611b2b');rect(c,-6,k+116,12,5,gold);c.restore();
  }
  for(const p of m.balls){
    if(p.gone)continue;
    marble(c,p.x,p.y,16,billiard[p.id||0],p.id?'#261020':'#9ca4b7');
    if(p.id){
      if(p.id===9)disc(c,p.x,p.y,15,'#efac13',10);
      disc(c,p.x,p.y,9,milk);
      label(c,p.id,p.x,p.y+.5,12,ink);
    }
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
function roller(c,m){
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
const art={bowling:[alley,bowling],pool:[table,pool],roller:[ramp,roller],claw:[booth,claw]};
export function renderer(canvas,kind){
  const [w,h]=sizes[kind], back=document.createElement('canvas');
  back.width=canvas.width=w*2;back.height=canvas.height=h*2;
  const base=back.getContext('2d'), c=canvas.getContext('2d');
  base.scale(2,2);c.scale(2,2);
  const [background,draw]=art[kind];background(base);
  return (m,paused)=>{
    c.clearRect(0,0,w,h);c.drawImage(back,0,0,w,h);
    draw(c,m);
    if(paused||m.phase==='over'){
      rect(c,16,h/2-60,w-32,120,'#16091bf5',12);
      label(c,paused?'PAUSED':'ROUND OVER',w/2,h/2-21,31,gold);
      label(c,paused?'PRESS RESUME':m.score+(kind==='claw'?' WON':' POINTS'),w/2,h/2+24,23);
    }
  };
}
