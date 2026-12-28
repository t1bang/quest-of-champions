// ---- Study 67. Taking hits: body springs for every blow, a physics body for falls, and real get-ups. ----
var hurt67=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
 const Qn=()=>new It.Quaternion(),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),st=new WeakMap(),calm=()=>B7.matches;
 // particle -> bone index, ground radius, air drag
 const PB=[14,17,7,11,5,8,12,9,13,15,18,16,19],RAD=[.125,.125,.13,.13,.13,.06,.06,.05,.05,.075,.075,.07,.07],DR=[.3,.3,.3,.3,.6,1.6,1.6,2.6,2.6,1.3,1.3,2.2,2.2],N=13;
 const LINK=[[0,1,1],[2,3,1],[0,2,.9],[1,3,.9],[0,3,.8],[1,2,.8],[4,2,.9],[4,3,.9],[4,0,.10],[4,1,.10],[2,5,1],[5,7,1],[3,6,1],[6,8,1],[0,9,1],[9,11,1],[1,10,1],[10,12,1]];
 const FAR=[[2,7,.42],[3,8,.42],[0,11,.50],[1,12,.50]],NEAR=[[11,12,.15],[9,10,.15],[7,8,.12]];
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

 // ---------- physics body ----------
 const T0=V(),T1=V(),T2=V(),T3=V(),T4=V(),Q0=Qn(),Q1=Qn(),Q2=Qn(),M0=new It.Matrix4();
 const O=f=>f.root.position;
 function begin(f,mode){const s=get(f),b=mo65.rig(f),o=O(f),R={p:[],q:[],mode,t:0,w:0,len:[],far:[],near:[],o:V(f.x,f.y,f.z),vr:V(f.vx,f.vy,f.vz),air:0,hits:0,seed:Math.random(),rest:0,from:null};
  for(let i=0;i<N;i++){const w=b[PB[i]].getWorldPosition(V());if(i===4)w.y+=.09*up(f);R.p.push(w.sub(o));R.q.push(R.p[i].clone())}
  for(const [a,c] of LINK)R.len.push(R.p[a].distanceTo(R.p[c]));const L=(a,c)=>R.p[a].distanceTo(R.p[c]);
  R.far=[L(2,5)+L(5,7),L(3,6)+L(6,8),L(0,9)+L(9,11),L(1,10)+L(10,12)];const F=frame(R);
  R.pel=b[0].getWorldPosition(V()).sub(o).sub(T0.addVectors(R.p[0],R.p[1]).multiplyScalar(.5)).applyQuaternion(F.pel.clone().invert());R.hp=.95*up(f);R.dirL=Math.sign(Math.random()-.5)||1;s.rag=R;return R}
 function basis(l,r,dn,upv){const x=T1.subVectors(l,r),y=T2.copy(upv).normalize();x.addScaledVector(y,-x.dot(y));if(x.lengthSq()<1e-6)x.set(1,0,0);x.normalize();const z=T3.crossVectors(x,y);M0.makeBasis(x,y,z);return new It.Quaternion().setFromRotationMatrix(M0)}
 function frame(R){const p=R.p,m=V().addVectors(p[0],p[1]).multiplyScalar(.5),c=V().addVectors(p[2],p[3]).multiplyScalar(.5),u=V().subVectors(c,m);return {m,c,pel:basis(p[0],p[1],null,u),che:basis(p[2],p[3],null,u)}}
 // push the body at the struck point; far parts lag behind, so it spins
 function kick(f,point,dir,p,lift=0){const R=get(f).rag;if(!R)return;const o=O(f);R.kick=1;for(let i=0;i<N;i++){const d=T0.copy(R.p[i]).add(o).distanceTo(point),k=Math.exp(-d*d*3.2)*p*(i<4?5.2:7.5)/120;R.q[i].x-=dir.x*k;R.q[i].z-=dir.z*k;R.q[i].y-=(dir.y*.6+lift)*k}}
 // relaxed limb targets in the torso frame, so arms and legs flail instead of folding the wrong way
 const DIR={air:{ua:[.80,.10,-.28],fa:[.42,.52,.55],th:[.16,-.80,.50],sh:[.02,-.70,-.62]},fall:{ua:[.62,.66,-.10],fa:[.30,.78,.42],th:[.20,-.72,.62],sh:[.05,-.80,-.45]},down:{ua:[.84,-.42,.02],fa:[.55,-.45,.42],th:[.20,-.96,.14],sh:[.06,-.98,-.16]}};
 function muscles(R,F,k,D){const p=R.p,go=(i,j,a,d,sd,q,l)=>{T0.set(d[0]*sd,d[1],d[2]).normalize().applyQuaternion(q).multiplyScalar(l).add(p[a]);p[i].lerp(T0,k)};
  const lu=R.len[10],lf=R.len[11],lt=R.len[14],ls=R.len[15],bend=R.dirL;
  go(5,0,2,D.ua,1,F.che,lu);go(6,0,3,D.ua,-1,F.che,lu);go(7,0,5,D.fa,1,F.che,lf);go(8,0,6,D.fa,-1,F.che,lf);
  const tl=D.th,b2=[tl[0]+.06,tl[1]+.34,tl[2]+.62],s2=[.0,-.55,-.80];const down=D===DIR.down;
  go(9,0,0,down&&bend>0?b2:tl,1,F.pel,lt);go(10,0,1,down&&bend<0?b2:tl,-1,F.pel,lt);go(11,0,9,down&&bend>0?s2:D.sh,1,F.pel,ls);go(12,0,10,down&&bend<0?s2:D.sh,-1,F.pel,ls)}
 function sim(f,R,dt){const h=1/120,ground=-f.y;R.acc=(R.acc||0)+Math.min(dt,.05);const now=V(f.x,f.y,f.z);if(dt<=1e-5)return;
  const vr=T4.subVectors(now,R.o).divideScalar(dt).clone();if(vr.length()>40)vr.set(0,0,0);const dv=vr.clone().sub(R.vr).clampLength(0,15);R.o.copy(now);R.vr.copy(vr);
  for(let i=0;i<N;i++)R.q[i].addScaledVector(dv,(i<4?.55:.85)*h);
  if(!f.rag67&&f.y>.06&&f.y<2.7&&vr.y<0&&!f.splat60)level(f,R,dt,vr);
  const low=!f.rag67&&vr.y<-1&&!f.splat60?1-ss(0,1.7,f.y):0,tall=mix(R.hp+.24,.34,low);
  const air=f.y>.06&&!f.splat60,wx=9.72-0,wz=6.62;let steps=0;
  while(R.acc>=h&&steps++<7){R.acc-=h;const F=frame(R),D=air?(vr.y<-5?DIR.fall:DIR.air):DIR.down;
   for(let i=0;i<N;i++){const p=R.p[i],q=R.q[i];T0.subVectors(p,q);const c=Math.min(.5,DR[i]*h);T0.addScaledVector(vr,-c*h*(air?1:.15)).multiplyScalar(1-c*.6);if(T0.length()>.16)T0.setLength(.16);q.copy(p);p.add(T0);p.y-=(air?13:24)*h*h}
   muscles(R,F,air?.020:R.t<.25?.012:.018,D);
   // keep the body on the fighter's own path
   T1.addVectors(R.p[0],R.p[1]).add(R.p[2]).add(R.p[3]).multiplyScalar(.25);const k=air?.10:.085;T2.set(-T1.x*k,air?(tall-T1.y)*(low?.20:k):0,-T1.z*k);for(let i=0;i<N;i++){R.p[i].add(T2);R.q[i].add(T2)}
   for(let it=0;it<7;it++){for(let j=0;j<LINK.length;j++){const [a,b,s]=LINK[j],A=R.p[a],B=R.p[b];T0.subVectors(B,A);const d=T0.length()||1e-5,g=(d-R.len[j])/d*.5*s;A.addScaledVector(T0,g);B.addScaledVector(T0,-g)}
    for(let j=0;j<4;j++){const [a,b,m]=FAR[j];T0.subVectors(R.p[b],R.p[a]);const d=T0.length()||1e-5,L=R.far[j]*m;if(d<L){const g=(d-L)/d*.5;R.p[a].addScaledVector(T0,g*.4);R.p[b].addScaledVector(T0,-g*1.6)}}
    for(const [a,b,m] of NEAR){T0.subVectors(R.p[b],R.p[a]);const d=T0.length()||1e-5;if(d<m){const g=(d-m)/d*.5;R.p[a].addScaledVector(T0,g);R.p[b].addScaledVector(T0,-g)}}
    // knees and elbows only bend one way
    hinge(R,0,9,11,F.pel,1);hinge(R,1,10,12,F.pel,1);hinge(R,2,5,7,F.che,-1);hinge(R,3,6,8,F.che,-1);
    for(let i=0;i<N;i++){const p=R.p[i],q=R.q[i],lo=ground+RAD[i];if(p.y<lo){const v=p.y-q.y;if(v<-.028&&i<5)thud(f,R,i,-v/h);p.y=lo;q.y=lo+v*(i<5?.30:.12)*(R.hits<3?1:0);q.x=mix(q.x,p.x,i<5?.10:.22);q.z=mix(q.z,p.z,i<5?.10:.22)}
     const gx=f.x+p.x,gz=f.z+p.z;if(Math.abs(gx)>wx){p.x=Math.sign(gx)*wx-f.x;q.x=p.x}if(Math.abs(gz)>wz){p.z=Math.sign(gz)*wz-f.z;q.z=p.z}}}}}
 // coming down: the body tips toward flat, so it lands on its back or front instead of on its feet
 function level(f,R,dt,vr){const p=R.p,lo=V().addVectors(p[0],p[1]).multiplyScalar(.5),hi=V().addVectors(p[2],p[3]).multiplyScalar(.5),u=hi.sub(lo).normalize(),h=V(u.x,0,u.z);if(h.length()<.25){h.set(vr.x,0,vr.z);if(h.length()<.2)h.set(Math.sin(f.root.rotation.y),0,Math.cos(f.root.rotation.y)).negate();if(u.y<0)h.negate()}h.normalize();
  const a=Math.asin(cl(u.y,-1,1)),t=Math.max(.05,f.y/Math.max(1,-vr.y)),g=Math.sign(a)*Math.min(Math.abs(a),dt*cl(Math.abs(a)/t*1.25,0,9)*ss(2.7,1.9,f.y));if(Math.abs(g)<1e-4)return;
  const ax=V(h.z,0,-h.x);/* turns up toward h */const c=V();for(let i=0;i<4;i++)c.addScaledVector(p[i],.25);for(let i=0;i<N;i++){p[i].sub(c).applyAxisAngle(ax,g).add(c);R.q[i].sub(c).applyAxisAngle(ax,g).add(c)}}
 function hinge(R,a,b,c,q,sg){T0.addVectors(R.p[a],R.p[c]).multiplyScalar(.5);T1.subVectors(R.p[b],T0);T2.set(0,0,sg).applyQuaternion(q);const d=T1.dot(T2);if(d<.015)R.p[b].addScaledVector(T2,(.015-d)*.35)}
 function thud(f,R,i,v){if(R.t-(R.last??-9)<.10)return;R.last=R.t;R.hits++;const k=cl((v-2.2)/8);if(k<=.02)return;const p=V(f.x+R.p[i].x,.03,f.z+R.p[i].z);impact60.thud67?.(p,k,V(f.vx,0,f.vz));env67?.shock?.(p,.35+.6*k,f);duel67.dirt(f,.05+.13*k);Un(150-60*k,34,.22,.10+.22*k);Un(900,140,.10,.05+.08*k);k0=Math.max(k0,.012+.04*k)}
 // turn particles back into bones
 function dress(f,R,w){const b=mo65.rig(f),F=frame(R),o=O(f),set=(i,q)=>{b[i].parent.getWorldQuaternion(Q0).normalize().invert().multiply(q).normalize();b[i].quaternion.slerp(Q0,w).normalize();b[i].updateMatrixWorld(true)};
  T0.copy(R.pel).applyQuaternion(F.pel).add(F.m).add(o);f.hip.parent.worldToLocal(T0);f.hip.position.lerp(T0,w);f.root.updateMatrixWorld(true);
  set(0,F.pel);set(1,Q1.copy(F.pel).slerp(F.che,.33));set(2,Q1.copy(F.pel).slerp(F.che,.7));set(3,F.che);
  const hd=T0.subVectors(R.p[4],F.c).normalize(),cu=T1.copy(Y).applyQuaternion(F.che);Q2.setFromUnitVectors(cu,hd);const a=2*Math.acos(cl(Math.abs(Q2.w),0,1));if(a>.75)Q2.slerp(Q1.identity(),1-.75/a);const hq=Q2.clone().multiply(F.che);set(4,Q1.copy(F.che).slerp(hq,.55));set(5,hq);
  set(6,F.che);set(10,F.che);
  const limb=(i,j,A,B,C,q,sg)=>{const u=V().subVectors(R.p[A],R.p[B]),l=V().subVectors(R.p[B],R.p[C]),z=V().addVectors(R.p[A],R.p[C]).multiplyScalar(-.5).add(R.p[B]).multiplyScalar(sg);T4.set(0,0,1).applyQuaternion(q);z.addScaledVector(T4,.05);
   const seg=(k,d)=>{const y=d.clone().normalize(),zz=z.clone().addScaledVector(y,-z.dot(y));if(zz.lengthSq()<1e-7)zz.copy(T4);zz.normalize();const x=new It.Vector3().crossVectors(y,zz);zz.crossVectors(x,y);M0.makeBasis(x,y,zz);set(k,Q1.setFromRotationMatrix(M0))};seg(i,u);seg(j,l)};
  limb(7,8,2,5,7,F.che,-1);limb(11,12,3,6,8,F.che,-1);limb(14,15,0,9,11,F.pel,1);limb(17,18,1,10,12,F.pel,1);
  for(const i of [9,13])b[i].quaternion.slerp(Q1.setFromAxisAngle(X,.25),w);for(const i of [16,19])b[i].quaternion.slerp(Q1.setFromAxisAngle(X,f.y>.1?.55:.35),w);f.root.updateMatrixWorld(true);return F}
 // ---------- get up ----------
 const UP=.62;
 function rise(f,R,k){const b=mo65.rig(f);if(!R.up){const F=frame(R),face=T0.copy(Z).applyQuaternion(F.che).y,clip=face>-.05?'getB':'getF',q=mo65.raw(clip,0,false),hx=V().subVectors(F.c,F.m);
    // line the clip up with the way the body is lying, then turn back to the fight as it stands
    const cq=q.Q[0].clone(),cu=V(0,1,0).applyQuaternion(cq);let a=Math.atan2(hx.x,hx.z)-f.root.rotation.y-Math.atan2(cu.x,cu.z);a=Math.atan2(Math.sin(a),Math.cos(a));R.up={clip,a,off:V().addVectors(R.p[0],R.p[1]).multiplyScalar(.5).setY(0),q:b.map((x,i)=>R.last67?.[i]?R.last67[i].clone():x.quaternion.clone()),h:R.lh67?.clone()||f.hip.position.clone()};if(Math.abs(a)>2.6)R.up.a=a}
  const U=R.up,n=mo65.clip(U.clip)[1],e=ss(0,1,k),fr=(n-1)*(k*.35+.65*e),q=mo65.raw(U.clip,fr,false),w=ss(0,.30,k),turn=U.a*(1-ss(.12,.88,k));
  for(let i=0;i<20;i++){if(!b[i])continue;const t=i?q.Q[i]:Q1.setFromAxisAngle(Y,turn).multiply(q.Q[0]);b[i].quaternion.copy(U.q[i]).slerp(t,w)}
  const s=1-ss(.15,.95,k),y=q.P.y;T0.copy(U.off).multiplyScalar(s).applyAxisAngle(Y,-f.root.rotation.y);f.hip.position.copy(U.h).lerp(T1.set(T0.x,y,T0.z),w);f.root.updateMatrixWorld(true);mo65.ground(f,1)}
 // ---------- every frame ----------
 function pose(f,dt){const s=get(f);if(!f.root.visible||YA||ve!=='fight'&&ve!=='round'&&ve!=='pause'){if(s.rag||f.down67)clear(f);if(ve==='menu')f.rag67=0;return}if(ve==='pause')return;
  const d=(ve==='fight'&&Qs>0?0:dt)*(f.rag67||1),air=f.y>.10||!!f.splat60,hurt=(f.stun>0||f.drive||f.splat60)&&!f.att&&!f.freeze&&!f.dash&&!f.chase&&!f.roll&&!f.beam&&!f.guard&&!f.pursuit&&!f.slip;s.time+=d;
  const cine=f.rag67; // a finisher is driving the body
  if(!s.rag&&(cine||ve==='fight'&&(air&&hurt&&(f.y>.22||f.splat60)||f.down67>0))){act76.lend(f);begin(f,'air');kickOff(f,s)}
  let R=s.rag;
  if(R){R.t+=d;if(!R.out)for(const k of K){const e=Math.exp(-d*11);s.x[k]*=e;s.v[k]*=e;s.t[k]=0} // the flinch dies out in the air, so it can't snap back in on landing
   const free=!cine&&!f.down67&&(!hurt||!air)&&ve==='fight';
   if(cine||f.down67>0||!free){R.w=Math.min(1,R.w+dt*16);R.out=0;sim(f,R,d);
    if(!cine&&f.down67>0&&!air&&f.down67<UP&&!f.ko){rise(f,R,1-f.down67/UP);R.rose=1;s.feet=[null,null];return}
    if(!R.up)dress(f,R,ss(0,1,R.w));s.feet=[null,null];return}
   // recovered in the air or landed on their feet: hand back to the normal pose
   if(!R.out){R.out=1e-3;const b=mo65.rig(f);R.fq=b.map((x,i)=>R.last67?R.last67[i].clone():x.quaternion.clone());R.fh=R.lh67?.clone()||f.hip.position.clone();if(!air&&!R.rose){s.v.sy-=.16*W0.sy*1.8;s.v.cx+=.35*W0.cx*1.6}}
   R.out+=dt;const k=1-ss(0,R.rose?.16:.13,R.out);if(k<=.01)s.rag=R=null;else{const b=mo65.rig(f);for(let i=0;i<20;i++)b[i]&&b[i].quaternion.slerp(R.fq[i],k);f.hip.position.lerp(R.fh,k);f.root.updateMatrixWorld(true)}}
  flinch(f,s,dt,d)}
 function kickOff(f,s){const R=s.rag,l=s.last;if(!l)return;const p=l.power,side=l.side;
  // spin: head and shoulders go with the blow, feet the other way
  const back=l.up?1.05:.75,k=(2.6+4.6*p)/120;for(let i=0;i<N;i++){const y=(R.p[i].y-R.hp-.1);R.q[i].x-=l.dir.x*y*k*back;R.q[i].z-=l.dir.z*y*k*back;R.q[i].y-=(i>8?.5:0)*k}
  T0.set(l.dir.z,0,-l.dir.x);for(const i of [2,3,4]){R.q[i].x-=T0.x*side*k*.45;R.q[i].z-=T0.z*side*k*.45}}
 function store(f){const s=get(f),R=s.rag;if(R){const b=mo65.rig(f);R.last67=b.map(x=>x.quaternion.clone());R.lh67=f.hip.position.clone()}}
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
  s.wall67=0;t.down67=.92;t.stun=Math.max(t.stun,.92);t.inv=Math.max(t.inv,1.05);t.vx*=.8;t.vz*=.8;if(!s.rag){begin(t,'air');kickOff(t,s)}return true}
 function wall(f,power){const s=get(f);if(power>.55&&!f.ko&&ve==='fight'){s.wall67=1;s.wt=0;s.last={power:.5,side:1,dir:V(-Math.sign(f.vx||1),0,0),up:0};if(f.y<.2){f.down67=1.3;f.stun=Math.max(f.stun,1.3);f.inv=Math.max(f.inv,1.36)}}}
 function quick(f){if(!(f.down67>UP+.06)||f.ko)return false;f.down67=UP;f.stun=UP;f.inv=Math.max(f.inv,UP+.08);Un(900,300,.12,.10);Ss('QUICK RISE',.4);return true}
 function tick(f,dt){const s0=get(f);if(s0.wall67&&(s0.wt=(s0.wt||0)+dt)>.8)s0.wall67=s0.wt=0;if(f===Co&&f.down67>.9&&!f.qr67){f.qr67=Math.random()<.35?1:2}if(f.qr67===1&&f.down67<.86&&f.down67>.7)quick(f);if(!f.down67)f.qr67=0;if(f.down67>0){if(f.stun<=0||f.ko&&!f.rag67){f.down67=0}else f.down67=Math.max(0,f.down67-dt)}}
 function struck(t,f,key,power,dir,point){const c=Math.cos(f.yaw),n=Math.sin(f.yaw);get(f).last={power:cl(power/120,.3,1),side:Math.sign((point.x-f.x)*c-(point.z-f.z)*n)||1,dir:dir.clone(),up:key==='launch',combo:t.combo};hit(t,f,key,power,dir,point);body70.fling(t,f,key)}
 return {blow(f,dir,power,up){get(f).last={power,side:Math.random()<.5?-1:1,dir:dir.clone(),up,combo:1}},quick,pose,store,tick,struck,fell,wall,kick,begin,clear,get,frame,down:f=>f.down67>0||!!get(f).rag,reset(){for(const f of Ht){clear(f);f.rag67=0;f.qr67=0}}}
})();
