// ---- Study 61. Faces, beards and hair, matched to each fighter's portrait ----
// b: beard  n none / s stubble / g goatee / f full     bc: beard ink   grey: 0..1 salt
// w: weave  0 waves / 1 locs / 2 braids / 3 coils      hc: hair ink    hl: hair light   st: streak colour + amount
// eye: extra squint, jaw/cheek/nose/lip: shape, brow: thickness, tilt: anger, line: hairline y, edge: 1 sharp line-up / 0 soft
Object.assign(meta55.jory,{iris:[.300,.030,.0585,.066],irisColor:[104,60,30],skin:[238,156,92],lip:[176,82,60],mouth:[.185,-.615,0,.012],nose:[.118,-.385,.13],chin:-.955,teeth:0,female:0,age:0});
const cast61={
 tone:{flow:[.20,.45,.05],b:'f',w:1,grey:.12,jaw:.05,brow:1.35},
 windsay:{flow:[.16,.12,.10],clump:[.075,.42,1.28,3],w:0,hc:[.50,.17,.075],hl:[1,.66,.38],lip:.35,soft:1},
 dachaman:{b:'g',w:3,low:-.05,front:[.95,.70,.30],brow:1.25},
 streetguy:{b:'g',w:0,brow:1.3},
 saan:{flow:[.10,.30,0],b:'s',w:2,st:[.78,.47,.16,.45],brow:1.3},
 unclu:{tie:1,flow:[.22,.35,.15],b:'f',w:2,grey:.08,nose:.12,jaw:.06,brow:1.35},
 jory:{b:'n',keep:1,brow:1.15,jaw:-.01},
 uncridikolous:{flow:[.30,.70,.28],b:'s',w:1,brow:1.2,tilt:-.3},
 tufflaun:{flow:[.25,.15,0],b:'g',w:2,brow:1.3},
 tonyt:{dome:0.87,b:'g',grey:.5,jaw:.05,brow:1.35,tilt:.5},
 ikemidas:{flow:[.34,.62,.42],b:'f',w:1,st:[.92,.60,.16,.9],brow:1.3},
 zaya:{b:'g',w:3,st:[.58,.03,.05,.62],brow:1.3},
 jlimm:{dome:0.86,b:'g',brow:1.2},
 aelo:{tie:1,flow:[.42,.10,.20,.42],w:1,lip:.3},
 rich:{b:'f',w:3,jaw:.09,nose:.14,brow:1.3,tilt:.6},
 loukane:{flow:[.34,.25,.04],b:'f',w:1,brow:1.25,tilt:-.2},
 jkilla:{flow:[.28,.62,.18],b:'s',w:1,jaw:.05,brow:1.35},
 roro:{dome:0.9,b:'n',w:0,brow:1.1,soft:.4},
 mills:{b:'s',w:3,brow:1.2,tilt:-.4},
 jbooth:{b:'f',w:3,brow:1.35},
 baetresy:{tie:1,flow:[.18,.34,.10,.2],w:2,st:[.95,.74,.27,.42],lip:.45,lipc:[.76,.05,.08]},
 amtrak:{flow:[.34,.38,.14],b:'g',w:1,brow:1.25},
 bigd:{dome:0.86,b:'f',jaw:.12,nose:.1,brow:1.35},
 klazik:{b:'k',jaw:.09,brow:1.3},
 silence:{dome:0.86,b:'f',brow:1.35},
 aliciamonee:{tie:1,bun:[0,1.36,-.36,.50,40],clump:[.13,.62,1.25,4],flow:[.16,.42,.06,.1],w:3,hc:[.93,.56,.15],hl:[1,.86,.50],lip:.4},
 neil:{b:'f',bc:[.24,.10,.06],w:0,brow:1.3},
 malachi:{flow:[.55,.40,.35],b:'f',w:2,brow:1.3},
 tevin:{dome:0.9,b:'f',brow:1.2,tilt:-.3},
 royce:{b:'g',brow:1.15},
 skinny:{b:'f',brow:1.35},
 ember:{tie:1,flow:[.42,1.05,.62,.25],clump:[.085,.36,1.05,4],w:0,st:[.95,.40,.08,.42],hc:[.46,.09,.035],hl:[1,.55,.20],lip:.35},
 djbryan:{dome:0.86,b:'f',bc:[.30,.13,.06],brow:1.3},
 nate:{b:'f',w:3,brow:1.25},
 chapis:{clump:[.12,.62,1.15,4],flow:[.34,.18,.08],w:3,lip:.4},
 chichi:{tie:1,flow:[.30,.62,.34,.25],clump:[.07,.36,1.05,4],st:[.98,.47,.10,.9],w:0,lip:.45,lipc:[.70,.10,.20]},
 bfields:{b:'f',w:3,grey:.3,jaw:.08,nose:.1,brow:1.35},
 djcommando:{dome:0.86,b:'g',jaw:.07,brow:1.35},
 beezy:{dome:0.86,b:'g',brow:1.3},
 ti:{clump:[.10,1.15,1.02,4],flow:[.36,.12,.08],w:3,st:[.72,.40,.12,.10],hl:[1,.74,.30],hc:[.115,.055,.038],lip:.4,eye:.12},
 jay:{b:'g',w:2,brow:1.25},
 arnold:{flow:[.26,.12,.05],b:'g',w:1,brow:1.25},
 capone:{dome:0.86,b:'f',bc:[.42,.24,.11],jaw:.05,brow:1.1},
 coache:{b:'f',w:3,jaw:.08,brow:1.2},
 dna:{dome:0.95,b:'f',grey:.75,brow:1.25},
 diamond:{b:'n',w:0,brow:1.2,soft:.3},
 ejswavv:{b:'g',w:3,afro:1,hc:[.30,.15,.10],hl:[.72,.42,.28],brow:1.2},
 felixjones:{b:'s',w:0,brow:1.15},
 heath:{dome:0.9,b:'m',bc:[.40,.19,.08],w:0,brow:.95},
 jbiii:{b:'f',w:3,brow:1.3},
 jilla:{b:'g',w:3,brow:1.2},
 kelz:{b:'s',w:3,brow:1.3},
 mrchampman:{b:'g',w:3,brow:1.25},
 otbkb:{b:'f',grey:.45,brow:1.35},
 omenblack:{dome:0.88,b:'m',bc:[.38,.16,.06],jaw:.05,brow:.92},
 oxmccoy:{dome:0.88,b:'m',bc:[.30,.19,.13],jaw:.07,brow:1.1},
 souljagp:{dome:0.86,b:'m',bc:[.27,.14,.07],w:3,brow:1.0}
};
const face61=(()=>{
 const S=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},G=(a,b)=>Math.exp(-a*a-b*b);
 // One smooth field moves skin, lids, lashes, brows, lips and beard together, so nothing separates when the face acts.
 function field(m,o){
  const ex=m.iris[0],ey=m.iris[1],ny=m.nose[1],mx=m.mouth[0],my=m.mouth[1],F=m.female;
  const close=(F?.13:.27)+(o.eye||0),tilt=F?.035:.018,jaw=(F?-.03:.02)+(o.jaw||0),nose=(F?-.04:.08)+(o.nose||0),lip=F?(o.lip||.2):.22;
  return (x,y,z)=>{
   const s=Math.sign(x)||1,a=Math.abs(x),front=S(.18,.5,z);let X=a,Y=y,Z=z;
   const e=front*G((a-ex)/.27,(y-ey)/.15);
   Y+=-(y-ey)*close*e+tilt*e*(a-ex)/.2;                       // narrowed, slightly upswept eye
   Z-=.018*front*G((a-ex)/.16,(y-ey+.02)/.09);                 // deeper socket
   Z+=(F?.008:.034)*front*G((a-ex+.02)/.26,(y-ey-.15)/.075);   // brow ridge
   const cb=front*G((a-.46)/.15,(y+.13)/.12);X+=(F?.018:.022)*cb;Z+=.022*cb;            // cheekbone
   X-=.028*S(.2,.6,z)*G((a-.44)/.17,(y+.42)/.14);              // hollow under it
   const j=S(-.28,-.62,y)*S(-.5,.1,z);X*=1+jaw*j;              // jaw
   const c=G(a/.2,(y-m.chin+.13)/.13)*front;Z+=(F?0:.03)*c;Y-=(F?0:.015)*c;
   X*=1+nose*front*G(a/.17,(y-ny-.03)/.09)*S(.6,.72,z);         // nostril wings
   Z+=(F?-.012:.012)*G(a/.07,(y-ny-.05)/.07)*S(.6,.75,z);
   const l=front*G(a/(mx*1.1),(y-my)/.11);Y+=(y-my)*lip*l;Z+=.014*l; // fuller lips
   return [s*X,Y,Z];
  };
 }
 // Hats. Rounder crowns, curved peaks, and brims as wide as the portraits draw them.
 const crop73=new Set('souljagp jlimm dna klazik royce roro malachi tufflaun jbiii dachaman'.split(' ')),low73={};
 const hats={};for(const [k,l] of Object.entries({cap:'uncridikolous tufflaun jlimm roro bigd silence malachi tevin djbryan capone souljagp',dome:'beezy',wide:'otbkb loukane',bucket:'klazik royce'}))for(const i of l.split(' '))hats[i]=k;
 function brim(part,type){
  const p=part.attributes.position[0],pr=part.attributes.props[0],n=p.length/3;
  for(let i=0;i<n;i++){let x=p[i*3],y=p[i*3+1],z=p[i*3+2];const g=pr[i*4];if(!(g===7||g===1&&y>.36&&Math.hypot(x,z)>.45))continue;
   const r=Math.hypot(x,z);
   if(type==='cap'||type==='dome'){
    const u=S(.55,1.18,y),k=1-.20*u*u;x*=k;z=z*k-.03*u;y-=.05*u*u*S(.2,.8,r);               // dome instead of a drum
    if(type==='cap'&&z>.86&&y<.62){const d=S(.86,1.38,z);y-=.055*d*Math.min(1,(x/.55)**2)+.022*d;}          // curved, dipped peak
   }else if(type==='wide'){
    const o=S(.90,1.08,r);x*=1+.30*o;z*=1+.24*o;const q=Math.atan2(x,z);y+=o*(.055*Math.sin(q)*Math.sin(q)-.040*Math.max(0,Math.cos(q)));
    const u=S(.62,1.2,y)*(1-o);x*=1-.13*u;z*=1-.06*u;y-=.07*u*Math.exp(-((x/.20)**2))*S(.9,1.18,y);          // pinched crown
   }else{const o=S(.86,1.22,r);y-=.19*o;x*=1+.05*o;z*=1+.05*o;const u=S(.45,1.18,y);x*=1-.13*u;z*=1-.13*u}
   p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;}
 }
 function shape(parts,id,m){
  const o=cast61[id]||{};if(!m.iris)return parts;
  const f=field(m,o),F=m.female,h=.004;
  for(const part of parts){
   if(part.k===0&&crop73.has(id)){const P=part.attributes.position[0],R=part.attributes.props[0];let lo=9;for(let i=0;i*3<P.length;i++)if(R[i*4]===5&&P[i*3+2]<-.25&&P[i*3+1]<lo)lo=P[i*3+1];if(lo<1)low73[id]=lo;if(id==='dachaman'&&lo<1)for(let i=0;i*3<P.length;i++)if(R[i*4]===5&&P[i*3+2]<.1&&P[i*3+1]<lo+.30){const f=1-S(.04,.30,P[i*3+1]-lo),k=1-.10*f;P[i*3]*=k;P[i*3+2]*=k}}
   if(part.k===0&&hats[id])brim(part,hats[id]);
   if(part.k>2)continue;
   const p=part.attributes.position[0],pr=part.attributes.props[0],n=p.length/3,keep=part.k===0;
   const deltas=[];for(let j=0;j<6;j++)if(part.attributes['d'+j])deltas.push(part.attributes['d'+j][0]);
   // Brow bar: find the centre line first, then thicken around it and drive the inner end down.
   const bins=[...Array(12)].map(()=>[9,-9]);
   const brow=i=>part.k===1&&pr[i*4]===1&&pr[i*4+1]===0&&p[i*3+1]>-.05&&p[i*3+2]>.3;
   for(let i=0;i<n;i++)if(brow(i)){const b=bins[Math.min(11,Math.abs(p[i*3])*18|0)];b[0]=Math.min(b[0],p[i*3+1]);b[1]=Math.max(b[1],p[i*3+1])}
   for(let i=0;i<n;i++){
    let x=p[i*3],y=p[i*3+1],z=p[i*3+2];
    if(o.dome&&y>.18){const e=y-.18;y=p[i*3+1]=.18+e*(o.dome+(1-o.dome)*S(.5,0,e)*.6);const w=1+.035*S(.1,.5,e);x=p[i*3]=x*w}
    if(keep&&(pr[i*4]!==1||y>.45||z<.25))continue;
    const X0=x,Y0=y,Z0=z;let q=f(x,y,z);
    // Carry the morph targets through the same field.
    for(const d of deltas){const a=d[i*3]*4e-5,b=d[i*3+1]*4e-5,c=d[i*3+2]*4e-5;if(!a&&!b&&!c)continue;const r=f(X0+a,Y0+b,Z0+c);d[i*3]=(r[0]-q[0])/4e-5;d[i*3+1]=(r[1]-q[1])/4e-5;d[i*3+2]=(r[2]-q[2])/4e-5}
    if(brow(i)){
     const a=Math.abs(x),b=bins[Math.min(11,a*18|0)],mid=(b[0]+b[1])/2,t=S(.04,.6,a),ang=F?.25:1+(o.tilt||0);
     q[1]+=(y-mid)*((F?1.12:o.brow||1.25)-1)*(1-.55*t)-(F?.012:.03)-ang*.035*(1-S(.05,.3,a))+(F?.012:0)*S(.3,.5,a);
     q[2]+=F?.004:.014;
    }
    p[i*3]=q[0];p[i*3+1]=q[1];p[i*3+2]=q[2];
   }
  }
  return hair61.rebuild(parts,id,o);
 }
 const wrap={n:0,s:1,g:2,f:3,m:4,k:0},rgb=(c,d)=>c||d;
 function dress(u,id,m){
  const o=cast61[id]||{};if(!m.iris)return;
  Object.assign(u,{
   tone73:[0,0,0],ear73:[0,0,0,0],mouth61:[m.mouth[0],m.mouth[1],m.chin,m.iris[1]],
   beard61:[wrap[o.b]||0,o.grey||0,m.female?1:0,m.age||0],
   weave61:[o.keep?-1:o.clump?0:o.w??0,o.st?o.st[3]:0,o.hc?1:0,crop73.has(id)?2:o.soft||0],
   mark61:print61.mark(id),marked61:print61.marked(id)?1:0,
   lip61:o.lipc?[...o.lipc,.8]:[0,0,0,0],
   beardInk61:o.bc||[.065,.038,.037],
   hairInk61:rgb(o.hc,[.05,.035,.045]),hairLit61:rgb(o.hl,[.42,.36,.42]),streak61:o.st?o.st.slice(0,3):[0,0,0]
  });
 }
 const head=`uniform vec3 tone73;uniform vec4 ear73;uniform vec4 mouth61,beard61,weave61,lip61;uniform sampler2D mark61;uniform float marked61;uniform vec3 beardInk61,hairInk61,hairLit61,streak61;
 float edge61(float e,float v){float w=clamp(fwidth(v)*.75,.0015,.2);return smoothstep(e-w,e+w,v);}
 float hash61(float x){return fract(sin(x*127.1)*43758.5453);}
 float noise61(float x){float i=floor(x),f=fract(x);return mix(hash61(i),hash61(i+1.),f*f*(3.-2.*f));}
 float ink61(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);float r=length(p-a-d*t);float k=w*(1.-.85*t)*smoothstep(-.05,.18,t);float f=max(fwidth(r),.001);return 1.-smoothstep(k-f,k+f,r);}
 `;
 const paint=`
 bool full61=beard61.x>0.;
 float far61=clamp(length(fwidth(local.xy))*26.,0.,1.);
 // Beard and brow meshes: drop the clay goatee, give the full beard real strands.
 bool chin61=floor(kind.z+.5)==1.&&floor(kind.w+.5)==0.&&g==1.&&sty<1.5&&local.y<-.16;
 bool brow61=floor(kind.z+.5)==1.&&floor(kind.w+.5)==0.&&g==1.&&sty<.5&&local.y>=-.16;
 if(chin61&&beard61.x>.5&&beard61.x<2.5)discard;
 vec3 beardBase61=mix(color,vec3(dot(color,vec3(.34,.5,.16))),dot(color,vec3(.33))<.16?.75:.12);
 float ang61=atan(abs(local.x),max(local.z,.0001));
 if(chin61){
  float s=sin(ang61*74.+local.y*31.+2.*sin(local.y*13.+ang61*5.)),q=sin(ang61*131.-local.y*47.+3.*sin(ang61*17.));
  vec3 b=beardBase61*(.62+.5*band(-.2,.5,d));
  b*=1.-.42*band(.2,.8,s)*(1.-far61);
  b+=(beardBase61*.75+vec3(.05,.035,.03))*band(.72,.95,q)*band(.05,.6,d);
  b=mix(b,vec3(.60,.58,.58)*(.55+.6*band(-.1,.6,d)),beard61.y*band(-.1,.5,q+.35*s+beard61.y)*mix((1.-band(.35,1.05,ang61))*(1.-band(-.88,-.60,local.y)),1.,band(.5,.75,beard61.y)));
  c=b*(1.-.5*(1.-band(.02,.2,n.z)));
 }
 if(brow61){
  float s=sin(abs(local.x)*150.-local.y*120.);
  c=mix(mix(color,vec3(.055,.028,.025),.55),beardInk61*.62,band(.12,.2,beardInk61.r))*(1.-.20*band(.1,.8,s)*(1.-far61));
  c+=vec3(.10,.06,.045)*band(.1,.6,d)*band(.3,.9,-s);
 }
 if(skin&&beard61.w>-1.){
  vec2 p=vec2(abs(local.x),local.y);float x=local.x,y=local.y,F=beard61.z;
  float front=band(.12,.42,local.z),b=irisBox.x,ey=irisBox.y,ny=features.y,mx=mouth61.x,my=mouth61.y,cy=mouth61.z;
  float hurt=max(condition.x,condition.y);
  bool one73=tone73.x>0.;
  vec3 tone=one73?tone73:mix(vec3(dot(skinBase,vec3(.3,.5,.2))),skinBase,1.16);
  vec3 shade=tone*(one73?vec3(.655,.505,.535):vec3(.60,.455,.47)),deep=tone*(one73?vec3(.40,.265,.30):vec3(.36,.225,.25)),lite=one73?min(tone*vec3(1.16,1.215,1.225)+.012,vec3(1.04)):mix(tone,vec3(1.,.84,.64),.36),hot=mix(tone,vec3(1.,.95,.88),one73?.62:.74);
  // Planes of the face expressed as light, then cut into cel shapes.
  float L=.50+.46*d;
  float lit=x<0.?1.:0.;
  L+=.20*gauss((p-vec2(.37,-.10))/vec2(.17,.085));
  float hol=(p.x-.35)-(y+.50)*.60;L-=(.30-.20*F)*band(-.01,.10,hol)*(1.-.62*lit)*band(-.95,-.75,y);
  L-=(.52-.34*F)*gauss((p-vec2(b-.02,ey+.115))/vec2(.21,.052));
  L-=(.30-.2*F)*gauss((p-vec2(.09,ey+.03))/vec2(.055,.10));
  L-=(1.-lit)*(.52-.22*F)*band(.028,.05,p.x+.10*(y-ny))*(1.-band(.10,.15,p.x+.22*(y-ny)))*band(ny-.03,ny+.03,y)*(1.-band(ey+.02,ey+.16,y));
  L-=.55*gauss((p-vec2(.0,ny-.075))/vec2(.12,.035));
  L-=.42*gauss((p-vec2(.0,my-.115))/vec2(mx*.55,.03));
  L-=(.20-.14*F)*band(.50,.66,p.x)*band(.05,.3,y);
  L-=.24*band(cy+.16,cy-.04,y);
  L+=.12*gauss((p-vec2(.0,.42))/vec2(.33,.17));
  L+=.10*gauss((p-vec2(.0,cy+.17))/vec2(.12,.08));
  float mid=edge61(.42,L),dark=1.-edge61(.04,L),top=edge61(.86,L);
  vec3 f=mix(shade,tone,mid);f=mix(f,deep,dark*.85);f=mix(f,lite,top);
  // Small hard specular shapes: bridge, tip, cheekbone, brow, forehead, chin.
  float sp=0.;
  sp=max(sp,ink61(vec2(x,y),vec2(-.016,ey-.03),vec2(-.030,ny+.10),.015));
  sp=max(sp,ink61(vec2(x,y),vec2(-.33,-.085),vec2(-.52,-.02),.021)*.95);
  sp=max(sp,ink61(vec2(x,y),vec2(-.15,.40),vec2(-.40,.33),.030)*(1.-.4*F));
  sp=max(sp,ink61(vec2(x,y),vec2(.36,-.075),vec2(.49,-.03),.010)*.6);
  sp*=band(-.25,.15,d);
  f=mix(f,hot,sp*.78);
  // Ink: furrow, crease, wing of the nose, nasolabial fold, tear trough.
  float k=0.;
  k=max(k,(1.-F)*ink61(p,vec2(.045,ey+.085),vec2(.075,ey+.25),.010));
  k=max(k,(1.-F)*.6*ink61(p,vec2(.012,ey+.10),vec2(.030,ey+.19),.006));
  k=max(k,(.75-.35*F)*ink61(p,vec2(b-.15,ey+.085),vec2(b+.17,ey+.105),.007));
  k=max(k,(.8-.35*F)*ink61(p,vec2(features.x*.98,ny-.028),vec2(features.x*.86,ny+.085),.011));
  k=max(k,.95*(1.-edge61(.024,length((p-vec2(features.x*.50,ny-.052))*vec2(.72,1.9)))));
  k=max(k,(.62-.45*F)*ink61(p,vec2(features.x+.035,ny+.02),vec2(mx+.055,my+.055),.009));
  k=max(k,(.55-.4*F)*ink61(p,vec2(b-.14,ey-.115),vec2(b+.10,ey-.135),.007));
  k=max(k,.6*ink61(p,vec2(.0,my-.105),vec2(mx*.42,my-.092),.009));
  k=max(k,band(1.5,2.2,beard61.w)*.4*ink61(p,vec2(.0,.36),vec2(.30,.385),.006));
  f=mix(f,vec3(.10,.028,.035),k*.86);
  if(F>.5){f=mix(f,tone*vec3(1.12,.78,.74),.30*gauss((p-vec2(.40,-.17))/vec2(.17,.10)));
   f=mix(f,vec3(.16,.05,.07),.42*gauss((p-vec2(b+.03,ey+.085))/vec2(.19,.036)));}
  // Drawn beard. Feathered strokes follow the jaw and break up the edge.
  if(full61){
   float ty=beard61.x,A=ang61,nz=noise61(A*46.+y*9.)*.6+noise61(A*97.-y*23.)*.4;
   float line=mix(-.60,-.50,band(.30,.62,A));line=mix(line,-.34,band(.62,.95,A));line=mix(line,.06,band(.95,1.28,A));
   float jaw=band(-.02,.045,line-y+.05*(nz-.5))*(1.-band(1.42,1.62,A));
   float lipgap=1.-band(.86,1.12,length(vec2(x/(mx*.92),(y-my+.012)/.078)));
   float stache=band(.0,.03,(my+.150-.10*band(.0,mx*1.3,p.x)*p.x/mx)-y+.035*(nz-.5))*band(-.02,.02,y-(my-.05-.12*band(mx*.7,mx*1.25,p.x)))*(1.-band(mx*1.02,mx*1.26,p.x+.03*(nz-.5)))*band(.010,.03,p.x+.02*nz);
   float gw=mx*.80+.05*(nz-.5);
   float goat=(1.-band(gw-.02,gw+.03,p.x*(1.+.5*band(my-.1,cy+.1,-y+my+cy+.0))))*band(-.015,.02,my-.115-y+.03*(nz-.5));
   goat=max(goat,(1.-band(.018,.042,abs(p.x-mx*1.02+.02*(nz-.5))))*band(my-.24,my-.16,y)*(1.-band(my+.02,my+.06,y)));
   goat=max(goat,(1.-band(.02,.05,p.x))*band(my-.13,my-.11,y)*(1.-band(my-.075,my-.06,y)));
   float m=ty>1.5&&ty<2.5?max(goat,stache):max(jaw,max(stache,goat));
   m*=1.-lipgap;
   float st=noise61(A*150.+y*40.),st2=noise61(A*63.-y*85.);
   vec3 bi=beardInk61*(.75+.8*band(.0,.6,d));
   bi=mix(bi,bi*1.35+vec3(.13,.095,.085)*.9,band(.70,.95,st)*band(-.1,.5,d)*(1.-far61));
   bi=mix(bi,vec3(.56,.54,.54)*(.6+.5*band(-.1,.5,d)),beard61.y*band(.35,.75,st*.6+st2*.4+.35*beard61.y*band(.15,-.25,y-my)));
   float cover=ty<1.5?m*(.50+.30*st)*(.85-.2*far61):m*(.90+.10*st);
   // Shadow of shaved growth reaches past the drawn hair.
   float halo=band(-.10,.03,line-y)*(1.-band(1.35,1.55,A))*(1.-lipgap)*(ty>1.5&&ty<2.5?.22:.34);
   f=mix(f,f*vec3(.56,.48,.52),halo);
   f=mix(f,bi,cover);
  }
  if(marked61>.5&&local.z>.12){vec4 k=texture2D(mark61,vec2(x/1.4+.5,(y+.6)/1.1));f=f*(1.-k.a)+k.rgb;}
  c=mix(c,f*mix(vec3(1.),keyColor.rgb,one73?.03:.22),front*(1.-.45*hurt));
  // Side of the head keeps the same three tones.
  vec3 sf=mix(shade,tone,edge61(.40,.50+.46*d));sf=mix(sf,lite,edge61(.90,.50+.46*d));
  c=mix(c,sf*mix(vec3(1.),keyColor.rgb,one73?.03:.22),(1.-front)*(one73?1.:.8));
  c+=backColor*.30*band(.72,.96,n.x*.9+n.y*.35)*(1.-band(.1,.5,n.z));
  c*=1.-.62*(1.-band(.02,.15,n.z));
 }
 // Ears: the same skin as the face, with a rolled rim and a dark bowl drawn in.
 if(!skin&&tone73.x>0.&&ear73.z>0.&&g==1.&&abs(sty-1.)<.1&&floor(kind.z+.5)==0.&&floor(kind.w+.5)==0.&&abs(color.r/max(color.g,.02)-skinBase.r/max(skinBase.g,.02))<.20&&abs(color.g/max(color.b,.02)-skinBase.g/max(skinBase.b,.02))<.34){
  vec2 e=vec2((local.z-ear73.y)/ear73.w,(local.y-ear73.x)/ear73.z);
  if(abs(e.x)<1.25&&abs(e.y)<1.25&&abs(local.x)>.42){
   vec3 sh=tone73*vec3(.655,.505,.535),dp=tone73*vec3(.40,.265,.30),li=min(tone73*vec3(1.16,1.215,1.225)+.012,vec3(1.04));
   float out73=dot(n,normalize(normalMatrix*vec3(sign(local.x),.05,.30)));
   vec3 q=mix(sh,tone73,edge61(-.02,d));q=mix(q,li,edge61(.62,d)*.8);
   if(out73>.05){vec2 k=e-vec2(.06,.05);float rr=length(k*vec2(1.02,.96)),ag=atan(k.y,k.x);
    float groove=(1.-edge61(.075,abs(rr-.63)))*edge61(-.2,-k.x+.55*max(k.y,0.)+.10);
    float bowl=1.-edge61(1.,length((e-vec2(.10,-.13))/vec2(.34,.40)));
    float fold=(1.-edge61(.05,abs(e.y-.20-.35*e.x)))*step(-.38,e.x)*step(e.x,.34);
    q=mix(q,sh,max(groove,.8*fold));q=mix(q,dp,bowl);q=mix(q,dp*.6,1.-edge61(1.,length((e-vec2(.20,-.10))/vec2(.13,.18))));}
   c=q*(1.-.55*(1.-band(.02,.15,n.z)));
  }
 }
 // Eyes: heavy lid shadow, warm white, deep iris with one clean catchlight.
 if(abs(sty-8.)<.4){
  float sg=sign(local.x),F=beard61.z;
  vec2 r=vec2((abs(local.x)-irisBox.x)*sg-(eyes.y-eyes.x)*.074,local.y-irisBox.y-(eyes.z-eyes.w)*.034-.004);
  vec2 p=r/(irisBox.zw*mix(.90,1.,F));float v=length(p);
  vec3 w=mix(vec3(1.,.965,.90),vec3(.60,.46,.47),band(.012,.055,r.y+.10*abs(abs(local.x)-irisBox.x)));
  w=mix(w,vec3(.72,.42,.38),.5*band(.10,.17,abs(abs(local.x)-irisBox.x)));
  vec3 i=mix(irisTint*1.55+vec3(.10,.05,.02),irisTint*.38,band(-.55,.45,p.y));
  i=mix(i,vec3(.030,.014,.018),1.-edge61(.47,v));i=mix(i,vec3(.045,.018,.022),edge61(.80,v));
  c=mix(i,w,edge61(1.,v));
  c=mix(c,vec3(1.),1.-edge61(.20,length(p-vec2(-.34,.36))));
  c*=mix(1.,.45,band(.030,.075,r.y));
 }
 if(sty>9.5&&sty<11.5&&lip61.w>0.)c=mix(c,lip61.rgb*(sty>10.5?1.25:.8)*(.7+.5*color.g),lip61.w*(1.-band(.62,1.,color.g)));
 `;
 return {shape,dress,head,low73,paint:paint+hair61.paint,nape(s,id){if(low73[id]!==undefined&&s.uniforms.weave61)s.uniforms.weave61.value[3]=3+low73[id]}};
})();
// ---- Study 61. Clean collar seam: the shirt yoke no longer pushes through the open neckline ----
function collar61(t){
 build61(t);
 const geo=t.skinMesh.geometry,a=geo.attributes,p=a.position,s=a.surface,n=p.count,ix=geo.index.array,u=new Uint32Array(n).map((_,i)=>i),f=i=>{while(u[i]!==i)i=u[i]=u[u[i]];return i};
 for(let i=0;i<ix.length;i+=3){u[f(ix[i])]=f(ix[i+1]);u[f(ix[i+1])]=f(ix[i+2])}
 const parts=new Map();for(let i=0;i<n;i++)if(p.getY(i)>1.49&&p.getY(i)<1.72&&Math.abs(p.getX(i))<.3){const r=f(i);if(!parts.has(r))parts.set(r,[]);parts.get(r).push(i)}
 const all=[...parts.values()],rim=all.filter(v=>v.length===170&&s.getX(v[0])!==1),plate=all.find(v=>v.length===406&&s.getX(v[0])===1),yoke=all.filter(v=>v.length>600&&s.getX(v[0])>1&&s.getX(v[0])<5);
 if(!rim.length||!plate||!yoke.length)return;
 const B=20,low=Array(B).fill(9),R=Array(B).fill(0);let end=0;
 for(const v of rim)for(const i of v){const an=Math.atan2(Math.abs(p.getX(i)),p.getZ(i)),b=an/Math.PI*B|0;low[b]=Math.min(low[b],p.getY(i));R[b]=Math.max(R[b],Math.hypot(p.getX(i),p.getZ(i)));end=Math.max(end,an)}
 for(const v of yoke)for(const i of v){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),an=Math.atan2(Math.abs(x),z);if(an>end+.25)continue;
  const b=Math.min(an,end-.01)/Math.PI*B|0;if(low[b]>8)continue;
  const r=Math.hypot(x,z);
  if(y>low[b]+.013&&r<R[b]-.002)p.setXYZ(i,x*.80,y-.016,z*.80);
 }
 p.needsUpdate=true;
}

