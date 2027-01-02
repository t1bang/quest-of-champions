// ---- Study 65. Cinematics: beam clash shots and knockout finishers. ----
var cine65=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
 let shot='',side=V(),hold=0,winner=null,was=null,bars=null;
 const at=(f,y=0)=>V(f.x,f.y+y,f.z),tall=f=>f.profile.height||1;
 const reach=w=>w/(2*Math.tan(Je.fov*Math.PI/360)*Je.aspect);
 const thin=()=>Je.aspect<.85;
 // Upright phones: look down the line of the fight so both fighters fit.
 function line(m,d,L,from=-1,h=2.0,a=1.4){const R=L*.5+4.9;return m.clone().addScaledVector(d,from*Math.sin(a)*R).addScaledVector(side,Math.cos(a)*R).add(V(0,h,0))}
 function pickSide(a,b){const d=b.clone().sub(a).setY(0).normalize();side.set(-d.z,0,d.x);if(side.dot(V().copy(Je.position).sub(a.clone().lerp(b,.5)))<0)side.negate();return d}
 function set(p,l,roll=0,shake=0){const t=wn*60;p.x+=(Math.sin(t*1.7)+Math.sin(t*2.9))*shake;p.y+=Math.sin(t*2.3)*shake;p.y=Math.max(.16,p.y);p.z=cl(p.z,-7.9,7.9);p.x=cl(p.x,-11.4,11.4);Je.position.copy(p);Je.lookAt(l);if(roll)Je.rotateZ(roll)}
 // First camera spot (of several) that sees the target without a car, wall or prop in the way.
 const ray=new It.Raycaster();
 function clear(list,l){for(const p of list){const q=V().copy(p);q.x=cl(q.x,-11.2,11.2);q.z=cl(q.z,-7.7,7.7);const d=q.clone().sub(l),n=d.length();ray.set(l,d.normalize());ray.near=.05;ray.far=n+.35;const hits=[];df.traverseVisible(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.material&&!o.material.transparent&&o.material.depthWrite!==false&&o.geometry?.boundingSphere!==undefined&&!hits.length){let up=o;while(up){if(up===Ht[0].root||up===Ht[1].root)return;up=up.parent}try{ray.intersectObject(o,false,hits)}catch(_){}}});if(!hits.length)return q}return V().copy(list[0])}
 // Which way a fighter's face points on the floor plane.
 function facing(f,d){const h=f.head;if(!h)return d.clone();const v=V(0,0,1).applyQuaternion(h.getWorldQuaternion(new It.Quaternion())).setY(0);return v.lengthSq()<.05?d.clone():v.normalize()}
 function letterbox(on){if(!bars){bars=document.createElement('div');bars.id='bars65';const st=document.createElement('style');st.textContent=`#bars65{position:fixed;inset:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .12s}#bars65.on{opacity:1}#bars65:before,#bars65:after{content:"";position:absolute;left:0;right:0;height:8.5%;background:#07070d}#bars65:before{top:0}#bars65:after{bottom:0}
   body.fin65 #call,#bars65.on~*#hud{opacity:0}body.cine65 #hud,body.cine65 #tip,body.cine65 #tools,body.cine65 #banter{opacity:0!important}#hud{transition:opacity .15s}
   #card65{position:fixed;left:0;right:0;bottom:15%;z-index:7;pointer-events:none;display:flex;justify-content:flex-start;padding:0 5vw;opacity:0;transform:translateX(-9vw) skewX(-9deg)}#card65.on{opacity:1;transform:translateX(0) skewX(-9deg);transition:transform .22s cubic-bezier(.1,.9,.2,1),opacity .1s}
   #card65 div{background:linear-gradient(90deg,#07070df2 0 72%,#07070d00);border-left:clamp(6px,1vw,14px) solid var(--c,#ff673d);padding:.5vw 9vw .7vw 2vw}#card65 small{display:block;font:800 clamp(11px,1.5vw,22px)/1.2 Oswald,Impact,sans-serif;color:var(--c,#ff673d);letter-spacing:.06em}#card65 b{display:block;font:italic 900 clamp(26px,5.4vw,84px)/1 Oswald,Impact,sans-serif;color:#fff;text-transform:uppercase}`;document.head.append(st);document.body.append(bars);const c=document.createElement('div');c.id='card65';c.innerHTML='<div><small></small><b></b></div>';document.body.append(c)}
  bars.classList.toggle('on',!!on);document.body.classList.toggle('cine65',!!on)}
 function card(f,text){letterbox(true);const c=document.getElementById('card65');if(!f){c.classList.remove('on');return}c.style.setProperty('--c',f.profile.color);c.querySelector('small').textContent=f.name;c.querySelector('b').textContent=text;c.classList.add('on')}
 function clash(q,dt){const [A,B]=Ht,T=q.time/60,a=at(A),b=at(B),key=T<.95?'wide':T<1.6?'a':T<2.25?'b':T<3.2?'back':'end';
  if(shot===''){pickSide(a,b);ki65.ink()}shot=key;letterbox(true);
  const d=b.clone().sub(a).setY(0),L=d.length();d.normalize();const c=a.clone().lerp(b,.015+.97*q.display),m=a.clone().lerp(b,.5),w=reach(L+2.7),sh=.012+.016*ss(0,4,T);
  if(thin()&&(key==='wide'||key==='end')){const k=key==='wide'?T/.95:ss(3.2,4.4,T),f=key==='wide'?-1:1;set(line(m,d,L*(1.04-.08*k),f,1.75),m.clone().add(V(0,1.05,0)),0,sh*(key==='end'?1.3:1))}
  else if(key==='wide')set(m.clone().addScaledVector(side,Math.max(4.6,w)*(1.10-.10*T)).add(V(0,1.0+.2*T,0)),m.clone().add(V(0,1.25,0)),0,sh);
  else if(key==='a'||key==='b'){const f=key==='a'?A:B,s=key==='a'?1:-1,k=(T-(key==='a'?.95:1.6))/.65,z=Math.max(1,.95/Je.aspect);const hd=f.head.getWorldPosition(V());set(hd.clone().add(V(0,.20,0)).addScaledVector(d,s*(1.02-.10*k)*z).addScaledVector(side,(1.16-.10*k)*z),hd.clone().add(V(0,-.02,0)).addScaledVector(d,s*.14),s*.07,sh*.6)}
  else if(key==='back'){const f=q.display<.5?A:B,s=f===A?1:-1,k=(T-2.25)/.95;set(at(f,1.75*tall(f)).addScaledVector(d,-s*(1.55+.3*k)).addScaledVector(side,.92),c.clone().add(V(0,1.12,0)),-s*.05,sh)}
  else{const k=ss(3.2,4.4,T),g=.42*(k-.3);set(m.clone().addScaledVector(side,Math.max(4.5,w)*Math.cos(g)*(1.04-.14*k)).addScaledVector(d,Math.max(4.5,w)*Math.sin(g)).add(V(0,.55,0)),m.clone().lerp(c,.35).add(V(0,1.35,0)),.03*Math.sin(T*3),sh*1.3)}}
 // A cart or post between the lens and a fighter steps out of the picture until it is clear again.
 let badProp=0,props=[],propAge=1e9,tickP=0;const hid=new Map(),M0=new It.Matrix4(),MZ=new It.Matrix4().makeScale(0,0,0);
 // plain triangle test on a flat copy of the shape: about fifty times cheaper than the general raycaster
 const flat=new WeakMap(),rI=new It.Matrix4(),rO=V(),rD=V();
 function pierce(p,a0,d,n){const g=p.o.geometry;let T=flat.get(g);if(!T){const q=g.attributes.position,x=g.index,c=x?x.count:q.count;T=new Float32Array(c*3);for(let i=0;i<c;i++){const j=x?x.getX(i):i;T[3*i]=q.getX(j);T[3*i+1]=q.getY(j);T[3*i+2]=q.getZ(j)}flat.set(g,T)}
  M0.copy(p.o.matrixWorld);if(p.i>=0){p.o.getMatrixAt(p.i,mI);M0.multiply(mI)}if(Math.abs(M0.determinant())<1e-12)return false;rI.copy(M0).invert();rO.copy(a0).applyMatrix4(rI);rD.copy(a0).addScaledVector(d,n).applyMatrix4(rI).sub(rO);
  const ox=rO.x,oy=rO.y,oz=rO.z,dx=rD.x,dy=rD.y,dz=rD.z,near=.02/n;
  for(let i=0;i<T.length;i+=9){const ax=T[i],ay=T[i+1],az=T[i+2],bx=T[i+3]-ax,by=T[i+4]-ay,bz=T[i+5]-az,cx=T[i+6]-ax,cy=T[i+7]-ay,cz=T[i+8]-az,px=dy*cz-dz*cy,py=dz*cx-dx*cz,pz=dx*cy-dy*cx,e=bx*px+by*py+bz*pz;if(e>-1e-14&&e<1e-14)continue;const f=1/e,sx=ox-ax,sy=oy-ay,sz=oz-az,u=(sx*px+sy*py+sz*pz)*f;if(u<0||u>1)continue;const qx=sy*bz-sz*by,qy=sz*bx-sx*bz,qz=sx*by-sy*bx,v=(dx*qx+dy*qy+dz*qz)*f;if(v<0||u+v>1)continue;const t=(cx*qx+cy*qy+cz*qz)*f;if(t>near&&t<1)return true}
  return false}
 function show(k,h){if(h.p.i<0)h.p.o.layers.mask=h.m;else{h.p.o.setMatrixAt(h.p.i,h.m);h.p.o.instanceMatrix.needsUpdate=true}hid.delete(k)}
 function unblock(all){if(all){for(const [k,h] of [...hid])show(k,h);propAge=1e9;return}if(++tickP%4)return;
  if((propAge+=4)>90){propAge=0;props=[];const S=V();df.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh&&o.count>160||!o.visible||!o.geometry||!o.material||Array.isArray(o.material)||o.material.transparent||o.material.depthWrite===false)return;let u=o;while(u){if(u===Ht[0].root||u===Ht[1].root||!u.visible)return;u=u.parent}
    const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();for(let i=o.isInstancedMesh?0:-1;i<(o.isInstancedMesh?o.count:0);i++){M0.copy(o.matrixWorld);if(i>=0){const h=hid.get(o.uuid+i);if(h)mI.copy(h.m);else o.getMatrixAt(i,mI);M0.multiply(mI)}const r=g.boundingSphere.radius*M0.getMaxScaleOnAxis();if(r>.04&&(r<4||i>=0&&r<16)||hid.has(o.uuid+i))props.push({o,i,r,k:o.uuid+i,c:g.boundingSphere.center.clone().applyMatrix4(M0)})}})}
  const c=Je.position,seen=new Set();const rays=[];if(ve==='fight'&&props.length){for(const f of Ht)for(const [h,e] of [[.10,0],[.45,0],[1.25,0],[1.65,0],[1.1,.3],[1.1,-.3]]){const a0=V(f.x,f.y+h,f.z),d=V().copy(c).sub(a0);a0.x+=d.z/Math.max(.1,d.length())*e;a0.z-=d.x/Math.max(.1,d.length())*e;rays.push(a0)}
   // the strip of the picture where the fight happens, from a step left of one to a step right of the other
   const [A,B]=Ht,w=Math.max(.6,Math.hypot(B.x-A.x,B.z-A.z)),o=1.1/w;for(const t of[-o,.33,.67,1+o])for(const h of[.55,1.35]){const k=cl(t,0,1);rays.push(V(A.x+(B.x-A.x)*t,A.y+(B.y-A.y)*k+h,A.z+(B.z-A.z)*t))}
   // and the floor just in front of them, where a low rail would cut off their feet
   for(const t of[-o,.0,.5,1,1+o]){const q=V(A.x+(B.x-A.x)*t,.02,A.z+(B.z-A.z)*t),x=c.x-q.x,z=c.z-q.z,l=Math.hypot(x,z)||1;if(l>1.6){q.x+=x/l*.95;q.z+=z/l*.95;rays.push(q)}}}
  for(const a0 of rays){{const d=V().copy(c).sub(a0);const n=d.length();d.normalize();for(const p of props){if(p.r<.15||seen.has(p)||p.c.y<.16||/fracture|aggregate|fissure/i.test(p.o.name+(p.o.parent?.name||'')))continue;if(p.i<0){const q=p.o.geometry?.boundingSphere;if(!q)continue;p.c.copy(q.center).applyMatrix4(p.o.matrixWorld)}const k=cl(p.c.clone().sub(a0).dot(d),0,n);if(p.c.distanceTo(a0.clone().addScaledVector(d,k))>p.r)continue;const was=hid.get(p.k);if(was&&p.i>=0){seen.add(p);continue}if(pierce(p,a0,d,n))seen.add(p)}}}
  // and anything right in front of the lens
  if(ve==='fight'){const w=V(0,0,-1).applyQuaternion(Je.quaternion),e=V();for(const p of props){if(p.r<.12||p.r>1.6||seen.has(p))continue;e.copy(p.c).sub(c);const d=e.length();if(d<1.9&&e.dot(w)>d*.72&&p.c.y>.35)seen.add(p)}}
  // take the whole prop, not one piece of it
  for(const p of [...seen]){const q=p.o.parent;for(const x of props)if(p.i<0?x.i<0&&(x.o.parent===p.o||q?.isMesh&&(x.o===q||x.o.parent===q))||x.i<0&&q?.type==='Group'&&q.parent?.parent&&q.children.length<40&&x.o.parent===q:x.i>=0&&x.r<1.8&&x.c.y>.16&&Math.hypot(x.c.x-p.c.x,x.c.z-p.c.z)<.8)seen.add(x)}
  for(const p of seen){const h=hid.get(p.k);if(h)h.t=8;else if(p.i<0){hid.set(p.k,{p,m:p.o.layers.mask,t:8});p.o.layers.mask=128}else{const m=new It.Matrix4();p.o.getMatrixAt(p.i,m);hid.set(p.k,{p,m,t:8});p.o.setMatrixAt(p.i,MZ);p.o.instanceMatrix.needsUpdate=true}}
  const ks=new Set([...seen].map(p=>p.k));for(const [k,h] of [...hid])if(!ks.has(k)&&--h.t<=0)show(k,h)}
 const mI=new It.Matrix4();
 // Where walls and spectators stand, seen from above, so the lens never ends up inside one of them.
 const maps=new Map(),MN=128,MC=.25;let mapAt=0;
 function plan(){const id=(ja.place??0)+'|'+(ja.night?1:0);let g=maps.get(id);if(g||wn-mapAt<.5)return g||null;mapAt=wn;let tri=0;g=new Uint8Array(MN*MN);const a=V(),b=V(),c=V(),q=V();
  df.traverseVisible(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||!o.geometry?.attributes?.position||Array.isArray(o.material)||o.material.transparent||o.material.depthWrite===false||!(o.layers.mask&1))return;const G=o.geometry;if(!G.boundingSphere)G.computeBoundingSphere();if(G.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()<4)return;for(let u=o;u;u=u.parent)if(u===Ht[0].root||u===Ht[1].root)return;
   const p=G.attributes.position,x=G.index,n=x?x.count:p.count,E=o.matrixWorld.elements,Y=(i)=>{const j=x?x.getX(i):i;return E[1]*p.getX(j)+E[5]*p.getY(j)+E[9]*p.getZ(j)+E[13]},v=[a,b,c];if(n>900000)return;for(let i=0;i<n;i+=3){const y0=Y(i),y1=Y(i+1),y2=Y(i+2);if(y0<1.05&&y1<1.05&&y2<1.05||y0>2.1&&y1>2.1&&y2>2.1)continue;let lo=1e9,hi=-1e9,near=false;for(let k=0;k<3;k++){v[k].fromBufferAttribute(p,x?x.getX(i+k):i+k).applyMatrix4(o.matrixWorld);lo=Math.min(lo,v[k].y);hi=Math.max(hi,v[k].y);if(Math.abs(v[k].x)<16&&Math.abs(v[k].z)<16)near=true}if(!near||hi<1.05||lo>2.1)continue;tri++;
    const m=Math.min(40,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/.2));for(let e=0;e<=m;e++)for(let f=0;f<=m-e;f++){const s=e/m,t=f/m;q.set(a.x+(b.x-a.x)*s+(c.x-a.x)*t,a.y+(b.y-a.y)*s+(c.y-a.y)*t,a.z+(b.z-a.z)*s+(c.z-a.z)*t);if(q.y<1.05||q.y>2.1)continue;const X=Math.floor(q.x/MC)+MN/2,Z=Math.floor(q.z/MC)+MN/2;if(X>=0&&Z>=0&&X<MN&&Z<MN)g[Z*MN+X]=1}}});
  if(tri)maps.set(id,g);return tri?g:null}
 const solid=(g,x,z)=>{const X=x/MC+MN/2,Z=z/MC+MN/2,r=1.5;for(let j=Math.floor(Z-r);j<=Z+r;j++)for(let i=Math.floor(X-r);i<=X+r;i++)if(i>=0&&j>=0&&i<MN&&j<MN&&g[j*MN+i]&&Math.hypot(i+.5-X,j+.5-Z)<r+.3)return true;return false};
 // Keep the everyday camera inside fences and walls: slide it forward along its own view.
 function clearOf(){const g=plan();if(!g)return;const p=Je.position,f=V(0,0,-1).applyQuaternion(Je.quaternion),m=V((Ht[0].x+Ht[1].x)/2,0,(Ht[0].z+Ht[1].z)/2),most=Math.max(0,Math.hypot(p.x-m.x,p.z-m.z)-2.1);for(let k=0;k*.06<most&&solid(g,p.x,p.z);k++)p.addScaledVector(f,.06)}
 function inside(){if(Je.aspect<1||ve!=='fight'&&ve!=='round')return;const p=Je.position,f=V(0,0,-1).applyQuaternion(Je.quaternion);let t=0;if(Math.abs(p.x)>12.4&&p.x*f.x<0)t=Math.max(t,(Math.abs(p.x)-12.4)/Math.abs(f.x));if(Math.abs(p.z)>9.4&&p.z*f.z<0)t=Math.max(t,(Math.abs(p.z)-9.4)/Math.abs(f.z));if(t>0)p.addScaledVector(f,Math.min(t,3))}
 function camera(dt){if(to.active||YA||_t){return}if(duel67.cam(dt))return;if(!fin65.on&&!Zf.duel&&hold<=0){inside();if(ve==='fight'&&Je.aspect>1)try{clearOf()}catch(e){if(!badProp){badProp=1;console.warn('Study 75 view',e?.message)}}}try{unblock()}catch(e){if(!badProp){badProp=1;console.warn('Study 66 view',e?.message)}}
  if(fin65.on){fin65.cam(dt);return}
  const q=Zf.duel;if(q&&!B7.matches){clash(q,dt);hold=.85;was=q;return}
  if(hold>0&&ve==='fight'&&!B7.matches){hold-=dt;if(was){was=null;shot='x'}const [A,B]=Ht,a=at(A),b=at(B),lose=A.stun>B.stun?a:b,m=lose.clone().lerp(lose===a?b:a,thin()?0:.22),L=5.4,k=ss(.35,0,hold),p=m.clone().addScaledVector(side,thin()?5.6:Math.max(4.8,reach(L+3))).add(V(0,1.15,0)),l=m.clone().add(V(0,1.3,0));p.lerp(Je.position.clone(),k);set(p,l.lerp(Je.position.clone().add(V(0,0,-1).applyQuaternion(Je.quaternion).multiplyScalar(5)),k),0,.02*(1-k));if(hold<=0){shot='';letterbox(false)}return}
  if(shot){shot='';hold=0;letterbox(false)}
  // Quick push-in while a full beam charges.
  if(ve==='fight'&&!B7.matches){const f=Ht.find(x=>x.beam&&x.beam.stage==='WINDUP'),g=f?ss(1,7,f.beam.age)*(1-ss(23,31,f.beam.age)):0;if(f&&thin()&&f.beam.age>21&&Ls(f).beam){const o=Ls(f),d=pickSide(at(ae),at(Co));set(line(at(f).lerp(at(o),.5),d,at(o).distanceTo(at(f)),-1,1.75),at(f).lerp(at(o),.5).add(V(0,1.05,0)));return}if(g>.01){const o=Ls(f),d=at(o).sub(at(f)).setY(0).normalize(),s=V(-d.z,0,d.x);if(s.dot(Je.position.clone().sub(at(f)))<0)s.negate();const z=Math.max(1,.95/Je.aspect),p=at(f,1.28*tall(f)).addScaledVector(d,1.5*z).addScaledVector(s,1.18*z),l=at(f,1.36*tall(f)).addScaledVector(d,.35),l0=Je.position.clone().add(V(0,0,-1).applyQuaternion(Je.quaternion).multiplyScalar(Je.position.distanceTo(at(f))));set(Je.position.clone().lerp(p,.86*g),l0.lerp(l,g))}}}
 return {thin,line,clear,facing,camera,set,at,tall,reach,pickSide,letterbox,card,side,reset(){unblock(true);shot='';hold=0;was=null;letterbox(false);card(null);letterbox(false)}}
})();
var fin65=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
 const kind={boxer:'rush',dance:'rush',kick:'air',quick:'air',heavy:'beam',flow:'beam'};
 let s=null;const fired=new Set(),once=(k,t,f)=>{if(s.t>=t&&!fired.has(k)){fired.add(k);f()}};
 const RH=.36,beat=k=>k<.4?k/.4:k<.72?1+(k-.4)*.1:1.03+(k-.72)*1.9,touch=k=>ss(.18,.39,k)*(1-ss(.74,.97,k));const chain={karate:['spear','front','side','round'],taek:['high','hook','high','butterfly'],breaker:['low','heli','low','flare'],boxer:['jab','cross','jab','straight'],acro:['high','lunge','heli','bicycle'],brawl:['cross','lunge','low','fly'],precise:['spear','front','hook','side']};
 function place(D,keep){const was=s.side&&s.side.clone();const {w,l}=s,m=V((w.x+l.x)/2,0,(w.z+l.z)/2);m.x=cl(m.x,-3.4,3.4);m.z=cl(m.z,-2,2);const a=V(l.x-w.x,0,l.z-w.z);if(a.lengthSq()<.04)a.set(w.i?-1:1,0,0);a.normalize();if(Math.abs(a.z)>.75&&D>4){a.set(Math.sign(a.x||1)*.8,0,a.z*.5).normalize()}
  s.a=a;s.W=m.clone().addScaledVector(a,-D*.42);s.L=m.clone().addScaledVector(a,D*.58);for(const [f,p] of [[w,s.W],[l,s.L]]){f.cut66=f.cut70=1;f.x=p.x;f.z=p.z;f.y=0;f.vx=f.vy=f.vz=0}w.yaw=Math.atan2(a.x,a.z);l.yaw=Math.atan2(-a.x,-a.z);cine65.pickSide(s.W,s.L);if(keep&&was&&cine65.side.dot(was)<0)cine65.side.negate();s.side=cine65.side.clone()}
 const clip=(f,n,k,o={})=>{const c=mo65.clip(n);mo65.play(f,n,k<1?Math.max(0,c[2]-10)+(Math.min(10,c[2]))*k:c[2]+(c[1]-1-c[2])*cl(k-1),o)};
 function blow(p,size,power,o={}){ki65.boom(p,size,s.w,o);impact60.burst65?.(p,power,s.a,s.w);u0(p,s.w.col,16,1);k0=Math.max(k0,.05+.09*power);Un(4200-1800*power,60,.4,.2+.25*power);Un(150-60*power,28,.45,.3+.3*power)}
 function hurtPose(k,key){const l=s.l;l.stun=.26;l.hitDuration=.30;l.reaction=key;l.blink=.10}
 function start(w,l,last){if(_t||zt||YA||!mo65.ready||B7.matches||l.hp>0||Ra===undefined)return false;s={w,l,t:0,last,type:last?kind[w.profile.motion]||'rush':'short',end:0};fired.clear();sf={};document.body.classList.add('fin65');cine65.letterbox(true);
  l.ko=false;w.beam=l.beam=null;w.att=l.att=null;w.freeze=l.freeze=0;w.guard=l.guard=false;ki65.ink(true);
  l.rag67=0;if(last){hurt67.clear(l);place(s.type==='air'?1.9:1.55)}else{const a=V(l.x-w.x,0,l.z-w.z);if(a.lengthSq()<.01)a.set(1,0,0);s.a=a.normalize();s.W=V(w.x,0,w.z);s.L=V(l.x,0,l.z);s.y0=l.y;w.y=0;cine65.pickSide(s.W,s.L.clone().addScaledVector(s.a,.5));s.side=cine65.side.clone()}
  s.end=last?{rush:4.36,air:4.35,beam:4.35}[s.type]:1.25;return true}
 // Throw the loser along an arc and leave them on the floor.
 function toss(t0,dur,dist,top,fall='ragdoll',y0=0){const l=s.l,k=cl((s.t-t0)/dur),p=s.L.clone().addScaledVector(s.a,dist*(1-(1-k)*(1-k)));l.x=cl(p.x,-8.3,8.3);l.z=cl(p.z,-5.4,5.4);l.y=Math.max(0,y0*(1-k)+4*top*k*(1-k));l.stun=0;if(!l.rag67)hurt67.blow(l,s.a,fall==='faceplant'?.75:1,s.type!=='short');l.mo=null;l.rag67=s.slow||1;
  if(k>=1)once('land'+t0,t0+dur,()=>{const q=V(l.x,.05,l.z);bs.hit(q,.95,s.w.col,'slam',s.a);impact60.burst65?.(q,.8,s.a,s.w,true);k0=Math.max(k0,.10);Un(120,26,.5,.5)})}
 function acts(){const {w,l,t}=s,ult=w.profile.ultimate;
  if(s.type==='short'){toss(0,.85,2.1,.55+.2*(s.y0||0),'faceplant',s.y0);const st=mo65.S[mo65.who[w.profile.id]]||mo65.S.brawl;clip(w,st.o,1+Math.max(0,t-.08)*1.1,{ground:true,n:'s',land:1-ss(.08,.22,t)});return}
  if(t<.34){hurtPose(1,'launch');return}
  if(s.type==='beam')once('space',.34,()=>place(5.4));
  if(t<1.12){w.surge65=ss(.34,.6,t);once('card',.36,()=>{cine65.card(w,ult);Un(180,1500,.6,.22);bf(196,.7,'sawtooth',.10,392)});hurtPose(1,'j');mo65.play(w,(mo65.S[mo65.who[w.profile.id]]||mo65.S.brawl).st,3,{w:.8,ground:true});return}
  once('uncard',1.12,()=>cine65.card(null));w.surge65=1;
  if(s.type==='rush'){const L=chain[mo65.who[w.profile.id]]||chain.brawl,t0=1.14,h=RH;once('close',1.12,()=>place(1.14,1));
   for(let i=0;i<3;i++){const a=t0+i*h;if(t>=a&&t<a+h){const k=(t-a)/h;clip(w,L[i],beat(k),{ground:true,sway:.3,mir:i%2===1,n:i,land:touch(k)});once('h'+i,a+h*.4,()=>{hurtPose(1,i%2?'k':'j');blow(land66.point(w)||V(l.x,1.42-.22*i,l.z).addScaledVector(s.a,-.25),.27,.3,{rings:1,life:.2})})}}
   const f0=t0+3*h,slow=.62;if(t>=f0){const k=(t-f0)/slow;clip(w,L[3],k<1?k:1+Math.max(0,t-f0-slow-.12)*.9,{ground:!['butterfly','fly','bicycle','flare'].includes(L[3])||k>1.6,sway:.3,mir:false,n:3,land:ss(.62,.97,k)*(1-ss(1.12,1.4,k))});if(k<1)hurtPose(1,'k');else{once('big',f0+slow,()=>{ki65.ink(true);blow(land66.point(w)||V(l.x,1.35,l.z),2.1,1);bs.hit(V(l.x,.6,l.z),1,w.col,'blast',s.a)});toss(f0+slow+.05,.95,6.2,1.25)}}}
  else if(s.type==='air'){const up=1.14,hit=up+1.46,H1=[up+.62,up+.92],g=.30;once('close',1.12,()=>place(1.16,1));
   // launch kick
   if(t<up+.46){const k=(t-up)/.24;clip(w,'kickflip',cl(k<1?k:1+Math.max(0,k-1.3)*.7,0,1.5),{sway:.2,n:'up',land:ss(.6,.96,k)*(1-ss(1.35,1.75,k))});if(k<.98)hurtPose(1,'k');else once('lift',up+.24,()=>{blow(land66.point(w)||V(l.x,1.1,l.z),.9,.5);bs.hit(V(l.x,0,l.z),.7,w.col,'slam')})}
   const r=cl((t-up-.26)/1.0),y=3.5*(1-(1-r)*(1-r)),p1=ss(H1[0]+.10,H1[0]+.24,t),p2=ss(H1[1]+.10,H1[1]+.24,t);
   if(t>=up+.24&&t<hit){l.y=y;l.stun=0;const q=s.L.clone().addScaledVector(s.a,.10*p1+.12*p2);l.x=q.x;l.z=q.z;mo65.play(l,'ragdoll',.5+1.6*ss(0,.4,r)+1.6*p1+1.8*p2,{mir:false})}
   // two hits on the way up, then the spike
   if(t>=up+.46&&t<hit){const rise=ss(up+.46,up+.62,t),near=t<H1[1]+g?.98:nt(.98,.80,ss(H1[1]+g,hit,t)),p=s.L.clone().addScaledVector(s.a,-near+.10*p1+.12*p2);w.x=p.x;w.z=p.z;w.y=y*rise+.42*ss(H1[1]+g,hit-.05,t);
    let i=t>=H1[1]?1:0;if(t<H1[0])clip(w,'fly',.1,{sway:0,n:'a0'});else if(t<H1[i]+g){const k=(t-H1[i])/g;clip(w,i?'bicycle':'fly',beat(k),{sway:0,n:'a'+i,mir:!!i,land:touch(k)});once('a'+i,H1[i]+g*.4,()=>blow(land66.point(w)||V(l.x,l.y+1.1,l.z),.5,.35,{rings:1,life:.24}))}
    else{const k=(t-H1[1]-g)/(hit-H1[1]-g);clip(w,'butterfly',k,{sway:0,n:'sp',land:ss(.66,.98,k)})}}
   if(t>=hit){once('spike',hit,()=>{ki65.ink(true);blow(land66.point(w)||V(l.x,l.y+1,l.z),1.5,.9)});const k=cl((t-hit-.06)/.24);l.mo=null;l.rag67=s.slow||1;if(k<1)l.y=3.5*(1-k*k);else{l.y=0;once('crater',hit+.30,()=>{const q=V(l.x,.05,l.z);ki65.boom(V(l.x,.4,l.z),2.7,w);bs.hit(q,1,w.col,'slam',s.a);impact60.slam65?.(q,s.a,w.col);k0=.18;Un(90,20,.9,.7);Un(2600,120,.5,.4)});}
    const e0=t-hit-.06,d=cl(e0/.75),bk=s.L.clone().addScaledVector(s.a,-.58-1.5*ss(.1,1,d));w.x=bk.x;w.z=bk.z;w.y=3.92*(1-d*d);clip(w,d<.6?'butterfly':'backflip',d<.6?1+d:1.3+(d-.6)*1.7,{ground:d>=1,sway:0,n:'sp',land:d<.12?1-ss(0,.12,d):0})}}
  else{const c0=1.14,fire=1.86,off=2.95;const aim=V(l.x,1.2,l.z);
   if(t<off+.3){const b=w.beam||(w.beam={age:6,stage:'WINDUP',aim,power:0,charge:0,lock:true,edge:.5,resolved:true,connected:true,wind65:true});b.aim=s.L.clone().addScaledVector(s.a,t>fire?8*ss(0,.25,t-fire):0).add(V(0,1.22,0));b.charge=ss(0,fire-c0-.12,t-c0);b.age=t<fire?6+26*ss(0,fire-c0,t-c0):36;b.stage=t<fire?'WINDUP':'BEAM';b.power=t<fire?0:ss(0,.07,t-fire)*(1-ss(off,off+.28,t))}else w.beam=null;
   if(t<fire+.12)hurtPose(1,'j');else{once('fire',fire+.12,()=>{ki65.ink(true);blow(V(l.x,1.2,l.z),2.6,1);bs.hit(V(l.x,.3,l.z),1,w.col,'blast',s.a)});for(let i=1;i<4;i++)once('b'+i,fire+.12+i*.22,()=>blow(V(l.x,l.y+1,l.z),1.7,.6,{rings:1}));toss(fire+.12,1.25,6.4,1.1)}
   if(t>c0&&t<fire)impact60.storm65?.(V(w.x,1,w.z),[{f:w},{f:w}],t*60)}}
 // Study 73: both fighters stay in the picture, however high the rush climbs.
 const pan73=V(),pt73=V(),rt73=V(),up73=V(),fw73=V();let back73=0;
 function cam(dt=1/60){cam0();if(!s||s.type==='beam'){pan73.set(0,0,0);back73=0;return}const {w,l}=s,sh=s.type==='short',on=sh||s.t>1.2&&s.t<s.end-1.05;let cx=0,cy=0,need=0,D=3.6;Je.updateMatrixWorld();fw73.set(0,0,-1).applyQuaternion(Je.quaternion);rt73.set(1,0,0).applyQuaternion(Je.quaternion);up73.set(0,1,0).applyQuaternion(Je.quaternion);
  if(on){let lx=9,hx=-9,ly=9,hy=-9;const T=Math.tan(Je.fov*Math.PI/360),o=Je.position;D=0;for(const f of [w,l])for(const [n,e] of [['Head',.16],['Pelvis',0],['AnkleL',-.05],['AnkleR',-.05]]){pt73.copy(land66.at(f,n));pt73.y+=e;pt73.sub(o);const d=Math.max(.6,pt73.dot(fw73)),x=pt73.dot(rt73)/(d*T*Je.aspect),y=pt73.dot(up73)/(d*T);lx=Math.min(lx,x);hx=Math.max(hx,x);ly=Math.min(ly,y);hy=Math.max(hy,y);D+=d/8}
   const mx=.80,my=.62;cx=hx>mx||lx<-mx?(lx+hx)/2:0;cy=hy>my||ly<-my?(ly+hy)/2:0;need=cl(Math.max((hx-lx)/2/mx,(hy-ly)/2/my)-1,0,1.1)*D;cx*=T*Je.aspect*D;cy*=T*D}
  /* the short one is framed from its first picture on: both of them, head to foot */const k=sh&&!s.set100?1:1-Math.exp(-Math.min(.05,dt||0)*(sh?7:10));s.set100=1;pt73.copy(rt73).multiplyScalar(cx).addScaledVector(up73,cy);pan73.lerp(pt73,k);back73+=(need-back73)*k;Je.position.add(pan73).addScaledVector(fw73,-back73);if(Je.position.y<.25)Je.position.y=.25;Je.updateMatrixWorld()}
 function cam0(){const {w,l,t,a,side}=s,A=cine65.at,z=Math.max(1,1.05/Je.aspect),zp=Math.min(1.5,z),zc=Math.min(1.42,z),wide=x=>Math.max(3.6,cine65.reach(x)),p=(f,y,fw,sd)=>A(f,y*cine65.tall(f)).addScaledVector(a,fw*zp).addScaledVector(side,sd*zp),S=cine65.set,sh=.006+k0*.5;
  if(s.type==='short'){const m=A(w,0).lerp(A(l,0),.55);S(m.clone().addScaledVector(side,wide(4.6)*(1-.12*t)).addScaledVector(a,.7).add(V(0,.55,0)),m.add(V(0,.95,0)),-.05,sh);return}
  if(t<.34){const m=A(w,0).lerp(A(l,0),.5);S(m.clone().addScaledVector(side,wide(4.2)).add(V(0,1.1,0)),m.add(V(0,1.2,0)),.07,sh);return}
  if(t<1.12){const k=(t-.34)/.78,H=cine65.facing(w,a);(s.face||(s.face=H.clone())).lerp(H,.12).normalize();const C=s.face.clone().applyAxisAngle(V(0,1,0),.42*(s.face.z*side.x-s.face.x*side.z<0?-1:1));const hd=w.head.getWorldPosition(V()),bs65=cine65.thin()?V(hd.x,0,hd.z):V(w.x,0,w.z);bs65.y=w.y;S(bs65.clone().add(V(0,1.55*cine65.tall(w),0)).addScaledVector(C,(1.12-.18*k)*zc),(cine65.thin()?V(hd.x,1.56*cine65.tall(w),hd.z):A(w,1.63*cine65.tall(w))),-.09+.03*k,.004);return}
  const u=Math.max(0,t-1.14);
  if(s.type==='rush'){const h=RH;if(u<h*3){const i=Math.floor(u/h),m=A(w,1.25).lerp(A(l,1.25),.55);const g=[[1.0,.4,2.2],[-.9,.1,2.0],[.7,-.7,2.3]][i];S(m.clone().addScaledVector(side,g[2]*z).addScaledVector(a,g[0]*z).add(V(0,g[1],0)),m,[.10,-.12,.08][i],sh);return}
   const k=u-h*3;if(k<.62){const m=A(w,1.1).lerp(A(l,1.1),.5);S(m.clone().addScaledVector(side,(2.7-.7*k)*z).addScaledVector(a,(-.9+.6*k)*z).add(V(0,-.55,0)),m,.10*k,.004);return}
   follow(k-.62,sh);return}
  if(s.type==='air'){if(u<.42){const m=A(l,1.1).lerp(A(w,1.1),.4);S(m.clone().addScaledVector(side,2.9*z).addScaledVector(a,-.8*z).add(V(0,-.6,0)),m.add(V(0,.35,0)),.08,sh);return}
   if(u<1.46){const k=(u-.42),m=A(l,1).lerp(A(w,1),.5);S(m.clone().addScaledVector(side,(3.3-.8*k)*z).addScaledVector(a,(1.2-1.5*k)*z).add(V(0,-1.0+1.2*k,0)),m,.16-.2*k,.006);return}
   const k=u-1.46;if(k<1.35){const m=V(l.x,.8,l.z).addScaledVector(a,-.5),hi=1-ss(.05,.30,k);S(m.clone().addScaledVector(side,wide(6.2)).addScaledVector(a,1.1).add(V(0,.4+.3*k+1.2*hi,0)),m.add(V(0,.7+2.3*hi,0)),-.05,sh*1.4);return}aftermath();return}
  const f=.72;if(u<f){const k=u/f;S(p(w,1.05,1.7-.25*k,1.15),A(w,1.28*cine65.tall(w)).addScaledVector(a,cine65.thin()?.12:.35),.05,.004+.010*k);return}
  if(u<f+.62){S(p(w,1.95,-2.3,1.05),A(l,1.1).lerp(s.L.clone().add(V(0,1.1,0)),.4),.04,sh*1.3);return}
  if(u<f+1.55){const m=s.W.clone().lerp(s.L,.62);if(cine65.thin()){const n=s.W.clone().lerp(s.L,.5);S(cine65.line(n,a,5.4,-1,1.8),n.add(V(0,1.15,0)),0,sh*1.2);return}S(m.clone().addScaledVector(side,wide(9.6)).add(V(0,1.0,0)),m.add(V(0,1.3,0)),0,sh*1.2);return}aftermath()}
 function follow(k,sh){if(k>1.35){aftermath();return}const m=cine65.at(s.l,.7).lerp(cine65.at(s.w,1),.32*(1-ss(0,.5,k)));cine65.set(m.clone().addScaledVector(s.side,Math.max(3.9,cine65.reach(5.6))).addScaledVector(s.a,.8).setY(.75),m,-.05,sh)}
 function aftermath(){const {w,l,a,side}=s,z=Math.min(1.35,Math.max(1,1.05/Je.aspect)),look=V(w.x,1.0,w.z).lerp(V(l.x,.5,l.z),.55),b=V(l.x,.46,l.z),c=(f,d,y=0)=>b.clone().addScaledVector(a,f*z).addScaledVector(side,d*z).add(V(0,y,0));if(!s.after){const near=V(l.x,.5,l.z);s.after=cine65.clear([...(cine65.thin()?[c(1.9,.7,.5),c(1.7,-.7,.5),c(1.4,1.4,.5)]:[]),c(1.9,1.8),c(1.2,2.4,.1),c(.2,2.9,.2),c(1.2,-2.4,.1),c(.2,-2.9,.2),c(-1.6,2.6,.5),c(-1.6,-2.6,.5)],near)}cine65.set(s.after.clone(),look,.04,.003)}
 function step(dt){const skip=s.t>.7&&Object.values(sf||{}).some(Boolean);sf={};
  const T=s.t,slow=s.type==='short'?.55:s.type==='rush'&&T>2.24&&T<2.90?.72:s.type==='air'&&T>1.75&&T<2.5?.78:1;s.slow=slow;s.t+=dt*slow;s.w.stun=0;s.l.stun=Math.max(0,s.l.stun-dt);acts();
  if(s.t>=s.end-.85)once('win',s.end-.85,()=>{if(s.type!=='short'&&!s.w.beam){const st=mo65.S[mo65.who[s.w.profile.id]]||mo65.S.brawl;s.w.y=0;mo65.play(s.w,st.st,3,{w:.7,ground:true})}});
  if(s.t>=s.end||skip)finish()}
 function finish(){const {w,l}=s;w.y=l.y=0;w.beam=null;w.surge65=0;w.mo=null;l.stun=0;l.ko=true;l.mo=null;l.rag67=1;
  document.body.classList.remove('fin65');cine65.reset();s=null;B0=1.25;Oi(w.name+' WINS',1.2);bf(325,.64,'triangle',.25,93)}
 return {start,step,cam,get on(){return !!s},get state(){return s},get big(){return s?.type==='beam'?2.3:1},get mood(){return !s||s.type==='short'?0:s.t<.30?.35:s.t>s.end-.7?.25:.86},get lines(){return !s||s.type==='short'?0:s.t>.34&&s.t<1.12?.8:s.t>s.end-1.3?0:.55},reset(){if(s){document.body.classList.remove('fin65')}s=null;for(const f of Ht){f.mo=null;f.st65=0}cine65.reset()}}
})();
// A cinematic must never stop a match: on any error, drop back to the plain round end.
function safe65(f){try{return f()}catch(e){console.error('Study 65',e?.message);try{const st=fin65.state;fin65.reset();ki65.reset();if(st){st.w.beam=null;st.w.y=st.l.y=0;st.l.ko=true;B0=Math.min(B0,1.25);Oi(st.w.name+' WINS',1.2)}}catch(_){}return false}}
