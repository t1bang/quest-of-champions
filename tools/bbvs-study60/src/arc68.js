// ---- Study 68. Arcade ladder, first fight lesson, level switch. ----
var arc68css=document.createElement('style');arc68css.textContent=`
 #arc68,#les68card{position:fixed;inset:0;z-index:14;overflow:hidden;color:#fff;font:700 clamp(12px,min(1.5vw,2.7vh),22px)/1.35 S,Arial,sans-serif;background:radial-gradient(ellipse 60% 80% at 50% 45%,#16264a,#060a18 78%);touch-action:manipulation;user-select:none;-webkit-user-select:none}#arc68[hidden],#les68card[hidden]{display:none}
 #arc68:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(112deg,#ffffff0a 0 2px,transparent 2px 26px)}
 #arc68 .s68{position:absolute;top:0;bottom:0;width:34%;overflow:hidden;background:linear-gradient(150deg,var(--c),#0a1022 86%)}#arc68 .s68.you{left:0;clip-path:polygon(0 0,100% 0,76% 100%,0 100%)}#arc68 .s68.foe{right:0;clip-path:polygon(24% 0,100% 0,100% 100%,0 100%)}
 #arc68 .s68{container-type:size}#arc68 .s68 .animeTile{position:absolute;width:max(100cqw,100cqh);aspect-ratio:1;top:50%;left:50%;transform:translate(-50%,-50%);background-image:var(--full55),var(--tiny74)!important;background-size:100% 100%,800% 800%!important;background-position:0 0,var(--small-x) var(--small-y)!important}
 #arc68 .s68 b{position:absolute;bottom:5%;font:italic 700 clamp(20px,min(4.3vw,8vh),66px)/1 O,Oswald,Impact,sans-serif;text-transform:uppercase;text-shadow:0 .08em 0 #060a18,0 0 .5em #000;-webkit-text-stroke:.02em #060a18}#arc68 .you b{left:5%}#arc68 .foe b{right:5%;text-align:right}#arc68 .s68 i{position:absolute;bottom:calc(5% + 1.15*clamp(20px,min(4.3vw,8vh),66px));padding:.28em .7em;background:#fff;color:#0a1022;font:700 .82em/1 S,Arial;text-transform:uppercase;transform:skewX(-10deg)}#arc68 .you i{left:5%}#arc68 .foe i{right:5%}
 #arc68 .mid{position:absolute;left:30%;right:30%;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:min(2.6vh,18px);text-align:center;padding:2vh 0}
 #arc68 h2,#les68card h2{margin:0;font:italic 700 clamp(24px,min(4.6vw,9vh),76px)/1 O,Oswald,Impact,sans-serif;text-transform:uppercase;letter-spacing:.01em;text-shadow:0 .07em 0 #d4481c,0 .13em .3em #000}#arc68 h2 small{display:block;font:700 .3em/1.5 S,Arial;letter-spacing:.2em;color:#ffcf8a;text-shadow:none}
 #arc68 .path{display:grid;grid-template-columns:repeat(4,1fr);gap:min(1vh,7px);width:min(100%,58vh)}#arc68 .path span{position:relative;aspect-ratio:1.35;overflow:hidden;background:#101a30;border:2px solid #33466a;transform:skewX(-8deg);filter:saturate(.35) brightness(.55)}#arc68 .path span .animeTile{position:absolute;inset:-6% -14% -34%;transform:skewX(8deg)}#arc68 .path .done{filter:grayscale(1) brightness(.5)}#arc68 .path .done:after{content:"KO";position:absolute;inset:0;display:grid;place-items:center;font:italic 700 clamp(13px,min(1.9vw,3.4vh),28px)/1 O,Impact;color:#ff6b3d;text-shadow:0 0 .3em #000,0 .06em 0 #000}#arc68 .path .now{filter:none;border-color:#ffc93d;box-shadow:0 0 0 2px #0a0f1e,0 0 14px #ffb52ecc;z-index:1;animation:now68 .5s ease-in-out infinite alternate}#arc68 .path .boss{grid-column:1/-1;aspect-ratio:5.6}#arc68 .path .boss{background:linear-gradient(100deg,#3a0d12,#a3241a 55%,#1b0a14)}#arc68 .path .boss .animeTile{inset:auto -2% auto auto;top:-58%;height:auto;aspect-ratio:1;width:48%}#arc68 .path .boss:before{content:"FINAL BOSS";position:absolute;z-index:1;left:4%;top:50%;transform:translateY(-50%);font:italic 700 clamp(10px,min(1.2vw,2.2vh),18px)/1 O,Impact;color:#ffd0b8}
 @keyframes now68{to{transform:skewX(-8deg) scale(1.07)}}
 .btn68{min-height:max(40px,6.6vh);padding:.5em 1.5em;font:italic 700 clamp(16px,min(2vw,3.8vh),32px)/1 O,Oswald,Impact,sans-serif;text-transform:uppercase;transform:skewX(-10deg);color:#fff;background:#13203dee;border:2px solid #7f97bd;cursor:pointer}.btn68.go{color:#1a0d04;background:linear-gradient(180deg,#ffe08a,#ff962e);border-color:#fff}.btn68:active{transform:skewX(-10deg) scale(.96)}.row68{display:flex;gap:.8em;justify-content:center;flex-wrap:wrap}
 #arc68 .end{position:absolute;right:4%;left:51%;top:50%;transform:translateY(-50%);display:grid;gap:min(3vh,22px);justify-items:start}#arc68 .end p{margin:0;font-weight:600;font-size:clamp(15px,min(1.9vw,3.7vh),30px);line-height:1.45;color:#e6eefc;max-width:34em}#arc68 .end small{color:#ffcf8a;letter-spacing:.08em;text-transform:uppercase}#arc68.ending .s68.you{width:50%}
 @media(orientation:portrait){#arc68 .s68{width:52%;top:0;bottom:auto;height:38%}#arc68 .s68 b{font-size:clamp(17px,5.4vw,46px)}#arc68 .s68 i{bottom:calc(5% + 1.15*clamp(17px,5.4vw,46px))}#arc68 .mid{left:6%;right:6%;top:37%}#arc68 .path{width:min(100%,46vh)}#arc68.ending .s68.you{width:100%;height:52%;clip-path:polygon(0 0,100% 0,100% 88%,0 100%)}#arc68 .end{left:7%;right:7%;top:auto;bottom:5%;transform:none}}
 body.arc68 #actions,body.arc68 #choose,body.arc68 .footer,body.arc68 #place,body.arc68 #look{visibility:hidden}
 .start68{display:grid;grid-template-columns:1fr auto;gap:4px;width:100%}.start68 #fight{width:100%}.level68{min-width:5.4em;padding:0 .8em;font:700 clamp(9px,min(.95vw,1.75vh),17px)/1.15 S,Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#ffd9ae;background:#0e1830e8;border:1.5px solid #ffab6188;transform:skewX(-12deg);cursor:pointer}.level68 b{display:block;font:italic 700 1.55em/1.05 O,Impact,sans-serif;color:#fff}#arcade68{grid-auto-flow:column;justify-content:center;gap:.5em}#arcade68 span{color:#ffb863}.pair68{display:grid;grid-template-columns:1fr 1fr;gap:4px;width:100%}.pair68 .mode{font-size:clamp(12px,min(1.45vw,2.6vh),34px)}
 #screen #actions{width:max(min(28vw,47vh),236px)}@media(orientation:portrait){#screen #actions{width:min(72vw,42vh)}#screen #look{display:none}body #place:not([hidden]){left:52px!important;right:auto!important;transform:skew(-9deg)!important}}
 #les68{position:fixed;left:50%;top:15.5vh;transform:translateX(-50%);z-index:6;pointer-events:none;text-align:center;color:#fff;background:#081022e6;border:2px solid #ffc93d;padding:.35em 1.2em .5em;min-width:min(76vw,330px);max-width:88vw;transform:translateX(-50%) skewX(-6deg);font:700 clamp(13px,min(1.7vw,3.2vh),25px)/1.3 S,Arial,sans-serif;box-shadow:0 .3em 1em #0008}#les68[hidden]{display:none}#les68 em{display:inline;margin-right:.5em;font:italic 700 1.4em/1.05 O,Impact,sans-serif;text-transform:uppercase;color:#ffd75a}#les68 u{display:flex;gap:5px;justify-content:center;text-decoration:none;margin-top:.35em}#les68 u i{width:1.7em;height:.28em;background:#3a4a6b}#les68 u i.y{background:#ffc93d}@media(orientation:landscape) and (max-height:560px){#les68{top:14.5vh;padding:.3em 1em .4em;font-size:clamp(12px,3.3vh,17px)}#les68 em{display:inline;font-size:1.3em;margin-right:.5em}#les68 u{margin-top:.3em}body #skip68{top:14.5vh}}@media(orientation:portrait) and (max-width:600px){#les68{top:10.2vh;left:12px;transform:skewX(-6deg);min-width:0;width:calc(100vw - 104px);box-sizing:border-box;padding:.3em .7em .4em;font-size:13px;line-height:1.2}#les68 em{display:inline;font-size:1.3em;margin-right:.4em}#les68 u{margin-top:.3em}body #skip68{top:10.2vh}}#les68.ok{border-color:#6bffb0;background:#0a3325ee}#les68.ok em{color:#9dffca}
 #skip68{position:fixed;right:max(12px,var(--safeR));top:15.5vh;z-index:7;min-height:36px;padding:.4em 1em;font-size:14px}#skip68[hidden]{display:none}
 body.les68 :is(#tip,#banter,#drill,#dummy,#rate,#pbTraining){display:none!important}
 #les68card{display:grid;place-items:center;background:#050814d9;text-align:center;padding:6vw}#les68card>div{display:grid;gap:min(3vh,20px);justify-items:center}#les68card p{margin:0;max-width:26em;font-size:clamp(15px,min(1.8vw,3.4vh),26px)}
 #pad68 button.hint68{box-shadow:0 0 0 .16em #ffd84a;animation:hint68 .42s ease-in-out infinite alternate}@keyframes hint68{to{transform:scale(1.13);box-shadow:0 0 0 .22em #ffd84a,0 0 1.4em #ffd84a}}#touch.hintstick68 #stick{box-shadow:0 0 0 4px #ffd84a,0 0 22px #ffd84a}
 @media(prefers-reduced-motion:reduce){#pad68 button.hint68,#arc68 .path .now{animation:none}}`;document.head.append(arc68css);

