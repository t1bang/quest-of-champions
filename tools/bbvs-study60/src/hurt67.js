// ---- Study 67. Taking hits: body springs for every blow, a physics body for falls, and real get-ups. ----
var hurt67=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
 const Qn=()=>new It.Quaternion(),Y=V(0,1,0),st=new WeakMap(),calm=()=>B7.matches;
 const K=['cx','cy','cz','hx','hy','hz','px','pz','sx','sy','sz','arm','out','fold','kl','kr'],W0={cx:15,cy:16,cz:14,hx:19,hy:20,hz:18,px:13,pz:12,sx:11,sy:13,sz:11,arm:13,out:12,fold:11,kl:12,kr:12};
 function get(f){let s=st.get(f);if(!s){s={rag:null,x:{},v:{},t:{},feet:[null,null],tired:0,time:0};for(const k of K)s.x[k]=s.v[k]=s.t[k]=0;st.set(f,s)}return s}
 const up=f=>f.profile.height||1;
 function clear(f){const s=get(f);s.rag=null;s.feet=[null,null];for(const k of K)s.x[k]=s.v[k]=s.t[k]=0;f.down67=0}

 // ---------- a blow lands ----------
 function hit(t,f,key,power,dir,point){const s=get(f),h=up(f),y=(point.y-f.y)/h,p=cl(.34+power/150,.4,1.15)*(calm()?.6:1);
  const c=Math.cos(f.yaw),n=Math.sin(f.yaw),lx=(point.x-f.x)*c-(point.z-f.z)*n;let side=Math.abs(lx)>.035?Math.sign(lx):(Math.random()<.5?-1:1);
  const kickR=land66.limb?.(t);if(kickR&&Math.abs(lx)<.09)side=kickR.endsWith('R')?1:-1; // attacker's right arrives on the victim's left (+x)
  if(s.rag){kick(f,point,dir,p);return}
  const add=(k,v,hold=0)=>{s.v[k]+=v*W0[k]*1.75;s.t[k]=hold*v},heavy=['l','o','launch','t','beam'].includes(key)||t.att?.signature===2;
  const q=heavy?p*1.25:p;s.stage=hit73.zone(t)||(y>1.38?'head':y>1.24?'chest':y>.70?'gut':'leg');
  if(s.stage==='head'){add('hx',-.95*q,.45);add('hy',-side*1.35*q,.45);add('hz',side*.5*q,.2);add('cx',-.55*q,.4);add('cy',-side*.85*q,.4);add('sz',-.16*q,.5);add('sx',-side*.05*q);add('out',.55*q,.3);add('arm',.30*q)}
  else if(s.stage==='chest'){add('cx',-.66*q,.4);add('hx',.75*q);add('cy',-side*.7*q,.3);add('sz',-.24*q,.6);add('sy',-.05*q);add('out',.75*q,.3);add('arm',.42*q)}
  else if(s.stage==='gut'){add('cx',1.35*q,.95);add('px',.40*q,.6);add('hx',.45*q,.1);add('sz',-.34*q,.65);add('sy',-.17*q,.7);add('fold',1.0*q,.8);add('cy',-side*.22*q)}
  else{const L=side>0;add(L?'kl':'kr',.85*q,.4);add('sy',-.24*q,.6);add('pz',-side*.38*q,.45);add('cz',side*.55*q,.3);add('cx',.40*q,.3);add('out',.6*q,.3);add('sx',side*.10*q)}
  s.time=0;duel67.dirt(f,heavy?.035:.012);spray(f,point,dir,q,s.stage)}
 function spray(f,p,dir,q,zone){if(zone==='head'&&q>.5)impact60.sweat67?.(p,dir,q)}

 // ---------- the falling body ----------
 // rag100 is the body, fall100 is what it tries to do. Here it meets the fight: where it starts, what hits it, when it lies, when it gets up.
 const T0=V(),T1=V(),T2=V(),Q0=Qn(),Q1=Qn(),Q2=Qn(),WG=Array.from({length:20},Qn),PAR=[-1,0,1,2,3,4,3,6,7,3,9,10,0,12,13,0,15,16,8,11],ND=['Pelvis','Lumbar','Thorax','Chest','Neck','Head','ClavicleL','ShoulderL','ForearmL','ClavicleR','ShoulderR','ForearmR','ThighL','ShinL','AnkleL','ThighR','ShinR','AnkleR','HandL','HandR'],O=f=>f.root.position;
 function size(f){const k=f.root.scale.x,o=skin76.of(f),off=ND.map(n=>{const p=land66.bone(f,n).position;return [p.x*k,p.y*k,p.z*k]}),F=o?.foot.L||{sole:.11,toe:.25,heel:-.07},t=o?.torso,at=(i,j)=>t?t[i*16+j]:.18,
   band=i=>{const w=cl((at(i,4)+at(i,12))/2*.84,.15,.23)*k,f0=cl(at(i,0)*.84,.10,.20)*k,b=cl(at(i,8)*.90,.095,.17)*k;return {w,f:f0,b,r:Math.min(w,f0,b)*.95}},lim=(n,i)=>o?cl(o.limb[n].g.slice(i*8,i*8+8).reduce((a,v)=>a+v,0)/8,.03,.14)*k:.06*k;
  return {off,k,mass:1,sole:F.sole*k,toe:F.toe*k,heel:F.heel*k,hip:band(1),belly:band(4),chest:band(8),arm:lim('ArmL',5)*.8,fore:lim('ForeL',4)*.85,thigh:lim('LegL',3)*.8,knee:lim('LegL',5)*.85,shin:lim('ShinL',2)*.85}}
 function begin(f){const s=get(f);act76.lend(f);const W=act76.world(f),S=rag100.make(size(f));if(W.old){rag100.set(S,W.old,W.p0);const X=S.X.slice(),Q=S.Q.slice();rag100.set(S,W.G,W.p);rag100.speed(S,X,Q,W.dt)}else rag100.set(S,W.G,W.p);
  const R={S,r:fall100.begin(S,f,{seed:Math.random()*6,rnd:Math.random}),t:0,last:-9,hits:0,up:null};s.rag=R;return R}
 // the blow that started it, or one more in the air
 function kickOff(f,s){const R=s.rag,l=s.last;if(!R||!l)return;const h=l.hit||{dir:[l.dir.x,l.up?.9:.15,l.dir.z],zone:l.up?'chin':'chest',hard:l.power>.55,side:0},i={head:3,chin:3,chest:2,gut:1,leg:8}[h.zone]??2,S=R.S;
  let p=h.point&&wn-(l.at||0)<.12?[h.point.x,h.point.y,h.point.z]:[S.X[i*3]-l.dir.x*.1,S.X[i*3+1],S.X[i*3+2]-l.dir.z*.1];
  fall100.blow(R.r,f,{dir:h.dir,point:p,zone:h.zone,hard:h.hard,up:l.up?1:0,side:h.side,power:(h.hard?8.5:4.6)*(.8+.4*l.power)*(calm()?.6:1)})}
 // what the recorded blow says about itself: way, spot, place on the body
 function mark(f,h){const s=get(f),l=s.last;if(!l)return;l.hit=h;l.at=wn;if(s.rag&&!s.rag.up)kickOff(f,s)}
 function kick(f,point,dir,p){const s=get(f);if(s.rag&&!s.rag.up&&!act76.able(f))kickOff(f,s)}
 function thud(f,R,v,x,z){if(R.t-R.last<.09)return;const k=cl((v-3.2)/9);if(k<=.03)return;R.last=R.t;R.hits++;const p=V(x,.03,z);impact60.thud67?.(p,k,V(f.vx,0,f.vz));env67?.shock?.(p,.30+.6*k,f);duel67.dirt(f,.05+.13*k);Un(150-60*k,34,.22,.10+.22*k);Un(900,140,.10,.05+.08*k);k0=Math.max(k0,.012+.04*k)}
 const WALL=[9.72,6.62],way={x:0,y:0,z:0,vx:0,vy:0,vz:0};
 function sim(f,R,dt){if(dt<=1e-5)return;const r=R.r;let g=f;if(f.rag67){/* a finisher carries the body: read its path */const vy=(f.y-r.py)/dt;way.x=f.x;way.y=f.y;way.z=f.z;way.vx=(f.x-r.px)/dt;way.vz=(f.z-r.pz)/dt;const a=cl(((R.vy??vy)-vy)/dt,9,60);R.vy=vy;way.vy=vy*Math.sqrt(21/a);way.y=f.y;g=way}
  r.ko=f.ko;if(f.splat60&&!R.stuck){R.stuck=1;r.wall=.23}else if(!f.splat60)R.stuck=0;
  const o=Ls(f),by=o&&!f.rag67&&!get(o).rag&&!o.ko&&Math.hypot(o.x-f.x,o.z-f.z)<2.4?[o.x,o.y+.12,o.z,o.y+1.72*(o.profile.height||1),.25*o.root.scale.x]:null,n=Math.max(1,Math.ceil(dt/.034));for(let i=0;i<n;i++)fall100.frame(r,g,dt/n,{man:by,walls:WALL,air:f.y>.02||!!f.splat60});let v=0,x=0,z=0;for(const h of r.S.hits)if(h[1]>v&&(h[0]<4||h[1]>7)){v=h[1]*(h[0]<4?1:.6);x=h[2];z=h[3]}if(v)thud(f,R,v,x,z)}
 // the body back on the skeleton
 function dress(f,R){const b=ND.map(n=>land66.bone(f,n)),rq=f.root.quaternion;rag100.read(R.S,WG,T0);T0.sub(O(f)).applyQuaternion(Q0.copy(rq).invert()).divideScalar(f.root.scale.x);f.hip.position.copy(T0);for(let i=0;i<18;i++){const p=PAR[i];b[i].quaternion.copy(p<0?rq:WG[p]).conjugate().multiply(WG[i]).normalize()}f.root.updateMatrixWorld(true)}
 // ---------- off the floor ----------
 // Every recorded way up is compared with how this body lies and where the other fighter is; the nearest one is played.
 const TOTAL=1.16,QUICK=.54,agile=new Set(['acro','breaker','taek']),wrap=a=>a-Math.round(a/(Math.PI*2))*Math.PI*2,lastUp=new WeakMap();
 function choose(f,R,quick){const S=R.S,o=Ls(f),c=rag100.quat(S,2),u=rag100.qrot(c,[0,1,0]),fr=rag100.qrot(c,[0,0,1]),hd=Math.atan2(u[0],u[2]),px=T0,k=f.root.scale.x;rag100.read(S,WG,px);const kind=mo65.who[f.profile.id],heavy=f.profile.motion==='heavy'||(f.profile.build||1)>1.16;let best=null,bc=1e9;
  for(const n in motion76.m){const m=motion76.m[n];if(m[4]!=='rise')continue;const [,cnt,,st,,lie,sec,who,a,fu]=m;for(const mir of [0,1]){const psi=hd-(mir?-a:a),turn=wrap(f.yaw-psi),q=act76.clipAt(n,0,!!mir),ex=px.x-(q.x*Math.cos(psi)+q.z*Math.sin(psi))*k,ez=px.z-(-q.x*Math.sin(psi)+q.z*Math.cos(psi))*k;
    let w=Math.abs(turn)*.42+Math.abs(fu-fr[1])*(lie==='s'?.8:1.5)+Math.random()*.55+(lastUp.get(f)===n?.5:0);if(who==='a'&&!agile.has(kind))w+=heavy?1.6:.5;if(who==='h'&&!heavy)w+=.35;if(who==='x'&&heavy&&n!=='uTurn')w+=.25;
    w+=Math.max(0,1.15-Math.hypot(ex-o.x,ez-o.z))*1.6+Math.max(0,Math.abs(ex)-8.3)*3+Math.max(0,Math.abs(ez)-5.3)*3;if(w<bc){bc=w;best={n,mir:!!mir,sec:quick?QUICK:sec,psi,turn,x:cl(ex,-8.6,8.6),z:cl(ez,-5.5,5.5),n0:(cnt-1)*st,k:0,sx:f.x,sz:f.z}}}}
  lastUp.set(f,best.n);return best}
 function rise(f,R,dt){const U=R.up;U.k=cl(1-f.down67/U.sec);const e=ss(.08,.86,U.k);if(dt>0){f.x+=(U.sx+(U.x-U.sx)*e)-(U.sx+(U.x-U.sx)*(U.e||0));f.z+=(U.sz+(U.z-U.sz)*e)-(U.sz+(U.z-U.sz)*(U.e||0));U.e=e}U.fr=U.n0*U.k*(1.22-.22*U.k);U.a=U.psi+U.turn*ss(.16,.92,U.k)}
 // ---------- every frame ----------
 function pose(f,dt){const s=get(f);if(!f.root.visible||YA||ve!=='fight'&&ve!=='round'&&ve!=='pause'){if(s.rag||f.down67)clear(f);if(ve==='menu')f.rag67=0;return}if(ve==='pause')return;
  const d=(ve==='fight'&&Qs>0?0:dt)*(f.rag67||1),air=f.y>.10||!!f.splat60,hurt=(f.stun>0||f.drive||f.splat60)&&!f.att&&!f.freeze&&!f.dash&&!f.chase&&!f.roll&&!f.beam&&!f.guard&&!f.pursuit&&!f.slip;s.time+=d;
  const cine=f.rag67; // a finisher is driving the body
  if(!s.rag&&(cine||ve==='fight'&&(air&&hurt&&(f.y>.16&&f.y+Math.max(0,f.vy)*f.vy/42>.34||f.splat60)||f.down67>0))){begin(f);kickOff(f,s)}
  let R=s.rag;
  if(R){R.t+=d;for(const k of K){const e=Math.exp(-d*11);s.x[k]*=e;s.v[k]*=e;s.t[k]=0} // the flinch dies out in the air, so it can't snap back in on landing
   s.feet=[null,null];
   if(!cine&&!f.down67&&(!hurt||!air)&&ve==='fight'){/* caught itself in the air or came down on its feet */s.rag=R=null}
   else{if(!cine&&f.down67>0&&!air&&!f.ko){if(!R.up&&(f.down67<=QUICK+.005&&R.quick||f.down67<.86)){R.pick??=choose(f,R,R.quick);if(f.down67<=R.pick.sec){R.up=choose(f,R,R.quick);R.up.sec=Math.min(R.up.sec,Math.max(.3,f.down67))}}}
    if(R.up){rise(f,R,d);return}
    sim(f,R,d);dress(f,R);return}}
  flinch(f,s,dt,d)}
 const store=()=>{};
 // ---------- standing reactions ----------
 function flinch(f,s,dt,d){const h=dt>0?Math.min(d,.05):0;let any=0;for(const k of K){const w=W0[k],z=k[0]==='h'||k==='arm'||k==='out'?.36:.46;s.t[k]*=Math.exp(-h*(f.stun>0?3.2:9));const n=Math.max(1,Math.ceil(h/.008)),g=h/n;for(let i=0;i<n;i++){s.v[k]+=((s.t[k]-s.x[k])*w*w-2*z*w*s.v[k])*g;s.x[k]+=s.v[k]*g}any+=Math.abs(s.x[k])}
  const x=s.x,b=mo65.rig(f),yaw=f.root.rotation.y,idle=!f.att&&!f.beam&&f.y<.05&&!f.dash&&!f.chase&&!f.slip&&!f.roll&&!f.signature&&!f.skill&&!f.ko;
  // worn down: heavier breathing, dropping guard, sagging knees
  const low=ve==='fight'&&idle?1-ss(140,430,f.hp):0;s.tired+=(low-s.tired)*(1-Math.exp(-dt*4));const br=Math.sin(f.animTime*4.6+f.i)*s.tired,sag=s.tired;
  if(any<.004&&sag<.01&&!(f.stun>0&&idle))return feet(f,s,dt,false);
  s.bent=1;
  const c=(v,m)=>cl(v,-m,m),ax=V(1,0,0).applyAxisAngle(Y,yaw),az=V(0,0,1).applyAxisAngle(Y,yaw),tw=(i,a,p,r)=>{if(!b[i]||Math.abs(a)+Math.abs(p)+Math.abs(r)<.002)return;b[i].parent.getWorldQuaternion(Q0);Q1.setFromAxisAngle(Y,p).multiply(Q2.setFromAxisAngle(ax,a)).multiply(Q2.setFromAxisAngle(az,r));Q2.copy(Q0).invert().multiply(Q1).multiply(Q0);b[i].quaternion.premultiply(Q2);b[i].updateMatrixWorld(true)};
  const H=f.hip.position;H.x+=c(x.sx,.3);H.z+=c(x.sz,.42);H.y+=c(x.sy,.34)-.045*sag+.012*br;f.root.updateMatrixWorld(true);
  tw(0,c(x.px,.5)+.05*sag,0,c(x.pz,.45));const C=c(x.cx,1.05)+.17*sag+.035*br,W=c(x.cy,.95),Rr=c(x.cz,.6);tw(1,C*.35,W*.3,Rr*.4);tw(2,C*.35,W*.35,Rr*.35);tw(3,C*.3,W*.35,Rr*.25);
  const a=c(x.hx,.85)+.10*sag,y=c(x.hy,1.15),r=c(x.hz,.5);tw(4,a*.45,y*.4,r*.4);tw(5,a*.55,y*.6,r*.6);
  // arms: fly out, lift, or fold over the ribs
  const o=c(x.out,1.1),l=c(x.arm,.9),fo=cl(x.fold,0,1.1);tw(7,-l*.5+.10*sag,0,o*.75);tw(11,-l*.5+.10*sag,0,-o*.75);tw(8,l*.35+.20*sag,0,o*.25);tw(12,l*.35+.20*sag,0,-o*.25);
  if(fo>.05){const g=V();for(const [i,sd] of [[0,1],[1,-1]]){const L=i?['ShoulderR','ForearmR','HandR']:['ShoulderL','ForearmL','HandL'];b[1].getWorldPosition(g);g.addScaledVector(az,.20).addScaledVector(ax,-sd*.05);g.y+=.02+i*.07;const tip=b[i?13:9].getWorldPosition(V());land66.reach(f,L,tip.lerp(g,cl(fo*1.1,0,.92)))}}
  feet(f,s,dt,f.stun>0&&idle||any>.12&&idle)}
 // Feet stay planted while the body is knocked back, then step to catch the weight.
 function feet(f,s,dt,on){const N2=['L','R'];if(!on){s.feet[0]=s.feet[1]=null;s.fk=Math.max(0,(s.fk||0)-dt*8);return}s.fk=Math.min(1,(s.fk||0)+dt*14);
  const want=N2.map(n=>land66.at(f,'Ankle'+n)),v=V(f.vx,0,f.vz).clampLength(0,2.4);
  for(let i=0;i<2;i++){let g=s.feet[i];if(!g){s.feet[i]=g={p:want[i].clone(),a:want[i].clone(),t:-1}}
   const k=i?s.x.kr:s.x.kl,d=Math.hypot(want[i].x-g.p.x,want[i].z-g.p.z),other=s.feet[1-i];
   if(g.t<0&&d>.17&&!(other&&other.t>=0&&other.t<.55)){g.t=0;g.a.copy(g.p)}
   if(g.t>=0){g.t+=dt/.15;const e=ss(0,1,g.t),to=T0.copy(want[i]).addScaledVector(v,.05);g.p.lerpVectors(g.a,to,e);g.p.y=mix(g.a.y,want[i].y,e)+.10*Math.sin(Math.PI*cl(g.t));if(g.t>=1){g.t=-1;if(d>.05)impact60.step67?.(g.p)}}
   if(d>.75){g.p.copy(want[i]);g.t=-1}
   const goal=want[i].clone().lerp(g.p,s.fk);if(k>.05){goal.y=Math.max(goal.y,want[i].y)}land66.reach(f,['Thigh'+N2[i],'Shin'+N2[i],'Ankle'+N2[i]],goal)}
  f.root.updateMatrixWorld(true)}
 // ---------- rules ----------
 // Called on touchdown. Big falls put the fighter on the floor; small ones only stagger.
 function fell(t,soft){if(t.ko||t.tech||t.freeze||ve!=='fight')return false;const p=t.drive?.power||0,s=get(t);if(!(t.stun>0||t.drive)||t.down67>0)return false;if(soft?!(s.wall67||p>=.6&&(s.last?.combo>=3||t.hp<250)):!(p>=.72||t.reaction==='launch'||t.vy<-10.5||s.wall67))return false;
  s.wall67=0;t.down67=TOTAL;t.stun=Math.max(t.stun,TOTAL);t.inv=Math.max(t.inv,TOTAL+.13);t.vx*=.8;t.vz*=.8;if(!s.rag){begin(t);kickOff(t,s)}return true}
 function wall(f,power){const s=get(f);if(power>.55&&!f.ko&&ve==='fight'){s.wall67=1;s.wt=0;s.last={power:.5,side:1,dir:V(-Math.sign(f.vx||1),0,0),up:0};if(s.rag&&!s.rag.up){s.rag.r.wall=.20;s.rag.r.zone='wall'}if(f.y<.2){f.down67=1.36;f.stun=Math.max(f.stun,1.36);f.inv=Math.max(f.inv,1.46)}}}
 function quick(f){const R=get(f).rag;if(!(f.down67>.72)||f.ko||R?.up||R&&R.t<.1&&R.r.floor<.05)return false;if(R)R.quick=1;f.down67=f.stun=QUICK;f.inv=Math.max(f.inv,QUICK+.10);Un(900,300,.12,.10);Ss('QUICK RISE',.4);return true}
 function tick(f,dt){const s0=get(f);if(s0.wall67&&(s0.wt=(s0.wt||0)+dt)>.8)s0.wall67=s0.wt=0;if(f===Co&&f.down67>1.0&&!f.qr67){f.qr67=Math.random()<.35?1:2}if(f.qr67===1&&f.down67<.95&&f.down67>.75)quick(f);if(!f.down67)f.qr67=0;if(f.down67>0){if(f.stun<=0||f.ko&&!f.rag67){f.down67=0}else f.down67=Math.max(0,f.down67-dt)}}
 function struck(t,f,key,power,dir,point){const c=Math.cos(f.yaw),n=Math.sin(f.yaw);get(f).last={power:cl(power/120,.3,1),side:Math.sign((point.x-f.x)*c-(point.z-f.z)*n)||1,dir:dir.clone(),up:key==='launch',combo:t.combo};hit(t,f,key,power,dir,point);body70.fling(t,f,key)}
 return {body:f=>rag100.make(size(f)),blow(f,dir,power,up){const s=get(f);s.last={power,side:Math.random()<.5?-1:1,dir:dir.clone(),up,combo:1};if(s.rag&&f.rag67)kickOff(f,s)},quick,pose,store,tick,struck,mark,fell,wall,kick,begin,clear,get,choose,up:f=>{const R=get(f).rag;return R&&R.up||null},down:f=>f.down67>0||!!get(f).rag,reset(){for(const f of Ht){clear(f);f.rag67=0;f.qr67=0}}}
})();
