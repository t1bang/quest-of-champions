// ---- Study 76. How the new fighters move. One system drives the whole body: a real recorded move sets the goal, joints with weight and muscle
// follow it, feet stay where they are put, the blow is placed on the other body's skin, and a hit is a push at one point that travels through the joints.
const act76=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),Q=()=>new It.Quaternion(),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,DG=Math.PI/180;
 const N=['Pelvis','Lumbar','Thorax','Chest','Neck','Head','ClavicleL','ShoulderL','ForearmL','ClavicleR','ShoulderR','ForearmR','ThighL','ShinL','AnkleL','ThighR','ShinR','AnkleR','HandL','HandR'],PA=[-1,0,1,2,3,4,3,6,7,3,9,10,0,12,13,0,15,16,8,11],SW=[0,1,2,3,4,5,9,10,11,6,7,8,15,16,17,12,13,14],NB=20;
 // ---- clips
 let D=null,CH=0,NF=0;(async()=>{try{const b=Uint8Array.from(atob(motion76.d),c=>c.charCodeAt(0)),u=new Uint8Array(await unzip74(new Blob([b])));NF=motion76.n;CH=motion76.c;const T=NF*CH,o=new Int16Array(T);for(let c=0,i=0;c<CH;c++){let v=0;for(let t=0;t<NF;t++,i++){v+=(u[i]|u[T+i]<<8)<<16>>16;o[t*CH+c]=v}}D=o;motion76.d=''}catch(e){console.warn('Study 76 clips',e.message||e)}})();
 const clip=n=>motion76.m[n],qa=Q();
 // fr counts sixtieths of a second from the first frame
 function sample(out,name,fr,mir,loop){const [o,n,,st]=clip(name);let u=fr/st;if(loop)u=((u%n)+n)%n;else u=cl(u,0,n-1);const i=Math.min(loop?n-1:Math.max(0,n-2),u|0),k=u-i,A=(o+i)*CH,B=(o+(loop?(i+1)%n:Math.min(n-1,i+1)))*CH;
  for(let b=0;b<18;b++){const s=(mir?SW[b]:b)*4,t=out.q[b];t.set(D[A+s],D[A+s+1],D[A+s+2],D[A+s+3]);qa.set(D[B+s],D[B+s+1],D[B+s+2],D[B+s+3]);t.normalize().slerp(qa.normalize(),k);if(mir)t.set(t.x,-t.y,-t.z,t.w)}
  const p=j=>(D[A+72+j]*(1-k)+D[B+72+j]*k)/4096;out.p.set(mir?-p(0):p(0),p(1),p(2));const f=D[(k<.5?A:B)+75];out.c[0]=mir?f>>1&1:f&1;out.c[1]=mir?f&1:f>>1&1;return out}
 const pose=()=>({q:Array.from({length:NB},Q),p:V(),c:[1,1]});
 // ---- who fights how. every button has its own answers, taken in turn
 const STYLE={
  tone:{st:'stB',rate:1,j:['tJab','hookL'],k:['tCross','bodyR'],l:['tHook','crossB'],launch:['tUpper'],u:['low'],i:['tSparta'],o:['round'],wide:.02,run:'runF'},
  dachaman:{st:'stF',rate:.92,j:['jabB','tBJab'],k:['hookR2','crossC'],l:['hookR3','tOver'],launch:['upperL'],u:['quick'],i:['front'],o:['tCres'],wide:.03,run:'runF'},
  tonyt:{st:'stC',rate:.90,j:['jabC','jabA'],k:['crossA','bodyR'],l:['tOver','hookR1'],launch:['upperR'],u:['low'],i:['high'],o:['side'],wide:.01,run:'runN'},
  oxmccoy:{st:'fighter',rate:.86,j:['hookL','bodyL'],k:['hookR3','tCross'],l:['chop1','chop2'],launch:['tUpper'],u:['push'],i:['tSparta'],o:['front'],wide:.07,heavy:1,run:'runN'}
 };
 const BACK={tHook:1.7,chop1:1.25,chop2:1.25,crossB:1.2,tOver:1.2};
 const AIR={j:['crossB'],k:['tOver','crossB'],l:['chop1','chop2'],u:['quick'],i:['side'],o:['round']};
 // where a blow lands, how it travels (to the striker's left, up, forward) and which part of the limb touches
 const KIND={straight:{v:[0,.02,1],z:'head'},over:{v:[.12,-.30,.95],z:'head'},hook:{v:[.80,.08,.60],z:'head'},upper:{v:[.05,.86,.50],z:'chin'},body:{v:[.10,.10,1],z:'gut'},chop:{v:[.42,-.62,.66],z:'neck'},head:{v:[0,-.25,1],z:'head'},
  push:{v:[0,.06,1],z:'belly',t:[0,-1,.35]},front:{v:[0,.25,1],z:'chest',t:[0,-1,.45]},round:{v:[.82,.08,.55],z:'side',t:[0,.25,.40]},side:{v:[.15,.05,1],z:'chest',t:[0,-1,-.15]},low:{v:[.80,-.06,.60],z:'leg',t:[0,.30,.30]}};
 const isKick=k=>k in KIND&&!!KIND[k].t;
 // recorded runs: natural speed in metres a second and length of one full cycle
 const RUN={runF:[6.25,3.33],runN:[4.89,3.59],runB:[3.47,2.20]};
 const st=new WeakMap(),key=f=>f.skinMesh.skeleton;
 function make(f){const b=N.map(n=>land66.bone(f,n)),s={sk:key(f),b,toe:[land66.bone(f,'ToeL'),land66.bone(f,'ToeR')],off:b.map(x=>x.position),T:pose(),X:pose(),C:pose(),R:pose(),vs:V(),mv:0,rp7:Math.random(),th:0,back:false,wa:0,wk:1,air:0,fl:[],
   S:Array.from({length:NB},Q),W:Array.from({length:NB},()=>V()),G:Array.from({length:NB},Q),GP:Array.from({length:NB},()=>V()),G0:Array.from({length:NB},Q),P:V(),vP:V(),
   old:b.map(Q),hp0:V(),dirty:false,disp:b.map(Q),dh:V(),shown:false,ex:b.map(Q),eh:V(),ek:1,was:false,mode:'',ph:Math.random()*60,c:null,rec:null,cnt:{},lastT:-9,lastL:'',tone:1,hurt:null,sh:V(),shw:0,shake:0,
   ft:[0,1].map(()=>({p:V(),q:Q(),m:'',u:0,a:V(),aq:Q(),T:.16,lift:.05,D:V(),Dq:Q(),off:V()})),goal:null,gk:0,gp:V(),blk:0,vr:V(),rp:V(f.x,f.y,f.z),roll:[0,0],hand:0,snap:1};st.set(f,s);return s}
 const get=f=>{const s=st.get(f);return s&&s.sk===key(f)?s:make(f)};
 // everyone else fights by type
 const TYPE={
  boxer:{st:'boxer',rate:1.1,j:['jabA','hookL'],k:['crossA','bodyR'],l:['crossB','tHook'],launch:['tUpper'],u:['low'],i:['front'],o:['round'],wide:.01,run:'runF'},
  quick:{st:'stE',rate:1.15,j:['jabB','jabC'],k:['crossC','hookR2'],l:['hookR1','tOver'],launch:['upperL'],u:['quick'],i:['high'],o:['tCres'],wide:0,run:'runF'},
  flow:{st:'stF',rate:1,j:['jabC','tJab'],k:['hookR2','crossA'],l:['tOver','hookR3'],launch:['upperR'],u:['quick'],i:['side'],o:['wheel'],wide:.02,run:'runF'},
  kick:{st:'stA',rate:1.05,j:['jabB','jabA'],k:['crossC','crossA'],l:['crossB','hookR1'],launch:['upperL'],u:['low'],i:['high','side'],o:['round','wheel'],wide:.01,run:'runF'},
  dance:{st:'stF',rate:1.2,j:['jabA','tBJab'],k:['hookR1','crossC'],l:['hookR3','tHook'],launch:['tUpper'],u:['quick'],i:['front'],o:['tCres'],wide:.03,run:'runF'},
  heavy:{st:'fighter',rate:.9,j:['hookL','bodyL'],k:['hookR3','tCross'],l:['chop1','tHook'],launch:['upperR'],u:['push'],i:['tSparta'],o:['front'],wide:.05,heavy:1,run:'runN'}
 };
 let all=true;const style=f=>STYLE[f.profile.id]||TYPE[f.profile.motion]||TYPE.boxer,able=f=>!!(D&&(f.real75||all)&&f.rig73);
 const striking=f=>{const h=f.att;return !!(h&&h.def&&!h.ki&&!f.beam&&!(f.stun>0)&&h.skill!=='blast'&&'jkluiolaunch'.includes(h.key)&&!(h.command&&Math.abs(h.command.spin)>.3))};
 // which frames are ours: standing, guarding, striking and being hit on the ground. Falls, flights, beams and film scenes keep their own drivers
 function own(f){if(!able(f)||!f.root.visible||YA||off76)return false;if(ve!=='fight'&&!(ve==='round'&&!fin65.on))return false;if(hold10&&(hold10.t===f||hold10.v===f))return false;/* a grab by the hair or the jacket has its own pose */if(f.mo||f.beam||f.freeze>0||f.ko||hurt67.get(f).rag||f.down67>0||f.splat60||f.roll>0||f.charge||f.pursuit||f.chase>0||duel67.on||Zf.duel)return false;
  if(striking(f))return true;if(f.att||f.signature||f.skill||f.route&&!f.att&&f.dash>0||f.slip||f.dash>0)return false;if(f.stun>0)return f.reaction!=='launch'||f.y<.05;return true}
 let off76=false;
 // ---- small maths
 const k1n=V(),q3l=Q(),v0=V(),v1=V(),v2=V(),v3=V(),v4=V(),v0a=V(),v4b=V(),q0=Q(),q1=Q(),q2=Q(),q3=Q(),e0=new It.Euler(),UP=V(0,1,0);
 const vec=(q,o)=>{let w=q.w,x=q.x,y=q.y,z=q.z;if(w<0){w=-w;x=-x;y=-y;z=-z}const n=Math.hypot(x,y,z);if(n<1e-7)return o.set(0,0,0);const a=2*Math.atan2(n,w)/n;return o.set(x*a,y*a,z*a)},exp=(v,h,o)=>{const a=v.length()*h;if(a<1e-9)return o.set(0,0,0,1);const s=Math.sin(a/2)/a*h;return o.set(v.x*s,v.y*s,v.z*s,Math.cos(a/2))};
 // forward pass over the pose: world turn and place of every joint
 function fk(f,s,X,hip){const k=f.root.scale.x,R=f.root.quaternion,O=f.root.position;for(let i=0;i<NB;i++){const p=PA[i];if(p<0){s.G[0].multiplyQuaternions(R,X.q[0]);s.GP[0].copy(hip).multiplyScalar(k).applyQuaternion(R).add(O)}else{s.G[i].multiplyQuaternions(s.G[p],X.q[i]);s.GP[i].copy(s.off[i]).multiplyScalar(k).applyQuaternion(s.G[p]).add(s.GP[p])}}}
 // lowest point of a shoe
 const sole=(f,s,i,G,P)=>{const o=skin76.of(f).foot['LR'[i]],k=f.root.scale.x;let lo=9;for(const z of [o.heel,o.toe*.72]){v0.set(0,-o.sole,z).multiplyScalar(k).applyQuaternion(G);lo=Math.min(lo,P.y+v0.y)}return lo};
 // ---- before the next frame is posed, hand the joints back as the other modules left them
 function undo(f){const s=st.get(f);if(!s||!s.dirty||s.sk!==key(f))return;for(let i=0;i<NB;i++)s.b[i].quaternion.copy(s.old[i]);f.hip.position.copy(s.hp0);s.dirty=false;f.root.updateMatrixWorld(true)}
 // a body that starts to fall starts from the pose on screen
 function lend(f){const s=st.get(f);if(!s||!s.shown||s.sk!==key(f)||!able(f))return;for(let i=0;i<NB;i++)s.b[i].quaternion.copy(s.disp[i]);f.hip.position.copy(s.dh);f.root.updateMatrixWorld(true)}
 // ---- choosing the move
 const punch=h=>h.key==='launch'||'jkl'.includes(h.key);
 function pick(f,s,h){const S=style(f),K=h.key==='launch'?'launch':h.key,L=f.y>.12&&AIR[K]||S[K]||S.k;let n=s.cnt[K]||0,c=L[n%L.length];
  if(wn-s.lastT<.75&&L.length>1&&punch(h)){const li=clip(c)[5],side=s.mir?'LR'[li==='L'?1:0]:li;if(side===s.lastL)c=L[(n+1)%L.length]}else if(wn-s.lastT>1.6&&K!=='l')c=L[0];
  s.cnt[K]=L.indexOf(c)+1;const m=clip(c),mir=!!s.mir,li=m[5]==='H'?'H':mir?(m[5]==='L'?'R':'L'):m[5];s.lastL=li;s.lastT=wn;
  const C={name:c,mir,n:(m[1]-1)*m[3],cf:m[2]*m[3],kind:m[4],limb:li,h,hit:0,fr:0,side:li==='R'?1:-1,t:0};
  // the body at the moment of contact, standing at the origin: this is where the blow wants its target
  sample(s.C,c,C.cf,mir);const k=f.root.scale.x,G=[],P=[];for(let i=0;i<NB;i++){const p=PA[i];if(p<0){G[0]=s.C.q[0].clone();P[0]=s.C.p.clone()}else{G[i]=G[p].clone().multiply(s.C.q[i]);P[i]=s.off[i].clone().applyQuaternion(G[p]).add(P[p])}}
  let lo=9;for(let i=0;i<2;i++){const o=skin76.of(f).foot['LR'[i]];for(const z of [o.heel,o.toe*.72]){v0.set(0,-o.sole,z).applyQuaternion(G[i?17:14]);lo=Math.min(lo,P[i?17:14].y+v0.y)}}
  const kick=isKick(C.kind),t=li==='H'?5:kick?(li==='L'?14:17):(li==='L'?18:19),r=li==='H'?4:kick?(li==='L'?12:15):(li==='L'?7:10),e=kick?(li==='L'?13:16):(li==='L'?8:11);
  C.f0=Math.max(0,C.cf-h.def[0]*60*1.75);C.tip=P[t].clone();C.tip.y-=lo;C.root=P[r].clone();C.root.y-=lo;C.dir=li==='H'?V(0,0,1):P[t].clone().sub(P[e]).normalize();C.tq=G[t].clone();C.t=t;C.r=r;C.kick=kick;C.reach=Math.hypot(C.tip.x,C.tip.z);return C}
 // a body that is already falling: hit whatever part is nearest
 function loose(f,o,s){const tip=s.b[s.c.t].getWorldPosition(v4);let best=9,z='chest';for(const [k,y] of [['head',0],['chest',1.46],['gut',1.16],['gut',1.0]]){v3.copy(tip).sub(land66.at(o,k==='head'?'Head':y>1.3?'Chest':y>1.1?'Lumbar':'Pelvis')).normalize();if(k==='head')skin76.headPt(o,v3,p3,k1n);else skin76.trunk(o,y,v3,p3,k1n);const d=p3.distanceTo(tip)-(k==='head'?.06:0);if(d<best){best=d;z=k;aP.copy(p3);aN.copy(k1n)}}return z}
 // where on the other body this blow should land, from where that body is now
 const aP=V(),aN=V(),aD=V();
 function target(f,s,C,o){const K=KIND[C.kind],sd=C.side,yaw=f.yaw,c=Math.cos(yaw),n=Math.sin(yaw),vx=K.v[0]*sd,vz=K.v[2];/* striker's left is +x */aD.set(vx*c+vz*n,K.v[1],-vx*n+vz*c).normalize();
  v3.copy(aD).negate();let z=K.z;const zone={head:'head',chin:'head',neck:'head',gut:'gut',belly:'gut',chest:'chest',side:'head',leg:'leg'}[z];
  if(!skin76.of(o)){land66.bone(o,'Head').getWorldPosition(aP);aP.y+=.1;aN.copy(v3);return {zone,part:'head'}}
  if(hurt67.get(o).rag&&s.c){const k=loose(f,o,s);return {zone:k,part:k==='head'?'head':k==='gut'?'belly':'ribs'}}
  if(o.guard&&z!=='leg'){/* a guard is made of forearms: that is what gets hit */const low=z==='gut'||z==='belly'||z==='chest';let best=9;for(const e of 'LR')for(const u of low?[.05,.2]:[.45,.75]){skin76.limbPt(o,'Fore',e,u,v3,p3,k1n);const d=Math.hypot(p3.x-f.x,p3.z-f.z);if(d<best){best=d;aP.copy(p3);aN.copy(k1n)}}return {zone,part:'fore'}}
  if(z==='head'){v3.y=cl(v3.y,-.35,.45)-.10;v3.normalize();skin76.headPt(o,v3,aP,aN)}
  else if(z==='chin'){v3.y=-.42;v3.normalize();skin76.headPt(o,v3,aP,aN)}
  else if(z==='side'){v3.y=-.12;v3.normalize();skin76.headPt(o,v3,aP,aN);const top=s.C?C.tip.y+.35:1.9;if(aP.y-f.y>top){v3.y=0;v3.normalize();skin76.trunk(o,1.52,v3,aP,aN)}}
  else if(z==='neck'){land66.bone(o,'Neck').getWorldPosition(aP);land66.bone(o,'Shoulder'+(v3.dot(v4.set(Math.cos(o.yaw),0,-Math.sin(o.yaw)))>0?'L':'R')).getWorldPosition(v4);aP.lerp(v4,.42);aP.y+=.055*(o.uni73||1);aN.set(v3.x*.5,.8,v3.z*.5).normalize()}
  else if(z==='leg'){v3.y=0;v3.normalize();const l=land66.at(o,'ThighL'),r=land66.at(o,'ThighR'),e=(l.x-r.x)*v3.x+(l.z-r.z)*v3.z>0?'L':'R';skin76.limbPt(o,'Leg',e,.62,v3,aP,aN)}
  else{v3.y=0;v3.normalize();skin76.trunk(o,z==='gut'?1.16:z==='belly'?1.13:1.46,v3,aP,aN)}
  return {zone,part:z==='leg'?'thigh':zone==='gut'?'belly':zone==='chest'?'ribs':'head'}}
 const fistLen=f=>skin76.of(f).fist;
 // the wrist or ankle position that puts knuckles, sole or shin on that spot
 function tipFor(f,C,dir,tq,out){const k=f.root.scale.x;if(C.limb==='H'){return out.copy(aP).addScaledVector(dir,-.135*k)}if(!C.kick)return out.copy(aP).addScaledVector(dir,-(fistLen(f)+.004)*k);
  const o=skin76.of(f).foot[C.limb],t=KIND[C.kind].t;v0.set(0,t[1]<0?-o.sole:o.top*.8,t[2]*o.toe).multiplyScalar(k).applyQuaternion(tq);return out.copy(aP).sub(v0).addScaledVector(aN,.012)}
 // The lead side is chosen so the chest is open to the camera. When the fight turns round, the fighter switches stance.
 function face(f,s,dt,quiet){const c=Je.position,dx=c.x-f.x,dz=c.z-f.z,side=(dx*Math.cos(f.yaw)-dz*Math.sin(f.yaw))/(Math.hypot(dx,dz)||1),want=side>0;if(s.mir==null){s.mir=want;s.mt=0;return}if(quiet&&want!==s.mir&&Math.abs(side)>.22){s.mt+=dt;if(s.mt>.28){s.mir=want;s.mt=0}}else s.mt=0}
 // ---- goal pose for this frame
 const near=(f,o)=>Math.hypot(o.x-f.x,o.z-f.z);
 const bend=(X,i,x,y,z)=>{q0.setFromEuler(e0.set(x*DG,y*DG,z*DG,'YXZ'));X.q[i].multiply(q0)};
 const armQ=(()=>{const x=V(),y=V(),z=V(),m=new It.Matrix4();return (d,f,o)=>{y.copy(d).normalize().negate();z.copy(f).addScaledVector(y,-f.dot(y)).normalize().negate();x.crossVectors(y,z);return o.setFromRotationMatrix(m.makeBasis(x,y,z))}})();
 // an arm given as directions in the chest's frame: upper arm, the way the elbow folds, and how far
 function arm(X,sd,ux,uy,uz,fx,fy,fz,deg,w){const S=sd>0?7:10,C=S-1;v0.set(ux*sd,uy,uz);v1.set(fx*sd,fy,fz);armQ(v0,v1,q0);q1.copy(X.q[C]).conjugate().multiply(q0);X.q[S].slerp(q1,w);q0.setFromAxisAngle(v0.set(1,0,0),deg*DG);X.q[S+1].slerp(q0,w)}
 function aimHead(f,s,o,X,w,at){ // eyes on the other fighter, within what a neck can do
  const k=f.root.scale.x;v0.copy(at||land66.at(o,'Head'));v0.y+=.06;v0.sub(s.GP[5]);q0.copy(s.G[3]).conjugate();v0.applyQuaternion(q0);const yr=Math.atan2(v0.x,v0.z),y=cl(yr,-1.15,1.15);w*=1-ss(1.6,2.5,Math.abs(yr));{const e=1-Math.exp(-s.dts*13);s.ly=(s.ly||0)+(y-(s.ly||0))*e;s.lw=(s.lw||0)+(w-(s.lw||0))*(1-Math.exp(-s.dts*11))}w=s.lw;const p=cl(-Math.atan2(v0.y,Math.hypot(v0.x,v0.z)),-.5,.6);q1.setFromEuler(e0.set(p*.45,s.ly*.45,0,'YXZ'));X.q[4].slerp(q1,w);q1.setFromEuler(e0.set(p*.55,s.ly*.55,0,'YXZ'));X.q[5].slerp(q1,w)}
 const broad=(X,S)=>{if(S.heavy){const w=S.wide*57;bend(X,7,0,0,w*.9);bend(X,10,0,0,-w*.9);bend(X,2,3,0,0);bend(X,3,4,0,0)}};
 function choose(f,s,dt,dts){const S=style(f),o=Ls(f),X=s.T,h=f.att;face(f,s,dts,!striking(f)&&!(f.stun>0));s.look=.8;let mode;
  if(striking(f)){mode='att';if(!s.c||s.c.h!==h){s.c=pick(f,s,h);s.rec=null;s.gk=0;s.goal=null;s.cut=1}const C=s.c,b=h.def[0],x=h.def[1],T=h.time;
   if(T<b)C.fr=C.f0+(C.cf-C.f0)*Math.pow(cl(T/b),1.06);else{const rate=cl((C.n-C.cf)/60/(x-b+.12)*(BACK[C.name]||1),1.05,2.0);C.fr=Math.min(C.n,C.cf+(T-b)*60*rate+(C.hit?Math.min(1.4,C.creep||0):0));C.rate=rate}if(Qs>0&&C.hit)C.creep=(C.creep||0)+dt*5;
   sample(X,C.name,C.fr,C.mir);s.rec={C,fr:C.fr,rate:C.rate||1};s.look=C.kick?.55:.7}
  else if(f.stun>0){mode='hurt';s.rec=null;s.c=null;s.ph+=dts*20*S.rate;sample(X,S.st,s.ph,!!s.mir,true);flinch(f,s,X);s.look=.12}
  else if(f.guard){mode='guard';s.rec=s.c=null;sample(X,'cover',5+3*Math.sin(wn*3.1+f.i),!!s.mir);travel(f,s,X,dts,true);s.look=.75}
  else if(s.rec&&s.rec.fr<s.rec.C.n-.5&&Math.hypot(s.vs.x,s.vs.z)<1.6){mode='rec';s.c=null;const r=s.rec;r.fr=Math.min(r.C.n,r.fr+dts*60*Math.min(1.35,r.rate));sample(X,r.C.name,r.fr,r.C.mir);if(r.fr>r.C.n-1){s.rec=null}}
  else{mode='idle';s.c=s.rec=null;s.ph+=dts*60*S.rate*(.92+.16*Math.sin(wn*.83+f.i*2));sample(X,S.st,s.ph,!!s.mir,true);travel(f,s,X,dts,false);if(s.mv>.5)mode='move'}
  if(mode==='att'||mode==='rec'||mode==='hurt'){s.mv*=Math.exp(-dts*20);s.wa=0;s.wk=1}
  // off the floor: knees come up on the way up and reach for the ground on the way down
  s.air+=(ss(.03,.34,f.y)-s.air)*(1-Math.exp(-dts*30));if(s.air>.02){const w=s.air,C=mode==='att'||mode==='rec'?s.c||s.rec?.C:null,R=sample(s.R,'jump',40*(C?.46:cl(.5-f.vy/14)),C?C.limb!=='L':!!s.mir),up=C?0:mode==='hurt'?.3:.62;for(let i=0;i<18;i++){const leg=i>11,kick=C&&C.kick&&(C.limb==='L'?i<15:i>14);if(leg?kick:!up)continue;X.q[i].slerp(R.q[i],w*(leg?(mode==='hurt'?.55:1):i<6?up:up*.7))}if(!C)X.p.lerp(R.p.setX(0).setZ(0),w*.8);s.wa=0;s.wk=1;s.mv*=1-w}
  if(mode==='idle'){/* up close the lead hand comes home */const w=ss(1.95,1.3,near(f,o))*(S.heavy?46:14);if(w>.5)bend(X,s.mir?11:8,w,0,0)}
  if(mode==='idle'||mode==='hurt'||mode==='rec'&&!s.rec)broad(X,S);
  if(mode!==s.mode){s.since=0;s.mode=mode;s.cut=1}else s.since+=dts;const up=s.air>.3;if(up!==s.up||s.back!==s.bk){s.up=up;s.bk=s.back;s.cut=1}return mode}
 // ---- on the move. The run is picked by direction, its steps are as long as the speed asks for, the hips turn into the path and the chest stays on the opponent
 const LEGS=[12,13,14,15,16,17],wrap=a=>a-Math.round(a/TAU)*TAU;
 function travel(f,s,X,dts,guard){const c=Math.cos(f.yaw),n=Math.sin(f.yaw),v=s.vs,sp=Math.hypot(v.x,v.z),lx=v.x*c-v.z*n,lz=v.x*n+v.z*c;s.mv+=(ss(.7,2.1,sp)-s.mv)*(1-Math.exp(-dts*18));if(s.mv<.01){s.mv=0;s.wa=0;s.wk=1;return}
  if(sp>.6){const a=Math.atan2(lx,lz);if(s.mv<.12)s.th=a,s.back=Math.abs(a)>1.75;else s.th=wrap(s.th+wrap(a-s.th)*(1-Math.exp(-dts*14)));if(s.back?Math.abs(s.th)<1.35:Math.abs(s.th)>1.95)s.back=!s.back}
  const S=style(f),name=s.back?'runB':S.run,[v0,L0]=RUN[name],k=Math.pow(cl(sp/v0,.42,1.5),.62),R=s.R,N=clip(name)[1]*2,th=s.back?wrap(s.th-Math.PI):s.th,ps=cl(th*.55,-1.0,1.0);s.rp7=(s.rp7+sp*dts/(L0*k))%1;sample(R,name,s.rp7*N,false,true);
  q1.setFromAxisAngle(UP,ps);R.q[0].premultiply(q1);R.p.x=0;R.p.z*=.5;for(const i of [1,2,3]){q1.setFromAxisAngle(UP,-ps*.26);R.q[i].premultiply(q1)}
  s.wa=(th-ps)*s.mv;s.wk=mix(1,k,s.mv);const w=s.mv,arms=guard?0:.42;for(let i=0;i<18;i++)X.q[i].slerp(R.q[i],w*(i<1||i>11?1:i<4?.82:i<6?.5:arms));X.p.lerp(R.p,w);X.c[0]=w>.5?R.c[0]:X.c[0];X.c[1]=w>.5?R.c[1]:X.c[1];
  // lean into a start, sit back on the brakes
  q1.copy(f.root.quaternion).conjugate();v0a.copy(s.ac).applyQuaternion(q1);const lp=cl(v0a.z*.010,-.16,.20),lr=cl(-v0a.x*.010,-.16,.16);q0.setFromEuler(e0.set(lp,0,lr,'YXZ'));X.q[0].premultiply(q0)}
 // ---- hurt: what the body tries to do about it, on top of what the blow did to it
 function flinch(f,s,X){const u=s.hurt;if(!u)return;const p=cl(1-f.stun/Math.max(.05,f.hitDuration||.3)),w=(1-ss(.50,1,p))*u.a,sd=u.sd;
  if(u.z==='head'){bend(X,1,-4*w,3*sd*w,2*sd*w);bend(X,2,-7*w,5*sd*w,3*sd*w);bend(X,3,-7*w,6*sd*w,3*sd*w);bend(X,4,-7*w,8*sd*w,5*sd*w);bend(X,5,-8*w,9*sd*w,5*sd*w);const a=.62*cl(w);arm(X,1,.42,-.86,.10,-.1,.1,1,48,a);arm(X,-1,.42,-.86,.10,-.1,.1,1,48,a);X.p.y-=.05*w;X.p.z-=.05*w}
  else if(u.z==='chest'){bend(X,1,3*w,0,0);bend(X,2,9*w,3*sd*w,0);bend(X,3,12*w,4*sd*w,0);bend(X,5,-6*w,0,0);const a=.6*cl(w);arm(X,1,.62,-.60,.42,0,.2,1,44,a);arm(X,-1,.62,-.60,.42,0,.2,1,44,a);X.p.z-=.10*w;X.p.y-=.04*w}
  else if(u.z==='gut'){const h=u.hard;bend(X,0,6*w,0,0);bend(X,1,10*w,0,2*sd*w);bend(X,2,(11+5*h)*w,0,3*sd*w);bend(X,3,(8+5*h)*w,0,0);bend(X,4,3*w,0,0);bend(X,5,7*w,0,0);const a=.92*cl(w*1.2);arm(X,1,.30,-.86,.38,-.95,.10,.35,104,a);arm(X,-1,.34,-.80,.46,-.95,-.12,.35,98,a);X.p.z-=(.14+.06*h)*w;X.p.y-=(.10+.08*h)*w}
  else{bend(X,0,6*w,0,-7*sd*w);bend(X,1,4*w,0,5*sd*w);bend(X,2,6*w,0,5*sd*w);const a=.5*cl(w);arm(X,1,.66,-.64,.30,0,.1,1,40,a);arm(X,-1,.66,-.64,.30,0,.1,1,40,a);X.p.y-=.09*w;X.p.x-=.05*sd*w}}
 // ---- joints with weight. Every joint is pulled to its goal by muscle; how hard depends on what the body is doing
 function joint(s,i,T,dt,hz,z,ff,top=46,free){const S=s.S[i],W=s.W[i],w0=TAU*hz,k=w0*w0,c=2*z*w0,n=Math.max(1,Math.min(10,Math.ceil(dt*w0/.38))),h=dt/n;q0.copy(s.G0[i]).conjugate().premultiply(T);vec(q0,v2).divideScalar(Math.max(dt,1e-4)).clampLength(0,top);
  for(let j=1;j<=n;j++){q1.copy(s.G0[i]).slerp(T,j/n);q2.copy(S).conjugate().premultiply(q1);vec(q2,v1);W.addScaledVector(v1,k*h);v1.copy(W).addScaledVector(v2,-ff);W.addScaledVector(v1,-Math.min(.9,c*h));S.premultiply(exp(W,h,q3)).normalize()}
  q2.copy(T).conjugate().premultiply(S);vec(q2,v1);const a=v1.length();if(!free&&a>FAR[i]){v1.divideScalar(a);S.copy(exp(v1,FAR[i]+(a-FAR[i])*Math.exp(-dt*22),q3)).multiply(T);const o=W.dot(v1);if(o>0)W.addScaledVector(v1,-o*.85)}}
 const REL=[.9,.95,1,1,.85,.78,1.05,.92,.80,1.05,.92,.80],FAR=[.32,.34,.42,.50,.62,.86,.5,1.25,1.3,.5,1.25,1.3];
 function drive(f,s,dt,mode){const fast=mode==='att',H=s.hurt,C=s.c;
  // how much muscle is left right after a blow, and how it comes back
  let m=1;if(H&&mode==='hurt'){H.t+=dt;m=mix(H.lo,.72,ss(.05,.05+.30*H.a,H.t))}else if(H){H.t+=dt;m=mix(.6,1,ss(0,.22,s.since));if(s.since>.25)s.hurt=null}
  const base=fast?14:mode==='guard'||mode==='move'?11:mode==='rec'?8.5:mode==='hurt'?6.2:7,z=mode==='hurt'?mix(.34,.70,m):.80,ff=fast?1:mode==='hurt'?.55:.92;
  s.soft=Math.max(0,(s.soft||0)-dt/.34);const sf=ss(0,1,s.soft);
  for(let i=0;i<12;i++){const p=PA[i];q3.copy(p<0?f.root.quaternion:s.S[p]);const T=s.X.q[i];/* target follows the parent as it really is */T.copy(q3).multiply(s.T.q[i]);
   const arms=i>=6,lead=fast&&C&&!C.kick&&(C.limb==='L'?i>=6&&i<=8:C.limb==='R'?i>=9:false);
   if(!s.fresh||s.cut){s.G0[i].copy(T)}
   if(lead){const lag=ss(0,.40,C.h.time/C.h.def[0]);if(lag<1)joint(s,i,T,dt,mix(10,20,lag),.9,1);else{vec(q0.copy(s.G0[i]).conjugate().premultiply(T),v0);s.W[i].copy(v0).divideScalar(Math.max(dt,1e-3)).clampLength(0,22);s.S[i].premultiply(exp(v0,1,q1)).slerp(T,.6)}}
   else joint(s,i,T,dt,base*REL[i]*(arms&&mode==='hurt'?.8:1)*Math.sqrt(m)*(arms?1:1-.55*sf),z,ff,46,sf>.3&&!arms);
   if(i>3&&i<6||i>0&&i<4&&mode==='hurt')bound(s,i,dt);
   s.G0[i].copy(T)}
  s.fresh=true}
 // what a neck and a back can do, in degrees: back, forward, to the side, turned. A head never folds behind the shoulders, and the further the chest leans, the less of it the neck adds
 const LIM=[0,[0,14,24,14,16],[0,22,42,22,30],[0,30,58,32,44],[3,24,26,22,36],[3,40,46,32,62]];
 function bound(s,i,dt){const L=LIM[i],R=s.S[L[0]],S=s.S[i];q0.copy(R).conjugate().multiply(S);if(q0.w<0)q0.set(-q0.x,-q0.y,-q0.z,-q0.w);const n=Math.hypot(q0.y,q0.w);if(n<1e-4)return;q1.set(0,q0.y/n,0,q0.w/n);let tw=2*Math.atan2(q1.y,q1.w);q2.copy(q0).multiply(q3.copy(q1).conjugate());vec(q2,v1);
  let bk=L[1],fw=L[2];if(i===5){const lean=Math.asin(cl(v2.set(0,0,1).applyQuaternion(R).y,-1,1))/DG;bk=cl(58-lean,14,bk);fw=cl(66+lean,14,fw)}
  const e=Math.hypot(v1.x/((v1.x<0?bk:fw)*DG),v1.z/(L[3]*DG)),T=L[4]*DG,give=Math.exp(-dt*45);if(e<=1&&Math.abs(tw)<=T)return;if(e>1)v1.multiplyScalar((1+(e-1)*give)/e);if(Math.abs(tw)>T)tw=Math.sign(tw)*(T+(Math.abs(tw)-T)*give);
  q3.copy(S);S.copy(R).multiply(exp(v1,1,q2)).multiply(q1.setFromAxisAngle(UP,tw)).normalize();q3.multiply(q0.copy(S).conjugate());vec(q3,v2);const r=v2.length();if(r<1e-5)return;v2.divideScalar(r);const o=s.W[i].dot(v2)-s.W[L[0]].dot(v2);if(o>0){s.W[i].addScaledVector(v2,-o);if(i===5&&dt>0){/* what the neck cannot take, the back does */s.W[3].addScaledVector(v2,Math.min(2.6,o*.10));s.W[2].addScaledVector(v2,Math.min(1.8,o*.07))}}}
 // hips: a weight on two legs
 function hips(f,s,dt,mode){if(!s.hf||s.cut){s.P0??=V();s.P0.copy(s.T.p);s.hf=1}v3.copy(s.T.p).sub(s.P0).divideScalar(Math.max(dt,1e-4)).clampLength(0,7);s.P0.copy(s.T.p);const ff=mode==='hurt'?.4:.95,w0=TAU*(mode==='att'?11:mode==='hurt'?4.6:mode==='move'?12:mode==='guard'?7:6),k=w0*w0,c=2*(mode==='hurt'?.62:.86)*w0,n=Math.max(1,Math.ceil(dt*w0/.3)),h=dt/n;for(let i=0;i<n;i++){v0.copy(s.T.p).sub(s.P).multiplyScalar(k*h);s.vP.add(v0);v0.copy(s.vP).addScaledVector(v3,-ff);s.vP.addScaledVector(v0,-c*h/(1+c*h));s.P.addScaledVector(s.vP,h)}}
 // ---- a blow. Push J at point p: each joint below the spot turns by its arm times the push, over what it has to carry
 const CHAIN=[5,4,3,2,1,0],LOAD=[.034,.050,1.05,1.9,2.9,5.2];
 function struck(t,A,k,power,dir,point,far){if(!able(A)||off76)return;const s=get(A);if(!s.shown)return;const a=act.last(t),C=a?.C;
  let J=v0.copy(dir);J.y=0;J.normalize();let zone,z=hit73.zone(A&&t)||'chest';if(C&&!far){target(t,get(t),C,A);J.copy(aD);point=aP.clone();zone=a.zone}else zone=point.y-A.y>1.50?'head':point.y-A.y>1.30?'chest':point.y-A.y>.80?'gut':'leg';
  J=J.clone();const heavy=['l','o','launch','t','beam'].includes(k)||t.att?.signature===2,m=body70.mass(A),N1=(heavy?15:k==='j'?5.2:7.6)*(.75+power/260)*(t.read73==='counter'?1.2:1)/Math.pow(m,.75)*(B7.matches?.5:1),k0=A.root.scale.x;
  const top=zone==='head'?0:zone==='chest'?2:zone==='gut'?3:5,b=s.b;let rest=0;for(let i=top;i<6;i++){const j=CHAIN[i];b[j].getWorldPosition(v1);v2.copy(point).sub(v1);if(zone==='gut'&&j===3)v2.y=-.16;v3.crossVectors(v2,J).multiplyScalar(N1/LOAD[i]/(k0*k0));const cap=j===5?25:j===4?15:j===3?9:6.5,l=v3.length();if(l>cap){v3.multiplyScalar(cap/l)}s.W[j].add(v3)}
  if(zone==='gut'||zone==='chest'){/* the trunk folds round the fist */v3.set(J.z,0,-J.x).multiplyScalar(-(zone==='gut'?4.0:2.2)*(heavy?1.25:.8));s.W[3].add(v3);s.W[2].addScaledVector(v3,.7);s.W[5].addScaledVector(v3,zone==='gut'?1.1:1.6)}
  for(const i of [7,8,10,11])s.W[i].add(v3.set((Math.random()-.5)*5,(Math.random()-.5)*4,(Math.random()-.5)*5).multiplyScalar(heavy?1.3:.7));
  q0.copy(A.root.quaternion).conjugate();v3.copy(J).applyQuaternion(q0);s.vP.x+=v3.x*N1*.055;s.vP.z+=v3.z*N1*.075;s.vP.y+=(zone==='leg'?-.9:v3.y*.06*N1)-.05*N1;
  const lx=v3.x;s.hurt={z:zone,a:cl(.55+power/170,.6,1.35)*(heavy?1.12:1),hard:heavy?1:0,sd:Math.abs(lx)>.12?Math.sign(lx):(s.hurt?.sd?-s.hurt.sd:1),t:0,lo:heavy?.10:k==='j'?.34:.22};s.shake=heavy?1:.45;s.tone=0;s.rec=s.c=null;
  if(a){a.C.hit=1;a.s.at=wn}}
 // a blow on the guard: the arms give, the body rocks
 function blocked(t,A,k){if(!able(A))return;const s=get(A),g=v0.set(A.x-t.x,0,A.z-t.z).normalize(),h=['l','o','launch'].includes(k)?1.5:.8;v1.set(g.z,0,-g.x).multiplyScalar(-1);for(const i of [1,2,3])s.W[i].addScaledVector(v1,-2.2*h);for(const i of [7,8,10,11])s.W[i].addScaledVector(v1,3.6*h);q0.copy(A.root.quaternion).conjugate();v2.copy(g).applyQuaternion(q0);s.vP.addScaledVector(v2,1.1*h);const a=act.last(t);if(a)a.C.hit=1}
 // ---- feet. A foot on the floor stays there; when the body has moved on, it is lifted, carried and set down
 const FT=[14,17],LEG=[['ThighL','ShinL','AnkleL'],['ThighR','ShinR','AnkleR']];
 function feet(f,s,dt,mode,O){const k=f.root.scale.x,C=s.c||s.rec?.C,kick=C&&C.kick&&(mode==='att'||mode==='rec')?(C.limb==='L'?0:1):-1,gy=f.root.position.y;
  for(let i=0;i<2;i++){const g=s.ft[i],j=FT[i],D=g.D.copy(s.GP[j]);g.Dq.copy(s.G[j]);if(s.wa||s.wk!==1){const h=s.GP[0];v0.copy(D).sub(h);const y=v0.y;v0.y=0;v0.applyAxisAngle(UP,s.wa).multiplyScalar(s.wk);D.set(h.x+v0.x,D.y,h.z+v0.z);g.Dq.premultiply(q0.setFromAxisAngle(UP,s.wa*.7))}
   const run=mode==='move'||mode==='guard'&&s.mv>.5,low=sole(f,s,i,g.Dq,D)-gy,other=s.ft[1-i];g.c=(g.c??1)+((s.T.c[i]||kick<0&&!run?1:0)-(g.c??1))*(1-Math.exp(-dt*22));if(i!==kick)D.y-=low*g.c*(1-s.air);
   if(!g.m){g.m='lock';g.p.copy(D);g.q.copy(g.Dq)}if(s.cut&&g.m==='free'){g.off.copy(g.p).sub(D);g.aq.copy(g.Dq).conjugate().multiply(g.q)}
   if(i===kick&&(mode==='att'||low>.05)){if(g.m!=='free'){g.m='free';g.off.copy(g.p).sub(D);g.aq.copy(g.Dq).conjugate().multiply(g.q)}g.off.multiplyScalar(Math.exp(-dt*(mode==='att'?14:12)));g.aq.slerp(q0.identity(),1-Math.exp(-dt*14));g.p.copy(D).add(g.off);g.q.copy(g.Dq).multiply(g.aq);continue}
   if(s.air>.3){if(g.m!=='free'){g.m='free';g.off.copy(g.p).sub(D);g.aq.copy(g.Dq).conjugate().multiply(g.q)}g.off.multiplyScalar(Math.exp(-dt*12));g.aq.slerp(q0.identity(),1-Math.exp(-dt*14));g.p.copy(D).add(g.off);g.q.copy(g.Dq).multiply(g.aq);continue}
   if(run){const down=s.T.c[i];if(down){if(g.m!=='lock'){g.m='lock'}const ex=g.p.x-D.x,ez=g.p.z-D.z,e=Math.hypot(ex,ez);if(e>.26){g.p.x=D.x+ex*.26/e;g.p.z=D.z+ez*.26/e}g.p.y+=(D.y-g.p.y)*(1-Math.exp(-dt*40));g.q.slerp(g.Dq,1-Math.exp(-dt*22))}
     else{if(g.m!=='free'){g.m='free';g.off.copy(g.p).sub(D);g.aq.copy(g.Dq).conjugate().multiply(g.q)}g.off.multiplyScalar(Math.exp(-dt*13));g.aq.slerp(q0.identity(),1-Math.exp(-dt*16));g.p.copy(D).add(g.off);g.q.copy(g.Dq).multiply(g.aq);const y=sole(f,s,i,g.q,g.p)-gy;if(y<0)g.p.y-=y}continue}
   if(g.m==='free'){g.m='step';g.u=0;g.a.copy(g.p);g.aq.copy(g.q);g.T=.15;g.lift=.02}
   const ex=g.p.x-D.x,ez=g.p.z-D.z,err=Math.hypot(ex,ez),lim=mode==='att'?.17:mode==='hurt'?.12:mode==='guard'?.10:.09;
   if(g.m==='lock'){const go=err>lim||q0.copy(g.q).angleTo(g.Dq)>.75;if(go&&(other.m!=='step'||other.u>.6||err>.42)&&!(kick===1-i&&mode==='att'&&err<.55)){g.m='step';g.u=0;g.a.copy(g.p);g.aq.copy(g.q);g.T=cl(.20-err*.10,.10,.19)*(mode==='hurt'?.85:1);g.lift=cl(.03+err*.16,.03,.12)}
    else{g.p.y=D.y;g.q.slerp(g.Dq,1-Math.exp(-dt*(mode==='att'?16:9)))}}
   if(g.m==='step'){g.u=Math.min(1,g.u+dt/g.T);const e=ss(0,1,g.u),r=(1-g.u)*g.T;v0.set(D.x+s.vr.x*r*.9,D.y,D.z+s.vr.z*r*.9);g.p.lerpVectors(g.a,v0,e);g.p.y+=Math.sin(Math.PI*g.u)*g.lift;g.q.copy(g.aq).slerp(g.Dq,e);if(g.u>=1){g.m='lock';if(err>.16&&mode!=='idle')impact60.step67?.(g.p)}}
   if(err>2.2){g.p.copy(D);g.q.copy(g.Dq);g.m='lock'}}
  s.cut=0;
  // hips come down until both legs reach
  let drop=0;for(let i=0;i<2;i++){const T=LEG[i],h=land66.at(f,T[0]),a=land66.at(f,T[1]),b=land66.at(f,T[2]),L=(h.distanceTo(a)+a.distanceTo(b))*.992,g=s.ft[i];const fl=Math.hypot(g.p.x-h.x,g.p.z-h.z);if(fl>L*.98){const z=1-L*.98/fl;if(g.m!=='free'){g.p.x-=(g.p.x-h.x)*z;g.p.z-=(g.p.z-h.z)*z}}const mx=Math.sqrt(Math.max(.05,L*L-Math.min(fl,L*.98)**2));if(g.m!=='free')drop=Math.max(drop,h.y-g.p.y-mx)}
  s.drop=(s.drop||0)+((drop>0?Math.min(.24,drop):0)-(s.drop||0))*(1-Math.exp(-dt*30));if(s.drop>.001){f.hip.position.y-=s.drop/k;f.root.updateMatrixWorld(true)}
  for(let i=0;i<2;i++)leg(f,s,i)}
 function leg(f,s,i){const g=s.ft[i],A=s.b[FT[i]];ik(s,i?15:12,g.p);A.parent.getWorldQuaternion(q0).invert();A.quaternion.copy(q0.multiply(g.q));A.updateMatrixWorld(true)}
 const ARM={L:['ShoulderL','ForearmL','HandL'],R:['ShoulderR','ForearmR','HandR']};
 // a fist in line with its forearm. turn: 0 thumb up, 90 palm down, -90 palm to the striker
 function fist(f,s,sd,turn,open){const i=sd==='L'?18:19,H=s.b[i],a=(180-(sd==='L'?turn:-turn))*DG;q0.setFromAxisAngle(UP,a);H.quaternion.copy(q0);H.updateMatrixWorld(true);Z1(H,sd==='L'?1:-1,open)}
 const HX=V(1,0,0),p0=V(),p1=V(),p2=V(),p3=V(),k0=Q(),k1=Q(),END={7:18,10:19,12:14,15:17};
 // two-bone reach on the joint's real hinge: elbows and knees can never flip
 function ik(s,i,goal){const A=s.b[i],B=s.b[i+1],C=s.b[END[i]];A.getWorldPosition(p0);B.getWorldPosition(p1);C.getWorldPosition(p2);const a=p0.distanceTo(p1),b=p1.distanceTo(p2),d=cl(p0.distanceTo(goal),Math.abs(a-b)+.09,(a+b)*.9985),fl=Math.PI-Math.acos(cl((a*a+b*b-d*d)/(2*a*b),-1,1));
  B.quaternion.setFromAxisAngle(HX,Math.min(fl,2.62));B.updateMatrixWorld(true);C.getWorldPosition(p2).sub(p0).normalize();p3.copy(goal).sub(p0).normalize();k0.setFromUnitVectors(p2,p3);A.parent.getWorldQuaternion(k1);A.quaternion.premultiply(k0.multiply(k1)).premultiply(k1.invert());A.updateMatrixWorld(true);return a+b}
 // ---- first pass: goal, muscle, hips, spine
 function pre(f,dt,dts){const s=get(f),O=f.root.position;if(s.ko0&&!f.ko||Math.hypot(f.x-s.rp.x,f.z-s.rp.z)>1.2)s.snap=1;s.ko0=!!f.ko;s.vr.set((f.x-s.rp.x)/Math.max(dt,.004),0,(f.z-s.rp.z)/Math.max(dt,.004));if(s.vr.length()>24)s.vr.set(0,0,0);s.rp.set(f.x,f.y,f.z);{const k=1-Math.exp(-dt*30);v0.copy(s.vs);s.vs.lerp(s.vr,k);(s.ac??=V()).lerp(v0.sub(s.vs).multiplyScalar(-1/Math.max(dt,.004)),1-Math.exp(-dt*12))}
  for(let i=0;i<NB;i++)s.old[i].copy(s.b[i].quaternion);s.hp0.copy(f.hip.position);s.dirty=true;s.on=own(f);
  if(!s.on){s.mode='';s.c=s.rec=s.hurt=null;s.goal=null;if(s.snap){s.shown=s.was=s.free=false;s.snap=0}return false}
  O.set(f.x,f.y,f.z);f.root.updateMatrixWorld(true);
  s.dts=dts;if(!s.was)enter(f,s);const mode=choose(f,s,dt,dts),o=Ls(f),X=s.T,k=f.root.scale.x;
  // stand the goal pose on the floor
  fk(f,s,X,X.p);const lo=Math.min(sole(f,s,0,s.G[14],s.GP[14]),sole(f,s,1,s.G[17],s.GP[17]))-f.y,air=!X.c[0]&&!X.c[1]&&(s.c&&s.c.name==='tCres'||s.mv>.5);s.gy=s.gy==null||!air?lo:Math.min(lo,s.gy);X.p.y-=s.gy/k*(1-s.air);if(f.y<=.05&&s.fy>.05)s.vP.y-=cl(-s.fv*.30,.3,2.6);s.fy=f.y;s.fv=f.vy;
  // step into the blow until its natural reach meets the target
  const C=s.c;let w=0;if(C&&mode==='att'&&near(f,o)<2.6&&Math.abs(o.y-f.y)<1.3&&(C.hit||body70.inRange(f,o,f.att)||near(f,o)<C.reach*k+.62)){const h=C.h,T=h.time,b=h.def[0];w=T<b?ss(.05,.94,T/b):1-ss(.09,.34,T-b);const z=target(f,s,C,o);s.zone=z.zone;s.part=z.part;
   q0.setFromAxisAngle(UP,f.yaw);v3.copy(C.dir).applyQuaternion(q0);q1.copy(q0).multiply(C.tq);tipFor(f,C,v3,q1,v2);s.gp.copy(v2);v2.sub(O).applyQuaternion(q0.conjugate()).divideScalar(k).sub(C.tip);
   if(T<b||!C.fix||!C.hit&&T<b+.09)(C.fix??=V()).copy(v2);v2.copy(C.fix);s.sh.set(cl(v2.x,-.16,.16),cl(v2.y,C.kick?-.10:-.17,C.kick?.02:.06),cl(v2.z,C.kick?-.64:-.38,.50))}
  s.shw+=(w-s.shw)*(1-Math.exp(-dts*(w>s.shw?60:14)));if(s.shw>.003){X.p.addScaledVector(v0.copy(s.sh),s.shw);if(C&&!C.kick&&w>0){const up=cl((C.fix.y-s.sh.y)*.9,-.35,.30)*w;for(const [i,m] of [[1,.3],[2,.35],[3,.35]])bend(X,i,-up*m*57,0,0)}}
  fk(f,s,X,X.p);if(s.look>0)aimHead(f,s,o,X,s.look*(C&&C.limb==='H'?0:1));
  if(s.snap){s.snap=0;s.hurt=null;s.soft=0;for(let i=0;i<18;i++){s.S[i].copy(s.G[i]);s.G0[i].copy(s.G[i]);s.W[i].set(0,0,0)}s.P.copy(X.p);s.P0?.copy(X.p);s.vP.set(0,0,0);s.fresh=true;s.shown=false;for(let i=0;i<2;i++){const g=s.ft[i];g.m='lock';g.p.copy(s.GP[FT[i]]);g.q.copy(s.G[FT[i]]);g.off.set(0,0,0);g.aq.identity()}}
  if(dts>0){drive(f,s,dts,mode);hips(f,s,dts,mode)}
  // victims tremble while the picture holds, strikers do not
  let jx=0;if(s.shake>.02){if(Qs>0)jx=Math.sin(wn*0+Qs*420)*.020*s.shake;else s.shake*=Math.exp(-dt*18)}
  for(const i of [8,11]){q0.copy(s.S[i-1]).conjugate().multiply(s.S[i]);let a=2*Math.atan2(q0.x,q0.w);a=cl(a-Math.round(a/TAU)*TAU,.03,2.5);s.S[i].copy(s.S[i-1]).multiply(q0.setFromAxisAngle(HX,a))}
  for(let i=0;i<12;i++){const p=PA[i];s.b[i].quaternion.copy(q0.copy(p<0?f.root.quaternion:s.S[p]).conjugate()).multiply(s.S[i])}for(let i=12;i<18;i++)s.b[i].quaternion.copy(X.q[i]);for(const i of [12,15]){const T=q3l.copy(s.S[0]).multiply(X.q[i]);if(!s.lg||s.cut)s.G0[i].copy(T);if(!s.lg){s.S[i].copy(T);s.W[i].set(0,0,0)}if(dts>0)joint(s,i,T,dts,mode==='att'?17:14,.9,.96,34,true);s.G0[i].copy(T);s.b[i].quaternion.copy(q0.copy(s.S[0]).conjugate()).multiply(s.S[i])}s.lg=1;
  f.hip.position.copy(s.P);f.hip.position.x+=jx;f.root.updateMatrixWorld(true);return true}
 function enter(f,s){for(let i=0;i<NB;i++)s.T.q[i].copy(s.shown?s.disp[i]:s.b[i].quaternion);s.P.copy(s.shown?s.dh:f.hip.position);s.vP.set(0,0,0);fk(f,s,s.T,s.P);for(let i=0;i<NB;i++){s.S[i].copy(s.G[i]);s.W[i].set(0,0,0)}s.fresh=false;s.hf=0;s.gy=null;s.shw=0;s.drop=0;s.goal=null;for(let i=0;i<2;i++){const g=s.ft[i];g.m='lock';g.p.copy(s.GP[FT[i]]);g.q.copy(s.G[FT[i]])}s.was=true;s.since=0;s.mode='';s.lg=1;s.soft=ss(.75,1.7,Math.acos(cl(v0.set(0,1,0).applyQuaternion(s.S[3]).y,-1,1)))}
 // move the whole body a little and keep the standing feet where they are
 function shift(f,s,v,C){f.root.getWorldQuaternion(q0).invert();f.hip.position.add(v4b.copy(v).applyQuaternion(q0).divideScalar(f.root.scale.x));f.root.updateMatrixWorld(true);for(let i=0;i<2;i++)if(!(C.kick&&(C.limb==='L'?0:1)===i))leg(f,s,i)}
 // ---- third pass: the blow meets the body
 const r0=V(),t0=V(),g0=V(),fq=Q();
 function land(f,s,dt){const C=s.c;if(!C||!C.h){s.gk=0;return}const h=C.h,o=Ls(f),T=h.time,b=h.def[0];let w=0;
  if(s.shw>.02&&near(f,o)<2.6&&Math.abs(o.y-f.y)<1.3||C.hit&&T<b+.05)w=T<b?ss(C.kick?.56:.44,1,T/b):C.hit?1-ss(.05,.14,T-b):1-ss(.06,.13,T-b);
  s.gk=w;if(w<=.005||C.limb==='H')return;const i=C.kick?(C.limb==='L'?12:15):(C.limb==='L'?7:10),A=s.b[i],B=s.b[i+1],E=s.b[C.t];
  A.getWorldPosition(r0);B.getWorldPosition(t0);const l1=r0.distanceTo(t0),len=l1+t0.distanceTo(E.getWorldPosition(g0));E.getWorldQuaternion(fq);
  // until the blow has landed the spot follows the body; from then on it only drives a little further the way it came
  if(!C.set||T<b||!C.hit&&T<b+.09){target(f,s,C,o);(s.goal??=V());if(C.kick)tipFor(f,C,null,fq,s.goal);else{v3.copy(g0).sub(t0).normalize();for(let n=0;n<3;n++){tipFor(f,C,v3,fq,s.goal);/* where the elbow has to be for that */const d=cl(r0.distanceTo(s.goal),.12,len*.998),x=(l1*l1-(len-l1)*(len-l1)+d*d)/(2*d),y=Math.sqrt(Math.max(0,l1*l1-x*x));v0.copy(s.goal).sub(r0).normalize();v1.copy(t0).sub(r0);v1.addScaledVector(v0,-v1.dot(v0));if(v1.lengthSq()<1e-7)v1.set(0,-1,0);v1.setLength(y);v2.copy(r0).addScaledVector(v0,x).add(v1);v3.copy(s.goal).sub(v2).normalize()}}
   (s.pt??=V()).copy(aP);(s.fd??=V()).copy(aD);C.set=T>=b&&C.hit}
  const g=g0.lerp(s.goal,w);if(!C.kick&&C.hit&&T>b)g.addScaledVector(s.fd,Math.min(.10,(T-b)*2.4)*w);
  const miss=r0.distanceTo(g)-len*.985;if(miss>.55)return;if(miss>0){v0.copy(g).sub(r0);v0.y*=.35;v0.setLength(Math.min(miss*1.12,.28));shift(f,s,v0,C)}
  ik(s,i,g);if(C.kick){A.updateMatrixWorld(true);E.parent.getWorldQuaternion(q0).invert();E.quaternion.copy(q0.multiply(fq));E.updateMatrixWorld(true);E.getWorldPosition(s.ft[C.limb==='L'?0:1].p)}}
 // ---- last pass: hands, and nothing goes through anything
 function arms(f,s,dt,mode){const o=Ls(f),C=s.c||s.rec?.C,k=f.root.scale.x,both=!s.solo&&skin76.of(o)&&near(f,o)<2.2&&!hurt67.get(o).rag;
  for(const sd of 'LR'){const hit=C&&!C.kick&&C.limb===sd,wS=hit?s.gk:0,L=ARM[sd],H=s.b[sd==='L'?18:19];
   if(wS<.6)for(let n=0;n<2;n++){const S=land66.at(f,L[0]),E=land66.at(f,L[1]),W=H.getWorldPosition(v0).clone(),dir=W.clone().sub(E).normalize(),F=W.clone().addScaledVector(dir,.055*k);let mv=null;
     for(const [p,r,x] of [[F,.062,1],[W.clone().addScaledVector(dir,-.10*k),.05,.8]]){let d=skin76.deep(f,p,v1)+r*k;if(d>0){(mv??=V()).addScaledVector(v1,d*x)}if(both&&!hit){d=skin76.deep(o,p,v1)+r*k*.8;if(d>0)(mv??=V()).addScaledVector(v1,d*x)}}
     if(mv){W.add(mv.clampLength(0,.22));ik(s,sd==='L'?7:10,W)}
     // the elbow rides over the ribs instead of through them
     const e=land66.at(f,L[1]),d=skin76.deep(f,e,v1,false)+(.050+.012*(f.uni73||1))*k;if(d>.004){const a=land66.at(f,L[0]),t=H.getWorldPosition(v2).clone(),ax=t.clone().sub(a).normalize(),m=a.clone().addScaledVector(ax,e.clone().sub(a).dot(ax)),r=e.clone().sub(m),R=r.length();if(R>.02){const g=r.clone().addScaledVector(v1,d*1.2);g.addScaledVector(ax,-g.dot(ax)).normalize();const an=cl(Math.atan2(r.clone().cross(g).dot(ax),r.dot(g)),-.6,.6);q0.setFromAxisAngle(ax,an);const B=s.b[sd==='L'?7:10];B.parent.getWorldQuaternion(q1);q2.copy(q1).invert().multiply(q0).multiply(q1);B.quaternion.premultiply(q2);B.updateMatrixWorld(true)}}else if(!mv)break}
   // how the fist is turned
   const K=C&&hit?({straight:82,over:95,hook:46,upper:-78,body:58,chop:8}[C.kind]??30):0,on=hit&&s.c?ss(.25,.95,C.fr/C.cf)*(1-ss(4,22,C.fr-C.cf)):hit?1-ss(4,22,C.fr-C.cf):0,i=sd==='L'?0:1,want=mix(mode==='hurt'?25:14,K,on);s.roll[i]+=(want-s.roll[i])*(1-Math.exp(-dt*28));const op=mode==='hurt'?cl(.10+.32*(1-(s.hurt?.t||0)*3)):0;s.open??=[0,0];s.open[i]+=(op-s.open[i])*(1-Math.exp(-dt*20));fist(f,s,sd,s.roll[i],s.open[i]);if(s.shown){q0.copy(s.disp[i?19:18]).slerp(H.quaternion,1-Math.exp(-dt*34));H.quaternion.copy(q0);H.updateMatrixWorld(true)}}}
 // ---- Falls, get-ups, flights and beams have their own drivers. Their pose is a wish too: every elbow and knee keeps its hinge, every joint its weight, so nothing flips or jumps
 const TQ=Array.from({length:NB},Q),n0=V(),n1=V(),n2=V(),n3=V(),mm=new It.Matrix4();
 function hinge(s,i,q,fz){const A=s.b[i],B=s.b[i+1],C=s.b[END[i]];A.getWorldPosition(p0);B.getWorldPosition(p1);C.getWorldPosition(p2);const u=n0.subVectors(p1,p0).normalize(),v=n1.subVectors(p2,p1).normalize(),c=cl(u.dot(v),-1,1),fl=s.fl[i]??=V();n2.set(0,0,fz).applyQuaternion(q);fl.multiplyScalar(.85).addScaledVector(n2,.15);fl.addScaledVector(u,-fl.dot(u));if(fl.lengthSq()<1e-3){n2.set(0,1,0).applyQuaternion(q);fl.copy(n2).addScaledVector(u,-n2.dot(u))}fl.normalize();
  p3.copy(v).addScaledVector(u,-c);const sn=p3.length();if(sn>1e-4){fl.lerp(p3.divideScalar(sn),ss(.16,.55,Math.atan2(sn,c)));fl.addScaledVector(u,-fl.dot(u)).normalize()}
  const y=n2.copy(u).negate(),z=n3.copy(fl).negate(),x=p3.crossVectors(y,z).normalize();TQ[i].setFromRotationMatrix(mm.makeBasis(x,y,z.crossVectors(x,y)));TQ[i+1].copy(TQ[i]).multiply(q0.setFromAxisAngle(HX,cl(Math.atan2(v.dot(fl),c),.03,2.6)))}
 function calm(f,s,dt,dts){
  if(off76||YA||f.mo||!s.shown||!(ve==='fight'||ve==='round')){s.dirty=false;s.was=false;s.free=false;life73.step(f,dt);return}
  if(s.was||!s.free){for(let i=0;i<NB;i++)s.T.q[i].copy(s.disp[i]);fk(f,s,s.T,s.dh);for(let i=s.was?12:0;i<18;i++){s.S[i].copy(s.G[i]);s.W[i].set(0,0,0)}for(let i=0;i<18;i++)s.G0[i].copy(s.S[i]);s.eh.copy(s.dh);s.ek=0;s.was=false;s.free=true;s.fresh=false;s.hs=[s.disp[18].clone(),s.disp[19].clone()];life73.get(f).on=0;s.first=true}
  life73.step(f,dt);for(let i=0;i<NB;i++)s.old[i].copy(s.b[i].quaternion);s.hp0.copy(f.hip.position);s.dirty=true;f.root.updateMatrixWorld(true);
  if(s.first){s.eh.sub(f.hip.position);s.first=false}
  const rag=!!hurt67.get(f).rag,limp=rag||f.ko||f.stun>0||f.down67>0;for(const i of [0,1,2,3,4,5,6,9,14,17])s.b[i].getWorldQuaternion(TQ[i]);hinge(s,7,TQ[3],1);hinge(s,10,TQ[3],1);hinge(s,12,TQ[0],-1);hinge(s,15,TQ[0],-1);
  const h=f.att,tip=h&&h.def&&!limp?land66.limb(f)||'':'',lead=tip==='HandL'?7:tip==='HandR'?10:tip==='AnkleL'?12:tip==='AnkleR'?15:-1,hz=rag?9:limp?9.5:12.5;
  if(dts>0)for(let i=0;i<18;i++){const fast=lead>=0&&(i===lead||i===lead+1||i===lead+2);joint(s,i,TQ[i],dts,fast?20:hz*(i>11?1.15:1),.85,.95,fast?46:rag?13:20,true);if(i===4||i===5)bound(s,i,dts);s.G0[i].copy(TQ[i])}
  for(const i of [8,11,13,16]){q0.copy(s.S[i-1]).conjugate().multiply(s.S[i]);let a=2*Math.atan2(q0.x,q0.w);a=cl(a-Math.round(a/TAU)*TAU,.03,2.6);s.S[i].copy(s.S[i-1]).multiply(q0.setFromAxisAngle(HX,a))}
  // hands are read before the arms move under them
  const hq=[18,19].map(i=>s.b[i].getWorldQuaternion(Q()));
  for(let i=0;i<18;i++){const p=PA[i];s.b[i].quaternion.copy(q0.copy(p<0?f.root.quaternion:s.S[p]).conjugate()).multiply(s.S[i])}
  if(s.ek<1){s.ek=Math.min(1,s.ek+dt/.18);const w=1-ss(0,1,s.ek);if(w>.002)f.hip.position.addScaledVector(s.eh,w)}s.P.copy(f.hip.position);s.vP.set(0,0,0);f.root.updateMatrixWorld(true);
  // nothing of a falling body goes through the floor
  if(rag)for(const [i,r] of [[7,.055],[10,.055],[12,.10],[15,.10]]){const e=END[i],E=s.b[e];E.getWorldPosition(g0);if(g0.y<r){g0.y=r;E.getWorldQuaternion(q3);const q=q3.clone();ik(s,i,g0);if(i>11){E.parent.getWorldQuaternion(q0).invert();E.quaternion.copy(q0.multiply(q));E.updateMatrixWorld(true)}}}
  for(let n=0;n<2;n++){const sd=n?'R':'L',H=s.b[18+n],k=s.hs[n];if(limp){s.roll[n]+=(18-s.roll[n])*(1-Math.exp(-dt*12));s.open??=[0,0];s.open[n]+=((rag?.42:.25)-s.open[n])*(1-Math.exp(-dt*12));fist(f,s,sd,s.roll[n],s.open[n]);k.slerp(H.quaternion,1-Math.exp(-dt*16));H.quaternion.copy(k)}
   else{H.parent.getWorldQuaternion(q0).invert();q1.copy(q0).multiply(hq[n]);/* no hand bends back on its own arm */v1.set(0,-1,0).applyQuaternion(q1);const a=Math.acos(cl(-v1.y,-1,1)),L=1.35;if(a>L){v2.crossVectors(v1,v0.set(0,-1,0));if(v2.lengthSq()>1e-6)q1.premultiply(q2.setFromAxisAngle(v2.normalize(),a-L))}k.slerp(q1,1-Math.exp(-dt*(lead>=0?40:18)));H.quaternion.copy(k)}H.updateMatrixWorld(true)}}
 function keep(f,s){for(let i=0;i<NB;i++)s.disp[i].copy(s.b[i].quaternion);s.dh.copy(f.hip.position);s.shown=f.root.visible}
 // a beaten fighter walks into the result picture on his feet: the first tenth of a second, while he still comes up off the floor, is not shown
 let res=0,hid=null;function rise(dt){if(ve!=='result'){res=0;if(hid){hid.root.visible=true;hid=null}return}res+=dt;for(const f of Ht)if(f.ko&&res<.125&&f.root.visible){f.root.visible=false;hid=f}if(hid&&res>=.125){hid.root.visible=true;hid=null}}
 function run(dt){rise(dt);const hold=ve==='fight'&&Qs>0,dts=ve==='pause'?0:hold?dt*.13:dt,L=[];
  for(const f of Ht){if(!able(f)){life73.step(f,dt);continue}let on=false;try{on=pre(f,dt,dts)}catch(e){oops(f,e)}const s=get(f);if(!on)try{calm(f,s,dt,dts)}catch(e){oops(f,e)}L.push([f,s,on])}
  for(const [f,s,on] of L)if(on)try{fk(f,s,s.T,s.T.p);/* where the goal wants the feet, with the hips as they really are */feet(f,s,dts,s.mode)}catch(e){oops(f,e)}
  for(const [f,s,on] of L)if(on)try{land(f,s,dt)}catch(e){oops(f,e)}
  for(const [f,s,on] of L)if(on)try{arms(f,s,dt,s.mode)}catch(e){oops(f,e)}
  for(const [f,s] of L)keep(f,s)}
 let bad=0;function oops(f,e){if(bad++<3)console.warn('Study 76 motion',e?.stack||e)}
 // ---- the showcase: the same guard as in a fight, alone on the stand, eyes towards the camera
 function lab(f,dt,Y){if(!f.real75||!able(f)||off76||!Y||Y.take||f.att||f.beam||f.stun>0)return;try{const s=get(f),X=s.T,S=style(f),k=f.root.scale.x;for(let i=0;i<NB;i++)s.old[i].copy(s.b[i].quaternion);s.hp0.copy(f.hip.position);s.dirty=true;f.root.updateMatrixWorld(true);
  s.mir=!!s.mir;s.dts=dt;s.c=s.rec=s.hurt=null;s.mode='idle';s.solo=true;s.was=s.free=s.shown=false;s.air=s.mv=0;s.vr.set(0,0,0);s.vs.set(0,0,0);s.ph+=dt*60*S.rate*.9;sample(X,S.st,s.ph,s.mir,true);broad(X,S);
  fk(f,s,X,X.p);X.p.y-=(Math.min(sole(f,s,0,s.G[14],s.GP[14]),sole(f,s,1,s.G[17],s.GP[17]))-f.root.position.y)/k;fk(f,s,X,X.p);aimHead(f,s,null,X,.8,Je.position);
  for(let i=0;i<18;i++)s.b[i].quaternion.copy(X.q[i]);f.hip.position.copy(X.p);f.root.updateMatrixWorld(true);if(!(Y.frame>1))for(const g of s.ft)g.m='';s.wa=0;s.wk=1;s.cut=0;fk(f,s,X,X.p);feet(f,s,dt,'idle');arms(f,s,dt,'idle')}catch(e){oops(f,e)}finally{const s=st.get(f);if(s)s.solo=false}}
 // ---- what the hit rules ask
 const act={last(t){const s=st.get(t);return s&&s.c&&s.c.h===t.att?{s,C:s.c,zone:s.zone,part:s.part}:null}};
 // the place the sparks fly from
 function point(t){const a=act.last(t);if(!a||!able(t))return null;const o=Ls(t);if(!skin76.of(o))return null;target(t,a.s,a.C,o);return aP.clone()}
 function mark(t,o){const a=act.last(t);if(!a||!a.zone||!able(t))return null;const p=point(t);return p?{g:0,part:a.part,zone:a.zone,r:.1,on:p.clone(),point:p,from:p.clone(),dir:aD.clone(),limb:a.C.kick?'Ankle'+a.C.limb:'Hand'+(a.C.limb==='H'?'R':a.C.limb)}:null}
 return {run,lab,undo,lend,own,able,struck,blocked,point,mark,get,STYLE,sample,clip,get ready(){return !!D},set off(v){off76=v},set all(v){all=v},get all(){return all},TYPE,get off(){return off76},active:f=>!!st.get(f)?.was,reset(){for(const f of Ht)st.delete(f)}}
})();
