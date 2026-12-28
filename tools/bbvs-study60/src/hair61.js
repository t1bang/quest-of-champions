// ---- Study 61. Hair rebuilt along the original strand paths: plaits, rope locs, ringlets and coils ----
const hair61=(()=>{
 const H=x=>{x=Math.sin(x*127.1+11.7)*43758.5453;return x-Math.floor(x)},clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const len=v=>Math.hypot(v[0],v[1],v[2]),nrm=v=>{const l=len(v)||1;return[v[0]/l,v[1]/l,v[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const NAMES=['position','normal','pigment','props','guide','d0','d1','d2','d3'],W=[3,3,3,4,3,3,3,3,3];
 // Read a part back as strands: centre line, radius, colour, morphs.
 function read(part){
  const A=part.attributes,n=A.position[0].length/3,p=[...Array(n).keys()],f=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i},ix=part.ix;
  for(let i=0;i<ix.length;i+=3){p[f(ix[i])]=f(ix[i+1]);p[f(ix[i+1])]=f(ix[i+2])}
  const isle=new Map();for(let i=0;i<n;i++){const r=f(i);if(!isle.has(r))isle.set(r,[]);isle.get(r).push(i)}
  const out=[],rest=new Set();
  for(const v of isle.values()){
   const g=A.guide[0],pr=A.props[0];let S=1;while(S<v.length&&Math.abs(g[v[S]*3]-g[v[0]*3])<2)S++;
   let ok=pr[v[0]*4]===5&&S>=4&&S<=16&&v.length%S===0&&v.length/S>=4&&v[v.length-1]-v[0]===v.length-1;
   const rings=[];
   if(ok)for(let k=0;k<v.length;k+=S){
    const r={c:[0,0,0],t:g[v[k]*3]/4000,q:[0,0,0],m:[0,1,2,3].map(()=>[0,0,0]),r:0};
    for(let j=0;j<S;j++){const i=v[k+j];for(let a=0;a<3;a++){r.c[a]+=A.position[0][i*3+a]/S;r.q[a]+=A.pigment[0][i*3+a]/S;for(let m=0;m<4;m++)if(A['d'+m])r.m[m][a]+=A['d'+m][0][i*3+a]/S}}
    for(let j=0;j<S;j++){const i=v[k+j];r.r+=Math.hypot(...[0,1,2].map(a=>A.position[0][i*3+a]-r.c[a]))/S}
    rings.push(r);
   }
   if(ok)for(let k=1;k<rings.length;k++)if(rings[k].t<rings[k-1].t-.001)ok=false;
   if(ok){let L=0;rings[0].s=0;for(let k=1;k<rings.length;k++)rings[k].s=L+=len(rings[k].c.map((x,a)=>x-rings[k-1].c[a]));out.push({rings,L,R:Math.max(...rings.map(r=>r.r)),props:[...pr.slice(v[0]*4,v[0]*4+4)],v})}
   else v.forEach(i=>rest.add(i));
  }
  return {out,rest};
 }
 function at(st,s){const o=base(st,s),f=st.flow;if(!f)return o;const u=clamp(s/(st.L||1),0,1);
  // Lift the bundle off the head and sweep it back, more toward the tips. Strands that frame the face stay put.
  const root=st.rings[0].c,face=clamp((o.c[2]-.15)/.45,0,1)*clamp((.75-o.c[1])/.4,0,1),k=Math.pow(u,1.15)*(1-.85*face),r=Math.hypot(o.c[0],o.c[2]+.25)||1,L=Math.min(1,st.L/2.2),j=.7+.6*H(st.id*3.7);
  o.c=[o.c[0]+o.c[0]/r*f[0]*L*Math.sqrt(u)*(1-.6*face)*j,o.c[1]+f[2]*L*k*j*(1-.35*u),o.c[2]-f[1]*L*k*j+(o.c[2]+.25)/r*f[0]*.5*L*Math.sqrt(u)*(1-.8*face)];if(f[3])o.c[1]+=f[3]*Math.sin(Math.PI*Math.min(1,u*1.35))*(1-.55*u);return o}
 function base(st,s){
  const R=st.rings;let k=1;while(k<R.length-1&&R[k].s<s)k++;const a=R[k-1],b=R[k],u=clamp((s-a.s)/((b.s-a.s)||1),0,1);
  // Catmull-Rom centre line keeps the long curves smooth at the higher ring count.
  const z=R[Math.max(0,k-2)].c,y=R[Math.min(R.length-1,k+1)].c,mix=(p,q)=>p.map((x,i)=>x+(q[i]-x)*u);
  const c=a.c.map((p1,i)=>{const p0=z[i],p2=b.c[i],p3=y[i];return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u*u*u)});
  return {c,r:a.r+(b.r-a.r)*u,t:a.t+(b.t-a.t)*u,q:mix(a.q,b.q),m:a.m.map((m,i)=>mix(m,b.m[i]))};
 }
 class Mesh{
  constructor(){this.a=NAMES.map(()=>[]);this.ix=[]}
  get n(){return this.a[0].length/3}
  // path: list of {c,r,t,q,m}; bump(theta,s,k) scales the radius.
  tube(path,sides,props,bump,flat=1){
   const base=this.n,N=path.length;let T=nrm(path[1].c.map((x,i)=>x-path[0].c[i])),u=nrm(cross(T,Math.abs(T[1])>.9?[1,0,0]:[0,1,0]));
   for(let k=0;k<N;k++){
    const p=path[k],a=path[Math.max(0,k-1)].c,b=path[Math.min(N-1,k+1)].c;T=nrm(b.map((x,i)=>x-a[i]));
    const w=nrm(cross(T,u));u=nrm(cross(w,T));
    for(let j=0;j<sides;j++){
     const h=j/sides*2*Math.PI,C=Math.cos(h),S=Math.sin(h),r=p.r*(bump?bump(h,p.t,k/(N-1)):1),d=[0,1,2].map(i=>u[i]*C+w[i]*S*flat);
     this.a[0].push(...p.c.map((x,i)=>x+d[i]*r));const nn=nrm([0,1,2].map(i=>u[i]*C*flat+w[i]*S));this.a[1].push(...nn.map(x=>Math.round(x*126)));
     this.a[2].push(...p.q.map(x=>clamp(Math.round(x),0,255)));this.a[3].push(...props);
     this.a[4].push(Math.round(clamp(p.t,-8,8)*4000),Math.round(C*4000),Math.round(S*4000));p.m.forEach((m,i)=>this.a[5+i].push(...m.map(Math.round)));
    }
    if(k)for(let j=0;j<sides;j++){const a=base+(k-1)*sides+j,b=base+(k-1)*sides+(j+1)%sides;this.ix.push(a,b,a+sides,b,b+sides,a+sides)}
   }
   for(let j=1;j<sides-1;j++){this.ix.push(base,base+j+1,base+j);const e=base+(N-1)*sides;this.ix.push(e,e+j,e+j+1)}
  }
  copy(part,keep){
   const map=new Map(),A=part.attributes;
   for(const i of keep){map.set(i,this.n);NAMES.forEach((name,k)=>{for(let j=0;j<W[k];j++)this.a[k].push(A[name]?A[name][0][i*W[k]+j]:0)})}
   for(let i=0;i<part.ix.length;i+=3)if(map.has(part.ix[i]))this.ix.push(map.get(part.ix[i]),map.get(part.ix[i+1]),map.get(part.ix[i+2]));
  }
  part(){
   const types=[Float32Array,Int8Array,Uint8Array,Uint8Array,Int16Array,Int16Array,Int16Array,Int16Array,Int16Array],attributes={};
   NAMES.forEach((n,k)=>attributes[n]=[types[k].from(this.a[k]),W[k],k===1||k===2]);
   return {attributes,ix:(this.n>65535?Uint32Array:Uint16Array).from(this.ix),k:3};
  }
 }
 var blend=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
 const pulled=s=>{const t=s.rings[s.rings.length-1].c;return s.L>1.1&&s.L<2.7&&t[1]>.25&&t[2]<-.2};
 // Close bald gaps in tied hair: slip a new row between any two neighbours that sit too far apart.
 function fill(list){
  for(let pass=0;pass<2;pass++){
   const S=list.filter(s=>pulled(s)&&s.R>.05).map(s=>{const p=at(s,s.L*.45).c;return{s,p}}),add=[];
   S.forEach((A,i)=>{let near=S.map((B,j)=>({B,j,d:Math.hypot(...A.p.map((x,k)=>x-B.p[k]))})).filter(q=>q.j!==i).sort((x,y)=>x.d-y.d).slice(0,5);
    for(const {B,j,d} of near){if(j<i||d<A.s.R*2.3||d>.62)continue;
     const N=14,rings=[],mid=A.p.map((x,k)=>(x+B.p[k])/2);if([...S,...add].some(q=>q!==A&&q!==B&&Math.hypot(...q.p.map((x,k)=>x-mid[k]))<A.s.R*1.25))continue;
     for(let k=0;k<=N;k++){const u=k/N,a=at(A.s,u*A.s.L),b=at(B.s,u*B.s.L),c=blend(a.c,b.c,.5),o=[0,.25,-.05],l=len(c.map((x,q)=>x-o[q])),w=(len(a.c.map((x,q)=>x-o[q]))+len(b.c.map((x,q)=>x-o[q])))/2;
      rings.push({c:c.map((x,q)=>o[q]+(x-o[q])*w/l),r:(a.r+b.r)/2,q:blend(a.q,b.q,.5),m:a.m.map((m,i)=>blend(m,b.m[i],.5))})}
     let L=0;rings.forEach((r,k)=>{r.s=k?L+=len(r.c.map((x,q)=>x-rings[k-1].c[q])):0;r.t=r.s});
     const s={rings,L,R:A.s.R,props:A.s.props,v:[]};add.push({s,p:mid});
    }});
   list.push(...add.map(a=>a.s));
  }
 }
 function rebuild(parts,id,o){
  const w=o.w,long=parts.find(p=>p.k===3),mesh=new Mesh(),st=o.st&&o.st.slice(0,3).map(x=>x*255),mob=typeof compact55!=='undefined'&&compact55;
  if(w===undefined||(!long&&w!==3))return parts;
  const {out,rest}=long?read(long):{out:[],rest:new Set()};if(long)mesh.copy(long,rest);
  const strands=out.filter(s=>s.L>1.05||w!==3);if(o.tie)fill(strands);const dye=o.hc&&o.hc.map(x=>x*255);let strandL=9;
  const tint=(q,u,seed)=>{let c=dye?blend(dye.map(x=>x*(.72+.5*H(seed+3))),q,.15):q;if(!st||w!==2&&o.flow&&strandL<1.9)return c;
   if(w===2)return H(seed)<o.st[3]?blend(c,st,.92):c;
   return H(seed)<.3+o.st[3]*.8?blend(c,st,clamp((u-.25)*1.6,0,1)*(.45+.5*H(seed+1))):c};
  const S01=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  // Combed-back hair: broad flat ribbons hugging the scalp, meeting at the tie.
  const flat=(s,n)=>{
   const L=s.L,N=mob?9:16,path=[];for(let k=0;k<=N;k++){const u=k/N,p=at(s,u*L),q=nrm([p.c[0],p.c[1]-.25,p.c[2]+.05]);path.push({...p,c:p.c.map((x,i)=>x-q[i]*(.045-.02*Math.sin(Math.PI*u))),r:s.R*(1.25-.35*u)*(.72+.28*S01(0,.12,u)),t:u*L,q:tint(p.q,0,n).map(x=>x*(.84+.3*H(n*3.1)))})}
   mesh.tube(path,8,s.props,(a,t)=>1+.10*Math.sin(3*a+n),.62);
  };
  // Drawn locks: thick clumps that wave or curl and end in a point.
  const locks=(s,n)=>{
   const L=s.L,[amp,turn,thick,count]=o.clump,C=mob?Math.min(2,count):count;
   for(let h=0;h<C;h++){
    const seed=n*4.7+h*19,len=L*(h?.80+.24*H(seed+1):1),N=clamp(Math.round(len/(mob?.15:turn<.5?.13:.095)),9,58),path=[],ph=H(seed)*6.28,dir=H(seed+2)>.5?1:-1,rate=turn*(.85+.35*H(seed+4)),shade=.80+.42*H(seed+6),oa=h*2.4+n;
    let u0=[1,0,0];
    for(let k=0;k<=N;k++){const u=k/N,l=u*len,p=at(s,l),q=at(s,Math.min(L,l+.05)),b=at(s,Math.max(0,l-.05)),T=nrm(q.c.map((x,i)=>x-b.c[i])),v=nrm(cross(T,u0));u0=nrm(cross(v,T));
     const a=ph+dir*l*rate*6.283,A=amp*S01(0,.3,u)*(.75+.5*H(seed+3))*(1-.25*u),off=h?s.R*(.75+.9*u):0;
     path.push({...p,c:p.c.map((x,i)=>x+(u0[i]*Math.cos(a)+v[i]*Math.sin(a))*A+(u0[i]*Math.cos(oa)+v[i]*Math.sin(oa))*off),r:s.R*thick*(h?.74:1)*(.70+.30*S01(0,.2,u))*Math.max(.05,Math.pow(1-u*u*u,.8)),t:l,q:tint(p.q,u,seed).map(x=>x*shade)})}
    mesh.tube(path,mob?5:7,s.props,(a,t)=>1+.10*Math.sin(3*a+t*2),.66);
   }
  };
  // A gathered puff: curls wrapped over a ball.
  if(o.bun&&strands.length){
   const [bx,by,bz,BR,num]=o.bun,src=strands[0],m=[0,1,2,3].map(()=>[0,0,0]),q0=src.rings[0].q,lat=[];
   for(let k=0;k<=10;k++){const a=k/10*Math.PI;lat.push({c:[bx,by-BR*.8*Math.cos(a),bz],r:Math.max(.02,BR*.82*Math.sin(a)),t:k*.1,q:tint(q0,0,1).map(x=>x*.62),m})}
   mesh.tube(lat,12,src.props);
   for(let n=0;n<(mob?num*.6|0:num);n++){const path=[],f=n*2.39996,h0=1-2*(n+.5)/num,tw=(H(n)>.5?1:-1)*(.7+.6*H(n+2)),sh=.82+.38*H(n+5);
    for(let k=0;k<=16;k++){const u=k/16,th=Math.acos(clamp(h0,-1,1))+(u-.5)*1.1,az=f+tw*u,w2=Math.sin(u*11+n)*.05,rr=BR*(.93+.12*Math.sin(Math.PI*u)+.05*H(n+7));
     path.push({c:[bx+rr*Math.sin(th+w2)*Math.cos(az+w2),by+rr*Math.cos(th+w2)*.92,bz+rr*Math.sin(th+w2)*Math.sin(az+w2)],r:BR*.21*Math.max(.12,Math.sin(Math.PI*clamp(u*.92+.06,0,1))),t:u*BR*2,q:tint(q0,u*.5,n).map(x=>x*sh),m})}
    mesh.tube(path,6,src.props,(a,t)=>1+.10*Math.sin(3*a+t*3),.7)}
  }
  strands.forEach((s,n)=>{
   // Hair pulled into a tie lies flat on the head. Only the loose tail gets swept.
   const swept=o.tie&&pulled(s),frame=o.tie&&s.L<2.9&&s.rings[0].c[2]>.1;
   s.id=n;s.flow=swept||frame?0:o.flow;strandL=s.L;
   if(swept&&(w===0||w===3)){flat(s,n);return}
   if(o.clump){locks(s,n);return}
   const L=s.L,R=s.R,many=strands.length;
   if(w===2){
    // Three-strand plait. Alternate lobes swell left and right, the shader draws the crossings.
    const twin=R>.075&&many<48&&!mob?2:1;
    for(let h=0;h<twin;h++){
     const seed=n*7.3+h*31,step=.052,N=clamp(Math.round(L/step),6,110),path=[],r0=R*(twin>1?.62:.96),ph=H(seed)*6;
     for(let k=0;k<=N;k++){const u=k/N,p=at(s,u*L),off=twin>1?R*.62:0,g=[Math.cos(ph+u*1.4),.25*Math.sin(u*5+ph),Math.sin(ph+u*1.4)],e=h?-1:1;
      path.push({...p,c:p.c.map((x,i)=>x+g[i]*off*e),r:clamp(p.r/R,.35,1)*r0*(u>.96?.55:1),t:u*L,q:tint(p.q,u,seed)})}
     const P=r0*2.1;mesh.tube(path,8,s.props,(a,t)=>{const side=Math.cos(a)>0?0:.5;return .80+.34*Math.abs(Math.sin(Math.PI*(t/P+side)))*Math.abs(Math.cos(a))},.82);
    }
   }else if(w===1){
    const twin=R>.07&&many<60&&!mob?2:1;
    for(let h=0;h<twin;h++){
     const seed=n*5.1+h*17,step=.075,N=clamp(Math.round(L/step),5,64),path=[],r0=R*(twin>1?.58:.9),ph=H(seed)*6.28;
     for(let k=0;k<=N;k++){const u=k/N,p=at(s,u*L*(h?.94-.12*H(seed+2):1)),off=(twin>1?R*.66:0)+.05*u*(H(seed+5)),g=[Math.cos(ph+u*2.2),.3*Math.sin(u*4+ph),Math.sin(ph+u*2.2)],e=h?-1:1;
      path.push({...p,c:p.c.map((x,i)=>x+g[i]*off*e),r:clamp(p.r/R,.5,1)*r0*(k===N?.45:1)*(1+.08*Math.sin(u*L*13+seed)+.05*Math.sin(u*L*31+seed*3)),t:u*L,q:tint(p.q,u,seed)})}
     mesh.tube(path,7,s.props,(a,t)=>1+.10*Math.sin(2*a+t*15+seed));
    }
   }else if(w===3){
    // Ringlets: springs wound round the old strand.
    // A soft dark core fills the gaps between them.
    {const N=clamp(Math.round(L/.16),5,30),path=[];for(let k=0;k<=N;k++){const u=k/N,p=at(s,u*L);path.push({...p,r:p.r*(o.core||1.0)*(1-.55*u*u),t:u*L,q:tint(p.q,0,n).map(x=>x*(o.hc&&o.hc[0]>.5?.86:.62))})}mesh.tube(path,8,s.props,(a,t)=>1+.13*Math.sin(2*a+t*9)+.10*Math.sin(3*a-t*17))}
    const twist=many>60||mob?1:many>46?2:3;
    for(let h=0;h<twist;h++){
     const seed=n*9.7+h*41,turn=.50+.22*H(seed),N=clamp(Math.round(L/turn*8),10,150),path=[],ph=H(seed)*6.28+h*2.1,dir=H(seed+1)>.5?1:-1;let T,u0=[1,0,0];
     for(let k=0;k<=N;k++){
      const u=k/N,p=at(s,u*L),q=at(s,Math.min(L,u*L+.05)),b=at(s,Math.max(0,u*L-.05));T=nrm(q.c.map((x,i)=>x-b.c[i]));const v=nrm(cross(T,u0));u0=nrm(cross(v,T));
      const a=ph+dir*u*L/turn*2*Math.PI,rr=(.34*R+.040)*clamp(u*5,.15,1)*(1+.12*Math.sin(u*9+seed)),off=(h-1)*R*.9,sp=h*2.1+u;
      path.push({...p,c:p.c.map((x,i)=>x+(u0[i]*Math.cos(a)+v[i]*Math.sin(a))*rr+(v[i]*Math.cos(sp)+u0[i]*Math.sin(sp))*off*(.3+u)),r:(.040+.016*H(seed+4))*(1-.45*u)*(k===N?.3:1),t:u*L,q:tint(p.q,u,seed)});
     }
     mesh.tube(path,mob?4:5,s.props);
    }
   }else{
    // Waves: a flat main lock plus two fine ones that leave the bundle at the ends.
    const extra=(many>66||mob?1:2)+(o.fill>1.8&&!mob?2:0);
    for(let h=0;h<=extra;h++){
     const seed=n*3.3+h*23,N=clamp(Math.round(L/.11),6,44),path=[],ph=H(seed)*6.28;
     for(let k=0;k<=N;k++){const u=k/N,p=at(s,u*L),spread=h?R*(.7+1.3*u*H(seed+2))*(o.fill||1):0,wav=.035*Math.sin(u*L*4.5+ph)*u;
      path.push({...p,c:[p.c[0]+Math.cos(ph)*spread+wav,p.c[1]+Math.sin(ph*1.7)*spread*.5,p.c[2]+Math.sin(ph)*spread-wav],r:p.r*(h?(o.fill?.62:.42):.92)*(1-.75*u*u*u),t:p.t,q:tint(p.q.map(x=>x*(h?1.12:1)),u,seed)})}
     mesh.tube(path,h?5:8,s.props,h?null:(a,t)=>1+.09*Math.sin(3*a+t*2.5),h?1:.72);
    }
   }
  });
  if(w===3&&(!strands.length||o.afro))crop(parts,mesh,o,out,mob);
  const next=parts.filter(p=>p!==long);if(mesh.n)next.push(mesh.part());return next;
 }
 // Cropped hair: scatter small springs over the dense part of the cap.
 function crop(parts,mesh,o,out,mob){
  const blond=(x,y,z)=>z+.55*y+.10*Math.sin(x*9)>.86;
  const cap=o.afro?parts.find(p=>p.k===3):parts.find(p=>p.k===0);if(!cap)return;const A=cap.attributes,P=A.position[0],Q=A.pigment[0],pr=A.props[0],N=A.normal[0],n=P.length/3,pts=[];
  const chunky=out.length?Math.max(...out.map(s=>s.L)):.2,gap=(o.afro?.135:chunky>.36?.112:chunky>.24?.092:.080)*(mob?1.3:1),order=[...Array(n).keys()].filter(i=>pr[i*4]===5).sort((a,b)=>H(a)-H(b));
  if(o.front)for(let i=0,V=mesh.a[0],C=mesh.a[2];i<mesh.n;i++)if(blond(V[i*3],V[i*3+1],V[i*3+2]))for(let j=0;j<3;j++)C[i*3+j]=Math.round(o.front[j]*255*.72);
  if(o.front)for(let i=0;i<n;i++)if(blond(P[i*3],P[i*3+1],P[i*3+2]))for(let j=0;j<3;j++)Q[i*3+j]=o.front[j]*255*.55;
  if(o.afro)order.push(...[...Array(cap.ix.length/3|0).keys()].map(i=>-1-i).sort((a,b)=>H(a)-H(b)));
  const top=out.length?Math.min(...out.map(s=>s.rings[0].c[1])):.6;
  for(let i of order){
   let c;if(i<0){const f=(-1-i)*3,v=[cap.ix[f],cap.ix[f+1],cap.ix[f+2]],a=H(i),b=H(i+.5)*(1-a);i=v[0];if(pr[i*4]!==5)continue;c=[0,1,2].map(j=>P[v[0]*3+j]*(1-a-b)+P[v[1]*3+j]*a+P[v[2]*3+j]*b)}else c=[P[i*3],P[i*3+1],P[i*3+2]];const l=(Q[i*3]+Q[i*3+1]+Q[i*3+2])/3;if(!o.afro&&(c[1]<Math.max(o.low?.36:.44,o.low?.3:top-.02)&&c[2]>-.2||c[1]<(o.low??.5)&&c[2]<=-.2))continue;if(!o.st&&!o.afro&&l>95)continue;
   if(pts.some(q=>Math.hypot(q.c[0]-c[0],q.c[1]-c[1],q.c[2]-c[2])<gap*.82))continue;pts.push({c,i});if(pts.length>(mob?220:o.afro?900:380))break;
  }
  for(const {c,i} of pts){
   const nn=nrm([N[i*3],N[i*3+1],N[i*3+2]]),u=nrm(cross(nn,[.3,.2,1])),v=cross(nn,u),K=o.afro?7:8,seed=i*1.7+c[0]*31,path=[],R=gap*(o.afro?.32+.10*H(seed):.20+.10*H(seed)),dir=H(seed+3)>.5?1:-1;
   let q=[Q[i*3],Q[i*3+1],Q[i*3+2]].map(x=>x*.9+10);if(o.st){const s=c[0]*.55+c[2]*.12+c[1]*.35,m=Math.abs(((s*2.6+9)%1)-.5);if(m<.16*o.st[3])q=o.st.slice(0,3).map(x=>x*255*(.8+.4*H(seed)));else q=[30,17,19]}
   if(o.hc)q=o.hc.map(x=>x*255*(.7+.5*H(seed)));
   if(o.front&&blond(...c))q=o.front.map(x=>x*255*(.8+.25*H(seed)));
   for(let k=0;k<=K;k++){const a=k/K*(o.afro?5.6:4.4)*dir+seed,r=R*(1-.35*k/K),h=gap*(o.afro?.02+.50*k/K:.02+(.62+.5*H(seed+9))*k/K);path.push({c:c.map((x,j)=>x+nn[j]*h+(u[j]*Math.cos(a)+v[j]*Math.sin(a))*r),r:gap*(o.afro?.27*(k===K?.5:1):.40*(1-.55*(k/K)**2)),t:k/K*.4,q,m:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]]})}
   mesh.tube(path,5,[5,1,3,0]);
  }
 }
 const paint=`
 if(lock&&weave61.x>-.5){
  // Hair in three clean values with a drawn highlight band; weave comes from the strand coordinates.
  float W=weave61.x,t=thread.x,a=atan(thread.z,thread.y+.00001),strand=floor(kind.z+.5)==3.?1.:0.;
  float lumB=dot(color,vec3(.33));
  vec3 base=mix(color,vec3(lumB)*vec3(1.32,.94,.78),(1.-band(.17,.24,lumB))*(1.-band(.085,.125,max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b))))*.85)*1.06;
  // The head is lit as one round mass first; single strands only break up the edge of each shape.
  vec3 hn=normalize(normalMatrix*normalize(local*vec3(1.,.92,1.)-vec3(0.,.06,-.04)));vec3 key73=normalize(vec3(-.42,.68,.60));
  float L=mix(dot(n,key73),dot(hn,key73)*1.08+.10*dot(n,key73),strand>.5?.60:.35);
  float far=clamp(length(fwidth(local))*30.,0.,1.);
  float cap=1.-strand;
  if(cap<.5||sty<1.5){
   float ink=0.,gl=0.;
   if(strand>.5&&W>1.5&&W<2.5){
    float P=.16,C=cos(a),side=C>0.?0.:.5,q=fract(t/P+side+abs(C)*.62);
    ink=max(1.-edge61(.13,q),1.-edge61(.10,1.-q));ink=max(ink,(1.-edge61(.10,abs(C)))*.8);
    L+=.34*sin(q*3.1416)-.20;gl=edge61(.55,sin(q*3.1416)*.62+n.y*.35-n.x*.18);
   }else if(strand>.5&&W>.5&&W<1.5){
    float q=fract(t*7.5+a/6.2832+.30*sin(t*9.));
    ink=.42*(1.-edge61(.13,q))*(1.-.6*far);L+=.16*sin(q*3.1416)-.07;gl=edge61(.60,sin(q*3.1416)*.4+n.y*.42-n.x*.22);
   }else if(strand>.5&&W<.5){
    float s=sin(a*6.+2.*sin(t*3.)+t*1.3),s2=sin(a*13.-t*2.);
    ink=.5*edge61(.70,s)*(1.-far);L+=.12*s2;float sh=n.y*.60-n.x*.32+n.z*.42;gl=edge61(.74,sh+.09*s2+.05*sin(t*5.))*(1.-ink);
   }else if(strand>.5){gl=edge61(.74,n.y*.6-n.x*.35+n.z*.42+.10*sin(t*9.));L+=.10;float cs=sin(a*5.+1.6*sin(t*6.)+t*4.);ink=.5*edge61(.70,cs)*(1.-far);L+=.10*sin(a*9.+t*7.);}
   if(cap>.5){
    // Scalp under long hair: dark roots with parted rows, blended into a drawn hairline.
    if(weave61.w>1.5){
     // cropped under a hat: combed straight down, no parting
     float az9=atan(local.x,-local.z+.0001),fn9=noise61(az9*46.+1.7*noise61(local.y*6.+az9*3.)+40.)*.62+noise61(az9*103.+local.y*4.+90.)*.38;
     ink=.42*edge61(.60,fn9)*(1.-far);L-=.02+.10*fn9;
    }else{float rows=sin(atan(local.x,local.y+.25)*34.);ink=(W>.5?.55:.18)*edge61(.55,rows);L-=.1;}if(weave61.z>.5)base=hairInk61*.8;
   }
   vec3 dk=base*vec3(.34,.29,.38),md=base,hi=mix(base*1.5+vec3(.035,.025,.03),hairLit61,weave61.z>.5?.62:.20+.35*band(.10,.5,lumB));
   if(W<.5&&lumB>.1)hi=mix(hi,color*2.1+vec3(.16,.09,.05),.75);
   if(lumB<.16&&W>.5)hi=vec3(.24,.185,.19)+base*.8;
   vec3 h=mix(dk,md,edge61(.12,L));h=mix(h,mix(md,hi,.38),edge61(.56,L));h=mix(h,hi,gl*band(.1,.5,L)*.92);
   // One drawn band of light round the crown, ragged where the strands cross it.
   float el=dot(hn,normalize(vec3(-.30,.74,.60))),az=atan(local.x,local.z+.0001),zig=.030*sin(az*21.+t*1.5)+.020*sin(az*47.+a);
   float ring=edge61(.800,el+zig)*(1.-edge61(.868,el-zig*.8))*edge61(-.05,dot(n,key73))*(1.-.5*ink);
   h=mix(h,mix(hi,vec3(1.,.95,.90),.10),ring*(cap>.5?.35:.80)*(1.-.35*step(1.5,W)));
   h=mix(h,dk*.45,ink*(.85-.35*far));
   h*=1.-(W<.5?.42:.72)*(1.-band(.02,.22,n.z));
   h+=backColor*.42*band(.74,.95,n.x*.88+n.y*.45)*(1.-band(.15,.55,n.z));
   c=h*mix(vec3(1.),keyColor.rgb,.25);
  }
  if(cap>.5){
   float A=atan(abs(local.x),max(local.z,.0001)),z=noise61(A*38.)*.6+noise61(A*91.)*.4;
   // a fade ends in the fighter's own skin tone
   if(sty>11.5&&sty<12.5&&tone73.x>0.){vec3 w9=vec3(.3,.5,.2);c*=mix(vec3(1.),tone73/max(skinBase,vec3(.02)),smoothstep(.22,.85,dot(color,w9)/max(.05,dot(skinBase,w9))));}
   if(sty<1.5&&local.z>-.05){
    // Natural hairline: rounded front, dip at the temple, soft baby hair.
    float hy=mix(.545,.48,band(.0,.45,A));hy=mix(hy,.40,band(.45,.85,A));hy=mix(hy,.10,band(.85,1.18,A));hy=mix(hy,-.12,band(1.2,1.45,A));
    float bh=noise61(A*150.)*.5+noise61(A*70.+3.)*.5;if(local.y<hy-.01+.05*(bh-.3))discard;c=mix(c,skinBase*vec3(.55,.42,.45),.62*(1.-band(.0,.10,local.y-hy)));
   }else if(weave61.w>1.5&&(sty<1.5||sty>11.5&&sty<12.5&&local.z<.1)){
    // tapered nape: hair thins into skin
    vec3 sk9=tone73.x>0.?tone73:skinBase,q9=mix(sk9*vec3(.655,.505,.535),sk9,edge61(-.02,d));q9=mix(q9,min(sk9*vec3(1.16,1.215,1.225)+.012,vec3(1.04)),edge61(.62,d)*.8);
    float st9=fract(sin(dot(floor(local*118.),vec3(7.97,51.71,27.27)))*4738.67),y9=weave61.w>2.3?weave61.w-3.:-.44,tp9=smoothstep(y9-.01,y9+.38,local.y+.03*(z-.5));
    c=mix(q9*vec3(.90,.86,.86),c,clamp(tp9*1.5-(1.-tp9)*st9*.9,0.,1.));
   }else if(sty>11.5&&sty<12.5&&local.z>.1){
    if(local.y<.42+.035*z&&A<.55)discard;
   }
  }
 }
 `;
 return {rebuild,paint};
})();
