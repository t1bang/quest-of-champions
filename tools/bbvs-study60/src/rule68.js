// ---- Study 68. Fair combos, control back sooner, and a computer that defends at three levels. ----
var rule68=(()=>{
 const NAMES=['Easy','Normal','Hard'],cl=(x,a,b)=>Math.max(a,Math.min(b,x)),R=Math.random;
 //            reads an attack   reaction s   guards after a hit  hits back   pace   follow-ups   damage
 const LV=[{read:.16,react:.300,wake:.08,punish:.18,pace:1.80,follow:.52,dmg:.66,soft:.74},
           {read:.52,react:.204,wake:.40,punish:.56,pace:1.12,follow:.82,dmg:.92,soft:.44},
           {read:.80,react:.135,wake:.70,punish:.85,pace:.80,follow:1.0,dmg:1.10,soft:.36}];
 let level=1;try{const v=localStorage.getItem('bbvs.level');if(v!==null&&LV[+v])level=+v}catch(_){}
 let ladder=null; // the arcade ladder sets its own strength between two levels
 const at=f=>{if(f!==Co||_t)return LV[1];const x=ladder??level,i=Math.floor(x),k=x-i,a=LV[cl(i,0,2)],b=LV[cl(i+1,0,2)];if(!k)return a;const o={};for(const n in a)o[n]=a[n]+(b[n]-a[n])*k;return o};
 const DAMAGE=.60,SAME=[1,1,.82,.58,.44,.36],STUN=[1,1,.92,.58,.40,.30];
 const mem=f=>f.r68??={hits:[],keys:new Set(),open:[],run:0,last:'',help:0,wake:null,brk:0};
 const name=(t,e,far)=>{const h=t.att;return far?'far '+e:h?.command?'command':h?.skill?'skill':h?.route?'route':h?.signature?'signature':e};
 // Called once a clean hit is certain; returns the damage factor.
 function scale(t,A,e,far){const m=mem(t),k=name(t,e,far);if(t.combo<=1){m.keys.clear();m.run=0;m.last='';m.open.push(k);if(m.open.length>6)m.open.shift()}
  m.run=k===m.last?m.run+1:1;m.last=k;m.keys.add(e);
  const same=k==='route'?1:Math.max(SAME[cl(m.run,0,5)],t===ae&&!_t?at(Co).soft:0),stale=1-.07*cl(m.open.filter(x=>x===k).length-2,0,4),mixd=1+.06*cl(m.keys.size-2,0,3);
  let n=DAMAGE*same*stale*mixd*hit73.factor(t,far)*(balance68.hit[t.profile.id]||1)/(balance68.hp[A.profile.id]||1);
  if(t===Co)n*=at(t).dmg;if(A.boss68)n*=.74;if(t.boss68)n*=1.08;return n}
 // Repeated moves stun less, push away and cannot be cancelled into themselves.
 function after(t,A,e,far){A.flow=Math.min(3,A.flow+.05);if(far)return;const m=mem(t),k=name(t,e,far);if(k==='route'||t.y>.3)return;
  const s=STUN[cl(m.run,0,5)];if(s<1&&A.reaction!=='launch'){A.stun*=s;A.hitDuration=A.stun;if(m.run>2&&t.att&&!(t===ae&&at(Co).soft>.7)){t.att.no68=1;const d=qf(t);Kf(A,d,4.5+2*m.run)}}}
 function blocked(t,A,e){const m=mem(t);if(t.att&&!t.att.route){t.att.block68=(m.gb=(wn-(m.gt||-9)<.9?(m.gb||0)+1:1));m.gt=wn;if(m.gk===e||m.gb>=3)t.att.no68=1;m.gk=e}}
 const wear=(t,e)=>{const m=mem(t);return .8*(m.gk===e?[1,.7,.45,.25,.2][cl(m.gb||0,0,4)]:1)};
 const held=(t,P)=>!!P.no68&&P.time<P.def[1]+.02;
 function tick(dt){for(const f of Ht){const m=mem(f);m.brk=Math.max(0,m.brk-dt);if(!(f.stun>0))m.wake=null;if(f.boss68&&ve==='fight')f.flow=Math.min(3,f.flow+dt*.09);if(ve!=='fight'||duel67.on||fin65.on||Zf.duel){continue}
   if(f.stun>0||f.down67>0){m.help+=dt;if(m.help>1.6&&!f.ko&&!(f.inv>0)){f.inv=Math.max(f.inv,.5);m.help=1.1}}else m.help=Math.max(0,m.help-dt*5)}}
 const breakCost=1,canBreak=f=>f.flow>=breakCost&&mem(f).brk<=0,broke=f=>{mem(f).brk=5};
 // ---------- defence ----------
 const same=(A,C)=>{const m=mem(A);return !!C?.key&&(C.key===m.last||m.open.slice(-3).filter(x=>x===C.key).length>=2)};
 const reads=(t,A,C,read)=>{const p=at(t);let k=p.read*(.62+.62*read);if(same(A,C))k=Math.min(.95,k+.30*(p.read+.25));return R()<k};
 const react=(t,A,C)=>{const p=at(t);return p.react*(.82+.4*R())*(same(A,C)?.42:1)};
 const hold=t=>.30+.22*R();
 function wake(t,A,a){const m=mem(t);if(m.wake===null){const p=at(t),run=mem(A).run;m.wake=R()<p.wake*(run>=2?1.35:1)?1:0}return m.wake?.30:0}
 // Keep the guard up through a string, then answer the gap at the end of it.
 function guard(t,A,a,n){if(A.att&&!A.att.landed&&n<2.5)a.guard=Math.max(a.guard,.13);const h=A.att;if(h&&h.landed&&h.block68&&h!==a.seen68){a.seen68=h;if(R()<at(t).punish*(h.no68?1:.45))return true}return false}
 const pace=t=>at(t).pace,follow=t=>R()<at(t).follow;
 function set(i){level=(i+3)%3;if(!arcade68?.on)ladder=null;try{localStorage.setItem('bbvs.level',String(level))}catch(_){}document.querySelectorAll('[data-level68]').forEach(x=>x.innerHTML='Level <b>'+NAMES[level]+'</b>')}
 function button(cls){const b=document.createElement('button');b.type='button';b.className=cls;b.dataset.level68='';b.setAttribute('aria-label','Change computer level');b.onclick=()=>{set(level+1);bf(330+110*level,.09,'triangle',.08)};return b}
 return {scale,after,blocked,wear,held,tick,breakCost,canBreak,broke,reads,react,hold,wake,guard,pace,follow,set,button,mem,DAMAGE,NAMES,get level(){return level},set ladder(v){ladder=v},get ladder(){return ladder},reset(){for(const f of Ht)f.r68=null}}
})();
var balance68={"hit":{"aelo":1.048,"aliciamonee":0.96,"amtrak":1.07,"arnold":0.931,"baetresy":0.98,"bigd":1.008,"capone":1.087,"chapis":0.939,"chichi":0.976,"coache":0.946,"dachaman":1.011,"diamond":1.028,"djbryan":0.988,"djcommando":0.904,"dna":1.177,"ejswavv":1.045,"ember":0.936,"felixjones":1.112,"heath":0.899,"ikemidas":1.045,"jay":0.963,"jbiii":1.064,"jbooth":0.968,"jilla":0.956,"jkilla":0.961,"jlimm":1.219,"jory":0.949,"kelz":1.084,"klazik":0.984,"loukane":0.983,"malachi":0.951,"mills":1.078,"mrchampman":0.971,"nate":1.104,"neil":1.097,"omenblack":0.979,"oxmccoy":0.988,"rich":0.938,"roro":0.988,"saan":0.978,"silence":1.098,"skinny":0.907,"souljagp":1.038,"streetguy":0.963,"ti":0.922,"tone":0.967,"tufflaun":1.149,"unclu":1.005,"windsay":0.919,"zaya":0.979},"hp":{"aelo":1.048,"aliciamonee":0.96,"amtrak":1.07,"arnold":0.931,"baetresy":0.98,"bigd":1.008,"capone":1.087,"chapis":0.939,"chichi":0.976,"coache":0.946,"dachaman":1.011,"diamond":1.028,"djbryan":0.988,"djcommando":0.904,"dna":1.177,"ejswavv":1.045,"ember":0.936,"felixjones":1.112,"heath":0.899,"ikemidas":1.045,"jay":0.963,"jbiii":1.064,"jbooth":0.968,"jilla":0.956,"jkilla":0.961,"jlimm":1.219,"jory":0.949,"kelz":1.084,"klazik":0.984,"loukane":0.983,"malachi":0.951,"mills":1.078,"mrchampman":0.971,"nate":1.104,"neil":1.097,"omenblack":0.979,"oxmccoy":0.988,"rich":0.938,"roro":0.988,"saan":0.978,"silence":1.098,"skinny":0.907,"souljagp":1.038,"streetguy":0.963,"ti":0.922,"tone":0.967,"tufflaun":1.149,"unclu":1.005,"windsay":0.919,"zaya":0.979}};
