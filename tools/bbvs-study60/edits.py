EDITS=[
 ('forge module','function Zb(t,A,e=!1){',src('forge.js')+'\nfunction Zb(t,A,e=!1){'),
 ('forge call','body54(A,i,u,h,l,a);silhouette54(A,l,u,h)}','body54(A,i,u,h,l,a);silhouette54(A,l,u,h);forge60(A,{chest:i,arms:u,legs:h,head:l,neck:a,hip:s,hair:g,midHair:B,Cs})}'),
 ('forge braids','if(!e)l.traverse(bone=>{if(bone.isBone)delete bone.parts});','if(!e){l.traverse(bone=>{if(bone.isBone)delete bone.parts});forge60.locks(A,{hair:g,Cs})}'),
 ('keep forged hair','if(child[attr.skinIndex.getX(i)]||','if(attr.surface.getY(i)!==60)if(child[attr.skinIndex.getX(i)]||'),
 ('impact module','var Nb=0,w2=0;function u2(t){',src('impact.js')+'\nvar Nb=0,w2=0;function u2(t){'),
 ('impact pose','for(let n of Ht)Ji(n,wn,e);Vi(e),I7()','for(let n of Ht){Ji(n,wn,e);impact60.pose(n,e)}Vi(e),I7()'),
 ('impact tick','return}if(jb(t),bs.step(t),Zf.duel)','return}if(jb(t),bs.step(t),impact60.tick(t),Zf.duel)'),
 ('round dust and flash fade','ve==="round"){lc.tick(t,!0),jb(t),bs.step(t),','impact60.fade(t),ve==="round"){lc.tick(t,!0),jb(t),bs.step(t),impact60.burn(t),impact60.flow(t),'),
 ('wall','bs.hit(Et(f,Dt(.78,1.19-f.y)),i,f.drive.color,"wall",_A(f.vx,f.vy,f.vz)),event32(f,"wall",1,i),f.wallCool=.54,s&&(f.vx*=-.29),o&&(f.vz*=-.29)','let v60=[f.vx,f.vz];bs.hit(Et(f,Dt(.78,1.19-f.y)),i,f.drive.color,"wall",_A(f.vx,f.vy,f.vz)),event32(f,"wall",1,i),f.wallCool=.54,s&&(f.vx*=-.29),o&&(f.vz*=-.29),impact60.wall(f,i,s,o,...v60)'),
 ('slam','bs.hit(Et(t,-t.y),P,t.drive.color,"slam",_A(t.vx,t.vy,t.vz)),','bs.hit(Et(t,-t.y),P,t.drive.color,"slam",_A(t.vx,t.vy,t.vz)),impact60.slam(t,P),'),
 ('strike','zt&&A.hp<=0&&(A.hp=1e3),"hit"}','impact60.strike(t,A,e,n,i,a),zt&&A.hp<=0&&(A.hp=1e3),"hit"}'),
 ('reset','uc.reset(),bs.reset(),M6(),Ht.forEach(b2),$3=90','uc.reset(),bs.reset(),impact60.reset(),M6(),Ht.forEach(b2),$3=90'),
 ('reset menu','dn=null,uc.reset(),bs.reset(),zt=!1','dn=null,uc.reset(),bs.reset(),typeof impact60==="object"&&impact60?.reset(),zt=!1'),
 ('palette','function W(PA,pA,wA,EA){let DA=.47+.71*pA','function W(PA,pA,wA,EA){long60=impact60.palette(e.place,S,M,k,m);let DA=.47+.71*pA'),
 ('palette state','let K=[],nA=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,vertexShader:`attribute vec3 pigment;varying vec3 tint;','let long60=!1,K=[],nA=new t.ShaderMaterial({transparent:!0,depthWrite:!1,side:t.DoubleSide,vertexShader:`attribute vec3 pigment;varying vec3 tint;'),
 ('splinters','yA*v(.37,.986)),dA=PA.clone()','yA*v(.37,.986)),dA=(long60&&!mA&&tA.set(yA*2.7,yA*.3,yA*.6),PA).clone()'),
 ('place','return{fracture59:D,hit:N,','return{place60:()=>e.place,fracture59:D,hit:N,'),
 ('glass rail','return GA.has(iA)||(GA.set(iA,rA.clone()),sA(pA)),PA.copy(XA.localToWorld(rA)),pA}','return GA.has(iA)||(GA.set(iA,rA.clone()),sA(pA),impact60.shatter(PA.clone(),1.2,.6,0xbfe9f7,0x7fc4dc,.9)),PA.copy(XA.localToWorld(rA)),pA}'),
 ('boards','T.stress<T.threshold))){T.m.visible=!1,w=1;','T.stress<T.threshold))){T.m.visible=!1,w=1;impact60.shatter(T.m.position,T.width,T.height,T.fg,T.bg,I);'),
 ('vehicles','L.hp=Math.max(0,L.hp-(W>.82?2:1)),L.kick=1,w=1;','L.hp=Math.max(0,L.hp-(W>.6?2:1)),L.kick=1,w=1,impact60.blast(L.x,L.z,!L.hp&&!L.cart);'),
 ('face module','function sculpt38(t){',src('print61.js')+'\n'+src('leg64.js')+'\n'+LIST+'\n'+src('pattern73.js')+'\n'+src('body73.js')+'\n'+src('frag73.js')+'\n'+src('drape62.js')+'\n'+src('joint63.js')+'\n'+src('hair61.js')+'\n'+src('face60.js')+'\nfunction sculpt38(t){'),
 ('face dress',' const shader=o.shader=new It.ShaderMaterial({\n  uniforms:Object.fromEntries(Object.entries(u)',' face61.dress(u,id,m);\n const shader=o.shader=new It.ShaderMaterial({\n  uniforms:Object.fromEntries(Object.entries(u)'),
 ('face paint','paint+(ink59[id]||"")+"\\n if(floor','paint+(ink59[id]||"")+(m.iris?face61.paint:"")+"\\n if(floor'),
 ('face head',"fragmentShader:('uniform mat3 normalMatrix;","fragmentShader:((m.iris?face61.head:'')+'uniform mat3 normalMatrix;"),
 ('face shape','for(const part of unpack55(id)){','for(const part of face61.shape(unpack55(id),id,m)){'),
 ('collar seam',' split51(t);\n if(id===',' split51(t);collar61(t);print61.body(t);leg64.apply(t);drape62.apply(t);joint63.paint(t,joint63.sculpt(t));joint63.press(t);\n if(id==='),
 ('jory face','const old=id==="jory", color','const old=id==="jory"&&!m.iris, color'),
 ('energy module','var[Jt,an]=Ht,ae=Jt',src('ki65.js')+'\nvar[Jt,an]=Ht,ae=Jt'),
 ('energy draw','fx:BE({T:It,scene:df,cam:Je,texture:og,fighters:Ht})','fx:ki65.wrap(BE({T:It,scene:df,cam:Je,texture:og,fighters:Ht}))'),
 ('energy tick','Zf.draw(wn,lc),','Zf.draw(wn,lc),ki65.tick(wn),'),
 ('motion modules','var Nb=0,w2=0;function u2(t){',src('motion65.js')+src('mo65.js')+src('land66.js')+src('arm70.js')+src('flow70.js')+src('body70.js')+src('hurt67.js')+src('env67.js')+src('fin65.js')+src('duel67.js')+src('rule68.js')+src('pad68.js')+src('ends68.js')+src('arc68.js')+'\nvar Nb=0,w2=0;function u2(t){'),
 ('motion pose','impact60.pose(n,e)}Vi(e),I7()}','impact60.pose(n,e);safe65(()=>mo65.pose(n,e))}safe65(()=>{for(let n of Ht){if(hurt67.get(n).rag)n.cut66=1;land66.smooth(n,e);land66.keep(n)}for(let n of Ht){hurt67.get(n).bent=0;hurt67.pose(n,e)}for(let n of Ht){if(!hurt67.get(n).rag){body70.apart(n);land66.step(n,e)}}for(let n of Ht){hurt67.get(n).bent||land66.keep(n);hurt67.store(n)}});Vi(e),safe65(()=>cine65.camera(e)),I7()}'),
 ('clash drain','I<=114&&I%12===0&&(j.ratio-=T*(I<48?.054:.042)','I<=226&&I%12===0&&(j.ratio-=T*(I<60?.040:.034)'),
 ('clash taps','I<=114&&J&&I-j.last>=4?(j.taps++,j.ratio+=T*.089','I<=226&&J&&I-j.last>=4?(j.taps++,j.ratio+=T*.060'),
 ('clash hold','I<=114&&lA&&++j.auto>=10?(j.assists++,j.auto=0,j.ratio+=T*.056','I<=226&&lA&&++j.auto>=10?(j.assists++,j.auto=0,j.ratio+=T*.040'),
 ('clash early win','j.ratio=h(j.ratio);let F=I>114;','j.ratio=h(j.ratio);if((j.ratio<=.03||j.ratio>=.97)&&I>84&&I<226)I=j.time=226;let F=I>226;'),
 ('clash rumble','(I===54||I===94)&&','(I===54||I===110||I===166||I===214)&&'),
 ('clash length',',I<132)return;',',I<256)return;'),
 ('clash space','I<3.8&&I>.01){T.multiplyScalar(1/I)','I<7&&I>.01){T.multiplyScalar(1/I)'),
 ('clash space 2','Math.min(3.8-I,.16*p(U/7))','Math.min(7-I,.27*p(U/7))'),
 ('clash camera','(1-$e(k.time,108,132))','(1-$e(k.time,220,250))'),
 ('beam boom','j?.93:.56,sA.col,j?"slam":"blast",F),','j?.93:.56,sA.col,j?"slam":"blast",F),ki65.boom(e(T,1.05),j?3.1:1.75,sA),j&&ki65.ink(!0),'),
 ('finisher','Bc("round"),B0=1.85,Oi(s?"DRAW":f.name+" WINS",1.84),bf(325,.64,"triangle",.25,93)','Bc("round"),B0=1.85,!s&&safe65(()=>fin65.start(f,Ls(f),f.wins===2))||(Oi(s?"DRAW":f.name+" WINS",1.84),bf(325,.64,"triangle",.25,93))'),
 ('finisher step','impact60.fade(t),ve==="round"){lc.tick(t,!0)','impact60.fade(t),ve==="round"&&fin65.on){safe65(()=>fin65.step(t));jb(t);bs.step(t);impact60.burn(t);impact60.flow(t);return}if(ve==="round"){lc.tick(t,!0)'),
 ('motion reset','impact60.reset(),M6(),Ht.forEach(b2),$3=90','impact60.reset(),ki65.reset(),fin65.reset(),M6(),Ht.forEach(b2),$3=90'),
 ('motion reset menu','typeof impact60==="object"&&impact60?.reset(),zt=!1','typeof impact60==="object"&&(impact60?.reset(),ki65?.reset(),typeof fin65==="object"&&fin65?.reset()),zt=!1'),
 # beam duels: CPU saves for one about once a round, answers more; each fighter gets one free counter-beam a round
 ('second wind reset','function b2(t){q8(t),t.beam=null','function b2(t){q8(t),t.last65=0,t.beam=null'),
 ('second wind','if(sA.flow+1e-5<2)return sA===J&&g("NEED 2 FLOW",.48),!1;sA.flow=','if(sA.flow+1e-5<2){const foe=f(sA).beam;if(sA.last65||!foe||foe.resolved||foe.stage!=="WINDUP")return sA===J&&g("NEED 2 FLOW",.48),!1;sA.last65=1;sA.flow=2;g("LAST STAND",.7)}sA.flow='),
 ('cpu answers beams','a.defense=t.flow>=2&&D<.58?"fire"','a.defense=(t.flow>=2||!t.last65)&&D<(t.flow>=2?.74:.5)?"fire"'),
 ('cpu saves flow','a.poke=N5(3,a.poke+1)),t.stun)return a.plan.length=0','a.poke=N5(3,a.poke+1)),a.duel65=a.duel65<-7?6+s()*6:(a.duel65??(s()<.75?.4+s()*3:4+s()*4))-e,t.stun)return a.plan.length=0'),
 ('cpu keeps flow','d=()=>t.flow>=1&&!a.skill&&c;','d=()=>t.flow>=1&&!a.skill&&c&&!(a.duel65<0);'),
 ('cpu fires a duel beam','let x=t.flow>=1,m=s(),M=a.opening,','let x=t.flow>=1&&!(a.duel65<0),m=s(),M=a.opening,duel=a.duel65<0&&t.flow>=2&&!t.boost&&c&&!A.stun&&!A.att;if(duel&&n>1.95)return a.duel65=9+s()*9,v("beam"),l;if(duel&&!a.duelStep){a.duelStep=1;a.retreat=.6;return p(),l}if(!duel)a.duelStep=0;let '),
 ('cpu charges for a duel','if(t.flow>=2.72&&t.flow<3&&n>3.02','if((t.flow>=2.72&&t.flow<3||a.duel65<0&&t.flow<2)&&n>3.02'),
 # hit sparks start where the fist or foot really touches
 ('spark on the touch point','}vX(t,!!A.guard,o||["l","o","t","beam","launch"]','const p66=land66.point(t);p66&&a.copy(p66)}vX(t,!!A.guard,o||["l","o","t","beam","launch"]'),
 ('land reset','impact60.reset(),ki65.reset(),fin65.reset(),M6()','impact60.reset(),ki65.reset(),fin65.reset(),land66.reset(),M6()'),
 # study 67: hits, falls, get-ups
 ('hit reaction','B?Ss("GUARD <b>BREAK</b>",.63):o&&t.combo===1&&Ss("COUNTER",.38),impact60.strike(t,A,e,n,i,a),','B?Ss("GUARD <b>BREAK</b>",.63):o&&t.combo===1&&Ss("COUNTER",.38),impact60.strike(t,A,e,n,i,a),hurt67.struck(t,A,e,n,i,a),'),
 ('knockdown','if(floor24(t),t.land=1,','if(floor24(t),t.land=1,hurt67.fell(t),'),
 ('short fall','Un(470,110,.19,.18),t.vy<-8&&u0(Et(t,.02),16764581,9,.45)}t.y=t.vy=0','Un(470,110,.19,.18),t.vy<-8&&u0(Et(t,.02),16764581,9,.45)}else t.vy<-1.4&&hurt67.fell(t,1);t.y=t.vy=0'),
 ('knockdown clock','t.landing=Ee(0,t.landing-e),t.wallCool=','t.landing=Ee(0,t.landing-e),hurt67.tick(t,e),t.wallCool='),
 ('wall fall','impact60.wall(f,i,s,o,...v60)','impact60.wall(f,i,s,o,...v60),hurt67.wall(f,i)'),
 ('hurt reset','land66.reset(),M6()','land66.reset(),hurt67.reset(),M6()'),
 ('cpu waits for a downed rival','l={X:0,Y:0},g=A.y-t.y,','l={X:0,Y:0};if(A.down67>.10&&!t.att&&!t.beam&&!(A.down67<.42&&a.duel65<0&&t.flow>=2&&n>1.95)){t.ai-=e;a.duel65!=null&&(a.duel65-=e*1.5);t.wait=Math.max(t.wait,.05);l.Y=n<1.9?-.7:n>2.6?.35:0;l.X=.35*(a.side||1);return l}let g=A.y-t.y,'),
 ('stage frame','hurt67.store(n)}});','hurt67.store(n)}});safe65(()=>env67.frame(e));'),
 ('stage reset','hurt67.reset(),M6(),','hurt67.reset(),env67.reset(v2===1),M6(),'),
 ('crowd reacts','v=K,P=nA,C=sA,w=W.k,','v=K,P=nA,C=sA,w=W.k;let r67=typeof env67==="object"&&env67?.fan(W,H);if(r67){P+=r67.up;v+=r67.x;C+=r67.z}'),
 # study 67: fist lock, eye cut-in, stats, dirt, quicker recoveries
 ('fist lock','{if(A.inv>0||A.ko)return;if(Ao.intercept(A,t,e,f,n))','{if(A.inv>0||A.ko)return;if(duel67.meet(t,A,e,f))return"parried";if(Ao.intercept(A,t,e,f,n))'),
 ('fist lock step','return}else _f=0;if(Qs>0){z0.step(t*.46,Ht)','return}else _f=0;if(duel67.on){duel67.step(t);sf={};jb(t);bs.step(t);impact60.tick(t);Vr();return}if(Qs>0){z0.step(t*.46,Ht)'),
 ('fist lock body','impact60.pose(n,e);safe65(()=>mo65.pose(n,e))}','impact60.pose(n,e);n.i||safe65(()=>duel67.before());safe65(()=>mo65.pose(n,e))}'),
 ('fist lock pose','safe65(()=>env67.frame(e));','safe65(()=>{duel67.pose();duel67.tick(e)});safe65(()=>env67.frame(e));'),
 ('eye cut-in draw','safe65(()=>cine65.camera(e)),I7()}','safe65(()=>cine65.camera(e)),safe65(()=>duel67.snap()),I7()}'),
 ('eye cut-in rush','t.flow=Ee(0,t.flow-1),t.buffer=null,t.guard=t.charge=!1,t.pending=t.window=0,','t.flow=Ee(0,t.flow-1),duel67.look(t),t.buffer=null,t.guard=t.charge=!1,t.pending=t.window=0,'),
 ('match stats','Bc("result"),ne("#score")','Bc("result"),duel67.show(),ne("#score")'),
 ('fresh match','function Ki(t){prepareEffects59();','function Ki(t){prepareEffects59();duel67.fresh();'),
 ('lock reset','hurt67.reset(),env67.reset(','hurt67.reset(),duel67.reset(),env67.reset('),
 ('easier recovery','t.tech=A.tech&&t.stun&&t.drive&&t.vy<-5?.16:','t.tech=A.tech&&hurt67.quick(t)?0:A.tech&&t.stun&&t.drive&&t.vy<-1.5?.34:'),
 ('easier recovery 2','t.tech&&t.drive&&t.stun&&t.vy<-7&&!t.freeze','t.tech&&t.drive&&t.stun&&t.vy<-4&&!t.freeze'),
 ('knockdown after recovery','t.land=1,hurt67.fell(t),','t.land=1,t.tech&&t.drive&&t.stun||hurt67.fell(t),'),
 ('dirt uniform','Q.rimCue={value:new qe},','Q.rimCue={value:new qe},Q.grime67={value:0},'),
 ('dirt uniform 2','uniform vec4 rimCue;\n#ifdef CAST_INK','uniform vec4 rimCue;uniform float grime67;\nfloat hash67(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat noise67(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash67(i),hash67(i+vec3(1,0,0)),f.x),mix(hash67(i+vec3(0,1,0)),hash67(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash67(i+vec3(0,0,1)),hash67(i+vec3(1,0,1)),f.x),mix(hash67(i+vec3(0,1,1)),hash67(i+vec3(1,1,1)),f.x),f.y),f.z);}\n#ifdef CAST_INK'),
 ('dirt paint',' c=mix(c,vec3(.79,.89,1.1),hitWash*hold);',' if(grime67>.02&&!hair&&!gold){float g=.55*noise67(rest*vec3(17.,12.,17.))+.45*noise67(rest*39.+4.),low=1.-smoothstep(.2,1.3,rest.y);float t=.83-grime67*(face?.19:.23+.09*low);float smudge=smoothstep(t-.012,t+.012,g),streak=smoothstep(.80,.83,noise67(rest*vec3(70.,14.,70.)))*smoothstep(t-.16,t,g);vec3 dust=vec3(.40,.27,.155)*(.5+.7*cut(.2,key));c=mix(c,mix(c*vec3(.66,.58,.53),dust,.42),smudge*(skin||face?.58:.62));c=mix(c,c*.45,streak*.55);}\n c=mix(c,vec3(.79,.89,1.1),hitWash*hold);'),
 ('prompts','rs?"LT / L2 ON LANDING":"SHIFT ON LANDING"),','rs?"LT / L2 ON LANDING":"SHIFT ON LANDING"),ae.drive&&ae.stun&&ae.vy<-1&&ae.y>.05&&!ae.down67&&(t="! LAND ON YOUR FEET  \u2022  "+(Nn?"BLOCK":rs?"LT / L2":"SHIFT")),ae.down67>.70&&(t="! QUICK GET-UP  \u2022  "+(Nn?"BLOCK":rs?"LT / L2":"SHIFT")),!zt&&ae.window>.05&&!ae.chase&&!ae.stun&&Co.y>.4&&ae.flow>=0&&(t="! CHASE  \u2022  "+(Nn?"DASH":rs?"LB / L1":"SPACE")),'),
 ('prompt look','n.classList.toggle("airCoach",!!(dn?.air&&dn.wait&&zt))','Nn&&(t=pad68.words(t)),(t[0]==="!"?(t=t.slice(2),n.classList.add("now67")):n.classList.remove("now67")),n.classList.toggle("airCoach",!!(dn?.air&&dn.wait&&zt))'),
 # study 68: phone pad
 ('old phone buttons','Object.entries({RISE:"r",DROP:"f",POWER:"q",BLOCK:"shift",DASH:"space",LAUNCH:"launch",JAB:"j",HEAVY:"l",KICK:"o",BEAM:"beam",KI:"ki"})','Object.entries({})'),
 ('phone pad camera',"const pad=ne('#buttons');","const pad=ne('#pad68');"),
 ('phone pad heavy','if(f==="l"&&e>.33&&(f="launch")','if(f==="l"&&e>.33&&!sf.raw68&&(f="launch")'),
 ('phone pad clear','function Ka(){cancelPower59?.();','function Ka(){cancelPower59?.();pad68?.clear();'),
 # study 68: fair combos, sooner control, defending computer
 ('fair damage','A.hp=Ee(0,A.hp-Math.round(n*(t.boost>0?1.38:1)*c))','A.hp=Ee(0,A.hp-Math.round(n*(t.boost>0?1.38:1)*c*rule68.scale(t,A,e,f)))'),
 ('fair stun','hurt67.struck(t,A,e,n,i,a),zt&&A.hp<=0','B||rule68.after(t,A,e,f),hurt67.struck(t,A,e,n,i,a),zt&&A.hp<=0'),
 ('guard wear','A.guardWear=Dt(1,(A.guardWear||0)+v)','f||rule68.blocked(t,A,e),A.guardWear=Dt(1,(A.guardWear||0)+v*rule68.wear(t,e))'),
 ('guard chip','A.hp-Math.floor(n*.09)','A.hp-Math.floor(n*.055)'),
 ('no self cancel','P.landed&&t.buffer&&(!P.route||P.connected)','P.landed&&t.buffer&&!rule68.held(t,P)&&(!P.route||P.connected)'),
 ('escape','t.stun>0&&A.escape&&t.flow>=2&&(','t.stun>0&&A.escape&&rule68.canBreak(t)&&(rule68.broke(t),'),
 ('escape cost','t.flow-=2,t.freeze=t.stun=0,t.inv=.43','t.flow-=rule68.breakCost,t.freeze=t.stun=t.down67=0,t.inv=.6'),
 ('cpu reads','a.watch=.114+(1-o.read)*.066+s()*.093,a.respond=s()<o.read)','a.watch=rule68.react(t,A,C),a.respond=rule68.reads(t,A,C,o.read))'),
 ('cpu holds','a.guard=.182+.14*s()}if(a.guard)return l.block=!0,l;','a.guard=rule68.hold(t)}if(a.guard){if(rule68.guard(t,A,a,n)&&t.flow>=0){a.guard=0;a.respond=!1;a.plan=o.ground[Math.floor(s()*o.ground.length)].slice();v(a.plan.shift());return l}return l.block=!0,l}'),
 ('cpu wakes guarding','t.stun)return a.plan.length=0,a.guard=0,','t.stun)return a.plan.length=0,a.guard=rule68.wake(t,A,a),'),
 ('cpu follow ups','!t.buffer&&a.plan.length&&(l.atk=a.plan.shift()','!t.buffer&&a.plan.length&&(rule68.follow(t)||(a.plan.length=0,!1))&&(l.atk=a.plan.shift()'),
 ('cpu pace','t.wait=.24+o.beat*(1.3+1.35*s())','t.wait=(.24+o.beat*(1.3+1.35*s()))*rule68.pace(t)'),
 ('stage damage','f.hp=Math.max(floor,f.hp-n)','f.hp=Math.max(floor,f.hp-Math.round(n*rule68.DAMAGE))'),
 ('rules tick','{duel67.pose();duel67.tick(e)}','{duel67.pose();duel67.tick(e);rule68.tick(e);pad68.tick(e);lesson68.tick(e);arcade68.tick(e)}'),
 ('rules reset','duel67.reset(),env67.reset(','duel67.reset(),rule68.reset(),env67.reset('),
 ('no jab grab','function grip10(t,v,key,ranged){\n','function grip10(t,v,key,ranged){\n if(rule68)return; // it swallowed the next half second of taps\n'),
 # study 68: arcade, lesson, level
 ('lesson offer','function Ki(t){prepareEffects59();','function Ki(t){if(!t&&lesson68.offer())return;prepareEffects59();'),
 ('lesson rival','function pX(t,A){if(zt)return','function pX(t,A){if(lesson68.on)return lesson68.cpu();if(zt)return'),
 ('overlay gamepad','if(Ja?.active){Ja.pad(t),Nr=','if(ui68pad(t)){Nr={menu:!0,accept:!0,u:!0,i:!0,back:!0};return}if(Ja?.active){Ja.pad(t),Nr='),
 ('ladder result','Bc("result"),duel67.show(),','Bc("result"),duel67.show(),arcade68.over(ae.wins===2),'),
 ('ladder leave','function Yi(){','function Yi(){arcade68?.leave(),lesson68?.on&&lesson68.clean();'),
 ('touch move names','touch:{command:"Block + Ki",ki:"Ki",lift:"Launch",combo:"Block + Jab",skill:"Block + Kick",rush:"Block + Heavy",special:"Tap Power",ultimate:"Hold Power",charge:"Block + Dash"}','touch:{command:"Guard + Special",ki:"Special, low energy",lift:"Swipe up on Punch",combo:"Guard + Punch",skill:"Guard + Kick",rush:"Forward + Special",special:"Special",ultimate:"Gold button",charge:"Special"}'),
 # ---- study 70: arms, movement, contact, weight
 ('arm limit','safe65(()=>{duel67.pose();duel67.tick(e);rule68','safe65(()=>{for(const n of Ht)arm70.step(n);duel67.pose();duel67.tick(e);rule68'),
 ('speed builds','let P=Oa(A.X,A.Y);if(P>0){let C=A.Y/P,Q=A.X/P,E=t.profile.stats.speed*(t.boost&&!ks(t.profile)?1.12:1),w=(6.35+C*(C>0?1.45:.55))*E','let M70=body70.move(t,A,e),P=Oa(M70.X,M70.Y);if(P>0){let C=M70.Y/P,Q=M70.X/P,E=t.profile.stats.speed*(t.boost&&!ks(t.profile)?1.12:1),w=body70.pace(C)*E'),
 ('step rate','t.run+=e*t.walk*(12/4.55)*w*.94','t.run+=e*body70.spin(w*Dt(1,P))*Dt(1,t.walk*3)'),
 ('jump arc','(A.rise||t.takeoff>0)&&(t.vy=11.5,t.hover=.58)}','(A.rise||t.takeoff>0)&&body70.jump(t,e)}'),
 ('even flight','t.x+=t.vx*e,t.z+=t.vz*e,t.vx*=.89,t.vz*=.89,t.hover','body70.drift(t,e),t.hover'),
 ('contact range','f<=(A.command?A.contactRange:s*t.profile.stats.reach)&&','f<=(A.command?A.contactRange:body70.reach(t,n,e))&&'),
 ('contact stays live','A.connected=rc(t,n,e,A.def[2])==="hit":bf(165,.095,"triangle",.05)}','A.connected=rc(t,n,e,A.def[2])==="hit":(A.command||A.signature||(A.open70=.105),bf(165,.095,"triangle",.05))}'),
 ('late contact','&&(P.time=P.def[0],hX(t),','&&(P.time=P.def[0],hX(t),P.just70=1,'),
 ('late contact tick','(P.time>=P.def[1]||P.landed&&t.buffer','P.open70>0&&(P.just70?P.just70=0:body70.late(t,P,e)),(P.time>=P.def[1]||P.landed&&t.buffer'),
 ('old aura off','fA.aura.visible=!0','fA.aura.visible=!1'),
 ('feet','safe65(()=>{for(const n of Ht)arm70.step(n);duel67.pose()','safe65(()=>{for(const n of Ht){body70.feet(n,e);arm70.step(n)}duel67.pose();for(const n of Ht)flow70.step(n,e);if(!duel67.on)for(const n of Ht)land66.again(n)&&flow70.mark(n)'),
 # ---- study 73: real bodies, draped clothes, a living top half, true hit boxes
 ('body on stage','&&A.id!=="tone"?fb(t):null,fit06(t)}','&&A.id!=="tone"?fb(t):null,fit06(t),body73.ready(t)}'),
 ('old shirt cloth','const o=t.face06,f=o.fabric;if(!f||!dt)return;','const o=t.face06,f=o.fabric;if(!f||!dt||t.rig73)return;'),
 ('before view','f=A?e.fitted:e.original;t.skinMesh.geometry=f.geometry','f=A?e.fitted:e.original;if(!A)body73.plain(t);t.skinMesh.geometry=f.geometry'),
 ('after view','s.act=null,o&&(s.handoff=o)}function lD(t)','s.act=null,o&&(s.handoff=o);if(A&&t.old73&&!t.rig73&&body73.fit(t))e.fitted.geometry=t.skinMesh.geometry}function lD(t)'),
 ('body pose','function $4(t){','function $4(t){if(t.rig73){body73.pose(t);return}'),
 ('first screen','return}m7.draw(ve==="fight"&&!YA?Kr:null,_f,M7);','return}if(!body73.still()&&!ne("#loader").hidden)return;m7.draw(ve==="fight"&&!YA?Kr:null,_f,M7);'),
 ('life module','var Nb=0,w2=0;function u2(t){',src('life73.js')+'\n'+src('hit73.js')+'\nvar Nb=0,w2=0;function u2(t){'),
 ('life off','{for(let n of Ht){Ji(n,wn,e);impact60.pose(n,e);','{safe65(()=>{for(const n of Ht)life73.undo(n)});for(let n of Ht){Ji(n,wn,e);impact60.pose(n,e);'),
 ('life on','rule68.tick(e);pad68.tick(e);','for(const n of Ht)life73.step(n,e);hit73.tick(e);rule68.tick(e);pad68.tick(e);'),
 ('hit beat','f<=(A.command?A.contactRange:body70.reach(t,n,e))&&at(n.y-t.y)<1.02&&qf(t).dot(Et(n).sub(Et(t)))>f*.48&&contact24(t,n,A,e)?A.connected','hit73.beat(t,n,A,e,f<=(A.command?A.contactRange:body70.reach(t,n,e))&&at(n.y-t.y)<1.02&&qf(t).dot(Et(n).sub(Et(t)))>f*.48&&contact24(t,n,A,e))?A.connected'),
 ('hit read','if(A.inv>0||A.ko)return;if(duel67.meet(','if(A.inv>0||A.ko)return;hit73.read(t,A,e,f);if(duel67.meet('),
 ('hit point','const p66=land66.point(t);p66&&a.copy(p66)}','const p66=hit73.point(t)||land66.point(t);p66&&a.copy(p66)}'),
 ('hit struck','hurt67.struck(t,A,e,n,i,a),zt&&','hurt67.struck(t,A,e,n,i,a),hit73.struck(t,A,e,n,i,a,f),hit73.data(t,A,e,f),zt&&'),
 ('hit reset','rule68.reset(),env67.reset','rule68.reset(),hit73.reset(),env67.reset'),
 ('push room','-hold10.start-.32)*2.4):1.09;','-hold10.start-.32)*2.4):hit73.room();'),
 ('push weight',' left.x-=x*step;left.z-=z*step;\n right.x+=x*step;right.z+=z*step',' const wl=hit73.share(left,right),wr=2-wl;left.x-=x*step*wl;left.z-=z*step*wl;\n right.x+=x*step*wr;right.z+=z*step*wr'),
 ('push step','let C=["o","i","u"].includes(P.key)?1.328:1.091;','let C=["o","i","u"].includes(P.key)?1.328:Ee(1.091,hit73.room());'),
 # head and body are one figure: the head carries its own mark, and no ink line is drawn where the neck runs into the skull
 ('head mark','vec3(2.2)),1.);\\n #endif','vec3(2.2)),solid73);\\n #endif'),
 ('head mark on',"+'uniform mat3 normalMatrix; uniform vec4 eyes,acting,irisBox,features;","+'uniform float solid73;uniform mat3 normalMatrix; uniform vec4 eyes,acting,irisBox,features;"),
 ('head mark value'," for(let i=0;i<6;i++)shader.defaultAttributeValues['d'+i]=[0,0,0];"," shader.uniforms.solid73={value:1};for(let i=0;i<6;i++)shader.defaultAttributeValues['d'+i]=[0,0,0];"),
 ('head mark in the ring','for(let z of n){let S=z.paint.uniforms.matte;S&&(S.value=x?1:0)}','for(let z of n){let S=z.paint.uniforms.matte;S&&(S.value=x?1:0);S=(z.face06||z.head55)?.shader?.uniforms?.solid73;S&&(S.value=x?0:1)}'),
 ('head mark off','for(let z of n){let S=z.paint.uniforms.matte;S&&(S.value=0)}','for(let z of n){let S=z.paint.uniforms.matte;S&&(S.value=0);S=(z.face06||z.head55)?.shader?.uniforms?.solid73;S&&(S.value=1)}'),
 ('hairline height'," if(id==='klazik')fitLenses59(o,"," face61.nape(o.shader,id);if(id==='klazik')fitLenses59(o,"),
 ('neck line','   float br=max(base.r,max(base.g,base.b));\n   float strength=.94','   vec4 al73=vec4(te.a,tw.a,tn.a,ts.a),fl73=1.-smoothstep(vec4(.010),vec4(.026),abs(d-z)/max(1.,z)),tn73=1.-smoothstep(vec4(.013),vec4(.097),abs(al73-.125)),fg73=1.-smoothstep(vec4(.138),vec4(.222),al73);\n   if(tone>.5)cover=dot(mix(tn73,fg73,fl73),vec4(.25));else if(source.a<.112)cover=dot(tn73*(1.-fl73),vec4(.25));\n   float br=max(base.r,max(base.g,base.b));\n   float strength=.94'),
 # study 74: light start
 ('light module','function I6(t,A){if(t.profile===A)return;',src('bake74.js')+src('lite74.js')+'function I6(t,A){if(t.profile===A)return;'),
 ('light build','n=Zb(e,A);if(t.root)','n=lite74.on(A)?lite74.make(A):Zb(e,A);if(t.root)'),
 ('light mark','return Object.assign(t,{tone:e,profile:A,name:A.name,','return Object.assign(t,{slim:false,tone:e,profile:A,name:A.name,'),
 ('light head 1',' const geo=t.skinMesh.geometry,attr=geo.attributes,idx=geo.index.array,sk=t.skinMesh.skeleton,omit=',' if(t.slim)print61.body(t);else{const geo=t.skinMesh.geometry,attr=geo.attributes,idx=geo.index.array,sk=t.skinMesh.skeleton,omit='),
 ('light head 2',"joint63.press(t);\n if(id==='dachaman')u.hero=0;","joint63.press(t);}\n if(id==='dachaman')u.hero=0;"),
 ('light head 3',""" for(const part of face61.shape(unpack55(id),id,m)){
  const g=new It.BufferGeometry();
  for(const [n,[a,d,normalize]] of Object.entries(part.attributes))g.setAttribute(n,new It.BufferAttribute(a,d,normalize));
  g.setIndex(new It.BufferAttribute(part.ix,1));
  const face=new It.Mesh(g,shader);face.frustumCulled=false;face.layers.enable(2);holder.add(face);o.tris+=part.ix.length/3
 }
 face61.nape(o.shader,id);if(id==='klazik')fitLenses59(o,""",""" shader.defaultAttributeValues.guide=[0,0,0];if(id==='klazik')o.lens74=()=>fitLenses59(o,"""),
 ('light head 4','[[2502, 2585], [2999, 3082]]);','[[2502, 2585], [2999, 3082]]);\n lite74.wear(t);'),
 ('light copies in the shadow','i.visible=!c;for(let Q of A)Q.skinMesh.material=Q.skinDepth;B.render(t,f);for(let Q of A)Q.skinMesh.material=Q.paint}}','i.visible=!c;for(let Q of A)Q.skinMesh.material=Q.skinDepth;lite74.thin(true,true);B.render(t,f);lite74.thin(false,true);for(let Q of A)Q.skinMesh.material=Q.paint}}'),
 ('light copies in the mirror','D.autoClear===!1&&D.clear(),D.render(b,Q),','D.autoClear===!1&&D.clear(),lite74.thin(true),D.render(b,Q),lite74.thin(false),'),
 ('before view','function yX(t){let A=t.paint.uniforms;','function yX(t){lite74.full(t);let A=t.paint.uniforms;'),
 # study 74: loading. every picture is its own file, nothing is waited for before the title
 ('no packs',CHUNK55,FILES74),
 ('sky and skin only when a style needs them','var M0=qE.load(c6.skin,void 0,void 0,ZE);M0.colorSpace=Cn;var ir=qE.load(c6.sky,void 0,void 0,ZE);','var px74=()=>{const c=document.createElement("canvas");c.width=c.height=2;const x=c.getContext("2d");x.fillStyle="#6e6e78";x.fillRect(0,0,2,2);return new qo(c)},M0=px74();M0.colorSpace=Cn;var ir=px74();'),
 ('style needs the sky','function AD(){bs.sandstone(Yr),','function AD(){Yr||load74?.dome(),bs.sandstone(Yr),'),
 ('portrait file','t.dataset.actor=A,t.style.setProperty("--small-x"','t.dataset.actor=A,t.style.setProperty("--full55","url("+FACE74[A]+")"),t.style.setProperty("--small-x"'),
 ('post shaders','u=lb(jL,c),h=lb(GL,B),p=new Wo(-1,1,1,-1,0,1),d=new kA,v=0,P=0;effectTarget59=i;','u=lb(jL,c),h=lb(GL,B),p=new Wo(-1,1,1,-1,0,1),d=new kA,v=0,P=0;effectTarget59=i;post74=()=>{const r=t.getRenderTarget();t.setRenderTarget(null);t.compile(u,p);t.setRenderTarget(a);t.compile(h,p);t.setRenderTarget(r)};'),
 ('load module','var Nb=0,w2=0;function u2(t){',src('load74.js')+src('first74.js')+'\nvar Nb=0,w2=0;function u2(t){'),
 ('post var','function ub({gl:t,scene:A,cam:e,fighters:n,arena:f}){','var post74;function ub({gl:t,scene:A,cam:e,fighters:n,arena:f}){'),
 ('get ready behind the title','if(ne("#loader").hidden)Tb();\n   Nb=t;','if(ne("#loader").hidden)Tb(),load74.tick();\n   Nb=t;'),
 ('card before the fight','YA.dirty&&rD(),requestAnimationFrame(u2);return}for(Tb(),e*=','YA.dirty&&rD(),requestAnimationFrame(u2);return}if(load74.hold(performance.now())){requestAnimationFrame(u2);return}if(ve==="menu")load74.tick();for(Tb(),e*='),
 ('first shaders','}requestAnimationFrame(u2);})();','}load74.stage();requestAnimationFrame(u2);})();') if BASEJS.count('}requestAnimationFrame(u2);})();')==1 else ('first shaders','requestAnimationFrame(u2);})();','load74.stage();requestAnimationFrame(u2);})();'),
 # study 74: draw only what is seen
 ('view module','function qC(t,A,e,n){let f=[],s=4711+e*37,',src('view74.js')+'function qC(t,A,e,n){let f=[],s=4711+e*37,'),
 ('crowd shape','new t.InstancedMesh(new t.SphereGeometry(1,7,5),new t.MeshBasicMaterial,f.length*28);','new t.InstancedMesh(new t.SphereGeometry(1,...compact55?[6,4]:[7,5]),new t.MeshBasicMaterial,f.length*28);'),
 ('crowd layers','l.frustumCulled=!1,l.layers.enable(3),l.instanceMatrix.setUsage(t.DynamicDrawUsage),A.add(l);let g=new t.Object3D','l.frustumCulled=!1,compact55||l.layers.enable(3),l.instanceMatrix.setUsage(t.DynamicDrawUsage),A.add(l);let g=new t.Object3D'),
 ('crowd colours','d&&l.setColorAt(p,B.setHex(W).multiplyScalar(e===6?.76:e===4?.58:1)),p++}','view74.paint(l,p,W,e===6?.76:e===4?.58:1),p++}'),
 ('crowd in view','for(let W of f){let{x:K,y:nA,z:sA,mode:J,shirt:lA,skin:j,hair:T}=W,','view74.from(d?null:S);for(let W of f){if(!view74.fan(W))continue;let{x:K,y:nA,z:sA,mode:J,shirt:lA,skin:j,hair:T}=W,'),
 ('crowd eyes','for(let eA of[-1,1]){D(Z+.057*eA,aA+.12,.138,.023,.014,.012,3022120);','for(let eA of[-1,1]){compact55||D(Z+.057*eA,aA+.12,.138,.023,.014,.012,3022120);'),
 ('crowd sent','}}l.count=p,l.instanceMatrix.needsUpdate=!0,d=!1}return k(0,0),{pose:k,count:f.length}}','}}l.count=p,l.instanceMatrix.needsUpdate=!0,view74.sent(l,p),d=!1}return k(0,0),{pose:k,count:f.length}}'),
 ('river arc','gA.name="Cedar River \\u2022 limestone, spillways and banners",Z.add(gA);','gA.name="Cedar River \\u2022 limestone, spillways and banners",Z.add(gA),view74.arc(gA);'),
 ('stage arcs','f.props=eQ(t,P,z,s),f.place=z,f.away=!!y,','f.props=eQ(t,P,z,s),f.place=z,f.away=!!y,view74.tidy(P),'),
 ('venue shadow rate','let p=e.place??0,d=[2.2,','let p=e.place??0;if(n&&compact55&&!c&&last74===p&&++turn74%3)return;n&&(last74=p);let d=[2.2,'),
 ('venue shadow state','let a=new kA,l=new kA,g=new kA;return(B,c,u,h)=>{','let last74=-1,turn74=0,a=new kA,l=new kA,g=new kA;return(B,c,u,h)=>{'),
 ('mirror rate','let GA=EA.onBeforeRender;EA.onBeforeRender=function(AA,uA,QA,...mA){if(!(','let GA=EA.onBeforeRender,turn74=0;EA.onBeforeRender=function(AA,uA,QA,...mA){if(compact55&&++turn74%(d2.step>1?4:2)&&turn74>4)return;if(!('),
 # study 74: soft background at half size
 ('soft module','var post74;function ub({gl:t,scene:A,cam:e,fighters:n,arena:f}){',src('soft74.js')+'var post74;function ub({gl:t,scene:A,cam:e,fighters:n,arena:f}){'),
 ('soft target','a=c7(1,1,r),l=c7(1,1,r),g=new ie,B={inputMap','a=c7(1,1,r),l=c7(1,1,r),half74=c7(1,1,r),g=new ie,B={inputMap'),
 ('soft uniform','glow:wo(l.texture),depth:wo(i.depthTexture),px:wo(new ie),time:wo(0)','glow:wo(l.texture),soft:wo(half74.texture),depth:wo(i.depthTexture),px:wo(new ie),time:wo(0)'),
 ('soft quad','u=lb(jL,c),h=lb(GL,B),p=new Wo','u=lb(jL,c),haze74=lb(soft74src(compact55?7:14),c),h=lb(GL,B),p=new Wo'),
 ('soft size','l.setSize(a.width,a.height),c.px.value','l.setSize(a.width,a.height),half74.setSize(Math.max(1,m>>1),Math.max(1,M>>1)),c.px.value'),
 ('soft pass','t.setRenderTarget(a),B.inputMap.value=i.texture','c.opening.value>0&&(t.setRenderTarget(half74),t.render(haze74,p)),t.setRenderTarget(a),B.inputMap.value=i.texture'),
 ('soft shader input','uniform sampler2D frame,glow,depth;\nuniform vec2 px;\nuniform float time,focus','uniform sampler2D frame,glow,soft;\nuniform highp sampler2D depth;\nuniform vec2 px;\nuniform float time,focus'),
 ('soft shader',"""   vec2 r=vec2(1.,0.);
   float sum=.65;
   c*=sum;
   for(int i=0;i<14;i++){
     float j=float(i);
     r=mat2(-.73737,.67549,-.67549,-.73737)*r;
     vec2 q=v+r*px*blur*sqrt((j+.5)/14.);
     vec3 h=texture2D(frame,q).rgb;
     float wt=(1.+min(luminance(h)*.68,1.9))*smoothstep(focus+.04,focus+.38,distanceZ(q));
     c+=h*wt;
     sum+=wt;
   }
   c/=sum;""","""   vec4 b74=texture2D(soft,v);
   if(b74.a>.02)c=mix(base,b74.rgb/b74.a,smoothstep(.85,1.6,blur));"""),
 ('soft shaders early','t.setRenderTarget(null);t.compile(u,p);t.setRenderTarget(a);t.compile(h,p);','t.setRenderTarget(null);t.compile(u,p);t.setRenderTarget(a);t.compile(h,p);t.compile(haze74,p);'),
 # study 74: aim for 60
 ('governor',(HERE/'db_old.txt').read_text(),src('pace74.js')),
 ('half of 120','function u2(t){\n if(lost55||document.hidden){Nb=t;requestAnimationFrame(u2);return}','function u2(t){\n if(lost55||document.hidden){Nb=t;requestAnimationFrame(u2);return}\n if(beat74(t)&&compact55&&t-Nb<13){requestAnimationFrame(u2);return}'),
 # study 74: straight into the fight, a next rival, stages that change, today's fight
 ('coach instead of a question','function Ki(t){if(!t&&lesson68.offer())return;','function Ki(t){if(t)lesson68.hush();else if(!_t&&lesson68.fresh)lesson68.coach();'),
 ('rival waits for the first hit','if(lesson68.on)return lesson68.cpu();','if(lesson68.on)return lesson68.cpu();if(lesson68.soft)return{X:0,Y:0};'),
 ('fight button','ne("#fight").onclick=()=>Ki(!1);','ne("#fight").onclick=()=>first74.go();'),
 ('fight key','e&&A==="enter"?(t.preventDefault(),Ki(!1))','e&&A==="enter"?(t.preventDefault(),first74.go())'),
 ('fight pad','&&A==="u"?Ki(!1):','&&A==="u"?first74.go():'),
 ('match decided','ne("#fight").textContent="REMATCH",','ne("#fight").textContent="REMATCH",first74.over(ae.wins===2),'),
 ('home clears the result','function Yi(){arcade68?.leave(),','function Yi(){first74?.clear();arcade68?.leave(),'),
 ('select from home','Yi(),ne("#screen").hidden=ne("#place").hidden=!0,W3.reset(),Es.open()','Yi(),first74.roster(),ne("#screen").hidden=ne("#place").hidden=!0,W3.reset(),Es.open()'),
 ('select from title','y7(),t&&Fs.has(t)&&Es.pick(t)}','y7(),first74.title(),t&&Fs.has(t)&&Es.pick(t)}'),
 ('title to all modes','if(tD(),t==="studio"){m6();return}','if(tD(),t==="studio"){m6();return}if(t==="modes74"){Yi();return}'),
 ('title keys','document.activeElement.closest("[data-step],[data-pick],#showCast")','document.activeElement.closest("[data-step],[data-pick],#showCast,#modes74")'),
 ('chosen','choose:(t,A)=>{Jr(t,A),Yi()}','choose:(t,A)=>{Jr(t,A),Yi(),first74.chosen()}'),
 ('stage without the picker','{open:x,close:m,key:H,command:k,choose:b,','{set74(z){d=z;if(z!==p)w(z);D()},open:x,close:m,key:H,command:k,choose:b,'),
 ('stage picked by hand','if(z){if(d=p,r)try{localStorage.setItem("bbvs.arena.v1"','if(z){first74?.pin();if(d=p,r)try{localStorage.setItem("bbvs.arena.v1"'),
 ('first stage','Number(localStorage.getItem("bbvs.arena.v1")??0)','Number(localStorage.getItem("bbvs.arena.v1")??(localStorage.getItem("bbvs.lesson")?Math.floor(Math.random()*10):0))'),
 ('upright phone camera','Ke(Je.aspect/1.34,.45,1.07)','Ke(Je.aspect/1.34,.76,1.07)'),
 ('before view waits for its data','case"compare":{if(!z7($n()))return;let n=$n();yX(n);break}','case"compare":{if(!z7($n()))return;let n=$n();load74.old().then(()=>{if(!YA?.toneLab||$n()!==n)return;load74.dome();yX(n);YA.dirty=!0;Rr()}).catch(()=>{});break}'),
 # study 74: nothing is drawn behind a full screen card, menus run at half speed on phones
 ('no scene behind the ladder','if(Es.active&&ve==="menu"&&!Es.printed&&t-Nb<(cpu55?66:31)){requestAnimationFrame(u2);return}','if(arcade68.active){Tb();load74.tick();Nb=t;requestAnimationFrame(u2);return}\n if(compact55&&(ve==="menu"||ve==="result")&&t-Nb<30){requestAnimationFrame(u2);return}\n if(Es.active&&ve==="menu"&&!Es.printed&&t-Nb<(cpu55?66:31)){requestAnimationFrame(u2);return}'),
 ('phones feel hits','function vX(t,A,e){if(','function vX(t,A,e){Nn&&l7&&!_t&&ve==="fight"&&navigator.vibrate?.(A?10:e?34:16);if('),
 # study 74: asking for the window size after the bars moved made the browser lay the page out twice a frame
 ('window size once per change',"const framing59={w:0,h:0,","var size74={w:innerWidth,h:innerHeight};for(const e of['resize','orientationchange','pageshow'])addEventListener(e,()=>{const f=()=>{size74.w=innerWidth;size74.h=innerHeight};f();setTimeout(f,450)});\nconst framing59={w:0,h:0,"),
 ('window size remembered',' const w=innerWidth,h=innerHeight;\n const resized=s.w!==w',' const w=size74.w,h=size74.h;\n const resized=s.w!==w'),
 # study 74: the same picture from fewer texture reads
 ('floor shadow taps',r"""uniform mat4 clip;
   void main(){vec4 p=modelMatrix*vec4(position,1.);hand=clip*p;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec4 hand;uniform sampler2D depth;
   void main(){""",r"""uniform mat4 clip;
   void main(){vec4 p=modelMatrix*vec4(position,1.);hand=clip*p;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec4 hand;uniform highp sampler2D depth;
   const vec2 tap74[${compact55?5:12}]=vec2[${compact55?5:12}](${compact55?"vec2(1.0954,0.0000),vec2(-1.3990,1.2817),vec2(0.2138,-2.4401),vec2(1.7639,2.2997),vec2(-3.2362,-0.5716)":"vec2(0.0000,0.0000),vec2(-0.7374,0.6755),vec2(0.1237,-1.4088),vec2(1.0537,1.3747),vec2(-1.9694,-0.3487),vec2(1.8869,-1.1998),vec2(-0.6364,2.3654),vec2(-1.2188,-2.3483),vec2(2.6565,0.9710),vec2(-2.7734,1.1438),vec2(1.3414,-2.8637),vec2(0.9913,3.1650)"});
   void main(){"""),
 ('floor shadow loop',r"""     for(int i=0;i<12;i++){
       float k=float(i);vec2 r=vec2(cos(k*2.4),sin(k*2.4))*sqrt(k)*.0024;""",r"""     for(int i=0;i<${compact55?5:12};i++){
       vec2 r=tap74[i]*.0024;"""),
 ('floor shadow weight',r"""     gl_FragColor=vec4(.003,.004,.009,v*.042);""",r"""     ${compact55?"v*=2.4;":""}gl_FragColor=vec4(.003,.004,.009,v*.042);"""),
 ('smooth only real edges',r"""   vec3 aa=.5*(texture2D(frame,v+stepV).rgb+texture2D(frame,v-stepV).rgb);
   if(refineInk){""",r"""   vec3 aa=base;float span74=length(max(max(e,w),max(n,s))-min(min(e,w),min(n,s)));
   if(span74>.02)aa=.5*(texture2D(frame,v+stepV).rgb+texture2D(frame,v-stepV).rgb);
   if(refineInk){"""),
 ('ink corners only where ink can be',r"""     vec4 q=vec4(
        distanceZ(v+stroke),distanceZ(v-stroke),
        distanceZ(v+vec2(stroke.x,-stroke.y)),distanceZ(v+vec2(-stroke.x,stroke.y)));""",r"""     vec4 q=vec4(z);
     if(min(z,min(min(d.x,d.y),min(d.z,d.w)))<focus+3.8)q=vec4(
        distanceZ(v+stroke),distanceZ(v-stroke),
        distanceZ(v+vec2(stroke.x,-stroke.y)),distanceZ(v+vec2(-stroke.x,stroke.y)));"""),
 # study 74: depth read at full precision. Many phones otherwise round it, and the outline step draws dark lines across the floor
 ('depth precision 1','uniform sampler2D art,figure,depth;','uniform sampler2D art,figure;uniform highp sampler2D depth;'),
 ('depth precision 2','uniform sampler2D frame, depth;','uniform sampler2D frame;uniform highp sampler2D depth;'),
 ('depth precision 3','uniform sampler2D portrait,brushwork,grain,depthMap;','uniform sampler2D portrait,brushwork,grain;uniform highp sampler2D depthMap;'),
 # study 74: iPhones before iOS 16.4 play the same game now, not a much older and heavier copy
 ('old phones too','if(!globalThis.DecompressionStream||!Blob.prototype.stream){',src('unzip74.js')+'if(!Blob.prototype.arrayBuffer||!globalThis.WebGL2RenderingContext){'),
]
