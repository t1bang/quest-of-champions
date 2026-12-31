// Study 73 • Anatomy. Fighters baked offline: anatomical body, physically draped clothes, twist-aware skinning.
// Body data derives from Anny / MakeHuman (CC0, Apache-2.0). Loaded per fighter, falls back to the built-in body.
const body73=(()=>{
 const FING=['Thumb','Index','Middle','Ring','Pinky'],SLOT=['Pelvis','Lumbar','Thorax','Chest','Neck','Head'];
 for(const s of 'RL'){SLOT.push('Clavicle'+s,'Arm0'+s,'Arm1'+s,'Fore0'+s,'Fore1'+s,'Hand'+s);for(const f of FING)for(const j of['','PIP','DIP'])SLOT.push(f+s+j);SLOT.push('Leg0'+s,'Leg1'+s,'Shin'+s,'Ankle'+s,'Toe'+s)}
 const NS=SLOT.length,IX=Object.fromEntries(SLOT.map((n,i)=>[n,i])),store=new Map(),cl=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
 const V=()=>new It.Vector3(),Q=()=>new It.Quaternion(),T73={Float32Array,Int16Array,Uint8Array,Int8Array,Uint16Array,Uint32Array},TY={int16:Int16Array,uint8:Uint8Array,int8:Int8Array,uint16:Uint16Array,uint32:Uint32Array,float32:Float32Array};
 // numbers are stored as steps from the row above, bytes in planes, corners as the distance below the highest vertex so far
 function lane(src,o,bytes,ty,k){const C=TY[ty],st=C.BYTES_PER_ELEMENT*k,out=new C(bytes/C.BYTES_PER_ELEMENT),pl=new Uint8Array(out.buffer);for(let i=0;i<st;i++)for(let j=i;j<bytes;j+=st)pl[j]=src[o++];for(let i=k;i<out.length;i++)out[i]+=out[i-k];return out}
 function parse(buf){
  const dv=new DataView(buf),n=dv.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n)).trim()),base=8+n,a={},two=head.v>=2,src=new Uint8Array(buf);
  for(const[name,ty,size,off,bytes]of head.tab)a[name]={v:two?lane(src,base+off,bytes,ty,size):new TY[ty](buf,base+off,bytes/TY[ty].BYTES_PER_ELEMENT),n:size};
  heads(head,a);if(!a.position){head.a=a;return head}
  if(two){const c=a.index.v,I=new(head.n>65535?Uint32Array:Uint16Array)(c.length);let hw=-1;for(let i=0;i<c.length;i++){const v=(hw+1-c[i])>>>0;I[i]=v;if(v>hw)hw=v}a.index={v:I,n:1};const r=a.rest73.v,R=new Int16Array(head.n*4),q=12000/head.rs;for(let i=0;i<head.n;i++){R[4*i]=r[3*i]*q;R[4*i+1]=r[3*i+1]*q;R[4*i+2]=r[3*i+2]*q}a.rest73={v:R,n:4}}
  const N=head.n,p=new Float32Array(N*4),s=a.position.v,ps=head.ps||12000;for(let i=0;i<N;i++){p[4*i]=s[4*i]/ps;p[4*i+1]=s[4*i+1]/ps;p[4*i+2]=s[4*i+2]/ps;p[4*i+3]=s[4*i+3]/250000}
  // pose layers: one tall texture, two texels a vertex
  const W=1024,K=6,rows=Math.ceil(head.m*2/W),px=new Uint8Array(W*rows*K*4).fill(128);for(let k=0;k<K;k++){const v=a['morph'+k].v,o=k*rows*W*4;for(let i=0;i<v.length;i++)px[o+i]=v[i]+128;delete a['morph'+k]}
  head.tex=new It.DataTexture(px,W,rows*K,It.RGBAFormat,It.UnsignedByteType);head.tex.magFilter=head.tex.minFilter=It.NearestFilter;head.tex.generateMipmaps=false;head.tex.unpackAlignment=4;head.tex.needsUpdate=true;head.rows=rows;
  for(const k of['b','f']){const q=a['img'+k];if(!q)continue;const x=head['img'+k]=new It.DataTexture(q.v,512,512,It.RGBAFormat,It.UnsignedByteType);x.magFilter=It.LinearFilter;x.minFilter=It.LinearMipmapLinearFilter;x.generateMipmaps=true;x.anisotropy=4;x.needsUpdate=true;delete a['img'+k]}
  head.pos=p;head.a=a;
  // bind frames per slot
  const m=new It.Matrix4(),bq=[],bp=[];
  for(const k of SLOT){const b=/^(Arm|Fore|Leg)[01]/.test(k)?k.slice(0,-2)+k.slice(-1):k,[P,R]=head.bind[b];m.set(R[0],R[1],R[2],0,R[3],R[4],R[5],0,R[6],R[7],R[8],0,0,0,0,1);bq.push(new It.Quaternion().setFromRotationMatrix(m));bp.push(new It.Vector3(...P))}
  for(const[,P]of head.extra||[]){bq.push(new It.Quaternion());bp.push(new It.Vector3(...P))}
  head.bq=bq;head.bp=bp;return head}
 // corners are stored as the distance below the highest vertex so far
 function climb(c,C){const I=new C(c.length);let hw=-1;for(let i=0;i<c.length;i++){const v=(hw+1-c[i])>>>0;I[i]=v;if(v>hw)hw=v}return I}
 // head parts: positions back to floats, three-byte rows padded to four, the light copy's corners behind the full ones
 function heads(head,a){if(!head.hd)return;head.parts=head.hd.map((q,j)=>{const k='h'+j+'.',P=a[k+'position'].v,N=q.n,F=new Float32Array(N*3),at={position:[F,3,false]};for(let i=0;i<F.length;i++)F[i]=P[i]*q.s;
   for(const[n,w,z]of q.at){let s=a[k+n].v;if(w===3){const d=new s.constructor(N*4);for(let i=0;i<N;i++){d[4*i]=s[3*i];d[4*i+1]=s[3*i+1];d[4*i+2]=s[3*i+2]}s=d}at[n]=[s,4,!!z]}
   const c=a[k+'ix'].v,f=a[k+'lod']?.v,I=q.raw?c:climb(c,Uint16Array);let ix=I;if(f){ix=new Uint16Array(I.length+f.length);ix.set(I);ix.set(f,I.length)}return{k:q.k,attributes:at,ix,near:I.length,far:f?f.length:0}});for(const n in a)if(/^h\d\./.test(n))delete a[n]}
 // computers get the body and the head as two files, phones get one
 function put(id,bufs){const[a,b]=bufs.map(parse);if(b){a.parts=b.parts;a.low=b.low;a.ear=b.ear;a.fl=b.fl;a.a.lod=b.a.lod}store.set(id,a)}
 // the inside of sleeves, hems and open fronts: the same triangles turned over, each right after its outside so the card reuses the work.
 // every vertex carries a mark, never three alike in one cloth triangle; the last corner says which side is being drawn (flat varying)
 function lined(h){if(h.lin)return h.lin;const I=h.a.index.v,k=h.a.info73.v,q=h.pos,E=.0001,N=I.length/3;let n=0;const f=new Uint8Array(N);
  for(let t=0;t<N;t++){const a=I[3*t],b=I[3*t+1],c=I[3*t+2],d=k[4*a],g=k[4*a+1];if((d!==2&&d!==4&&d!==8)||g<1||g>4)continue;const ea=q[4*a+3],eb=q[4*b+3],ec=q[4*c+3];if(ea<E&&eb<E&&ec<E)continue;if(Math.min(ea,eb,ec)<.115||g===1){f[t]=1;n++}}
  const O=new I.constructor(I.length+3*n);let o=0;const put=(a,b,c,w)=>{if(k[4*c+3]===w){O[o]=a;O[o+1]=b;O[o+2]=c}else if(k[4*b+3]===w){O[o]=c;O[o+1]=a;O[o+2]=b}else{O[o]=b;O[o+1]=c;O[o+2]=a}o+=3};
  for(let t=0;t<N;t++){const a=I[3*t],b=I[3*t+1],c=I[3*t+2];put(a,b,c,0);if(f[t])put(c,b,a,1)}h.a.index=null;return h.lin=O}
 function geometry(h){
  const g=new It.BufferGeometry(),a=h.a,A=(n,k,s,nm)=>g.setAttribute(n,new It.BufferAttribute(a[k].v,s,nm));
  {const q=h.pos,n=h.n,p=new Float32Array(n*3),e=new Float32Array(n);for(let i=0;i<n;i++){p[3*i]=q[4*i];p[3*i+1]=q[4*i+1];p[3*i+2]=q[4*i+2];e[i]=q[4*i+3]}g.setAttribute('position',new It.BufferAttribute(p,3));g.setAttribute('hem73',new It.BufferAttribute(e,1));const w=a.normal.v,m=new Int8Array(n*4),c=new Int8Array(n);for(let i=0;i<n;i++){m[4*i]=w[4*i];m[4*i+1]=w[4*i+1];m[4*i+2]=w[4*i+2];c[i]=w[4*i+3]}g.setAttribute('normal',new It.BufferAttribute(m,4,true));g.setAttribute('fold73',new It.BufferAttribute(c,1,true))}
  A('tint73','tint73',4,true);A('info73','info73',4,false);A('mask73','mask73',4,true);A('rest73','rest73',4,false);A('skinIndex','skinIndex',4,false);A('skinWeight','skinWeight',4,true);{const m=lined(h),f=a.lod?.v;let I=m;if(f){I=new(m.BYTES_PER_ELEMENT===4||h.n>65535?Uint32Array:Uint16Array)(m.length+f.length);I.set(m);I.set(f,m.length)}g.setIndex(new It.BufferAttribute(I,1));if(f){g.near74=m.length;g.far74=f.length;g.setDrawRange(0,m.length)}}
  g.boundingSphere=new It.Sphere(new It.Vector3(0,1,0),3);return g}
 // ---- per frame
 const q0=Q(),q1=Q(),q2=Q(),q3=Q(),d0=V(),d1=V(),v0=V(),v1=V(),DN=new It.Vector3(0,-1,0);
 const spin=(o,ax,a)=>o.setFromAxisAngle(ax,a);
 // the new look closes its hands for real: knuckles out, fingers tucked in, thumb locked across them
 const tight=c=>{c=cl((c-.52)/.40);return c*c*(3-2*c)};
 // a closed fist stays in line with the forearm, an open hand may bend as it likes. q0 is the straight hand, tw its turn round the arm
 function straight(r,s,ax,tw,q){const c=tight(r.curl[s]);if(c<=0)return;q1.copy(q0).conjugate().premultiply(q);q2.copy(q1).multiply(spin(q3,ax,-tw));if(q2.w<0)q2.set(-q2.x,-q2.y,-q2.z,-q2.w);const a=2*Math.acos(Math.min(1,q2.w)),m=1.5-1.12*c;if(a<1e-3)return;const b=a/Math.cbrt(1+(a/m)**3);q3.identity().slerp(q2,b/a);r.sq[IX['Hand'+s]].copy(q3).multiply(spin(q2,ax,tw)).multiply(q0)}
 function twistOf(q,ax){let w=q.w,d=q.x*ax.x+q.y*ax.y+q.z*ax.z;if(w<0){w=-w;d=-d}return 2*Math.atan2(d,w)}
 function pose(t){
  const r=t.rig73;if(!r)return;const {h,list,qw,pw,sq,sp,dq}=r;
  // root-local chain
  for(let i=0;i<list.length;i++){const e=list[i],b=e.b,q=qw[i],p=pw[i];if(e.p<0){q.copy(b.quaternion);p.copy(b.position)}else{const pq=qw[e.p];p.copy(b.position).applyQuaternion(pq).add(pw[e.p]);q.multiplyQuaternions(pq,b.quaternion)}}
  const at=r.at,set=(n,q,p)=>{const i=IX[n];sq[i].copy(q);sp[i].copy(p)};
  for(const n of['Pelvis','Lumbar','Thorax','Chest','Neck','Head'])set(n,qw[at[n]],pw[at[n]]);
  for(const s of'RL'){
   const C=at['Clavicle'+s],S=at['Shoulder'+s],F=at['Forearm'+s],H=at['Hand'+s];set('Clavicle'+s,qw[C],pw[C]);
   const limb=(par,bone,a,k0)=>{q0.multiplyQuaternions(qw[par],h.bq[IX[a+'1'+s]]);d0.copy(DN).applyQuaternion(q0);d1.copy(DN).applyQuaternion(qw[bone]);q1.setFromUnitVectors(d0,d1).multiply(q0);q2.copy(q1).conjugate().premultiply(qw[bone]);const tw=twistOf(q2,d1);q3.copy(spin(q2,d1,tw*k0)).multiply(q1);set(a+'0'+s,q3,pw[bone]);set(a+'1'+s,qw[bone],pw[bone])};
   limb(C,S,'Arm',.14);
   q0.copy(h.bq[IX['Fore0'+s]]).conjugate().multiply(h.bq[IX['Hand'+s]]).premultiply(qw[F]);d1.copy(DN).applyQuaternion(qw[F]);q2.copy(q0).conjugate().premultiply(qw[H]);const tw=twistOf(q2,d1);
   set('Fore0'+s,q3.copy(spin(q2,d1,tw*.22)).multiply(qw[F]),pw[F]);set('Fore1'+s,q3.copy(spin(q2,d1,tw*.68)).multiply(qw[F]),pw[F]);
   v0.copy(d1).multiplyScalar(r.fore[s]).add(pw[F]);set('Hand'+s,qw[H],v0);if(r.fist)straight(r,s,d1,tw,qw[H]);
   const HI=IX['Hand'+s];let curl=0,shut=0;
   for(const f of FING){
    let pi=HI;const sg=s==='R'?1:-1;
    for(let j=0;j<3;j++){const n=f+s+['','PIP','DIP'][j],i=IX[n],b=at[n];sp[i].copy(r.off[i]).applyQuaternion(sq[pi]).add(sp[pi]);
     if(f==='Thumb'){const c=r.curl[s],e=THUMB[j];v0.set(e[0]*sg,e[1]*sg,e[2]);const an=v0.length();spin(q1,v0.multiplyScalar(1/an),an*c).premultiply(r.rel[i]);if(j===0)shut=tight(c)}
     else{q1.copy(list[b].b.quaternion);const a=2*Math.acos(Math.min(1,Math.abs(q1.w)));if(j===0){if(f==='Index'||f==='Middle')curl+=a/2;shut=tight(a*180/Math.PI/72)}}
     if(r.fist&&shut>0)q1.slerp(r.fist[i],shut);sq[i].multiplyQuaternions(sq[pi],q1);
     pi=i}
   }
   r.curl[s]=cl(curl*180/Math.PI/72);
   const L=at['Thigh'+s],K=at['Shin'+s],A=at['Ankle'+s],O=at['Toe'+s];limb(at.Pelvis,L,'Leg',.25);set('Shin'+s,qw[K],pw[K]);set('Ankle'+s,qw[A],pw[A]);
   const ti=IX['Toe'+s];sp[ti].copy(r.off[ti]).applyQuaternion(qw[A]).add(pw[A]);sq[ti].copy(qw[O]);
  }
  if(h.extra)for(let i=0;i<h.extra.length;i++){const k=at[h.extra[i][0]];sq[NS+i].copy(qw[k]);sp[NS+i].copy(pw[k])}
  if(!h.real)feel(t);wind(t);
  // dual quaternions against the bind pose
  for(let i=0;i<r.ns;i++){const q=q0.copy(h.bq[i]).conjugate().premultiply(sq[i]).normalize();v0.copy(h.bp[i]).applyQuaternion(q);const x=sp[i].x-v0.x,y=sp[i].y-v0.y,z=sp[i].z-v0.z,k=8*i;dq[k]=q.x;dq[k+1]=q.y;dq[k+2]=q.z;dq[k+3]=q.w;dq[k+4]=.5*(x*q.w+y*q.z-z*q.y);dq[k+5]=.5*(y*q.w+z*q.x-x*q.z);dq[k+6]=.5*(z*q.w+x*q.y-y*q.x);dq[k+7]=-.5*(x*q.x+y*q.y+z*q.z)}
  if(h.real)strand75.move(t);
 }
 // ---- open hems lag behind the body, swing past it and settle; a fast turn throws them outward
 const w0=V(),w1=V();
 function wind(t){const r=t.rig73,b=r.list[r.at.Pelvis].b.matrixWorld.elements,now=performance.now()/1000,W=r.wd||(r.wd={x:V(),v:V(),p:V(),t:-1,y:0,f:0,s:V()});let dt=now-W.t;w0.set(b[12],b[13],b[14]);const yaw=Math.atan2(b[8],b[10]);if(!(dt>1e-4))return;if(W.t<0||dt>.2){W.p.copy(w0);W.t=now;W.y=yaw;W.v.set(0,0,0);W.x.set(0,0,0);r.sway.set(0,0,0,0);return}
  w1.subVectors(w0,W.p).divideScalar(dt);if(w1.length()>14)w1.setLength(14);W.s.lerp(w1,1-Math.exp(-dt*22));let dy=yaw-W.y;dy-=Math.round(dy/6.283185)*6.283185;W.f+=(cl(Math.abs(dy)/dt*.0045,0,.05)-W.f)*(1-Math.exp(-dt*9));W.y=yaw;W.p.copy(w0);W.t=now;
  for(let n=Math.max(1,Math.ceil(dt*200)),h=dt/n,i=0;i<n;i++)for(const k of['x','y','z']){W.v[k]+=(230*(cl(-W.s[k]*.017,-.055,.055)*(k==='y'?.7:1)-W.x[k])-9.5*W.v[k])*h;W.x[k]+=W.v[k]*h}
  // into the space the clothes were cut in
  q0.copy(t.root.quaternion).multiply(q1.copy(r.sq[IX.Pelvis]).multiply(q2.copy(r.h.bq[IX.Pelvis]).conjugate())).conjugate();w1.copy(W.x).applyQuaternion(q0).clampLength(0,.075);const cs=r.h.coat?2.1:1;r.sway.set(w1.x*cs,w1.y*cs,w1.z*cs,W.f*cs)}
 // ---- which simulated pose is this limb close to?
 const ARM=[[[-.10,-.04,.99],14],[[.18,.95,.22],28],[[.17,-.97,.06],26],[[.93,-.10,-.30],78],[[-.52,-.02,.85],78],[[.78,.45,.30],105]],LEG=[[[.07,-1,.01],4],[[.14,-.12,.97],100],[[.08,.14,.98],8],[[.86,-.06,.48],28],[[.14,-.90,-.42],38],[[.46,-.28,.84],125]];
 const unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},near=(f,keys,home,out,sg,spread,deg)=>{let sum=0;const g=(d,t)=>{const x=f[0]-d[0],y=f[1]-d[1],z=f[2]-d[2],e=(f[3]-t)/deg;return Math.exp(-(x*x+y*y+z*z)/(spread*spread)-e*e)};
  const h=g(home,home[3])+1e-4;sum=h;for(let k=0;k<6;k++){const u=keys[k].u;out[k]=g([u[0]*sg,u[1],u[2]],keys[k][1]);sum+=out[k]}for(let k=0;k<6;k++)out[k]/=sum};
 for(const T of[ARM,LEG])for(const k of T)k.u=unit(k[0]);
 const F4=[0,0,0,0],O6=new Float32Array(6),qi=Q(),qj=Q(),eu=new It.Euler();
 function feel(t){
  const r=t.rig73,{h,qw,at,wk,we}=r,ang=(a,b)=>{d0.copy(DN).applyQuaternion(qw[a]);d1.copy(DN).applyQuaternion(qw[b]);return d0.angleTo(d1)*180/Math.PI};
  for(const s of'RL'){const sg=s==='R'?-1:1,c=s==='R'?0:1;
   qi.copy(qw[at.Chest]).conjugate();v0.copy(DN).applyQuaternion(qw[at['Shoulder'+s]]).applyQuaternion(qi);F4[0]=v0.x;F4[1]=v0.y;F4[2]=v0.z;F4[3]=ang(at['Shoulder'+s],at['Forearm'+s]);near(F4,ARM,h.guard['arm'+s],O6,sg,.62,62);for(let k=0;k<6;k++)wk[4*k+c]=O6[k];
   qi.copy(qw[at.Pelvis]).conjugate();v0.copy(DN).applyQuaternion(qw[at['Thigh'+s]]).applyQuaternion(qi);F4[0]=v0.x;F4[1]=v0.y;F4[2]=v0.z;F4[3]=ang(at['Thigh'+s],at['Shin'+s]);near(F4,LEG,h.guard['leg'+s],O6,sg,.62,60);for(let k=0;k<6;k++)(c?we:wk)[c?k:4*k+3]=O6[k]}
  // spine: twist, bend, lean of the chest against the hips
  qj.copy(qw[at.Pelvis]).conjugate().multiply(qw[at.Chest]);eu.setFromQuaternion(qj,'YXZ');const D=180/Math.PI,y=eu.y*D,x=eu.x*D,z=eu.z*D,v=[y/38,-y/38,x/42,-x/26,z/24,-z/24];for(let k=0;k<6;k++)wk[4*k+2]=cl(v[k],0,1.15)}
 const THUMB=[[-.395,-.169,.685],[-.032,0,-.268],[-1.014,0,.2]];
 function rig(t,h){
  const bones=t.skinMesh.skeleton.bones,need=new Set,at={},list=[];const add=b=>{if(at[b.name]!=null)return at[b.name];const p=b.parent&&b.parent.isBone?add(b.parent):-1;at[b.name]=list.length;list.push({b,p});return at[b.name]};
  const want=['Head'];for(const s of'RL'){want.push('Clavicle'+s,'Shoulder'+s,'Forearm'+s,'Hand'+s,'Thigh'+s,'Shin'+s,'Ankle'+s,'Toe'+s);for(const f of FING)for(const j of['','PIP','DIP'])want.push(f+s+j)}
  for(const[n]of h.extra||[])want.push(n);
  for(const n of want){const b=bones.find(b=>b.name===n);if(!b)throw Error('bone '+n);add(b)}
  const ns=NS+(h.extra||[]).length;
  const off=[],rel=[];for(let i=0;i<NS;i++){off.push(V());rel.push(Q())}
  const child=(c,p)=>{const a=IX[p],b=IX[c],iq=h.bq[a].clone().conjugate();off[b].copy(h.bp[b]).sub(h.bp[a]).applyQuaternion(iq);rel[b].multiplyQuaternions(iq,h.bq[b])};
  for(const s of'RL'){for(const f of FING){child(f+s,'Hand'+s);child(f+s+'PIP',f+s);child(f+s+'DIP',f+s+'PIP')}child('Toe'+s,'Ankle'+s)}
  const fore={};for(const s of'RL')fore[s]=list[at['Hand'+s]].b.position.length();
  t.rig73={h,list,at,off,rel,fore,curl:{R:1,L:1},wk:new Float32Array(24),we:new Float32Array(6),qw:list.map(Q),pw:list.map(V),ns,sq:Array.from({length:ns},Q),sp:Array.from({length:ns},V),dq:new Float32Array(ns*8)}}
 // back prints drawn once to a canvas. original artwork
 const BACK={klazik:[0,1.335,.150,.112,c=>{const G='#f6b521',D='#120d06',box=(x,y,w,h,r,s)=>{c.lineWidth=s;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.stroke()};c.strokeStyle=c.fillStyle=G;c.lineJoin='round';
   box(150,58,212,120,26,22);c.fillStyle=G;c.fillRect(24,128,464,276);c.fillStyle=D;c.fillRect(40,144,432,244);c.fillStyle=G;c.fillRect(56,214,400,8);
   for(const x of [140,372]){for(const [r,f] of [[84,G],[70,D],[56,G],[46,D],[24,G],[12,D]]){c.fillStyle=f;c.beginPath();c.arc(x,300,r,0,7);c.fill()}}
   c.fillStyle=G;c.fillRect(212,236,88,56);c.fillStyle=D;c.fillRect(222,246,68,36);c.fillStyle=G;for(const x of [240,272]){c.beginPath();c.arc(x,264,9,0,7);c.fill()}
   for(let i=0;i<7;i++){const h=[22,40,30,50,26,44,18][i];c.fillRect(212+i*13,372-h,8,h)}for(let i=0;i<6;i++)c.fillRect(66+i*44,164,30,28);c.fillRect(344,164,104,10);c.fillRect(344,182,104,10)}]};
 const none73=new It.DataTexture(new Uint8Array(4),1,1);none73.needsUpdate=true;
 function print(id,u,h){const V4=b=>new It.Vector4(b[0],b[1],b[2],b[3]);u.front73={value:h.imgf||none73};u.fbox73={value:h.boxf?V4(h.boxf):new It.Vector4()};u.ftag73={value:h.boxf?h.boxf[4]:1};const a=BACK[id];if(!a){u.back73={value:h.imgb||none73};u.bbox73={value:h.boxb?V4(h.boxb):new It.Vector4()};return}let t=a.t;if(!t){const v=document.createElement('canvas');v.width=v.height=512;a[4](v.getContext('2d'));t=a.t=new It.CanvasTexture(v);t.anisotropy=4;t.generateMipmaps=true;t.minFilter=It.LinearMipmapLinearFilter}u.back73={value:t};u.bbox73={value:new It.Vector4(a[0],a[1],a[2],a[3])}}
 function fit(t){
  const h=store.get(t.profile.id);if(!h)return false;
  if(t.old73?.m!==t.paint)t.old73={m:t.paint,v:t.paint.vertexShader,f:t.paint.fragmentShader,vc:t.paint.vertexColors,dv:t.skinDepth.vertexShader,dc:t.skinDepth.vertexColors,s:t.root.scale.clone(),b:t.skinMesh.skeleton.bones.filter(b=>b.name in(h.bones||{})).map(b=>[b,b.position.clone()])};
  for(const n in h.bones||{}){const b=t.skinMesh.skeleton.bones.find(b=>b.name===n);if(b)b.position.fromArray(h.bones[n])}
  rig(t,h);const u=t.paint.uniforms;print(t.profile.id,u,h);u.dq73={value:t.rig73.dq};u.wk73={value:t.rig73.wk};u.we73={value:t.rig73.we};u.morph73={value:h.tex};u.mrow73={value:h.rows};u.mcount73={value:h.m};u.mscale73={value:h.ms};u.sway73={value:t.rig73.sway=new It.Vector4()};u.dent73={value:new It.Vector4()};u.push73={value:new It.Vector4()};t.skinMesh.geometry.dispose();t.skinMesh.geometry=geometry(h);
  if(t.garments51){for(const m of t.garments51){m.removeFromParent();m.geometry.dispose()}t.garments51=null}
  t.paint.vertexShader=VS73.replaceAll('NS73',2*t.rig73.ns);{const[a,b]=PAT73.make(h.pat,h.acc,t.profile.id);let c='';const L=leg73(t,u);if(L)c+='{vec3 C61=C;int k61=kind;'+L[1]+'C=C61;}';t.paint.fragmentShader=FS73.replace('ARMX',h.female?'.188':'.227').replace('HIPX',h.female?'.106':'.121').replace('/*PATTERN*/',a+(L?L[0]:'')).replace('/*DYE*/',c+b).replace('INKED',h.inked?'1.':'.55').replace('ZIP73',ZIPS.includes(t.profile.id)?'1.':'0.').replace('PRTAG',h.inner?'5.':'1.')}t.paint.defines={...(t.paint.defines||{})};t.paint.vertexColors=false;t.paint.needsUpdate=true;
  t.skinDepth.vertexShader=t.paint.vertexShader;t.skinDepth.vertexColors=false;t.skinDepth.needsUpdate=true;t.root.scale.setScalar(h.scale);t.uni73=h.scale;lite74.wear(t);flesh(t,h);pose(t);return true}
 // the studio's Before view: the very first body with its own shader again
 function plain(t){const o=t.old73;if(!t.rig73||o?.m!==t.paint)return;t.paint.vertexShader=o.v;t.paint.fragmentShader=o.f;t.paint.vertexColors=o.vc;t.paint.needsUpdate=true;t.skinDepth.vertexShader=o.dv;t.skinDepth.vertexColors=o.dc;t.skinDepth.needsUpdate=true;t.root.scale.copy(o.s);for(const[b,p]of o.b)b.position.copy(p);t.rig73=null;t.uni73=0}
 // one skin colour for the whole fighter: the face takes the body's
 function flesh(t,h){const o=t.face06||t.head55,u=o?.shader?.uniforms?.tone73;if(!u)return;const E=o.shader.uniforms.ear73;if(E&&h.ear)o.u.ear73=E.value=[...h.ear];else if(E&&o.holder.children[0]){const m=o.holder.children[0].geometry.attributes,P=m.position,R=m.props,K=m.pigment;let lo=[9,9],hi=[-9,-9],n=0;for(let i=0;i<P.count;i++){const y=P.getY(i),z=P.getZ(i);if(R.getX(i)===1&&R.getY(i)===1&&R.getZ(i)===0&&R.getW(i)===0&&Math.abs(P.getX(i))>.52&&y<.32&&y>-.6&&z<.3&&z>-.6&&K.getX(i)>K.getZ(i)*1.4){n++;lo[0]=Math.min(lo[0],y);hi[0]=Math.max(hi[0],y);lo[1]=Math.min(lo[1],z);hi[1]=Math.max(hi[1],z)}}if(n>60)o.u.ear73=E.value=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(hi[0]-lo[0])/2,(hi[1]-lo[1])/2]}if(!h.flesh&&h.fl)h.flesh=h.fl.map(v=>v/255);if(!h.flesh){const c=h.a.tint73.v,k=h.a.info73.v,w=new Map();for(let i=0;i<h.n;i+=2)if(k[4*i]===1){const q=(c[4*i]<<16)|(c[4*i+1]<<8)|c[4*i+2];w.set(q,(w.get(q)||0)+1)}let b=0,n=0;for(const[q,v]of w)if(v>n){n=v;b=q}h.flesh=n>40?[(b>>16&255)/255,(b>>8&255)/255,(b&255)/255]:[0,0,0]}
  const g=[1.15,1.11,Math.min(1.75,1.06+.02/Math.pow(Math.max(.05,h.flesh[2]),1.4))];o.u.tone73=u.value=h.flesh.map((v,i)=>v?Math.pow(v*v*g[i],1/2.2):0)}
 const ZIPS=['chichi','dachaman','tonyt','bigd','jkilla','beezy','otbkb','ember'];
 const LEGX={tone:[6,'20223c','d8202c'],windsay:[6,'','1c45c8'],klazik:[3,'','f2b428'],streetguy:[3,'','ece8dc'],saan:[6,'16161c','1fb4b0'],roro:[3,'','ece8dc']};
 // trouser cloth from Study 63: denim, cargo, slacks, moto, sport
 function leg73(t,u){const o=leg64.cast[t.profile.id]||LEGX[t.profile.id];if(!o||!leg64.head)return null;const lin=h=>[0,2,4].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));u.leg64={value:o[0]};u.dye64={value:o[1]?1:0};u.cloth64={value:new It.Vector3(...lin(o[1]||'808080'))};u.trim64={value:new It.Vector3(...lin(o[2]))};return[leg64.head,leg64.code]}
 // ---- files: one per fighter, fetched when that fighter is picked, a few kept ready
 const wait=new Map(),late=new Map(),t00=performance.now();let asked=0;
 async function unzip(id){const e=typeof LIST73==='object'&&LIST73[id];if(!e)throw Error('no body');return Promise.all((compact55?[e[2]]:[e[0],e[1]]).map(grab))}
 // the title's pictures go first
 const calm=new Promise(r=>{document.readyState==='complete'?r():addEventListener('load',r,{once:true});setTimeout(r,3000)}),prog=new Map();
 const got=ids=>{let a=0,b=0;for(const id of ids){if(real75.has(id)){const[x,y]=real75.got(id);a+=x;b+=y;continue}const e=LIST73[id],f=compact55?[e[2]]:[e[0],e[1]];for(const[n,z]of f){b+=z;a+=store.has(id)?z:prog.get(n)||0}}return b?a/b:1};
 async function grab(e){let err;await calm;for(let n=0;n<2;n++)try{const r=await fetch(new URL(e[0],dir),{cache:n?'reload':'default',priority:'low'});if(!r.ok)throw Error('Network '+r.status);const parts=[],rd=r.body.getReader();let z=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);z+=value.length;prog.set(e[0],z)}const b=new Blob(parts);if(b.size!==e[1])throw Error('Incomplete');return await unzip74(b)}catch(x){err=x}throw err}
 function want(id){if(store.has(id))return Promise.resolve(true);let w=wait.get(id);if(!w){w=unzip(id).then(b=>{put(id,b);trim(id);return true}).catch(e=>{console.warn('body',id,e.message||e);return false}).finally(()=>wait.delete(id));wait.set(id,w)}return w}
 function trim(keep){const most=compact55?4:7;if(store.size<=most)return;const on=typeof Ht==='object'&&Ht?Ht.map(f=>f.profile.id):[];for(const[id,h]of store){if(store.size<=most)break;if(id===keep||on.includes(id))continue;h.tex.dispose();h.imgb?.dispose();h.imgf?.dispose();store.delete(id)}}
 const show=(t,v)=>{t.skinMesh.visible=v;t.head.visible=v};
 // Called when a fighter is put on stage. The built-in body stays hidden for a moment while the real one arrives.
 function ready(t){if(real75.has(t.profile.id))return real75.ready(t);real75.drop(t);const id=t.profile.id;t.rig73=null;t.uni73=0;if(typeof LIST73!=='object'||!LIST73[id])return t;
  if(store.has(id)){const h=store.get(id);store.delete(id);store.set(id,h);fit(t);warm(t);return t}
  const n=++asked,mine=()=>t.profile.id===id&&!t.rig73&&t.ask73===n;t.ask73=n;show(t,false);const to=t.slim?0:setTimeout(()=>mine()&&show(t,true),2600);let tries=0;const go=()=>
  want(id).then(ok=>{clearTimeout(to);if(!mine())return;if(!ok&&t.slim){t.lost74=++tries;setTimeout(()=>mine()&&go(),Math.min(8000,700*2**tries));return}t.lost74=0;try{ok&&fit(t)}catch(e){console.warn('fit',id,e);t.rig73=null}warm(t)});t.slim?setTimeout(()=>mine()&&go(),asked>2?260:0):go();return t}
 // hidden until the driver has its shaders, so a new face never freezes the picture
 function warm(t){if(!load74?.par||!t.rig73){show(t,true);t.cold74=false;return}const g=t.rig73,w=performance.now(),t9=Date.now();t.cold74=true;show(t,false);load74.fighter(t);const f=()=>{if(t.rig73!==g)return;if(load74.ready()||Date.now()-t9>2500){t.cold74=false;show(t,true)}else setTimeout(f,30)};f()}
 // The first screen waits for its two fighters, but never longer than a few seconds.
 const still=()=>!wait.size||performance.now()-t00>9000;
 return {put,fit,plain,pose,rig,store,want,ready,still,got,SLOT,THUMB}
})();
const VS73=`
attribute vec4 tint73,info73,rest73,mask73;attribute float hem73,fold73;
uniform vec4 dq73[NS73],wk73[6];uniform float we73[6],mscale73;uniform int mrow73,mcount73;uniform highp sampler2D morph73;uniform vec4 sway73,dent73,push73;
varying vec4 m73,tint,rest;varying vec3 P,N;flat varying float side73,code73,tag73;
vec3 turn(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
void main(){
 vec3 p=position,n=normal;float fold=fold73,arm=mask73.x,leg=mask73.y,body=1.-arm-leg,left=position.x>0.?1.:0.;
 if(gl_VertexID<mcount73)for(int k=0;k<6;k++){vec4 w=wk73[k];float g=arm*mix(w.x,w.y,left)+body*w.z+leg*mix(w.w,we73[k],left);if(g<.004)continue;
  int i=gl_VertexID*2;ivec2 u=ivec2(i%1024,i/1024+k*mrow73);vec4 a=texelFetch(morph73,u,0)*255.-128.,b=texelFetch(morph73,u+ivec2(1,0),0)*255.-128.;vec3 d=a.xyz/127.;p+=g*mscale73*d*abs(d);n+=g*2.*b.xyz/127.;fold+=g*a.w/127.*1.5;}
 p+=sway73.xyz*mask73.z;p.xz+=normalize(p.xz+vec2(1e-4,0.))*sway73.w*mask73.z;n=normalize(n);
 vec4 q=vec4(0.),d=vec4(0.),q0=dq73[int(skinIndex.x)*2];
 for(int k=0;k<4;k++){float w=skinWeight[k];if(w<.002)continue;int i=int(skinIndex[k])*2;vec4 a=dq73[i];float s=dot(a,q0)<0.?-w:w;q+=a*s;d+=dq73[i+1]*s;}
 float l=inversesqrt(dot(q,q));q*=l;d*=l;
 vec3 pos=turn(q,p)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz));
 vec4 world=modelMatrix*vec4(pos,1.);N=mat3(modelMatrix)*turn(q,n);
 // prints sit a hair closer to the lens, hidden skin a hair further, so neither fights with the cloth
 world.xyz+=normalize(cameraPosition-world.xyz)*(mask73.w*255.-128.)/127.*.012;
 if(push73.w>0.){vec3 r=world.xyz-modelMatrix[3].xyz-dent73.xyz;float e2=dot(r,r),g=exp(-e2*34.),e1=sqrt(e2);world.xyz+=push73.xyz*g+normalize(N)*length(push73.xyz)*.5*sin(e1*34.-push73.w*46.)*exp(-e1*7.)*(1.-g);}
 gl_Position=projectionMatrix*viewMatrix*world;P=world.xyz;
 side73=info73.w;code73=info73.z-4.;tag73=info73.y;m73=vec4(info73.xyz,fold);tint=vec4(tint73.rgb*tint73.rgb,tint73.a);rest=vec4(rest73.xyz/12000.,hem73);
 
}`;
