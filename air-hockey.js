import {malletY,renderScale} from './physics/touch.js?v=touch-1';
import {arenaPainter} from './physics/arena.js?v=touch-1';
// Arcade Physics • solo air hockey. All motion is in rink units, independent of screen size.
export const STEP = 1/120;
const W=400,H=600,CX=W/2,CY=H/2, PAD=27, PUCK=15, GOAL=81;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const disc=(x,y)=>({x,y,vx:0,vy:0});

const levels={
  Chill:{guard:170,rush:216,lead:.025,error:34},
  Arcade:{guard:255,rush:315,lead:.078,error:19},
  Pro:{guard:340,rush:425,lead:.118,error:8}
};
export function newMatch(level='Arcade'){
  return { player:disc(CX,506), cpu:disc(CX,94), puck:disc(CX,CY),
    you:0, them:0, target:{x:CX,y:506}, phase:'ready', hold:0, slow:0, clock:0,
    jam:0, serve:1, event:'',level, rally:0, longest:0, banked:false, bankGoal:false };
}

export function serve(m){
  if(m.phase!=='ready') return;
  const p=m.puck;
  p.x=CX;p.y=CY;m.rally=0;m.banked=m.bankGoal=false;
  p.vx=Math.sin((m.you+m.them)*2.4+.47+m.clock*.08)*140;
  p.vy=260*m.serve;
  m.phase='live';m.slow=0;m.jam=0;m.event='';
}

