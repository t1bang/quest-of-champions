// ---- Study 73. The top half comes alive. Hips start a strike, the spine coils and unwinds, the shoulder reaches, the head stays on the target. ----
// Runs last, after every pose module. Hands and feet keep their exact spot in the world, so contact and hit logic never change.
const life73=(()=>{
 const V=()=>new It.Vector3(),Q=()=>new It.Quaternion(),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},R=Math.PI/180,TAU=Math.PI*2;
 const J=['Lumbar','Thorax','Chest','Neck','Head','ClavicleL','ClavicleR','ShoulderL','ForearmL','HandL','ShoulderR','ForearmR','HandR','ThighL','ShinL','AnkleL','ThighR','ShinR','AnkleR'],SP=[['Lumbar',.26],['Thorax',.36],['Chest',.38]];
 const ARM={L:['ShoulderL','ForearmL','HandL'],R:['ShoulderR','ForearmR','HandR']},LEG={L:['ThighL','ShinL','AnkleL'],R:['ThighR','ShinR','AnkleR']};
 const st=new WeakMap(),q=Q(),q1=Q(),q2=Q(),e=new It.Euler(),a=V(),b=V(),c=V(),d=V(),g=V();
 const spring=()=>({x:0,v:0}),PACE={boxer:[1.75,1.15],quick:[1.9,1.2],flow:[1.35,1.1],dance:[1.5,1.35],kick:[1.6,1.05],heavy:[1.05,.75]};
 function make(f){const s={sk:f.skinMesh.skeleton,b:J.map(n=>land66.bone(f,n)),old:J.map(Q),hp0:V(),dirty:false,yaw:spring(),pitch:spring(),lean:spring(),sink:spring(),fore:spring(),side:spring(),clL:[0,0],clR:[0,0],hip:null,rate:0,on:0,calm:0,t:(f.i||0)*1.7,hL:V(),hR:V(),fL:V(),fR:V(),qL:Q(),qR:Q(),qh:Q(),gL:Q(),gR:Q()};st.set(f,s);return s}
 const get=f=>{const s=st.get(f);return s&&s.sk===f.skinMesh.skeleton?s:make(f)};
 // before the next frame is posed, hand back the joints exactly as the other modules left them
 function undo(f){const s=st.get(f);if(!s||!s.dirty||s.sk!==f.skinMesh.skeleton)return;for(let i=0;i<J.length;i++)s.b[i]&&s.b[i].quaternion.copy(s.old[i]);f.hip.position.copy(s.hp0);s.dirty=false;f.root.updateMatrixWorld(true)}
 function push(p,to,w,z,dt){for(let n=Math.max(1,Math.ceil(dt*240)),h=dt/n,i=0;i<n;i++){p.v+=(w*w*(to-p.x)-2*z*w*p.v)*h;p.x+=p.v*h}return p.x}
 function step(f,dt){
  if(!f.root.visible||YA||!f.skinMesh||!(ve==='fight'||ve==='round'||ve==='result'||ve==='pause'))return;const s=get(f),B=s.b;if(B.some(x=>!x))return;
  for(let i=0;i<J.length;i++)s.old[i].copy(B[i].quaternion);s.hp0.copy(f.hip.position);s.dirty=true;live(f,s,B,dt);if(f.rig73)joints(f,s,B)}
 // ---- joint limits, always last: an elbow folds one way only, a forearm rolls so far, a wrist bends so far, a head turns so far. A body falling loose obeys them too.
 const DN=new It.Vector3(0,-1,0),qS=Q(),qF=Q(),qH=Q(),qC=Q(),qn=Q(),qt=Q(),u=V(),w1=V(),n1=V(),IX=n=>body73.SLOT.indexOf(n),near=(x,L)=>{const m=Math.abs(x);return m<=L?x:Math.sign(x)*L*(1-(m-L)/(Math.PI-L))};
 const roll=(q,ax)=>{let w=q.w,p=q.x*ax.x+q.y*ax.y+q.z*ax.z;if(w<0){w=-w;p=-p}return 2*Math.atan2(p,w)};
 function joints(f,s,B){
  const bq=f.rig73.h.bq,loose=hurt67.get(f).rag||f.ko||f.down67>0||f.stun>0,m=s.lim||(s.lim={L:0,R:0}),CH=B[2];
  // head against chest
  {const HE=B[4];CH.getWorldQuaternion(qC);HE.getWorldQuaternion(qH);qt.copy(bq[IX('Chest')]).conjugate().multiply(bq[IX('Head')]).premultiply(qC);qn.copy(qt).conjugate().premultiply(qH);const an=2*Math.acos(Math.min(1,Math.abs(qn.w))),L=loose?.95:1.35;if(an>L){qt.slerp(qH,L/an);HE.parent.getWorldQuaternion(qn).invert();HE.quaternion.copy(qn.multiply(qt));HE.updateMatrixWorld(true)}}
  for(const [sd,i] of [['L',7],['R',10]]){const S=B[i],F=B[i+1],H=B[i+2];S.getWorldQuaternion(qS);F.getWorldQuaternion(qF);H.getWorldQuaternion(qH);u.copy(DN).applyQuaternion(qS);w1.copy(DN).applyQuaternion(qF);
   d.copy(w1).applyQuaternion(qt.copy(qS).conjugate());const fl=Math.acos(cl(-d.y,-1,1)),ph=Math.atan2(d.x,-d.z),k=ss(.10,.38,fl);let al=ph-near(ph,.60),was=m[sd],df=al-was;df-=Math.round(df/TAU)*TAU;al=was+df*k;m[sd]=al-Math.round(al/TAU)*TAU;if(k<.02&&!loose)m[sd]*=.9;
   let ep=0;if(Math.abs(al)>.002)qS.premultiply(qt.setFromAxisAngle(u,al));
   if(loose){qn.copy(bq[IX('Chest')]).conjugate().premultiply(qC).multiply(bq[IX('Arm1'+sd)]);n1.copy(DN).applyQuaternion(qn);qn.premultiply(qt.setFromUnitVectors(n1,u));const t=roll(qt.copy(qn).conjugate().premultiply(qS),u);ep=near(t,1.85)-t;if(Math.abs(ep)>.002){qt.setFromAxisAngle(u,ep);qS.premultiply(qt);qF.premultiply(qt);qH.premultiply(qt);w1.applyQuaternion(qt)}}
   const ch=Math.abs(al)+Math.abs(ep);if(ch>.002){n1.copy(DN).applyQuaternion(qS);qn.copy(qS).premultiply(qt.setFromUnitVectors(n1,w1));const t=roll(qt.copy(qF).conjugate().premultiply(qn),w1);qF.premultiply(qt.setFromAxisAngle(w1,t*ss(0,.6,ch)))}
   // the palm: roll first, then bend
   qn.copy(bq[IX('Fore0'+sd)]).conjugate().multiply(bq[IX('Hand'+sd)]).premultiply(qF);{const t=roll(qt.copy(qn).conjugate().premultiply(qH),w1),t2=near(t,loose?1.45:1.80);if(Math.abs(t2-t)>.002)qH.premultiply(qt.setFromAxisAngle(w1,t2-t))}
   n1.copy(DN).applyQuaternion(qn);g.copy(DN).applyQuaternion(qH);const wb=n1.angleTo(g),L=loose?.95:1.45;if(wb>L){c.crossVectors(g,n1).normalize();qH.premultiply(qt.setFromAxisAngle(c,wb-L))}
   S.parent.getWorldQuaternion(qn).invert();S.quaternion.copy(qn.multiply(qS));F.quaternion.copy(qn.copy(qS).conjugate().multiply(qF));H.quaternion.copy(qn.copy(qF).conjugate().multiply(qH));S.updateMatrixWorld(true)}
 }
 function live(f,s,B,dt){
  const rag=hurt67.get(f).rag,calmer=f.ko||f.down67>0||f.roll>0,goal=rag?0:calmer?.25:1;dt=Math.min(dt||0,.05);if(ve==='pause')dt=0;s.on+=(goal-s.on)*(1-Math.exp(-dt*(goal<s.on?22:7)));if(s.on<.02)return;
  if(!(Qs>0))s.t+=dt;
  const [LU,TH,CH,NE,HE,CL,CR,SL,FL,HL,SR,FR,HR,TL,KL,AL,TR,KR,AR]=B,k=s.on,u=f.uni73||1,P=f.hip;
  // where the hands, the feet and the eyes are now
  HL.getWorldPosition(s.hL);HR.getWorldPosition(s.hR);HL.getWorldQuaternion(s.qL);HR.getWorldQuaternion(s.qR);HE.getWorldQuaternion(s.qh);CH.getWorldQuaternion(q1).invert();
  AL.getWorldPosition(s.fL);AR.getWorldPosition(s.fR);AL.getWorldQuaternion(s.gL);AR.getWorldQuaternion(s.gR);
  const arm=(S,F,w)=>{S.getWorldPosition(a);F.getWorldPosition(b);const L=a.distanceTo(b)+b.distanceTo(w);d.subVectors(w,a);const r=d.length()/L;d.applyQuaternion(q1).divideScalar(L);return {out:ss(.72,.99,r),x:d.x,y:d.y,z:d.z}},l=arm(SL,FL,s.hL),r=arm(SR,FR,s.hR);
  // the hips turn first and the chest trails them for a moment
  P.getWorldQuaternion(q);e.setFromQuaternion(q,'YXZ');let yaw=e.y;if(s.hip==null)s.hip=yaw;let dy=yaw-s.hip;dy-=Math.round(dy/TAU)*TAU;s.hip=yaw;if(dt>1e-4){const w=cl(dy/dt,-16,16);s.rate+=(w-s.rate)*(1-Math.exp(-dt*26))}
  const h=f.att,limb=h&&h.def?land66.limb(f)||'':'',strike=h&&h.def&&!h.ki&&!(f.stun>0),foot=limb.startsWith('Ankle'),side=limb==='HandR'?1:limb==='HandL'?-1:0;let coil=0,drive=0;
  if(strike){const x=h.time/Math.max(.05,h.def[0]),z=(h.time-h.def[0])/Math.max(.08,h.def[1]-h.def[0]);coil=x<.62?Math.sin(Math.PI*cl(x/.62))*(1-.2*x):0;drive=ss(.45,1,x)*(1-ss(.25,1,z))}
  const big=strike&&(h.key==='l'||h.key==='o'||h.key==='launch')?1.25:1;
  let ty=30*(r.out*cl(r.z,-.4,1)-l.out*cl(l.z,-.4,1))*big-coil*side*22*big-cl(s.rate*1.5,-16,16);
  let tp=11*(l.out*cl(l.z)+r.out*cl(r.z))*(.8+.35*drive)-11*(l.out*cl(l.y-.25)+r.out*cl(r.y-.25))+6*coil,tl=9*(l.out*cl(l.z)-r.out*cl(r.z))*big;
  // a raised leg is balanced by the chest
  const lift=[0,0];[[AL,1],[AR,-1]].forEach(([A,m],i)=>{A.getWorldPosition(a);P.getWorldPosition(b);const up=ss(-.55,.15,(a.y-b.y)/u);lift[i]=up;if(up>.01&&!(f.y>.25&&!h)){d.subVectors(a,b).applyQuaternion(q1);tp-=16*up*cl(d.z*1.3,-.3,1);tl+=13*up*cl(d.x*1.2,-1,1);ty-=m*10*up*cl(d.z,0,1)}});
  if(f.stun>0){ty*=.4;tp*=.4;tl*=.4}
  // breath: slow at rest, deep when hurt
  const quiet=!h&&!f.beam&&!(f.stun>0)&&!(f.dash>0)&&!f.signature&&!f.slip&&!f.route&&!f.skill&&f.y<.03&&!f.mo?1:0;s.calm+=(quiet-s.calm)*(1-Math.exp(-dt*(quiet?5:20)));
  const tired=1+1.1*cl(1-(f.hp??1000)/(f.max||1000)),br=Math.sin(s.t*TAU*(.27+.10*(tired-1))),still=(1-cl(Math.hypot(l.out,r.out)))*k;
  tp+=-1.7*br*tired*still;tl+=1.1*Math.sin(s.t*1.15+.6)*still;
  // on the balls of the feet: a bounce and a slow shift of weight, in each fighter's own rhythm
  const [bf73,am0]=PACE[f.profile.motion]||[1.5,1],am=am0*(f.real75?1.5:1),ph=s.t*TAU*bf73,rest=s.calm*(f.guard?.35:1)*(B7.matches?.3:1),bounce=(.5-.5*Math.cos(ph))*am*rest,sway=Math.sin(ph*.5)*am*rest;ty+=2.6*sway;tl-=1.5*sway;
  const w=h?30:20,y=push(s.yaw,cl(ty,-42,42),w,.50,dt)*k*R,p=push(s.pitch,cl(tp,-24,24),w*.9,.53,dt)*k*R,n=push(s.lean,cl(tl,-20,20),w*.85,.53,dt)*k*R;
  // weight: sink into a blow, step through it, sit back before it
  const ground=f.y<.04&&!f.ko&&!(f.down67>0)&&!f.freeze&&Math.min(lift[0],lift[1])<.05?1:0,down=push(s.sink,(-.020*bounce-(strike&&!foot?.040*drive*big+.022*coil:0)-(foot?.012*coil:0))*ground,26,.6,dt)*k*u,go=push(s.fore,(strike&&!foot?.050*drive*big-.030*coil:0)*ground,26,.62,dt)*k*u,sd=push(s.side,.013*sway*ground,14,.7,dt)*k*u;
  if(Math.abs(down)+Math.abs(go)+Math.abs(sd)>2e-4){const ya=f.root.rotation.y;g.set(Math.sin(ya)*go+Math.cos(ya)*sd,down,Math.cos(ya)*go-Math.sin(ya)*sd);const T=P.parent;T.getWorldQuaternion(q).invert();P.position.add(d.copy(g).applyQuaternion(q).divideScalar(T.getWorldScale(c).x||1));f.root.updateMatrixWorld(true);
   for(const [S,A,F0,q0,up] of [['L',AL,s.fL,s.gL,lift[0]],['R',AR,s.fR,s.gR,lift[1]]]){if(up>.35)continue;land66.reach(f,LEG[S],a.copy(F0));A.parent.getWorldQuaternion(q1).invert();A.quaternion.copy(q1.multiply(q0));A.updateMatrixWorld(true)}}
  for(const [name,m] of SP){const o=name==='Lumbar'?LU:name==='Thorax'?TH:CH;q.setFromEuler(e.set(p*m,y*m,n*m,'YXZ'));o.quaternion.multiply(q)}
  // shoulder blades: up with a raised arm, forward with a reach
  const blade=(o,m,z,x)=>{const up=cl((z.y+.15)*19,-3,17)+1.6*br*tired*still+1.2*bounce,fw=cl(z.z*z.out*21-4*(1-z.out)*cl(-z.z),-8,19),f1=1-Math.exp(-dt*18);m[0]+=(up-m[0])*f1;m[1]+=(fw-m[1])*f1;q.setFromEuler(e.set(0,-x*m[1]*k*R,x*m[0]*k*R,'YXZ'));o.quaternion.multiply(q)};
  blade(CL,s.clL,l,1);blade(CR,s.clR,r,-1);LU.updateMatrixWorld(true);
  // eyes stay on the opponent, the neck takes up the difference
  const face=f.stun>0?.35:.88;HE.getWorldQuaternion(q2);q.copy(q2).slerp(s.qh,face*k);q2.invert().premultiply(q);NE.getWorldQuaternion(q);q1.identity().slerp(q2,.5);NE.parent.getWorldQuaternion(q2).invert();NE.quaternion.copy(q2.multiply(q1.multiply(q)));NE.updateMatrixWorld(true);
  HE.parent.getWorldQuaternion(q1).invert();HE.getWorldQuaternion(q2).slerp(s.qh,face*k);HE.quaternion.copy(q1.multiply(q2));HE.updateMatrixWorld(true);
  // hands go back to exactly where the move put them; at rest they float with the breath
  if(still>.05&&rest>.05){const m=still*rest*u,z=.010*am;s.hL.y-=(.5*z*bounce-.004*br)*m*2;s.hR.y-=(.5*z*bounce-.004*br)*m*2;s.hL.x+=z*.6*Math.sin(ph*.5+.7)*m;s.hR.x+=z*.6*Math.sin(ph*.5+2.4)*m;s.hL.y+=z*.7*Math.cos(ph*.5+.7)*m;s.hR.y+=z*.7*Math.cos(ph*.5+2.4)*m}
  land66.reach(f,ARM.L,s.hL);land66.reach(f,ARM.R,s.hR);
  for(const [H,z] of [[HL,s.qL],[HR,s.qR]]){H.parent.getWorldQuaternion(q1).invert();H.quaternion.copy(q1.multiply(z));H.updateMatrixWorld(true)}
 }
 return {step,undo,get,reset(){for(const f of Ht)st.delete(f)}}
})();
