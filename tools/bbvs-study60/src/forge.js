// Study 60 • Forge. Real garment and muscle geometry for fighters whose 3D model missed the
// character reference. Runs in bind space after body54, before the skin merge, so every piece
// gets the same bones, ink outline and cel light as the rest of the fighter.
function forge60(profile,rig){
 const make=forge60.cast[profile.id];if(!make)return;
 const {chest,Cs}=rig,torso=chest.parts.filter(g=>g.userData.garment===1).sort((a,b)=>b.attributes.position.count-a.attributes.position.count)[0];
 if(!torso)return;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},bell=(x,w)=>Math.exp(-x*x/(w*w));
 // Outermost surface lookup. Triangles are bucketed by height once per source list.
 function surface(parts){
  const N=40,lo=-.36,step=.7/N,rows=Array.from({length:N},()=>[]);
  for(const g of parts){const p=g.attributes.position.array;
   for(let i=0;i<p.length;i+=9){const y0=Math.min(p[i+1],p[i+4],p[i+7]),y1=Math.max(p[i+1],p[i+4],p[i+7]);
    for(let r=Math.max(0,Math.floor((y0-lo)/step));r<=Math.min(N-1,Math.floor((y1-lo)/step));r++)rows[r].push(p,i)}}
  // Distance along (dx,dz) from (ox,oz) in the horizontal plane at y.
  function cast(ox,oz,dx,dz,y){
   const row=rows[Math.max(0,Math.min(N-1,Math.floor((y-lo)/step)))];let best=-1;
   for(let k=0;k<row.length;k+=2){const p=row[k],i=row[k+1],pts=[];
    for(let e=0;e<3;e++){const a=i+3*e,b=i+3*((e+1)%3),ya=p[a+1]-y,yb=p[b+1]-y;
     if((ya<0)===(yb<0))continue;const f=ya/(ya-yb);pts.push(p[a]+(p[b]-p[a])*f,p[a+2]+(p[b+2]-p[a+2])*f)}
    if(pts.length<4)continue;
    const ax=pts[0]-ox,az=pts[1]-oz,ex=pts[2]-pts[0],ez=pts[3]-pts[1],det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;
    const d=(ax*ez-az*ex)/det,u=(ax*dz-az*dx)/det;if(u>=-1e-4&&u<=1.0001&&d>best)best=d}
   return best}
  const memo=new Map();
  const front=(x,y,s=1)=>{const k=s+','+Math.round(x*2000)+','+Math.round(y*2000);if(!memo.has(k)){const d=cast(x,0,0,s,y);memo.set(k,d>0?d:.05)}return memo.get(k)};
  const ring=(a,y)=>{const d=cast(0,0,Math.sin(a),Math.cos(a),y);return d>0?d:.12};
  return {front,ring}
 }
 // Closed quad sheet. at(u,v) returns a position, tone(u,v) an optional shade.
 function sheet(bone,color,nu,nv,at,tone,kind='cloth',garment=1){
  const pos=[],idx=[],g=new It.BufferGeometry();
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push(...at(i/nu,j/nv));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,b,d,a,d,c)}
  g.setAttribute('position',new It.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  Cs(bone,g,color,0,0,0);const part=bone.parts.at(-1);part.userData.surface=kind;part.userData.garment=garment;
  if(tone){const c=part.attributes.color;for(let k=0;k<c.count;k++){const n=idx[k],s=tone((n%(nu+1))/nu,Math.floor(n/(nu+1))/nv);c.setXYZ(k,c.getX(k)*s,c.getY(k)*s,c.getZ(k)*s)}}
  return part
 }
 // Raised panel on the front (+1) or back (-1) of a surface. edge(v) gives [x0,x1] at height v.
 function panel(skin,color,y0,y1,edge,lift,thick,o={}){
  const s=o.back?-1:1,nu=o.nu||10,nv=o.nv||10,bev=o.bevel??.12;
  return sheet(o.bone||chest,color,nu+4,nv+4,(U,V)=>{
   // The outer two rows fold down to the surface and make the side wall.
   const fold=(t,n)=>{const k=t*(n+4);return k<1?[0,0]:k<2?[0,1]:k>n+3?[1,0]:k>n+2?[1,1]:[(k-2)/n,1]};
   const [u,hu]=fold(U,nu),[v,hv]=fold(V,nv),y=y0+(y1-y0)*v,[a,b]=edge(v),x=a+(b-a)*u;
   const rim=Math.min(1,Math.min(u,1-u,v,1-v)/bev),h=hu&&hv?lift+thick*(.72+.28*Math.sqrt(clamp(rim))):lift*.2-.004;
   return [s*x,y,s*(skin.front(s*x,y,s)+h)]},o.tone,o.kind,o.garment)
 }
 function ring(skin,color,a0,a1,y0,y1,lift,thick,o={}){
  const nu=o.nu||20,nv=o.nv||4;
  return sheet(chest,color,nu+2,nv+2,(U,V)=>{
   const i=U*(nu+2),j=V*(nv+2),u=clamp((i-1)/nu),v=clamp((j-1)/nv),out=i<1||j<1||i>nu+1.5||j>nv+1.5;
   const a=a0+(a1-a0)*u,y=y0+(y1-y0)*v,r=skin.ring(a,y)+(out?-.004:lift+thick);
   return [r*Math.sin(a),y,r*Math.cos(a)]},o.tone,o.kind)
 }
 function ribbon(color,pts,half,thick,kind='cloth'){ // pts: [x,y,z,nx,ny,nz]; width runs along x
  const n=pts.length-1;
  return sheet(chest,color,5,n,(U,V)=>{const k=Math.min(n,Math.round(V*n)),p=pts[k],i=Math.round(U*5),x=[-1,-1,-.6,.6,1,1][i]*half,h=[-.003,thick*.7,thick,thick,thick*.7,-.003][i];
   return [p[0]+x,p[1]+p[4]*h,p[2]+p[5]*h]},null,kind)
 }
 function tint(parts,from,to){const a=new It.Color(from),b=new It.Color(to);
  for(const g of parts){const c=g.attributes.color;for(let i=0;i<c.count;i++)c.setXYZ(i,Math.min(1,c.getX(i)*b.r/a.r),Math.min(1,c.getY(i)*b.g/a.g),Math.min(1,c.getZ(i)*b.b/a.b))}}
 const drop=(bone,test)=>{bone.parts=bone.parts.filter((g,i)=>!test(g,g.attributes.position.count,i))};
 make({...rig,profile,torso,surface,sheet,panel,ring,ribbon,tint,drop,clamp,ease,bell});
}
forge60.cast={
 // Reference: plain pink hoodie under a biker jacket.
 bigd:({chest,drop})=>drop(chest,(g,n)=>n===972),
 skinny:({chest,drop})=>drop(chest,(g,n)=>[252,30,510,612].includes(n)),
 // Reference: open-collar black leather shirt.
 ejswavv(rig){const {chest,arms,drop}=rig;forge60.polo(rig,{cloth:0x1a1a1f,tip:0x4a4a55,lines:1});drop(chest,(g,n)=>n===420);
  for(const b of [chest,...arms.flatMap(a=>[a.a,a.e])])for(const g of b.parts)if(g.userData.surface==='cloth')g.userData.surface='leather'},
 // Plain shirts in the portraits: remove the invented chest graphics.
 rich:({chest,drop})=>drop(chest,(g,n)=>n===1821),silence:({chest,drop})=>drop(chest,(g,n)=>n===1140||n===12),malachi:({chest,drop})=>drop(chest,(g,n)=>n===1674),
 saan:({chest,drop})=>drop(chest,(g,n)=>n===1104&&g.userData.surface==='cloth'),streetguy:({chest,drop})=>drop(chest,(g,n)=>n===1209),aelo:({chest,drop})=>drop(chest,(g,n)=>n===792),
 baetresy:({chest,drop})=>drop(chest,(g,n)=>n===918),zaya:({chest,drop})=>drop(chest,(g,n)=>n===1878),tufflaun:({chest,drop})=>drop(chest,(g,n)=>n===1524),
 // Reference: navy jersey, contrast V at the neck, outlined number.
 arnold({chest,torso,drop,surface,panel}){
  drop(chest,(g,n)=>n===24&&g.attributes.position.getZ(0)>0);const skin=surface([torso]);
  for(const s of [-1,1])for(const [d,h,c,l] of [[0,.013,0xc9c5bb,.009],[.013,.010,0xc65a1e,.007]])panel(skin,c,.165,.292,v=>{const a=.004+.082*Math.pow(v,.85)+d,b=a+h;return s>0?[a,b]:[-b,-a]},l,.005,{nu:3,nv:12,bevel:.2});
 },
 // Reference: black track jacket with gold stripes.
 djcommando({chest,drop,arms,legs}){
  drop(chest,(g,n)=>n===1578);
  const gold=b=>{for(const g of b.parts){if(!/cloth|knit|leather/.test(g.userData.surface))continue;const c=g.attributes.color;for(let i=0;i<c.count;i++){const v=Math.max(c.getX(i),c.getY(i),c.getZ(i));if(v>.35&&c.getZ(i)>c.getX(i)*.6)c.setXYZ(i,.82*v,.47*v,.035*v)}}};
  gold(chest);for(const a of arms){gold(a.a);gold(a.e)}for(const l of legs){gold(l.l);gold(l.k)}
 },

 // Shared polo collar: two folded leaves with a contrast tipping line and a short placket.
 // Reference: white polo, two navy lines on the collar.
 royce(rig){forge60.polo(rig,{cloth:0xe9e4ea,tip:0x1b2238,lines:2,placket:0xdad5dd});rig.drop(rig.chest,(g,n)=>n===420||n===1014)},
 // Reference: burgundy button-up with an open collar.
 jbooth(rig){forge60.polo(rig,{cloth:0x7c0f2c,tip:0x5a0a20,lines:1});rig.drop(rig.chest,(g,n)=>n===420||n===1434)},
 // Reference: white V-neck tee.
 jilla({chest,torso,drop,surface,panel,profile}){
  drop(chest,(g,n)=>n===240&&g.userData.surface==='skin');
  const skin=surface([torso]),y0=.135,y1=.262,w=v=>.004+.070*Math.pow(v,.92),flesh=new It.Color(profile.skin).multiplyScalar(.62);
  panel(skin,flesh,y0,y1,v=>[-w(v),w(v)],.003,.004,{nu:8,nv:12,kind:'skin',tone:(u,v)=>.86+.2*v-.22*Math.exp(-Math.pow((u-.5)/.07,2))});
  for(const s of [-1,1])for(const [d,h,c,l] of [[0,.011,0xd2cdd6,.008],[.011,.002,0x8d8794,.0095]])panel(skin,c,y0-.014,y1+.006,v=>{const a=Math.max(0,w(Math.max(0,(v*(y1-y0+.02)-.014)/(y1-y0)))-.002)+d*(v<.1?v*10:1),b=a+h;return s>0?[a,b]:[-b,-a]},l,.005,{nu:3,nv:14,bevel:.2});
 },
 // Reference: woodland-grey camo jacket. The shader paints the pattern, so the old square patches go.
 otbkb({chest,arms,drop}){drop(chest,(g,n)=>n===21);for(const a of arms)for(const b of [a.a,a.e])drop(b,(g,n)=>n===21)},
 beezy({chest,drop,torso}){ // charcoal tee under the hood instead of bare skin
  drop(chest,(g,n)=>n===2184&&g.userData.surface==='skin');
  const p=torso.attributes.position,c=torso.attributes.color;for(let i=0;i<p.count;i++)if(p.getY(i)>.19&&p.getZ(i)>.02&&Math.abs(p.getX(i))<.125)c.setXYZ(i,.030,.031,.040)},
 felixjones({chest,drop}){drop(chest,(g,n)=>[30,252,120,216].includes(n))},
 souljagp({chest,drop}){drop(chest,(g,n)=>[30,252,120,216].includes(n))},
 oxmccoy({chest,drop}){drop(chest,(g,n)=>[30,252,120,216].includes(n))},
 omenblack({chest,drop}){drop(chest,(g,n)=>[30,252,120,216].includes(n))},
 capone({chest,drop}){drop(chest,(g,n)=>[30,252,120,216].includes(n))},
 tevin({chest,drop}){drop(chest,(g,n)=>g.attributes.position.getZ(0)>0&&[216,54,24,150,36,336].includes(n))},
 // Reference: white karate gi, crossed lapels, black belt.
 diamond({chest,torso,drop,surface,panel,ring,ease,legs,hip}){
  const white=(b,k=1)=>{for(const g of b.parts){if(g.userData.surface!=='cloth')continue;const c=g.attributes.color;let m=0;for(let i=0;i<c.count;i++)m=Math.max(m,c.getX(i));for(let i=0;i<c.count;i++){const v=k*(.52+.40*Math.min(1,c.getX(i)/(m||1)));c.setXYZ(i,.86*v,.83*v,.76*v)}}};
  for(const l of legs){white(l.l);white(l.k)}white(hip,.95);
  drop(chest,g=>g.userData.garment===1&&g!==torso&&g.userData.surface!=='skin');
  const skin=surface([torso]),weave=(u,v)=>.93+.07*Math.sin(u*40)*Math.sin(v*90),fold=(u,v)=>(u<.16||u>.84?.20:u>.42&&u<.56?.45:1);
  const lap=(d,lift)=>panel(skin,0xe6e0d2,-.225,.318,v=>{const k=1-v,c=d*(.072-.150*Math.pow(k,.82));const w=.026+.006*k;return [c-w,c+w]},lift,.008,{nv:22,nu:8,tone:fold});
  lap(1,.003);lap(-1,.009);
  ring(skin,0x100e13,-Math.PI,Math.PI,-.262,-.212,.010,.008,{nu:40,nv:5,tone:(u,v)=>v>.4&&v<.6?.6:1.1});
  panel(skin,0x17151b,-.268,-.206,()=>[-.026,.026],.018,.014,{nu:5,nv:5});
  panel(skin,0x100e13,-.40,-.25,v=>{const c=-.030-.030*(1-v);return [c-.015,c+.015]},.020,.006,{nu:4,nv:6});
  panel(skin,0x100e13,-.375,-.25,v=>{const c=.026+.036*(1-v);return [c-.015,c+.015]},.020,.006,{nu:4,nv:6});
 },
 // Reference: referee shirt with a black polo collar.
 kelz({chest,torso,drop,surface,panel,ring}){
  drop(chest,(g,n)=>n===420);const skin=surface([torso]);
  for(const g of chest.parts){if(g===torso||g.userData.garment!==1||g.userData.surface==='skin')continue;const p=g.attributes.position,c=g.attributes.color;let lo=9;for(let i=0;i<p.count;i++)lo=Math.min(lo,p.getY(i));if(lo>.13)for(let i=0;i<c.count;i++)c.setXYZ(i,.012,.012,.016)}
  for(const s of [-1,1])panel(skin,0x17171c,.205,.318,v=>{const a=.018+.030*v,b=.085+.012*v-.030*Math.max(0,.35-v);return s>0?[a,b]:[-b,-a]},.012,.008,{nu:8,nv:8,tone:(u,v)=>v<.12||u<.08||u>.92?1.9:1});
 },
 // Reference: bare chest, heavy pecs, eight-pack, drawstring joggers.
 coache({chest,torso,drop,ease,bell,clamp,arms}){
  drop(chest,g=>g.userData.garment===1&&g!==torso); // shirt seams, neckline and creases
  const p=torso.attributes.position,n=torso.attributes.normal,c=torso.attributes.color,base=new It.Color(0x8f4c28);
  // Height field over the front and back, in chest units.
  const relief=(x,y,z)=>{
   const a=Math.abs(x),f=ease((z-.015)/.055),b=ease((-z-.015)/.055);
   const pecLow=.045+.030*ease((a-.02)/.12)*ease((a-.02)/.12); // rises to the armpit
   const pec=ease((y-pecLow)/.022)*(1-ease((y-.19)/.075))*(1-.35*ease((a-.17)/.05));
   const sternum=bell(a,.013)*ease((y-.02)/.05)*(1-ease((y-.21)/.04));
   const inAbs=(1-ease((a-.075)/.03))*(1-ease((y-.028)/.02));
   const row=(y+.252)/.069,cell=Math.abs(((row%1)+1)%1-.5)*2;
   const cut=Math.pow(cell,6)*inAbs,line=bell(a,.0085)*inAbs,rail=bell(a-.082-.10*clamp(-y-.1),.012)*(1-ease((y-.02)/.03));
   const serr=bell(((y+.02+.55*(a-.12))/.036%1+1)%1-.5,.17)*bell(a-.158,.03)*bell(y+.035,.075);
   const spine=bell(a,.014)*b,lat=b*bell(a-.115,.06)*bell(y-.03,.12),blade=b*bell(a-.085,.05)*bell(y-.17,.06);
   return {h:f*(.017*pec-.010*sternum+.0125*inAbs*(1-Math.pow(cell,4))*(1-line)-.004*cut-.005*line-.006*rail+.006*serr)+.010*lat+.008*blade-.010*spine,
    ink:f*Math.max(.8*bell(y-pecLow,.0075)*ease((a-.012)/.02)*(1-ease((a-.17)/.03)),.6*sternum,.78*cut,.72*line,.55*rail,.34*Math.max(0,serr-.55))+.55*spine+.3*b*bell(y-.115-.5*(a-.085),.008)*bell(a-.085,.045),
    lit:f*(.30*pec*bell(y-.125,.04)*bell(a-.085,.055)+.34*inAbs*(1-Math.pow(cell,2))*bell(a-.036,.026))+.18*blade}
  };
  const flat=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=relief(x,y,z);
   const X=n.getX(i),Y=n.getY(i),Z=n.getZ(i);p.setXYZ(i,x+X*r.h*.5,y+Y*r.h*.3,z+Z*r.h);
   const e=.006,gx=(relief(x+e,y,z).h-relief(x-e,y,z).h)/(2*e),gy=(relief(x,y+e,z).h-relief(x,y-e,z).h)/(2*e),s=Math.sign(z)||1;
   let N=new It.Vector3(X-1.35*gx*Math.abs(Z),Y-1.35*gy*Math.abs(Z),Z).normalize();n.setXYZ(i,N.x,N.y,N.z);
   const k=(1+r.lit)*(1-Math.min(.86,r.ink));c.setXYZ(i,base.r*k,base.g*k*(1-.06*r.ink),base.b*k)}
 },
 // Reference: olive tee under a coyote plate carrier with webbing and magazine pouches.
 jbiii({chest,torso,surface,panel,ring,ribbon,drop,tint,arms,ease,Cs}){
  drop(chest,(g,n)=>g.userData.surface==='cloth'&&g.userData.garment===1&&[2304,300,144].includes(n)||n===216);
  const old=chest.parts.filter(g=>g.userData.surface==='cloth'&&g!==undefined);tint(old,0x365344,0x55582f);
  for(const a of arms)tint(a.a.parts.filter(g=>g.userData.surface==='cloth'),0x365344,0x55582f);
  const skin=surface([torso]),coy=0xa98352,dark=0x6e5231,web=0xc09a64,ink=0x2b2118;
  for(const back of [false,true]){
   const shape=v=>{const w=.128-.044*ease((v-.70)/.3)-.012*ease((.1-v)/.1);return[-w,w]};
   panel(skin,coy,-.2,.185,shape,.006,.026,{back,nu:12,nv:14,bevel:.09,kind:'leather'});
   for(let r=0;r<(back?6:3);r++){const y=(back?-.165:-.02)+r*.05,w=back?.108:.112-.012*Math.max(0,r-1);
    panel(skin,web,y,y+.022,()=>[-w,w],.031,.005,{back,nu:12,nv:2,bevel:.3});
    for(let k=-3;k<=3;k++)panel(skin,dark,y-.001,y+.023,()=>[k*w/3.4-.0022,k*w/3.4+.0022],.0345,.0035,{back,nu:1,nv:1});}
  }
  // Three rifle pouches, each with a flap, a pull tab and an edge shadow.
  for(const k of [-1,0,1]){const m=k*.079;
   panel(skin,ink,-.206,-.032,()=>[m-.0375,m+.0375],.028,.007,{nu:4,nv:4});
   panel(skin,coy,-.2,-.05,()=>[m-.034,m+.034],.033,.026,{nu:6,nv:7,bevel:.22,kind:'leather'});
   panel(skin,web,-.098,-.036,v=>[m-.036+.006*(1-v),m+.036-.006*(1-v)],.058,.007,{nu:6,nv:4,bevel:.2,kind:'leather'});
   panel(skin,ink,-.118,-.076,()=>[m-.007,m+.007],.065,.006,{nu:1,nv:2});
  }
  // Name tape and round morale patch.
  panel(skin,ink,.112,.146,()=>[-.077,-.01],.031,.006,{nu:4,nv:2});
  panel(skin,0xe6d8b4,.121,.137,()=>[-.067,-.02],.036,.003,{nu:4,nv:1});
  panel(skin,0x9b2f25,.106,.150,v=>{const w=.022*Math.sqrt(Math.max(.02,1-(2*v-1)**2));return[.044-w,.044+w]},.031,.006,{nu:4,nv:8});
  // Shoulder straps run over the trapezius and join both plates.
  for(const s of [-1,1]){const x=s*.092,pts=[],q=[];
   for(let i=0;i<=5;i++){const y=.155+i*.026;pts.push([x,y,skin.front(x,Math.min(y,.285),1)+.013,0,.35*i/5,1])}
   for(let i=0;i<=5;i++){const y=.285-i*.026;q.push([x,y,-skin.front(x,Math.min(y,.285),-1)-.013,0,.35*(1-i/5),-1])}
   const a=pts.at(-1),b=q[0];for(let i=1;i<5;i++){const f=i/5;pts.push([x,.285+.040*Math.sin(Math.PI*f),a[2]+(b[2]-a[2])*f,0,1,0])}
   ribbon(coy,[...pts,...q],.027,.017,'leather');ribbon(ink,[...pts.slice(1,3)],.030,.024)}
  for(const s of [-1,1]){const lo=s>0?.72:-2.42,hi=s>0?2.42:-.72;
   ring(skin,coy,lo,hi,-.165,-.035,.004,.016,{nu:22,nv:6,kind:'leather'});
   for(const y of [-.15,-.108,-.066])ring(skin,web,lo+.05,hi-.05,y,y+.018,.018,.006,{nu:22,nv:1})}
  // Radio and whip antenna on the support side.
  panel(skin,ink,.03,.112,()=>[.088,.121],.034,.022,{nu:3,nv:4,bevel:.2,kind:'rubber'});
  const z=skin.front(.112,.1,1)+.05;Cs(chest,new It.CylinderGeometry(.0028,.0042,.15,7),ink,.115,.18,z-.006,-.12,0,-.1);Object.assign(chest.parts.at(-1).userData,{surface:'rubber',garment:1})
 },
 // Reference: black polo with an open collar, a silver cross, and long cornrow braids.
 jay({chest,torso,surface,panel,sheet,drop,hair,ease,Cs}){
  drop(chest,(g,n)=>n===1140); // chest print is not in the reference
  const skin=surface(chest.parts.filter(g=>g.userData.garment===1&&g.userData.surface==='cloth')),cloth=0x24242d,lip=0x3d3d4b;
  for(const s of [-1,1]){
   const e=v=>{const a=.010+.076*Math.pow(v,.75),b=a+.052*(1-.45*v);return s>0?[a,b]:[-b,-a]};
   panel(skin,cloth,.128,.262,e,.006,.010,{nu:6,nv:12,bevel:.2});
   panel(skin,lip,.131,.258,v=>{const [a,b]=e(v);return s>0?[a+.0015,a+.007]:[b-.007,b-.0015]},.0165,.002,{nu:1,nv:10});
  }
  panel(skin,cloth,.01,.142,()=>[-.017,.017],.004,.006,{nu:3,nv:8});
  for(const y of [.035,.075,.115]){Cs(chest,new It.SphereGeometry(.0052,8,6).scale(1,1,.5),0xb9bfd2,0,y,skin.front(0,y)+.012);Object.assign(chest.parts.at(-1).userData,{surface:'metal',garment:1})}
  // Rolled collar stand behind the neck.
  sheet(chest,cloth,26,5,(u,v)=>{const a=.75+u*4.783,r=.098+.017*Math.sin(Math.PI*v)+.012*(1-v);return [r*1.12*Math.sin(a),.268+.052*v-.018*Math.cos(a),-.012+r*.86*Math.cos(a)]},null,'cloth')
 },
 // Reference: tan corduroy blazer, coral shirt, leopard bow tie, pendant.
 dna({chest,torso,surface,panel,ring,drop,tint,arms,Cs,ease}){
  const shirt=chest.parts.find(g=>g.attributes.position.count===4800);
  drop(chest,(g,n)=>[648,432,870,150,252].includes(n)&&g.userData.garment===1||n===360&&g.userData.garment===1);
  const OLD=0xa89a77,TAN=0xc79a5a;
  tint(chest.parts.filter(g=>g!==shirt&&g.userData.garment===1&&g.userData.surface==='cloth'&&![990,270].includes(g.attributes.position.count)),OLD,TAN);
  for(const a of arms)for(const b of [a.a,a.e])tint(b.parts.filter(g=>g.userData.surface==='cloth'),OLD,TAN);
  const skin=surface([torso,shirt]),cord=(U)=>1-.17*(Math.round(U*28)%2),edge=y=>y<-.045?-.010:.092*Math.pow((y+.045)/.29,.8);
  for(const s of [1,-1]){
   const side=(a,b)=>s>0?[a,b]:[-b,-a],lap=s>0?.004:0;
   panel(skin,TAN,-.335,.25,v=>{const y=-.335+.585*v;return side(edge(y),.158)},.015+lap,.008,{nu:24,nv:26,bevel:.04,tone:cord});
   // Notched lapel: lower blade, then the collar leaf above the notch.
   const blade=y=>edge(y)+.066*ease((y+.045)/.17);
   panel(skin,0xb98948,-.045,.150,v=>{const y=-.045+.195*v;return side(edge(y),blade(y)+.002)},.025+lap,.009,{nu:12,nv:14,bevel:.1,tone:cord});
   panel(skin,0xb98948,.163,.258,v=>{const y=.163+.095*v;return side(edge(y),edge(y)+.052-.016*v)},.025+lap,.010,{nu:10,nv:7,bevel:.1,tone:cord});
   panel(skin,0x6b4a22,-.045,.25,v=>{const y=-.045+.295*v;return side(edge(y)-.003,edge(y)+.003)},.0335+lap,.003,{nu:1,nv:18});
   // Patch pocket and flap.
   panel(skin,0xb98948,-.27,-.165,()=>side(.062,.140),.024+lap,.007,{nu:8,nv:6,tone:cord});
   panel(skin,TAN,-.178,-.150,()=>side(.059,.143),.031+lap,.007,{nu:8,nv:2,bevel:.3});
  }
  // Pocket square, then two leather buttons.
  panel(skin,0xe2705a,.072,.112,v=>[-.128+.012*Math.abs(2*v-1),-.093-.010*v],.032,.006,{nu:3,nv:4});
  for(const y of [-.085,-.165]){Cs(chest,new It.SphereGeometry(.0135,14,10).scale(1,1,.42),0x4a2c16,0,y,skin.front(0,y)+.037);Object.assign(chest.parts.at(-1).userData,{surface:'leather',garment:1})}
  // Bow tie, modelled as two pinched wings around a knot, with leopard rosettes.
  const by=.243,bz=skin.front(0,.225)+.020;
  for(const s of [1,-1]){
   const wing=(k,face)=>{const u=k,w=.0085+.030*Math.pow(u,.8);return w};
   const nu=16,nv=8,pos=[],idx=[];
   for(const f of [1,-1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,q=2*j/nv-1,h=wing(u),d=.013*Math.sqrt(Math.max(0,1-q*q))*(.7+.5*Math.sin(Math.PI*Math.min(1,u*1.1)));
    pos.push(s*(.006+.062*u-.004*u*q*q),by+h*q,bz-.018*u*u+f*(d+.001)-.003*Math.cos(q*7)*u)}
   for(let f=0;f<2;f++)for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const o=f*(nu+1)*(nv+1),a=o+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;(f===0)===(s>0)?idx.push(a,b,d,a,d,c):idx.push(a,d,b,a,c,d)}
   const g=new It.BufferGeometry();g.setAttribute('position',new It.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
   Cs(chest,g,0xd99a35,0,0,0);const part=chest.parts.at(-1);Object.assign(part.userData,{surface:'cloth',garment:1});
   const c=part.attributes.color,P=part.attributes.position;
   for(let i=0;i<c.count;i++){const x=P.getX(i)*150,y=P.getY(i)*170,t=Math.sin(x+1.3*Math.sin(y))*Math.sin(y*1.1+Math.cos(x*.7));if(Math.abs(t)>.55)c.setXYZ(i,.035,.018,.012)}
  }
  Cs(chest,new It.SphereGeometry(.0145,14,10).scale(.86,1.05,.85),0x3a2310,0,by,bz+.004);Object.assign(chest.parts.at(-1).userData,{surface:'cloth',garment:1})
 }
};

