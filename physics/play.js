import {laneStroke} from './touch.js?v=touch-1';
import {bowling,roller,claw,launch,step,clamp,dt,plush,swipe,clawRead,litRing} from './simulation.js?v=party-1';
import {renderer,sizes,toy} from './draw.js?v=touch-1';

const games={
  bowling:{make:bowling,action:'BOWL',status:m=>'FRAME '+m.frames.length+' / 3',
    intro:'Swipe up from the ball or tap to aim and press Bowl. Hook curves the shot.'},
  roller:{make:()=>roller(true),action:'ROLL',status:m=>m.remaining+' / 9 BALLS',
    intro:'Swipe up. Hit the lit ring for +150. Keep the streak for bigger bonuses.'},
  claw:{make:()=>claw(Math.floor(Math.random()*8)),action:'DROP',status:m=>m.tries+' / 5 DROPS',
    intro:'Line up with a plush. Let the claw steady, then drop. Collect all eight!'}
};
const set=(el,value)=>{if(el.textContent!==value)el.textContent=value};
const dataKey='bba-plush-v1';
export function mount(root,kind,{store,cues,finish,classic,versus,onStart}){
  const game=games[kind], [w,h]=sizes[kind];
  root.dataset.machine=kind;
  const isClaw=kind==='claw', isLane=kind==='bowling';
  const previous=store.get(dataKey), collection=new Set(Array.isArray(previous)?previous.filter(id=>!!plush[id]&&Number.isInteger(id)):[]);
  const record=lit=>'bba-physics-v1-'+(lit?'spotlight':kind);
  let key=record(kind==='roller');
  let best=Number(store.get(key))||0, m=game.make(), paused=false, dirty=true;
  const range=(name,text,lo,hi,step)=>`<label><span>${text}</span>
    <input type="range" data-field="${name}" min="${lo}" max="${hi}" step="${step}"><output></output></label>`;
  root.innerHTML=`<div class="phy-board"><canvas aria-label="Tap or drag to aim" tabindex="0"></canvas></div>
    <div class="phy-deck">
      <div class="phy-score"><div><small>${isClaw?'WON':'SCORE'}</small><b data-score></b></div>
      <div><small>BEST</small><b data-best></b></div><strong data-round></strong></div>
      ${kind==='roller'?'<div class="roll-mode"><button data-lit>Spotlight</button><button data-original>Original</button></div>':''}
      <div class="machine-light"></div>
      <div class="phy-msg" role="status"></div>
      <div class="phy-controls">
      ${isClaw?range('aim','MOVE',144,448,1):range('aim','AIM',-1,1,.01)}
      ${isClaw?'':range('power','POWER',0,1,.01)}
      ${isLane?range('hook','HOOK',-1,1,.01):''}
      </div>
      <div class="phy-actions"><button class="btn go" data-action></button><button class="btn" data-pause>PAUSE</button></div>
      ${isClaw?'<div class="phy-toys"></div>':''}
      <details class="phy-help"><summary>HOW TO PLAY</summary><p>${game.intro} Tap or drag to aim. Press Space to play and P to pause. Use arrows to aim or adjust power. Controller uses left stick and A.</p>
      <p>Best scores${isClaw?' and plush toys':''} stay on this device. Free play, no tokens.</p></details>
      ${classic?'<div class="phy-legacy"><button class="btn" data-classic>CLASSIC</button><button class="btn" data-vs>CHALLENGE A PLAYER</button></div>':''}
    </div>`;
  const $=s=>root.querySelector(s), canvas=$('canvas'), draw=renderer(canvas,kind,()=>{dirty=true});
  const controls=[...root.querySelectorAll('input')], action=$('[data-action]'), pause=$('[data-pause]');
  const light=$('.machine-light');
  const score=$('[data-score]'), high=$('[data-best]'), round=$('[data-round]'), msg=$('.phy-msg');
  root.style.setProperty('--ratio',w/h);
  if(classic){$('[data-classic]').onclick=classic;$('[data-vs]').onclick=versus}
  if(kind==='roller'){
    for(const btn of root.querySelectorAll('.roll-mode button'))btn.onclick=()=>{
      if(gesture||paused||m.count&&m.phase!=='over')return;
      m=roller(btn.hasAttribute('data-lit'));
      key=record(m.spotlight);best=Number(store.get(key))||0;reported=false;dirty=true
    }
  }
  function shelf(){
    if(!isClaw)return;
    const box=$('.phy-toys');
    box.innerHTML='<strong>PLUSH '+collection.size+' / 8</strong>';
    plush.forEach(([name],id)=>{
      const el=document.createElement('canvas');
      el.width=88;el.height=104;
      const got=collection.has(id);
      el.title=name+(got?' collected':' missing');el.setAttribute('aria-label',el.title);
      if(!got)el.className='missing';
      toy(el.getContext('2d'),id,44,58);
      box.append(el);
    });
  }
  function update(){
    const live=m.phase==='aim'&&!paused, over=m.phase==='over';
    set(score,''+m.score);set(high,''+best);set(round,game.status(m));
    if(kind==='roller'){
      for(const el of root.querySelectorAll('.roll-mode button')){
        el.disabled=paused||!!m.count&&!over;
        el.setAttribute('aria-pressed',String(el.hasAttribute('data-lit')===m.spotlight))
      }
    }
    const ring=litRing(m);
    const sign=isClaw?clawRead(m):isLane?m.pins.length+' standing · Roll '+(m.frames.at(-1).length+1):
      ring?'Lit · '+(ring.x<0?'Left ':ring.x>0?'Right ':'')+ring.value+'  +'+(150+m.streak*25)+' bonus':'Original · Nine balls';
    set(light,gesture?.active?'Release · '+Math.round(m.power*100)+'% power':over?'Round complete':paused?'Paused':live?sign:isClaw?'Drop '+(5-m.tries):'Power '+Math.round(m.power*100)+'%');
    light.classList.toggle('steady',live&&isClaw&&sign.startsWith('Steady'));
    const state={drop:'Dropping…',grip:'Closing…',lift:'Lifting…',carry:'To the chute!',release:'Almost there…',chute:'Almost there…',return:m.won==null?'Coming back…':plush[m.won]?.[0]+' collected!'};
    set(msg,gesture?.swiping?(gesture.active?'Lift to roll. Slide back to cancel.':'Swipe up for power. Lift to cancel.'):paused?'Paused':m.note||state[m.phase]||(live?m.spotlight===false?'Swipe up from the ball. Aim for a top corner for 100.':game.intro:'Rolling…'));
    for(const el of controls){
      const name=el.dataset.field, value=m[name];
      if(Math.abs(+el.value-value)>.0001)el.value=value;
      const charge=Math.round((value-el.min)/(el.max-el.min)*100)+'%';
      if(el.style.getPropertyValue('--charge')!==charge)el.style.setProperty('--charge',charge);
      el.disabled=!live;
      set(el.nextElementSibling,isClaw?Math.round((value-144)/3.04)+'%':Math.round(value*100)+(name==='power'?'%':''));
    }
    action.disabled=paused||(!live&&!over);
    set(action,over?'PLAY AGAIN':live?game.action:'WAIT…');
    pause.disabled=over;set(pause,paused?'RESUME':'PAUSE');
  }
  function toggle(){
    if(m.phase==='over')return;
    cancelGesture();paused=!paused;acc=0;dirty=true;update();
  }
  function fire(){
    if(paused||gesture)return;
    cues.unlock();
    if(!m.count&&!isClaw)m.record=[];
    if(m.phase==='over'){m=kind==='roller'?roller(m.spotlight):game.make();shelf();reported=false}
    else if(!launch(m))return;
    else if(m.count===1)onStart?.(m);
    dirty=true;update();
  }
  action.onclick=fire;pause.onclick=toggle;
  for(const el of controls)el.oninput=()=>{
    if(gesture){dirty=true;return}
    const name=el.dataset.field;
    m[name]=+el.value;dirty=true;update();
  };
  let gesture=null;
  function cancelGesture(){
    if(!gesture)return;
    m.aim=gesture.aim;m.power=gesture.power;gesture=null;dirty=true;
  }
  function point(e){
    if(paused||m.phase!=='aim'||gesture?.id!==e.pointerId)return;
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*w/r.width, y=(e.clientY-r.top)*h/r.height;
    if(gesture.swiping){
      const dx=e.clientX-gesture.x,up=gesture.y-e.clientY;
      const line=e.pointerType==='touch'?laneStroke(dx,up,r.height,h):[dx*w/r.width,up*h/r.height];
      gesture.active=!!line&&swipe(m,...line);
      if(!gesture.active){m.aim=gesture.aim;m.power=gesture.power}
    }else if(isClaw)m.aim=clamp(x,144,448);
    else if(isLane){
      const laneY=clamp((y-90)/.55,150,465);
      m.aim=clamp(((x-240)/(.77+laneY*.00055)-m.hook*92*((1020-laneY)/800)**2)/((1020-laneY)*.225),-1,1);
    }else{
      m.aim=clamp((x-230)/185,-1,1);
    }
    dirty=true;
  }
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||gesture||e.button!==0||paused||m.phase!=='aim')return;
    e.preventDefault();
    const r=canvas.getBoundingClientRect();
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,aim:m.aim,power:m.power,
      swiping:!isClaw&&e.clientY-r.top>r.height*.73};
    canvas.setPointerCapture(e.pointerId);point(e);
  };
  canvas.onpointerup=e=>{
    if(gesture?.id!==e.pointerId)return;
    point(e);const shoot=gesture.active;gesture=null;dirty=true;if(shoot)fire()
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(gesture?.id===e.pointerId)cancelGesture();
  };
  canvas.onpointermove=point;
  function adjust(dx,dy){
    if(gesture||paused||m.phase!=='aim')return;
    m.aim=isClaw?clamp(m.aim+dx*190,144,448):clamp(m.aim+dx,-1,1);
    if(!isClaw)m.power=clamp(m.power-dy,0,1);
    dirty=true;update();
  }
  function keydown(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key===' '||e.key==='Enter'){
      if(e.target.matches('button,summary')&&e.target!==action)return;
      e.preventDefault();if(!e.repeat)fire();
    }else if(e.key.toLowerCase()==='p'){if(!e.repeat)toggle()}
    else if(e.key.startsWith('Arrow')&&!e.target.matches('input')){
      const k=e.shiftKey ? .0025 : .018;
      e.preventDefault();adjust((Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*k,(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*k);
    }
  }
  let pressed=true;
  function gamepad(seconds){
    if(document.hidden||!navigator.getGamepads)return;
    let pad;
    try{pad=Array.from(navigator.getGamepads()).find(p=>p?.mapping==='standard')}catch{return}
    if(!pad)return;
    const now=pad.buttons[0]?.pressed;
    if(now&&!pressed)paused?toggle():fire();
    pressed=now;
    const axis=i=>Math.abs(pad.axes[i])>.17?pad.axes[i]:0;
    if(axis(0)||axis(1))adjust(axis(0)*seconds,axis(1)*seconds*.6);
  }
  function blur(){if(!paused)toggle()}
  let prev=performance.now(),acc=0,raf,reported=false;
  function frame(now){
    const elapsed=clamp((now-prev)/1000,0,.1);
    prev=now;gamepad(elapsed);
    if(!paused&&m.phase!=='over'&&(isClaw||m.phase!=='aim')){
      // Slow just the pin impact so a player can read a split before the reset.
      const impact=isLane&&m.ball&&m.ball.y<299&&m.ball.y>40&&!m.gutter;
      acc+=elapsed*(impact?.46:1);
      while(acc>=dt){
        step(m);acc-=dt;
        if(m.sound){
          cues.play(m.sound);
          if(isClaw&&m.sound==='win'&&m.won!=null){
            collection.add(m.won);store.set(dataKey,[...collection]);shelf();
          }
          m.sound='';
        }
        if(m.phase==='over'||(!isClaw&&m.phase==='aim')){acc=0;break}
      }
      if(m.phase==='over'&&!reported){
        reported=true;best=Math.max(best,m.score);store.set(key,best);finish(m.score,m);
      }else if(m.phase!=='over')reported=false;
      dirty=true;
    }
    if(dirty){draw(m,paused);update();dirty=false}
    raf=requestAnimationFrame(frame);
  }
  shelf();update();raf=requestAnimationFrame(frame);
  window.addEventListener('keydown',keydown);
  window.addEventListener('blur',blur);
  window.addEventListener('resize',cancelGesture);
  const visibility=()=>{if(document.hidden)blur()};
  document.addEventListener('visibilitychange',visibility);
  return ()=>{
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown',keydown);
    window.removeEventListener('blur',blur);
    window.removeEventListener('resize',cancelGesture);
    document.removeEventListener('visibilitychange',visibility);
  };
}
