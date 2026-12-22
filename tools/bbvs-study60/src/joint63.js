// ---- Study 63. Joints: watertight seams, sculpted elbows and knees, drawn creases and contact shadows ----
const joint63=(()=>{
 const S=(u,v,x)=>{x=Math.min(1,Math.max(0,(x-u)/(v-u)));return x*x*(3-2*x)},G=x=>Math.exp(-x*x);
 function bind(t){ // joint positions in bind space
  const sk=t.skinMesh.skeleton,o={};sk.bones.forEach((b,i)=>{const e=new It.Matrix4().copy(sk.boneInverses[i]).invert().elements;o[b.name]=[e[12],e[13],e[14]]});return o;
 }
 function sculpt(t){
  const geo=t.skinMesh.geometry,a=geo.attributes,p=a.position,s=a.surface,si=a.skinIndex,sw=a.skinWeight,bones=t.skinMesh.skeleton.bones,n=p.count,J=bind(t),F=!!t.profile.female;
  const id=k=>bones.findIndex(b=>b.name===k),limb=[];
  for(const q of ['L','R']){limb.push({up:id('Shoulder'+q),lo:id('Forearm'+q),c:J['Forearm'+q],arm:1,top:J['Shoulder'+q]});limb.push({up:id('Thigh'+q),lo:id('Shin'+q),c:J['Shin'+q],arm:0,top:J['Thigh'+q]})}
  const get=(at,i)=>[at.getX(i),at.getY(i),at.getZ(i),at.getW(i)];
  for(let i=0;i<n;i++){
   const I=get(si,i),W=get(sw,i);
   for(const l of limb){
    const u=I.indexOf(l.up),v=I.indexOf(l.lo);if(!(u>=0&&W[u]>0||v>=0&&W[v]>0))continue;
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const dy=y-l.c[1],dx=x-l.c[0],dz=z-l.c[2];if(Math.abs(dy)>.16||Math.hypot(dx,dz)>.17)continue;
    const skin=s.getX(i)===1,out=l.arm?S(.0,-.045,dz):S(.0,.055,dz),k=skin?1:.62; // out: the side that becomes the point of the joint
    // Tighter blend on the outside gives a point, a softer one inside keeps the crease from collapsing.
    if(u>=0&&v>=0&&W[u]+W[v]>.5){const T=W[u]+W[v],w=W[v]/T,g=1.25+out*(l.arm?1.35:.95),r=Math.min(1,Math.max(0,(w-.5)*g+.5));W[v]=T*r;W[u]=T*(1-r);sw.setXYZW(i,...W)}
    if(l.arm){
     const f=F?.7:1,b=G((dy-.004)/.026)*G(dx/.026)*out;z-=.0165*f*k*b;                                   // olecranon
     x+=(dx<0?1:-1)*Math.abs(dx)*.085*k*G(dy/.040);                                                       // waist of the joint
     x+=dx*.10*k*f*G((dy+.070)/.045)*S(-.03,.03,Math.abs(dx));                                           // forearm belly
     z-=dz*.10*k*G((dy-.050)/.030)*out;                                                                    // hollow above the point
    }else{
     const f=F?.75:1;z+=.0185*f*k*G((dy-.006)/.036)*G(dx/.040)*out;                                        // kneecap
     z-=.0110*f*k*G((dy+.052)/.020)*G(dx/.045)*out;z-=.0075*k*G((dy-.066)/.024)*G(dx/.05)*out;               // tendon notch, quad notch
     x+=(dx<0?1:-1)*Math.abs(dx)*.065*k*G(dy/.050);
     if(skin){z+=dz*.13*f*G((dy+.115)/.055)*S(.0,-.03,dz);x+=dx*.07*f*G((dy+.115)/.05)}                     // calf
    }
    p.setXYZ(i,x,y,z);break;
   }
  }
  shoulder(t,J);weld(t);p.needsUpdate=sw.needsUpdate=si.needsUpdate=true;
  return J;
 }
 // Bare deltoid caps ended in a hard lip over the arm. Fair the lower rim into it.
 function shoulder(t,J){
  const geo=t.skinMesh.geometry,a=geo.attributes,p=a.position,s=a.surface;
  for(const v of islands(geo))if(v.length===1344&&s.getX(v[0])===1){
   let lo=9;for(const i of v)lo=Math.min(lo,p.getY(i));const c=J[p.getX(v[0])<0===(J.ShoulderL[0]<0)?'ShoulderL':'ShoulderR'];
   for(const i of v){const k=1-S(lo,lo+.10,p.getY(i));if(k)p.setXYZ(i,c[0]+(p.getX(i)-c[0])*(1-.17*k),p.getY(i),c[2]+(p.getZ(i)-c[2])*(1-.17*k))}
  }
 }
 function islands(geo){
  const n=geo.attributes.position.count,ix=geo.index.array,u=new Uint32Array(n).map((_,i)=>i),f=i=>{while(u[i]!==i)i=u[i]=u[u[i]];return i};
  for(let i=0;i<ix.length;i+=3){u[f(ix[i])]=f(ix[i+1]);u[f(ix[i+1])]=f(ix[i+2])}
  const m=new Map();for(let i=0;i<n;i++){const r=f(i);if(!m.has(r))m.set(r,[]);m.get(r).push(i)}return [...m.values()];
 }
 // Touching rims share one set of vertices, so no pose or muscle flex can pull them apart.
 function weld(t){
  const geo=t.skinMesh.geometry,a=geo.attributes,p=a.position,N=a.normal,s=a.surface,n=p.count,cell=new Map(),h=.003,isle=new Uint32Array(n),to=new Uint32Array(n).map((_,i)=>i),ix=geo.index.array;
  const key=(x,y,z)=>x*73856093^y*19349663^z*83492791;
  islands(geo).forEach((v,k)=>{for(const i of v)isle[i]=v.length<60?0:k+1});const C=a.color;
  // Arms hang beside the hips and the legs stand close together in the rest pose. Never join across those.
  const bones=t.skinMesh.skeleton.bones,SI=a.skinIndex,SW=a.skinWeight,limb=new Int8Array(n).fill(-1),arm=i=>limb[i]<0?limb[i]=side(i):limb[i],side=i=>{let b=0,w=-1;for(let q=0;q<4;q++){const v=SW.getComponent(i,q);if(v>w){w=v;b=SI.getComponent(i,q)}}const m=bones[b].name;const g=/^(?:thigh|shin|ankle|toe|calf|knee)\w*?([LR])$/i.exec(m);if(g)return g[1]==='L'?3:4;return /arm|hand|finger|thumb|wrist|palm|index|pinky|ring|middle|shoulder|twist|tricep|bicep|elbow/i.test(m)?1:/thigh|hip|shin|ankle|foot|toe|pelvis|lumbar|thorax|chest|clavicle|neck|head/i.test(m)?0:2};
  const near=(i,j)=>(arm(i)===arm(j)||p.getY(i)>1.42&&arm(i)<2&&arm(j)<2||p.getY(i)>.88&&[0,3,4].includes(arm(i))&&[0,3,4].includes(arm(j)))&&(p.getY(i)>.95||p.getX(i)*p.getX(j)>0);
  // Only open rims need it.
  const count=new Map(),K=(u,v)=>u<v?u*n+v:v*n+u;for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){const k=K(ix[i+j],ix[i+(j+1)%3]);count.set(k,(count.get(k)||0)+1)}
  const rim=new Set();for(const [k,c] of count)if(c===1){rim.add(Math.floor(k/n));rim.add(k%n)}
  const other=Object.entries(a).filter(([k])=>k!=='color'&&k!=='surface');let joined=0;
  for(const i of [...rim].sort((x,y)=>x-y)){
   if(!isle[i])continue;
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),X=Math.floor(x/h),Y=Math.floor(y/h),Z=Math.floor(z/h);let hit=-1,best=h;
   for(let d=0;d<27;d++)for(const j of cell.get(key(X+d%3-1,Y+(d/3|0)%3-1,Z+(d/9|0)-1))||[]){const D=Math.hypot(p.getX(j)-x,p.getY(j)-y,p.getZ(j)-z);if(D<best&&isle[i]!==isle[j]&&near(i,j)&&(s.getX(i)===1)===(s.getX(j)===1)&&N.getX(i)*N.getX(j)+N.getY(i)*N.getY(j)+N.getZ(i)*N.getZ(j)>.2){hit=j;best=D}}
   if(hit<0){const k=key(X,Y,Z);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(i);continue}
   joined++;if(s.getX(i)===s.getX(hit)&&Math.round(s.getY(i))===Math.round(s.getY(hit))&&Math.abs(C.getX(i)-C.getX(hit))+Math.abs(C.getY(i)-C.getY(hit))+Math.abs(C.getZ(i)-C.getZ(hit))<.02)to[i]=hit;
   else for(const [,at] of other){const w=at.itemSize;for(let q=0;q<w;q++)at.setComponent(i,q,at.getComponent(hit,q));at.needsUpdate=true}
  }
  // Rims with different point counts (hips, some knees): pull each stray point onto the nearest point of the facing rim.
  const big=new Map();islands(geo).forEach(v=>{if(v.length>300)for(const i of v)big.set(i,v.length)});
  const stray=[...rim].filter(i=>big.has(i)&&to[i]===i),same=(i,j)=>p.getX(i)===p.getX(j)&&p.getY(i)===p.getY(j)&&p.getZ(i)===p.getZ(j);
  for(const i of stray){
   let hit=-1,best=.016;for(const j of stray)if(isle[j]!==isle[i]&&Math.abs(p.getY(j)-p.getY(i))<best){const D=Math.hypot(p.getX(j)-p.getX(i),p.getY(j)-p.getY(i),p.getZ(j)-p.getZ(i));if(D<best&&near(i,j)&&(s.getX(i)===1)===(s.getX(j)===1)&&N.getX(i)*N.getX(j)+N.getY(i)*N.getY(j)+N.getZ(i)*N.getZ(j)>.1){best=D;hit=j}}
   if(hit<0||same(i,hit)||isle[i]<isle[hit]&&big.get(i)<=big.get(hit)&&best<1e-6)continue;
   for(const [,at] of other){const w=at.itemSize;for(let q=0;q<w;q++)at.setComponent(i,q,at.getComponent(hit,q));at.needsUpdate=true}
  }
  for(let i=0;i<ix.length;i++)ix[i]=to[ix[i]];geo.index.needsUpdate=true;t.joined63=joined;
 }
 // Where the clothes end, so the shader can lay a shadow beneath them.
 function hems(t){
  const a=t.skinMesh.geometry.attributes,p=a.position,s=a.surface,bones=t.skinMesh.skeleton.bones;let sleeve=9,shirt=9,shorts=9;
  for(const v of islands(t.skinMesh.geometry)){
   const i=v[0];if(v.length<300||s.getX(i)===1)continue;const g=Math.round(s.getY(i));let lo=9,b=bones[a.skinIndex.getX(i)].name;for(const k of v)lo=Math.min(lo,p.getY(k));
   if(g===2&&v.length>700)sleeve=Math.min(sleeve,lo);else if(g===1)shirt=Math.min(shirt,lo);else if(g===3&&v.length>700)shorts=Math.min(shorts,lo);
  }
  return [sleeve,shirt,shorts];
 }
 const head=`uniform vec4 elbow63;uniform vec4 knee63;uniform vec3 hem63;
`;
 const code=`
 if(polish>.5){
  float dk63=0.,lt63=0.,sh63=0.;float nz=.0045*sin(rest.x*61.+rest.z*43.)+.003*sin(rest.z*97.-rest.x*29.);
  bool arm63=abs(abs(armFrame.w)-1.)<.1;
  if(skin&&arm63){
   float h=rest.y-elbow63.y,sx=rest.x<0.?-1.:1.,X=(abs(rest.x)-elbow63.x),Z=rest.z-elbow63.z;
   if(Z<.012){ // point of the elbow
    vec2 q=vec2(X,h-.004);float r=length(q/vec2(.027,.030));float f=max(fwidth(r),.02);
    dk63=max(dk63,(1.-smoothstep(.13-f,.13+f,abs(r-1.)*(1.4+.9*q.y/.03)))*step(-.030,q.y)*smoothstep(.012,-.008,Z)*smoothstep(-.2,.35,abs(q.x)/.03+max(0.,-q.y/.03)));
    lt63=max(lt63,(1.-smoothstep(.40,.55,length((q-vec2(-.004*sx,.006))/vec2(.024,.020))))*smoothstep(.0,-.02,Z));
   }else{ // inner crease
    vec2 q=vec2(X*sx,h);dk63=max(dk63,wedge62(q,vec2(-.044,.010),vec2(.020,-.004),.0042,-.006).x*smoothstep(.012,.028,Z));dk63=max(dk63,.8*wedge62(q,vec2(.040,-.016),vec2(-.006,-.020),.0032,.004).x*smoothstep(.012,.028,Z));
   }
   if(hem63.x<8.)sh63=max(sh63,step(rest.y,hem63.x+.004)*(1.-smoothstep(-.001,.001,hem63.x-.026-rest.y+nz)));
  }else if(skin&&rest.y<.92&&!arm63){
   float h=rest.y-knee63.y,sx=rest.x<0.?-1.:1.;vec2 q=vec2(abs(rest.x)-knee63.x,h-.006);float Z=rest.z-knee63.z;
   if(Z>.0){
    float r=length(q/vec2(.036,.040)),f=max(fwidth(r),.02),w=smoothstep(.015,.04,Z);
    dk63=max(dk63,(1.-smoothstep(.10-f,.10+f,abs(r-1.)*(1.25-.7*smoothstep(-.01,-.035,q.y))))*w*smoothstep(.15,.6,abs(q.x)/.036+max(0.,-q.y/.03)));
    lt63=max(lt63,(1.-smoothstep(.42,.56,length((q-vec2(-.007*sx,.010))/vec2(.030,.026))))*w);
    vec2 s=vec2(q.x*sx,q.y);dk63=max(dk63,.8*wedge62(s,vec2(-.020,-.052),vec2(-.006,-.100),.0050,.003).x*w);dk63=max(dk63,.8*wedge62(s,vec2(.022,-.054),vec2(.010,-.094),.0045,-.003).x*w);dk63=max(dk63,.7*wedge62(s,vec2(.034,.050),vec2(.012,.110),.0050,-.006).x*w);
   }
   if(hem63.z<8.)sh63=max(sh63,step(rest.y,hem63.z+.006)*(1.-smoothstep(-.001,.001,hem63.z-.034-rest.y+nz)));
  }else if(skin&&rest.y>1.50&&rest.z>-.03&&abs(rest.x)<.13){
   // Jaw shadow falls down the neck in one hard shape, with the two neck cords drawn over it.
   float e=1.672-.030*smoothstep(.0,.085,abs(rest.x-.018))+nz;sh63=max(sh63,smoothstep(e-.0012,e+.0012,rest.y));
   vec2 q=vec2(abs(rest.x),rest.y-1.60);dk63=max(dk63,.75*wedge62(q,vec2(.016,.008),vec2(.062,.092),.0048,.004).x);dk63=max(dk63,.8*wedge62(q,vec2(.020,.004),vec2(.098,.022),.0042,.006).x);
  }else if(!skin&&abs(m.y-4.)<.3||!skin&&abs(m.y-3.)<.3&&rest.y>.8){
   if(hem63.y<8.)sh63=max(sh63,.85*step(rest.y,hem63.y+.02)*(1.-smoothstep(-.001,.001,hem63.y-.028-rest.y+nz*1.4)));
  }
  vec3 dim=skin?vec3(.46,.27,.29):cream?vec3(.66,.58,.72):vec3(.50,.42,.52);
  c=mix(c,c*dim,sh63);c=mix(c,c*vec3(1.22,1.26,1.22)+vec3(.030,.016,.008),lt63*.75*(1.-sh63));c=mix(c,C*vec3(.16,.055,.06)+.002,dk63*.80);
 }
`;
 function paint(t,J){
  const m=t.paint,at='float hold=smoothstep(.009,.093,max(c.r,max(c.g,c.b)));';if(!m||!m.fragmentShader.includes(at)||!m.fragmentShader.includes('vec2 wedge62('))return;
  const e=J.ForearmL,k=J.ShinL,h=hems(t);
  m.uniforms.elbow63={value:new It.Vector4(Math.abs(e[0]),e[1],e[2],0)};m.uniforms.knee63={value:new It.Vector4(Math.abs(k[0]),k[1],k[2],0)};m.uniforms.hem63={value:new It.Vector3(...h)};t.hems63=h;
  m.fragmentShader=m.fragmentShader.replace('void main(){',head+'void main(){').replace(at,code+at);m.needsUpdate=true;
 }
 // The shading cuts light and dark at a hard edge, so uneven cloth normals show as ragged shadows. Relax them.
 function press(t){
  const g=t.skinMesh.geometry,p=g.attributes.position,N=g.attributes.normal,s=g.attributes.surface,ix=g.index.array,n=p.count,id=new Uint32Array(n),key=new Map();let k=0;
  const cloth=i=>{const x=Math.round(s.getX(i));return x===2||x===8};
  for(let i=0;i<n;i++){const q=Math.round(p.getX(i)*2e3)+','+Math.round(p.getY(i)*2e3)+','+Math.round(p.getZ(i)*2e3)+','+(N.getX(i)*p.getX(i)+N.getZ(i)*p.getZ(i)>0?1:0);if(!key.has(q))key.set(q,k++);id[i]=key.get(q)}
  let a=new Float32Array(k*3),c0;const on=new Uint8Array(k);for(let i=0;i<n;i++){const j=id[i]*3;a[j]+=N.getX(i);a[j+1]+=N.getY(i);a[j+2]+=N.getZ(i);if(cloth(i))on[id[i]]=1}
  const norm=v=>{for(let i=0;i<v.length;i+=3){const l=Math.hypot(v[i],v[i+1],v[i+2])||1;v[i]/=l;v[i+1]/=l;v[i+2]/=l}};norm(a);c0=a.slice();
  for(let it=0;it<10;it++){
   const b=a.slice();for(let i=0;i<b.length;i++)b[i]*=.6;
   for(let f=0;f<ix.length;f+=3)for(let e=0;e<3;e++){const u=id[ix[f+e]],v=id[ix[f+(e+1)%3]];if(!on[u]||!on[v])continue;const U=u*3,V=v*3,d=a[U]*a[V]+a[U+1]*a[V+1]+a[U+2]*a[V+2];if(d<.35)continue;for(let q=0;q<3;q++){b[U+q]+=a[V+q]*.5;b[V+q]+=a[U+q]*.5}}
   norm(b);a=b;
  }
  for(let i=0;i<n;i++)if(cloth(i)){const j=id[i]*3,o=[N.getX(i),N.getY(i),N.getZ(i)];if(o[0]*c0[j]+o[1]*c0[j+1]+o[2]*c0[j+2]<.6)continue;N.setXYZ(i,a[j]*.9+c0[j]*.1,a[j+1]*.9+c0[j+1]*.1,a[j+2]*.9+c0[j+2]*.1)}
  N.needsUpdate=true;
 }
 return {sculpt,paint,press};
})();
