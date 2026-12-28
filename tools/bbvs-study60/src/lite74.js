// Study 74 • Light start. The sculpting the game used to do on the player's device is now done once, offline.
// Skeletons and rig numbers come from BAKE74; body, head and the light copies for shadows come from the fighter's own file.
const lite74=(()=>{
 let force=null;const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),on=A=>typeof LIST73==='object'&&!!LIST73[A.id]&&!!BAKE74.f[A.id]&&force!==A.id;
 // three empty vertices with every attribute the older helpers read
 function blank(){const g=new It.BufferGeometry();for(const[n,k]of[['position',3],['normal',3],['color',3],['surface',4],['tailoring',4],['skinWeight',4],['recess',1]])g.setAttribute(n,new It.BufferAttribute(new Float32Array(3*k),k));g.setAttribute('skinIndex',new It.BufferAttribute(new Uint16Array(12),4));g.setIndex([0,1,2]);return g}
 const VS='void main(){gl_Position=vec4(2.,2.,2.,1.);}',FS='// varying vec3 P,N,C,rest;\nvoid main(){gl_FragColor=vec4(0.);}';
 function make(A){
  const d=BAKE74.f[A.id],root=Ob(df),L=[],B={},u=v=>v/1e6;
  BAKE74.n.forEach((n,i)=>{const p=BAKE74.p[i];L.push(B[n]=Zn(p<0?root:L[p],n,u(d.p[3*i]),u(d.p[3*i+1]),u(d.p[3*i+2])))});
  const chest=B.Chest,head=B.Head;if(d.u)head.userData.rise=d.u;if(d.e)head.userData.earSocket=V(...d.e);
  if(d.c){const rest=d.c.map(c=>V(...c.map(u))),nodes=rest.map((r,s)=>{let g=chest;if(s>0&&s<6){g=Zn(chest,'Chain'+s,r.x,r.y,r.z);g.isChain=true;L.push(g)}return{guide:g,rest:r,p:r.clone(),last:V(),v:V(),speed:V(),mass:Math.sin(s*Math.PI/6),len:s?r.distanceTo(rest[s-1]):0}});
   for(let s=1;s<6;s++)nodes[s].dir=V().subVectors(rest[s+1],rest[s-1]).normalize();const n=chest.necklace={nodes,prior:V(),ready:false};nodes[1].guide.chainGuides=nodes.map(n=>n.guide);if(d.k[0]!=null)n.response=d.k[0];if(d.k[1]!=null)n.swing59=d.k[1];if(d.k[2])n.fitted=true}
  const m=s=>s<0?'R':'L',arms=[-1,1].map(s=>{const f=B['Hand'+m(s)];f.tonesGrip=true;if(d.h){f.release=d.h[0];f.splay=d.h[1]}if(A.id!=='tone')OP(f,s,A.id);return{s,a:B['Shoulder'+m(s)],e:B['Forearm'+m(s)],f,collar:B['Clavicle'+m(s)],twist:B['Twist'+m(s)]}});
  const legs=[-1,1].map((s,i)=>({s,l:B['Thigh'+m(s)],k:B['Shin'+m(s)],shoe:B['Ankle'+m(s)],toe:B['Toe'+m(s)],ball:d.b[i]}));
  const P=ab.clone(),Q=P.uniforms,v4=()=>({value:new It.Vector4()}),z4=()=>({value:new It.Vector4(0,0,0,0)}),ch=chest.necklace;P.vertexShader=VS;P.fragmentShader=FS;
  Object.assign(Q,{cel:{value:0},sixInk:{value:n4.indexOf(A.id)+1},acting:v4(),micro:v4(),rimCue:v4(),grime67:{value:0},skull:{value:head.matrixWorld},hasChain:{value:ch?1:0},links:{value:ch?ch.nodes.slice(1,-1).map(x=>x.guide.matrixWorld):Array(5).fill(chest.matrixWorld)},matte:{value:0},polish:{value:1}});if(A.id!=='tone')Object.assign(Q,{yoke:z4(),swayOn:{value:1},breath:z4(),bodice:z4()});Q.brushwork.value=pb(A.id);
  root.updateMatrixWorld(true);const mesh=new _c(blank(),P);root.add(mesh);mesh.bind(new $c(L),root.matrixWorld);mesh.frustumCulled=false;mesh.boundingSphere=new It.Sphere(V(0,1,0),3);mesh.layers.enable(2);root.scale.set(A.build,A.height,1+.55*(A.build-1));
  return{slim:true,root,skinMesh:mesh,frameRig:{id:A.id,waist:d.r[0],chest:d.r[1],face:d.r[2],drive:d.r[3],limbs:[],jaw:null},hip:B.Pelvis,lumbar:B.Lumbar,thorax:B.Thorax,body:chest,neck:B.Neck,head,hair:B.Hair,midHair:B.HairMid,tipHair:B.HairTip,arms,legs,shade:hC(df),paint:P}}
 // the head's meshes, once its file is here
 function wear(t){
  const id=t.profile.id,h=body73.store.get(id),o=t.face06||t.head55;if(!h?.parts||!o||o.holder.children.length)return;
  for(const p of h.parts){const g=new It.BufferGeometry();for(const[n,[a,d,z]]of Object.entries(p.attributes))g.setAttribute(n,new It.BufferAttribute(a,d,z));g.setIndex(new It.BufferAttribute(p.ix,1));g.near74=p.near;g.far74=p.far;g.setDrawRange(0,p.near);const face=new It.Mesh(g,o.shader);face.frustumCulled=false;face.layers.enable(2);o.holder.add(face);o.tris+=p.near/3}
  if(h.low!=null)face61.low73[id]=h.low;face61.nape(o.shader,id);o.lens74?.();
  const s=o.shader,q=o.dark74=new It.ShaderMaterial({uniforms:s.uniforms,vertexShader:s.vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',colorWrite:false,side:It.DoubleSide});Object.assign(q.defaultAttributeValues,s.defaultAttributeValues)}
 // shadows and reflections use the light copies; the shadow pass writes depth only
 function thin(v,depth){if(depth)real75.dim(v);for(const t of Ht){if(t.real75)continue;const g=t.skinMesh.geometry;if(g.far74)g.setDrawRange(v?g.near74:0,v?g.far74:g.near74);const o=t.face06||t.head55;if(!o)continue;for(const c of o.holder.children){const q=c.geometry;if(q.far74===undefined){c.visible=!v;continue}c.visible=!v||q.far74>0;q.setDrawRange(v?q.near74:0,v?q.far74:q.near74);if(depth&&o.dark74)c.material=v?o.dark74:o.shader}}}
 // the studio's Before view shows the very first body, built the long way
 function full(t){if(!t.slim)return;const A=t.profile;force=A.id;t.profile=null;try{I6(t,A)}finally{force=null}t.anim=null}
 return{on,make,wear,thin,full}
})();
