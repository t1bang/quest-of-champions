// ---- Study 76. The real surface of every body, measured once from its own mesh: trunk, head, arms, legs, fist and foot.
// A blow is aimed at skin or cloth, and nothing is allowed to sink through it.
const skin76=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),Q=()=>new It.Quaternion(),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
 const Y0=.86,DY=.07,NY=13,NA=16,HL=9,HA=16,LU=6,LA=8,TR=['Pelvis','Lumbar','Thorax','Chest'],LIMB=['Arm','Fore','Leg','Shin'];
 const BONE=n=>n.startsWith('Arm')?'Shoulder'+n.slice(-1):n.startsWith('Fore')?'Forearm'+n.slice(-1):n.startsWith('Leg')?'Thigh'+n.slice(-1):n;
 const NEXT={Arm:'Forearm',Fore:'Hand',Leg:'Shin',Shin:'Ankle'},store=new WeakMap(),pick=(a,q)=>{a.sort((x,y)=>x-y);return a[Math.min(a.length-1,a.length*q|0)]};
 // empty cells borrow from their neighbours
 function fill(g,h,w,least){for(let n=0;n<40&&g.some(v=>!v);n++){const o=g.slice();for(let i=0;i<h;i++)for(let j=0;j<w;j++)if(!o[i*w+j]){let s=0,c=0;for(const[a,b]of[[0,1],[0,-1],[1,0],[-1,0]]){const y=i+a;if(y<0||y>=h)continue;const v=o[y*w+(j+b+w)%w];if(v){s+=v;c++}}if(c)g[i*w+j]=s/c}}for(let i=0;i<g.length;i++)if(!g[i])g[i]=least;
  const o=g.slice();for(let i=0;i<h;i++)for(let j=0;j<w;j++)g[i*w+j]=.5*o[i*w+j]+.25*(o[i*w+(j+1)%w]+o[i*w+(j+w-1)%w]);return g}
 const at=(g,h,w,y,a)=>{y=cl(y,0,h-1);a=((a%w)+w)%w;const i=Math.min(h-2,y|0),u=y-i,j=a|0,v=a-j,k=(j+1)%w;return (g[i*w+j]*(1-v)+g[i*w+k]*v)*(1-u)+(g[(i+1)*w+j]*(1-v)+g[(i+1)*w+k]*v)*u};
 function build(f){const h=f.rig73.h,S=body73.SLOT,p=h.pos,ix=h.a.skinIndex.v,w=h.a.skinWeight.v,q=Q(),v=V(),torso=Array.from({length:NY*NA},()=>[]),lim={},foot={L:[],R:[]};
  for(const s of 'LR')for(const n of LIMB)lim[n+s]={c:Array.from({length:LU*LA},()=>[]),slot:S.indexOf(n==='Shin'?'Shin'+s:n+'0'+s),len:land66.bone(f,NEXT[n]+s).position.length()};
  for(let i=0;i<h.n;i++){let b=0;for(let k=1;k<4;k++)if(w[4*i+k]>w[4*i+b])b=k;const n=S[ix[4*i+b]];if(!n)continue;const x=p[4*i],y=p[4*i+1],z=p[4*i+2];
   if(TR.includes(n)||n.startsWith('Clav')){const r=(y-Y0)/DY;if(r>-.5&&r<NY-.5&&Math.abs(x)<.36){const j=Math.floor(((Math.atan2(x,z)/TAU+1)%1)*NA+.5)%NA;torso[Math.round(cl(r,0,NY-1))*NA+j].push(Math.hypot(x,z))}continue}
   const m=/^(Arm|Fore|Leg)[01]([LR])$/.exec(n)||/^(Shin)([LR])$/.exec(n);if(m){const o=lim[m[1]+m[2]];q.copy(h.bq[o.slot]).conjugate();v.set(x,y,z).sub(h.bp[o.slot]).applyQuaternion(q);const u=-v.y/o.len*LU;if(u<-.5||u>LU+.5)continue;const j=Math.floor(((Math.atan2(v.x,v.z)/TAU+1)%1)*LA+.5)%LA;o.c[Math.min(LU-1,Math.max(0,u|0))*LA+j].push(Math.hypot(v.x,v.z));continue}
   const k=/^(Ankle|Toe)([LR])$/.exec(n);if(k){const s=S.indexOf('Ankle'+k[2]);q.copy(h.bq[s]).conjugate();v.set(x,y,z).sub(h.bp[s]).applyQuaternion(q);foot[k[2]].push([v.x,v.y,v.z])}}
  const o={torso:fill(torso.map(a=>a.length>3?pick(a,.85):0),NY,NA,.15),limb:{},foot:{},head:null,c:V(0,.095,.012),fist:.112};
  for(const n in lim)o.limb[n]={g:fill(lim[n].c.map(a=>a.length>2?pick(a,.8):0),LU,LA,.06),len:lim[n].len};
  for(const s of 'LR'){const a=foot[s];if(a.length<20){o.foot[s]={sole:.112,heel:-.075,toe:.21,top:.03,w:.05};continue}const g=(i,t)=>pick(a.map(v=>v[i]),t);o.foot[s]={sole:-g(1,.02),heel:g(2,.02),toe:g(2,.985),top:g(1,.8),w:(g(0,.97)-g(0,.03))/2}}
  // the head: distance from its middle in every direction
  const G=Array.from({length:HL*HA},()=>[]),hs=S.indexOf('Head'),gm=h.real&&h.g[1];if(gm){const a=gm.attributes,P=a.position.array,t=P.length/a.position.count,X=a.jx.array,W=a.jw.array;q.copy(h.bq[hs]).conjugate();for(let i=0;i<a.position.count;i++){let b=0;for(let k=1;k<4;k++)if(W[4*i+k]>W[4*i+b])b=k;if(X[4*i+b]!==hs)continue;v.set(P[t*i],P[t*i+1],P[t*i+2]).multiplyScalar(gm.ps).sub(h.bp[hs]).applyQuaternion(q);if(v.y<-.02)continue;v.sub(o.c);const r=v.length();if(r>.24||r<.03)continue;const l=Math.round((Math.asin(cl(v.y/r,-1,1))/Math.PI+.5)*(HL-1)),j=Math.floor(((Math.atan2(v.x,v.z)/TAU+1)%1)*HA+.5)%HA;G[l*HA+j].push(r)}}
  o.head=fill(G.map(a=>a.length>2?pick(a,.72):0),HL,HA,.112);for(let i=0;i<o.head.length;i++)o.head[i]=cl(o.head[i],.085,.150);
  const mean=(a,b)=>{let s=0,c=0;for(let i=a;i<=b;i++)for(let j=0;j<NA;j++){s+=o.torso[i*NA+j];c++}return s/c};o.mean=mean;return o}
 const of=f=>{const h=f.rig73?.h;if(!h)return null;let o=store.get(h);if(!o)store.set(h,o=build(f));return o};
 // ---- places in the world
 const q0=Q(),q1=Q(),v0=V(),v1=V(),v2=V();
 const band=y=>y<1.06?0:y<1.19?1:y<1.36?2:3;
 function put(f,i,x,y,z,out){const h=f.rig73.h,b=land66.bone(f,TR[i]),s=body73.SLOT.indexOf(TR[i]);b.getWorldQuaternion(q0).multiply(q1.copy(h.bq[s]).conjugate());return out.set(x,y,z).sub(h.bp[s]).multiplyScalar(f.uni73||1).applyQuaternion(q0).add(b.getWorldPosition(v1))}
 // trunk surface at a height (measured on the standing body) facing a world direction
 function trunk(f,y,dir,out,nrm){const o=of(f),i=band(y),b=land66.bone(f,TR[i]),h=f.rig73.h,s=body73.SLOT.indexOf(TR[i]);b.getWorldQuaternion(q0).multiply(q1.copy(h.bq[s]).conjugate());v2.copy(dir).applyQuaternion(q1.copy(q0).conjugate());const a=Math.atan2(v2.x,v2.z),r=at(o.torso,NY,NA,(y-Y0)/DY,a/TAU*NA);put(f,i,Math.sin(a)*r,y,Math.cos(a)*r,out);if(nrm)nrm.set(Math.sin(a),0,Math.cos(a)).applyQuaternion(q0);return out}
 function headPt(f,dir,out,nrm){const o=of(f),b=land66.bone(f,'Head'),k=f.uni73||1;b.getWorldQuaternion(q0);v2.copy(dir).applyQuaternion(q1.copy(q0).conjugate()).normalize();const l=(Math.asin(cl(v2.y,-1,1))/Math.PI+.5)*(HL-1),r=at(o.head,HL,HA,l,Math.atan2(v2.x,v2.z)/TAU*HA);out.copy(o.c).addScaledVector(v2,r).multiplyScalar(k).applyQuaternion(q0).add(b.getWorldPosition(v1));if(nrm)nrm.copy(v2).applyQuaternion(q0);return out}
 function limbPt(f,n,s,u,dir,out,nrm){const o=of(f).limb[n+s],b=land66.bone(f,BONE(n+s)),k=f.uni73||1;b.getWorldQuaternion(q0);v2.copy(dir).applyQuaternion(q1.copy(q0).conjugate());const a=Math.atan2(v2.x,v2.z),r=at(o.g,LU,LA,u*LU-.5,a/TAU*LA);out.set(Math.sin(a)*r,-u*o.len,Math.cos(a)*r).multiplyScalar(k).applyQuaternion(q0).add(b.getWorldPosition(v1));if(nrm)nrm.set(Math.sin(a),0,Math.cos(a)).applyQuaternion(q0);return out}
 // how far inside a body a point is: trunk and head. positive = inside. out gets the way out
 const w0=V(),w1=V(),wq=Q();
 function deep(f,p,out,head=true){const o=of(f);if(!o)return -1;const h=f.rig73.h,k=f.uni73||1;let best=-9;
  for(let i=0;i<4;i++){const b=land66.bone(f,TR[i]),s=body73.SLOT.indexOf(TR[i]);b.getWorldQuaternion(wq).multiply(q1.copy(h.bq[s]).conjugate());w0.copy(p).sub(b.getWorldPosition(w1)).applyQuaternion(q1.copy(wq).conjugate()).divideScalar(k).add(h.bp[s]);const lo=[.80,1.05,1.18,1.35][i],hi=[1.07,1.20,1.37,1.66][i];if(w0.y<lo||w0.y>hi)continue;const r=Math.hypot(w0.x,w0.z),a=Math.atan2(w0.x,w0.z),R=at(o.torso,NY,NA,(w0.y-Y0)/DY,a/TAU*NA)*(w0.y>1.56?cl(1-(w0.y-1.56)*4,.4,1):1),d=(R-r)*k;if(d>best){best=d;if(out)out.set(Math.sin(a),0,Math.cos(a)).applyQuaternion(wq)}}
  if(head){const b=land66.bone(f,'Head');b.getWorldQuaternion(wq);w0.copy(p).sub(b.getWorldPosition(w1)).applyQuaternion(q1.copy(wq).conjugate()).divideScalar(k).sub(o.c);const r=w0.length()||1e-4;if(r<.2){const d=(at(o.head,HL,HA,(Math.asin(cl(w0.y/r,-1,1))/Math.PI+.5)*(HL-1),Math.atan2(w0.x,w0.z)/TAU*HA)-r)*k;if(d>best){best=d;if(out)out.copy(w0).divideScalar(r).applyQuaternion(wq)}}}
  return best}
 return {of,trunk,headPt,limbPt,deep,TR}
})();
