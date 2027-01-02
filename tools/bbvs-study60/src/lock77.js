// Study 77 • Long hair. Locks follow a few guide strands that hang, swing, and rest on the shoulders; each lock is a flat, wavy bundle of fine hair.
const lock77=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),bytes=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Int16Array(a.buffer)};
 function geometry(n,S,A){const p=new Float32Array(n*(S+1)*A*4),ix=new Uint32Array(n*S*A*6);let q=0,k=0;for(let i=0;i<n;i++){const b=q/4;for(let s=0;s<=S;s++)for(let a=0;a<A;a++){p[q++]=i;p[q++]=s/S;p[q++]=a/A;p[q++]=0}for(let s=0;s<S;s++)for(let a=0;a<A;a++){const u=b+s*A+a,v=b+s*A+(a+1)%A;ix.set([u,u+A,v,v,u+A,v+A],k);k+=6}}const g=new It.BufferGeometry();g.setAttribute('position',new It.BufferAttribute(new Float32Array(p.length/4*3),3));g.setAttribute('st',new It.BufferAttribute(p,4));g.setIndex(new It.BufferAttribute(ix,1));g.boundingSphere=new It.Sphere(V(0,1,0),9);return g}
 const VS=K=>`attribute vec4 st;uniform highp sampler2D rope;uniform highp sampler2D kind;uniform vec4 hq;varying vec3 P,N0,T0,O;varying vec4 q0,q1;
vec3 at(float i,float k){return texelFetch(rope,ivec2(int(clamp(k,0.,${K-1}.)),int(i)),0).xyz;}
vec3 turn(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
void main(){float i=st.x,t=st.y,s=t*${K-1}.,k=min(floor(s),${K-2}.),f=s-k;vec3 a=at(i,k-1.),b=at(i,k),c=at(i,k+1.),d=at(i,k+2.);if(k<.5)a=b*2.-c;if(k>${K-2.5})d=c*2.-b;
 vec3 p=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f),D=.5*((c-a)+2.*(2.*a-5.*b+4.*c-d)*f+3.*(3.*b-a-3.*c+d)*f*f)*${K-1}.;
 vec4 w=texelFetch(kind,ivec2(0,int(i)),0),h=texelFetch(kind,ivec2(1,int(i)),0),o=texelFetch(kind,ivec2(2,int(i)),0);
 vec3 T=normalize(D),ou=turn(hq,o.xyz),B=normalize(cross(T,ou+vec3(.001,.0,.002))),M=cross(B,T);
 // the wave or ringlet: the lock winds round its own line
 // a wave stays flat like combed hair and grows towards the ends; a ringlet winds all the way
 float ring=step(.5,h.y),fl=mix(.30,1.,ring),ph=6.2832*w.w*t+h.x,on=mix(smoothstep(.04,.46,t),smoothstep(.0,.14,t),ring),R=w.z*on*(1.-.22*t*ring),dp=6.2832*w.w;vec3 e=M*(cos(ph)*fl)+B*sin(ph),E=(B*cos(ph)-M*(sin(ph)*fl))*R*dp;p+=e*R;T=normalize(D+E);
 vec3 u=normalize(mix(M,e,h.y)),b2=normalize(cross(T,u));u=cross(b2,T);
 float A=st.z*6.2832,ta=smoothstep(-.03,mix(.17,.07,ring),t)*mix(1.,.05,pow(smoothstep(.45,1.,t),1.3)),W=w.x*ta,H=w.y*mix(ta,1.,.25)*smoothstep(-.02,.03,t);
 // flat locks take part of their light from the whole head of hair, so they read as one mass
 N0=normalize(cos(A)*b2*(H/max(W,1e-5)+mix(.10,.25,ring))+sin(A)*u);N0=normalize(N0+ou*(mix(.62,.12,ring)*max(sin(A),0.)));T0=T;P=p+b2*(cos(A)*W)+u*(sin(A)*H);O=P;q0=vec4(t,A,h.z,h.w);q1=vec4(length(D),W,o.w+2.*ring,cos(A));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 const SURF=` float t=q0.x,A=q0.y,tone=q0.z,seed=q0.w,len=q1.x,ring=step(1.5,q1.z),deep=q1.z-2.*ring;vec3 v=normalize(cameraPosition-P),N=normalize(N0),T=normalize(T0),B=cross(T,N);
 float near=1.-smoothstep(1.6,6.,distance(cameraPosition,P)),s1=n75(vec3(q1.w*4.6,sin(A)*4.6+seed*30.,t*len*7.+seed*40.)),s2=n75(vec3(q1.w*13.,sin(A)*13.-seed*20.,t*len*16.+seed*90.)),s3=near>.02?n75(vec3(q1.w*39.+seed*50.,sin(A)*39.,t*len*5.+seed*17.)):.5;
 // far away single hairs are finer than a pixel: they become one soft tone instead of glitter
 float far=1.-near;s1=mix(s1,.5,.72*far);s2=mix(s2,.5,far);s3=mix(s3,.5,far);
 // a broad lock is made of two or three thinner ones that lie side by side and part towards the ends
 float sb=q1.w*mix(1.55,.80,ring)+seed*7.+(s1-.5)*.30+.22*sin(t*6.+seed*20.),rf=fract(sb)-.5,rd=1.-4.*rf*rf,sg=sin(A)<0.?-1.:1.;
 if(t>.45&&rd<smoothstep(.45,1.,t)*mix(.62,.40,ring))discard;
 // ends come apart into fine points
 float wd=abs(q1.w);if(t>.62&&mix(s1,mix(s2,s3,.55),.62)<smoothstep(.62,1.02,t)*.90*mix(.46,1.,wd))discard;
 // on the poster pages the paper outline follows the hair, not each loose end
 if(page77>.5&&t>.74+.16*s1)discard;
 // combed locks come out of the hair above strand by strand
 {float r0=mix(.20,.06,ring);if(t<r0&&mix(s1,mix(s2,s3,.6),.6)>smoothstep(-.2*r0,r0,t)*1.05)discard;}
 // the sides of a lock are single hairs too
 if(wd>.56&&near>.02&&n75(vec3(q1.w*30.+seed*31.,sin(A)*30.,t*len*3.2+seed*9.))<smoothstep(.56,1.,wd)*.84*near)discard;
 vec3 n=normalize(N+B*(rf*sg*mix(1.25,.80,ring)*(.45+.55*near)+(s1-.5)*.62+((s2-.5)*.62+(s3-.5)*.95)*near)+T*((s2-.5)*.12));
 float g=smoothstep(.0,.30,t),g2=smoothstep(.35,1.,t+(seed-.5)*.3);vec3 C=mix(mix(hairA,hairB,g),hairC,g2);C=mix(C,hairD*(.62+.55*g2),tone*mix(1.,smoothstep(.10,.50,t+(s1-.5)*.12),ring));C*=(.62+.76*s1)*(1.-.34*near+.68*near*s2)*(1.-.42*near+.84*near*s3);
 float ao=mix(mix(.86,.42,ring),1.,smoothstep(.0,.20,t))*mix(.40,1.,deep)*(.70+.30*smoothstep(.15,.6,s1))*mix(.50,1.,sqrt(rd)),ro=.46,metal=0.,skin=0.;
 vec3 Ta=normalize(T+n*(-.10+(s1-.5)*.30+(s3-.5)*.34)),Tb=normalize(T+n*(.16+(s2-.5)*.42));
 float nv=dot(n,v);if(nv<.02){n=normalize(n+v*(.02-nv));nv=.02;}`;
 const has=h=>!!h?.hair,lo=()=>typeof compact55!=='undefined'&&compact55;
 function wear(t,h){off(t);const o=h.hair,K=o.K,all=o.n,q=bytes(o.res),k=o.unit,few=lo()?Math.min(all,o.few||all):all,n=few,px=new Float32Array(K*n*4),kd=new Float32Array(3*n*4),L=[];
  for(let i=0;i<n;i++){const l=o.locks[i],r=[];for(let j=0;j<K;j++)r.push(V(q[(i*K+j)*3]*k,q[(i*K+j)*3+1]*k,q[(i*K+j)*3+2]*k));L.push({a:l[0],b:l[1],m:l[2],r});kd.set([l[3]*(few<all?1.18:1),l[4],l[5],l[6],l[7],l[8],l[9],l[10],l[11],l[12],l[13],l[14]],i*12)}
  const tx=(d,w)=>{const x=new It.DataTexture(d,w,n,It.RGBAFormat,It.FloatType);x.minFilter=x.magFilter=It.NearestFilter;x.needsUpdate=true;return x},rope=tx(px,K),kind=tx(kd,3),c=o.col,C=a=>({value:new It.Color(...a)}),u={...t.real75.head.lit75.uniforms,rope:{value:rope},kind:{value:kind},hq:{value:new It.Vector4(0,0,0,1)},page77:{value:0},hairA:C(c[0]),hairB:C(c[1]),hairC:C(c[2]),hairD:C(c[3])},RP=o.rope?rope88.shader(o,K):null,vs=RP?RP.vs:VS(K);
  const spec='float sp=D75(nh,ro)*V75(w1,nv,ro);if(skin>.01)sp=mix(sp,sp*.75+.11*D75(nh,ro*.62)*V75(w1,nv,ro*.62),skin);';if(!real75.F0.includes(spec))throw Error('hair light');
  const F=(RP?RP.pre:'')+real75.F0.replace('/*SURF*/',RP?RP.surf:SURF).replace(spec,RP?`vec3 sp;if(metal>.5)sp=vec3(D75(nh,ro)*V75(w1,nv,ro));else{float th=dot(Ta,h),t2=dot(Tb,h);sp=vec3(pow(max(0.,1.-th*th),mix(14.,40.,near))*mix(.30,.85,near))*${(o.shine??1).toFixed(2)}+C*(pow(max(0.,1.-t2*t2),mix(5.,8.,near))*mix(4.,6.5,near))*${(o.shine??1).toFixed(2)};sp*=smoothstep(-.1,.35,nl)*mix(.12,1.,ao);}`:'float th=dot(Ta,h),t2=dot(Tb,h);vec3 sp=vec3(pow(max(0.,1.-th*th),mix(18.,58.,near))*mix(.30,.98,near)*(.35+1.3*s3))+C*(pow(max(0.,1.-t2*t2),mix(5.,9.,near))*mix(4.6,7.6,near));sp*=smoothstep(-.1,.35,nl)*mix(.25,1.,ao);').replaceAll('state.x','(state.x*.22)').replaceAll('state.y','(state.y*.35)').replaceAll('rimCue.','.25*rimCue.').replace('vec3(mix(.040,.030,skin))','vec3(.046)').replace('*mix(1.,.57,skin);}','*.42;}').replace('varying vec2 vuv;varying vec3 P,X0,Y0,O;varying float hem;\nuniform sampler2D tB,tN,tM;','varying vec3 P,N0,T0,O;varying vec4 q0,q1;varying vec2 q2;uniform vec3 hairA,hairB,hairC,hairD;uniform float page77;\n'.replace('varying vec2 q2;',RP?'varying vec2 q2;':''));
  const near=geometry(n,lo()?o.segs[1]:o.segs[0],lo()?o.sides[1]:o.sides[0]),far=lo()?near:geometry(n,Math.round(o.segs[0]*(RP?.62:.56)),RP?Math.max(6,o.sides[0]-3):4);const m=new It.Mesh(near,new It.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:F}));m.frustumCulled=false;m.layers.enable(2);m.layers.enable(6);t.root.add(m);m.lit75=m.material;m.dark75=new It.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',colorWrite:false});
  const G=o.guides.map((g,gi)=>{const r=[];for(let j=0;j<K;j++)r.push(V(g[j*3],g[j*3+1],g[j*3+2]));const l=r.map((p,j)=>j?p.distanceTo(r[j-1]):0);return{r,l,far:l.reduce((a,b)=>a+b,0),P:r.map(()=>V()),Q:r.map(()=>V()),f:o.face?.[gi]||null,s:o.sway?.[gi]||0,d:V(),bk:o.rope===3&&r[K-1].z<-.02}});
  t.lock77={o,K,L,G,m,rope,kind,px,near,far,t:-1,fresh:true,rp:!!RP}}
 function off(t){const r=t.lock77;if(!r)return;r.m.removeFromParent();r.near.dispose();r.far.dispose();r.m.lit75.dispose();r.m.dark75.dispose();r.rope.dispose();r.kind.dispose();t.lock77=null}
 const show=(t,v)=>{if(t.lock77)t.lock77.m.visible=v},parts=t=>t.lock77?[t.lock77.m]:[];
 // ropes rest on the clothes themselves: a small grid holds the distance to the trunk, read in the pose the clothes were made in
 const FQ=[],FP=[],FB=[],FI=[],f0=V(),f1=V(),f2=V();
 function rest(o,p,pad,sc){const f=o.sdf,D=f.v??=(s=>{const b=atob(s),a=new Int8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a})(f.d);
  f0.copy(p).sub(rp).applyQuaternion(cq0).multiplyScalar(1/sc);const at=(u,i)=>u.copy(f0).sub(FP[i]).applyQuaternion(FI[i]).add(FB[i]);at(f1,1);let k=1,w=0;
  if(f1.y<1.44){w=Math.min(1,(1.44-f1.y)/.14);w=w*w*(3-2*w);at(f2,0);f1.lerp(f2,w);if(w>.5)k=0}else if(f1.y>1.63){w=Math.min(1,(f1.y-1.63)/.09);w=w*w*(3-2*w);at(f2,2);f1.lerp(f2,w);if(w>.5)k=2}
  const x=(f1.x-f.o[0])/f.s,y=(f1.y-f.o[1])/f.s,z=(f1.z-f.o[2])/f.s,X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),nx=f.n[0],ny=f.n[1],nz=f.n[2];if(X<0||Y<0||Z<0||X>nx-2||Y>ny-2||Z>nz-2)return false;
  const i=(X*ny+Y)*nz+Z,u=x-X,v=y-Y,t=z-Z,a0=D[i],a1=D[i+1],a2=D[i+nz],a3=D[i+nz+1],q=i+ny*nz,b0=D[q],b1=D[q+1],b2=D[q+nz],b3=D[q+nz+1],c0=a0+(a1-a0)*t,c1=a2+(a3-a2)*t,d0=b0+(b1-b0)*t,d1=b2+(b3-b2)*t,h0=c0+(c1-c0)*v,h1=d0+(d1-d0)*v,h=(h0+(h1-h0)*u)*f.r/127;if(h>=pad)return false;
  f2.set(h1-h0,(c1-c0)*(1-u)+(d1-d0)*u,((a1-a0)*(1-v)+(a3-a2)*v)*(1-u)+((b1-b0)*(1-v)+(b3-b2)*v)*u);const m=f2.length();if(m<1e-3)return false;p.addScaledVector(f2.multiplyScalar(1/m).applyQuaternion(FQ[k]).applyQuaternion(rq),(pad-h)*sc);return true}
 const cq0=new It.Quaternion(),nq=new It.Quaternion(),nq1=new It.Quaternion(),NK=V(),ZN=V();
 const a=V(),b=V(),c=V(),e=V(),hp=V(),rp=V(),rs=V(),rq=new It.Quaternion(),hq=new It.Quaternion(),cq=new It.Quaternion(),UP=V(0,1,0),RR=V(),WQ=[],BALL=[V()],RAD=[.12],NEAR=[];let nB=1;
 function move(t){const r=t.lock77,g=t.rig73;if(!r||!g)return;r.m.lit75.uniforms.page77.value=YA?1:0;const sq=g.sq,sp=g.sp,S=body73.SLOT,K=r.K,o=r.o;r.H??=S.indexOf('Head');r.C??=S.indexOf('Chest');t.root.updateMatrixWorld();t.root.matrixWorld.decompose(rp,rq,rs);const sc=rs.x,W=(u,i,x,y,z)=>u.set(x,y,z).applyQuaternion(sq[i]).add(sp[i]).multiplyScalar(sc).applyQuaternion(rq).add(rp);
  W(hp,r.H,0,0,0);hq.copy(rq).multiply(sq[r.H]);
  // from fight distance half the points draw the same curl
  {const d=Je.position.distanceTo(hp),w=r.m.geometry===r.near;r.m.geometry=YA||d<(w?3.6:3.2)?r.near:r.far}
  // long hair hangs: the further down, the less it tips with the head, and the more it follows the chest round
  {const yaw=q=>{a.set(0,0,1).applyQuaternion(q);return Math.atan2(a.x,a.z)},h0=yaw(hq);cq.copy(rq).multiply(sq[r.C]);let d=yaw(cq)-h0;d=Math.atan2(Math.sin(d),Math.cos(d));cq.setFromAxisAngle(UP,h0+d*.40);for(let j=0;j<K;j++){const w=(o.hang??.92)*(1-Math.pow(1-j/(K-1),1.7));(WQ[j]??=new It.Quaternion()).copy(hq).slerp(cq,w)}}r.m.lit75.uniforms.hq.value.set(hq.x,hq.y,hq.z,hq.w);nB=0;for(const h of o.skull){BALL[nB]??=V();W(BALL[nB],r.H,h[0],h[1],h[2]);RAD[nB++]=h[3]*sc}for(const h of t.real75?.h.balls||[]){BALL[nB]??=V();W(BALL[nB],h[0],h[1],h[2],h[3]);RAD[nB++]=(h[4]+o.pad)*sc}
  if(o.sdf){cq0.copy(rq).conjugate();r.B??=['Thorax','Chest','Neck'].map(n=>S.indexOf(n));r.B.forEach((b,i)=>{FQ[i]=sq[b];FP[i]=sp[b];FB[i]=t.real75.h.bp[b];(FI[i]??=new It.Quaternion()).copy(sq[b]).conjugate()})}
  // ropes from the back of the head stay behind the neck, whichever way it bends
  W(NK,r.N??=S.indexOf('Neck'),0,0,0);nq.copy(rq).multiply(sq[r.N]);nq1.copy(nq).conjugate();ZN.set(0,0,sc).applyQuaternion(nq);
  const behind=(p,u)=>{e.copy(p).sub(NK).applyQuaternion(nq1).multiplyScalar(1/sc);const x=e.x/.084;if(e.y>.11||e.y<-.13||x*x>1)return;const lim=-.046+.060*x*x;if(e.z>lim){p.addScaledVector(ZN,lim-e.z);u.lerp(p,.2)}};
  const now=wn;let dt=r.t<0?0:now-r.t;r.t=now;if(dt<0||dt>.25)r.fresh=true;dt=Math.min(dt,1/20);const n=Math.max(1,Math.ceil(dt*100)),h=dt/n;
  // hair keeps its cut: each point is drawn to its place in the style, strongly at the root, weakly at the ends
  // hair on the chin goes with the jaw, and swings with the beard it grows from
  if(o.face){const w=t.real75.face,sw=t.real75.head.lit75.uniforms.sway73.value;for(const q of r.G){q.d.set(0,0,0);if(q.f){for(let i=0;i<5;i++)if(w[i]){q.d.x+=w[i]*q.f[i*3];q.d.y+=w[i]*q.f[i*3+1];q.d.z+=w[i]*q.f[i*3+2]}q.d.x+=sw.x*q.s;q.d.y+=sw.y*q.s;q.d.z+=sw.z*q.s}}}
  for(const q of r.G){const P=q.P,Q=q.Q,to=(u,j)=>{u.copy(q.r[0]).add(q.d).multiplyScalar(sc).applyQuaternion(hq).add(hp);if(j)u.add(RR.copy(q.r[j]).sub(q.r[0]).multiplyScalar(sc).applyQuaternion(WQ[j]))};
   if(r.fresh){for(let j=0;j<K;j++){to(P[j],j);if(q.bk&&j>1)behind(P[j],Q[j]);Q[j].copy(P[j])}continue}
   if(dt<=0)continue;to(a,0);b.copy(a).sub(P[0]);const far=b.length()>.6;if(far){for(let j=0;j<K;j++){P[j].add(b);Q[j].add(b)}}
   let nb=0;for(let i=0;i<nB;i++){const w=q.far*sc+RAD[i]+.06;if(P[0].distanceToSquared(BALL[i])<w*w)NEAR[nb++]=i}
   c.copy(P[0]);for(let z=1;z<=n;z++){P[0].copy(c).lerp(a,z/n);Q[0].copy(P[0]);const dm=Math.exp(-h*o.drag);
    for(let j=1;j<K;j++){const p=P[j],u=Q[j];e.copy(p).sub(u);const m=e.length(),mx=h*7;e.multiplyScalar(dm*(m>mx?mx/m:1));u.copy(p);p.add(e);p.y-=9.8*o.heavy*h*h;to(b,j);p.lerp(b,1-Math.exp(-h*o.hold[j]))}
    for(let y=0;y<3;y++){for(let j=1;j<K;j++){e.copy(P[j]).sub(P[j-1]);const m=e.length()||1e-6,l=q.l[j]*sc,d=(m-l)/m;if(j===1)P[j].addScaledVector(e,-d);else{P[j].addScaledVector(e,-d*.5);P[j-1].addScaledVector(e,d*.5)}}P[0].copy(Q[0]);
     if(o.bend)for(let j=1;j<K-1;j++){e.copy(P[j+1]).sub(P[j-1]);const m=e.length()||1e-6,l=(q.l[j]+q.l[j+1])*sc*o.bend;if(m<l){const d=(l-m)/m*.5;P[j+1].addScaledVector(e,d);if(j>1)P[j-1].addScaledVector(e,-d)}}
     for(let j=2;j<K;j++)for(let y=0;y<nb;y++){const i=NEAR[y];e.copy(P[j]).sub(BALL[i]);const m=e.length(),w=RAD[i];if(m<w&&m>1e-5){P[j].addScaledVector(e,(w-m)/m);Q[j].lerp(P[j],o.rub??.15)}}
     if(q.bk)for(let j=2;j<K;j++)behind(P[j],Q[j]);
     if(o.sdf&&y)for(let j=2;j<K;j++)if(rest(o,P[j],o.pad+.003,sc)&&y===2)Q[j].lerp(P[j],o.rub??.15)}
    // nor does a loose rope sink into the floor
    if(o.bend)for(let j=2;j<K;j++)if(P[j].y<.014){P[j].y=.014;Q[j].lerp(P[j],.3)}}}
  r.fresh=false;const px=r.px;for(let i=0;i<r.L.length;i++){const l=r.L[i],A=r.G[l.a].P,B=r.G[l.b].P;for(let j=0;j<K;j++){e.copy(l.r[j]).multiplyScalar(sc).applyQuaternion(WQ[j]);const y=(i*K+j)*4,m=l.m;px[y]=A[j].x+(B[j].x-A[j].x)*m+e.x;px[y+1]=A[j].y+(B[j].y-A[j].y)*m+e.y;px[y+2]=A[j].z+(B[j].z-A[j].z)*m+e.z}}
  r.rope.needsUpdate=true}
 return{has,wear,off,show,parts,move}
})();
