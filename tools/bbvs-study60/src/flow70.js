// ---- Study 70. No joint teleports: a sudden change of pose becomes a short, eased move. ----
const flow70=(()=>{
 const st=new WeakMap(),Q=()=>new It.Quaternion(),ID=Q(),V=()=>new It.Vector3(),q0=Q(),q1=Q(),v0=V(),v1=V(),ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
 // how far a joint may turn in one frame before it counts as a jump: torso, clavicle, shoulder, elbow, hand, hip, knee, ankle
 const LIM=[.16,.17,.17,.17,.22,.26,.26,.32,.36,.50,.26,.32,.36,.50,.24,.30,.46,.24,.30,.46],T0=.135;
 function make(f,b){const s={sk:f.skinMesh.skeleton,b:b.map(x=>x?{t:x.quaternion.clone().normalize(),o:x.quaternion.clone(),off:Q(),d:0,k:-1,T:T0}:null),h:{t:f.hip.position.clone(),o:f.hip.position.clone(),off:V(),d:0,k:-1,T:T0},yaw:f.root.rotation.y};st.set(f,s);return s}
 const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z&&a.w===b.w;
 // time left for the correction: a blow has to be fully on target when it lands
 function span(f){const h=f.att;if(!h?.def)return T0;const left=h.def[0]-h.time;return left>.012?Math.max(.03,Math.min(T0,left*.85)):Math.min(T0,.11)}
 function step(f,dt){const b=mo65.rig(f);let s=st.get(f);
  if(!f.root.visible||YA||ve!=='fight'&&ve!=='round'||!s||s.sk!==f.skinMesh.skeleton||f.cut70){f.cut70=0;if(f.root.visible)make(f,b);return}
  if(!(dt>0))dt=0;const n=Math.max(.6,Math.min(3,dt*60)),Ts=span(f),L=f.att?land66.limb(f)||'':'',from=L==='HandL'?6:L==='HandR'?10:L==='AnkleL'?14:L==='AnkleR'?17:99,to=from===6?9:from===10?13:from===14?16:19;let moved=false;
  // a hit freeze leaves the pose untouched: keep easing the same target instead of reading our own result back
  const hold=[1,2,3].every(i=>!b[i]||!s.b[i]||same(b[i].quaternion,s.b[i].o));
  for(let i=0;i<20;i++){const x=b[i],c=s.b[i];if(!x||!c)continue;const held=hold||same(x.quaternion,c.o),T=i<6||i>=from&&i<=to?Ts:T0;if(held)q0.copy(c.t);else q0.copy(x.quaternion).normalize();
   const d=held?0:c.t.angleTo(q0);if(d>LIM[i]*n+1.15*c.d){c.off.copy(q0).invert().multiply(c.o).normalize();c.k=0;c.T=T;c.d=Math.min(d,.12)}else c.d=held?c.d:d;c.t.copy(q0);
   if(c.k>=0){c.k+=dt;const w=1-ss(0,c.T,c.k);if(w<=.002)c.k=-1;else{q1.copy(ID).slerp(c.off,w);x.quaternion.copy(q0).multiply(q1);moved=true}}
   if(c.k<0&&held&&!same(x.quaternion,q0)){x.quaternion.copy(q0);moved=true}c.o.copy(x.quaternion)}
  const T=Ts;
  const P=f.hip.position,c=s.h,held=hold||P.x===c.o.x&&P.y===c.o.y&&P.z===c.o.z;v0.copy(held?c.t:P);const d=held?0:v0.distanceTo(c.t);
  if(d>.07*n+1.3*c.d&&d<2.2){c.off.subVectors(c.o,v0);c.k=0;c.T=T;c.d=Math.min(d,.03)}else c.d=held?c.d:d;c.t.copy(v0);
  if(c.k>=0){c.k+=dt;const w=1-ss(0,c.T,c.k);if(w<=.002)c.k=-1;else{P.copy(v0).addScaledVector(c.off,w);moved=true}}if(c.k<0&&held)P.copy(v0);c.o.copy(P);
  if(moved)f.root.updateMatrixWorld(true)}
 function mark(f){const s=st.get(f),b=mo65.rig(f);if(s&&s.sk===f.skinMesh.skeleton)for(let i=6;i<20;i++)b[i]&&s.b[i]&&s.b[i].o.copy(b[i].quaternion)}
 return {mark,step,cut(f){f.cut70=1},reset(){for(const f of Ht)st.delete(f)}}
})();