function move(p,x,y,speed){
  const dx=x-p.x, dy=y-p.y, scale=Math.min(1,speed*STEP/(Math.hypot(dx,dy)||1));
  p.vx=dx*scale/STEP;p.vy=dy*scale/STEP;
  p.x+=p.vx*STEP;p.y+=p.vy*STEP;
}
function knock(p,a,r,bounce){
  const x=p.x-a.x,y=p.y-a.y,d=Math.hypot(x,y);
  if(d>=r) return false;
  const nx=d?x/d:0,ny=d?y/d:(a.y>CY?-1:1);
  p.x=a.x+nx*r;p.y=a.y+ny*r;
  const closing=(p.vx-a.vx)*nx+(p.vy-a.vy)*ny;
  if(closing>=0) return false;
  p.vx-=bounce*closing*nx;p.vy-=bounce*closing*ny;
  return true;
}
const posts=[0,H].flatMap(y=>[disc(CX-GOAL,y),disc(CX+GOAL,y)]);
export function tick(m){
  m.event='';
  if(m.phase==='over'||m.phase==='ready') return;
  if(m.phase==='point'){
    if((m.hold-=STEP)<=0){
      Object.assign(m.player,disc(CX,506));Object.assign(m.cpu,disc(CX,94));
      m.target.x=CX;m.target.y=506;
      m.phase='ready';serve(m);
    }
    return;
  }
  m.clock+=STEP;
  const p=m.puck, a=m.cpu;
  move(m.player,clamp(m.target.x,PAD,W-PAD),clamp(m.target.y,CY+PAD,H-PAD),980);
  if(m.remote){
    move(a,clamp(m.remote.x,PAD,W-PAD),clamp(m.remote.y,PAD,CY-PAD),980);
  }else{
    // The keeper tracks a moving shot, then commits to a return on its own half.
    const opponent=levels[m.level];
    const retreat=p.y>CY+20 || (p.vy>145 && p.y>170);
    const aim=retreat ? CX+(p.x-CX)*.38 : p.x+clamp(p.vx*opponent.lead,-42,42);
    const reach=retreat ? 83 : p.y-23;
    const behind = p.y<a.y && Math.abs(p.x-a.x)<56;
    const target = behind ? (p.x>CX ? p.x-70 : p.x+70) : aim+Math.sin(m.clock*4.2)*opponent.error;
    move(a,clamp(target,PAD,W-PAD),clamp(reach,PAD,CY-PAD),retreat?opponent.guard:opponent.rush);
  }
  p.x+=p.vx*STEP;p.y+=p.vy*STEP;
  p.vx*=.99935;p.vy*=.99935;
  for(const pad of [m.player,a]) if(knock(p,pad,PAD+PUCK,1.86)){
    m.event='hit';m.banked=false;
    m.longest=Math.max(m.longest,++m.rally);
  }
  for(const post of posts) if(knock(p,post,PUCK+4,1.94))m.event='rail';
  if(p.x<PUCK || p.x>W-PUCK){
    m.banked=true;
    p.x=clamp(p.x,PUCK,W-PUCK);
    p.vx=(p.x===PUCK?1:-1)*Math.abs(p.vx)*.96;m.event='rail';
  }
  if(Math.abs(p.x-CX)>=GOAL && (p.y<PUCK || p.y>H-PUCK)){
    p.y=clamp(p.y,PUCK,H-PUCK);
    p.vy=(p.y===PUCK?1:-1)*Math.abs(p.vy)*.96;m.event='rail';
  }
  if(p.y< -PUCK || p.y>H+PUCK){
    const win=p.y<0;m.bankGoal=m.banked&&m.rally>0;
    if(win)m.you++;else m.them++;
    m.serve=win?-1:1;
    m.phase=Math.max(m.you,m.them)>=5?'over':'point';m.hold=1.08;
    m.event=win?'goal':'against';return;
  }
  // A striker cannot squeeze the disc through a solid rail. Back it off
  // across the contact normal and send the disc along the open edge.
  const closePad = p.y<CY?a:m.player;
  if(Math.hypot(p.x-closePad.x,p.y-closePad.y)<PAD+PUCK-.15){
    const edgeX=p.x<=PUCK||p.x>=W-PUCK, edgeY=p.y<=PUCK||p.y>=H-PUCK;
    if(edgeX){
      closePad.x=p.x===PUCK ? PUCK*2+PAD : W-PUCK*2-PAD;
      p.vy=(p.y<CY?1:-1)*Math.max(Math.abs(p.vy),270);
      p.vx=p.x===PUCK?75:-75;
    }else if(edgeY){
      closePad.y=p.y===PUCK ? PUCK*2+PAD : H-PUCK*2-PAD;
      p.vx=(p.x<CX?1:-1)*Math.max(Math.abs(p.vx),280);
      p.vy=p.y===PUCK?40:-40;
    }
  }
  const v=Math.hypot(p.vx,p.vy);
  if(v>960){p.vx*=960/v;p.vy*=960/v}
  // Re-serve a dead puck or a trapped horizontal rally.
  m.slow=v<55||Math.abs(p.vy)<12?m.slow+STEP:0;
  m.jam=(p.x<45||p.x>W-45||p.y<45||p.y>H-45)?m.jam+STEP:0;
  if(m.slow>2.4||m.jam>1.25){m.serve=p.y>CY?1:-1;m.phase='ready';serve(m)}
}

