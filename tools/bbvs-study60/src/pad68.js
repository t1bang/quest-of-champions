// ---- Study 68. Phone controls: a stick, four buttons, and one gold button that appears when it can be used. ----
var pad68=(()=>{
 const box=document.createElement('div');box.id='pad68';
 const I=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
 const B=[['punch','Punch','M5 10V8.1a1.6 1.6 0 0 1 3.2 0V7.3a1.6 1.6 0 0 1 3.2 0V7.1a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3.2 0V13.5c0 3.8-2.5 6.3-6.4 6.3S5 17.300 5 13.500zM5 11.900h7.300a1.9 1.9 0 0 1 0 3.800H9'],['kick','Kick','M5 3.200 9.700 3.200 10 11.300 19 14.700A2.700 2.700 0 0 1 20.800 17.200V20H6.700L4.600 17.300ZM4.700 16.400 20.700 16.400'],['guard','Guard','M12 3 19.300 5.700V11.200C19.300 15.800 16.400 19 12 20.800 7.600 19 4.700 15.800 4.700 11.200V5.700Z'],['special','Special','M13.400 2.500 5.400 13.500H10.900L10 21.500 18.800 10.200H13Z']];
 const st=document.createElement('style');st.textContent=`
 #touch #buttons{display:none}#touch{--u:min(20vh,10.6vw,104px)}
 #pad68{position:absolute;right:max(3.2%,var(--safeR));bottom:max(6.5%,var(--safeB));width:calc(2.36*var(--u));height:calc(2.3*var(--u));pointer-events:none}
 #pad68 button{position:absolute;width:var(--u);height:var(--u);border-radius:50%;pointer-events:auto;touch-action:none;display:grid;place-items:center;align-content:center;color:#fff;border:calc(.035*var(--u)) solid var(--c);background:radial-gradient(circle at 38% 24%,color-mix(in srgb,var(--c) 82%,#101a30 18%),color-mix(in srgb,var(--c) 26%,#0a1122ee) 78%);box-shadow:0 .2em .7em #0007,inset 0 0 0 .1em #060b18;font:italic 700 calc(.175*var(--u))/1 O,Oswald,Impact,sans-serif;letter-spacing:.03em;text-transform:uppercase;text-shadow:0 .08em .12em #000a;transition:transform .06s;-webkit-tap-highlight-color:transparent}
 #pad68 button svg{width:calc(.46*var(--u))!important;height:calc(.46*var(--u))!important;fill:none;stroke:#fff;stroke-width:1.9;stroke-linejoin:round;stroke-linecap:round;margin-bottom:.12em;filter:drop-shadow(0 .06em .05em #0009)}
 #pad68 button.down{transform:scale(.9);background:radial-gradient(circle at 40% 30%,#fff,var(--c) 70%)}
 #pad68 .b-punch{--c:#ff8b2e;right:calc(1.1*var(--u));bottom:0;width:calc(1.18*var(--u));height:calc(1.18*var(--u))}
 #pad68 .b-kick{--c:#35a7ff;right:0;bottom:calc(.36*var(--u))}
 #pad68 .b-guard{--c:#93a8c4;right:calc(1.32*var(--u));bottom:calc(1.27*var(--u));width:calc(.92*var(--u));height:calc(.92*var(--u))}
 #pad68 .b-special{--c:#b56bff;right:calc(.18*var(--u));bottom:calc(1.42*var(--u));width:calc(.92*var(--u));height:calc(.92*var(--u))}
 #pad68 .b-special:before{content:"";position:absolute;inset:calc(-.085*var(--u));border-radius:50%;background:conic-gradient(#ffd84a calc(var(--f,0)*360deg),#0a112299 0);-webkit-mask:radial-gradient(closest-side,transparent 88%,#000 89%);mask:radial-gradient(closest-side,transparent 88%,#000 89%)}
 #pad68 .b-special.dry svg,#pad68 .b-special.dry span{opacity:.45}
 #pop68{position:absolute;right:max(3.2%,var(--safeR));bottom:calc(max(6.5%,var(--safeB)) + 2.62*var(--u));min-width:calc(1.9*var(--u));padding:.42em .8em .44em;pointer-events:auto;touch-action:none;transform:skewX(-10deg);color:#14100a;background:linear-gradient(180deg,#fff0a8,#ffb52e);border:.09em solid #fff;box-shadow:0 0 0 .12em #0a0f1e,0 0 1.1em #ffb52e99;font:italic 700 calc(.33*var(--u))/1 O,Oswald,Impact,sans-serif;text-transform:uppercase;animation:pop68 .38s ease-in-out infinite alternate}#pop68[hidden]{display:none}#pop68.break{background:linear-gradient(180deg,#d8fbff,#48cfff)}
 @keyframes pop68{to{transform:skewX(-10deg) scale(1.06)}}
 #touch #stick{--s:calc(.93*var(--u));bottom:max(6.5%,var(--safeB))!important;left:max(3.4%,var(--safeL))}
 #touch.solo68 :is(#stick,.b-kick,.b-guard,.b-special,#pop68){visibility:hidden}#touch.solo68 .b-punch{transform:scale(1.22);box-shadow:0 0 0 .2em #0a0f1e,0 0 1.4em #ffb52e}#touch.solo68 .b-punch.down{transform:scale(1.08)}
 body #touch:not([hidden])~#tools{bottom:max(1.6%,var(--safeB));gap:6px}body #touch:not([hidden])~#tools :is(#photo,#audio){display:none}body #touch:not([hidden])~#tools #pause{font-size:0;padding:.7rem .95rem!important}body #touch:not([hidden])~#tools #pause:before{content:"II";font:italic 700 15px/1 O,Impact,sans-serif;letter-spacing:.08em}
 @media(orientation:portrait){#touch{--u:min(20.5vw,10.4vh,112px)}#pad68,#touch #stick{bottom:max(7%,calc(var(--safeB) + 44px))!important}#pop68{bottom:calc(max(7%,calc(var(--safeB) + 44px)) + 2.5*var(--u))}body:has(#touch:not([hidden])) #clashPanel{bottom:calc(max(7vh,var(--safeB) + 44px) + 1.62*20.5vw)!important}}
 body:has(#touch:not([hidden])) #lock67{bottom:max(24vh,calc(var(--safeB,0px) + 90px))}@media(orientation:portrait){body:has(#touch:not([hidden])) #lock67{bottom:38vh}}
 @media(prefers-reduced-motion:reduce){#pop68{animation:none}}`;document.head.append(st);
 const touch=document.querySelector('#touch'),stick=document.querySelector('#stick'),pop=document.createElement('button'),el={};pop.id='pop68';pop.type='button';pop.hidden=true;
 for(const [id,label,d] of B){const b=document.createElement('button');b.type='button';b.className='b-'+id;b.setAttribute('aria-label',label);b.innerHTML=I(d)+`<span>${label}</span>`;box.append(b);el[id]=b}
 touch.append(box,pop);
 // ---------- strings: tap to combo, switch buttons on the third hit to launch ----------
 let hist=[],prev=null,since=9,ptr={},charge=0,popKey='';
 const END=new Set(['l','o','launch']);
 function next(btn){const f=ae,P=btn==='punch';if(zt&&dn?.air)return P?'j':'o';
  if(f.y>.2&&(f.carry>0||f.airHits>0||Co.y>.4))return f.airHits>=3?(P?'l':'o'):P?(hist.at(-1)==='j'?'k':'j'):(hist.at(-1)==='u'?'i':'u');
  const h=(f.att||since<.42)&&!END.has(hist.at(-1))?hist:[],n=h.length;
  if(!n)return P?'j':'u';
  if(n===1)return P?'k':'i';
  const was='jkl'.includes(h.at(-1));return was===P?(P?'l':'o'):'launch'}
 function hit(btn){const lock=duel67.on||Zf.duel;if(lock){sf.j=1;return}
  if(ae.window>0&&ae.window<.62&&ae.flow>=1&&!ae.chase){sf.space=1;return}
  if(Ag.shift){btn==='punch'?sf.z=1:sf.skill=1;return}
  sf.raw68=1;sf[next(btn)]=1}
 const live=()=>ve==='fight'&&!_t;
 function down(id,e){if(!live())return;const b=el[id];try{b.setPointerCapture(e.pointerId)}catch(_){}
  ptr[id]={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),up:false};b.classList.add('down');g3.input();navigator.vibrate&&l7&&navigator.vibrate(8);
  if(id==='punch'){Ag.j=true;hit('punch')}else if(id==='kick')hit('kick');else if(id==='guard'){Ag.shift=true;sf.shift=1}}
 function move(id,e){const p=ptr[id];if(!p||p.id!==e.pointerId||p.up)return;if(id!=='guard'&&id!=='special'&&p.y-e.clientY>.42*box.clientHeight/2.3){p.up=true;if(id==='punch'){sf.launch=1;Ag.j=false}else{Ag.r=true;setTimeout(()=>{Ag.r=false},230)}}}
 function up(id,e){const p=ptr[id];if(!p||p.id!==e.pointerId)return;el[id].classList.remove('down');delete ptr[id];
  if(id==='punch')Ag.j=false;if(id==='guard')Ag.shift=false;
  if(id==='special'){Ag.v=false;if(live()&&performance.now()-p.t<260)special()}}
 // Direction plus Special, the way most fighters do it.
 function special(){if(zt&&dn?.air){sf.e=1;return}if(Ag.shift){sf.command=1;return}const x=Na.x,y=Na.y,f=ae.flow;if(f<.98){f>=.25?sf.ki=1:Ss('HOLD SPECIAL TO CHARGE',.6);return}
  if(y>.5)sf.e=1;else if(y<-.5&&f>=1.98)sf.beam=1;else if(Math.abs(x)>.55)sf.skill=1;else sf.q=1}
 for(const id in el){const b=el[id];b.onpointerdown=e=>{e.preventDefault();down(id,e)};b.onpointermove=e=>move(id,e);b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>up(id,e);b.oncontextmenu=e=>e.preventDefault()}
 pop.onpointerdown=e=>{e.preventDefault();if(live()&&popKey){sf[popKey]=1;g3.input();pop.hidden=true}};
 // ---------- double flick on the stick dashes ----------
 let out=false,last={t:-9999,x:0,y:0};const neutral=()=>{out=false};
 const flick=e=>{const r=stick.getBoundingClientRect(),X=(e.clientX-r.left-r.width/2)/(.35*r.width),Y=-(e.clientY-r.top-r.height/2)/(.35*r.height),m=Math.hypot(X,Y);if(m<.42)out=false;else if(m>.74&&!out){out=true;const t=performance.now(),x=X/m,y=Y/m;if(t-last.t<320&&x*last.x+y*last.y>.75){sf.space=1;last.t=-9999;}else last={t,x,y}}};
 stick.addEventListener('pointerdown',flick);stick.addEventListener('pointermove',flick);stick.addEventListener('lostpointercapture',neutral);stick.addEventListener('pointerup',neutral);
 function tick(dt){since+=dt;const f=ae;if(f.att&&f.att!==prev){const k=f.att.key;prev=f.att;if(since>.42||END.has(hist.at(-1)))hist=[];hist.push(k);since=0}if(f.att)since=0;if(f.stun>0)hist=[];
  if(!Nn||touch.hidden)return;
  touch.classList.toggle('solo68',!!(duel67.on||Zf.duel));
  const sp=ptr.special;Ag.v=!!(sp&&performance.now()-sp.t>=260&&!f.stun);
  el.special.style.setProperty('--f',(f.flow/3).toFixed(3));el.special.classList.toggle('dry',f.flow<.25);
  let k='',t='';if(!duel67.on&&!Zf.duel&&ve==='fight'){if(f.window>0&&f.window<.62&&f.flow>=1&&!f.chase)k='space',t='Chase!';else if(f.stun>0&&f.flow>=rule68.breakCost&&Co.combo>=2&&!f.down67)k='c',t='Break out';else if(f.flow>=2.99&&!f.stun&&!f.att?.skill&&!f.beam&&!f.signature)k='t',t='Ultimate'}
  if(k&&lesson68.on&&!lesson68.allow(k))k='';if(k!==popKey||!k!==pop.hidden){popKey=k;pop.hidden=!k;if(k){pop.textContent=t;pop.className=k==='c'?'break':''}}}
 function clear(){for(const id in ptr){el[id].classList.remove('down')}ptr={};hist=[];popKey='';pop.hidden=true}
 const W=[[/HOLD JAB\s+→\s+DASH\s+→\s+KICK/,'TAP PUNCH  •  THEN KICK TO LAUNCH'],[/BLOCK OR BEAM/,'GUARD   /   BACK + SPECIAL TO CLASH'],[/FORWARD \+ DASH/,'FLICK FORWARD TWICE'],[/^DASH\s+•\s+AIR CHASE/,'! CHASE  •  TAP PUNCH'],[/CHASE\s+•\s+DASH/,'CHASE  •  TAP PUNCH'],[/^KI\s+•\s+TAP TO FIRE.*/,'HOLD SPECIAL TO CHARGE'],[/DASH TO BRAKE/,'GUARD TO BRAKE'],[/LAUNCH\s+•\s+AIR LIFT/,'SWIPE UP ON PUNCH  •  AIR LIFT'],[/HEAVY\s+\/\s+KICK/,'PUNCH   /   KICK'],[/TAP POWER/,'SPECIAL'],[/\s+\/\s+HOLD\s+•\s+ULTIMATE/,''],[/BLOCK \+ HEAVY/,'FORWARD + SPECIAL'],[/\bJAB\b/g,'PUNCH'],[/\bBLOCK\b/g,'GUARD']];
 const words=t=>{for(const [a,b] of W)t=t.replace(a,b);return t};
 const HELP={'Move list':'Menu → Move list','Close combo':'Guard + Punch','Skill · 1 Flow':'Guard + Kick','Roster · Menu':'Menu → Roster','In, out, circle':'Stick','Fly up / drop':'Swipe up on Kick','Punches':'Punch','Kicks':'Kick','Launch':'Punch, Punch, Kick','Dash / chase':'Flick stick twice / Chase','Homing rush':'Flick forward twice','Dodge':'Flick sideways twice','Guard':'Hold Guard','Signature rush':'Forward + Special','Quick rise':'Tap Guard','Fighter power':'Special','Unique strike · Free':'Guard + Special','Ki blast · Hold to charge':'Special with low energy','Air lift · 1 Flow':'Swipe up on Punch','Air drive / spike':'4th air hit: Punch / Kick','Beam · 2 Flow':'Back + Special','Power clash':'Tap Punch','Ultimate':'Gold button at full energy','Charge / escape':'Hold Special / Break out','Photo mode':'Pause','Training at rail':'Rail + Punch'};
 for(const r of document.querySelectorAll('.help-table tbody tr')){const h=HELP[r.cells[0].textContent.trim()];if(h&&r.cells[3])r.cells[3].textContent=h}
 return {tick,clear,words,next,get hist(){return hist},el,box}
})();
