// ---- Study 65. Fighting styles from motion capture. The hit rules stay the same: contact frames are timed to the game's own. ----
var mo65=(()=>{
 let D=null;const bones=['Pelvis','Lumbar','Thorax','Chest','Neck','Head','ClavicleL','ShoulderL','ForearmL','HandL','ClavicleR','ShoulderR','ForearmR','HandR','ThighL','ShinL','AnkleL','ThighR','ShinR','AnkleR'],swap=[0,1,2,3,4,5,10,11,12,13,6,7,8,9,17,18,19,14,15,16];
 (async()=>{try{const b=Uint8Array.from(atob(motion65.d),c=>c.charCodeAt(0)),r=new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))),u=new Uint8Array(await r.arrayBuffer()),n=motion65.n,N=n*83,o=new Int16Array(N);
  for(let c=0,i=0;c<83;c++){let v=0;for(let t=0;t<n;t++,i++){v+=(u[i]|u[N+i]<<8)<<16>>16;o[t*83+c]=v}}D=o}catch(e){console.warn('Study 65 motion',e.message)}})();
 // stance, stance weight, then a clip per attack button. Kicks are u, i, o. Heavy is l.
 const S={
  karate:{st:'karate',w:.72,aw:.36,i:'front',u:'side',o:'round',l:'lunge',k:'spear',air:'fly'},
  taek:{st:'sideS',w:.62,i:'high',u:'hook',o:'butterfly',l:'straight',air:'fly'},
  breaker:{st:'boxS',w:.45,i:'low',u:'heli',o:'flare',l:'kickflip',air:'bicycle'},
  boxer:{st:'boxS',w:.60,j:'jab',k:'cross',i:'low',u:'hook',o:'round',l:'straight',air:'fly'},
  acro:{st:'guardS',w:.55,i:'high',u:'heli',o:'bicycle',l:'lunge',air:'butterfly'},
  brawl:{st:'guardS',w:.62,k:'cross',i:'low',u:'front',o:'fly',l:'lunge',air:'fly'},
  precise:{st:'karate',w:.55,aw:.20,j:'spear',i:'front',u:'hook',o:'side',l:'straight',air:'fly'}
 };
 const who={tone:'brawl',windsay:'acro',dachaman:'brawl',streetguy:'taek',saan:'karate',unclu:'brawl',jory:'boxer',uncridikolous:'breaker',tufflaun:'brawl',tonyt:'precise',ikemidas:'brawl',zaya:'acro',jlimm:'boxer',aelo:'taek',rich:'brawl',loukane:'breaker',jkilla:'acro',roro:'boxer',mills:'precise',jbooth:'boxer',baetresy:'taek',amtrak:'boxer',bigd:'brawl',klazik:'precise',silence:'karate',aliciamonee:'breaker',neil:'karate',malachi:'brawl',tevin:'breaker',royce:'precise',skinny:'acro',ember:'karate',djbryan:'breaker',nate:'precise',chapis:'acro',chichi:'taek',bfields:'brawl',djcommando:'breaker',beezy:'acro',ti:'taek',jay:'precise',arnold:'brawl',capone:'boxer',coache:'boxer',dna:'karate',diamond:'karate',ejswavv:'breaker',felixjones:'acro',heath:'brawl',jbiii:'karate',jilla:'boxer',kelz:'precise',mrchampman:'taek',otbkb:'brawl',omenblack:'brawl',oxmccoy:'brawl',souljagp:'brawl'};
 const flip=id=>{let h=0;for(const c of id)h=h*31+c.charCodeAt(0)|0;return (h>>>3)%2===1},Q=Array.from({length:20},()=>new It.Quaternion()),q=new It.Quaternion(),P=new It.Vector3(),a=new It.Vector3(),cl=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),ss=(l,h,x)=>{x=cl((x-l)/(h-l));return x*x*(3-2*x)};
 const map=new WeakMap(),rig=f=>{let m=map.get(f.skinMesh.skeleton);if(!m){const B=f.skinMesh.skeleton.bones;m=bones.map(n=>B.find(b=>b.name===n));map.set(f.skinMesh.skeleton,m)}return m};
 // The recording bends its elbows about an axis 150 degrees away from this skeleton's hinge. Hand the turn to the
 // shoulder and the wrist: the fist stays where it was, and a blend with the game's own arms no longer folds them flat.
 const YAX=new It.Vector3(0,1,0),turnY=[new It.Quaternion().setFromAxisAngle(YAX,-Math.PI*5/6),new It.Quaternion().setFromAxisAngle(YAX,Math.PI*5/6)],backY=turnY.map(x=>x.clone().invert());
 function arms(){for(let i=0;i<2;i++){const s=7+i*4,F=Q[s+1],h=Math.acos(cl(Math.abs(F.w)));Q[s].multiply(turnY[i]);F.set(Math.sin(h),0,0,Math.cos(h));Q[s+2].premultiply(backY[i])}}
 function sample(name,fr,mir){const [o,n]=motion65.m[name];fr=cl(fr,0,n-1);const i=Math.min(n-2,fr|0),u=fr-i,A=(o+i)*83,B=A+83;
  for(let k=0;k<20;k++){const s=mir?swap[k]:k,x=A+s*4,y=B+s*4,t=Q[k];t.set(D[x],D[x+1],D[x+2],D[x+3]);q.set(D[y],D[y+1],D[y+2],D[y+3]);t.normalize().slerp(q.normalize(),u);if(mir)t.set(t.x,-t.y,-t.z,t.w)}
  arms();
  const p=j=>(D[A+80+j]*(1-u)+D[B+80+j]*u)/4096;P.set(mir?-p(0):p(0),p(1),p(2))}
 function apply(f,w,sway,ground,aw=1){const b=rig(f);if(w<.004)return;for(let k=0;k<20;k++)b[k]?.quaternion.slerp(Q[k],k>5&&k<14?w*aw:w);
  const h=f.hip.position;h.x+=cl(P.x*sway,-.3,.3)*w;h.z+=cl(P.z*sway,-.4,.4)*w;h.y+=(P.y-h.y)*w;f.root.updateMatrixWorld(true);
  let low=9;for(const L of f.legs){low=Math.min(low,L.shoe.getWorldPosition(a).y-.095,L.toe.getWorldPosition(a).y-.028)}for(const L of f.arms)low=Math.min(low,L.f.getWorldPosition(a).y-.06);low=Math.min(low,f.head.getWorldPosition(a).y-.10,f.hip.getWorldPosition(a).y-.13);
  low-=f.root.position.y;if(low<0||ground&&low<.35){h.y-=low*(low<0?1:w)/f.root.scale.y;f.root.updateMatrixWorld(true)}}
 function pose(f,dt){if(!D||!f.root.visible||f.freeze)return;const st=S[who[f.profile.id]]||S.brawl,mir=flip(f.profile.id);
  if(f.mo){if(ve!=='fight'&&ve!=='round'&&ve!=='pause')return;const m=f.mo;sample(m.clip,m.fr,m.mir??mir);apply(f,m.w??1,m.sway??0,!!m.ground);return}
  if(ve!=='fight'||B0>0&&!zt||YA){f.st65=0;return}
  const h=f.att;let k=0;
  if(h&&!h.ki&&!h.command&&!h.signature&&h.key!=='t'&&!f.beam&&!f.stun){let c=f.y>.32&&'uio'.includes(h.key)?st.air:st[h.key];if(c&&h.def&&(h.def[0]>.06)){
    const [,n,ci]=motion65.m[c],b=h.def[0],x=h.def[1],T=h.time,s=Math.max(0,ci-9),fr=T<b?s+(ci-s)*Math.pow(cl(T/b),1.2):ci+(n-1-ci)*.86*cl((T-b)/Math.max(.05,x-b));
    k=ss(0,.42,T/b)*(1-ss(.55,.98,(T-b)/Math.max(.05,x-b)));sample(c,fr,mir!==!!f.tone&&'jk'.includes(h.key)?!mir:mir);apply(f,.96*k,.35,f.y<.05&&!['fly','butterfly','bicycle','backflip'].includes(c))}}
  const reel=f.stun>0&&f.y<.05&&!f.guard&&!f.freeze&&!f.ko&&!h,busy=!reel&&(h||f.stun>0||f.guard||f.dash>0||f.chase>0||f.beam||f.charge||f.slip||f.signature||f.skill||f.route||f.roll||f.landing||f.pursuit||f.y>.02||f.ko),mv=cl(Math.hypot(f.vx,f.vz)*.8+Math.abs(f.walk||0));
  const goal=busy?0:reel?.94:st.w*(1-mv*.92);f.st65=(f.st65||0)+(goal-(f.st65||0))*(1-Math.exp(-dt*(reel?40:goal<(f.st65||0)?22:9)));
  if(f.st65>.01&&!k){const [,n,ci]=motion65.m[st.st];sample(st.st,ci+(n/2-1)*.9*Math.sin(f.animTime*(3.1+.7*(f.i))+f.i),mir);apply(f,f.st65,0,true,reel?1:st.aw??1)}
  // backing up or circling keeps the guard up; only a run forward pumps the arms
  const ug=busy||reel?0:.84*ss(.12,.6,mv)*(1-.9*ss(.35,.85,f.forward||0));f.up65=(f.up65||0)+(ug-(f.up65||0))*(1-Math.exp(-dt*(busy?30:13)));
  if(f.up65>.01&&!k){const c=st.aw?'guardS':st.st,[,n,ci]=motion65.m[c];sample(c,ci+(n/2-1)*.7*Math.sin(f.animTime*3.4+f.i),mir);const b=rig(f);for(let i=6;i<14;i++)b[i]?.quaternion.slerp(Q[i],f.up65);f.root.updateMatrixWorld(true)}}
 // Which hand or foot is furthest forward when a clip makes contact (worked out once per clip).
 const limbs={},punch=new Set(['jab','cross','straight','lunge','spear']);
 function limbOf(f){let c,m;const h=f.att;if(f.mo){c=f.mo.clip;m=f.mo.mir??flip(f.profile.id)}else{if(!h||h.command||h.signature||h.ki)return null;const st=S[who[f.profile.id]]||S.brawl;c=f.y>.32&&'uio'.includes(h.key)?st.air:st[h.key];if(!c||!motion65.m[c])return null;m=flip(f.profile.id)!==!!f.tone&&'jk'.includes(h.key)?!flip(f.profile.id):flip(f.profile.id)}
  const id=c+(m?1:0);if(limbs[id])return limbs[id];const b=rig(f),keep=b.map(x=>x&&x.quaternion.clone()),fw=new It.Vector3(Math.sin(f.root.rotation.y),0,Math.cos(f.root.rotation.y));sample(c,motion65.m[c][2],m);for(let k=0;k<20;k++)b[k]?.quaternion.copy(Q[k]);f.root.updateMatrixWorld(true);
  const o=b[0].getWorldPosition(new It.Vector3()),r=(punch.has(c)?[[9,'HandL'],[13,'HandR']]:[[16,'AnkleL'],[19,'AnkleR']]).map(([i,n])=>[n,b[i].getWorldPosition(new It.Vector3()).sub(o).dot(fw)]).sort((x,y)=>y[1]-x[1])[0][0];
  for(let k=0;k<20;k++)keep[k]&&b[k].quaternion.copy(keep[k]);f.root.updateMatrixWorld(true);return limbs[id]=r}
 const play=(f,clip,fr,o={})=>{f.mo={clip,fr,...o}};
 return {limbOf,rig,raw:(n,fr,m)=>{sample(n,fr,m);return {Q,P}},ground(f,w){let low=9;for(const L of f.legs)low=Math.min(low,L.shoe.getWorldPosition(a).y-.095,L.toe.getWorldPosition(a).y-.028);for(const L of f.arms)low=Math.min(low,L.f.getWorldPosition(a).y-.06);low=Math.min(low,f.head.getWorldPosition(a).y-.10,f.hip.getWorldPosition(a).y-.13);low-=f.root.position.y;if(low<0||low<.3){f.hip.position.y-=low*(low<0?1:w)/f.root.scale.y;f.root.updateMatrixWorld(true)}},pose,play,stop:f=>{f.mo=null},clip:n=>motion65.m[n],get ready(){return !!D},S,who}
})();
