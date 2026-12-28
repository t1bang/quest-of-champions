// Study 74 • Loading. The title needs only its own pictures; fighters, stage and shaders get ready behind it.
var load74=(()=>{
 const G=y0.getContext(),par=!!G.getExtension('KHR_parallel_shader_compile'),$=q=>document.querySelector(q);
 y0.debug.checkShaderErrors=false;                                  // asking for the log makes the browser wait for the driver
 // shaders are started early, off to the side, and never waited for while something is moving
 const jobs=[];let busy=0,idle=0;
 const ready=()=>{if(!par)return true;for(const p of y0.info.programs)if(!p.isReady())return false;return true};
 function build(list){const rt=y0.getRenderTarget();try{y0.setRenderTarget(effectTarget59);for(const o of list)y0.compile(o,Je,df)}catch(e){console.warn('shader',e.message||e)}finally{y0.setRenderTarget(rt)}}
 function fighter(t){const m=t.skinMesh,o=t.real75?null:t.face06||t.head55;if(t.real75)build([t.real75.head,...strand75.parts(t)]);build([m]);m.material=t.skinDepth;build([m]);m.material=t.paint;if(o){build(o.holder.children);if(o.dark74&&o.holder.children[0]){const c=o.holder.children[0];c.material=o.dark74;build([c]);c.material=o.shader}}}
 function stage(){for(const c of[...df.children])if(!Ht.some(t=>t.root===c))jobs.push(()=>build([c]));jobs.push(()=>post74?.(build))}
 // one small job at a time while the title or the fighter grid is up; then one hidden frame, so the first real one is not the first
 let primed=null;const key=()=>Ht.map(t=>t.profile.id+(t.rig73?1:0)).join()+ja.place;
 function prime(){primed=key();const n=Ht.map(t=>[t.root.visible,t.root]);try{for(const t of Ht){t.root.visible=true;Ji(t,wn,1/60)}I7()}catch(e){console.warn('prime',e.message||e)}finally{for(const[v,r]of n)r.visible=v}}
 function step(gap){const now=performance.now();if(now-idle<gap)return;if(jobs.length){idle=now;jobs.shift()();return}if(primed!==key()&&!late()&&ready()&&ne('#loader').hidden){idle=now;prime()}}
 const tick=()=>step(jobs.length?24:120);
 // ---- the versus card: shown whenever a fight would otherwise start before both fighters are here
 const css=document.createElement('style');css.textContent=`#vs74{position:fixed;inset:0;z-index:60;overflow:hidden;background:#070a16;color:#fff;font:700 14px/1.2 O,sans-serif;display:grid;place-items:end center}#vs74[hidden]{display:none}@keyframes vs74a{from{translate:-60% 0}}@keyframes vs74b{from{translate:60% 0}}@keyframes vs74c{0%{scale:2.6;opacity:0}60%{scale:.9}}#vs74 .a{animation:vs74a .26s cubic-bezier(.2,.8,.3,1)}#vs74 .b{animation:vs74b .26s cubic-bezier(.2,.8,.3,1)}#vs74 u{animation:vs74c .34s .1s both}
 #vs74 i{position:absolute;top:0;bottom:0;width:56%;background:center 22%/cover no-repeat #11162b;transition:none}#vs74 i.a{left:0;clip-path:polygon(0 0,100% 0,78% 100%,0 100%)}#vs74 i.b{right:0;clip-path:polygon(22% 0,100% 0,100% 100%,0 100%);transform:scaleX(-1);clip-path:polygon(0 0,100% 0,78% 100%,0 100%)}
 #vs74:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,#050813 4%,#05081399 30%,transparent 58%)}
 #vs74 .n{position:absolute;z-index:2;bottom:23%;font-size:clamp(22px,6.2vmin,54px);font-style:italic;text-transform:uppercase;text-shadow:0 .08em 0 #000,0 0 .5em #000}#vs74 .n.a{left:5%}#vs74 .n.b{right:5%;text-align:right}
 #vs74 u{position:absolute;z-index:3;left:50%;top:44%;transform:translate(-50%,-50%) skewX(-10deg);font-size:clamp(54px,19vmin,170px);font-style:italic;text-decoration:none;color:#ff7a1f;text-shadow:0 .05em 0 #7a1604,0 0 .28em #000}
 #vs74 .p{position:relative;z-index:2;width:min(74vw,460px);margin-bottom:max(9%,env(safe-area-inset-bottom));text-align:center;letter-spacing:.09em;text-transform:uppercase;font-size:13px}#vs74 .p b{display:block;height:7px;margin:9px 0 0;background:#ffffff24;transform:skewX(-20deg);overflow:hidden}#vs74 .p b:after{content:'';display:block;height:100%;width:100%;background:linear-gradient(90deg,#ff5a1c,#ffc44a);transform-origin:0 50%;transform:scaleX(var(--f,.05));transition:transform .25s}
 @media(orientation:portrait){#vs74 i{width:100%;height:52%;bottom:auto}#vs74 i.a{clip-path:polygon(0 0,100% 0,100% 84%,0 100%)}#vs74 i.b{top:auto;bottom:0;clip-path:polygon(0 16%,100% 0,100% 100%,0 100%)}#vs74 .n.a{bottom:auto;top:36%}#vs74 .n.b{bottom:21%}#vs74 u{top:49%}}`;document.head.append(css);
 const el=document.createElement('section');el.id='vs74';el.hidden=true;el.setAttribute('role','status');el.innerHTML='<i class="a"></i><i class="b"></i><span class="n a"></span><span class="n b"></span><u>VS</u><div class="p"><span></span><b></b></div>';document.body.append(el);
 const q=s=>el.querySelector(s);let since=0,shown='',soon=0;
 function face(ids){const id=ids.join();if(shown===id)return;shown=id;['a','b'].forEach((k,i)=>{const e=bF.get(ids[i]);q('i.'+k).style.cssText=`background-image:url(${FACE74[ids[i]]}),var(--tiny74);background-size:cover,800% 800%;background-position:center 22%,${e%8*100/7}% ${Math.floor(e/8)*100/7}%`;q('.n.'+k).textContent=Fs.get(ids[i]).name})}
 // put the card up now, before the work of a new fight starts
 function cover(a,b){face([a,b]);q('.p span').textContent='Get ready';q('.p b').style.setProperty('--f',.05);el.hidden=false;soon=since=performance.now()}
 const late=()=>Ht.some(t=>!t.rig73||t.cold74);
 function hold(now){
  const live=ve==='round'||ve==='fight';
  if(!live||YA){if(!el.hidden&&now-soon>1500)el.hidden=true;return false}
  // fighters first, then their shaders, then one frame behind the card
  const wait=now-soon<750||late()||(par&&ve==='round'&&primed!==key()&&(since?now-since<9000:!ready()||jobs.length>0));
  if(!wait){el.hidden=true;since=soon=0;return false}
  step(0);
  if(el.hidden){el.hidden=false;since=now||1}
  face(Ht.map(t=>t.profile.id));
  const got=body73.got(Ht.map(t=>t.profile.id)),lost=Ht.some(t=>t.lost74>1);q('.p span').textContent=lost?'Slow connection. Still trying':got<1?'Loading fighters':yi[ja.place][0];q('.p b').style.setProperty('--f',Math.max(.05,got*.96+(got>=1?.04:0)));
  return true}
 // ---- things only the older looks and the studio's Before view need
 let sky=0;function dome(){if(sky)return;sky=1;for(const[t,f]of[[ir,'sky.webp'],[M0,'skin.webp']])new It.ImageLoader().load(new URL(f,dir).href,im=>{t.dispose();t.image=im;t.needsUpdate=true})}
 let first;const old=()=>first??=fetch(new URL(OLD74,dir)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(j=>{Object.assign(fE,j.f);h6.index=j.i;h6.points=j.p}).catch(e=>{first=null;throw e});
 if(!Yr)dome();
 return{cover,tick,fighter,stage,ready,hold,dome,old,late,par}
})();
