// All games use the same fixed clock. Model positions are independent of pixels.
export const dt = 1 / 120;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const body = (x, y, r, mass=1) => ({x,y,r,im:1/mass,vx:0,vy:0,spin:0});
const speed = p => Math.hypot(p.vx,p.vy);
function coast(p,drag,delta=dt){
  p.x+=p.vx*delta; p.y+=p.vy*delta;
  const v=speed(p), f=v?Math.max(0,1-drag*delta/v):0;
  p.vx*=f; p.vy*=f; p.spin+=v*delta/p.r;
}
// Split positional corrections and contact impulses by inverse mass.
function hit(a,b,e){
  const dx=b.x-a.x, dy=b.y-a.y, r=a.r+b.r, sq=dx*dx+dy*dy;
  if(sq>=r*r)return 0;
  const d=Math.sqrt(sq), nx=d?dx/d:1, ny=d?dy/d:0;
  const im=a.im+b.im, depth=(r-d)/im;
  a.x-=depth*nx*a.im; a.y-=depth*ny*a.im;
  b.x+=depth*nx*b.im; b.y+=depth*ny*b.im;
  const approach=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
  if(approach<=0)return 0;
  const j=approach*(1+e)/im;
  a.vx-=j*nx*a.im; a.vy-=j*ny*a.im;
  b.vx+=j*nx*b.im; b.vy+=j*ny*b.im;
  return j;
}
function rail(p,axis,min,max,e){
  if(p[axis]>=min && p[axis]<=max)return 0;
  const v='v'+axis, side=p[axis]<min?1:-1;
  p[axis]=side===1?min:max;
  if(p[v]*side>=0)return 0;
  p[v]*=-e;return Math.abs(p[v]);
}
function ready(m,label){
  m.phase='aim';m.note=label;m.elapsed=0;m.trail.length=0;
}
function base(kind,power){
  return {kind,phase:'aim',aim:0,power,score:0,elapsed:0,trail:[],note:'',sound:'',count:0};
}
// Pin contacts use the narrow base. Glancing blows must transfer enough momentum to tip a pin.
function rack(){
  const pins=[];
  for(let r=0;r<4;r++)for(let i=0;i<=r;i++){
    pins.push({...body((i-r/2)*39,263-r*35,10),down:false,tilt:0,turn:0});
  }
  return pins;
}
export function bowling(){
  return {...base('bowling',.83),pins:rack(),ball:null,frames:[[]],offset:0,hook:0,gutter:false};
}
// Three-frame tenpin sprint. The last frame gets its own fill balls.
export function tally(frames){
  const all=frames.flat();
  let score=0, cursor=0;
  frames.forEach((f,i)=>{
    if(i<2 && (f[0]===10 || f[0]+f[1]===10)){
      score+=10+all.slice(cursor+f.length,cursor+f.length+(f[0]===10?2:1)).reduce((n,k)=>n+k,0);
    }else score+=f.reduce((n,k)=>n+k,0);
    cursor+=f.length;
  });
  return score;
}
function finishRoll(m){
  const f=m.frames.at(-1), final=m.frames.length===3;
  const fallen=m.pins.filter(p=>p.down||p.y<65||Math.abs(p.x)>144);
  const n=fallen.length, full=m.pins.length===10, strike=full&&n===10;
  m.pins=m.pins.filter(p=>!fallen.includes(p));
  f.push(n);m.score=tally(m.frames);
  const cleared=!m.pins.length;
  const label=m.gutter?'Gutter':strike?'Strike!':cleared?'Spare!':n===1?'1 pin':n+' pins';
  m.sound=cleared?'win':'tick';
  ready(m,label+(cleared?'': ' · '+m.pins.length+' left'));m.ball=null;m.gutter=false;
  if(final && (f.length===3 || (f.length===2 && f[0]!==10 && f[0]+f[1]<10))){
    m.phase='over';return;
  }
  if(!final && (strike||f.length===2)){
    m.frames.push([]);m.pins=rack();
  }else if(cleared)m.pins=rack();
}
export const laneAt = (m,y) => m.offset + m.aim*(1020-y)*.225 + m.hook*92*((1020-y)/800)**2;
function bowlStep(m){
  const b=m.ball;
  if(!m.gutter && b.y>291)b.vx+=2*m.hook*92*(b.vy/800)**2*dt;
  coast(b,20);
  if(Math.abs(b.x)>130 && b.y>291){m.gutter=true;b.x=Math.sign(b.x)*151;b.vx=0}
  for(const pin of m.pins){
    coast(pin,pin.down?480:890);
    if(pin.down)pin.tilt=Math.min(1,pin.tilt+dt*4.7);
    if(!m.gutter && hit(b,pin,.62)>24)m.sound='pins';
  }
  for(let i=0;i<m.pins.length;i++){
    const a=m.pins[i];
    for(let j=i+1;j<m.pins.length;j++){
      const b=m.pins[j];
      if(hit(a,b,.72)>44)m.sound='pins';
    }
    if(!a.down && speed(a)>184){
      a.down=true;a.turn=Math.atan2(a.vy,a.vx);
    }
  }
  if((b.y<10 && m.pins.every(p=>speed(p)<10)) || m.elapsed>3.6)finishRoll(m);
}
export const holes=[[44,44],[418,44],[44,373],[418,373],[44,702],[418,702]];
export function pool(duel=false){
  const balls=[body(231,549,16)];
  for(let row=0;row<5;row++){
    const n=3-Math.abs(2-row);
    for(let j=0;j<n;j++)balls.push({...body(231+(j-(n-1)/2)*32.5,242-28.5*row,16),id:[1,2,3,4,9,5,6,7,8][balls.length-1]});
  }
  return {...base('pool',.9),balls,sunk:0,shots:12,scratch:false,combo:0,
    duel, player:1, winner:0, inHand:false, target:1, first:0, cushion:false, english:0, drops:[]};
}
// Arcade eight-ball: groups are assigned on the first legal pot. No called pockets.
export function eightBall(){
  const m=pool(true), ids=[1,10,3,4,8,13,11,5,14,7,9,2,15,6,12];
  m.balls.length=1;
  for(let row=0;row<5;row++)for(let j=0;j<=row;j++)
    m.balls.push({...body(231+(j-row/2)*32.5,242-28.5*row,16),id:ids.shift()});
  return {...m,eight:true,solids:0};
}
export function legalBall(m,id){
  if(!m.eight)return id===lowest(m);
  if(!m.solids)return id!==8;
  const own=n=>n!==8&&(n<8)===(m.solids===m.player);
  return m.balls.some(p=>p.id&&!p.gone&&own(p.id))?own(id):id===8;
}
function finishEight(m){
  const foul=m.scratch||!m.first||!m.allowed.includes(m.first)||(!m.cushion&&!m.combo);
  const ids=m.drops.map(b=>b.id).filter(Boolean);
  if(ids.includes(8)){
    m.winner=!foul&&m.allowed.includes(8)?m.player:3-m.player;
    m.phase='over';m.note=m.winner===m.player?'Eight down!':'Early eight or foul';m.sound='win';return;
  }
  if(!foul&&!m.solids&&ids.length)m.solids=ids[0]<8?m.player:3-m.player;
  const again=!foul&&ids.some(n=>(n<8)===(m.solids===m.player));
  if(!again)m.player=3-m.player;
  m.inHand=!!foul;
  ready(m,foul?'Foul · Ball in hand':again?'Shoot again':'Turn passes');
}
export function lowest(m){
  return Math.min(...m.balls.filter(p=>p.id&&!p.gone).map(p=>p.id),10);
}

