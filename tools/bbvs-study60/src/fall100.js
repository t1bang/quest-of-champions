// ---- Study 100. Falls: what a body in the air and on the floor tries to do, and how it comes down.
// The fight still decides where a body goes and when it may get up. This decides how it looks: thrown by the blow at the place it was hit,
// turning once round its own middle, arms and legs trailing, hands out for the floor, a real landing with a bounce, then lying as it fell.
const fall100=(()=>{
 const R=rag100,{qmul,qinv,qrot,qlog,qexp,cross,dot,nrm,eul}=R,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,DG=Math.PI/180;
 // an arm from two directions in the chest's own frame: where the upper arm points, where the elbow folds to (side +1 left, -1 right)
 const quatOf=(x,y,z)=>{const t=x[0]+y[1]+z[2];let q;if(t>0){const s=.5/Math.sqrt(t+1);q=[(y[2]-z[1])*s,(z[0]-x[2])*s,(x[1]-y[0])*s,.25/s]}else if(x[0]>y[1]&&x[0]>z[2]){const s=2*Math.sqrt(1+x[0]-y[1]-z[2]);q=[.25*s,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){const s=2*Math.sqrt(1+y[1]-x[0]-z[2]);q=[(y[0]+x[1])/s,.25*s,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{const s=2*Math.sqrt(1+z[2]-x[0]-y[1]);q=[(z[0]+x[2])/s,(z[1]+y[2])/s,.25*s,(x[1]-y[0])/s]}return q};
 const arm=(sd,d,f)=>{const y=nrm([-d[0]*sd,-d[1],-d[2]]),f0=[f[0]*sd,f[1],f[2]],k=dot(f0,y),z=nrm([-(f0[0]-k*y[0]),-(f0[1]-k*y[1]),-(f0[2]-k*y[2])]);return quatOf(cross(y,z),y,z)},hinge=a=>eul(a,0,0);
 // a whole pose: spine, neck, arms [direction, fold, elbow], legs [forward, out, turn, knee], feet
 const pose=(p)=>{const g=[[0,0,0,1]];g[1]=eul(p.sp*.5,0,(p.sd||0)*.5);g[2]=eul(p.sp*.5,p.tw||0,(p.sd||0)*.5);g[3]=eul(p.nk,p.ny||0,p.nz||0);for(const [i,sd,a] of [[4,1,p.L],[6,-1,p.R]]){g[i]=arm(sd,a[0],a[1]);g[i+1]=hinge(a[2])}for(const [i,sd,l] of [[8,1,p.l],[11,-1,p.r]]){g[i]=eul(-l[0],l[2]*sd,l[1]*sd);g[i+1]=hinge(l[3]);g[i+2]=eul(l[4]??25,0,0)}return g};
 const POSE={
  // arms and legs thrown about, never still
  flail:(t,s)=>{const a=Math.sin(t*7.5+s),b=Math.sin(t*6.4+s*2+1.3),c=Math.sin(t*8.3+s*3+2.2),d=Math.sin(t*7.1+s+4);return pose({sp:-6+7*b,nk:-8+10*c,ny:12*a,L:[[.78,.10+.42*a,.28+.40*b],[-.15,.55,.7],46+22*c],R:[[.78,.02+.42*d,.28-.40*b],[-.15,.55,.7],46-22*a],l:[34+26*c,11,0,48+24*a],r:[34-26*c,11,0,48-24*d]})},
  // folded over a blow to the middle: back first, arms and legs behind
  fold:()=>pose({sp:30,nk:16,L:[[.34,-.10,.92],[-.2,.5,.5],22],R:[[.34,-.16,.92],[-.2,.5,.5],26],l:[74,7,0,26],r:[66,7,0,34]}),
  // bent back from a blow under the chin
  arch:()=>pose({sp:-26,nk:-30,L:[[.80,.02,-.30],[-.1,.6,.6],34],R:[[.84,.16,-.22],[-.1,.6,.6],30],l:[-4,9,0,46],r:[16,9,0,62]}),
  // ready for the floor, on the back: chin in, arms out to slap it
  back:()=>pose({sp:18,nk:30,L:[[.80,-.52,-.24],[.1,.3,.9],20],R:[[.80,-.52,-.24],[.1,.3,.9],20],l:[46,10,0,52],r:[38,10,0,44]}),
  // ready for the floor, on the front: hands in front, head up
  front:()=>pose({sp:-12,nk:-28,L:[[.55,.18,.80],[-.3,.75,.3],58],R:[[.55,.18,.80],[-.3,.75,.3],58],l:[-2,10,0,24],r:[6,10,0,34]}),
  side:()=>pose({sp:14,nk:6,L:[[.55,-.30,.72],[-.4,.5,.5],60],R:[[.55,-.30,.72],[-.4,.5,.5],60],l:[40,4,0,52],r:[22,4,0,40]}),
  lieBack:s=>pose({sp:4,nk:6,ny:22*Math.sin(s*3),L:[[.74,-.60+.5*ss(.4,.9,Math.sin(s*5)),-.04],[-.5,.3,.7],38],R:[[.74,-.66,-.02],[-.5,.3,.7],30],l:Math.sin(s*7)>0?[34,12,6,64]:[7,9,8,14],r:Math.sin(s*7)>0?[6,10,8,12]:[32,13,6,62]}),
  lieFront:s=>pose({sp:-4,nk:-6,ny:46*(Math.sin(s*3)>0?1:-1),L:[[.86,.30,.14],[.0,.9,.3],82],R:[[.90,-.30,.10],[.1,-.5,.5],48],l:Math.sin(s*7)>0?[26,22,0,56]:[-2,7,0,10],r:Math.sin(s*7)>0?[-2,7,0,12]:[24,22,0,54]}),
  lieSide:s=>pose({sp:16,nk:10,L:[[.40,-.30,.80],[-.4,.5,.5],56],R:[[.40,-.35,.78],[-.4,.5,.5],50],l:[44,2,0,60],r:[24,2,0,42]}),
  // knees give way
  crumple:()=>pose({sp:24,nk:20,L:[[.4,-.8,.3],[-.2,.2,1],40],R:[[.4,-.8,.3],[-.2,.2,1],40],l:[62,12,0,118,10],r:[50,14,0,104,10]}),
  // stuck to a wall: spread out
  wall:()=>pose({sp:-14,nk:-10,L:[[.86,.38,-.20],[0,.8,.3],44],R:[[.90,.20,-.20],[0,.8,.3],36],l:[8,20,8,26],r:[2,18,8,16]})};
 const blend=(a,b,k)=>a.map((q,i)=>{const r=b[i],d=q[0]*r[0]+q[1]*r[1]+q[2]*r[2]+q[3]*r[3],s=d<0?-1:1,v=[0,1,2,3].map(j=>q[j]*(1-k)+r[j]*k*s),l=Math.hypot(...v);return v.map(x=>x/l)});
 // how quickly each joint answers, in turns a second, at full strength: belly chest neck | arm elbow | hip knee ankle
 const HZ=[0,3.2,3.2,3.0,2.1,2.6,2.1,2.6,2.3,2.6,4,2.3,2.6,4];
 const trunk=S=>{const a=R.quat(S,0),b=R.quat(S,2),d=dot(a,b)+a[3]*b[3],s=d<0?-1:1,r=a.map((v,i)=>v+b[i]*s),l=Math.hypot(...r);return r.map(v=>v/l)};
 // seconds until the feet of the path touch the floor
 const left=f=>(f.vy+Math.sqrt(Math.max(0,f.vy*f.vy+42*Math.max(0,f.y))))/21;
 // ---------- how this fall ends ----------
 // dir: the way the blow pushed. zone: where it landed. up: thrown into the air. side: which side of the body it came from
 function plan(r,f,b){const S=r.S,q=trunk(S),T=Math.max(.05,left(f)),sp=Math.hypot(f.vx,f.vz);let e=sp>.8?[f.vx/sp,0,f.vz/sp]:[b.dir[0],0,b.dir[2]];e=nrm(e);const rnd=r.rnd;
  const front=qrot(q,[0,0,1]),top=qrot(q,[0,1,0]),towards=-(front[0]*e[0]+front[2]*e[2]);/* 1: looks at the attacker */
  let face=1,turns=0,twist=0;const u=rnd();
  if(r.n===1){/* the throw itself */
   if(b.zone==='leg'){face=u<.7?-1:1}// legs taken away: down on the front or the back
   else if(b.up){if(T>.9&&u<(b.hard?.55:.30))turns=1;else if(T>.7&&u>.80)twist=1}
   else if(b.side&&Math.abs(b.side)>.5&&u<.45)twist=.5;
   if(towards<-.3)face=-face}
  else{/* struck again in the air: keep the side that is already on its way up, unless there is time to turn */const now=front[1];face=now>.15?1:now<-.35?-1:r.face||1;if(T>.45&&b.hard&&u<.5)twist=.5*(face>0?1:1)}
  if(twist===.5)face=-face;
  const jit=(rnd()-.5)*.7,c=Math.cos(jit),s=Math.sin(jit);e=[e[0]*c+e[2]*s,0,e[2]*c-e[0]*s];
  // a body that is already lying with its head the other way is not turned end for end in a short hop
  if(r.n>1&&Math.abs(top[1])<.75&&T<.75){const h=nrm([top[0],0,top[2]]);if(h[0]*e[0]+h[2]*e[2]<.2)e=h}
  r.face=face;r.e=clear(r,e);lay(r);
  const w=qlog(qmul(r.want,qinv(q))),a=Math.hypot(...w);let ax=a>.05?[w[0]/a,w[1]/a,w[2]/a]:nrm(cross([0,1,0],e));let an=a;
  if(turns){/* once more round, backwards over the blow */const back=nrm(cross([0,1,0],e));if(dot(ax,back)<0){ax=ax.map(v=>-v);an=-an}an+=2*Math.PI}
  if(twist===1){/* a full turn about the body's own length on top of it */const l=qrot(q,[0,1,0]),sg=b.side<0?-1:1;r.roll={a:sg*2*Math.PI,t:T}}else r.roll=null;
  r.ax=ax;r.an=an;r.fresh=1}
 const lay=r=>{const e=r.e,y=nrm([e[0],.10,e[2]]),z0=[0,r.face,0],k=dot(z0,y),z=nrm([z0[0]-k*y[0],z0[1]-k*y[1],z0[2]-k*y[2]]);r.want=quatOf(cross(y,z),y,z)};
 // no room for the head between body and wall: lie along it instead
 function clear(r,e){const W=r.S.walls;if(!W)return e;const c=R.mid(r.S);for(const [d,w] of [[0,0],[2,1]]){if(W[w]-Math.abs(c[d])>1.15*r.S.z.k||e[d]*Math.sign(c[d])<.25)continue;const o=2-d,g=[0,0,0];g[o]=Math.abs(e[o])>.12?Math.sign(e[o]):(r.rnd()<.5?-1:1);g[d]=-.28*Math.sign(c[d]);return nrm(g)}return e}
 function steer(r,f,dt){if(r.want&&r.S.walls){const e=clear(r,r.e);if(e!==r.e){r.e=e;lay(r);r.ax=null}}
  const S=r.S,T0=left(f),T=Math.max(.05,T0-.02-.11*ss(.25,.8,T0));if(T0<.05||!r.want)return;const w=R.turning(S),q=trunk(S);if(!r.ax){const v=qlog(qmul(r.want,qinv(q))),a=Math.hypot(...v)||1e-9;r.ax=v.map(x=>x/a);r.an=a;r.roll=null}if(!r.fresh)r.an-=dot(w,r.ax)*dt;
  const e=qlog(qmul(r.want,qinv(q))),a=Math.hypot(...e)||1e-9,n=[e[0]/a,e[1]/a,e[2]/a];let best=e,bd=1e9;for(const k of [-1,0,1]){const g=a+k*2*Math.PI,v=[n[0]*g,n[1]*g,n[2]*g],d=Math.abs(dot(v,r.ax)-r.an)+(k?.35:0);if(d<bd){bd=d;best=v}}
  const p=(Math.abs(r.an)>3.4||r.roll?1.12:1.65)*ss(.05,.4,T)+1-ss(.05,.4,T);let g=[best[0]/T*p,best[1]/T*p,best[2]/T*p];if(r.roll&&r.roll.a){const l=qrot(q,[0,1,0]),v=r.roll.a/T;g=[g[0]+l[0]*v,g[1]+l[1]*v,g[2]+l[2]*v];if(!r.fresh)r.roll.a-=dot(w,l)*dt*.9;if(Math.abs(r.roll.a)<.3)r.roll=null}
  const m=Math.hypot(...g),top=12.5;if(m>top)g=g.map(v=>v*top/m);const k=r.fresh?.92:1-Math.exp(-dt*(T<.25?10:8.5));r.fresh=0;R.whirl(S,[(g[0]-w[0])*k,(g[1]-w[1])*k,(g[2]-w[2])*k])}
 // ---------- what the muscles want ----------
 function goals(r,f,dt,air){const S=r.S,t=r.t,T=left(f);r.limp=Math.max(0,r.limp-dt);r.floor=air?0:r.floor+dt;const q=trunk(S),fu=qrot(q,[0,0,1])[1];let g,str;
  if(r.wall>0){g=POSE.wall();str=1.1}
  else if(air){const fl=POSE.flail(t,r.seed),lead=r.zone==='gut'?POSE.fold():r.zone==='head'||r.zone==='chin'?POSE.arch():null;g=lead?blend(lead,fl,ss(.18,.46,r.since)):fl;const near=ss(.34,.10,T)*(f.vy<0?1:0);if(near>0)g=blend(g,r.face>0?POSE.back():POSE.front(),near);str=mix(.55,1.05,ss(0,.20,r.since))*(1+.45*near)}
  else{const s=r.floor,pick=fu>.42?POSE.lieBack:fu<-.42?POSE.lieFront:POSE.lieSide;g=pick(r.seed);const up=fu>0?POSE.back():POSE.front(),k=ss(.05,.24,s);g=blend(up,g,k);const st=ss(.42,.78,qrot(q,[0,1,0])[1]);if(st>0){const c=POSE.crumple();for(const i of [8,9,10,11,12,13])g[i]=blend([g[i]],[c[i]],st)[0];r.slack=1;r.buckle=st;const e=r.e||[1,0,0],fw=qrot(q,[0,0,1]),sg=r.tip??=(e[0]*fw[0]+e[2]*fw[2]>0?1:-1),a=cross([0,1,0],[fw[0]*sg,0,fw[2]*sg]);R.whirl(S,a.map(v=>v*st*dt*3.5))}else r.buckle=0;str=mix(.80,r.ko?mix(.55,.30,ss(.4,1,s)):.58,k)}
  const lp=1-.72*ss(0,.16,r.limp);const bk=air?0:r.buckle||0;for(let i=1;i<14;i++){S.goal[i]=g[i];S.hz[i]=HZ[i]*str*lp*(i===10||i===13?1-.6*bk:i>7?1+1.5*bk:1)}S.zt=air?.55:.62}
 // a floor does not throw a body back into the sky
 const vc=[0,0,0];function cap(S,lo,hi){R.drift(S,vc);const d=cl(vc[1],lo,hi)-vc[1];if(d)for(let i=0;i<14;i++)S.V[i*3+1]+=d;const w=R.turning(S),m=Math.hypot(...w);if(m>9&&hi<2.6){const k=9/m-1;R.whirl(S,w.map(v=>v*k))}}
 // ---------- one frame ----------
 // where the middle of the body rides above the fighter's own feet: full height when thrown, flat just before the floor
 const ride=(f,k)=>mix(.96,.25,f.vy<0?ss(1.5,.05,f.y):0)*k;
 function begin(S,f,o={}){const m=R.mid(S);return {S,n:0,t:0,since:0,limp:0,floor:0,wall:0,seed:o.seed??1.7,rnd:o.rnd||Math.random,face:1,want:null,off:[m[0]-f.x,m[1]-f.y-ride(f,S.z.k),m[2]-f.z],px:f.x,py:f.y,pz:f.z,zone:'chest',hits:[],ko:0}}
 // a blow reaches a body in flight
 function blow(r,f,b){r.n++;r.since=0;r.limp=b.hard?.20:.13;r.zone=b.zone;R.strike(r.S,b.point,[b.dir[0]*b.power,(b.dir[1]||0)*b.power+(b.lift||0),b.dir[2]*b.power],b.share??.25);plan(r,f,b)}
 function frame(r,f,dt,o={}){const S=r.S,k=S.z.k;if(dt<=0)return;r.t+=dt;r.since+=dt;let air=o.air??(f.y>.02);if(air&&r.met&&f.vy<0&&r.wall<=0)air=false;else if(f.vy>0)r.met=0;if(r.wall>0)r.wall-=dt;
  const d=Math.exp(-dt*(air?7:4));r.off[0]*=d;r.off[1]*=d;r.off[2]*=d;const vx=(f.x-r.px)/dt,vz=(f.z-r.pz)/dt,vy=(f.y-r.py)/dt;r.px=f.x;r.py=f.y;r.pz=f.z;S.ground=0;S.walls=o.walls||null;S.man=o.man||null;
  if(air&&!o.free&&r.wall<=0)steer(r,f,dt);goals(r,f,dt,air);
  if(air){const y=f.y+ride(f,k)+r.off[1],p=[f.x+r.off[0],y,f.z+r.off[2]];if(r.ly==null)r.ly=R.mid(S)[1];const v=[vx,(p[1]-r.ly)/dt,vz];r.ly=p[1];R.step(S,dt,{g:0,path:p,pv:v,wind:r.wall>0?0:1.9,loss:1.0,hold:.5,give:f.vy<-2&&r.wall<=0});if(f.vy<-2&&!r.wall){let t=0;for(let i=0;i<14;i++)if(S.touch[i])t=1;if(t){r.met=1;cap(S,-8.5,2)}}}
  else{r.ly=null;cap(S,-9,r.floor<.1?2.5:1.3);R.step(S,dt,{g:o.g??23,at:[f.x+r.off[0],0,f.z+r.off[2]],pv:[vx,0,vz],soft:r.floor<.12?4:9,loss:r.floor<.22?1.4:mix(2.2,6,ss(.5,1.2,r.floor))})}
  r.hits=S.hits}
 return {begin,blow,frame,plan,left,trunk,POSE,pose,arm,blend,HZ,quatOf}
})();
