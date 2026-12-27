// ---- Study 67. Fist lock, eye cut-ins, match stats, dirt that builds up. ----
var duel67=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,el=(t,id,h='')=>{const e=document.createElement(t);e.id=id;e.innerHTML=h;document.body.append(e);return e};
 const st=document.createElement('style');st.textContent=`
 #lock67{position:fixed;left:50%;bottom:max(12vh,calc(var(--safeB,0px) + 40px));width:min(74vw,68vh,560px);transform:translateX(-50%) skewX(-10deg);z-index:7;pointer-events:none;text-align:center;font:italic 700 clamp(20px,min(5.6vw,5.4vh),46px)/1 O,Oswald,Impact,sans-serif;text-transform:uppercase;color:#fff;-webkit-text-stroke:.09em #090e1f;paint-order:stroke fill}
 #lock67[hidden]{display:none}#lock67 b{display:block;margin-bottom:.32em}#lock67 b kbd{font:inherit;font-size:.72em;-webkit-text-stroke:0;color:#0b1020;background:#fff;padding:.12em .42em;margin-left:.3em}
 #lock67 .bar{position:relative;height:.86em;background:#101830;border:.1em solid #fff;box-shadow:0 0 0 .1em #090e1f,0 .2em .5em #0009;overflow:hidden}#lock67 .bar i,#lock67 .bar u,#lock67 .bar em{position:absolute;top:0;bottom:0;display:block}
 #lock67 .bar i{left:0;background:linear-gradient(90deg,var(--a),#fff)}#lock67 .bar u{background:#ffc93d}#lock67 .bar u:after{content:"";position:absolute;inset:0 38%;background:#fff3b0}#lock67 .bar em{width:.2em;margin-left:-.1em;background:#fff;box-shadow:0 0 0 .07em #090e1f}
 #lock67.good b{color:#ffd84a}#lock67.best b{color:#8dfbff}#lock67.miss b{color:#ff8d9f}
 #eyes67{position:fixed;left:-4vw;right:-4vw;top:21vh;height:clamp(64px,15vh,150px);z-index:6;pointer-events:none;overflow:hidden;opacity:0;transform:rotate(-3.2deg) scaleY(0);background:var(--c);border-block:clamp(2px,.5vh,5px) solid #fff;box-shadow:0 0 0 clamp(2px,.4vh,4px) #090e1f}
 #eyes67 canvas{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}#eyes67:after{content:"";position:absolute;top:0;bottom:0;width:26%;left:-30%;background:linear-gradient(90deg,transparent,#fffc,transparent);transform:skewX(-24deg)}
 #eyes67.on{animation:eyes67 .66s cubic-bezier(.1,.9,.2,1) both}#eyes67.on canvas{animation:pan67 .66s linear both}#eyes67.on:after{animation:glint67 .5s .08s ease-out both}#eyes67.r{transform:rotate(3.2deg) scaleY(0)}#eyes67.r.on{animation-name:eyes67r}
 @keyframes eyes67{0%{opacity:1;transform:rotate(-3.2deg) scaleY(0)}16%,80%{opacity:1;transform:rotate(-3.2deg) scaleY(1)}100%{opacity:1;transform:rotate(-3.2deg) scaleY(0)}}@keyframes eyes67r{0%{opacity:1;transform:rotate(3.2deg) scaleY(0)}16%,80%{opacity:1;transform:rotate(3.2deg) scaleY(1)}100%{opacity:1;transform:rotate(3.2deg) scaleY(0)}}
 @keyframes pan67{from{transform:scale(1.12) translateX(-2.5%)}to{transform:scale(1.04) translateX(2%)}}@keyframes glint67{to{left:110%}}
 #stats67{position:absolute;left:50%;top:46.4%;transform:translate(-50%,-50%) skewX(-10deg);display:flex;gap:clamp(5px,.7vw,12px);white-space:nowrap}#stats67[hidden]{display:none}#stats67 div{background:#0b1226e0;border-left:.22em solid #ffb347;padding:.32em .8em .36em;font:700 clamp(8px,min(1.02vw,1.8vh),16px)/1.15 S,Arial,sans-serif;letter-spacing:.06em;color:#c9d6ea;text-transform:uppercase}#stats67 b{display:block;font:700 1.75em/1.05 O,Impact,sans-serif;color:#fff;letter-spacing:0}
 #tip.now67{color:#0b1020;text-shadow:none;background:linear-gradient(90deg,#ffd24a,#fff0a8);font-size:clamp(13px,min(1.7vw,3vh),30px);transform:translateX(-50%) skewX(-10deg);box-shadow:0 0 0 .14em #090e1f;animation:now67 .34s ease-in-out infinite alternate}@keyframes now67{to{transform:translateX(-50%) skewX(-10deg) scale(1.06)}}
 @media(orientation:landscape) and (max-height:560px){#screen:has(#stats67:not([hidden])) #actions{translate:0 4vh}}@media(max-aspect-ratio:1/1){#stats67{top:26.6%}}@media(prefers-reduced-motion:reduce){#tip.now67{animation:none}}`;document.head.append(st);
 const panel=el('div','lock67','<b></b><div class="bar"><u></u><i></i><em></em></div>'),eyes=el('div','eyes67','<canvas width="960" height="180"></canvas>');panel.hidden=true;
 const stats=document.createElement('div');stats.id='stats67';stats.hidden=true;document.querySelector('#screen').append(stats);
 // ---------- fist lock ----------
 const star=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.translate(128,128);for(let i=0;i<18;i++){const a=i/18*6.283,r=i%3?58:122,w=i%3?.10:.13;x.fillStyle='#fff';x.beginPath();x.moveTo(Math.cos(a-w)*26,Math.sin(a-w)*26);x.lineTo(Math.cos(a)*r,Math.sin(a)*r);x.lineTo(Math.cos(a+w)*26,Math.sin(a+w)*26);x.fill()}const g=x.createRadialGradient(0,0,8,0,0,60);g.addColorStop(0,'#fff');g.addColorStop(.45,'#fff');g.addColorStop(.62,'#ffd25a');g.addColorStop(1,'#ffa02a00');x.fillStyle=g;x.beginPath();x.arc(0,0,60,0,7);x.fill();const m=new It.Mesh(new It.PlaneGeometry(1,1),new It.MeshBasicMaterial({map:new It.CanvasTexture(c),transparent:true,depthTest:true,depthWrite:false}));m.material.map.colorSpace='srgb';m.renderOrder=6;m.visible=false;m.frustumCulled=false;df.add(m);return m})();
 let q=null,last=-99,back=0,side=V();const from=V(),fq=new It.Quaternion(),LIMB={L:['ShoulderL','ForearmL','HandL'],R:['ShoulderR','ForearmR','HandR']};
 const plain=h=>h&&'jkl'.includes(h.key)&&!h.command&&!h.signature&&!h.technique&&!h.skill&&!h.route&&!h.ki&&!h.airMode;
 // Two basic punches thrown into each other at the same moment lock instead of trading.
 function meet(t,A,key,far){if(q||far||zt||_t||ve!=='fight'||B0>0||fin65.on||Zf.duel||wn-last<12||!plain(t.att)||t.combo>0||t.y>.05||A.y>.05||A.stun||A.guard||A.beam||t.beam)return false;
  const h=A.att;if(!plain(h)||h.connected||h.time>h.def[0]+.14||t.hp<90||A.hp<90)return false;begin(t,A);return true}
 function begin(t,A){last=wn;const m=V((t.x+A.x)/2,0,(t.z+A.z)/2),d=V(A.x-t.x,0,A.z-t.z);if(d.lengthSq()<.01)d.set(1,0,0);d.normalize();m.x=cl(m.x,-7.6,7.6);m.z=cl(m.z,-4.6,4.6);
  q={a:t,b:A,d,m,t:0,mark:0,from:[V(t.x,0,t.z),V(A.x,0,A.z)],zone:.52+.16*Math.random(),w:.20,you:null,foe:null,at:1.42,fx:0,over:0,foeAt:0};
  q.foe=[0,0,0,2,2,3][Math.floor(Math.random()*6)];if(_t)q.you=null;
  for(const f of [t,A]){f.att=f.buffer=f.beam=f.slip=f.skill=f.signature=f.route=null;f.stun=f.dash=f.chase=f.pursuit=f.pending=f.window=f.landing=0;f.vx=f.vy=f.vz=f.y=0;f.guard=f.charge=false;f.drive=null;f.cut66=1}
  sf={};cine65.pickSide(V(t.x,0,t.z),V(A.x,0,A.z));side.copy(cine65.side);cine65.letterbox(true);panel.hidden=false;panel.className='';panel.style.setProperty('--a',ae.profile.color);label('LOCKED',Nn?'PUNCH':rs?'X / □':'J');panel.querySelector('u').style.cssText=`left:${q.zone*100}%;width:${q.w*100}%`;
  Un(4200,90,.34,.3);Un(130,40,.3,.35);bf(196,.3,'square',.08,98);k0=Math.max(k0,.07);const p=V(m.x,1.3,m.z);u0(p,0xfff1b0,26,1.2);ki65.ink?.()}
 function label(a,k){panel.querySelector('b').innerHTML=k?`TAP ON GOLD<kbd>${k}</kbd>`:a}
 const LY=()=>{let y=9;for(const f of [q.a,q.b])y=Math.min(y,land66.at(f,'ShoulderL').y,land66.at(f,'ShoulderR').y);return cl(y-.04,1.12,1.62)}; // fists meet at shoulder height of the lower fighter
 const grade=x=>{const k=(x-q.zone)/q.w;return k<0||k>1?0:k>.36&&k<.64?3:2};
 function step(dt){if(!q)return;q.t+=dt;const T=q.t;q.mark=cl((T-.34)/(q.at-.34));const {a,b,d,m}=q,k=ss(0,.16,T),D=.80;
  [[a,-D],[b,D]].forEach(([f,o],i)=>{const g=V().copy(m).addScaledVector(d,o),sh=q.over?0:.012*Math.sin(T*71+i*2);f.x=mix(q.from[i].x,g.x,k)+d.x*sh;f.z=mix(q.from[i].z,g.z,k)+d.z*sh;f.y=0;f.stun=0;f.yaw=Math.atan2(-d.x*Math.sign(o),-d.z*Math.sign(o))});
  if(!q.over){const press=Object.keys(sf||{}).some(x=>sf[x]&&'jkluio'.includes(x)),demo=!!_t;if(q.you==null&&T>.30&&(press||demo&&q.mark>.97)){q.you=demo?[0,2,2,3][Math.floor(Math.random()*4)]:grade(q.mark);const g=q.you;panel.className=g===3?'best':g?'good':'miss';label(g===3?'PERFECT!':g?'GOOD!':q.mark<q.zone?'TOO EARLY':'TOO LATE');bf(g?880:180,.16,g?'triangle':'sawtooth',.13,g?1760:90);q.stop=q.mark;q.end=Math.min(q.at,T+.26)}
   if((q.fx-=dt)<=0){q.fx=.055;const p=V(0,0,-.24).applyQuaternion(Je.quaternion).add(V(m.x,LY(),m.z));u0(p,Math.random()<.5?a.col:b.col,4,.9);if(Math.random()<.4)of(_n,p,Math.random()<.5?a.col:b.col,.5+.5*q.mark,.2,_A(),d);bf(150+420*q.mark,.06,'sawtooth',.035,190+500*q.mark);k0=Math.max(k0,.012+.02*q.mark)}
   if(T>=(q.end??q.at)){resolve();return}}
  if(!panel.hidden){const e=panel.querySelector('em'),x=(q.stop??q.mark)*100;e.style.left=x+'%';panel.querySelector('i').style.width=x+'%'}}
 function resolve(){const {a,b,m,d}=q,mine=q.you??0;if(q.you==null){panel.className='miss';label('TOO LATE')}
  const you=ae===a?a:b,foe=you===a?b:a,w=mine>q.foe?you:mine<q.foe?foe:null,p=V(m.x,1.25,m.z);stat.locks+=w===ae;Un(3600,50,.45,.42);Un(110,26,.5,.5);u0(p,0xffffff,34,1.7);k0=Math.max(k0,.13);bs.hit(V(m.x,0,m.z),.8,w?w.col:0xffffff,'shock',d);ki65.boom?.(p,w?1.35:1.0,w||a,{rings:2,life:.28});ki65.ink?.(true);
  from.copy(Je.position);fq.copy(Je.quaternion);back=.42;for(const f of [a,b]){f.mo=null;f.cut66=1}q=null;last=wn;cine65.letterbox(false);setTimeout(()=>{panel.hidden=true},520);
  if(w){const l=w===a?b:a;w.combo=w.airHits=0;l.inv=0;rc(w,l,'launch',(w===you?mine:3)===3?92:68);w.stun=0;w.flow=Math.min(3,w.flow+.5);Ss(w===ae?'LOCK <b>WON</b>':'LOCK <b>LOST</b>',.7)}
  else{for(const [f,s] of [[a,-1],[b,1]]){f.vx=d.x*s*13;f.vz=d.z*s*13;f.stun=.22}Ss('EVEN',.5)}}
 function turn(b,q3){const p=b.parent.getWorldQuaternion(new It.Quaternion());b.quaternion.premultiply(p.clone().invert().multiply(q3).multiply(p));b.updateMatrixWorld(true)}
 // Bodies lean into the fists: a real cross, frozen at contact, straining.
 function before(){if(!q)return;for(const f of [q.a,q.b]){const c=mo65.clip('cross');mo65.play(f,'cross',mix(Math.max(0,c[2]-9),c[2],ss(0,.13,q.t))+.35*Math.sin(q.t*23+f.i*2),{ground:true,sway:.15,mir:f===q.b,w:1})}}
 function pose(){if(!q)return;const w=ss(.03,.14,q.t);for(const f of [q.a,q.b]){const s=f===q.a?-1:1,g=V(q.m.x,LY()+.012*Math.sin(q.t*47),q.m.z).addScaledVector(q.d,s*.085);f.lk67=(mo65.limbOf(f)||'HandR').slice(-1);
   const L=LIMB[f.lk67],r=land66.at(f,L[0]),len=r.distanceTo(land66.at(f,L[1]))+land66.at(f,L[1]).distanceTo(land66.at(f,L[2])),gap=r.distanceTo(g)-len*.9;if(gap>0){const o=V().subVectors(g,r).normalize().multiplyScalar(Math.min(.3,gap)*w);o.y=cl(o.y,-.1,.02);const p=f.hip.parent,k=p.getWorldQuaternion(new It.Quaternion()).invert();f.hip.position.add(o.applyQuaternion(k).divideScalar(f.root.scale.x||1));f.root.updateMatrixWorld(true)}
   land66.reach(f,L,land66.at(f,L[2]).lerp(g,w));f.root.updateMatrixWorld(true)}}
 function cam(dt){star.visible=!!q&&q.t>.08;if(q){const {m,d,t}=q,z=Math.max(1,1.0/Je.aspect),k=ss(0,1.4,t),R=(3.5-.75*k)*z,a=.34-.5*k,p=V(m.x,1.30,m.z).addScaledVector(side,Math.cos(a)*R).addScaledVector(d,Math.sin(a)*R),n=ss(0,.16,t);p.y+=.12;if(n<1)p.lerpVectors(Je.position.clone(),p,n);cine65.set(p,V(m.x,1.30-.05*k,m.z),.05*Math.sin(t*2),.005+.010*k);star.quaternion.copy(Je.quaternion);star.position.set(0,0,-.21).applyQuaternion(Je.quaternion).add(V(m.x,LY(),m.z));star.rotateZ(Math.floor(t*22)*.7);star.scale.setScalar(.86+.42*q.mark+.07*Math.sin(t*61));return true}
  if(back>0){back-=dt;const k=ss(0,.42,back);Je.position.lerp(from,k);Je.quaternion.slerp(fq,k)}return false}
 // ---------- eye cut-in ----------
 const eyeCam=new It.PerspectiveCamera(7.6,960/180,.05,20),seen=[-99,-99];let want=null;
 function look(f,gap=11){if(B7.matches||zt||q||fin65.on||wn-seen[f.i]<gap||wn-seen[1-f.i]<1.2)return;seen[f.i]=wn;want={f,n:3}}
 function snap(){if(!want||--want.n>0)return;const {f}=want;want=null;if(ve!=='fight'||!f.head||!f.root.visible)return;
  const h=f.head.getWorldPosition(V()),tq=f.head.getWorldQuaternion(new It.Quaternion()),fw=V(0,0,1).applyQuaternion(tq),up=V(0,1,0).applyQuaternion(tq),rt=V(1,0,0).applyQuaternion(tq),T=f.profile.height||1,c=h.clone().addScaledVector(up,EYE.up*T).addScaledVector(fw,.08*T);eyeCam.up.copy(up);eyeCam.position.copy(c).addScaledVector(fw,EYE.d*T).addScaledVector(rt,(f.i?-.10:.10)*T);eyeCam.lookAt(c);eyeCam.updateMatrixWorld(true);
  const hid=[],bg=df.background,fog=df.fog,rt0=y0.getRenderTarget(),vp=y0.getViewport(new It.Vector4()),sc=y0.getScissor(new It.Vector4()),ts=y0.getScissorTest(),cc0=y0.getClearColor(new It.Color()),ca=y0.getClearAlpha(),ac=y0.autoClear,pr=y0.getPixelRatio(),cv=y0.domElement,W=Math.min(960,cv.width),H=Math.round(W*180/960);
  for(const o of df.children)if(o!==f.root&&!o.isLight&&o.visible){hid.push(o);o.visible=false}
  try{df.background=null;df.fog=null;y0.setRenderTarget(null);y0.setViewport(0,0,W/pr,H/pr);y0.setScissor(0,0,W/pr,H/pr);y0.setScissorTest(true);y0.setClearColor(new It.Color(f.profile.color).multiplyScalar(.55),1);y0.autoClear=true;y0.clear();y0.render(df,eyeCam);const x=eyes.firstChild.getContext('2d');x.drawImage(cv,0,cv.height-H,W,H,0,0,960,180);
   const L=f===ae?-1:1,cx=480-L*0;x.save();for(let i=0;i<46;i++){const y=Math.random()*180,h=1+Math.random()*7,s=i%2?1:-1,a=cx+s*(170+Math.random()*120),b=cx+s*520;x.fillStyle=['#ffffffd0','#0a0d1cc0','#ffffff60','#0a0d1c80'][i%4];x.beginPath();x.moveTo(a,y);x.lineTo(b,y-h);x.lineTo(b,y+h);x.fill()}x.restore();const g=x.createLinearGradient(0,0,960,0);g.addColorStop(0,'#070a1888');g.addColorStop(.2,'#070a1800');g.addColorStop(.8,'#070a1800');g.addColorStop(1,'#070a1888');x.fillStyle=g;x.fillRect(0,0,960,180)}
  finally{for(const o of hid)o.visible=true;df.background=bg;df.fog=fog;y0.setViewport(vp);y0.setScissor(sc);y0.setScissorTest(ts);y0.setClearColor(cc0,ca);y0.autoClear=ac;y0.setRenderTarget(rt0)}
  eyes.className=f===ae?'':'r';eyes.style.setProperty('--c',f.profile.color);void eyes.offsetWidth;eyes.classList.add('on');Un(5200,900,.22,.16);bf(1320,.18,'sine',.06,2640)}
 const EYE={up:.026,d:.95};
 // ---------- match stats, dirt ----------
 const stat={time:0,far:0,combo:0,locks:0,broken:0},fly=[null,null];
 function tick(dt){if(ve==='fight'&&B0<=0)stat.time+=dt;stat.combo=Math.max(stat.combo,ae.combo||0);
  for(const f of Ht){const u=f.paint?.uniforms?.grime67;if(u){f.dirt67=cl(f.dirt67||0);u.value+=(f.dirt67-u.value)*(1-Math.exp(-dt*6))}
   if(f.drive&&(f.stun>0||f.splat60)){fly[f.i]??={x:f.x,z:f.z};if(f===Co)stat.far=Math.max(stat.far,Math.hypot(f.x-fly[f.i].x,f.z-fly[f.i].z))}else fly[f.i]=null}
  if(ve!=='result'&&!stats.hidden)stats.hidden=true}
 const dirt=(f,k)=>{f.dirt67=cl((f.dirt67||0)+k)};
 function show(){const m=Math.floor(stat.time/60),s=String(Math.floor(stat.time%60)).padStart(2,'0');stats.innerHTML=[[m+':'+s,'Time'],[stat.far.toFixed(1)+' m','Longest launch'],[stat.combo,'Best combo'],[stat.broken,'Props smashed']].map(([v,n])=>`<div><b>${v}</b>${n}</div>`).join('');stats.hidden=false}
 function fresh(){Object.assign(stat,{time:0,far:0,combo:0,locks:0,broken:0});for(const f of Ht)f.dirt67=0}
 return {meet,begin,step,before,pose,cam,look,snap,tick,show,dirt,fresh,stat,EYE,get on(){return !!q},get state(){return q},reset(){q=null;back=0;want=null;last=wn-7;panel.hidden=true;eyes.className='';fly[0]=fly[1]=null}}
})();