// Trace ball centres, with the same contact radius, rails and pocket mouths as poolStep.
export function trace(m,from,dx,dy,skip=[]){
  const tx=Math.abs(dx)<1e-8?Infinity:((dx>0?402:60)-from.x)/dx;
  const ty=Math.abs(dy)<1e-8?Infinity:((dy>0?686:60)-from.y)/dy;
  let len=Math.max(0,Math.min(tx,ty)),target=null,pocket=null;
  function contact(x,y,r) {
    const u=x-from.x,v=y-from.y,t=u*dx+v*dy;
    const delta=r*r-(u*dy-v*dx)**2;
    return t>0 && delta>0?Math.max(0,t-Math.sqrt(delta)):Infinity;
  }
  for(const p of m.balls){
    if(p.gone||p===from||skip.includes(p))continue;
    const dist=contact(p.x,p.y,32);
    if(dist<len){len=dist;target=p}
  }
  for(const h of holes){
    const dist=contact(...h,27);
    if(dist<=len){len=dist;pocket=h;target=null}
  }
  return {x:from.x+dx*len,y:from.y+dy*len,target,pocket,vertical:tx<ty};
}
export function guide(m){
  return trace(m,m.balls[0],Math.sin(m.aim),-Math.cos(m.aim));
}
function openSpot(m,ball,x,y){
  return x>=60&&x<=402&&y>=60&&y<=686&&
    holes.every(([u,v])=>Math.hypot(u-x,v-y)>28)&&
    m.balls.every(p=>p===ball||p.gone||Math.hypot(p.x-x,p.y-y)>=32.1);
}
export function placeCue(m,x,y){
  if(!m.inHand||m.phase!=='aim'||!openSpot(m,m.balls[0],x,y))return false;
  Object.assign(m.balls[0],{x,y});return true;
}
function spot(m,ball,y0){
  for(let i=0;i<19;i++){
    const y=60+(y0-60+i*33)%627;
    for(const k of [0,-1,1,-2,2,-3,3,-4,4]){
      const x=231+33*k;
      if(openSpot(m,ball,x,y)){
        Object.assign(ball,body(x,y,16),{gone:false});return;
      }
    }
  }
}
function endShot(m){
  const cue=m.balls[0];
  if(cue.gone)spot(m,cue,549);
  m.english=0;
  if(m.eight)return finishEight(m);
  if(m.duel){
    const nine=m.balls.find(p=>p.id===9);
    const foul=m.scratch?'Scratch':!m.first?'No contact':m.first!==m.target?'Hit '+m.first+' first':
      !m.cushion&&!m.combo?'No rail after contact':'';
    if(foul&&nine.gone){spot(m,nine,242);m.sunk--}
    if(nine.gone){
      m.winner=m.player;m.phase='over';m.note='Legal nine · Player '+m.player+' wins!';m.sound='win';return;
    }
    if(foul||!m.combo)m.player=3-m.player;
    m.inHand=!!foul;
    ready(m,foul?foul+' · Place white, then lock it.':m.combo?'Pocketed '+m.combo+' · Shoot again':'Good hit · Turn passes');
    if(foul)m.sound='miss';
    return;
  }
  if(m.scratch)m.score=Math.max(0,m.score-50);
  const points=m.combo?'+'+m.combo*100+' · ':'';
  ready(m,m.scratch?points+'Scratch · −50':m.combo?points+(m.combo>1?'Multi-ball!':'Ball down!'):
    !m.first?'Miss · No contact':'Hit '+m.first+' · No pocket');
  if(m.sunk===9){m.score+=m.shots*50;m.note='Table cleared!';m.sound='win'}
  if(m.sunk===9||!m.shots)m.phase='over';
}
function poolStep(m){
  const live=m.balls.filter(p=>!p.gone);
  // Four short integrations per tick keep thin cuts accurate even on a full break.
  for(let sub=0;sub<4;sub++){
    for(const p of live){
      if(p.gone)continue;
      coast(p,215,dt/4);
      const hole=holes.find(([x,y])=>Math.hypot(x-p.x,y-p.y)<27);
      if(hole){
        m.drops.push({x:p.x,y:p.y,hole,id:p.id||0,at:m.elapsed});
        p.gone=true;p.vx=0;p.vy=0;
        if(p.id){if(!m.duel)m.score+=100;m.sunk++;m.combo++;m.sound='pocket'}
        else {m.scratch=true;m.sound='miss'}
        continue;
      }
      const vx=rail(p,'x',60,402,.84),vy=rail(p,'y',60,686,.84);
      if(m.first&&(vx||vy))m.cushion=true;
      if(Math.max(vx,vy)>105&&!['pocket','miss'].includes(m.sound))m.sound='rail';
    }
    for(let i=0;i<live.length;i++){
      const a=live[i];if(a.gone)continue;
      for(let j=i+1;j<live.length;j++){
        const b=live[j];if(b.gone)continue;
        const impulse=hit(a,b,.965);
        if(impulse>0 && !a.id&&!m.first){
          m.first=b.id;
          // Residual top/back spin changes the rolling cue's exit along the contact normal.
          const roll=m.english*.37*impulse*Math.exp(-m.elapsed*.64)/32;
          a.vx+=roll*(b.x-a.x);a.vy+=roll*(b.y-a.y);
        }
        if(impulse>40&&!['pocket','miss'].includes(m.sound))m.sound='ivory';
      }
    }
  }
  if((live.every(p=>speed(p)<2)&&m.elapsed-(m.drops.at(-1)?.at??0)>.24)||m.elapsed>7){
    for(const p of live)p.vx=p.vy=0;
    endShot(m);
  }
}