var store68={get(k,d=null){try{const v=localStorage.getItem('bbvs.'+k);return v===null?d:JSON.parse(v)}catch(_){return d}},set(k,v){try{v===null?localStorage.removeItem('bbvs.'+k):localStorage.setItem('bbvs.'+k,JSON.stringify(v))}catch(_){}}};
var mk68=(cls,html,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn68 '+cls;b.innerHTML=html;b.onclick=fn;return b};

var arcade68=(()=>{
 const root=document.createElement('div');root.id='arc68';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-label','Arcade');document.body.append(root);
 let run=null,on=false,primary=null,back=null,wait=0,home=null;
 const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;'),tile=id=>{const d=document.createElement('div');d.className='animeTile';ys(d,id);return d};
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const cleared=()=>store68.get('cleared',{})||{},count=()=>Object.keys(cleared()).filter(k=>Fs.has(k)).length;
 const label=()=>{const b=document.querySelector('#arcade68');if(b)b.innerHTML='Arcade <span>'+count()+'/57</span>'};
 const bossOf=id=>id==='tone'?'windsay':'tone';
 function fresh(){const id=ae.profile.id,boss=bossOf(id),rival=Fs.get(id).rival,ok=x=>x!==id&&x!==boss;let pool=shuffle(Ln.map(p=>p.id)).filter(x=>ok(x)&&x!==rival).slice(0,8);if(ok(rival)&&Fs.has(rival)){pool.length=7;pool.push(rival)}
  const places=shuffle([0,1,2,3,5,6,7,8,9]);run={id,order:[...pool,boss],places:[...places.slice(0,8),4],step:0,cont:0,time:0,level:rule68.level};save()}
 const save=()=>store68.set('run',run);
 const valid=r=>r&&Fs.has(r.id)&&Array.isArray(r.order)&&r.order.length===9&&r.order.every(x=>Fs.has(x)&&x!==r.id)&&r.step>=0&&r.step<9;
 function side(cls,id,tag){const d=document.createElement('div');d.className='s68 '+cls;d.style.setProperty('--c',Fs.get(id).color);d.append(tile(id));const i=document.createElement('i');i.textContent=tag;const b=document.createElement('b');b.textContent=Fs.get(id).name;d.append(i,b);return d}
 function open(){on=true;document.body.classList.add('arc68');root.hidden=false;root.className='';root.replaceChildren();Ka()}
 function path(){const p=document.createElement('div');p.className='path';run.order.forEach((id,i)=>{const s=document.createElement('span');s.className=(i<run.step?'done':i===run.step?'now':'')+(i===8?' boss':'');s.title=Fs.get(id).name;s.append(tile(id));p.append(s)});return p}
 const strength=()=>Math.max(0,Math.min(2,run.level-.65+run.step*.15));
 function ladder(){open();const foe=run.order[run.step];first74.fetchAhead(foe);const boss=run.step===8,m=document.createElement('div');m.className='mid';m.innerHTML=`<h2><small>${boss?'FINAL BOSS':run.step===7?'YOUR RIVAL':'FIGHT '+(run.step+1)+' OF 9'}</small>Arcade</h2>`;
  m.append(path());const st=document.createElement('div');st.style.cssText='color:#ffcf8a;letter-spacing:.06em;text-transform:uppercase';st.textContent=yi[run.places[run.step]][1]+'  •  '+rule68.NAMES[run.level];m.append(st);
  const r=document.createElement('div');r.className='row68';primary=fight;back=quit;r.append(mk68('go','Fight',fight),mk68('','Menu',quit));m.append(r);root.append(side('you',run.id,'You'),side('foe',foe,boss?'Boss':'Next'),m)}
  function fight(){first74.behind(run.id,run.order[run.step],()=>{if(!on)return;root.hidden=true;document.body.classList.remove('arc68');Jr(run.id,run.order[run.step],0);home??=to.id;to.choose(run.places[run.step]);rule68.ladder=strength();for(const f of Ht)f.boss68=false;Co.boss68=run.step===8;Ki(false);if(run.step===8)Oi('FINAL BOSS',1.1)})}
 // Called when a match is decided.
 function over(win){if(!on||zt)return;run.time+=duel67.stat.time;document.body.classList.add('arc68');wait=win?2.6:2.0;wait*=win?1:-1;if(win&&run.step<8)first74.fetchAhead(run.order[run.step+1])}
 function tick(dt){if(!wait||ve!=='result')return;const w=wait>0;wait-=Math.sign(wait)*dt;if(w?wait>0:wait<0)return;wait=0;if(w){run.step++;if(run.step>8){done()}else{save();ladder()}}else lose()}
 function lose(){open();const m=document.createElement('div');m.className='mid';m.innerHTML=`<h2><small>${esc(Fs.get(run.order[run.step]).name)} wins</small>Continue?</h2>`;m.append(path());const go=()=>{run.cont++;save();fight()};primary=go;back=quit;const r=document.createElement('div');r.className='row68';r.append(mk68('go','Try again',go),mk68('','Menu',quit));m.append(r);root.append(side('you',run.id,'You'),side('foe',run.order[run.step],run.step===8?'Boss':'Rival'),m)}
 function done(){const id=run.id,c=cleared(),lv=run.level,had=c[id]!==undefined;c[id]=Math.max(lv,c[id]??0);store68.set('cleared',c);store68.set('run',null);const [t,x]=ends68[id]||['Champion of Cedar Rapids','The belt goes home with '+Fs.get(id).name+'.'],s=Math.floor(run.time%60),r0=run;
  open();root.className='ending';const e=document.createElement('div');e.className='end';e.innerHTML=`<h2><small>Arcade champion</small>${esc(t)}</h2><p>${esc(x)}</p><small>${Math.floor(run.time/60)}:${String(s).padStart(2,'0')} fight time  •  ${run.cont} continue${run.cont===1?'':'s'}  •  ${rule68.NAMES[lv]}<br>${count()} of 57 endings${had?'':'  •  new'}</small>`;
  const r=document.createElement('div');r.className='row68';primary=quit;back=quit;r.append(mk68('go','Finish',quit));e.append(r);root.append(side('you',id,'Champion'),e);label();bf(523,.5,'triangle',.16,1046);setTimeout(()=>bf(784,.7,'triangle',.14,1568),240)}
 function leave(){if(!on)return;on=false;wait=0;document.body.classList.remove('arc68');rule68.ladder=null;for(const f of Ht)f.boss68=false;if(home!==null){to.choose(home);home=null}label()}
 function quit(){leave();root.hidden=true;if(ve!=='menu')Yi()}
 function start(){if(ve!=='menu'&&ve!=='result')return;const r=store68.get('run');if(valid(r)){open();const m=document.createElement('div');m.className='mid';m.innerHTML=`<h2><small>Fight ${r.step+1} of 9</small>Arcade</h2>`;const w=document.createElement('div');w.className='row68';w.style.flexDirection='column';const go=()=>{run=r;ladder()},nu=()=>{fresh();ladder()};primary=go;back=quit;w.append(mk68('go','Continue run',go),mk68('','New run',nu),mk68('','Menu',quit));m.append(w);root.append(side('you',r.id,'You'),side('foe',r.order[r.step],r.step===8?'Boss':'Next'),m)}else{fresh();ladder()}}
 let was={};function pad(t){const a=!!t?.buttons[0]?.pressed||!!t?.buttons[9]?.pressed,b=!!t?.buttons[1]?.pressed;if(a&&!was.a)primary?.();else if(b&&!was.b)back?.();was={a,b}}
 return {start,over,tick,quit,leave,pad,ladder,fight,get run(){return run},get on(){return on},get active(){return !root.hidden},key(e){if(root.hidden)return false;if(e.type==='keydown'&&!e.repeat){if(['Enter','Space','NumpadEnter'].includes(e.code)&&!root.contains(document.activeElement)){e.preventDefault();primary?.()}else if(e.code==='Escape')back?.()}return true},label,fresh,done(){done()},set run(v){run=v;on=true}}
})();

// ---------- first fight lesson ----------
var lesson68=(()=>{
 const box=document.createElement('div');box.id='les68';box.hidden=true;box.setAttribute('role','status');const skip=mk68('','Skip',()=>finish(true));skip.id='skip68';skip.hidden=true;
 const card=document.createElement('div');card.id='les68card';card.hidden=true;document.body.append(box,skip,card);
 let on=false,step=0,ok=0,t=0,wait=0,sent=0,far=0,chased=false,after=null,seen=!!store68.get('lesson'),live=false,plan=[],at=0,shown=false;
 const S=[
  {b:'stick',T:'Move in',p:'Push the stick toward your rival',k:'Hold <b>W</b> to walk to your rival',g:'Push the left stick forward'},
  {b:'punch',T:'Punch combo',p:'Tap <b>Punch</b> 3 times',k:'Press <b>J</b>, then <b>K</b>, then <b>L</b>',g:'Press <b>X, Y, RB</b> (□ △ R1)'},
  {b:'guard',T:'Guard',p:'Hold <b>Guard</b> and block a hit',k:'Hold <b>Shift</b> and block a hit',g:'Hold <b>LT</b> (L2) and block a hit'},
  {b:'kick',T:'Launch',p:'Tap <b>Punch, Punch, Kick</b>',k:'Press <b>W + L</b> to launch',g:'Forward + <b>RB</b> (R1)'},
  {b:'punch',T:'Chase',p:'Tap <b>Chase</b> while they are in the air',k:'Press <b>Space</b> while they are in the air',g:'Press <b>LB</b> (L1) while they are in the air'},
  {b:'special',T:'Ultimate',p:'Tap the gold <b>Ultimate</b> button',k:'Energy is full. Press <b>T</b>',g:'Energy is full. Click the <b>right stick</b>'}];
 const text=s=>Nn?s.p:rs?s.g:s.k;
 function draw(){const s=S[step];box.className=ok>0?'ok':'';box.innerHTML=`<em>${ok>0?'Nice!':s.T}</em>${ok>0?'&nbsp;':text(s)}<u>${(live?plan:S).map((_,i)=>`<i class="${i<(live?at:step)||i===(live?at:step)&&ok>0?'y':''}"></i>`).join('')}</u>`;for(const k in pad68.el)pad68.el[k].classList.toggle('hint68',Nn&&!(ok>0)&&(s.b===k||step===3&&k==='punch'));document.querySelector('#touch').classList.toggle('hintstick68',Nn&&!(ok>0)&&s.b==='stick')}
 function place(d){const [a,b]=[ae,Co],s=a.i?1:-1;a.x=s*d/2;b.x=-s*d/2;a.z=b.z=0;for(const f of Ht){f.y=f.vx=f.vy=f.vz=0;f.att=f.buffer=f.drive=null;f.stun=0}}
 function start(){seen=true;store68.set('lesson',1);card.hidden=true;Ki(true);on=true;step=0;ok=0;t=0;document.body.classList.add('les68');box.hidden=skip.hidden=false;place(5.4);ne('#call').textContent='';Ui=0;draw()}
 function clean(){on=false;document.body.classList.remove('les68');box.hidden=skip.hidden=true;for(const k in pad68.el)pad68.el[k].classList.remove('hint68');document.querySelector('#touch').classList.remove('hintstick68')}
 function finish(){clean();const f=after;after=null;f?f():Ki(false)}
 // Study 74: nobody has to choose a lesson first. The same tips run inside the first real fight and never stop it.
 function coach(){seen=true;store68.set('lesson',1);live=true;shown=false;plan=[0,1,3,2,5];at=0;step=plan[0];ok=0;t=0}
 function hush(){if(!live)return;live=false;box.hidden=true;for(const k in pad68.el)pad68.el[k].classList.remove('hint68');document.querySelector('#touch').classList.remove('hintstick68')}
 function tips(dt){if(ve==='menu'||ve==='result'||zt||_t){hush();return}if(ve!=='fight'||B0>0){if(shown){shown=false;box.hidden=true}return}
  if(!shown){shown=true;t=0;draw()}box.hidden=step===5&&ae.flow<2.99&&!(ok>0);t+=dt;
  if(ok>0){ok-=dt;if(ok<=0){at++;t=0;if(at>=plan.length){hush();return}step=plan[at];draw()}return}
  const d=Qo(ae),won=step===0?d<1.9||ae.combo>0:step===1?ae.combo>=2:step===3?Co.y>.7&&Co.stun>0:step===2?ae.guard&&(ae.guardWear>0||ae.counterTime>0):ae.att?.key==='t'||ae.boost>0;
  if(won)good();else if(t>(step===5?25:step===0?7:11)&&(step!==5||ae.flow>=2.99)){at++;t=0;if(at>=plan.length){hush();return}step=plan[at];draw()}}
 // Offered once, before the very first match.
 function offer(){if(seen||_t||on)return false;seen=true;store68.set('lesson',1);card.innerHTML='';const d=document.createElement('div');d.innerHTML='<h2>First fight?</h2><p>Learn the moves in 30 seconds.</p>';const r=document.createElement('div');r.className='row68';r.append(mk68('go','Show me',()=>start()),mk68('','Skip',()=>{card.hidden=true;Ki(false)}));d.append(r);card.append(d);card.hidden=false;return true}
 const good=()=>{ok=.9;bf(784,.2,'triangle',.13,1568);draw()};
 function tick(dt){if(live){tips(dt);return}if(!on)return;if(ve==='menu'||!zt){if(ve==='menu')clean();return}if(ve!=='fight')return;t+=dt;
  if(ok>0){ok-=dt;if(ok<=0){step++;t=0;chased=false;if(step>=S.length){finish();return}if(step===2)place(1.9);if(step===3||step===5)place(1.5);draw()}return}
  const d=Qo(ae);
  if(step===0&&d<1.9||step===1&&ae.combo>=3||step===2&&ae.guard&&(ae.guardWear>0||ae.counterTime>0)||step===3&&Co.y>.7&&Co.stun>0||step===4&&(ae.chase>0||ae.carry>0||ae.airHits>0)||step===5&&(ae.att?.key==='t'||ae.boost>0)){good();if(step===3)ok=.12;return}
  if(step===4&&t>1.3&&!ae.chase){step=3;t=0;place(1.5);draw()}
  if(d>4.6&&step>0&&step!==4&&!Co.stun&&!ae.att)place(1.6)}
 function cpu(){const o={X:0,Y:0};if(step===2&&!(ok>0)){const d=Qo(Co);if(d>1.5)o.Y=.7;else if(t-sent>1.35||t<sent){sent=t;o.atk='k'}}return o}
 const allow=k=>k==='c'?false:k==='t'?step===5:step>=3&&step<5;
 let was={};function pad(p){const a=!!p?.buttons[0]?.pressed,b=!!p?.buttons[1]?.pressed;if(a&&!was.a)start();else if(b&&!was.b){card.hidden=true;Ki(false)}was={a,b}}
 return {start,offer,tick,cpu,allow,pad,clean,coach,hush,get fresh(){return !seen},get live(){return live},get soft(){return live&&at<2&&!(Co.hp<940)&&!(ae.hp<1000)&&$3>78},get on(){return on},get step(){return step},get card(){return !card.hidden},press(){},key(e){if(card.hidden)return false;if(e.type==='keydown'&&!e.repeat){if(e.code==='Enter'||e.code==='Space'){e.preventDefault();start()}else if(e.code==='Escape'){card.hidden=true;Ki(false)}}return true}}
})();
var ui68pad=t=>{if(arcade68?.active){arcade68.pad(t);return true}if(lesson68?.card){lesson68.pad(t);return true}return false};

// ---------- menu ----------
(()=>{const q=s=>document.querySelector(s),A=q('#actions'),F=q('#fight'),R=q('#rosterButton'),T=q('#train');
 const top=document.createElement('div');top.className='start68';F.before(top);top.append(F,rule68.button('level68'));
 const arc=document.createElement('button');arc.className='mode';arc.id='arcade68';arc.type='button';arc.onclick=()=>arcade68.start();top.after(arc);
 const pair=document.createElement('div');pair.className='pair68';arc.after(pair);pair.append(R,T);
 const g=q('#graphics');g&&g.before(rule68.button(g.className));const les=document.createElement('button');les.type='button';les.textContent='30-SECOND LESSON';les.onclick=()=>{arcade68.on&&arcade68.quit();lesson68.start()};q('#airDrill')?.before(les);
 for(const e of document.querySelectorAll('#help-wrap p'))if(/Spend two to escape/.test(e.textContent))e.innerHTML=e.innerHTML.replace(/Spend two to escape a combo or three/,'Spend one to break out of a combo, two for a beam, or three');
 const p=q('#help-wrap p');if(p&&/hold Jab/i.test(p.textContent))p.textContent='Win two rounds to take the match. Mix punches and kicks. Repeating one move makes it weaker. Launch your rival, then chase them into the air.';
 rule68.set(rule68.level);window.addEventListener('keydown',e=>{if(arcade68.key(e)||lesson68.key(e))e.stopImmediatePropagation()},true);
 queueMicrotask(()=>arcade68.label())})();
