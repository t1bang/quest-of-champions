// ---- Study 67. Living stages: loose objects with weight, litter in the air, birds, camera flashes, a crowd that reacts. ----
var env67=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));let seed=6701;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296,R=(a,b)=>a+(b-a)*rnd(),low=()=>Ra===0,calm=()=>B7.matches;
 const root=new It.Group();root.name='Study 67 • loose stage';df.add(root);
 // ---- simple models: [shape, size, place, turn, colour] ----
 const B=(w,h,d,x,y,z,c,r=[0,0,0])=>['b',[w,h,d],[x,y,z],r,c],C=(a,b,h,x,y,z,c,r=[0,0,0],n=9)=>['c',[a,b,h,n],[x,y,z],r,c],S=(q,x,y,z,c,s=[1,1,1])=>['s',[q,s],[x,y,z],[0,0,0],c],T=(q,t,x,y,z,c,r=[0,0,0])=>['t',[q,t],[x,y,z],r,c],H=Math.PI/2;
 const box=(w,h,d,c,c2)=>[B(w,h,d,0,0,0,c),B(w*1.02,h*.10,d*1.02,0,h*.22,0,c2),B(w*.2,h*1.01,d*1.02,0,0,0,c2)];
 // name: half size, weight, breaks (0 = never), parts, shard colours, sound pitch
 const kit={
  cone:{h:[.17,.30,.17],m:3,b:0,s:[0xf0641e,0xffffff],n:420,g:[B(.36,.05,.36,0,-.275,0,0xe2541a),C(.035,.15,.55,0,.02,0,0xf26a22),C(.085,.115,.13,0,.02,0,0xf7f2ea)]},
  crate:{h:[.30,.26,.26],m:9,b:7,s:[0xb07c46,0x8b5c30,0xd0a366],n:190,g:[B(.60,.52,.52,0,0,0,0xa8743e),B(.62,.09,.54,0,.2,0,0xcf9d5e),B(.62,.09,.54,0,-.2,0,0xcf9d5e),B(.09,.52,.54,.25,0,0,0xc08d50),B(.09,.52,.54,-.25,0,0,0xc08d50)]},
  carton:{h:[.25,.20,.20],m:2,b:5,s:[0xc89a62,0xe0bb86,0xa97d49],n:140,g:[B(.5,.4,.4,0,0,0,0xc6975d),B(.5,.405,.07,0,0,0,0xe6cda2),B(.2,.12,.405,.08,-.02,0,0xb3834b)]},
  barrel:{h:[.27,.40,.27],m:16,b:0,s:[0x8f3b2b],n:95,g:[C(.25,.25,.78,0,0,0,0xa83c2c,[0,0,0],12),C(.27,.27,.05,0,.2,0,0x6f2419,[0,0,0],12),C(.27,.27,.05,0,-.2,0,0x6f2419,[0,0,0],12),C(.23,.23,.02,0,.39,0,0xd0634c,[0,0,0],12)]},
  oats:{h:[.26,.36,.26],m:8,b:8,s:[0xd9b26b,0xf1dba6,0x2f4f8f],n:130,g:[C(.24,.24,.7,0,0,0,0x2f55a0,[0,0,0],12),C(.25,.25,.24,0,.02,0,0xf2e3bd,[0,0,0],12),C(.255,.255,.06,0,.33,0,0xd8483a,[0,0,0],12),C(.12,.12,.02,0,.02,.245,0xd8483a,[H,0,0],10)]},
  sack:{h:[.27,.17,.20],m:7,b:9,s:[0xd8c08e,0xefe0b8],n:80,g:[S(.2,0,0,0,0xd2b983,[1.32,.82,1]),S(.09,.27,.02,0,0xb99d64,[.7,.9,.7])]},
  can:{h:[.22,.34,.22],m:5,b:0,s:[0x6d7a80],n:260,g:[C(.21,.18,.64,0,-.01,0,0x64747b,[0,0,0],11),C(.225,.225,.05,0,.31,0,0x8fa0a6,[0,0,0],11),C(.17,.17,.02,0,.33,0,0x22282c,[0,0,0],11),C(.205,.205,.03,0,.1,0,0x54636a,[0,0,0],11)]},
  pot:{h:[.23,.34,.23],m:7,b:5.5,s:[0xb9583a,0x8f3f28,0x4b3320,0x4f8a3c],n:230,g:[C(.21,.15,.32,0,-.17,0,0xc0603f,[0,0,0],10),C(.235,.235,.06,0,0,0,0xa84e31,[0,0,0],10),S(.2,0,.17,0,0x4f8f42,[1.1,.85,1.1]),S(.12,.12,.27,.05,0x67a84f),S(.11,-.11,.25,-.06,0x5b9a49),S(.045,.05,.36,.1,0xf26a8a),S(.045,-.12,.33,.05,0xffd05a),S(.045,.15,.3,-.09,0xf26a8a)]},
  chair:{h:[.23,.42,.24],m:5,b:0,s:[0x8c98a4],n:330,g:[B(.42,.04,.38,0,-.02,.02,0x5b6b80),B(.42,.24,.035,0,.28,-.19,0x5b6b80),...[-1,1].flatMap(x=>[B(.035,.84,.035,x*.2,0,-.2,0xaeb9c4),B(.035,.42,.035,x*.2,-.21,.2,0xaeb9c4)])]},
  bistro:{h:[.34,.36,.34],m:7,b:7,s:[0x2f3a40,0xe9ddc6],n:280,g:[C(.34,.34,.04,0,.33,0,0xeadfc9,[0,0,0],14),C(.03,.03,.64,0,.0,0,0x2f3a40),C(.2,.22,.04,0,-.33,0,0x2f3a40,[0,0,0],12)]},
  speaker:{h:[.27,.40,.25],m:18,b:0,s:[0x22252e],n:75,g:[B(.54,.8,.48,0,0,0,0x242733),C(.19,.19,.03,0,-.13,.245,0x0f1118,[H,0,0],14),C(.09,.09,.05,0,-.13,.25,0x5dd6e6,[H,0,0],10),C(.09,.09,.03,0,.22,.245,0x0f1118,[H,0,0],12),B(.5,.03,.02,0,.37,.245,0xf0428a)]},
  road:{h:[.40,.24,.26],m:16,b:0,s:[0x2b2e3a],n:110,g:[B(.78,.46,.5,0,0,0,0x2a2d3b),...[-1,1].flatMap(x=>[B(.04,.48,.52,x*.385,0,0,0xb7c2cc)]),B(.8,.04,.52,0,.12,0,0xb7c2cc),B(.16,.06,.02,0,0,.255,0xe8eef2)]},
  bag:{h:[.16,.21,.09],m:1,b:4,s:[0xf0568c,0x47c3d6,0xffd257],n:160,g:[B(.32,.40,.17,0,-.01,0,0xf0568c),B(.2,.1,.175,0,0,0,0xfff1d6),T(.075,.012,0,.22,.05,0xfff1d6),T(.075,.012,0,.22,-.05,0xfff1d6)]},
  bag2:{h:[.18,.19,.10],m:1,b:4,s:[0x47c3d6,0xfff1d6],n:170,g:[B(.36,.36,.19,0,-.01,0,0x3fb5c9),B(.38,.06,.195,0,.1,0,0x226f86),T(.08,.012,0,.2,0,0x226f86)]},
  gum:{h:[.17,.44,.17],m:8,b:5,s:[0xd93636,0xffd257,0x55c36a,0x5aa6f0,0xf2f7fa],n:520,g:[C(.17,.18,.05,0,-.41,0,0xb02a2a,[0,0,0],10),C(.04,.05,.4,0,-.2,0,0xc93434),C(.13,.12,.16,0,.05,0,0xd93636,[0,0,0],10),S(.17,0,.24,0,0xf6cf7a),S(.05,.08,.24,.13,0x5aa6f0),S(.05,-.07,.19,.14,0x55c36a),S(.05,.0,.31,.13,0xe85a78),C(.09,.12,.06,0,.41,0,0xd93636,[0,0,0],10)]},
  ball:{h:[.155,.155,.155],m:1.2,b:0,round:1,e:.74,s:[0xe07a2c],n:210,g:[S(.155,0,0,0,0xe0782a),T(.153,.007,0,0,0,0x2c1a12),T(.153,.007,0,0,0,0x2c1a12,[0,H,0]),T(.153,.007,0,0,0,0x2c1a12,[H,0,0])]},
  pack:{h:[.18,.22,.13],m:3,b:0,s:[0x2f6bb0],n:120,g:[B(.34,.42,.22,0,0,0,0x2d68ad),B(.26,.2,.06,0,-.07,.13,0x224f86),B(.34,.03,.225,0,.12,0,0xf5b63c),T(.05,.012,0,.22,0,0x1b2c44)]},
  bottle:{h:[.05,.14,.05],m:.5,b:3,s:[0x8fd4f2,0xffffff],n:640,g:[C(.05,.05,.2,0,-.03,0,0x86cdee),C(.02,.045,.05,0,.09,0,0xb8e6f8),C(.022,.022,.03,0,.125,0,0xf3f6f8)]},
  boom:{h:[.34,.19,.11],m:5,b:7,s:[0x2b2d36,0xc9d2da,0xf5b63c],n:150,g:[B(.66,.34,.2,0,-.01,0,0x2b2f3b),C(.11,.11,.03,-.19,-.02,.105,0xcfd8df,[H,0,0],12),C(.11,.11,.03,.19,-.02,.105,0xcfd8df,[H,0,0],12),C(.05,.05,.04,-.19,-.02,.11,0x1a1c23,[H,0,0],10),C(.05,.05,.04,.19,-.02,.11,0x1a1c23,[H,0,0],10),B(.14,.12,.02,0,-.02,.105,0xf0568c),B(.5,.03,.04,0,.19,0,0xcfd8df)]},
  skate:{h:[.09,.16,.16],m:2,b:0,s:[0xf4f2ec],n:240,g:[B(.12,.2,.14,0,.06,-.05,0xf6f3ec),B(.12,.09,.28,0,-.03,.02,0xf6f3ec),B(.03,.2,.15,.05,.06,-.05,0xf0568c),...[-1,1].flatMap(x=>[C(.045,.045,.04,x*.045,-.115,-.08,0x3fb5c9,[0,0,H],9),C(.045,.045,.04,x*.045,-.115,.11,0x3fb5c9,[0,0,H],9)])]},
  board:{h:[.45,.32,.06],m:5,b:6,s:[0xf5b63c,0x24262e,0xf1ede2],n:180,g:[B(.9,.2,.05,0,.18,0,0xf2b632),B(.9,.14,.05,0,-.06,0,0xf2ede0),B(.13,.205,.055,-.25,.18,0,0x24262e),B(.13,.205,.055,.12,.18,0,0x24262e),B(.05,.64,.12,-.38,0,0,0x8a8f98),B(.05,.64,.12,.38,0,0,0x8a8f98)]},
  rock:{h:[.21,.15,.18],m:14,b:0,s:[0x8f8577],n:90,g:[S(.2,0,0,0,0x978c7d,[1.1,.78,.95]),S(.12,.1,.05,.05,0x857a6c,[1.1,.8,1])]},
  log:{h:[.42,.12,.12],m:12,b:9,s:[0x7b5534,0xb68a5a,0x5c3d24],n:140,g:[C(.12,.12,.84,0,0,0,0x74502f,[0,0,H],9),C(.10,.10,.85,0,0,0,0xc39a68,[0,0,H],9)]},
  cooler:{h:[.30,.20,.20],m:7,b:0,s:[0x2f7fc4,0xffffff],n:150,g:[B(.58,.3,.38,0,-.04,0,0x2c7cc2),B(.6,.08,.4,0,.15,0,0xf3f6f8),B(.3,.03,.05,0,.2,.0,0xd3dade)]},
  bucket:{h:[.16,.17,.16],m:3,b:0,s:[0x9fb0b8],n:470,g:[C(.16,.125,.32,0,0,0,0x9babb4,[0,0,0],11),C(.165,.165,.03,0,.155,0,0xc5d1d7,[0,0,0],11),C(.135,.135,.01,0,.165,0,0x3a444a,[0,0,0],11)]},
  paper:{h:[.20,.30,.18],m:8,b:0,s:[0x2f62a8],n:210,g:[B(.4,.5,.36,0,.03,0,0x2c5f9f),B(.32,.2,.02,0,.12,.185,0xe9f1f5),B(.03,.1,.03,.16,-.26,.14,0x20262c),B(.03,.1,.03,-.16,-.26,.14,0x20262c),B(.03,.1,.03,.16,-.26,-.14,0x20262c),B(.03,.1,.03,-.16,-.26,-.14,0x20262c)]}};
 // each stage: objects, litter (shape, colours, how much hangs in the air), light tint, birds, flashes
 const plan=[
  {p:{pot:4,paper:1,can:2,carton:2,bottle:2},l:['leaf',[0xe08a3a,0xd8603a,0x8fb24a,0xf0c25a],.34],t:[1,1,1],birds:7},
  {p:{cone:3,carton:4,can:2,crate:2,bottle:2},l:['paper',[0xf4efe2,0xe6dcc2,0xd9a84c,0xb9c6cc],.22],t:[.92,.93,1],birds:6},
  {p:{pot:4,bistro:2,chair:3,can:1,bottle:2},l:['petal',[0xf7a8b8,0xffd3da,0xf6c667,0xffffff],.42],t:[1.04,.98,.92],birds:7},
  {p:{oats:4,crate:3,sack:3,bucket:2,barrel:2},l:['flake',[0xf0dba4,0xd8b56a,0xfff0c8],.40],t:[.74,.72,.92],birds:0},
  {p:{speaker:3,road:3,bottle:3,can:1,chair:2},l:['confetti',[0x5dd6e6,0xf0428a,0xffd257,0xffffff],.45],t:[.78,.68,.98],birds:0,flash:1},
  {p:{bag:3,bag2:3,gum:2,pot:3,bistro:1},l:['confetti',[0xffc2a0,0x5dd6e6,0xf6f0ff,0xf0428a],.24],t:[.86,.80,.98],birds:0,flash:1},
  {p:{chair:6,bottle:4,can:1,carton:1},l:['confetti',[0xffffff,0xffd257,0xb24bd8,0x5dd6e6],.18],t:[1.02,.97,.93],birds:0,flash:1},
  {p:{ball:4,cone:3,pack:2,can:1,bottle:2},l:['leaf',[0x8fb24a,0xc9a23c,0xb0702e],.32],t:[.98,.98,1],birds:6},
  {p:{cone:3,boom:1,skate:3,board:2,crate:2,can:1},l:['paper',[0xf0568c,0x3fb5c9,0xffd257,0xf4efe2],.22],t:[.96,.95,1],birds:5},
  {p:{rock:4,log:3,cooler:2,can:1,bottle:2},l:['leaf',[0x9fbf52,0xe0b94a,0xc98a3c],.40],t:[1.05,1,.93],birds:8}];
 // ---- geometry ----
 function build(parts,tint){const pos=[],col=[],m=new It.Matrix4(),q=new It.Quaternion(),c=new It.Color(),L=V(-.42,.74,.52).normalize(),n=V();
  for(const [k,a,p,r,h] of parts){let g=k==='b'?new It.BoxGeometry(a[0],a[1],a[2]):k==='c'?new It.CylinderGeometry(a[0],a[1],a[2],a[3]):k==='t'?new It.TorusGeometry(a[0],a[1],5,12):new It.SphereGeometry(a[0],10,7);if(k==='s')g.scale(...a[1]);g=g.toNonIndexed();q.setFromEuler(new It.Euler(...r));m.compose(V(...p),q,V(1,1,1));g.applyMatrix4(m);/* round things keep their round light */
   const P=g.attributes.position,N=g.attributes.normal;c.setHex(h);{const y=.3*c.r+.59*c.g+.11*c.b;c.r+=(y-c.r)*.16;c.g+=(y-c.g)*.16;c.b+=(y-c.b)*.16}for(let i=0;i<P.count;i++){n.set(N.getX(i),N.getY(i),N.getZ(i)).normalize();const d=n.dot(L),s=(.50+.20*(n.y*.5+.5)+.46*Math.max(0,d*.75+.25))*(.74+.26*cl((P.getY(i)+.34)/.5));pos.push(P.getX(i),P.getY(i),P.getZ(i));col.push(c.r*s*tint[0],c.g*s*tint[1],c.b*s*tint[2])}g.dispose()}
  const g=new It.BufferGeometry();g.setAttribute('position',new It.Float32BufferAttribute(pos,3));g.setAttribute('color',new It.Float32BufferAttribute(col,3));g.computeBoundingSphere();return g}
 const shape={leaf:[[0,0,-.5],[.24,.05,-.08],[0,0,.5],[-.24,.05,-.08]],petal:[[0,0,-.4],[.3,.07,.05],[0,.02,.42],[-.3,.07,.05]],flake:[[-.28,0,-.2],[.25,.03,-.26],[.3,0,.22],[-.22,.04,.26]],confetti:[[-.2,0,-.34],[.2,0,-.34],[.2,0,.34],[-.2,0,.34]],paper:[[-.36,0,-.5],[.36,.06,-.5],[.36,0,.5],[-.36,.05,.5]]},size={leaf:.20,petal:.13,flake:.11,confetti:.11,paper:.18};
 const flat=k=>{const s=shape[k],g=new It.BufferGeometry(),p=[...s[0],...s[1],...s[2],...s[0],...s[2],...s[3]];g.setAttribute('position',new It.Float32BufferAttribute(p,3));return g};
 // ---- state ----
 let place=-1,bodies=[],meshes={},shade=null,lit=[],litter=null,birds=[],wing=null,shards=[],chunk=null,flash=null,flashes=[],time=0,gust=V(),alarm=0,cheer=0,shocks=[],made=0;
 const O3=new It.Object3D(),CO=new It.Color(),u=V(),w=V(),r=V(),Qa=new It.Quaternion();
 const inst=(g,m,n,name)=>{const o=new It.InstancedMesh(g,m,n);o.name='Study 67 • '+name;o.frustumCulled=false;o.instanceMatrix.setUsage(It.DynamicDrawUsage);root.add(o);return o};
 function wipe(){for(const o of [...root.children]){root.remove(o);o.geometry.dispose();o.material.dispose();o.dispose?.()}bodies=[];meshes={};lit=[];birds=[];shards=[];flashes=[];litter=wing=chunk=flash=shade=null}
 function spot(i,n){ // around the edge, a few closer in, never on the starting marks
  const a=(i+.5)/n*6.283+R(-.22,.22),k=i%4===1?R(.58,.70):R(.84,.97);let x=Math.cos(a)*8.9*k,z=Math.sin(a)*5.85*k;if(Math.abs(z)<1.5&&Math.abs(x)<5.4)z=Math.sign(z||1)*R(3.2,4.8);return [x,z]}
 function make(id){wipe();place=id;const P=plan[id]||plan[0],lo=low();seed=6701+id*977+made++*131;const list=[];for(const [k,n] of Object.entries(P.p))for(let i=0;i<Math.ceil(n*(lo?.5:1));i++)list.push(k);for(let i=list.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  const cnt={};list.forEach((k,i)=>{const t=kit[k],[x,z]=spot(i,list.length),b={k,t,i:cnt[k]=(cnt[k]??-1)+1,p:V(x,t.h[1]+.002,z),q:new It.Quaternion().setFromAxisAngle(V(0,1,0),R(0,6.28)),v:V(),w:V(),h:t.h,m:t.m,r:Math.hypot(t.h[0],t.h[2]),I:t.m*(t.h[0]**2+t.h[1]**2+t.h[2]**2)*.42,rest:9,alive:true,hp:t.b};bodies.push(b)});
  for(const k in cnt){const o=meshes[k]=inst(build(kit[k].g,P.t),new It.MeshBasicMaterial({vertexColors:true}),cnt[k]+1,k);if(!lo)o.layers.enable(3)}
  shade=inst(new It.CircleGeometry(1,12),new It.MeshBasicMaterial({color:0x0c0a14,transparent:true,opacity:.34,depthWrite:false}),bodies.length,'prop shadows');shade.renderOrder=1;
  chunk=inst(new It.BoxGeometry(1,1,1),new It.MeshBasicMaterial(),64,'pieces');chunk.count=0;if(!lo)chunk.layers.enable(3);chunk.setColorAt(0,CO.setHex(0xffffff));
  const n=lo?34:calm()?50:104,[ls,lc,la]=P.l;litter=inst(flat(ls),new It.MeshBasicMaterial({side:It.DoubleSide}),n,'litter');
  for(let i=0;i<n;i++){const up=i<n*la&&!calm(),l={p:V(R(-10,10),up?R(.3,6):.014+i*.0002,R(-7,7)),v:V(),e:new It.Euler(0,R(0,6.28),0),w:V(R(-2,2),R(-2,2),R(-2,2)),s:size[ls]*R(.75,1.25),rest:!up,air:up,ph:R(0,6.28)};if(up)l.v.y=-.5;lit.push(l);CO.setHex(lc[i%lc.length]);CO.r*=P.t[0];CO.g*=P.t[1];CO.b*=P.t[2];litter.setColorAt(i,CO.multiplyScalar(R(.82,1.05)))}
  if(P.birds&&!lo&&!calm()){const g=new It.BufferGeometry();g.setAttribute('position',new It.Float32BufferAttribute([0,0,-.22,1,0,.06,0,0,.22,0,0,-.5,.10,0,0,0,0,.42],3));wing=inst(g,new It.MeshBasicMaterial({color:0x2b2d3a,side:It.DoubleSide}),P.birds*2,'birds');for(let i=0;i<P.birds;i++)birds.push({a:i*.21+R(0,.1),rad:17+R(-2,4),y:9.5+R(-1.2,2.2),ph:R(0,6),x:0,z:0,s:R(.36,.5),lift:0})}
  if(P.flash&&!lo&&!calm()){flash=inst(new It.CircleGeometry(1,8),new It.MeshBasicMaterial({color:0xffffff,transparent:true,blending:It.AdditiveBlending,depthWrite:false}),10,'camera flashes');flash.count=0}
  for(const b of bodies)write(b);shades();drawLitter(0)}
 function write(b){const o=meshes[b.k];O3.position.copy(b.p);O3.quaternion.copy(b.q);O3.scale.setScalar(b.alive?1:0);O3.updateMatrix();o.setMatrixAt(b.i,O3.matrix);o.instanceMatrix.needsUpdate=true}
 function shades(){bodies.forEach((b,i)=>{const k=b.alive?cl(1-b.p.y*.22,.0,1):0;O3.position.set(b.p.x,.013,b.p.z);O3.rotation.set(-H,0,0);O3.scale.set(b.r*1.08*k,b.r*.95*k,1);O3.updateMatrix();shade.setMatrixAt(i,O3.matrix)});shade.instanceMatrix.needsUpdate=true}
 // ---- weight ----
 const wake=b=>{b.rest=0},CR=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])CR.push([x,y,z]);
 function push(b,jx,jy,jz,at){wake(b);b.v.x+=jx/b.m;b.v.y+=jy/b.m;b.v.z+=jz/b.m;if(at){r.subVectors(at,b.p);w.set(r.y*jz-r.z*jy,r.z*jx-r.x*jz,r.x*jy-r.y*jx).divideScalar(b.I);b.w.add(w).clampLength(0,16)}}
 function solve(b,h){b.v.y-=21*h;b.p.addScaledVector(b.v,h);const W=b.w.length();if(W>1e-4)b.q.premultiply(Qa.setFromAxisAngle(w.copy(b.w).divideScalar(W),W*h)).normalize();b.w.multiplyScalar(1-.5*h);let deep=0,hitv=0;
  const con=(rx,ry,rz)=>{const y=b.p.y+ry;if(y>=0)return;deep=Math.max(deep,-y);const vx=b.v.x+b.w.y*rz-b.w.z*ry,vy=b.v.y+b.w.z*rx-b.w.x*rz,vz=b.v.z+b.w.x*ry-b.w.y*rx;if(vy<0){const e=vy<-1?(b.t.e??.26):0,k=1/b.m+(rx*rx+rz*rz)/b.I,j=-(1+e)*vy/k;hitv=Math.max(hitv,-vy);b.v.y+=j/b.m;b.w.x+=-rz*j/b.I;b.w.z+=rx*j/b.I;
    const s=Math.hypot(vx,vz);if(s>1e-3){const kt=1/b.m+(ry*ry+(rx*rx+rz*rz)*.5)/b.I,jt=Math.min((b.t.round?.25:.55)*j,s/kt)/s,fx=-vx*jt,fz=-vz*jt;b.v.x+=fx/b.m;b.v.z+=fz/b.m;b.w.x+=ry*fz/b.I;b.w.y+=(rz*fx-rx*fz)/b.I;b.w.z+=-ry*fx/b.I}}};
  if(b.t.round)con(0,-b.h[0],0);else for(const c of CR){r.set(c[0]*b.h[0],c[1]*b.h[1],c[2]*b.h[2]).applyQuaternion(b.q);con(r.x,r.y,r.z)}
  if(deep>0)b.p.y+=deep*.7;if(hitv>1.6){b.w.multiplyScalar(.86);knock(b,hitv)}
  const X=10.15,ZZ=6.95;if(Math.abs(b.p.x)>X){b.p.x=Math.sign(b.p.x)*X;if(b.v.x*b.p.x>0){b.v.x*=-.45;b.w.y+=R(-3,3)}}if(Math.abs(b.p.z)>ZZ){b.p.z=Math.sign(b.p.z)*ZZ;if(b.v.z*b.p.z>0){b.v.z*=-.45;b.w.y+=R(-3,3)}}
  if(deep>0){const f=b.t.round?.9:3.2;b.v.x*=1-f*h;b.v.z*=1-f*h;b.w.multiplyScalar(1-(b.t.round?.6:3.4)*h);if(b.v.lengthSq()<.05&&b.w.lengthSq()<.16)b.rest+=h;else b.rest=0}}
 function knock(b,v){if(time-(b.snd||-9)<.12||ve!=='fight'&&ve!=='round')return;b.snd=time;const k=cl((v-1.4)/7);bf(b.t.n*R(.94,1.06),.05+.05*k,b.t.n>300?'triangle':'square',.018+.045*k,b.t.n*.55);if(k>.35)Un(1500,180,.07,.05*k)}
 function smash(b,dir,p){if(!b.alive)return;b.alive=false;duel67.stat.broken++;write(b);const c=b.t.s,n=Math.round((low()?5:9)+b.r*8);for(let i=0;i<n;i++){const s={p:b.p.clone().add(V(R(-1,1)*b.h[0],R(-.6,1)*b.h[1],R(-1,1)*b.h[2])),v:V(dir.x*R(1.5,6)*p+R(-2.6,2.6),R(1.6,5.6),dir.z*R(1.5,6)*p+R(-2.6,2.6)),e:new It.Euler(R(0,6),R(0,6),R(0,6)),w:V(R(-14,14),R(-14,14),R(-14,14)),s:V(R(.05,.17),R(.015,.07),R(.05,.15)).multiplyScalar(.7+b.r),c:c[i%c.length],t:0};shards.push(s);if(shards.length>64)shards.shift()}
  impact60.crash67?.(b.p,dir,c,p);Un(2600,240,.16,.22);bf(b.t.n*.7,.12,'square',.05,b.t.n*.3);kickLitter(b.p,1.8,2.4)}
 // ---- everything that disturbs the stage comes through here ----
 function shock(p,power,who){const rad=1.5+2.7*power;for(const b of bodies){if(!b.alive)continue;u.subVectors(b.p,p);u.y=0;const d=u.length();if(d>rad)continue;const k=(1-d/rad)*power,s=k*Math.min(b.m,9)*5.2+k*2;u.normalize();if(!d)u.set(1,0,0);push(b,u.x*s,s*(.62+.4*rnd()),u.z*s,w.set(b.p.x+R(-.1,.1),b.p.y-b.h[1]*.7,b.p.z+R(-.1,.1)).clone());if(b.t.b&&k*13>b.t.b)smash(b,u,k*1.2)}
  kickLitter(p,rad+.6,2.2+4.6*power);if(power>.55){alarm=Math.max(alarm,power);cheer=Math.max(cheer,power)}shocks.push({x:p.x,z:p.z,t:0,p:power});if(shocks.length>5)shocks.shift();if(flash&&power>.6)snap(3+Math.round(5*power))}
 function kickLitter(p,rad,s){for(const l of lit){const dx=l.p.x-p.x,dz=l.p.z-p.z,d=Math.hypot(dx,dz);if(d>rad||l.p.y>2.2)continue;const k=(1-d/rad)*s;l.rest=false;l.v.x+=dx/(d+.2)*k*R(.5,1.1);l.v.z+=dz/(d+.2)*k*R(.5,1.1);l.v.y+=k*R(.45,1.15);l.w.set(R(-9,9),R(-9,9),R(-9,9))}}
 function beam(a,b,dir){const L=u.subVectors(b,a).length()||1,D=u.clone().divideScalar(L);for(const o of bodies){if(!o.alive)continue;const t=cl(w.subVectors(o.p,a).dot(D),0,L),d=w.copy(a).addScaledVector(D,t).distanceTo(o.p);if(d<1.05){push(o,D.x*o.m*.42,o.m*.2,D.z*o.m*.42,V(o.p.x,o.p.y+o.h[1]*.6,o.p.z));if(o.t.b&&d<.75&&rnd()<.06)smash(o,D,1)}}for(const l of lit){const t=cl(w.subVectors(l.p,a).dot(D),0,L);if(w.copy(a).addScaledVector(D,t).setY(l.p.y).distanceTo(l.p)<1.3&&rnd()<.12){l.rest=false;l.v.addScaledVector(D,1.4);l.v.y+=.7}}}
 const prev=[V(),V()];
 function bump(f,dt){const o=prev[f.i],vx=cl((f.x-o.x)/dt,-22,22),vz=cl((f.z-o.z)/dt,-22,22),sp=Math.hypot(vx,vz);o.set(f.x,f.y,f.z);if(sp>40)return;const rag=hurt67.get(f).rag,flying=!!rag||!!f.drive;
  for(const b of bodies){if(!b.alive)continue;const dx=b.p.x-f.x,dz=b.p.z-f.z,d=Math.hypot(dx,dz)||.01,lie=rag&&f.y<.2,R0=(lie?.62:.33)+b.r*.86;if(d>R0||b.p.y-b.h[1]>f.y+(lie?.6:1.8)||b.p.y+b.h[1]<f.y-.05)continue;const nx=dx/d,nz=dz/d,app=vx*nx+vz*nz,rel=app-(b.v.x*nx+b.v.z*nz);b.p.x+=nx*(R0-d)*.5;b.p.z+=nz*(R0-d)*.5;wake(b);
   if(rel>0){const j=rel*b.m*(flying?1.15:.8);push(b,nx*j,flying?b.m*Math.min(4.2,rel*.34):b.m*Math.min(1.4,rel*.12),nz*j,V(b.p.x-nx*b.r*.8,b.p.y+(flying?b.h[1]*.5:-b.h[1]*.2),b.p.z-nz*b.r*.8));
    if(rel>2.2)knock(b,rel);if(flying&&rel>4.6){if(b.t.b&&rel>b.t.b*.82)smash(b,V(nx,0,nz),cl(rel/9,.5,1.3));if(!(f.crash67>0)){f.crash67=.7;impact60.crashHurt67?.(f,6+Math.min(16,b.m)*.9);f.vx*=.72;f.vz*=.72}}}}
  f.crash67=Math.max(0,(f.crash67||0)-dt);
  if(f.y<.6&&sp>1.6)for(const l of lit){if(!l.rest&&l.p.y>.8)continue;const dx=l.p.x-f.x,dz=l.p.z-f.z,d=Math.hypot(dx,dz);if(d<.75&&rnd()<sp*dt*4.5){l.rest=false;l.v.set(vx*.25+dx*2+R(-.5,.5),R(.5,1.1)+sp*.09,vz*.25+dz*2+R(-.5,.5));l.w.set(R(-7,7),R(-7,7),R(-7,7))}}}
 function pairs(){for(let i=0;i<bodies.length;i++){const a=bodies[i];if(!a.alive)continue;for(let j=i+1;j<bodies.length;j++){const b=bodies[j];if(!b.alive||a.rest>.3&&b.rest>.3)continue;const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,dz=b.p.z-a.p.z,R0=(a.r+b.r)*.82;if(Math.abs(dy)>a.h[1]+b.h[1])continue;const d=Math.hypot(dx,dz)||.01;if(d>=R0)continue;const nx=dx/d,nz=dz/d,o=(R0-d)*.5,M=a.m+b.m;a.p.x-=nx*o;a.p.z-=nz*o;b.p.x+=nx*o;b.p.z+=nz*o;const rv=(a.v.x-b.v.x)*nx+(a.v.z-b.v.z)*nz;if(rv>.2){const J=1.3*rv*a.m*b.m/M;push(a,-nx*J,0,-nz*J,w.set(a.p.x,a.p.y+a.h[1]*.3,a.p.z).clone());push(b,nx*J,J*.12,nz*J,w.set(b.p.x,b.p.y+b.h[1]*.3,b.p.z).clone());knock(b,rv)}}}}
 function drawLitter(dt){const g=gust;for(let i=0;i<lit.length;i++){const l=lit[i];if(!l.rest){const k=Math.exp(-dt*1.9);l.v.x=l.v.x*k+(g.x+Math.sin(time*1.7+l.ph)*.45)*(1-k);l.v.z=l.v.z*k+(g.z+Math.cos(time*1.3+l.ph)*.4)*(1-k);l.v.y+=-(l.v.y>-.55?4.6:0)*dt;if(l.v.y<-.72)l.v.y+=(-.72-l.v.y)*(1-Math.exp(-dt*3));l.p.addScaledVector(l.v,dt);l.e.x+=l.w.x*dt;l.e.y+=l.w.y*dt;l.e.z+=l.w.z*dt;l.w.multiplyScalar(1-.35*dt);if(l.w.lengthSq()<2)l.w.set(R(-3,3),R(-3,3),R(-3,3));
    if(l.p.y<.014&&l.v.y<=0){if(l.air){l.p.set(R(-10,10),R(4,7.5),R(-7,7));l.v.set(0,-.5,0)}else{l.p.y=.014+i*.0002;l.rest=true;l.v.set(0,0,0);l.e.set(0,l.e.y,0)}}
    if(l.p.x>10.4)l.p.x=-10.4;if(l.p.x<-10.4)l.p.x=10.4;l.p.z=cl(l.p.z,-7.3,7.3)}
   else if(dt>0&&!l.done)l.done=1;else if(l.rest&&l.done===2)continue;
   O3.position.copy(l.p);O3.rotation.copy(l.e);O3.scale.setScalar(l.s);O3.updateMatrix();litter.setMatrixAt(i,O3.matrix);l.done=l.rest?2:0}litter.instanceMatrix.needsUpdate=true}
 function snap(n){if(!flash)return;for(let i=0;i<n&&flashes.length<10;i++){const s=rnd()<.5?-1:1;flashes.push({x:place===6?R(-9,9):s*R(12.5,17),y:place===5?5.3:R(.9,1.9),z:place===6?s*R(9,11):R(-8,8),t:-R(0,.5)})}}
 // the crowd: jump and lean back from what just landed near them
 function fan(W,H){if(place<0||calm())return null;let up=0,back=0;for(const s of shocks){const d=Math.hypot(W.x-s.x,W.z-s.z),t=s.t-d*.028;if(t<0||t>.75)continue;const k=s.p*cl(1.25-d/17)*Math.sin(Math.PI*t/.75);up+=k*.34*(.6+.4*Math.sin(W.phase*7));back+=k*cl(1-d/7)*.55}
  if(cheer>.05)up+=cheer*.17*Math.abs(Math.sin(H*8.5+W.phase*2));const L=Math.hypot(W.x,W.z)||1;return {up,x:W.x/L*back,z:W.z/L*back}}
 function step(dt,frame){const id=bs.place60?.()??0;if(id!==place){if(!root.parent)return;make(id)}if(!(dt>0))return;dt=Math.min(dt,.05);time+=dt;alarm*=Math.exp(-dt*.7);cheer*=Math.exp(-dt*1.1);for(const s of shocks)s.t+=dt;while(shocks.length&&shocks[0].t>1.6)shocks.shift();
  gust.set(.55+.5*Math.sin(time*.31)+.35*Math.sin(time*.83+1),0,.28*Math.sin(time*.47));
  for(const f of Ht)bump(f,dt);
  for(const f of Ht){const b=f.beam;if(b&&b.stage==='BEAM'&&b.power>.3){const o=Ls(f);beam(V(f.x,1.15+f.y,f.z),V(o.x,1.15+o.y,o.z).lerp(V(f.x,1.15+f.y,f.z),-.35))}}
  let any=false;const n=Math.ceil(dt*120),h=dt/n;for(const b of bodies){if(!b.alive||b.rest>.35)continue;any=true;for(let i=0;i<n;i++)solve(b,h);write(b)}if(any){pairs();shades()}
  if(shards.length||chunk.count){for(const s of shards){s.t+=dt;s.v.y-=17*dt;s.p.addScaledVector(s.v,dt);if(s.p.y<s.s.y*.5&&s.v.y<0){s.p.y=s.s.y*.5;s.v.y*=s.v.y<-1.2?-.34:0;s.v.x*=.62;s.v.z*=.62;s.w.multiplyScalar(.55);if(Math.abs(s.v.y)<.3){s.w.set(0,0,0);s.e.x=s.e.z=0}}s.e.x+=s.w.x*dt;s.e.y+=s.w.y*dt;s.e.z+=s.w.z*dt}
   shards.forEach((s,i)=>{O3.position.copy(s.p);O3.rotation.copy(s.e);O3.scale.copy(s.s);O3.updateMatrix();chunk.setMatrixAt(i,O3.matrix);chunk.setColorAt(i,CO.setHex(s.c).multiplyScalar(i%3?1:.72))});chunk.count=shards.length;chunk.instanceMatrix.needsUpdate=true;chunk.instanceColor.needsUpdate=true}
  if(!low()||(frame&1))drawLitter(low()?dt*2:dt);
  if(wing){birds.forEach((b,i)=>{b.a+=dt*(.16+.30*alarm)*(1+.05*i);b.lift+=(alarm*3.2-b.lift)*(1-Math.exp(-dt*1.6));const x=Math.cos(b.a)*b.rad,z=Math.sin(b.a)*b.rad*.8,y=b.y+b.lift+.5*Math.sin(time*.7+b.ph),fl=Math.sin(time*(8+7*alarm)+b.ph)*(.32+.5*cl(alarm+.4*Math.max(0,Math.sin(time*.6+b.ph))));for(const s of [0,1]){O3.position.set(x,y,z);O3.rotation.order='YXZ';O3.rotation.set(0,-b.a+Math.PI,(s?1:-1)*fl);O3.scale.set(s?-b.s:b.s,b.s,b.s);O3.updateMatrix();wing.setMatrixAt(i*2+s,O3.matrix)}});O3.rotation.order='XYZ';wing.instanceMatrix.needsUpdate=true}
  if(flash){if(rnd()<dt*.5)snap(1);let n=0;for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.t+=dt;if(f.t>.13){flashes.splice(i,1);continue}if(f.t<0)continue;O3.position.set(f.x,f.y,f.z);O3.quaternion.copy(Je.quaternion);O3.scale.setScalar(.10+.42*Math.sin(Math.PI*f.t/.13));O3.updateMatrix();flash.setMatrixAt(n++,O3.matrix)}flash.count=n;flash.instanceMatrix.needsUpdate=true}}
 const hit0=bs.hit;bs.hit=(p,pw=1,c,k='slam',d)=>{const o=hit0(p,pw,c,k,d);try{if(p&&!/spark|air|block/i.test(k))shock(V(p.x,0,p.z),cl(pw)*(k==='shock'?.8:1))}catch(_){}return o};
 let fr=0;
 return {shock,beam,fan,frame(dt){if(ve==='pause'||ve==='photo')return;const on=ve==='fight'||ve==='round'||ve==='result'||to.active;root.visible=ve!=='menu'||!!to.active;if(!on&&place>=0)return;step(ve==='fight'&&Qs>0?dt*.18:dt,fr++)},reset(first){if(first&&place>=0)place=-2},get bodies(){return bodies},get lit(){return lit},smash,root}
})();