// Coordinates on the angled scoring deck. The ball is captured on the
// descending part of the jump. A glancing hit deflects off the raised lip.
export const rings=[
  {x:-138,y:95,r:34,value:100},{x:138,y:95,r:34,value:100},
  {x:0,y:117,r:38,value:50},{x:0,y:205,r:43,value:40},
  {x:-105,y:248,r:45,value:30},{x:105,y:248,r:45,value:30},
  {x:0,y:320,r:54,value:20}
];
// The lit target changes sides and depth so repeating a full-power shot won't win.
export const circuit=[2,0,5,3,1,4,6,2,1];
export const roller=(spotlight=false)=>({...base('roller',.72),ball:null,remaining:9,last:0,spotlight,streak:0});
export function litRing(m){return m.spotlight?rings[circuit[9-m.remaining]]:undefined}
export function swipe(m,dx,up){
  if(m.phase!=='aim'||!['bowling','roller'].includes(m.kind))return false;
  if(up<42)return false;
  m.power=clamp((up-42)/265,0,1);
  m.aim=clamp(dx/up*(m.kind==='bowling'?2.35:2.7),-1,1);
  return true;
}
export function releaseSpeed(power){return 285+power*400}
function rollStep(m){
  const b=m.ball;
  if(!b.launched){
    coast(b,26);
    if(b.y<=393){b.launched=true;b.vz=-b.vy*.48;b.vy*=.66;m.sound='rail'}
  }else{
    coast(b,8);b.z+=b.vz*dt;b.vz-=900*dt;
    if(b.z<=0 && b.vz<0){
      b.z=0; b.vz*=-.29; b.vy*=.67; b.vx*=.8; b.bounces++;
      m.sound='tick';
    }
    b.vy+=255*dt;
    if(b.y<39){b.y=39;b.vy=Math.abs(b.vy)*.6}
    if(b.z<8 && (b.vz<=0||b.bounces)){
      for(const h of rings){
        const d=Math.hypot(b.x-h.x,b.y-h.y);
        if(d<h.r-9){finishBall(m,h.value,h);return}
        if(d<h.r+6 && b.z<3 && b.bounces && !b.lip){
          const nx=(b.x-h.x)/d,ny=(b.y-h.y)/d;
          const dot=b.vx*nx+b.vy*ny;
          if(dot<0){b.vx-=1.55*dot*nx;b.vy-=1.55*dot*ny;b.lip=true}
        }
      }
    }
    if(b.y>415 || m.elapsed>4.5){finishBall(m,10);return}
  }
  if(rail(b,'x',-173,173,.65))m.sound='rail';
}
function finishBall(m,value,ring){
  const match=m.spotlight&&ring&&litRing(m)===ring;
  m.streak=match?m.streak+1:0;
  const bonus=match?150+25*(m.streak-1):0;
  m.score+=bonus;
  m.last=value;m.score+=value;m.ball=null;m.remaining--;
  m.sound=match||value===100?'win':value>10?'sink':'tick';
  ready(m,match?'Lit! +'+(value+bonus)+' · Streak '+m.streak:value===100?'Jackpot!  +100':'+'+value+' points');
  if(!m.remaining)m.phase='over';
}

