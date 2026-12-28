// ---- Study 70. Bodies with weight: feet that plant, speed that builds and brakes, arcs that carry, and strikes that count when they touch. ----
var body70=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},TAU=Math.PI*2;
 // Weight from the fighter's own build. 1 is an average body.
 const kg=new WeakMap(),mass=f=>{let m=kg.get(f.profile);if(!m)kg.set(f.profile,m=cl(Math.pow(f.profile.build||1,1.25)*Math.pow(f.profile.height||1,.7),.84,1.40));return m},girth=o=>cl((mass(o)-1)*.30,-.03,.09);
 // ---------- speed ----------
 function move(f,A,dt){const s=f.go70||(f.go70={X:0,Y:0,t:-1}),now=wn,m=mass(f);if(now-s.t>.05){s.X*=.25;s.Y*=.25}s.t=now;
  const want=Math.hypot(A.X,A.Y),have=Math.hypot(s.X,s.Y),turn=want>.05&&have>.05&&(A.X*s.X+A.Y*s.Y)<0,rate=dt/((want>have?.085:turn?.055:.075)*(.62+.38*m*m));
  const dx=A.X-s.X,dy=A.Y-s.Y,d=Math.hypot(dx,dy),k=d<rate?1:rate/d;s.X+=dx*k;s.Y+=dy*k;if(want<.05&&Math.hypot(s.X,s.Y)<.07)s.X=s.Y=0;return s}
 const pace=c=>5.65+c*(c>0?1.65:.90);
 const gait=sp=>{const T=cl(.47-.0235*sp,.295,.45),b=cl(.64-.040*sp,.35,.60);return {T,b,L:sp*T*b}},spin=sp=>TAU/gait(sp).T;
 // ---------- flight ----------
 // A hit used to spend its speed in the first few frames and then hang. Same ground covered, spent evenly over the arc.
 function fling(t,f,key){const m=mass(f),push=Math.pow(m,-.55)*Math.pow(mass(t),.22);f.vx*=push;f.vz*=push;if(f.vy>1)f.vy*=Math.pow(m,-.20);
  const v=Math.hypot(f.vx,f.vz),up=f.vy>1||f.y>.12;f.arc70=0;if(!up||v<1.5||f.freeze)return;
  const T=cl((f.vy+Math.sqrt(Math.max(0,f.vy*f.vy+42*f.y)))/21,.16,1.4),n=60*T,old=v*.1515*(1-Math.pow(.89,n))*(1+.95*ss(.12,.8,T)),k=old/(T*(1-Math.pow(.986,n))/(n*.014))/v;f.vx*=k;f.vz*=k;f.arc70=1}
 function drift(f,dt){f.x+=f.vx*dt;f.z+=f.vz*dt;const air=f.arc70&&f.stun>0&&f.y>.02;if(f.arc70&&!f.stun)f.arc70=0;const k=air?.986:.89;f.vx*=k;f.vz*=k}
 // A tap is a jump: one push, then gravity alone draws the arc. Keep holding and it becomes flight, as before.
 function jump(t,dt){t.up73=t.y<=.001?0:(t.up73||0)+dt;if(t.up73<.20){t.vy=6.2;t.hover=0}else{t.vy=Math.min(11.5,Math.max(t.vy,6.2)+dt*60);t.hover=.58}}
 // ---------- contact ----------
 const reach=(t,o,key)=>('oiu'.includes(key)?1.54:1.41)*t.profile.stats.reach*(1+.35*((t.profile.height||1)-1))+girth(o);
 const LIMB={L:['ShoulderL','ForearmL','HandL'],R:['ShoulderR','ForearmR','HandR']},p0=V(),p1=V();
 function touch(t,o,key){if(Math.abs(o.y-t.y)>1.25)return false;const kick='oiu'.includes(key),list=kick?[['AnkleL','ShinL',.09],['AnkleR','ShinR',.09],['ShinL','ThighL',.07],['ShinR','ThighR',.07]]:[['HandL','ForearmL',.085],['HandR','ForearmR',.085]],fx=Math.sin(t.yaw),fz=Math.cos(t.yaw);
  for(const [n,par,pad] of list){const p=land66.at(t,n),from=land66.at(t,par);if((p.x-t.x)*fx+(p.z-t.z)*fz<.34)continue;p.add(p0.subVectors(p,from).setLength(.06));const h=land66.near(o,p,from);if(h&&p.distanceTo(h.q)-h.r-Math.max(0,girth(o))<pad)return true}return false}
 // A strike that misses on the exact beat stays live while the limb is out: if it touches, it hits.
 function late(t,h,dt){h.open70-=dt;if(h.connected||t.stun||h.open70<=0){h.open70=0;return}const o=Ls(t);if(o.inv>0||o.ko||hurt67.down(o)||!hit73.late(t,o,h.key))return;h.open70=0;h.connected=rc(t,o,h.key,h.def[2])==='hit'}
 const inRange=(t,o,h)=>!h||h.command||h.signature||h.connected||Math.hypot(o.x-t.x,o.z-t.z)<reach(t,o,h.key==='launch'?'l':h.key)+.16;
 // ---------- feet ----------
 const map=new WeakMap(),SIDE=['AnkleL','AnkleR'],LEG={AnkleL:['ThighL','ShinL','AnkleL'],AnkleR:['ThighR','ShinR','AnkleR']},q1=new It.Quaternion(),q2=new It.Quaternion(),rq=new It.Quaternion(),ex=new It.Euler();
 const get=f=>{let s=map.get(f);if(!s||s.sk!==f.skinMesh.skeleton)map.set(f,s={sk:f.skinMesh.skeleton,w:0,iw:0,ph:0,v:V(),x:f.x,z:f.z,rest:[null,null],foot:[{at:V(),from:V(),to:V(),lock:0,step:0},{at:V(),from:V(),to:V(),lock:0,step:0}]});return s};
 const busy=f=>f.att||f.beam||f.dash>0||f.chase>0||f.slip||f.signature||f.skill||f.route||f.roll>0||f.ko||f.down67>0||f.freeze||f.y>.03||f.mo||f.pursuit||f.landing>0||hurt67.get(f).rag;
 function feet(f,dt){if(!f.root.visible||YA||!dt)return;const s=get(f);let vx=(f.x-s.x)/dt,vz=(f.z-s.z)/dt;s.x=f.x;s.z=f.z;if(Math.hypot(vx,vz)>26)vx=vz=0;s.v.x+=(vx-s.v.x)*.55;s.v.z+=(vz-s.v.z)*.55;
  const on=ve==='fight'&&!busy(f)&&!(B0>0&&!zt),sp=s.v.length(),hurt=f.stun>0,wGoal=on&&(hurt?sp>.9:!f.guard||sp>.6)?ss(.30,1.15,sp):0,iGoal=on&&!hurt&&sp<.6&&(f.st65>.25||f.guard)?1:0;
  s.w+=(wGoal-s.w)*(1-Math.exp(-dt*(wGoal>s.w?24:15)));s.iw+=(iGoal-s.iw)*(1-Math.exp(-dt*(iGoal?9:26)));if(!on){s.w*=.72;s.iw*=.6}
  rq.setFromAxisAngle(p1.set(0,1,0),f.root.rotation.y);
  // remember how this fighter stands, from the still stance
  if(on&&!hurt&&sp<.05&&f.st65>.3&&s.w<.02){for(let i=0;i<2;i++){const p=land66.at(f,SIDE[i]),b=land66.bone(f,SIDE[i]),l=p.sub(f.root.position).applyQuaternion(q1.copy(rq).invert());b.getWorldQuaternion(q2).premultiply(q1);if(!s.rest[i])s.rest[i]={p:l.clone(),q:q2.clone()};else{s.rest[i].p.lerp(l,.12);s.rest[i].q.slerp(q2,.12)}}}
  if(!s.rest[0]||s.w+s.iw<.012){for(const o of s.foot)o.lock=o.step=0;return}
  const W=Math.max(s.w,s.iw),run=s.w>=s.iw*.8,g=gait(cl(sp,1.1,9)),dx=sp>.01?s.v.x/sp:0,dz=sp>.01?s.v.z/sp:0,hop=.05+.0135*sp;
  if(run){if(f.stride>.1&&!hurt)s.ph=f.run/TAU+.25;else s.ph+=dt/g.T}
  const tgt=[],pit=[0,0];for(let i=0;i<2;i++){const o=s.foot[i],r=s.rest[i],home=p0.copy(r.p);home.y=0;if(run){home.x*=.72;home.z*=.38}home.applyQuaternion(rq);home.x+=f.x;home.z+=f.z;let up=0;
   if(run){const u=((s.ph+i*.5)%1+1)%1;if(u<g.b){if(!o.lock){o.at.set(home.x+dx*g.L*(.5-u/g.b),0,home.z+dz*g.L*(.5-u/g.b));o.lock=1}const e=Math.hypot(o.at.x-home.x,o.at.z-home.z),lim=.24+g.L*.55;if(e>lim){o.at.x=home.x+(o.at.x-home.x)*lim/e;o.at.z=home.z+(o.at.z-home.z)*lim/e}pit[i]=.34*ss(.66,1,u/g.b)}
     else{if(o.lock||!o.sw){o.from.copy(o.lock?o.at:home);o.lock=0;o.sw=1}const k=(u-g.b)/(1-g.b),left=(1-k)*(1-g.b)*g.T;o.to.set(home.x+s.v.x*left+dx*g.L*.5,0,home.z+s.v.z*left+dz*g.L*.5);const e=ss(0,1,k);o.at.lerpVectors(o.from,o.to,e);up=Math.sin(Math.PI*Math.pow(k,.85))*hop;pit[i]=.42*(1-ss(0,.45,k))-.16*Math.sin(Math.PI*k)}
     if(o.lock)o.sw=0;o.step=0}
   else{ // standing: hold the ground, and take a small step when the body has turned or drifted away
     if(!o.lock&&!o.step){const p=land66.at(f,SIDE[i]);o.at.set(p.x,0,p.z);o.lock=1}const e=Math.hypot(o.at.x-home.x,o.at.z-home.z);if(o.lock&&e>.13&&!s.foot[1-i].step){o.lock=0;o.step=1e-4;o.from.copy(o.at)}
     if(o.step){o.step+=dt/.17;const k=cl(o.step);o.at.lerpVectors(o.from,o.to.set(home.x,0,home.z),ss(0,1,k));up=Math.sin(Math.PI*k)*.055;if(k>=1){o.step=0;o.lock=1}}}
   tgt.push(V(o.at.x,f.root.position.y+Math.max(.02,r.p.y)+up,o.at.z))}
  // drop the hips just enough for both legs to reach
  let low=0;for(let i=0;i<2;i++){const L=LEG[SIDE[i]],h=land66.at(f,L[0]),k=land66.at(f,L[1]),a=land66.at(f,L[2]),len=(h.distanceTo(k)+k.distanceTo(a))*.985,t=p1.copy(tgt[i]);const fl=Math.hypot(t.x-h.x,t.z-h.z),mx=fl<len?Math.sqrt(len*len-fl*fl):.25;low=Math.max(low,h.y-t.y-mx)}
  if(low>0){f.hip.position.y-=Math.min(.17,low)*W/f.root.scale.y;f.root.updateMatrixWorld(true)}
  for(let i=0;i<2;i++){const n=SIDE[i],b=land66.bone(f,n);land66.reach(f,LEG[n],land66.at(f,n).lerp(tgt[i],W));q2.copy(rq).multiply(s.rest[i].q);if(pit[i])q2.multiply(q1.setFromEuler(ex.set(pit[i],0,0)));b.parent.getWorldQuaternion(q1).invert();q1.multiply(q2);b.quaternion.slerp(q1,W*.9);b.updateMatrixWorld(true)}}
 // ---------- solid bodies ----------
 // A lunging clip can carry the hips further than the opponent is away. The body stops at the other body; the arm does the rest.
 const lead=(b,ux,uz)=>{let m=-9;for(const n of ['Pelvis','Thorax','Neck']){const p=land66.at(b,n);m=Math.max(m,(p.x-b.root.position.x)*ux+(p.z-b.root.position.z)*uz)}return m};
 function space(f){const o=Ls(f);if(!o||f.freeze||!f.root.visible||f.slip||o.slip||f.roll||o.roll||Math.abs(f.y-o.y)>1.0||hurt67.get(o).rag)return null;const dx=o.x-f.x,dz=o.z-f.z,gap=Math.hypot(dx,dz);if(gap<.25||gap>3.2)return null;const ux=dx/gap,uz=dz/gap,own=lead(f,ux,uz);return {o,ux,uz,own,free:gap-own-lead(o,-ux,-uz)-.47-girth(f)-girth(o)}}
 const room=f=>{const s=space(f);return s?Math.max(0,s.free):9};
 function apart(f){const s=space(f);if(!s)return;const {o,ux,uz,own}=s;let over=(f.att?.05:0)-s.free;if(over<=0)return;
  over*=f.att||!o.att?(f.att?1:.5):.25;over=Math.min(over,Math.max(.22,own+.20),1.05);const v=V(-ux*over,0,-uz*over),p=f.hip.parent;f.hip.position.add(v.applyQuaternion(p.getWorldQuaternion(new It.Quaternion()).invert()).divideScalar(p.getWorldScale(V()).x||1));f.root.updateMatrixWorld(true)}
 return {jump,room,mass,girth,apart,move,pace,spin,gait,fling,drift,reach,touch,late,inRange,feet,get}
})();
