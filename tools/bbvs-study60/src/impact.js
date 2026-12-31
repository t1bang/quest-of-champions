// Study 60 • Impact. Stage damage that hurts, material-aware rubble, cel smoke and body motion.
var impact60=(()=>{
 const CARRY=5.5,MAX=720,V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const pool=[],fires=[],queue=[];let wear=0,cursor=0,seed=60607;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296,R=(a,b)=>a+(b-a)*rnd();
 // kind: 0 cel smoke, 1 flame lick, 2 ember, 3 chip or paper, 4 wind streak
 const geo=new It.InstancedBufferGeometry(),quad=new It.PlaneGeometry(1,1);geo.index=quad.index;geo.setAttribute('position',quad.attributes.position);geo.setAttribute('uv',quad.attributes.uv);
 const buf=(name,n)=>{const a=new It.InstancedBufferAttribute(new Float32Array(MAX*n),n).setUsage(It.DynamicDrawUsage);geo.setAttribute(name,a);return a};
 const A={at:buf('at',4),look:buf('look',4),ink:buf('ink',3),run:buf('run',3)};
 const soft75={value:0},mat=new It.ShaderMaterial({uniforms:{soft75},transparent:true,depthWrite:false,blending:It.CustomBlending,blendSrc:It.OneFactor,blendDst:It.OneMinusSrcAlphaFactor,
  vertexShader:`attribute vec4 at,look;attribute vec3 ink,run;varying vec2 q;varying vec4 L;varying vec3 C;
   void main(){q=uv*2.-1.;L=look;C=ink;vec4 o=viewMatrix*vec4(at.xyz,1.);float s=sin(look.w),c=cos(look.w);vec2 p=position.xy;
    if(look.x>3.5||(look.x>1.5&&look.x<2.5)){vec3 v=mat3(viewMatrix)*run;vec2 d=normalize(v.xy+vec2(1e-4));float len=look.x>3.5?min(length(v.xy)*.034,.46):min(length(v.xy)*.03,.2);
     o.xy+=d*p.x*(at.w+len)+vec2(-d.y,d.x)*p.y*at.w*(look.x>3.5?.13:.8);}
    else {p*=at.w;if(look.x>2.5)p.y*=.25+.75*abs(cos(look.w*2.3));o.xy+=vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
    gl_Position=projectionMatrix*o;}`,
  fragmentShader:`varying vec2 q;varying vec4 L;varying vec3 C;uniform float soft75;
   float h7(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float v7(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h7(i),h7(i+vec2(1,0)),f.x),mix(h7(i+vec2(0,1)),h7(i+vec2(1,1)),f.x),f.y);}
   float fb(vec2 p){return v7(p)*.52+v7(p*2.03+7.)*.27+v7(p*4.1+3.)*.14+v7(p*8.3+1.)*.07;}
   float n2(vec2 p,float k){return sin(p.x*3.1+k)+sin(p.y*3.7-k*1.7+p.x*1.4)+.6*sin(p.x*6.3-p.y*5.1+k*2.3);}
   void main(){float age=L.y,k=L.z*37.,add=0.,a=0.;vec3 c=C;
    if(L.x<.5&&soft75>.5){float r=length(q);if(r>1.)discard;vec2 w=q*1.5+vec2(k,k*.7);float f=fb(w+age*.5),f2=fb(w+vec2(-.10,.16)+age*.5),d=(1.-r)*1.55+f-.62-age*.42;a=smoothstep(.0,.60,d)*(1.-r*r)*.95*smoothstep(0.,.10,age)*(1.-age)*(1.-.3*age);float lit=clamp(.62+(f2-f)*2.6+.34*dot(q,vec2(-.45,.80)),.18,1.25);c=C*lit*.80;}
    else if(L.x<.5){float n=n2(q*1.25,k)*.2;float r=length(q)+n*.42;
      float hole=n2(q*2.3+4.,k*1.9)*.27+.5;float cut=mix(-.3,1.08,age*age);
      if(r>.80||hole<cut)discard;
      float lit=dot(q,vec2(-.42,.74))+n*1.1;c*=lit>.30?1.18:lit>-.24?.80:.50;
      if(r>.735||hole<cut+.055)c*=.42;a=.94*(1.-smoothstep(.82,1.,age));}
    else if(L.x<1.5&&soft75>.5){float y=(q.y+1.)*.5,t=age*3.2;float n=fb(vec2(q.x*1.7+k,y*2.2-t))-.5;float x=q.x+n*.9*y,w=.62*pow(max(0.,1.-y),.75)*smoothstep(0.,.14,y);float d=1.-abs(x)/max(w,.02)-.5*age;if(d<=0.)discard;float h=clamp(d*(1.25-.7*y)+n*.4,0.,1.);c=mix(vec3(1.1,.12,.01),vec3(2.2,.75,.10),smoothstep(.1,.5,h));c=mix(c,vec3(3.2,2.2,.9),smoothstep(.5,.95,h));a=smoothstep(0.,.35,d)*(1.-age);add=.75;}
    else if(L.x<1.5){float y=(q.y+1.)*.5,t=age*5.5;float sw=(n2(vec2(q.x*.7,q.y*1.5-t),k)*.17+.10*sin(q.y*5.-t*3.+k))*y;float x=q.x+sw;float w=.66*pow(max(0.,1.-y),.62)*smoothstep(0.,.16,y)*(1.-.35*age);
      float tn=n2(vec2(q.x*3.4,q.y*2.3-t*2.),k*1.3);float r=abs(x)/max(w,.01)+tn*.20*y+max(0.,tn)*.55*smoothstep(.35,1.,y)+.75*age*age*y;if(r>1.)discard;
      c=r<.34?vec3(2.1,1.75,.85):r<.58?vec3(1.85,.98,.16):r<.82?vec3(1.5,.40,.035):r<.94?vec3(.78,.085,.012):vec3(.10,.012,.01);a=1.-smoothstep(.80,1.,age);add=.05;}
    else if(L.x<2.5){float r=length(q);if(r>1.)discard;a=(1.-r)*(1.-age);c=mix(C,vec3(3.),smoothstep(.55,0.,r));add=1.;}
    else if(L.x<3.5){if(abs(q.x)>.86||abs(q.y)>.86-.3*q.x*L.z)discard;c*=q.y>.1?1.12:.72;a=1.-smoothstep(.8,1.,age);}
    else {float r=abs(q.y),e=1.-abs(q.x),h=max(0.,1.-r/max(.05,e));a=h*h*smoothstep(0.,.45,e)*smoothstep(0.,.25,age)*(1.-age)*.34;add=.45;}
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add));}`});
 const mesh=new It.Mesh(geo,mat);mesh.name='Study 60 • cel impact';mesh.frustumCulled=false;mesh.renderOrder=6;mesh.visible=false;df.add(mesh);
 const calm=()=>B7.matches,quality=()=>Ra===0?.45:1;
 function put(kind,p,v,size,life,color,o={}){const c=new It.Color(color);if(o.gain)c.multiplyScalar(o.gain);
  const n={kind,p:p.clone(),v:v.clone(),size,life,age:0,c,seed:rnd(),spin:R(-3,3)*(o.spin??1),rot:rnd()*6.28,grow:o.grow??.8,drag:o.drag??2.5,g:o.g??0};
  if(pool.length<MAX)pool.push(n);else{pool[cursor]=n;cursor=(cursor+1)%MAX}}
 // wind left behind a thrown body: always on the side he comes from and round him, never over him
 const w0=V(),w1=V(),w2=V();
 function wake(f){w0.set(f.vx,f.vy,f.vz);const v=w0.length();if(v<1)return;w0.divideScalar(v);w1.set(-w0.z,0,w0.x);if(w1.lengthSq()<.01)w1.set(1,0,0);w1.normalize();w2.crossVectors(w0,w1);const a=rnd()*6.283,r=R(.34,.62),o=Math.max(0,w0.y);
  put(4,V(f.x,f.y+.85,f.z).addScaledVector(w0,-R(.55,.95)-.35*Math.abs(w0.y)).addScaledVector(w1,Math.cos(a)*r).addScaledVector(w2,Math.sin(a)*r*.8),w0.clone().multiplyScalar(v*.22),R(.16,.28),.17,0xf3efe8,{gain:1.1,drag:0,grow:0})}
 // Ground character for each arena: rubble, torn surface, dust and chip colours.
 const wood={rock:[0xb07c46,0x8b5c30,0xc99a5e,0x6d4522,0xa56f3b],top:0xd9481c,deep:0x2a160c,dust:0xe9c79c,chip:0xe2612d,long:1};
 const asphalt={rock:[0x35363c,0x2a2b31,0x46474e,0x3c3c43,0x55565c],top:0x24252b,deep:0x0b0b10,dust:0xa9a6ad,chip:0x5a5a62};
 const court={rock:[0x4c6a78,0x39525f,0x7a7d80,0x5b5e63,0x8b8d90],top:0x2c4a5c,deep:0x10161c,dust:0xb9c3c9,chip:0x4c7f9c};
 const earth={rock:[0x6b4a2c,0x523820,0x7f5b38,0x46301c,0x4d6a2c],top:0x40602a,deep:0x1c120a,dust:0xc4a077,chip:0x5f8a35};
 const brick={rock:[0x8f4a35,0x743a2a,0xa65f46,0x5e5f64,0x83583f],top:0x4a4348,deep:0x140d0e,dust:0xc9a898,chip:0xa65f46};
 const stone={rock:[0x5c5b5b,0x495150,0x766f72,0x525248,0x50575f],top:0x161624,deep:0x0d110d,dust:0xc6bdb4,chip:0x9aa0aa};
 const club={rock:[0x3a3350,0x2c2740,0x4a4166,0x352f4c,0x5a4f78],top:0x2a2145,deep:0x0c0a18,dust:0xb7aecb,chip:0x6a5ba0};
 const mats=[stone,asphalt,earth,brick,club,asphalt,wood,court,asphalt,earth],here=()=>mats[bs.place60?.()??0]||stone;
 function palette(place,S,M,k,m){const w=mats[place]||stone;S.splice(0,S.length,...w.rock);if(w!==stone){k.setHex(w.top);M.setHex(w.deep);m.uniforms.warmDeck.value=0}return !!w.long}
 function smoke(p,n,power,dir,o={}){const w=here(),calm=typeof fin65==='object'&&fin65?.on?.45:1,count=Math.round(n*quality()*calm);
  for(let i=0;i<count;i++){const a=(i+rnd()*.8)/count*6.283,s=R(1.6,4.6)*power*(o.speed||1),v=V(Math.cos(a)*s,R(.2,1.5)*power*(o.lift||1),Math.sin(a)*s);if(dir)v.addScaledVector(dir,R(.4,2.2)*power);
   put(0,p.clone().add(V(Math.cos(a)*.22,R(.04,.22),Math.sin(a)*.22)),v,R(.26,.62)*(.55+.7*power),R(.38,.78)*(.8+.45*power)*(calm<1?.7:1),o.color||w.dust,{grow:1.25,drag:3.6,spin:.4})}}
 function chips(p,n,power,dir,color){const w=here();for(let i=0,c=Math.round(n*quality());i<c;i++){const v=V(R(-3,3),R(2,6.2),R(-3,3)).multiplyScalar(.55+.6*power);if(dir)v.addScaledVector(dir,R(0,2.4));
  put(3,p.clone().add(V(R(-.3,.3),R(.05,.3),R(-.3,.3))),v,R(.035,.10),R(.7,1.5),color??(i%3?w.chip:w.dust),{g:-9.5,drag:.9,spin:3.2,grow:0})}}
 function embers(p,n,color,gain=3){for(let i=0,c=Math.round(n*quality());i<c;i++)put(2,p.clone().add(V(R(-.4,.4),R(0,.5),R(-.4,.4))),V(R(-2.4,2.4),R(1.4,5.6),R(-2.4,2.4)),R(.025,.07),R(.5,1.5),color,{g:-1.6,drag:1.3,grow:-.4,gain})}
 // Every environmental hit goes through here. Training refills, and burns never take the last point.
 // Hits in the same instant (car plus wall, glass plus wall) count once, at the larger value.
 function hurt(f,n,label,floor=0){if(ve!=='fight'||f.ko)return 0;n=Math.round(n);const b=body[f.i];
  if(!floor){if(wn-b.when<.14){const more=Math.max(0,n-b.last);if(more)b.last=n;n=more;label=more?label:null}else{b.when=wn;b.last=n}}
  if(!n)return 0;const was=f.hp;f.hp=Math.max(floor,f.hp-n);if(zt&&f.hp<=0)f.hp=1000;
  f.blink=Math.max(f.blink,.09);stats[f.i]+=Math.max(0,was-f.hp);if(label)Ss(label+' <b>'+(floor?n:b.last)+'</b>',.62);return was-f.hp}
 const stats=[0,0];
 const body=[0,1].map(()=>({s:0,v:0,x:0,z:0,jolt:0,foot:0,trail:0,when:-9,last:0}));
 const squash=(f,k)=>{const b=body[f.i];b.v-=k*15};
 function fissure(p,dir,color,power){const d=V(dir.x,0,dir.z);if(d.lengthSq()<.01)d.set(rnd()-.5,0,rnd()-.5);d.normalize();
  for(let i=1;i<=3;i++){const at=p.clone().addScaledVector(d,i*1.25);at.x+=R(-.35,.35);at.z+=R(-.35,.35);if(Math.abs(at.x)<9.4&&Math.abs(at.z)<6.4)queue.push({t:.07*i,at,power:power*(1-.17*i),color,d})}}
 return {
  palette,stats,pool,fires,
  reset(){pool.length=fires.length=queue.length=0;wear=0;for(const b of body){b.s=b.v=b.jolt=0;b.when=-9}for(const f of Ht)f.splat60=null;mesh.visible=false;stats[0]=stats[1]=0},
  strike(t,f,key,power,dir,point,combo){const heavy=['l','o','launch','t','beam'].includes(key),b=body[f.i];
   b.jolt=heavy?1:.45;b.x=dir.x;b.z=dir.z;squash(f,heavy?.16:.07);squash(t,heavy?-.10:-.04);
   if(heavy){smoke(point.clone().add(V(0,-.05,0)),3,.3,dir,{color:0xf4eee6,speed:.7});embers(point,9,t.col,3)}
   if(f.y<.1&&heavy)smoke(V(f.x,.02,f.z),6,.42,dir)},
  slam(f,power){const p=V(f.x,.03,f.z),d=V(f.vx,0,f.vz);squash(f,.34*power);smoke(p,7,power*.8);chips(p,18,power);
   hurt(f,14+58*power,power>.72?'GROUND SMASH':null);wear+=power;
   if(power>.9||wear>2.6){if(wear>2.6)wear-=2.6;fissure(p,d,f.drive?.color??f.col,power);Ss('STAGE <b>BREAK</b>',.7);embers(p,16,0xff9a3c)}},
  wall(f,power,sx,sz,vx,vz){const n=V(sx?Math.sign(f.x):0,0,sz?Math.sign(f.z):0),p=V(f.x,f.y+.9,f.z).addScaledVector(n,.35),ring=bs.place60?.()===6;
   squash(f,.42*power);smoke(p,7,power*.75,n.clone().negate());chips(p,ring?6:22,power,n.clone().negate());wear+=power*.7;
   hurt(f,30+72*power,ring?'ROPE WHIP':'WALL SMASH');
   // Ropes throw the fighter back in. Solid walls hold them for a beat, then let go.
   if(ring){f.vx=sx?-vx*.62:f.vx;f.vz=sz?-vz*.62:f.vz;f.vy=Math.max(f.vy,3.1);f.stun=Math.max(f.stun,.5)}
   else if(power>.55){f.splat60={t:.21,x:f.x,y:f.y,z:f.z,vx:f.vx,vz:f.vz};f.stun=Math.max(f.stun,.62);Qs=Math.max(Qs,.085)}},
  // Signs, barriers and glass: shards cut whoever was thrown through them.
  shatter(at,width,height,fg,bg,power=.7){for(let i=0;i<3;i++)chips(at.clone().add(V(R(-.5,.5)*width,R(-.5,.5)*height,0)),7,.9,null,i%2?fg:bg);smoke(at,6,.45);
   for(const f of Ht)if((f.drive||f.stun>0)&&Math.hypot(f.x-at.x,f.z-at.z)<2.1&&!f.cut60){f.cut60=.5;hurt(f,26+20*power,'SMASHED THROUGH')}},
  blast(x,z,wreck){const p=V(x,.35,z);chips(p,14,.8,null,0xc9d3dc);if(!wreck){smoke(p,6,.6);return}
   smoke(p,18,1.15,null,{color:0x4a4247,lift:2.6});smoke(p,9,.9,null,{color:0xffa24a,lift:2.1,speed:.6});embers(p,46,0xff7a22,4);
   for(let i=0;i<16;i++)put(1,p.clone().add(V(R(-.8,.8),R(0,.7),R(-.8,.8))),V(R(-1.4,1.4),R(1.6,4),R(-1.4,1.4)),R(.8,1.7),R(.35,.75),0xffffff,{grow:.7,drag:2,spin:.1});
   k0=Math.max(k0,.12);d0=1.3;Qs=Math.max(Qs,.1);Un(90,24,.7,.5);Un(1800,200,.5,.3);
   const ix=cl(x,-8.7,8.7),iz=cl(z,-5.7,5.7);fires.push({x:ix,z:iz,r:1.25,t:4.2,e:0,b:[0,0]});if(fires.length>3)fires.shift();
   for(const f of Ht){const d=Math.hypot(f.x-x,f.z-z);if(d<3.4&&f.y<2.4){const k=1-d/3.4,u=V(f.x-x,0,f.z-z).normalize();hurt(f,46+64*k,'CAR BLAST');
     f.vx+=u.x*(4+7*k);f.vz+=u.z*(4+7*k);f.vy=Math.max(f.vy,3.4+4*k);f.att=null;f.guard=false;f.stun=Math.max(f.stun,.55);f.hitDuration=f.stun;f.reaction='launch';squash(f,-.2)}}},
  // The hit flash used to freeze on a knocked-out fighter through the result screen.
  fade(dt){if(ve==='round'||ve==='result')for(const f of Ht)f.blink=Math.max(0,f.blink-dt)},
  // Fight clock only, so hitstop and pause freeze it with everything else.
  tick(dt){soft75.value=real75.on()?1:0;for(let i=queue.length-1;i>=0;i--){const q=queue[i];if((q.t-=dt)<=0){queue.splice(i,1);bs.hit(q.at,cl(q.power,.3,1),q.color,'slam',q.d);smoke(q.at,6,q.power,q.d);chips(q.at,9,q.power);k0=Math.max(k0,.05)}}
   for(const f of Ht){const b=body[f.i],h=f.splat60;f.cut60=Math.max(0,(f.cut60||0)-dt);
    if(h){h.t-=dt;f.x=h.x;f.z=h.z;f.y=Math.max(0,h.y-.05*(1-h.t/.21));f.vx=f.vz=f.vy=0;if(h.t<=0){f.vx=h.vx;f.vz=h.vz;f.splat60=null}}
    let v=Math.hypot(f.vx,f.vz);
    // Hard blowbacks keep their speed on the way out, so the edge of the stage is in reach.
    if(f.drive&&f.stun>0&&!h&&!(f.arc70&&f.y>.02)&&v>2.4&&v<17&&(f.x*f.vx+f.z*f.vz)>0){const k=Math.exp(CARRY*dt*(.35+.65*(f.drive.power||0)));f.vx*=k;f.vz*=k;v*=k}
    if(f.drive&&(v>4||Math.abs(f.vy)>5)&&(b.trail-=dt)<=0){b.trail=.028;wake(f);
     if(f.y<.35)smoke(V(f.x,.03,f.z),1,.4)}
    if(f.y<=.01&&!f.stun&&(f.dash>0||f.pursuit>0||v>6)&&(b.foot-=dt)<=0){b.foot=.055;put(0,V(f.x-f.vx*.03,.09,f.z-f.vz*.03),V(-f.vx*.12,.5,-f.vz*.12),R(.2,.34),R(.26,.42),here().dust,{grow:1.2,drag:3,spin:.3})}}
   this.burn(dt);
   this.flow(dt)},
  // Wrecks keep burning through the win banner. Only the live fight takes damage from them.
  burn(dt){
   for(let i=fires.length-1;i>=0;i--){const q=fires[i];q.t-=dt;if(q.t<=0){fires.splice(i,1);continue}
    if((q.e-=dt)<=0){q.e=.045/quality();const a=rnd()*6.283,r=Math.sqrt(rnd())*q.r*cl(q.t*1.5,.3,1);put(1,V(q.x+Math.cos(a)*r,.24,q.z+Math.sin(a)*r),V(0,R(.7,1.7),0),R(.42,.85),R(.35,.62),0xffffff,{grow:.1,drag:.5,spin:.05});
     if(rnd()<.3)put(0,V(q.x+Math.cos(a)*r,.9,q.z+Math.sin(a)*r),V(R(-.2,.2),R(1,1.8),0),R(.3,.5),R(.7,1.2),0x3b353b,{grow:1.3,drag:.4,spin:.3});if(rnd()<.5)embers(V(q.x,.3,q.z),1,0xff8a2a,4)}
    if(ve==='fight')for(const f of Ht){q.b[f.i]-=dt;if(f.y<.5&&q.b[f.i]<=0&&Math.hypot(f.x-q.x,f.z-q.z)<q.r){q.b[f.i]=.34;hurt(f,9,'BURN',1);embers(V(f.x,.5,f.z),5,0xff8a2a,4)}}}},
  flow(dt){let n=0;for(let i=pool.length-1;i>=0;i--){const p=pool[i];p.age+=dt;if(p.age>=p.life){pool[i]=pool.at(-1);pool.pop();continue}
    const d=Math.exp(-p.drag*dt);p.v.x*=d;p.v.z*=d;if(!p.g)p.v.y*=d;p.v.y+=p.g*dt;p.p.addScaledVector(p.v,dt);
    if(p.kind===3&&p.p.y<.03){p.p.y=.03;p.v.set(0,0,0);p.spin=0}p.rot+=p.spin*dt}cursor=0;
   for(const p of pool){const u=p.age/p.life,w=p.size*Math.max(.05,1+p.grow*(1-(1-u)*(1-u)));A.at.setXYZW(n,p.p.x,p.kind?p.p.y:Math.max(p.p.y,w*.40),p.p.z,w);A.look.setXYZW(n,p.kind,u,p.seed,p.rot);A.ink.setXYZ(n,p.c.r,p.c.g,p.c.b);A.run.setXYZ(n,p.v.x,p.v.y,p.v.z);n++}
   geo.instanceCount=n;mesh.visible=n>0;if(n)for(const k in A)A[k].needsUpdate=true},
  // Study 65: rock and sparks lifted by a beam struggle, and the burst behind a cinematic hit.
  storm65(p,cb,time){const w=here();for(let i=0;i<(Ra===0?1:2);i++){const f=cb[i%2].f,a=rnd()*6.283,r=R(.5,2.9),q=V(p.x+Math.cos(a)*r,.05,p.z+Math.sin(a)*r);if(rnd()<.55)put(3,q,V(R(-.5,.5),R(1.4,4.2),R(-.5,.5)),R(.05,.15),R(.6,1.3),w.rock[(rnd()*w.rock.length)|0],{g:.6,drag:.8,spin:2,grow:0});
    put(2,p.clone().add(V(R(-.4,.4),R(-.4,.4),R(-.4,.4))),V(R(-7,7),R(-3,7),R(-7,7)),R(.03,.07),R(.25,.6),f.col,{drag:1.6,grow:-.4,gain:3.4});if(rnd()<.3)put(0,q,V(Math.cos(a)*3.4,R(.3,1),Math.sin(a)*3.4),R(.3,.6),R(.4,.7),w.dust,{grow:1.3,drag:2.6,spin:.4})}k0=Math.max(k0,.012+.00012*time)},
  // Study 67: body falls, footfalls, sweat, broken props.
  thud67(p,k,v){smoke(p,2+5*k,.22+.42*k,v.lengthSq()>1?v.clone().normalize():null);if(k>.35)chips(p,2+8*k,.4+.4*k)},
  step67(p){if(rnd()<.6)smoke(V(p.x,.02,p.z),1,.16)},
  sweat67(p,dir,q){const n=Math.round((4+7*q)*quality());for(let i=0;i<n;i++)put(2,p.clone(),V(dir.x*R(1,4.5)+R(-1.4,1.4),R(.6,3.4),dir.z*R(1,4.5)+R(-1.4,1.4)),R(.014,.034),R(.28,.6),0xe8f6ff,{g:-9,drag:1.1,grow:-.3,gain:1.25})},
  crash67(p,dir,cols,k){for(const c of cols)chips(V(p.x,p.y+.1,p.z),5+5*k,.6+.5*k,dir,c);smoke(V(p.x,.06,p.z),4,.5,dir)},
  crashHurt67(f,n){hurt(f,n,'CRASH')},
  burst65(p,power,dir,f,floor){smoke(V(p.x,.05,p.z),2+4*power,.45+.4*power,floor?null:dir);chips(V(p.x,.1,p.z),6+18*power,.6+.6*power,dir);embers(p,10+26*power,f.col,3.6)},
  slam65(p,dir,color){for(let i=0;i<4;i++){const a=i*1.571+.4;fissure(p,V(Math.cos(a),0,Math.sin(a)),color,1)}smoke(p,9,.9);chips(p,40,1.2)},
  // Presentation only: squash, stretch and the hitstop rattle. Never written back to the fight.
  pose(f,dt){const b=body[f.i],p=f.profile;if(!f.root.visible)return;
   if(ve!=='fight'&&ve!=='round'&&ve!=='pause'){if(b.s||b.v){b.s=b.v=0;const u=f.uni73;u?f.root.scale.setScalar(u):f.root.scale.set(p.build,p.height,1+.55*(p.build-1))}return}
   if(ve!=='pause'&&Qs<=0){const n=Math.max(1,Math.ceil(dt*180)),h=dt/n;for(let i=0;i<n;i++){b.v+=(-430*b.s-23*b.v)*h;b.s+=b.v*h}b.s=cl(b.s,-.2,.2);b.jolt*=Math.exp(-dt*16)}
   const air=!f.splat60&&f.y>.2?cl(Math.abs(f.vy)*.0065,0,.075):0,k=(calm()?.35:1)*(b.s+air),w=1-k*.55;
   if(f.uni73)f.root.scale.set(f.uni73*w,f.uni73*(1+k),f.uni73*w);else f.root.scale.set(p.build*w,p.height*(1+k),(1+.55*(p.build-1))*w);
   if(Qs>0&&b.jolt>.05&&!calm()){const s=Math.sin(Qs*330)*.042*b.jolt;f.root.position.x+=b.x*s;f.root.position.z+=b.z*s}
   f.root.updateMatrixWorld(true)}
 }
})();