export const plush = [
  ['Comet','#ff7053','cat'],['Orbit','#50caff','bear'],['Sprout','#73e693','frog'],
  ['Pop','#ff86bd','bunny'],['Nova','#af90ff','cat'],['Sunny','#ffd04c','bear'],
  ['Mint','#3ce1c8','bunny'],['Berry','#ef557c','frog']
];
export function claw(seed=0){
  const toys=[];
  for(let i=0;i<8;i++){
    const row=i>>2;
    toys.push({...body(151+i%4*86+row*17,462-row*78,39),id:(i+seed)%8});
  }
  return {...base('claw',0),toys,tries:5,car:224,bob:224,v:0,y:110,grip:0,aim:224,held:null,won:null};
}
export function clawRead(m){
  const top=m.toys.filter(t=>!t.collected && Math.abs(t.x-m.bob)<48).sort((a,b)=>a.y-b.y)[0];
  if(Math.abs(m.v)>25||Math.abs(m.car-m.aim)>3||Math.abs(m.car-m.bob)>4)return 'Swinging · Wait for steady';
  if(!top)return 'Empty · Move over a plush';
  const delta=top.x-m.bob;
  return Math.abs(delta)<=26?'Steady · '+plush[top.id][0]+' in reach':delta>0?'Nudge right →':'← Nudge left';
}
function clawStep(m){
  const before=m.car;
  const target=m.phase==='aim'?m.aim:m.phase==='carry'?58:m.car;
  m.car+=clamp(target-m.car,-198*dt,198*dt);
  m.v+=((m.car-m.bob)*72-m.v*8.5)*dt;m.bob+=m.v*dt;
  const loose=m.toys.filter(t=>!t.collected && t!==m.held);
  for(const t of loose){
    t.vy+=960*dt;coast(t,10);rail(t,'x',143,449,.32);
    if(t.y>462){t.y=462;t.vy*=-.18;t.vx*=.87}
  }
  for(let i=0;i<loose.length;i++)for(let j=i+1;j<loose.length;j++)hit(loose[i],loose[j],.18);
  if(m.phase==='aim'||m.phase==='over')return;
  const phase=p=>{m.phase=p;m.elapsed=0};
  if(m.phase==='drop'){
    m.y+=285*dt;
    const t=loose.filter(p=>Math.abs(p.x-m.bob)<48&&p.y<=m.y+54&&p.y>m.y).sort((a,b)=>a.y-b.y)[0];
    if(t||m.y>=417){
      if(t && Math.abs(t.x-m.bob)<=30 && Math.abs(m.v)<100)m.held=t;
      else if(t)t.vx=Math.sign(t.x-m.bob)*110;
      phase('grip');m.sound='clack';
    }
  }else if(m.phase==='grip'){
    m.grip=clamp(m.elapsed*4,0,1);
    if(m.grip===1)phase('lift');
  }else if(m.phase==='lift'){
    m.y=Math.max(110,m.y-275*dt);
    if(m.y===110)phase(m.held?'carry':'return');
  }else if(m.phase==='carry' && Math.abs(before-58)<1 && Math.abs(m.bob-58)<8){
    phase('release');
  }else if(m.phase==='release'){
    m.grip=Math.max(0,1-m.elapsed*5);
    if(!m.grip){m.held.vy=0;phase('chute')}
  }else if(m.phase==='chute'){
    const t=m.held;
    t.vy+=1280*dt;t.y+=t.vy*dt;
    if(t.y>473){
      m.won=t.id;t.collected=true;m.held=null;
      m.score++;m.sound='win';phase('return');
    }
  }else if(m.phase==='return'){
    m.car+=clamp(224-m.car,-275*dt,275*dt);
    if(Math.abs(224-m.car)<1){
      m.grip=0;m.aim=m.car;
      ready(m,m.won===null?'Missed! Center on a toy':plush[m.won][0]+' collected!');
      if(!m.tries)m.phase='over';
    }
  }
  if(m.held && m.phase!=='chute'){m.held.x=m.bob;m.held.y=m.y+54}
}