// Single mount per panel. No listeners, timers or game state survive a close.
export function mountHockey(root,cues,done,onStart){
  root.innerHTML=`<style>
    .ice{display:flex;align-items:center;justify-content:center;gap:20px;clear:both}
    .ice-surface{display:contents}
    .ice canvas{display:block;width:min(100%,45dvh,406px);aspect-ratio:11/16;touch-action:none;cursor:crosshair;outline:2px solid var(--gold);border-radius:9px}
    .ice aside{width:205px;font-size:10px}.ice strong{display:block;font:24px var(--big);color:white}
    .ice .pts{display:flex;gap:10px;text-align:center;justify-content:space-around;line-height:2}
    .ice .pts span{flex:1;background:#3e1524;border-bottom:3px solid #ff4164;padding:6px}
    .ice .pts span+span{background:#13203b;border-color:#50ddff}
    .ice .levels{display:flex;gap:3px;grid-column:1/-1;margin:6px 0}
    .ice .levels button{flex:1;font:12px var(--big);padding:7px 0;cursor:pointer;border-radius:5px;background:#15162b;color:#eee;border:1px solid #654653}
    .ice .levels [aria-pressed=true]{background:#ffd24c;color:#1e0f12}
    .ice .rallies{font:13px var(--big);color:#89e7fc;text-align:center;grid-column:1/-1}
    .ice .btn{width:100%;min-height:40px;margin:4px 0}.ice .hint{font:600 15px/1.35 system-ui,sans-serif;margin:12px 0}
    @media(max-width:590px) and (orientation:portrait){
      .ice{flex-direction:column;gap:10px}.ice canvas{width:min(100%,36dvh)}
      .ice aside{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:6px}
      .ice .pts,.ice .hint,.ice [data-vs]{grid-column:1/-1}.ice .pts strong{display:inline;font-size:19px}
      .ice .pts span{padding:0}.ice .btn{font-size:9px;margin:0}.ice .hint{font-size:13px;margin:0}
    }
    @media(max-height:520px) and (orientation:landscape){.ice{gap:12px}.ice aside{width:245px}.ice canvas{width:43dvh}.ice .hint{font-size:12px;margin:3px}.ice .btn{min-height:28px;margin:2px 0}.ice .pts span{padding:0}.ice .pts strong{display:inline;font-size:18px}}
  </style>
  <div class="ice"><div class="ice-surface"><canvas tabindex="0" width="880" height="1280" aria-label="Air hockey. Defend the lower, red goal. Drag or use the arrow keys."></canvas></div>
  <aside><div class="pts" aria-live="polite"><span>YOU <strong>0</strong></span><span>CPU <strong>0</strong></span></div>
  <div class="levels" role="group" aria-label="CPU skill"><button>Chill</button><button>Arcade</button><button>Pro</button></div>
  <div class="rallies"></div>
  <p class="hint">Drag to defend red. Score 5 on blue to win. Arrows or left stick also work.</p>
  <button class="btn go" data-play>SERVE</button><button class="btn" data-classic>CLASSIC</button><button class="btn" data-vs>CHALLENGE A PLAYER</button>
  </aside></div>`;
  const cv=root.querySelector('canvas'), ctx=cv.getContext('2d');
  if(!ctx)throw Error('No 2D canvas');
  const scale=renderScale();
  cv.width=440*scale;cv.height=640*scale;
  ctx.scale(scale,scale);ctx.translate(20,20);
  let dirty=true;
  const paint=arenaPainter(scale,()=>{dirty=true}), run=root.querySelector('[data-play]'), pts=root.querySelectorAll('strong');
  const keys=new Set(), ctl=new AbortController(), opt={signal:ctl.signal};
  const trail=[], reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let flash=null, m=newMatch(), paused=false, finger=null, raf=0, last=0, acc=0, padDown=false, soundAt=0;
  const settings=root.querySelectorAll('.levels button'),stats=root.querySelector('.rallies');
  function rally(){
    const line='Rally '+m.rally+'  ·  Longest '+m.longest;
    if(stats.textContent!==line)stats.textContent=line;
  }
  const sync=()=>{
    dirty=true;rally();
    for(const btn of settings){
      btn.disabled=m.phase!=='ready'&&m.phase!=='over';
      btn.setAttribute('aria-pressed',String(m.level===btn.textContent))
    }
    pts[0].textContent=m.you;pts[1].textContent=m.them;
    run.textContent=paused?'RESUME':m.phase==='over'?'REMATCH':m.phase==='ready'?'SERVE':'PAUSE';
  };
  function toggle(){
    if(m.phase==='over'){m=newMatch(m.level);trail.length=0;flash=null;acc=0}
    if(m.phase==='ready'){serve(m);onStart?.(m.level)}else paused=!paused;
    last=0;sync();
  }
  for(const btn of settings)btn.onclick=()=>{m.level=btn.textContent;sync()};
  run.onclick=toggle;
  function target(e){
    const r=cv.getBoundingClientRect();
    m.target.x=(e.clientX-r.left)*440/r.width-20;
    m.target.y=(e.clientY-r.top)*640/r.height-20;
    if(e.pointerType==='touch')m.target.y=malletY(m.target.y,r.height);
  }
  cv.onpointerdown=e=>{
    if(finger!==null||!e.isPrimary||e.button!==0)return;
    e.preventDefault();cv.focus({preventScroll:true});
    if(m.phase==='over'||paused||m.phase==='ready')toggle();
    finger=e.pointerId;cv.setPointerCapture(finger);target(e);
  };
  cv.onpointermove=e=>{if(finger===e.pointerId&&!paused)target(e)};
  cv.oncontextmenu=e=>e.preventDefault();
  cv.onpointercancel=cv.onlostpointercapture=cv.onpointerup=e=>{
    if(finger===e.pointerId)finger=null;
  };
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.key.toLowerCase();
    if([' ','enter','p'].includes(k)){
      if(k!=='p'&&e.target.tagName==='BUTTON')return;
      e.preventDefault();if(!e.repeat)toggle();return;
    }
    if(!['arrowleft','arrowright','arrowup','arrowdown','a','d','w','s'].includes(k))return;
    e.preventDefault();keys.add(k);
    if(m.phase==='ready') toggle();
  },opt);
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),opt);
  function suspend(){
    finger=null;keys.clear();last=acc=0;
    if(m.phase==='live'||m.phase==='point'){paused=true;sync()}
  }
  window.addEventListener('blur',suspend,opt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()},opt);
  window.addEventListener('resize',()=>{if(finger!==null)suspend()},opt);
  function input(dt){
    const key=(a,b)=>Number(keys.has(a)||keys.has(b));
    let dx=key('d','arrowright')-key('a','arrowleft'),dy=key('s','arrowdown')-key('w','arrowup');
    let pad;
    try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')}catch{}
    if(pad){
      const press=pad.buttons[0]?.pressed;
      if(press&&!padDown)toggle();padDown=press;
      const axis=n=>Math.abs(pad.axes[n])>.18?pad.axes[n]:0;
      dx+=axis(0);dy+=axis(1);
    }
    if((dx||dy)&&!paused){
      const step=dt*570/Math.max(1,Math.hypot(dx,dy));
      m.target.x=m.player.x+dx*step;m.target.y=m.player.y+dy*step;
    }
  }
  function frame(now){
    const dt=last?Math.min(.05,(now-last)*.001):0;last=now;
    input(dt);
    if(!paused&&m.phase!=='ready'&&m.phase!=='over'){
      dirty=true;acc+=dt;
      while(acc>=STEP){
        tick(m);acc-=STEP;
        if(!reduced && m.event)flash={x:m.puck.x,y:m.puck.y,goal:m.event==='goal'||m.event==='against',age:0};
        if(m.event==='goal'||m.event==='against'){
          trail.length=0;sync();cues.play(m.event==='goal'?'cabinet':'return');
          if(m.phase==='over')done(m.you,m.them,m.longest);
        }else if(m.event&&now>soundAt){cues.play(m.event==='hit'?'select':'step');soundAt=now+70}
      }
      if(!reduced&&m.phase==='live'){trail.push([m.puck.x,m.puck.y]);if(trail.length>7)trail.shift()}
    }
    if(flash&&!paused){
      dirty=true;
      if((flash.age+=dt/(flash.goal ? .48 : .20))>=1)flash=null;
    }
    if(dirty){rally();paint(ctx,m,paused,trail,flash);dirty=false}
    raf=requestAnimationFrame(frame);
  }
  sync();raf=requestAnimationFrame(frame);
  return ()=>{ctl.abort();cancelAnimationFrame(raf);cv.onpointerdown=cv.onpointermove=cv.onpointercancel=cv.onpointerup=cv.onlostpointercapture=null};
}
