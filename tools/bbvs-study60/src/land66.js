// ---- Study 66. Strikes land: the hitting hand or foot meets the opponent's body at the contact frame. ----
// Picks the limb that hits, finds the closest spot on the opponent, steps in if short, then bends the limb to touch it.
var land66=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
 const LIMB={HandL:['ShoulderL','ForearmL','HandL',.085],HandR:['ShoulderR','ForearmR','HandR',.085],AnkleL:['ThighL','ShinL','AnkleL',.075],AnkleR:['ThighR','ShinR','AnkleR',.075]};
 const BODY=[['Head','Head',.135,.07],['Neck','Chest',.15,0],['Chest','Lumbar',.175,0],['Lumbar','Pelvis',.165,0],['ThighL','ShinL',.10,0],['ThighR','ShinR',.10,0]],ARMS=[['ForearmL','HandL',.06,0],['ForearmR','HandR',.06,0]];
 const maps=new WeakMap(),bone=(f,n)=>{let m=maps.get(f.skinMesh.skeleton);if(!m){m={};for(const b of f.skinMesh.skeleton.bones)m[b.name]??=b;maps.set(f.skinMesh.skeleton,m)}return m[n]};
 const at=(f,n)=>bone(f,n).getWorldPosition(V()),st=new WeakMap(),kick=k=>'uio'.includes(k),q1=new It.Quaternion(),q2=new It.Quaternion(),q3=new It.Quaternion();
 function turn(b,dq){b.parent.getWorldQuaternion(q1);q2.copy(q1).invert().multiply(dq).multiply(q1);b.quaternion.premultiply(q2);b.updateMatrixWorld(true)}
 // Two-bone reach that keeps the elbow or knee bending the way the pose already bends it.
 function reach(f,L,goal){const [A,B,C]=L,a=bone(f,A),b=bone(f,B),pa=at(f,A),pb=at(f,B),pc=at(f,C),l1=pa.distanceTo(pb),l2=pb.distanceTo(pc),d=cl(pa.distanceTo(goal),Math.abs(l1-l2)+.05,(l1+l2)*.992);
  const u=pa.clone().sub(pb).normalize(),v=pc.clone().sub(pb).normalize(),now=Math.acos(cl(u.dot(v),-1,1)),want=Math.acos(cl((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1)),n=u.clone().cross(v);
  if(n.lengthSq()<1e-3){const fw=V(0,0,1).applyQuaternion(f.root.quaternion);n.copy(A.startsWith('Thigh')?V(1,0,0).applyQuaternion(f.root.quaternion):u.clone().cross(fw.lengthSq()?V(0,1,0):fw))}
  n.normalize();turn(b,q3.setFromAxisAngle(n,want-now));const e=at(f,C).sub(pa).normalize(),g=goal.clone().sub(pa).normalize();turn(a,q3.setFromUnitVectors(e,g))}
 const near=(o,p,from,part)=>{let best=9,hit=null;const list=o.guard?[...BODY,...ARMS]:BODY,R=o.real75&&hit73.size(o);for(let i=0;i<list.length;i++){if(part!=null&&i!==part)continue;const [x,y,r0,up]=list[i],r=R&&i<6?[.124,R[2],R[3]*.96,R[4]*.96,R[9],R[15]][i]:r0,a=at(o,x),b=x===y?a.clone():at(o,y);if(up){a.y+=up;b.y+=up*1.6}const ab=b.clone().sub(a),k=ab.lengthSq()<1e-6?0:cl(p.clone().sub(a).dot(ab)/ab.lengthSq()),q=a.addScaledVector(ab,k),d=p.distanceTo(q)-r+(i>3&&i<6?.10:0);if(d<best){best=d;hit={i,q,r:r*(o.profile.height||1)}}}
  if(hit){const dir=from.clone().sub(hit.q);dir.y*=.45;dir.normalize();hit.p=hit.q.clone().addScaledVector(dir,hit.r);hit.dir=dir}return hit};
 function pick(f,k){const fw=V(Math.sin(f.root.rotation.y),0,Math.cos(f.root.rotation.y)),h=at(f,'Pelvis'),c=(kick(k)?['AnkleL','AnkleR']:['HandL','HandR']).map(n=>[n,at(f,n).sub(h).dot(fw)]);return c[0][1]>c[1][1]?c[0][0]:c[1][0]}
 // Strike envelope: 0 at rest, 1 on contact, short hold, then release.
 function phase(f){const m=f.mo;if(m)return m.land?{w:m.land,key:m.key||'j',id:m.clip+m.n}:null;const h=f.att;if(!h||h.ki||h.key==='t'||h.key==='q'||h.skill==='blast'||f.stun>0||f.beam)return null;const b=h.def[0],x=h.def[1],T=h.time;return {w:ss(.42,.96,T/b)*(1-ss(b+.05,b+.05+Math.max(.09,(x-b)*.62),T)),key:h.key==='launch'?'l':h.key,id:h,late:T/b>.45,limb:h.limb66,hit:h.connected||!h.landed}}
 function step(f,dt){if(!f.root.visible||f.freeze)return;let s=st.get(f);if(!s)st.set(f,s={w:0,id:null,limb:'HandR',off:V(),part:null});const o=Ls(f),ph=o&&(ve==='fight'||ve==='round')&&!YA?phase(f):null;
  if(ph&&ph.w>.01){if(s.id!==ph.id){s.id=ph.id;s.limb=ph.limb||(f.mo?.limb)||mo65.limbOf(f)||pick(f,ph.key);s.part=null;s.w=0}s.w=Math.max(ph.w,s.w*Math.exp(-dt*26));if(!ph.hit&&!f.mo)s.w=ph.w}
  else{s.w*=Math.exp(-dt*22);if(s.w<.02){s.w=0;s.point=null;return}}
  const L=LIMB[s.limb],root=at(f,L[0]),tip=at(f,L[2]),live=ph&&ph.w>.01&&(f.mo||body70.inRange(f,o,f.att));
  if(live&&!(o.slip||o.ko&&!f.mo)){const t=near(o,tip,root,s.part);if(!t)return;if(ph.w>.75&&s.part==null)s.part=t.i;s.goal=t.p.clone().addScaledVector(t.dir,L[3]);s.point=t.p}
  if(!s.goal||s.w<.01)return;
  const len=root.distanceTo(at(f,L[1]))+at(f,L[1]).distanceTo(tip),to=s.goal.clone().sub(root),gap=to.length()-len*.97,ok=1-ss(.42,.70,gap);if(ok<=0){s.point=null;return}
  const w=s.w*ok,far=to.length(),near70=len*.60;if(gap>0||far<near70){const m=to.normalize().multiplyScalar(gap>0?Math.min(.5,gap,f.mo?9:body70.room(f)+.04):-Math.min(.40,near70-far));const g=m.multiplyScalar(w);g.y=cl(g.y,f.y>.05?-.4:-.16,f.y>.05?.4:.05);
   const p=f.hip.parent;q1.identity();p.getWorldQuaternion(q1).invert();g.applyQuaternion(q1).divideScalar(p.getWorldScale(V()).x||1);f.hip.position.add(g);f.root.updateMatrixWorld(true)}
  reach(f,L,at(f,L[2]).lerp(s.goal,w));f.root.updateMatrixWorld(true)}
 // After the pose is eased, put the hitting hand or foot back on its spot.
 function again(f){const s=st.get(f),h=f.att||f.mo;if(!s||!s.goal||!s.point||!h||f.freeze||!f.root.visible||hurt67.get(f).rag)return false;const ph=phase(f);if(!ph||ph.id!==s.id||ph.w<.5)return false;const L=LIMB[s.limb],o=Ls(f),r=at(f,L[0]),t=near(o,at(f,L[2]),r,s.part);if(!t)return false;const g=t.p.clone().addScaledVector(t.dir,L[3]);
  const len=r.distanceTo(at(f,L[1]))+at(f,L[1]).distanceTo(at(f,L[2])),w=ss(.55,.95,Math.min(ph.w,s.w))*(1-ss(.04,.22,r.distanceTo(g)-len));if(w<=.01)return false;reach(f,L,at(f,L[2]).lerp(g,w));f.root.updateMatrixWorld(true);return true}
 // Moves hand over smoothly: no joint may turn faster than a real snap kick. Cuts in a cinematic skip this.
 const J=['Pelvis','Lumbar','Thorax','Chest','Neck','Head','ClavicleL','ShoulderL','ForearmL','HandL','ClavicleR','ShoulderR','ForearmR','HandR','ThighL','ShinL','AnkleL','ThighR','ShinR','AnkleR'],old=new WeakMap(),q4=new It.Quaternion();
 function smooth(f,dt){const p=old.get(f);if(f.freeze||!f.root.visible||YA||ve!=='fight'&&ve!=='round'||!p||!p.ok||p.sk!==f.skinMesh.skeleton||f.cut66){f.cut66=0;return}
  const n=Math.max(.5,Math.min(3,dt*60)),max=.50*n;let moved=false;for(let i=0;i<20;i++){const b=bone(f,J[i]);if(!b)continue;const g=p.q[i].angleTo(b.quaternion),lim=i<6?max*.62:max;if(g>lim){q4.copy(b.quaternion);b.quaternion.copy(p.q[i]).slerp(q4,lim/g);moved=true}}
  const h=f.hip.position,d=h.distanceTo(p.h),m=.085*n;if(d>m){h.sub(p.h).multiplyScalar(m/d).add(p.h);moved=true}if(moved)f.root.updateMatrixWorld(true)}
 function keep(f){let p=old.get(f);if(!p)old.set(f,p={q:J.map(()=>new It.Quaternion()),h:V()});p.ok=ve==='fight'||ve==='round';p.sk=f.skinMesh.skeleton;for(let i=0;i<20;i++){const b=bone(f,J[i]);b&&p.q[i].copy(b.quaternion)}p.h.copy(f.hip.position)}
 return {again,reach,at,bone,limb:f=>st.get(f)?.limb,smooth,keep,step,near,point:f=>{const s=st.get(f);return s&&s.point&&s.w>.05?s.point:null},gap(f){const s=st.get(f);if(!s?.goal)return 9;return at(f,LIMB[s.limb][2]).distanceTo(s.goal)},reset(){for(const f of Ht){const s=st.get(f);if(s){s.w=0;s.goal=s.point=s.id=null}}},kick}
})();
