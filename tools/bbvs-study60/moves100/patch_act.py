# patch_act.py : turns the earlier movement system into the Study 100 one. Starts from the copy in s90, so it can be run again and again
import re
s=open('/home/claude/s90/src/act76.js').read(); R=open('/home/claude/m100/styles.txt').read()
def sub(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n: raise SystemExit(f'{c} times: {a[:90]}')
    s=s.replace(a,b)
# ---- 1. every fighter has a set of moves of their own
i=s.index(" const STYLE={"); j=s.index(" const BACK="); s=s[:i]+''' // stance, tempo, width, h = heavy | jab | straight | heavy hand | launcher | quick or low kick | middle kick | big kick
 const STYLE={};for(const l of `'''+R+'''`.split('\\n')){const c=l.split('|'),[id,sc,r,w,h]=c[0].split(' '),q=c.slice(1).map(x=>x.split(' '));STYLE[id]={st:sc,rate:+r,wide:+(w||0),heavy:h?1:0,run:h?'runN':'runF',j:q[0],k:q[1],l:q[2],launch:q[3],u:q[4],i:q[5],o:q[6]}}
'''+s[j:]
sub("const BACK={tHook:1.7,chop1:1.25,chop2:1.25,crossB:1.2,tOver:1.2};","const BACK={tHook:1.7,chop1:1.25,chop2:1.25,crossB:1.2,tOver:1.2,aHookL:1.3,aHookR:1.3,aBHookL:1.3,aBHookR:1.3,aCrossL:1.25,aCross:1.25,aCapo:1.3,kUshiro:1.3,kUshiro2:1.35,aSpinBack:1.25};")
sub("const AIR={j:['crossB'],k:['tOver','crossB'],l:['chop1','chop2'],u:['quick'],i:['side'],o:['round']};","const AIR={j:['crossB'],k:['tOver','crossB'],l:['chop1','chop2'],u:['aFront'],i:['aFly','aSideL'],o:['aRoundR','kHigh']};")
sub("head:{v:[0,-.25,1],z:'head'},\n","head:{v:[0,-.25,1],z:'head'},bhook:{v:[.80,.05,.60],z:'gut'},backfist:{v:[-.62,.04,.78],z:'head'},\n")
sub("low:{v:[.80,-.06,.60],z:'leg',t:[0,.30,.30]}};","low:{v:[.80,-.06,.60],z:'leg',t:[0,.30,.30]},mid:{v:[.82,.05,.55],z:'ribs',t:[0,.25,.40]},cres:{v:[.60,.10,.70],z:'side',t:[0,-.2,.6]},spin:{v:[-.82,.05,.55],z:'side',t:[0,-.9,-.35]},axe:{v:[0,-.80,.55],z:'neck',t:[0,-1,-.3]}};\n // a turn on the way to the blow is played faster than a straight one\n const HURRY={spin:2.45,axe:2.1,round:1.9,side:2,cres:2.05,front:1.9,mid:1.9,backfist:2.1};")
sub("C.f0=Math.max(0,C.cf-h.def[0]*60*1.75)","C.f0=Math.max(0,C.cf-h.def[0]*60*(HURRY[C.kind]||1.75))")
sub("side:'head',leg:'leg'}[z]","side:'head',ribs:'chest',leg:'leg'}[z]")
sub("z==='gut'?1.16:z==='belly'?1.13:1.46,v3,aP,aN)}","z==='gut'?1.16:z==='belly'?1.13:z==='ribs'?1.30:1.46,v3,aP,aN)}")
sub("const low=z==='gut'||z==='belly'||z==='chest'","const low=z==='gut'||z==='belly'||z==='chest'||z==='ribs'")
# ---- 2. types for anybody without a line of their own
i=s.index(" const TYPE={"); j=s.index(" let all=true;const style="); s=s[:i]+" const TYPE={boxer:STYLE.saan,quick:STYLE.beezy,flow:STYLE.jay,kick:STYLE.streetguy,dance:STYLE.loukane,heavy:STYLE.bigd};\n"+s[j:]
# ---- 3. footwork. Up to a fast shuffle the feet do what a trained fighter's feet did: forward, back, to either side, guard up. Only a real dash is a run
i=s.index(" const LEGS=[12,13,14,15,16,17],wrap="); j=s.index(" // ---- hurt: what the body tries to do about it"); s=s[:i]+''' const wrap=a=>a-Math.round(a/TAU)*TAU,STEP=motion76.w,DIRS=[['fwd1','fwd2',0],['lft2','lft2',Math.PI/2],['bwd1','bwd2',Math.PI],['rgt2','rgt2',-Math.PI/2]];
 function travel(f,s,X,dts,guard){const c=Math.cos(f.yaw),n=Math.sin(f.yaw),v=s.vs,sp=Math.hypot(v.x,v.z),lx=v.x*c-v.z*n,lz=v.x*n+v.z*c;s.mv+=(ss(.28,.95,sp)-s.mv)*(1-Math.exp(-dts*16));if(s.mv<.01){s.mv=0;s.wa=0;s.wk=1;s.rn=0;return}
  s.rn=(s.rn||0)+(ss(s.rn>.5?3.3:3.9,s.rn>.5?4.1:4.7,sp)*(guard?0:1)-(s.rn||0))*(1-Math.exp(-dts*12));
  if(sp>.35){const a=Math.atan2(lx,lz);if(s.mv<.15||s.th==null)s.th=a;else s.th=wrap(s.th+wrap(a-s.th)*(1-Math.exp(-dts*16)))}
  const S=style(f),w=s.mv;let sw=0,sk=1;
  if(s.rn<.98){/* the step */let d=s.sd??0;const off=q=>Math.abs(wrap(s.th-DIRS[q][2]));if(w<.15||off(d)>1.02){let b=9;for(let q=0;q<4;q++)if(off(q)<b){b=off(q);d=q}if(d!==s.sd){s.sd=d;s.ss=sp>1.45}}
   s.ss=s.ss?sp>1.15:sp>1.6;const D=DIRS[d],nm=D[s.ss?1:0],[v0,L0]=STEP[nm],k=Math.pow(cl(sp/v0,.30,2.1),.70),R=s.R,m=clip(nm),N=m[1]*m[3],side=d===1||d===3;s.rp7=(s.rp7+sp*dts/(L0*k))%1;
   /* the clips stand left foot first: the other lead side plays them mirrored, and a step to the side comes from its own clip */const mir=!!s.mir;sample(R,mir&&side?DIRS[4-d][1]:nm,s.rp7*N,mir,true);R.p.x=0;R.p.z*=.5;
   sw=cl(wrap(s.th-D[2]),-.9,.9);sk=k;const arms=guard?0:.30*(side?0:1);for(let i=0;i<18;i++)X.q[i].slerp(R.q[i],w*(i<1?(side?.45:.85):i>11?1:i<4?(side?.15:.55):i<6?.2:arms));X.p.y=mix(X.p.y,R.p.y,w*.85);X.p.x*=1-w;X.p.z*=1-w;X.c[0]=w>.4?R.c[0]:X.c[0];X.c[1]=w>.4?R.c[1]:X.c[1]}
  if(s.rn>.02){/* the run: picked by direction, the hips turn into the path and the chest stays on the opponent */if(s.back?Math.abs(s.th)<1.35:Math.abs(s.th)>1.95)s.back=!s.back;
   const name=s.back?'runB':S.run,[v0,L0]=RUN[name],k=Math.pow(cl(sp/v0,.42,1.5),.62),R=s.R,N=clip(name)[1]*2,th=s.back?wrap(s.th-Math.PI):s.th,ps=cl(th*.55,-1.0,1.0);if(s.rn>=.98)s.rp7=(s.rp7+sp*dts/(L0*k))%1;sample(R,name,s.rp7*N,false,true);
   q1.setFromAxisAngle(UP,ps);R.q[0].premultiply(q1);R.p.x=0;R.p.z*=.5;for(const i of [1,2,3]){q1.setFromAxisAngle(UP,-ps*.26);R.q[i].premultiply(q1)}
   const r=s.rn,g=w*r;for(let i=0;i<18;i++)X.q[i].slerp(R.q[i],g*(i<1||i>11?1:i<4?.82:i<6?.5:.34));X.p.lerp(R.p,g);if(r>.5){X.c[0]=R.c[0];X.c[1]=R.c[1]}sw=mix(sw,th-ps,r);sk=mix(sk,k,r)}
  s.wa=sw*w;s.wk=mix(1,sk,w);
  // lean into a start, sit back on the brakes
  q1.copy(f.root.quaternion).conjugate();v0a.copy(s.ac).applyQuaternion(q1);const lp=cl(v0a.z*.009,-.14,.17),lr=cl(-v0a.x*.009,-.14,.14);q0.setFromEuler(e0.set(lp,0,lr,'YXZ'));X.q[0].premultiply(q0)}
'''+s[j:]
# ---- 4. a guard that answers the blow: high kicks meet both forearms, a low kick meets a lifted shin, a body shot is parried
sub("else if(f.guard){mode='guard';s.rec=s.c=null;sample(X,'cover',5+3*Math.sin(wn*3.1+f.i),!!s.mir);travel(f,s,X,dts,true);s.look=.75}","else if(f.guard){mode='guard';s.rec=s.c=null;sample(X,'cover',5+3*Math.sin(wn*3.1+f.i),!!s.mir);travel(f,s,X,dts,true);answer(f,s,o,X,dts);s.look=.75}")
sub(" function choose(f,s,dt,dts){",''' // the arm or leg that answers. rt: the clip protects the right side (baked for a left lead); leg: the legs belong to it too
 const ANS={head:[['bHigh',0],['bHigh2',0],['bHiL',0]],mid:[['bParry',0],['bMidL',0]],leg:[['bCheck',0,1],['bCheck2',0,1]]};
 function answer(f,s,o,X,dts){const e=act.last(o),h=e&&e.C.h,A=s.an;
  if(e&&h&&near(f,o)<2.7&&(!A||A.h!==h)&&h.time<h.def[0]+.03){const z=KIND[e.C.kind].z,g=z==='leg'?'leg':z==='head'||z==='chin'||z==='side'||z==='neck'?'head':'mid',L=ANS[g],p=L[(s.nn=(s.nn||0)+1)%L.length],m=clip(p[0]);s.an={h,n:p[0],c:m[2]*m[3],N:(m[1]-1)*m[3],fr:0,w:0,leg:p[2],/* a blow from the other one's right arrives on my left */mir:e.C.limb==='L'||e.C.limb==='H'&&!!s.mir,v:KIND[e.C.kind].v[0]};if(s.an.v<0)s.an.mir=!s.an.mir}
  const a=s.an;if(!a)return;const t=a.h.time,b=a.h.def[0],live=o.att===a.h;if(live&&t<b){a.fr=Math.max(a.fr,a.c-(b-t)*60*1.5);a.w+=(1-a.w)*(1-Math.exp(-dts*26))}else{a.fr=Math.min(a.N,Math.max(a.fr,a.c)+dts*60*1.1);a.w+=((a.fr>a.c+9?0:1)-a.w)*(1-Math.exp(-dts*(a.fr>a.c+9?9:26)));if(a.w<.03&&a.fr>a.c){s.an=null;return}}
  const R=sample(s.R,a.n,a.fr,a.mir),same=a.mir===!!s.mir,lg=a.leg?a.w*.95:same?a.w*.55*(1-s.mv):0;for(let i=0;i<18;i++)X.q[i].slerp(R.q[i],i>11?lg:i<1?a.w*(a.leg||same?.8:.3):i<4?a.w*(same||a.leg?.9:.55):a.w*.95);X.p.y=mix(X.p.y,R.p.y,lg);if(a.leg){X.c[0]=R.c[0];X.c[1]=R.c[1]}}
 function choose(f,s,dt,dts){''')
sub("s.look=.8;let mode;","s.look=.8;if(!f.guard)s.an=null;let mode;")
# ---- 5. the guard stands on the fighter's own stance, not in a deep crouch
sub("sample(X,'cover',5+3*Math.sin(wn*3.1+f.i),!!s.mir);travel(f,s,X,dts,true);","sample(X,'cover',5+3*Math.sin(wn*3.1+f.i),!!s.mir);{s.ph+=dts*48*S.rate;const R=sample(s.R,S.st,s.ph,!!s.mir,true);X.q[0].slerp(R.q[0],.60);X.q[1].slerp(R.q[1],.35);for(let i=12;i<18;i++)X.q[i].slerp(R.q[i],.72);X.p.lerp(R.p,.66);X.p.y-=.022}travel(f,s,X,dts,true);")
# ---- 6. the dodge: a real slip or a duck under the blow, to the side the fighter goes, and the way back up after it
sub("if(striking(f))return true;if(f.att||","if(striking(f))return true;if(f.slip&&!f.att&&!f.signature&&!f.skill&&!(f.stun>0)&&f.y<.1)return true;if(f.att||")
sub("  else if(f.stun>0){mode='hurt';","""  else if(f.slip){mode='slip';if(!s.sl||s.sl.o!==f.slip){s.sn=(s.sn||0)+1;const g=o.att,hi=g&&!g.landed&&['o','l','k'].includes(g.key),L=f.slip.side<0!==!!s.mir,n=(hi||s.sn%3===0?'duck':'dodge')+(L?'L':'R'),m=clip(n);s.sl={o:f.slip,n,c:m[2]*m[3],N:(m[1]-1)*m[3],mir:!!s.mir};s.c=null}
   const z=s.sl,t=f.slip.t;const fr=Math.max(0,z.c-(.13-t)*60*(t<.13?2.3:1.2));sample(X,z.n,fr,z.mir);X.c[0]=X.c[1]=0;X.p.y+=.035*Math.sin(Math.PI*cl(t/.22));s.rec={C:{name:z.n,n:z.N,mir:z.mir},fr,rate:1.35};s.look=.8}
  else if(f.stun>0){mode='hurt';""")
sub("const base=fast?14:mode==='guard'","const base=fast?14:mode==='slip'?15:mode==='guard'")
sub("w0=TAU*(mode==='att'?11:","w0=TAU*(mode==='att'||mode==='slip'?11:")
# a blow goes where the other one stood: whoever slips away is not followed by the fist
sub("  if(!C.set||T<b||!C.hit&&T<b+.09){target(f,s,C,o);(s.goal??=V());","  if(o.slip&&!C.hit&&s.goal)C.gone=1;if(C.gone&&!C.hit)w*=.30;else if(!C.set||T<b||!C.hit&&T<b+.09){target(f,s,C,o);(s.goal??=V());")
sub("if(T<b||!C.fix||!C.hit&&T<b+.09)(C.fix??=V()).copy(v2);","if(!C.fix||!C.gone&&(T<b||!C.hit&&T<b+.09))(C.fix??=V()).copy(v2);")
# ---- 7. a middle kick is a real kick: the body folds round it and the arms come down
sub("N1=(heavy?15:k==='j'?5.2:7.6)*","N1=(heavy?15:k==='j'?5.2:k==='i'?11.5:7.6)*")
sub("s.hurt={z:zone,a:cl(.55+power/170,.6,1.35)*(heavy?1.12:1),hard:heavy?1:0,","s.hurt={z:C?.kick&&zone==='chest'&&!far?'gut':zone,a:cl(.55+power/170,.6,1.35)*(heavy?1.12:k==='i'?1.15:1),hard:heavy?1:k==='i'?.5:0,")
open('/home/claude/s100/src/act76.js','w').write(s); print('act76',len(s))