forge60.polo=({chest,torso,surface,panel},{cloth,tip,lines,placket})=>{
 const skin=surface([torso]);
 for(const s of [-1,1]){
  const e=v=>{const a=.008+.074*Math.pow(v,.8),b=a+.058*(1-.40*v);return s>0?[a,b]:[-b,-a]};
  panel(skin,cloth,.150,.292,e,.012,.010,{nu:7,nv:13,bevel:.18});
  for(let k=0;k<lines;k++)panel(skin,tip,.158+k*.006,.284,v=>{const [a,b]=e(v),o=.006+k*.009;return s>0?[b-o-.0035,b-o]:[a+o,a+o+.0035]},.0225,.002,{nu:1,nv:12});
 }
 if(placket)panel(skin,placket,.03,.160,()=>[-.016,.016],.005,.005,{nu:3,nv:6});
};
// Long three-strand braids. Attached after the sculpted head replaces the old hair, on the
// hair bones and weighted by depth, so they swing with the existing hair spring.
forge60.locks=function(profile,{hair,Cs}){
 if(profile.id==='chichi'){ // gold lily pin and hair stick at the ponytail root
  const add=(g,c,x,y,z,rx,ry,rz)=>{Cs(hair,g,c,x,y,z,rx,ry,rz);Object.assign(hair.parts.at(-1).userData,{surface:'metal',garment:60})};
  const X=-.052,Y=.176,Z=.030;for(let k=0;k<6;k++){const a=k*Math.PI/3;add(new It.SphereGeometry(.0155,10,8).scale(.46,1.25,.30),0xe0a52c,X+.019*Math.sin(a),Y+.019*Math.cos(a),Z+.010,-.25*Math.cos(a),.25*Math.sin(a),-a)}
  add(new It.SphereGeometry(.0068,10,8),0xffe08a,X,Y,Z+.017,0,0,0);add(new It.CylinderGeometry(.0026,.0016,.17,7),0xd79a24,X+.020,Y+.004,Z-.004,.2,0,1.25);return}
 if(profile.id!=='jay')return;
 const V=(x,y,z)=>new It.Vector3(x,y,z),off=V(0,0,0);let seed=91;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const rows=[[9,.045,.128,.34],[8,.0,.137,.38],[7,-.05,.128,.36]];
 for(const [n,y0,r,len] of rows)for(let k=0;k<n;k++){
  const f=(k+.5)/n*2-1,a=Math.PI+f*1.2,s=Math.sin(a),c=Math.cos(a),j=rnd()-.5,L=len*(.86+.25*rnd());
  const pts=[V(s*r*.86,y0+.03,c*r*.9-.012),V(s*(r+.018),y0-.012,c*(r+.02)-.018),V(s*(r+.035)+j*.02,y0-.10,c*(r+.018)-.055),
   V(s*(r+.045)+j*.03,y0-L*.62,-.165-.05*Math.abs(c)+j*.02),V(s*(r+.028)+j*.05,y0-L,-.180-.055*Math.abs(c)-.02*rnd())];
  const curve=new It.CatmullRomCurve3(pts),N=46,M=8,pos=[],idx=[],col=[],plaits=15,phase=rnd()*6;
  let side=V(1,0,0);
  for(let i=0;i<=N;i++){const u=i/N,p=curve.getPoint(u),t=curve.getTangent(u),nrm=side.clone().cross(t).normalize();side=t.clone().cross(nrm).normalize();
   const w=(.0125-.0045*u)*(u>.965?(1-u)/.035*.8+.2:1),beat=u*plaits*Math.PI;
   for(let m=0;m<=M;m++){const q=m/M*Math.PI*2,lobe=Math.abs(Math.sin(beat+(Math.cos(q)>0?0:Math.PI/2)));
    const R=w*(.74+.42*lobe);const P=p.clone().addScaledVector(side,Math.cos(q)*R*1.12).addScaledVector(nrm,Math.sin(q)*R*.86).sub(off);
    pos.push(P.x,P.y,P.z);col.push(.34+.95*Math.pow(lobe,1.5))}}
  for(let i=0;i<N;i++)for(let m=0;m<M;m++){const a=i*(M+1)+m,b=a+1,c=a+M+1,d=c+1;idx.push(a,b,d,a,d,c)}
  const g=new It.BufferGeometry();g.setAttribute('position',new It.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  // Keep the shell facing outward whichever way the frame turned.
  {const n=g.attributes.normal,q=V(pos[0],pos[1],pos[2]).add(off).sub(curve.getPoint(0));if(q.dot(V(n.getX(0),n.getY(0),n.getZ(0)))<0){for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t}g.setIndex(idx);g.computeVertexNormals()}}
  Cs(hair,g,k%3===1?0x3a2620:0x2a1c1a,0,0,0);const part=hair.parts.at(-1);part.userData.surface='cloth';part.userData.garment=60;
  const C=part.attributes.color;for(let i=0;i<C.count;i++){const v=col[idx[i]];C.setXYZ(i,C.getX(i)*v,C.getY(i)*v,C.getZ(i)*v)}
 }
};