export function launch(m){
  if(m.phase!=='aim'||m.inHand)return false;
  if(m.record)m.record.push({aim:m.kind==='pool'?Math.atan2(Math.sin(m.aim),Math.cos(m.aim)):m.aim,power:m.power,hook:m.hook,offset:m.offset,english:m.english});
  if(m.eight)m.allowed=m.balls.filter(p=>p.id&&!p.gone&&legalBall(m,p.id)).map(p=>p.id);
  m.note='';m.elapsed=0;m.count++;m.phase='moving';m.sound='release';
  if(m.kind==='bowling'){
    m.ball=body(m.offset,1020,23,2.8);
    m.ball.vy=-(560+620*m.power);
    m.ball.vx=-m.ball.vy*m.aim*.225;
  }else if(m.kind==='pool'){
    const cue=m.balls[0],v=80+1170*m.power;
    m.sound='cue';m.first=0;m.cushion=false;m.drops=[];
    m.target=lowest(m);
    cue.vx=Math.sin(m.aim)*v;cue.vy=-Math.cos(m.aim)*v;
    if(!m.duel)m.shots--;
    m.scratch=false;m.combo=0;
  }else if(m.kind==='roller'){
    const b=m.ball=body(0,750,17);
    b.vy=-releaseSpeed(m.power);b.vx=m.aim*206;b.z=0;b.vz=0;b.bounces=0;
  }else{
    m.tries--;m.phase='drop';m.won=null;
  }
  return true;
}
export function step(m){
  m.elapsed+=dt;
  if(m.kind==='claw'){clawStep(m);return}
  if(m.phase!=='moving')return;
  if(m.kind==='bowling')bowlStep(m);
  if(m.kind==='pool')poolStep(m);
  if(m.kind==='roller')rollStep(m);
}
