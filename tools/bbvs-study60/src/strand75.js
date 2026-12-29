// Study 75 • Dreadlocks: twisted locks on simple ropes. Each lock is five points that hang, swing and rest on the shoulders.
const strand75=(()=>{
 const K=6,V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),R=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
 // where the locks leave the hat: angle from the front, height, length, thickness
 function lay(o){const L=[];const add=(a,row)=>{const i=L.length,j=R(i*3+1)-.5,k=R(i*5+2),s=Math.sin(a),c=Math.cos(a),back=Math.max(0,-c);L.push({a,root:V(o.rx*s*(row?.90:.98),o.y-o.drop*back-(row?.006:-.020)+j*.008,o.z+o.rz*c*(row?.86:.96)),out:V(s*.42,-.86,c*.42).normalize(),len:o.len*(.86+.26*k)*(row?1.02:.96)*(back>.5?.92:1),r:o.r*(.88+.26*R(i*7+4)),cuff:R(i*11+5)<.30?.42+.36*R(i*13+6):-1,seed:R(i*17+8)})};
  for(let i=0;i<10;i++)for(const s of[-1,1])add(s*(1.30+i*.202),0);for(let i=0;i<8;i++)for(const s of[-1,1])add(s*(1.42+i*.235),1);return L}
 const SET={tone:{rx:.108,rz:.118,y:.066,z:-.012,drop:.045,len:.60,r:.0165}};
 function geometry(n){const small=typeof compact55!=='undefined'&&compact55,A=small?7:10,S=small?34:56,E=5,p=[],ix=[],T=s=>s<=S-E?.962*s/(S-E):.962+.038*Math.sin(Math.PI/2*(s-S+E)/E);for(let i=0;i<n;i++){const b=p.length/4;for(let s=0;s<=S;s++)for(let a=0;a<A;a++)p.push(i,T(s),a/A,0);for(let s=0;s<S;s++)for(let a=0;a<A;a++){const q=b+s*A+a,r=b+s*A+(a+1)%A;ix.push(q,q+A,r,r,q+A,r+A)}}const g=new It.BufferGeometry();g.setAttribute('position',new It.BufferAttribute(new Float32Array(p.length/4*3),3));g.setAttribute('st',new It.BufferAttribute(new Float32Array(p),4));g.setIndex(ix);g.boundingSphere=new It.Sphere(V(0,1,0),9);return g}
 const KNOT=`// knots: four plaits round the lock, neighbours lean opposite ways and sit half a knot apart
float knot(float A,float t,float ph,float s){float u=A*.63662+s*3.,c=floor(u),x=u-c,o=mod(c,2.),p=t*ph+(o*2.-1.)*(x-.5)*1.05+o*1.5708+.8*sin(t*11.+s*40.)+s*9.;return sqrt(abs(sin(p))+.015)*mix(.50,1.,smoothstep(0.,.30,x)*smoothstep(1.,.70,x));}
`;
 const VS=KNOT+`attribute vec4 st;uniform highp sampler2D rope;uniform highp sampler2D kind;varying vec3 P,N0,T0,O;varying vec4 q0;varying vec2 q1;
vec3 at(float i,float k){return texelFetch(rope,ivec2(int(clamp(k,0.,${K-1}.)),int(i)),0).xyz;}
void main(){float i=st.x,t=st.y,s=t*${K-1}.,k=min(floor(s),${K-2}.),f=s-k;vec3 a=at(i,k-1.),b=at(i,k),c=at(i,k+1.),d=at(i,k+2.);if(k<.5)a=b*2.-c;if(k>${K-2.5})d=c*2.-b;
 vec3 p=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f),T=normalize(.5*((c-a)+2.*(2.*a-5.*b+4.*c-d)*f+3.*(3.*b-a-3.*c+d)*f*f));
 vec4 w=texelFetch(kind,ivec2(0,int(i)),0),o=texelFetch(kind,ivec2(1,int(i)),0);vec3 B=normalize(cross(T,o.xyz+vec3(.001,.0,.002))),M=cross(B,T);float A=st.z*6.2832,cu=1.-smoothstep(.028,.034,abs(t-w.y));
 float r=w.x*(1.-.24*smoothstep(.66,1.,t))*(.80+.30*knot(A,t,w.w*7.6,w.z))*(1.+.09*sin(t*19.+w.z*70.))*smoothstep(-.02,.05,t);r*=sqrt(max(0.,1.-pow(max(0.,(t-.962)/.038),2.)));r=mix(r,w.x*1.22,cu*step(0.,w.y));
 N0=cos(A)*M+sin(A)*B;T0=T;P=p+N0*r;O=P;q0=vec4(t,A,cu*step(0.,w.y),w.z);q1=vec2(w.w,w.x);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 const SURF=` float t=q0.x,A=q0.y,cuff=smoothstep(.4,.6,q0.z),seed=q0.w;vec3 v=normalize(cameraPosition-P),N=normalize(N0),T=normalize(T0),B=cross(T,N);
 // two strands wound round each other, with loose hairs across them
 float ph=q1.x*7.6,ab=knot(A,t,ph,seed),da=(knot(A+.10,t,ph,seed)-ab)*10.,ds=(knot(A,t+.0035,ph,seed)-ab)*(q1.y*110./q1.x*28.6),tw=A+t*ph*.5,fz=n75(vec3(A*5.,t*q1.x*70.,seed*40.)),near=1.-smoothstep(1.2,4.5,distance(cameraPosition,P)),fz2=near>.01?n75(vec3(A*14.+t*90.,t*q1.x*220.,seed*90.)):.5;
 float fr=near>.01?n75(vec3(A*22.+tw*3.,t*q1.x*420.,seed*70.)):.5;vec3 n=normalize(N+(B*clamp(-da*.42,-1.1,1.1)+T*clamp(-ds,-1.2,1.2)+T*((fz-.5)*.60+(fz2-.5)*.55+(fr-.5)*.40)*near+B*((fz2-.5)*.50+(fr-.5)*.40)*near)*(1.-cuff));
 float g=smoothstep(.10,.46,t+(fz-.5)*.10+(seed-.5)*.10);vec3 C=mix(vec3(.0085,.0060,.0058),mix(vec3(.080,.0032,.0045),vec3(.215,.0070,.0085),smoothstep(.36,.90,t+(seed-.5)*.2)),g);C*=mix(.16,1.,smoothstep(.12,.74,ab+(fr-.5)*.22*near));C*=.50+1.*mix(fz2,fr,.5);
 float ao=mix(.40,1.,smoothstep(.0,.16,t))*mix(.42,1.,smoothstep(.10,.70,ab)),ro=mix(.78,.94,fz),metal=cuff,skin=0.;if(cuff>.01){C=mix(C,vec3(.78,.40,.075)*(.86+.14*sin(A*12.)),cuff);ro=mix(ro,.27,cuff);ao=mix(ao,1.,cuff);}
 float nv=dot(n,v);if(nv<.02){n=normalize(n+v*(.02-nv));nv=.02;}`;
 const has=(id,h)=>!!SET[id]||lock77.has(h);
 function wear(t,h){off(t);if(lock77.has(h))return lock77.wear(t,h);const o=SET[t.profile.id];if(!o)return;const L=lay(o),n=L.length,px=new Float32Array(K*n*4),kd=new Float32Array(2*n*4);L.forEach((s,i)=>{kd.set([s.r,s.cuff,s.seed,s.len*10.5,s.out.x,s.out.y,s.out.z,0],i*8)});
  const tx=(d,w)=>{const q=new It.DataTexture(d,w,n,It.RGBAFormat,It.FloatType);q.minFilter=q.magFilter=It.NearestFilter;q.needsUpdate=true;return q},rope=tx(px,K),kind=tx(kd,2),u={...t.real75.head.lit75.uniforms,rope:{value:rope},kind:{value:kind}};
  const F=KNOT+real75.F0.replace('/*SURF*/',SURF).replaceAll('state.x','(state.x*.22)').replaceAll('state.y','(state.y*.28)').replaceAll('rimCue.','.18*rimCue.').replaceAll('f0*4.*','f0*.7*').replace('vec3(mix(.040,.030,skin))','(C*.10+vec3(.010,.0085,.0085))').replace('(dif*.75+.0025)','(dif*.75+.0006)').replace('varying vec2 vuv;varying vec3 P,X0,Y0,O;varying float hem;\nuniform sampler2D tB,tN,tM;','varying vec3 P,N0,T0,O;varying vec4 q0;varying vec2 q1;\n');
  const m=new It.Mesh(geometry(n),new It.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:F}));m.frustumCulled=false;m.layers.enable(2);m.layers.enable(6);t.root.add(m);m.lit75=m.material;m.dark75=new It.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',colorWrite:false});
  const P=Array.from({length:n},()=>Array.from({length:K},()=>V())),Q=P.map(a=>a.map(()=>V()));t.rope75={L,m,rope,kind,px,P,Q,t:-1,fresh:true,c:V(),q:new It.Quaternion()}}
 function off(t){lock77.off(t);const r=t.rope75;if(!r)return;r.m.removeFromParent();r.m.geometry.dispose();r.m.lit75.dispose();r.m.dark75.dispose();r.rope.dispose();r.kind.dispose();t.rope75=null}
 const show=(t,v)=>{lock77.show(t,v);if(t.rope75)t.rope75.m.visible=v},parts=t=>t.rope75?[t.rope75.m]:lock77.parts(t),step=()=>{};
 const a=V(),b=V(),c=V(),d=V(),q=new It.Quaternion(),rq=new It.Quaternion(),rp=V(),rs=V(),BALL=[V()],RAD=[.128];let nB=1;
 // runs right after the skeleton is set: roots follow the skull, the rest hangs and swings
 function move(t){if(t.lock77)return lock77.move(t);const r=t.rope75,g=t.rig73;if(!r||!g)return;const sq=g.sq,sp=g.sp,S=body73.SLOT;r.ix??={H:S.indexOf('Head'),N:S.indexOf('Neck'),C:S.indexOf('Chest'),R:S.indexOf('Arm1R'),L:S.indexOf('Arm1L')};const I=r.ix;t.root.updateMatrixWorld();t.root.matrixWorld.decompose(rp,rq,rs);const sc=rs.x,W=(o,i,x,y,z)=>o.set(x,y,z).applyQuaternion(sq[i]).add(sp[i]).multiplyScalar(sc).applyQuaternion(rq).add(rp);
  W(BALL[0],I.H,0,.045,.012);RAD[0]=.128;nB=1;for(const b of t.real75?.h.balls||[]){BALL[nB]??=V();W(BALL[nB],b[0],b[1],b[2],b[3]);RAD[nB++]=b[4]+.004}
  const now=wn;let dt=r.t<0?0:now-r.t;r.t=now;if(dt<0||dt>.25)r.fresh=true;dt=Math.min(dt,1/20);const n=Math.max(1,Math.ceil(dt*110)),h=dt/n;
  for(let i=0;i<r.L.length;i++){const s=r.L[i],P=r.P[i],Q=r.Q[i],l=s.len/(K-1)*sc;W(a,I.H,s.root.x,s.root.y,s.root.z);b.copy(s.out).applyQuaternion(sq[I.H]).applyQuaternion(rq);
   if(r.fresh){for(let k=0;k<K;k++){P[k].copy(a).addScaledVector(b,l*k*.45);P[k].y-=l*k*.85;Q[k].copy(P[k])}for(let z=0;z<60;z++)rope(P,Q,a,b,l,1/60,s,sc);}
   else if(dt>0){d.copy(a).sub(P[0]);for(let z=1;z<=n;z++){c.copy(P[0]).addScaledVector(d,1/(n-z+1));rope(P,Q,z===n?a:c,b,l,h,s,sc,d);d.copy(a).sub(P[0])}}
   else{c.copy(a).sub(P[0]);if(c.lengthSq()>1e-10)for(let k=0;k<K;k++){P[k].add(c);Q[k].add(c)}}
   for(let k=0;k<K;k++){const o=(i*K+k)*4;r.px[o]=P[k].x;r.px[o+1]=P[k].y;r.px[o+2]=P[k].z}}
  r.fresh=false;r.rope.needsUpdate=true}
 const e=V(),f=V();
 function rope(P,Q,root,out,l,h,s,sc,go){f.copy(root).sub(P[0]);{const m=f.length(),x=h*5;if(m>x)f.multiplyScalar(x/m)}const gx=go?f.x*.74:0,gy=go?f.y*.6:0,gz=go?f.z*.74:0;P[0].copy(root);Q[0].copy(root);const dm=Math.exp(-h*3.2);
  for(let k=1;k<K;k++){const p=P[k],o=Q[k];e.copy(p).sub(o);e.x=gx+(e.x-gx)*dm;e.y=gy+(e.y-gy)*dm;e.z=gz+(e.z-gz)*dm;const m=e.length(),mx=h*6;if(m>mx)e.multiplyScalar(mx/m);o.copy(p);p.add(e);p.y-=16*h*h}
  // the first piece leaves the hat outward, then falls
  e.copy(root).addScaledVector(out,l);P[1].lerp(e,Math.min(1,h*16));
  for(let z=0;z<4;z++){for(let k=1;k<K;k++){e.copy(P[k]).sub(P[k-1]);const m=e.length()||1e-6,g=(m-l)/m;if(k===1)P[k].addScaledVector(e,-g);else{P[k].addScaledVector(e,-g*.5);P[k-1].addScaledVector(e,g*.5)}}P[0].copy(root);
   // locks are thick ropes, they do not fold sharply
   for(let k=2;k<K;k++){f.copy(P[k-1]).multiplyScalar(2).sub(P[k-2]);P[k].lerp(f,.016)}
   for(let k=1;k<K;k++)for(let j=0;j<nB;j++){e.copy(P[k]).sub(BALL[j]);const m=e.length(),w=RAD[j]*sc+s.r;if(m<w&&m>1e-5){P[k].addScaledVector(e,(w-m)/m);Q[k].lerp(P[k],.12)}}}}
 return{has,wear,off,show,parts,step,move,SET}
})();