// Neck, traps and shoulder caps. Applied in bind space so clothes, skin and chains keep their order.
function build61(t){
 const F=t.profile.female,heavy=t.profile.motion==='heavy',a=t.skinMesh.geometry.attributes,p=a.position,s=a.surface,sk=t.skinMesh.skeleton.bones;
 const S=(u,v,x)=>{x=Math.min(1,Math.max(0,(x-u)/(v-u)));return x*x*(3-2*x)},G=x=>Math.exp(-x*x);
 const kind=sk.map(b=>/Chest|Yoke|Neck|Clav|Wear/.test(b.name)?1:/Shoulder/.test(b.name)?2:0),wide=F?.02:heavy?.17:.11,trap=F?.004:heavy?.030:.022,cap=F?.05:.075;
 for(let i=0;i<p.count;i++){
  const k=kind[a.skinIndex.getX(i)];if(!k)continue;let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const X=Math.abs(x);if(y<1.42||X>.42)continue;
  if(k===1){
   const nk=S(1.64,1.68,y)*(1-S(1.78,1.82,y))*(1-S(.10,.13,X));x*=1+wide*nk;z=z<0?z*(1+wide*.8*nk):z;
   y+=trap*G((X-.105)/.05)*S(1.55,1.65,y)*(1-S(1.67,1.72,y))*(1-S(.03,.11,z));
  }else if(s.getX(i)!==1){
   const c=Math.sign(x)*(F?.170:.200),w=S(1.40,1.57,y)*cap*1.9;x=c+(x-c)*(1-w);z*=1-w*.8;if(y>1.54)y=1.54+(y-1.54)*(F?.86:.74);
  }
  if(t.profile.id==='beezy'&&s.getX(i)===1&&s.getY(i)===1&&y<1.665&&z>0){z*=.86;y-=.012}
  p.setXYZ(i,x,y,z);
 }
}

