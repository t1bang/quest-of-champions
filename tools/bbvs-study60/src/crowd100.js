// Study 100 • The crowd. Twelve real people (figures made with Crayon Humans by Crayon, CC BY 4.0) moving with recorded motion
// (Microsoft Rocketbox, MIT; CMU). Every figure is skinned on the graphics chip and drawn in one go, which costs less than the old round fans did.
var crowd100=(()=>{
 const NB=22,PAR=[-1,0,1,2,3,4,3,6,7,8,0,10,11,12,3,14,15,16,0,18,19,20],cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 let want=null,D=null,root=null,mat=null,on=null,lite=false;
 const get=f=>new URL(f,dir).href,load=()=>{lite=compact55||cpu55;return want??=Promise.all([fetch(get(CROWD100.bin)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>gunzip74(new Uint8Array(b))),new Promise((ok,no)=>new It.ImageLoader().load(get(CROWD100[lite?'lo':'hi']),ok,undefined,no))]).then(([b,im])=>unpack(b,im)).catch(e=>{console.warn('crowd',e.message||e);setTimeout(()=>{want=null},9000)})};
 // half floats for the joint table
 const F=new Float32Array(1),U=new Uint32Array(F.buffer),half=v=>{F[0]=v;const x=U[0],s=x>>>16&0x8000,e=(x>>>23&255)-112,m=x&0x7fffff;return e<=0?e<-10?s:s|(m|0x800000)>>(14-e)+((m>>(13-e))&1?0:0):e>30?s|0x7bff:s|e<<10|m>>13};
 const turn=(q,o,x,y,z,r)=>{const a=q[o],b=q[o+1],c=q[o+2],w=q[o+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);r[0]=x+w*tx+b*tz-c*ty;r[1]=y+w*ty+c*tx-a*tz;r[2]=z+w*tz+a*ty-b*tx};
 async function unpack(b,im){
  const hl=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+hl))),o0=b.byteOffset+4+hl,raw=b.buffer,at=(T,o,n)=>new T(raw.slice(o0+o,o0+o+n*T.BYTES_PER_ELEMENT)),N=h.n,nc=NB*3+3,lo=at(Uint8Array,h.S,nc*N),hi=at(Int8Array,h.T,nc*N),M={};
  // moves: every joint's turn from the rest pose
  const Q=new Float32Array(N*NB*4),P=new Float32Array(N*3),acc=new Int32Array(nc);for(let c=0;c<nc;c++){let v=0;for(let f=0;f<N;f++){v+=(hi[c*N+f]<<8|lo[c*N+f]);if(c<NB*3)Q[(f*NB+(c/3|0))*4+c%3]=v/8191;else P[f*3+c-NB*3]=v/8191}}
  for(let i=0;i<N*NB;i++){const x=Q[4*i],y=Q[4*i+1],z=Q[4*i+2];Q[4*i+3]=Math.sqrt(Math.max(0,1-x*x-y*y-z*z))}
  for(const k in h.m){const[s,n,l]=h.m[k];M[k]={s,n,l,d:n/15}}
  // people in seats: the same moves from the hips up, thighs forward, shins down
  const sit=['wait','wait2','fold','clap','clap2','talk','talk2','fists'],extra=sit.reduce((a,k)=>a+M[k].n,0),R=N+extra,Q2=new Float32Array(R*NB*4),P2=new Float32Array(R*3);Q2.set(Q);P2.set(P);let w=N;
  for(const k of sit){const m=M[k];M['sit_'+k]={s:w,n:m.n,l:m.l,d:m.d};for(let f=0;f<m.n;f++,w++){Q2.set(Q.subarray((m.s+f)*NB*4,(m.s+f+1)*NB*4),w*NB*4);P2.set([P[(m.s+f)*3]*.3,-.355,-.10+P[(m.s+f)*3+2]*.3],w*3);for(const[j,x,y,z]of[[10,-.70,.07,0],[18,-.70,-.07,0],[11,-.02,0,.02],[19,-.02,0,-.02],[12,0,0,0],[13,0,0,0],[20,0,0,0],[21,0,0,0]]){const o=(w*NB+j)*4;Q2[o]=x;Q2[o+1]=y;Q2[o+2]=z;Q2[o+3]=Math.sqrt(1-x*x-y*y-z*z)}}}
  const np=h.p.length,W=NB*2*np,tx=new Uint16Array(W*(R+1)*4),r=[0,0,0],pp=new Float32Array(NB*3),geo=[];
  for(let p=0;p<np;p++){const q=h.p[p],J=at(Int16Array,q.J,NB*3),j=new Float32Array(NB*3);for(let i=0;i<NB*3;i++)j[i]=J[i]/15000;const leg=j[1]/.917;
   for(let f=0;f<R;f++){const o=f*NB*4;for(let i=0;i<NB;i++){const a=PAR[i];if(a<0){pp[0]=j[0]+P2[3*f]*leg;pp[1]=j[1]+P2[3*f+1]*leg;pp[2]=j[2]+P2[3*f+2]*leg}else{turn(Q2,o+4*a,j[3*i]-j[3*a],j[3*i+1]-j[3*a+1],j[3*i+2]-j[3*a+2],r);for(let k=0;k<3;k++)pp[3*i+k]=pp[3*a+k]+r[k]}
     const t=(f*W+p*NB*2+2*i)*4;for(let k=0;k<4;k++)tx[t+k]=half(Q2[o+4*i+k]);for(let k=0;k<3;k++)tx[t+4+k]=half(pp[3*i+k])}}
   for(let i=0;i<NB;i++)for(let k=0;k<3;k++)tx[(R*W+p*NB*2+2*i)*4+k]=half(j[3*i+k]);
   const nv=lite?q.vf:q.v,X=at(Int16Array,q.X,nv*3),x=new Float32Array(nv*3);for(let i=0;i<x.length;i++)x[i]=X[i]/15000;
   geo.push({at:{position:new It.BufferAttribute(x,3),normal:new It.BufferAttribute(at(Int8Array,q.N,nv*3),3,true),uv:new It.BufferAttribute(at(Uint16Array,q.U,nv*2),2,true),j100:new It.BufferAttribute(at(Uint8Array,q.j,nv*3),3),w100:new It.BufferAttribute(at(Uint8Array,q.w,nv*3),3,true)},ix:new It.BufferAttribute(lite?at(Uint16Array,q.F,q.f):at(Uint16Array,q.I,q.i),1)});
   await new Promise(r=>setTimeout(r))}
  const bones=new It.DataTexture(tx,W,R+1,It.RGBAFormat,It.HalfFloatType);bones.needsUpdate=true;
  const pic=new It.Texture(im);pic.colorSpace=It.SRGBColorSpace;pic.flipY=false;pic.anisotropy=lite?1:4;pic.needsUpdate=true;
  D={M,geo,bones,pic,rest:R,np,who:h.p.map(p=>p.id)};build()}
 function build(){
  mat=new It.MeshBasicMaterial({map:D.pic,side:It.DoubleSide});mat.u={bones100:{value:D.bones},sun100:{value:new It.Vector3(-.42,.74,.52).normalize()},key100:{value:new It.Color(.62,.58,.52)},sky100:{value:new It.Color(.52,.54,.60)},rim100:{value:new It.Color(.10,.11,.14)}};
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,mat.u);
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
   uniform highp sampler2D bones100;uniform vec3 sun100,key100,sky100,rim100;attribute vec3 j100,w100;attribute vec4 pose100,tint100;varying vec4 vTint100;varying vec3 vLit100;
   vec3 spin100(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
   void bone100(float j,out vec4 q,out vec3 p){int x=int(pose100.w+.5)*${NB*2}+int(j+.5)*2;int a=int(pose100.x+.5),b=int(pose100.y+.5);vec4 m=texelFetch(bones100,ivec2(x,a),0),n=texelFetch(bones100,ivec2(x,b),0);q=normalize(mix(m,dot(m,n)<0.?-n:n,pose100.z));p=mix(texelFetch(bones100,ivec2(x+1,a),0).xyz,texelFetch(bones100,ivec2(x+1,b),0).xyz,pose100.z);}`)
   .replace('#include <begin_vertex>',`vec3 transformed=vec3(0.),n100=vec3(0.);{vec4 q;vec3 p;for(int k=0;k<3;k++){float w=w100[k];if(w<.01)continue;bone100(j100[k],q,p);vec3 r=texelFetch(bones100,ivec2(int(pose100.w+.5)*${NB*2}+int(j100[k]+.5)*2,${D.rest}),0).xyz;transformed+=w*(p+spin100(q,position-r));n100+=w*spin100(q,normal);}}
   {vec3 n=normalize(mat3(instanceMatrix)*n100),e=normalize(cameraPosition-(instanceMatrix*vec4(transformed,1.)).xyz);float d=dot(n,sun100);vec3 c=normalize(vec3(-instanceMatrix[3].x,5.,-instanceMatrix[3].z));vLit100=(sky100*(.86+.22*n.y)+key100*smoothstep(-.25,1.,d)*1.05+key100*.62*max(0.,dot(n,c))+rim100*pow(1.-abs(dot(n,e)),3.)*(.6+.4*n.y)*3.)*tint100.a;vTint100=tint100;}`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vTint100;varying vec3 vLit100;').replace('#include <map_fragment>',`{vec3 c=texture2D(map,vMapUv).rgb;c+=.09*sqrt(max(c,vec3(0.)))*(1.-smoothstep(.02,.22,dot(c,vec3(.34))));float m=texture2D(map,vec2(vMapUv.x*.5,.6666667+vMapUv.y*.5)).r;c*=mix(vec3(1.),vTint100.rgb*1.72,smoothstep(.25,.75,m));diffuseColor.rgb=min(c,vec3(.72))*vLit100*(gl_FrontFacing?1.:.45);}`)};
  mat.customProgramCacheKey=()=>'crowd100';root=new It.Group();root.name='Study 100 • crowd'}
 // ---- who stands where ----
 const DYE=[0xb5322e,0x27527f,0xd29a34,0x356f50,0x8b8f98,0xe4dfd2,0x24262d,0x5e4079,0xc2633a,0x3f8199,0x94294f,0x4f5a45,0x17324f,0xcfc4a8].map(h=>{const c=new It.Color(h);return[c.r,c.g,c.b]});
 // daylight, evening and hall light, as on the stage itself: sky, key, strength
 const LIGHT=[[[.60,.60,.66],[.72,.66,.58],1],[[.50,.54,.66],[.66,.62,.56],.96],[[.62,.58,.58],[.78,.66,.52],1],[[.42,.44,.62],[.56,.54,.60],.86],[[.36,.34,.56],[.62,.50,.66],.74],[[.52,.50,.62],[.62,.56,.58],.92],[[.44,.42,.48],[.72,.64,.54],.84],[[.54,.57,.64],[.66,.62,.54],.96],[[.54,.56,.66],[.68,.62,.56],.96],[[.62,.60,.60],[.76,.68,.54],1]];
 const CALM=['wait','fold','talk','wait2','clap','film','fold','wait','talk2','clap2'],LOUD=['pump','up','wave','woo','lean','both','jump','fists','pump','up','both','clap'],WILD=['jump','up','both','pump','jump','up','both','wave'],OUCH=['ohno','ohno','shrug','laugh'];
 function cast(f,e,seat){let s=9173+e*101;const r=()=>(s=s*16807%2147483647)/2147483647,S=[];for(let i=0;i<f.length;i++){const a=f[i],near=S.map(b=>[Math.hypot(b.W.x-a.x,b.W.z-a.z)+Math.abs(b.W.y-a.y),b]).filter(x=>x[0]<3.4),score=Array.from({length:D.np},(_,p)=>[r()*1.1+Math.min(4,...near.filter(x=>x[1].p===p).map(x=>x[0])),p]).sort((a,b)=>b[0]-a[0]),p=score[0][1];let c=Math.floor(r()*DYE.length);for(let k=0;k<5&&near.some(x=>x[0]<1.7&&x[1].c===c);k++)c=Math.floor(r()*DYE.length);
   S.push({W:a,p,c,r,sit:seat(a),k:.95+.09*r(),flip:r()<.5?-1:1,calm:CALM[Math.floor(r()*CALM.length)],m:null,t:0,from:0,mix:1,due:-1,next:0,ph:r()*9,sh:.90+.14*r()})}return S}
 const row=(c,t)=>{const m=D.M[c.m];let x=t*15;if(m.l)x%=m.n;else x=Math.min(x,m.n-1);const a=Math.floor(x),b=m.l?(a+1)%m.n:Math.min(a+1,m.n-1);return[m.s+a,m.s+b,x-a]};
 function go(c,name,T){if(c.m){const[a,b,k]=row(c,T-c.t);c.from=k<.5?a:b;c.mix=0}c.m=name;c.t=T;const m=D.M[name];if(m.l)c.t-=c.ph;c.end=T+(m.l?2.2+c.r()*1.6:m.d-.15)}
 const calm=(c,T)=>{go(c,c.sit?'sit_'+(D.M['sit_'+c.calm]?c.calm:'wait'):c.calm,T);c.end=T+5+c.r()*9;c.hot=0},pick=(c,l)=>l[Math.floor(c.r()*l.length)];
 const O=new Float32Array(16);let cap=0,mesh=[];
 function room(S){const n=new Uint16Array(D.np);for(const c of S)n[c.p]++;for(let p=0;p<D.np;p++){let m=mesh[p];if(m&&m.cap100>=n[p])continue;if(m){root.remove(m);m.geometry.dispose();m.dispose()}const g=new It.BufferGeometry(),k=Math.max(4,n[p]);for(const a in D.geo[p].at)g.setAttribute(a,D.geo[p].at[a]);g.setIndex(D.geo[p].ix);for(const a of['pose100','tint100']){const q=new It.InstancedBufferAttribute(new Float32Array(k*4),4);q.setUsage(It.DynamicDrawUsage);g.setAttribute(a,q)}
   m=mesh[p]=new It.InstancedMesh(g,mat,k);m.cap100=k;m.name='Crowd • '+D.who[p];m.frustumCulled=false;m.instanceMatrix.setUsage(It.DynamicDrawUsage);root.add(m)}}
 // ---- each picture ----
 function wrap(old,f,e,l,A,n){let S=null,last=null,top=0;return(time,exc,cam)=>{
   if(!D){l.visible=true;if(cam)load();return old(time,exc,cam)}
   l.visible=false;if(!S){S=cast(f,e,a=>e===6&&Math.abs(a.z)<9.1&&Math.abs(a.x)<11);room(S)}
   if(root.parent!==A||on!==S){A.add(root);on=S;room(S);last=null;const q=LIGHT[e]||LIGHT[0];mat.u.sky100.value.setRGB(...q[0]);mat.u.key100.value.setRGB(...q[1]);mat.u.k=q[2]}
   if(last===null||time<last||time-last>1.5){for(const c of S){c.m=null;calm(c,time-c.r()*4);c.mix=1;c.due=-1}top=0;last=time}
   const dt=time-last,env=typeof env67==='object'?env67:null;last=time;top=Math.max(0,top-dt*.55);
   // a hit that is clearly bigger than what they have just seen gets them going, the nearest first
   if(exc>top+.16){const big=exc>.72,px=((n[0]?.x||0)+(n[1]?.x||0))*.5,pz=((n[0]?.z||0)+(n[1]?.z||0))*.5;for(const c of S)if(c.r()<.25+exc*.85){c.due=time+.06+c.r()*.38+.012*Math.hypot(c.W.x-px,c.W.z-pz);c.how=big?c.r()<.24?OUCH:WILD:c.r()<.12?OUCH:LOUD;c.hot=big?2:1}}
   top=Math.max(top,exc);view74.from(cam);const count=new Uint16Array(D.np),px=((n[0]?.x||0)+(n[1]?.x||0))*.5,pz=((n[0]?.z||0)+(n[1]?.z||0))*.5,slow=B7.matches;
   for(const c of S){
    if(c.due>=0&&time>=c.due){c.due=-1;if(!(c.sit&&c.r()<.35))go(c,pick(c,slow?CALM:c.how),time);else go(c,'sit_'+pick(c,['clap','fists','clap2']),time)}
    else if(time>=c.end){if(c.hot>0&&!slow){c.hot--;go(c,c.sit?'sit_'+pick(c,['clap','fists','clap2']):pick(c,['clap','pump','fists','clap2','woo']),time)}else calm(c,time)}
    c.mix=Math.min(1,c.mix+dt/.28);
    const W=c.W;if(!view74.fan(W))continue;let{x,y,z}=W;const q=env?.fan(W,time);if(cam&&Math.hypot(x-cam.position.x,z-cam.position.z)<2.8&&cam.position.y<y+3)continue;if(q){x+=q.x;z+=q.z;y+=q.up*.55}
    const m=mesh[c.p],i=count[c.p]++,a=W.a+.65*Math.sin(Math.atan2(px-x,pz-z)-W.a),k=(.72+.28*W.k)*c.k,C=Math.cos(a)*k,s=Math.sin(a)*k,M=m.instanceMatrix.array,o=i*16,fl=c.flip,[ra,rb,rk]=row(c,time-c.t),pa=m.geometry.attributes.pose100.array,ta=m.geometry.attributes.tint100.array,d=DYE[c.c];
    M[o]=C*fl;M[o+1]=0;M[o+2]=-s*fl;M[o+3]=0;M[o+4]=0;M[o+5]=k;M[o+6]=0;M[o+7]=0;M[o+8]=s;M[o+9]=0;M[o+10]=C;M[o+11]=0;M[o+12]=x;M[o+13]=y;M[o+14]=z;M[o+15]=1;
    if(c.mix<1){const u=c.mix*c.mix*(3-2*c.mix);pa[4*i]=c.from;pa[4*i+1]=rk<.5?ra:rb;pa[4*i+2]=u}else{pa[4*i]=ra;pa[4*i+1]=rb;pa[4*i+2]=rk}pa[4*i+3]=c.p;
    ta[4*i]=d[0];ta[4*i+1]=d[1];ta[4*i+2]=d[2];ta[4*i+3]=c.sh*mat.u.k}
   for(let p=0;p<D.np;p++){const m=mesh[p],c=count[p];m.count=c;m.visible=c>0;if(!c)continue;for(const a of[m.instanceMatrix,m.geometry.attributes.pose100,m.geometry.attributes.tint100]){a.clearUpdateRanges();a.addUpdateRange(0,c*a.itemSize);a.needsUpdate=true}}}}
 return{load,wrap,get ready(){return!!D},get data(){return D},get cast(){return on}}
})();
