// ---- Study 73. Hit boxes that fit the body. Seventeen capsules measured on each fighter, limbs that sweep through space,
// hits that know what they touched, counters and punishes, limb clashes, and push boxes with weight. ----
const hit73=(()=>{
 const V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),st=new WeakMap(),FIST=.078,FOOT=.092,LIVE=.105;
 // name, bone a, bone b, zone, default radius
 const PART=[['head','Head','Head','head',.118],['neck','Neck','Head','head',.066],['chest','ShoulderL','ShoulderR','chest',.135],['ribs','Thorax','Chest','chest',.155],['belly','Pelvis','Thorax','gut',.140],['hips','ThighL','ThighR','gut',.130]];
 for(const s of 'LR')PART.push(['arm','Shoulder'+s,'Forearm'+s,'arm',.058],['fore','Forearm'+s,'Hand'+s,'arm',.048],['hand','Hand'+s,'Hand'+s,'arm',.058],['thigh','Thigh'+s,'Shin'+s,'leg',.088],['shin','Shin'+s,'Ankle'+s,'leg',.060],['foot','Ankle'+s,'Toe'+s,'leg',.052]);
 const N=PART.length,ARM=k=>PART[k][3]==='arm';
 // Measure the capsules on the fighter's own baked body, once.
 const SIZE=new WeakMap();
 function size(f){const h=f.rig73?.h;if(!h)return null;let r=SIZE.get(h);if(r)return r;const si=h.a.skinIndex.v,sw=h.a.skinWeight.v,p=h.pos,S=body73.SLOT,B=n=>h.bp[S.indexOf(n)],bag=PART.map(()=>[]),of73={};
  S.forEach((n,i)=>{const s=/L\d?$|L(PIP|DIP)?$/.test(n)&&n!=='Pelvis'?0:1,o=6+s*6;let k=-1;if(n==='Neck')k=1;else if(n==='Chest'||n.startsWith('Clav'))k=3;else if(n==='Thorax'||n==='Lumbar')k=4;else if(n==='Pelvis')k=5;else if(n.startsWith('Arm'))k=o;else if(n.startsWith('Fore'))k=o+1;else if(n.startsWith('Leg'))k=o+3;else if(n.startsWith('Shin'))k=o+4;else if(n.startsWith('Ankle')||n.startsWith('Toe'))k=o+5;of73[i]=k});
  const seg={1:['Neck','Head'],3:['Thorax','Chest'],4:['Pelvis','Thorax'],5:['Leg0L','Leg0R']};for(let s=0;s<2;s++){const c='LR'[s],o=6+s*6;seg[o]=['Arm0'+c,'Fore0'+c];seg[o+1]=['Fore0'+c,'Hand'+c];seg[o+3]=['Leg0'+c,'Shin'+c];seg[o+4]=['Shin'+c,'Ankle'+c];seg[o+5]=['Ankle'+c,'Toe'+c]}
  for(let i=0;i<h.n;i+=3){let b=0;for(let k=1;k<4;k++)if(sw[4*i+k]>sw[4*i+b])b=k;const k=of73[si[4*i+b]];if(k==null||k<0)continue;const [a,c]=seg[k].map(B),x=p[4*i],y=p[4*i+1],z=p[4*i+2],dx=c.x-a.x,dy=c.y-a.y,dz=c.z-a.z,u=cl(((x-a.x)*dx+(y-a.y)*dy+(z-a.z)*dz)/(dx*dx+dy*dy+dz*dz)),ex=x-a.x-u*dx,ey=y-a.y-u*dy,ez=z-a.z-u*dz;bag[k].push(Math.sqrt((k===3||k===4?.36:1)*ex*ex+ey*ey+ez*ez))}
  if(h.real)return SIZE.set(h,r=real(f)),r;
  r=bag.map((l,k)=>{const d=PART[k][4];if(l.length<20)return d;l.sort((a,b)=>a-b);return cl(l[l.length*.62|0],d*.75,d*1.75)});r[2]=cl(r[3]*.94,.10,.24);SIZE.set(h,r);return r}
 // new bodies: radii from the measured surface
 function real(f){const o=skin76.of(f),m=(a,b)=>o.mean(a,b),l=n=>{let s=0;const g=o.limb[n].g;for(const v of g)s+=v;return s/g.length};const r=PART.map(p=>p[4]);r[0]=.108;r[1]=.070;r[2]=cl(m(8,9)*.74,.11,.19);r[3]=cl(m(5,7)*.90,.12,.22);r[4]=cl(m(1,4)*.92,.12,.24);r[5]=cl(m(0,1)*.80,.12,.20);for(let s=0;s<2;s++){const c='LR'[s],b=6+s*6;r[b]=l('Arm'+c)*.95;r[b+1]=l('Fore'+c)*.95;r[b+2]=.062;r[b+3]=l('Leg'+c)*.92;r[b+4]=l('Shin'+c)*.90;r[b+5]=cl(o.foot[c].w,.04,.07)}return r}
 const get=f=>{let s=st.get(f);if(!s||s.sk!==f.skinMesh.skeleton)st.set(f,s={sk:f.skinMesh.skeleton,box:PART.map(()=>({a:V(),b:V(),r:.1})),tip:{},was:{},t:-1,hit:null,dent:{x:0,v:0,t:9}});return s};
 // Where the capsules are right now.
 const m=V(),d=V(),e=V(),q=new It.Quaternion();
 function boxes(f){const s=get(f),R=size(f),k=f.uni73||1;for(let i=0;i<N;i++){const [n,A,B]=PART[i],o=s.box[i],a=land66.bone(f,A),b=A===B?a:land66.bone(f,B);if(!a||!b)continue;a.getWorldPosition(o.a);A===B?o.b.copy(o.a):b.getWorldPosition(o.b);o.r=(R?R[i]:PART[i][4])*k;
   if(n==='head'){a.getWorldQuaternion(q);d.set(0,1,0).applyQuaternion(q);e.set(0,0,1).applyQuaternion(q);o.b.copy(o.a).addScaledVector(d,.135*k).addScaledVector(e,.012*k);o.a.addScaledVector(d,.055*k).addScaledVector(e,.022*k)}
   else if(n==='chest'){d.subVectors(o.b,o.a);const l=d.length()||1,c=Math.max(.2,(l*.5-o.r*.62)/(l*.5));m.addVectors(o.a,o.b).multiplyScalar(.5);o.a.sub(m).multiplyScalar(c).add(m);o.b.sub(m).multiplyScalar(c).add(m);o.a.y-=.05*k;o.b.y-=.05*k}
   else if(n==='hips'){m.addVectors(o.a,o.b).multiplyScalar(.5);o.a.lerp(m,.35);o.b.lerp(m,.35)}
   else if(n==='hand'){b.getWorldQuaternion(q);d.set(0,(f.real75?-.078:-.05)*k,.012*k).applyQuaternion(q);o.a.add(d);o.b.copy(o.a)}}
  return s.box}
 // Closest points of two segments.
 const u1=V(),u2=V(),u3=V(),c1=V(),c2=V();
 function gap(p1,q1,p2,q2){u1.subVectors(q1,p1);u2.subVectors(q2,p2);u3.subVectors(p1,p2);const a=u1.dot(u1),g=u2.dot(u2),f=u2.dot(u3);let s=0,t=0;if(a<1e-8&&g<1e-8){}else if(a<1e-8)t=cl(f/g);else{const c=u1.dot(u3);if(g<1e-8)s=cl(-c/a);else{const b=u1.dot(u2),n=a*g-b*b;s=n>1e-9?cl((b*f-c*g)/n):0;t=(b*s+f)/g;if(t<0){t=0;s=cl(-c/a)}else if(t>1){t=1;s=cl((b-c)/a)}}}c1.copy(p1).addScaledVector(u1,s);c2.copy(p2).addScaledVector(u2,t);return c1.distanceTo(c2)}
 const LIMB={HandL:7,HandR:13,AnkleL:10,AnkleR:16},kick=k=>'oiu'.includes(k);
 // Drawn frame done: remember where every fist and foot was and where it is, so nothing can tunnel through a body.
 function frame(f){const s=get(f),B=boxes(f);for(const n in LIMB){const i=LIMB[n],c=n[0]==='H'?B[i+1].a:m.addVectors(B[i+1].a,B[i+1].b).multiplyScalar(.5);(s.was[n]??=V()).copy(s.tip[n]||c);(s.tip[n]??=V()).copy(c);if(s.was[n].distanceTo(c)>1.2)s.was[n].copy(c)}}
 // Does this strike touch that body? Returns the part, the place and how deep.
 function touch(t,o,key,pad=.03){const s=get(t),v=get(o);if(!s.tip.HandL||!v.tip.HandL)return null;const list=kick(key)?['AnkleL','AnkleR']:['HandL','HandR'],fx=Math.sin(t.yaw),fz=Math.cos(t.yaw),k=t.uni73||1;let best=null,arm=null;
  for(const n of list){const i=LIMB[n],lim=s.box[i],tip=s.tip[n],r=(n[0]==='H'?FIST:FOOT)*k;if((tip.x-t.x)*fx+(tip.z-t.z)*fz<.30)continue;
   for(let j=0;j<N;j++){const b=v.box[j];if(ARM(j)&&PART[j][0]==='hand'&&!o.guard)continue;let g=gap(s.was[n],tip,b.a,b.b)-r-b.r,w=c2.clone(),y=c1.clone();const g2=gap(lim.a,lim.b,b.a,b.b)-s.box[i].r-b.r+.03;if(g2<g){g=g2;w=c2.clone();y=c1.clone()}
    if(g>pad)continue;const c={g,part:PART[j][0],zone:PART[j][3],r:b.r,on:w,from:y,limb:n};if(ARM(j)){if(!arm||g<arm.g)arm=c}else if(!best||g<best.g)best=c}}
  // a raised arm in the way only counts when nothing behind it can be reached
  const c=o.guard?(arm&&(!best||arm.g<best.g+.10)?arm:best):best||arm;if(!c)return null;d.subVectors(c.from,c.on);if(d.lengthSq()<1e-6)d.set(-fx,0,-fz);d.normalize();c.point=c.on.clone().addScaledVector(d,c.r);c.dir=d.clone().negate();return c}
 function mark(t,o,c){get(t).hit={...c,time:wn,on:o};return true}
 const last=t=>{const h=get(t).hit;return h&&wn-h.time<.02?h:null};
 // The beat of contact. In range and the limb is on its way in: the blow counts. Otherwise it has to touch while it is live.
 function beat(t,o,h,key,near){if(near){const a=act76.mark(t,o);if(a){mark(t,o,a);return true}}const c=touch(t,o,key,h.command||h.signature||h.route?.60:near?.26:.03);if(c){mark(t,o,c);return true}get(t).hit=null;return !!(near&&(h.command||h.signature||h.route||h.skill))}
 const late=(t,o,key)=>{const c=touch(t,o,key);return c?mark(t,o,c):false};
 // ---------- what the blow found ----------
 const ZONE={head:1.08,chest:1,gut:1,leg:.90,arm:.86},READ={counter:1.18,punish:1.10};
 function read(t,A,key,far){const h=A.att;t.read73=null;if(far||A.guard||A.stun>0||!h?.def||h.ki)return;if(!h.landed&&h.time>.03)t.read73='counter';else if(h.landed&&!h.connected&&h.time<h.def[1])t.read73='punish'}
 const factor=(t,far)=>{const h=far?null:last(t);return (h?ZONE[h.zone]:1)*(READ[t.read73]||1)};
 const zone=t=>{const h=last(t);return h?(h.zone==='arm'?'chest':h.zone):null},point=t=>last(t)?.point||null;
 // after the hit is certain
 function struck(t,A,key,power,dir,p,far){dent(A,p,dir,power);const w=t.read73;if(!w)return;const s=w==='counter'?1.30:1.16;if(A.stun>0&&!A.freeze){A.stun*=s;A.hitDuration=A.stun}
  if(t.combo<=1){Ss(w==='counter'?'COUNTER <b>HIT</b>':'PUNISH',.5);Qs=Math.max(Qs,w==='counter'?.105:.08);of(_n,p,w==='counter'?0xffd84a:0x8dfbff,1.35,.24,_A(),dir);u0(p,0xffffff,12,.9);bf(w==='counter'?1174:880,.12,'triangle',.09,w==='counter'?587:440)}t.read73=null}
 // Flesh and cloth give way where the blow lands, then ring for a moment.
 function dent(A,p,dir,power){const k=cl(.35+power/120,.4,1.3)*(B7.matches?.4:1),s=get(A).dent,u=A.paint?.uniforms;if(!u?.dent73)return;s.v=2.6*k;s.x=.012*k;s.t=0;u.dent73.value.set(p.x-A.root.position.x,p.y-A.root.position.y,p.z-A.root.position.z,1);s.dir=dir.clone().normalize()}
 function wobble(f,dt){const s=get(f).dent,u=f.paint?.uniforms;if(!u?.dent73||!s.dir)return;s.t+=dt;for(let n=Math.max(1,Math.ceil(dt*400)),h=dt/n,i=0;i<n;i++){s.v+=(-1500*s.x-26*s.v)*h;s.x+=s.v*h}if(s.t>.7){u.push73.value.set(0,0,0,0);s.dir=null;return}u.push73.value.set(s.dir.x*s.x,s.dir.y*s.x,s.dir.z*s.x,s.t)}
 // ---------- limbs that meet in the air ----------
 let lastClash=-9;const plain=h=>h?.def&&!h.landed&&!h.ki&&!h.command&&!h.signature&&!h.technique&&!h.skill&&!h.route&&'jkluio'.includes(h.key)&&h.time>h.def[0]*.62;
 function clash(){if(ve!=='fight'||_t||duel67.on||fin65.on||Zf.duel||Qs>0||wn-lastClash<2.2)return;const [a,b]=Ht;if(!plain(a.att)||!plain(b.att)||a.stun||b.stun)return;const A=get(a),B=get(b);
  for(const n of kick(a.att.key)?['AnkleL','AnkleR']:['HandL','HandR'])for(const k of kick(b.att.key)?['AnkleL','AnkleR']:['HandL','HandR']){const x=A.box[LIMB[n]],y=B.box[LIMB[k]];if(!A.tip[n]||!B.tip[k])continue;const fa=(A.tip[n].x-a.x)*Math.sin(a.yaw)+(A.tip[n].z-a.z)*Math.cos(a.yaw),fb=(B.tip[k].x-b.x)*Math.sin(b.yaw)+(B.tip[k].z-b.z)*Math.cos(b.yaw);if(fa<.38||fb<.38)continue;
   if(Math.min(gap(x.a,x.b,y.a,y.b)-x.r-y.r,gap(A.was[n],A.tip[n],B.was[k],B.tip[k])-FIST-FIST)>.015)continue;
   lastClash=wn;const p=c1.clone().add(c2).multiplyScalar(.5),g=V(b.x-a.x,0,b.z-a.z).normalize(),ma=body70.mass(a),mb=body70.mass(b);for(const [f,s,o,i] of [[a,-1,ma,mb],[b,1,mb,ma]]){f.att=null;f.dash=f.chase=0;f.stun=f.hitDuration=.16;f.reaction='k';Kf(f,g,s*6.2*2*i/(ma+mb))}
   Qs=Math.max(Qs,.085);k0=Math.max(k0,.06);u0(p,0xfff1b0,22,1.15);u0(p,0xffffff,8,.7);of(_n,p,0xffe08a,1.25,.22,_A(),g);bf(1320,.10,'square',.07,320);bf(180,.14,'triangle',.16,70);Un(3600,120,.26,.22);Ss('CLASH',.42);return}}
 // ---------- push boxes ----------
 const wide=f=>{const s=get(f);if(s.wide)return s.wide;const R=size(f);if(!R)return .27;const a=land66.at(f,'ShoulderL').distanceTo(land66.at(f,'ShoulderR'))*.5+R[2]*.35*(f.uni73||1);return s.wide=cl(a,.2,.44)};
 const room=()=>cl(1.09+.85*(wide(Ht[0])+wide(Ht[1])-.50),1.05,1.28);
 const share=(f,o)=>{const a=body70.mass(f),b=body70.mass(o);return 2*b/(a+b)};
 // ---------- training view ----------
 let on=false,grp=null;const COL={hurt:0x35e08a,arm:0x3fc4ff,live:0xff3b30,wind:0xffb020,guard:0x5b8cff,push:0xffe14a};
 function build(){grp=new It.Group();grp.name='Hit boxes';const ball=new It.SphereGeometry(1,14,10),rod=new It.CylinderGeometry(1,1,1,14,1,true);grp.sets=Ht.map(()=>PART.concat([['x'],['y']]).map(()=>{const mat=new It.MeshBasicMaterial({color:COL.hurt,transparent:true,opacity:.26,depthTest:false,depthWrite:false,fog:false,toneMapped:false}),g=new It.Group(),a=new It.Mesh(ball,mat),b=new It.Mesh(ball,mat),c=new It.Mesh(rod,mat);for(const o of [a,b,c]){o.renderOrder=40;g.add(o)}g.set=(p,q,r,col,op)=>{a.position.copy(p);b.position.copy(q);a.scale.setScalar(r);b.scale.setScalar(r);const l=p.distanceTo(q);b.visible=c.visible=l>.004;if(c.visible){c.position.addVectors(p,q).multiplyScalar(.5);c.scale.set(r,l,r);c.quaternion.setFromUnitVectors(m.set(0,1,0),d.subVectors(q,p).normalize())}mat.color.setHex(col);mat.opacity=op;g.visible=true};grp.add(g);return g}));
  grp.ring=Ht.map(()=>{const r=new It.Mesh(new It.RingGeometry(.96,1,48),new It.MeshBasicMaterial({color:COL.push,transparent:true,opacity:.9,depthTest:false,side:It.DoubleSide,toneMapped:false}));r.rotation.x=-Math.PI/2;r.renderOrder=41;grp.add(r);return r});df.add(grp)}
 function draw(){const show=on&&zt&&ve==='fight'&&!YA;if(!show){if(grp)grp.visible=false;return}if(!grp)build();grp.visible=true;for(const f of Ht){const s=get(f),G=grp.sets[f.i],h=f.att,T=h?.def?h.time:0,live=h?.def&&!h.ki&&T>=h.def[0]-.017&&T<=h.def[0]+LIVE,wind=h?.def&&!h.ki&&T<h.def[0];
   for(let i=0;i<N;i++){const b=s.box[i],a=ARM(i);G[i].set(b.a,b.b,b.r,f.guard&&a?COL.guard:f.inv>0?0xffffff:a?COL.arm:COL.hurt,f.inv>0?.10:.24)}
   const lim=h?.def&&!h.ki?(kick(h.key)?['AnkleL','AnkleR']:['HandL','HandR']):[];for(let k=0;k<2;k++){const n=lim[k],g=G[N+k];g.visible=false;if(!n||!s.tip[n])continue;const fw=(s.tip[n].x-f.x)*Math.sin(f.yaw)+(s.tip[n].z-f.z)*Math.cos(f.yaw);if(fw<.30||!(live||wind))continue;g.set(s.was[n],s.tip[n],(n[0]==='H'?FIST:FOOT)*(f.uni73||1)*1.12,live?COL.live:COL.wind,live?.78:.42)}
   const r=grp.ring[f.i];r.position.set(f.x,.035,f.z);r.scale.setScalar(room()*.5)}}
 // frame data of the last strike, for people who want to learn the game
 let note=null;const NAME={j:'Jab',k:'Cross',l:'Heavy punch',u:'Low kick',i:'Kick',o:'Heavy kick',launch:'Launch'};
 function data(t,A,key,far){if(!on||!zt||far)return;const h=t.att;if(!h?.def)return;const F=x=>Math.round(x*60),adv=F(A.stun-(h.def[1]-h.def[0])),z=last(t);note.innerHTML=`<b>${NAME[key]||'Special'}</b> starts <b>${F(h.def[0])}</b> · live <b>${F(LIVE)}</b> · ends <b>${F(h.def[1])}</b> · on hit <b>${adv>=0?'+':''}${adv}</b>${z?` · <b>${z.part}</b>`:''}`;note.hidden=false}
 function toggle(v=!on){on=v;btn.classList.toggle('on73',on);btn.setAttribute('aria-pressed',on);if(!on&&note)note.hidden=true}
 const css=document.createElement('style');css.textContent='#box73.on73{background:#c4f9ff;color:#080b10}#note73{position:fixed;left:50%;top:21vh;transform:translateX(-50%);z-index:7;background:#0b1226e6;color:#c9d6ea;font:600 clamp(11px,min(1.5vw,2.6vh),17px)/1.3 S,Arial,sans-serif;padding:.45em .9em;white-space:nowrap;pointer-events:none;border-left:.22em solid #35e08a}#note73 b{color:#fff}#note73[hidden],.demo #box73{display:none!important}@media(max-aspect-ratio:1/1){#note73{top:15vh;white-space:normal;width:88vw;text-align:center}}';document.head.append(css);
 const btn=document.createElement('button');btn.id='box73';btn.type='button';btn.textContent='Hit boxes';btn.title='Show hit boxes and frame data (7)';btn.setAttribute('aria-pressed','false');btn.hidden=true;btn.onclick=()=>{toggle();bf(on?880:440,.07,'triangle',.07)};document.querySelector('#rate').after(btn);note=document.createElement('div');note.id='note73';note.hidden=true;document.body.append(note);
 addEventListener('keydown',x=>{if(x.code==='Digit7'&&!x.repeat&&zt&&ve==='fight'&&!x.ctrlKey&&!x.metaKey)btn.click()});
 {const row=document.querySelector('.help-table tbody tr:last-child');if(row){const n=row.cloneNode(true),c=n.cells,v=['Hit boxes, frame data','7 · Training','Training menu','Hit boxes button'];for(let i=0;i<c.length&&i<4;i++){const k=c[i].querySelector('kbd');(k||c[i]).textContent=v[i]}row.before(n)}}
 function tick(dt){btn.hidden=!zt||lesson68?.on;if(btn.hidden||!on)note.hidden=true;for(const f of Ht)if(f.root.visible){frame(f);wobble(f,dt)}safe65(clash);safe65(draw)}
 return {tick,touch,beat,late,read,factor,zone,point,struck,data,room,share,toggle,boxes,size,get,PART,gap,last,get on(){return on},reset(){for(const f of Ht){const s=st.get(f);if(s){s.hit=null;s.tip={};s.was={}}}lastClash=-9}}
})();
