// Study 75 • New look. Sculpted bodies and heads with painted surfaces, lit like the real thing. No ink, no flat bands.
// Shapes derive from Anny / MakeHuman (CC0, Apache-2.0); pictures are our own.
const real75=(()=>{
 const store=new Map(),wait=new Map(),TY={int16:Int16Array,uint8:Uint8Array,int8:Int8Array,uint16:Uint16Array,uint32:Uint32Array,float32:Float32Array},V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 // a device that cannot open these pictures, or a line that will not bring them, gets the earlier look of that fighter instead of a wait
 const bad=new Set(),prog=new Map(),has=id=>typeof LIST75==='object'&&!!LIST75[id]&&!real75.off&&!bad.has(id),small=()=>compact55;
 // bytes here and bytes in all, for the loading bar
 const got=id=>{const e=LIST75[id],all=e.z[0]+e.z[small()?2:1];if(store.has(id))return[all,all];let a=0;for(const n of[e.bin,...small()?e.lo:e.hi])a+=prog.get(n)||0;return[Math.min(a,all),all]};
 function parse(buf){const dv=new DataView(buf),n=dv.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)).trim()),base=4+n;
  h.g=h.sets.map(s=>{const g=new It.BufferGeometry();for(const[name,ty,k,nm,off,bytes]of s.tab){const a=new TY[ty](buf,base+off,bytes/TY[ty].BYTES_PER_ELEMENT);if(name==='index')g.setIndex(new It.BufferAttribute(a,1));else g.setAttribute(name,new It.BufferAttribute(a,k,!!nm))}g.setAttribute('skinIndex',g.attributes.jx);g.setAttribute('skinWeight',g.attributes.jw);g.boundingSphere=new It.Sphere(V(0,1,0),3);g.ps=s.ps;g.ms=s.ms||0;return g});
  const m=new It.Matrix4();h.bq=[];h.bp=[];for(const k of body73.SLOT){const b=/^(Arm|Fore|Leg)[01]/.test(k)?k.slice(0,-2)+k.slice(-1):k,[P,R]=h.bind[b];m.set(R[0],R[1],R[2],0,R[3],R[4],R[5],0,R[6],R[7],R[8],0,0,0,0,1);h.bq.push(new It.Quaternion().setFromRotationMatrix(m));h.bp.push(V(...P))}
  for(const[,P]of h.extra||[]){h.bq.push(new It.Quaternion());h.bp.push(V(...P))}
  {const g=h.g[0],p=g.attributes.position.array,n=p.length/4,o=new Float32Array(n*4);for(let i=0;i<4*n;i++)o[i]=p[i]*g.ps;h.n=n;h.pos=o;h.a={skinIndex:{v:g.attributes.jx.array},skinWeight:{v:g.attributes.jw.array}}}
  if(h.fist)h.fistq=body73.SLOT.map(k=>h.fist[k]?new It.Quaternion(...h.fist[k]):null);
  h.real=true;return h}
 async function get(n){let e;for(let i=0;i<2;i++)try{const r=await fetch(new URL(n,dir),{cache:i?'reload':'default'});if(!r.ok)throw Error('Network '+r.status);const type=n.endsWith('.avif')?{type:'image/avif'}:{},rd=r.body?.getReader?.();if(!rd)return await r.blob();const parts=[];let z=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);z+=value.length;prog.set(n,z)}return new Blob(parts,type)}catch(x){e=x}throw e}
 async function pic(n,srgb){const b=await get(n);let im;try{im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch{try{im=await createImageBitmap(b)}catch(x){real75.off=true;throw Error('This device cannot open '+n)}}const t=new It.Texture(im);t.flipY=false;t.generateMipmaps=true;t.minFilter=It.LinearMipmapLinearFilter;t.magFilter=It.LinearFilter;t.anisotropy=small()?2:8;if(srgb)t.colorSpace='srgb';t.needsUpdate=true;t.onUpdate=()=>{im.close?.()};return t}
 function want(id){if(store.has(id))return Promise.resolve(true);let w=wait.get(id);if(!w){const e=LIST75[id],q=small()?e.lo:e.hi;w=Promise.all([get(e.bin).then(b=>b.arrayBuffer()),...q.map((n,i)=>pic(n,i%3===0))]).then(([b,...t])=>{const h=parse(b);h.tex=t;store.set(id,h);trim(id);return true}).catch(e=>{console.warn('look',id,e.message||e);return false}).finally(()=>wait.delete(id));wait.set(id,w)}return w}
 function trim(keep){const most=small()?2:4;if(store.size<=most)return;const on=Ht.map(f=>f.profile.id);for(const[id,h]of store){if(store.size<=most)break;if(id===keep||on.includes(id))continue;h.tex.forEach(t=>t.dispose());h.g.forEach(g=>g.dispose());store.delete(id)}}
 // ---- light of each place: sun colour, sky, ground, rim. the sun stands where the floor shadows say
 const L=(s,k,g,r,e=1)=>({s:new It.Color(...s),k:new It.Color(...k),g:new It.Color(...g),r:new It.Color(...r),e});
 const PLACE=[L([3.0,2.75,2.4],[.50,.60,.78],[.34,.29,.24],[1.5,1.6,1.9]),L([3.1,2.7,2.2],[.52,.60,.74],[.36,.30,.24],[1.6,1.6,1.8]),L([2.9,2.7,2.5],[.52,.60,.76],[.32,.30,.27],[1.5,1.6,1.9]),L([2.8,2.6,2.5],[.55,.58,.68],[.36,.32,.30],[1.4,1.6,2.0]),L([2.5,2.35,2.65],[.36,.42,.62],[.26,.22,.29],[1.6,1.7,2.8]),L([2.7,2.5,2.45],[.40,.42,.56],[.30,.25,.26],[2.3,1.6,1.9]),L([3.1,2.85,2.5],[.42,.46,.56],[.36,.24,.20],[1.7,1.9,2.3]),L([3.2,2.7,2.0],[.54,.60,.72],[.40,.32,.22],[1.8,1.5,1.3]),L([3.1,2.8,2.3],[.52,.62,.76],[.36,.32,.24],[1.6,1.6,1.7]),L([2.7,2.6,2.6],[.52,.56,.70],[.34,.31,.32],[1.4,1.6,2.0])];
 const U={sunD:{value:V(.4,.8,.4)},sunC:{value:new It.Color()},skyC:{value:new It.Color()},gndC:{value:new It.Color()},rimC:{value:new It.Color()},keyD:{value:V()},rimA:{value:V()},rimB:{value:V()},expo:{value:1},mark75:{value:1}},cx=V(),cy=V(),cz=V(),cg=new It.Color();
 function light(){const p=ja.place??0,o=PLACE[p]||PLACE[0],d=[2.2,-2.59,2.5,1.1,2.25,1.2,2.1,2.7,1.15,-2.36][p]+(p>=4&&p<=6?.43*Math.sin(wn*.68):0);U.sunD.value.set(6.5*Math.cos(d),10.94,6.5*Math.sin(d)).normalize();U.sunC.value.copy(o.s);U.skyC.value.copy(o.k);{const c=U.skyC.value,y=c.r*.3+c.g*.6+c.b*.1;c.lerp(cg.setRGB(y,y,y),.45)}U.gndC.value.copy(o.g);U.rimC.value.copy(o.r);U.expo.value=o.e*.74;
  // the select screen is a photo studio: white light, so nobody's skin turns orange
  if(Es.active&&ve==='menu'){U.sunC.value.setRGB(2.55,2.62,2.80);U.skyC.value.setRGB(.66,.70,.80);U.gndC.value.setRGB(.44,.43,.47);U.rimC.value.setRGB(1.9,2.,2.3);U.expo.value=.80}
  Je.matrixWorld.extractBasis(cx,cy,cz);U.keyD.value.copy(cx).multiplyScalar(-.55).addScaledVector(cy,.55).addScaledVector(cz,.75).normalize();U.rimA.value.copy(cx).multiplyScalar(.86).addScaledVector(cy,.38).addScaledVector(cz,-.52).normalize();U.rimB.value.copy(cx).multiplyScalar(-.88).addScaledVector(cy,.30).addScaledVector(cz,-.62).normalize()}
 const VS=(ns,head)=>`#define NS75 ${ns}
${head?'#define HEAD75':''}
attribute vec4 jx,jw;
#ifdef HEAD75
attribute vec4 fa,fb,fc,fd;uniform float face75[5],fms;uniform vec3 eyeA,eyeB;uniform vec2 look75;
#endif
uniform float pscale;uniform vec4 dq73[NS75];uniform vec4 sway73,dent73,push73;
varying vec2 vuv;varying vec3 P,X0,Y0,O;varying float hem;
vec3 turn(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
void main(){
 vec3 p=position*pscale,ax=vec3(1.,0.,0.),ay=vec3(0.,1.,0.);O=p;vuv=uv;hem=normal.w75;
#ifdef HEAD75
 if(abs(fd.w)>.5){vec3 c=fd.w>0.?eyeA:eyeB;vec4 r=normalize(vec4(-look75.y*.5,look75.x*.5,0.,1.));p=c+turn(r,p-c);ax=turn(r,ax);ay=turn(r,ay);}
 else p+=fms*(face75[0]*fa.xyz+face75[1]*vec3(fa.w,fb.xy)+face75[2]*vec3(fb.zw,fc.x)+face75[3]*fc.yzw+face75[4]*fd.xyz);
#endif
 p+=sway73.xyz*hem;p.xz+=normalize(p.xz+vec2(1e-4,0.))*sway73.w*hem;
 vec4 q=vec4(0.),d=vec4(0.),q0=dq73[int(jx.x)*2];
 for(int k=0;k<4;k++){float w=jw[k];if(w<.002)continue;int i=int(jx[k])*2;vec4 a=dq73[i];float s=dot(a,q0)<0.?-w:w;q+=a*s;d+=dq73[i+1]*s;}
 float l=inversesqrt(dot(q,q));q*=l;d*=l;
 vec3 pos=turn(q,p)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz));
 vec4 world=modelMatrix*vec4(pos,1.);mat3 M=mat3(modelMatrix);X0=normalize(M*turn(q,ax));Y0=normalize(M*turn(q,ay));
 if(push73.w>0.){vec3 r=world.xyz-modelMatrix[3].xyz-dent73.xyz;float e2=dot(r,r),g=exp(-e2*34.),e1=sqrt(e2);world.xyz+=push73.xyz*g+normalize(cross(X0,Y0)*normal.z+X0*normal.x+Y0*normal.y)*length(push73.xyz)*.5*sin(e1*34.-push73.w*46.)*exp(-e1*7.)*(1.-g);}
 gl_Position=projectionMatrix*viewMatrix*world;P=world.xyz;
}`.replace('normal.w75','hem75').replace('attribute vec4 jx,jw;','attribute vec4 jx,jw;attribute float hem75;');
 const TEX=` vec3 C=texture2D(tB,vuv).rgb,m=texture2D(tM,vuv).rgb,nt=texture2D(tN,vuv).xyz*2.-1.0039;dull75=smoothstep(.025,.065,m.z)*(1.-smoothstep(.115,.15,m.z));float ao=m.x,ro=m.y,metal=smoothstep(.70,.92,m.z),skin=smoothstep(.12,.42,m.z)*(1.-smoothstep(.56,.72,m.z));
 vec3 X=normalize(X0),Y=normalize(Y0-X*dot(X,Y0)),Z=cross(X,Y),n=normalize(X*nt.x+Y*nt.y+Z*nt.z),v=normalize(cameraPosition-P);
 // skin has a soft sheen, no varnish. close up it shows its grain; from fight distance that is finer than a pixel and is left out
 ro=mix(ro,min(1.,ro+.09),skin);
 #ifdef GRAIN75
 if(skin>.4){float k=(1.-smoothstep(.00038,.00120,length(fwidth(O))))*skin;if(k>.01){vec3 q=O*833.,p=O*333.+7.;float h0=abs(n75(q)*2.-1.),h1=abs(n75(p)*2.-1.);
  vec3 g=(vec3(abs(n75(q+vec3(.17,0.,0.))*2.-1.),abs(n75(q+vec3(0.,.17,0.))*2.-1.),abs(n75(q+vec3(0.,0.,.17))*2.-1.))-h0)*.60+(vec3(abs(n75(p+vec3(.17,0.,0.))*2.-1.),abs(n75(p+vec3(0.,.17,0.))*2.-1.),abs(n75(p+vec3(0.,0.,.17))*2.-1.))-h1)*.42;
  g=X*g.x+Y*g.y+Z*g.z;n=normalize(n-(g-n*dot(g,n))*k);ro=clamp(ro+((h0-.45)*.10+(n75(O*143.)-.5)*.12)*k,.06,1.);}}
 #endif
 // the inner side of cloth, seen where a hem gapes, lies in the dark
 float nv=dot(n,v);{float bk=1.-smoothstep(-.45,-.12,nv);C*=1.-.62*bk;ao*=1.-.72*bk;}if(nv<.02){n=normalize(n+v*(.02-nv));nv=.02;}`;
 const FS0=`
varying vec2 vuv;varying vec3 P,X0,Y0,O;varying float hem;
uniform sampler2D tB,tN,tM;uniform highp sampler2D depthMap;uniform mat4 lightClip;uniform float castLight,matte,grime67,expo,mark75;
uniform vec3 state,a,b,ac,bc,affinity,sunD,sunC,skyC,gndC,rimC,keyD,rimA,rimB;uniform vec4 rimCue;
float h75(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n75(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h75(i),h75(i+vec3(1,0,0)),f.x),mix(h75(i+vec3(0,1,0)),h75(i+vec3(1,1,0)),f.x),f.y),mix(mix(h75(i+vec3(0,0,1)),h75(i+vec3(1,0,1)),f.x),mix(h75(i+vec3(0,1,1)),h75(i+vec3(1,1,1)),f.x),f.y),f.z);}
float D75(float nh,float r){float a2=r*r;a2*=a2;float d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
float V75(float nl,float nv,float r){float k=(r+1.)*(r+1.)*.125;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 F75(vec3 f0,float c){return f0+(1.-f0)*pow(1.-c,5.);}
const vec2 T75[8]=vec2[8](vec2(-.33,.94),vec2(.89,.34),vec2(-.78,-.42),vec2(.28,-.84),vec2(-.92,.36),vec2(.46,.62),vec2(-.16,-.21),vec2(.74,-.50));
// no picture of the light was drawn (the showcase): nothing lies in shadow
float shade75(vec3 n){if(castLight<.5||(lightClip[0][0]==1.&&lightClip[1][1]==1.))return 1.;vec4 q=lightClip*vec4(P+n*.022,1.);vec3 s=q.xyz/q.w*.5+.5;if(any(greaterThan(abs(s.xy-.5),vec2(.495))))return 1.;float r=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),c=cos(r),i=sin(r),v=0.;mat2 m=mat2(c,i,-i,c);for(int k=0;k<4;k++)v+=step(s.z-.0011,texture2D(depthMap,s.xy+m*T75[k]*.0032).x);if(v<.5||v>3.5)return v*.25;for(int k=4;k<8;k++)v+=step(s.z-.0011,texture2D(depthMap,s.xy+m*T75[k]*.0032).x);return v*.125;}
// what a surface mirrors: sky over ground, a bright strip where the sun and the arena lamps are
vec3 room75(vec3 r,float ro){float w=mix(.12,.75,ro);vec3 c=mix(gndC*.62,skyC*.95,smoothstep(-w,w,r.y));float k=mix(90.,2.4,sqrt(ro)),g=mix(3.2,.55,sqrt(ro));c+=sunC*g*.34*exp(k*(dot(r,sunD)-1.));c+=vec3(1.05,1.0,.95)*g*.85*exp(k*.55*(dot(r,keyD)-1.));c+=rimC*g*.42*(exp(k*.5*(dot(r,rimA)-1.))+exp(k*.5*(dot(r,rimB)-1.)));return c;}
void main(){float dull75=0.;
/*SURF*/
 float wet=0.;if(grime67>.02){float g=.55*n75(O*vec3(17.,12.,17.))+.45*n75(O*41.+4.),low=1.-smoothstep(.2,1.3,O.y),t=.86-grime67*(.24+.10*low),s=smoothstep(t-.10,t+.10,g);C=mix(C,C*vec3(.50,.42,.36)+vec3(.018,.012,.007),s*.7*(1.-metal*.5));ro=mix(ro,min(1.,ro+.25),s*(1.-skin));wet=skin*grime67*(1.-s)*.5;}
 ro=clamp(ro-wet*.18,.06,1.);
 vec3 f0=mix(vec3(mix(.040,.030,skin)),C,metal),dif=C*(1.-metal),c=vec3(0.);float occ=min(1.,ao*1.05),sha=shade75(n);
 // soft skin: light creeps round the edge and comes back red
 vec3 wr=mix(vec3(.02),vec3(.34,.13,.085),skin);
 #define LIT(LD,LC,SH,WX) {vec3 l=LD;float nl=dot(n,l),w1=clamp(nl,0.,1.);if(nl>-.47){vec3 dl=clamp((nl+wr+WX)/(1.+wr+WX),0.,1.);dl*=dl*.35+.65;vec3 h=normalize(l+v);float nh=clamp(dot(n,h),0.,1.),vh=clamp(dot(v,h),0.,1.);float sp=D75(nh,ro)*V75(w1,nv,ro);if(skin>.01)sp=mix(sp,sp*.75+.11*D75(nh,ro*.62)*V75(w1,nv,ro*.62),skin);sp*=1.-.62*dull75;vec3 F=F75(f0,vh);c+=(LC)*(SH)*(dif*dl*.3183*(1.-F)+F*sp*w1);}}
 LIT(sunD,sunC*1.38,mix(1.,sha,.94)*mix(.55,1.,ao),0.)
 LIT(keyD,vec3(1.22,1.13,1.03),mix(.35,1.,ao)*mix(.62,1.,sha),.12)
 {float e1=smoothstep(.0,.55,1.-nv);float rs=1.-.42*skin;LIT(rimA,rimC*(1.1+1.5*e1)*rs,mix(.25,1.,ao),0.) LIT(rimB,rimC*(.7+1.2*e1)*rs,mix(.25,1.,ao),0.)}
 float cloth0=(1.-metal)*(1.-skin)*smoothstep(.52,.72,ro);
 // sky and ground
 float up=n.y*.5+.5;vec3 amb=mix(gndC,skyC,up)*.62;vec3 mb=pow(vec3(occ),mix(vec3(1.),vec3(.72,.95,1.05),skin));c+=dif*amb*mb;
 {vec3 r=reflect(-v,n);vec2 ab;{vec4 q=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;ab=vec2(-1.04,1.04)*a4+q.zw;}float so=clamp(pow(nv+occ,exp2(-16.*ro-1.))-1.+occ,0.,1.);c+=room75(r,ro)*(f0*ab.x*(1.-.35*cloth0)+ab.y*(1.-.80*cloth0)*mix(1.,.38,smoothstep(.18,.50,ro)))*so*mix(.55,1.,sha)*mix(1.,.57,skin)*(1.-.72*dull75);}
 // cloth catches light on its fuzz
 float cloth=(1.-metal)*(1.-skin)*smoothstep(.62,.85,ro);c+=cloth*(dif*.75+.0025)*pow(1.-nv,3.)*(amb*1.6+rimC*.30)*occ;
 // the fight's own lights: blasts, beams, power
 if(dot(ac,vec3(1.))>.004){vec3 d=a-P;float q=dot(d,d);vec3 l=d*inversesqrt(q+1e-4),li=ac*1.15/(1.+2.2*q);li/=1.+max(li.r,max(li.g,li.b))*.42;c+=li*(dif*(.10+.90*clamp(dot(n,l),0.,1.))+f0*4.*pow(clamp(dot(n,normalize(l+v)),0.,1.),mix(90.,8.,ro)));}
 if(dot(bc,vec3(1.))>.004){vec3 d=b-P;float q=dot(d,d);vec3 l=d*inversesqrt(q+1e-4),li=bc*1.15/(1.+2.2*q);li/=1.+max(li.r,max(li.g,li.b))*.42;c+=li*(dif*(.10+.90*clamp(dot(n,l),0.,1.))+f0*4.*pow(clamp(dot(n,normalize(l+v)),0.,1.),mix(90.,8.,ro)));}
 float ed=pow(1.-nv,2.4);c+=affinity*state.y*(.05+.95*ed)*.9;
 if(rimCue.x+rimCue.y>.0001)c+=(vec3(1.,.43,.115)*rimCue.x+(.52*affinity+vec3(.30,.67,.97))*rimCue.y)*ed*.8;
 c+=vec3(1.,.90,.74)*state.x*(.012+.62*ed*ed)*.28;
 c*=expo;
 if(mark75>.5){c*=.80;float y=dot(c,vec3(.2126,.7152,.0722)),Y=(y*(2.51*y+.03))/(y*(2.43*y+.59)+.14);vec3 t=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=mix(t,min(c*Y/max(y,1e-4),vec3(1.2)),.38);y=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(y),c,1.12),0.);}
 gl_FragColor=vec4(c,mark75);
 #include <colorspace_fragment>
}`;
 const FS=FS0.replace('/*SURF*/',TEX),FSG='#define GRAIN75\n'+FS,skinFS=()=>small()?FS:FSG;
 // ---- the picture finish. per arena: how dim the stands are, how wide the light, its tint, how much the floor mirrors, lamp haze, exposure
 const vec=(a,b,c,d)=>new It.Vector4(a,b,c,d),FIN=[[.46,5.6,[.90,.98,1.10],.34,[0,0,0],.84,.85],[.42,5.6,[.92,.98,1.08],.07,[0,0,0],.92,.9],[.46,5.6,[1.02,.97,.96],.20,[0,0,0],.86,.85],[.40,5.0,[.86,.94,1.18],.30,[.10,.085,.07],1.0,.95],[.34,4.8,[.90,.90,1.16],.55,[.085,.07,.12],1.04,.95],[.34,4.8,[.92,.92,1.10],.55,[.08,.08,.10],.96,.9],[.30,4.2,[.86,.95,1.14],.16,[.105,.098,.088],1.02,.6,[.80,.66,.68],.27],[.44,5.6,[1.,.98,.99],.06,[0,0,0],.96,.95],[.42,5.4,[.97,.97,1.04],.10,[0,0,0],.96,.95],[.50,6.,[1.03,.99,.97],.03,[0,0,0],.86,.85]];
 const G={new75:{value:0},gloss75:{value:0},ground75:{value:1},deck75:{value:V(1,1,1)},expo75:{value:1},inv75:{value:new It.Matrix4()},vp75:{value:new It.Matrix4()},cam75:{value:V()},tint75:{value:V(1,1,1)},lampC75:{value:V()},pool75:{value:vec(0,0,6,.5)},foot75:{value:[0,1,2,3].map(()=>vec(0,9,0,0))},hip75:{value:[0,1].map(()=>vec(99,9,99,0))}},wp=V();
 function grade(cam,fs){const o=on();G.new75.value=o?1:0;if(!o)return;U.mark75.value=.125;const f=FIN[ja.place??0]||FIN[0];G.inv75.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);G.vp75.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);cam.getWorldPosition(G.cam75.value);G.tint75.value.set(...f[2]);G.gloss75.value=f[3];G.ground75.value=f[6];G.deck75.value.set(...(f[7]||[f[6],f[6],f[6]]));G.lampC75.value.set(...f[4]).multiplyScalar(1-.88*cl(ki65?.dark||0,0,1));G.expo75.value=f[5];
  let x=0,z=0,n=0;fs.forEach((t,i)=>{const g=t.rig73,F=G.foot75.value,H=G.hip75.value[i];if(!t.root.visible||!g){F[i*2].y=F[i*2+1].y=9;H.x=99;return}const S=body73.SLOT;t.ix75??=[S.indexOf('AnkleR'),S.indexOf('AnkleL'),S.indexOf('Pelvis')];for(let k=0;k<3;k++){wp.copy(g.sp[t.ix75[k]]).applyMatrix4(t.root.matrixWorld);if(k<2)F[i*2+k].set(wp.x,Math.max(0,wp.y-.09),wp.z,0);else H.set(wp.x,wp.y,wp.z,0)}x+=wp.x;z+=wp.z;n++});if(n)G.pool75.value.set(x/n,z/n,f[1],f[0])}
 const mats=t=>[t.paint,t.real75.head.material];
 function fit(t){
  const h=store.get(t.profile.id);if(!h)return false;const bones=t.skinMesh.skeleton.bones;
  for(const n in h.bones){const b=bones.find(b=>b.name===n);if(b)b.position.fromArray(h.bones[n])}
  body73.rig(t,h);t.rig73.fist=h.fistq;const u=t.paint.uniforms,N4=()=>new It.Vector4(0,0,0,0),S=t.rig73.sway=N4();Object.assign(u,U,{dq73:{value:t.rig73.dq},sway73:{value:S},dent73:{value:N4()},push73:{value:N4()},tB:{value:h.tex[0]},tN:{value:h.tex[1]},tM:{value:h.tex[2]},pscale:{value:h.g[0].ps}});
  if(!u.grime67)u.grime67={value:0};if(!u.rimCue)u.rimCue={value:new It.Vector4()};
  t.skinMesh.geometry.dispose();{const g=new It.BufferGeometry(),o=h.g[0];for(const n in o.attributes)g.setAttribute(n,o.attributes[n]);g.setIndex(o.index);g.boundingSphere=o.boundingSphere;t.skinMesh.geometry=g}if(t.garments51){for(const m of t.garments51){m.removeFromParent();m.geometry.dispose()}t.garments51=null}
  t.paint.vertexShader=VS(2*t.rig73.ns,false);t.paint.fragmentShader=skinFS();t.paint.vertexColors=false;t.paint.side=It.DoubleSide;t.paint.needsUpdate=true;t.skinDepth.vertexShader=t.paint.vertexShader;t.skinDepth.vertexColors=false;t.skinDepth.side=It.DoubleSide;t.skinDepth.needsUpdate=true;
  drop(t);const mk=(g,tx,extra={})=>new It.Mesh(g,new It.ShaderMaterial({uniforms:{...u,tB:{value:h.tex[tx]},tN:{value:h.tex[tx+1]},tM:{value:h.tex[tx+2]},pscale:{value:g.ps},...extra},vertexShader:VS(2*t.rig73.ns,true),fragmentShader:skinFS()}));
  const dark=v=>new It.ShaderMaterial({uniforms:v.uniforms,vertexShader:v.vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',colorWrite:false,side:It.DoubleSide});const face={value:new Float32Array(5)},look={value:new It.Vector2()},head=mk(h.g[1],3,{face75:face,fms:{value:h.g[1].ms},sway73:{value:N4()},look75:look,eyeA:{value:V(...h.eyes[0])},eyeB:{value:V(...h.eyes[1])}});head.frustumCulled=false;h.long=h.id==='oxmccoy'||!!h.beard;head.layers.enable(2);head.layers.enable(6);/* 6: the roster's own camera */t.root.add(head);head.lit75=head.material;head.dark75=dark(head.material);
  t.real75={h,head,face:face.value,look:look.value,w:[0,0,0,0,0],beard:h.long?{x:V(),v:V(),t:-1}:null,t:0,next:2+Math.random()*3};t.root.scale.setScalar(h.scale);t.uni73=h.scale;if(strand75.has(t.profile.id,h))strand75.wear(t,h);t.head.visible=false;body73.pose(t);return true}
 function drop(t){const r=t.real75;if(!r)return;r.head.removeFromParent();r.head.lit75.dispose();r.head.dark75.dispose();strand75.off(t);t.real75=null;t.head.visible=true}
 // faces: the old driver decides the mood, the sculpted face plays it
 function mood(t,dt){const r=t.real75,w=t.w75||{},T=r.w,hurt=cl(Math.max(w.Hit||0,(t.stun>0?.55:0))),yell=cl(Math.max(w.Shout||0,(w.Snarl||0)*(t.att?.55:.12)))*(1-hurt),dead=t.ko||t.hp<=0;
  T[0]=dead&&t.down67>0?1:(w.Blink||0)*(1-yell*.6);T[1]=yell*(YA?.studio?.38:1)/* the showcase draws ink into every deep edge: a wide open mouth would turn black */;T[2]=hurt*.95;T[3]=dead?.25:0;T[4]=(w.Smirk||0)*.8*(1-yell)*(1-hurt);
  for(let i=0;i<5;i++){const k=i===0?40:i===2?26:15;r.face[i]+=(T[i]-r.face[i])*(1-Math.exp(-dt*k))}
  const lx=cl((w.LookRight||0)-(w.LookLeft||0),-1,1)*.30,ly=cl((w.LookUp||0)-(w.LookDown||0),-1,1)*.16;r.look.x+=(lx-r.look.x)*(1-Math.exp(-dt*14));r.look.y+=(ly-r.look.y)*(1-Math.exp(-dt*14))}
 // a long beard hangs from the chin and swings a little behind the head
 const bA=V(),bD=V(),bT=V(),bQ=new It.Quaternion(),rQ=new It.Quaternion(),bS=V();
 function swing(t,dt){const b=t.real75.beard,g=t.rig73;if(!b||!g)return;const H=5,L=.30;t.root.updateMatrixWorld();t.root.matrixWorld.decompose(bA,rQ,bS);bQ.copy(rQ).multiply(g.sq[H]);bA.copy(g.sp[H]).applyMatrix4(t.root.matrixWorld);bD.set(0,-1,.22).normalize().applyQuaternion(bQ);bT.copy(bA).addScaledVector(bD,L);
  if(b.t<0||wn-b.t>.3||wn<b.t){b.x.copy(bT);b.v.set(0,0,0)}b.t=wn;const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;bS.set(0,-1,0).lerp(bD,.62).normalize().multiplyScalar(L).add(bA);for(let i=0;i<n;i++){b.v.addScaledVector(bT.copy(bS).sub(b.x),h*150);b.v.multiplyScalar(Math.exp(-h*9));b.x.addScaledVector(b.v,h)}
  bT.copy(b.x).sub(bA);const m=bT.length()||1;bT.multiplyScalar(L/m).add(bA).sub(bA.addScaledVector(bD,L));const q=bT.length();if(q>.16)bT.multiplyScalar(.16/q);bT.applyQuaternion(bQ.invert()).divideScalar(t.root.scale.x);bT.z=Math.max(bT.z,-.035);t.real75.head.lit75.uniforms.sway73.value.set(bT.x,bT.y,bT.z,0)}
 // close cameras aim at a set height; a ducking head would slip out of the picture, so the frame follows the face
 const aE=V(),aD=V(),aR=V(),aS=V();let aim=0,held=0,near=null,slide=0,slid=0;const unaim=()=>{if(held||slid){Je.position.y-=held;if(slid)Je.position.sub(aS);held=slid=0;Je.updateMatrixWorld()}};
 const aL=V(99,99,99);function follow(dt){let best=null,bd=2.7;Je.getWorldDirection(aD);for(const t of Ht)if(t.real75&&t.root.visible&&t.skinMesh.visible){t.head.getWorldPosition(aE);aE.y+=.03;const d=aE.distanceTo(Je.position);if(d<bd&&d>.3&&aE.sub(Je.position).divideScalar(d).dot(aD)>.70){bd=d;best=t}}
  let want=0,wide=0;if(best){/* an upright screen is narrow: the face must not leave it at the side either */if(bd<1.75){best.head.getWorldPosition(aE).sub(Je.position);aR.setFromMatrixColumn(Je.matrixWorld,0);const x=aE.dot(aR),W=Math.tan(Je.fov*Math.PI/360)*bd*Je.aspect*(Je.aspect<1?.12:.34);wide=Math.sign(x)*Math.max(0,Math.abs(x)-W)}best.head.getWorldPosition(aE);aE.y+=.03;const off=aE.y-Je.position.y-aD.y*bd,half=Math.tan(Je.fov*Math.PI/360)*bd;
   if(bd<1.75){want=cl(off,-.55,.35);want=Math.sign(want)*Math.max(0,Math.abs(want)-.04)*.92}else if(fin65?.on)want=cl(off-half*.50,0,.45)}
  const cut=aL.distanceToSquared(Je.position)>.35;aL.copy(Je.position);if(best!==near||cut){aim=want;slide=wide}near=best;aim+=(want-aim)*(1-Math.exp(-dt*14));slide+=(wide-slide)*(1-Math.exp(-dt*14));if(best&&Math.abs(slide)>.002){slid=1;aS.copy(aR).multiplyScalar(slide);Je.position.add(aS);Je.updateMatrixWorld()}if(best&&Math.abs(aim)>.002){held=aim;Je.position.y+=aim;Je.updateMatrixWorld()}}
 let sig=null,last=-1;function frame(){unaim();const o=on();if(!sig){const S=df.parent||df;sig=['Skywalk • personal signatures','T1 • signature ink','Zenith • contact and air'].map(n=>S.getObjectByName(n)).filter(Boolean);if(sig.length<3)sig=null}if(sig)for(const m of sig)m.layers.mask=o?0:1;swoosh75.frame(o);lamps(o);const dt=last<0?0:cl(wn-last,0,.05);last=wn;if(o)follow(dt);light();for(const t of Ht)if(t.real75){t.head.visible=false;mood(t,dt);swing(t,dt);strand75.step(t,dt)}}
 // the showcase draws one fighter on his own: same light, same face, beard and hair as in a fight
 let labT=-1;function lab(){const dt=labT<0?0:cl(wn-labT,0,.05);labT=wn;light();for(const t of Ht)if(t.real75&&t.root.visible){t.head.visible=false;mood(t,dt);swing(t,dt);strand75.step(t,dt)}}
 // arena lamps go down for the fight, and come back for everyone else
 let bulbs=null;function lamps(o){const S=df.parent||df;if(!bulbs||bulbs.S!==S||(++bulbs.n%240)===0){const old=new Map((bulbs?.L||[]).map(b=>[b.l,b]));bulbs={S,n:0,L:[]};S.traverse(l=>{if(l.isHemisphereLight||l.isDirectionalLight||l.isAmbientLight)bulbs.L.push(old.get(l)||{l,base:l.intensity,set:l.intensity})})}const k=o?(FIN[ja.place??0]?.[8]??[.85,.85,.85,.75,.6,.7,1,.85,.85,.85][ja.place??0]??1):1;for(const b of bulbs.L){if(b.l.intensity!==b.set)b.base=b.l.intensity;b.set=b.l.intensity=b.base*k}}
 // the shadow pass only needs depth, and must not read the map it is writing
 const dim=v=>{for(const t of Ht)if(t.real75)for(const m of[t.real75.head,...strand75.parts(t)])m.material=v?m.dark75:m.lit75};
 const on=()=>Ht.some(t=>t.real75&&t.root.visible);
 // called when a fighter is put on stage
 let asked=0;
 // back to the earlier look, for a minute or for good
 function back(t,id,why){console.warn('look',id,why);bad.add(id);setTimeout(()=>bad.delete(id),6e4);t.lost74=0;t.ask75=0;drop(t);return body73.ready(t)}
 function ready(t){const id=t.profile.id;drop(t);t.rig73=null;t.uni73=0;t.lost74=0;const show=v=>{t.skinMesh.visible=v;if(t.real75)t.real75.head.visible=v;t.head.visible=false;strand75.show(t,v)},n=++asked;t.ask75=n;show(false);let tries=0;
  const go=()=>want(id).then(ok=>{if(t.profile.id!==id||t.ask75!==n)return;if(!ok){t.lost74=++tries;if(real75.off||tries>2)return back(t,id,'earlier look');setTimeout(()=>t.ask75===n&&go(),Math.min(8000,700*2**tries));return}t.lost74=0;try{fit(t)}catch(e){return back(t,id,e.message||e)}warm(t,show,id)});go();return t}
 const blur=o=>on()?o*1.9:o;
 // the driver has the last word: a graphics chip that refuses these shaders keeps the earlier look
 const fine=t=>{try{const G=y0.getContext();for(const m of[t.paint,t.real75.head.lit75]){const p=y0.properties.get(m).currentProgram;if(!p)return null;if(!G.isContextLost()&&G.getProgramParameter(p.program,G.LINK_STATUS)===false)return false}}catch{}return true};
 function warm(t,show,id){const g=t.rig73,t9=Date.now();if(!load74?.par){show(true);t.cold74=false;let n=0;const look=()=>{if(t.rig73!==g||!t.real75)return;const v=fine(t);if(v===false){real75.off=true;back(t,id,'shader refused')}else if(v===null&&++n<40)setTimeout(look,500)};setTimeout(look,500);return}t.cold74=true;show(false);load74.fighter(t);const f=()=>{if(t.rig73!==g)return;const ok=load74.ready();if(ok||Date.now()-t9>4000){t.cold74=false;if(ok&&t.real75&&fine(t)===false){real75.off=true;return back(t,id,'shader refused')}show(true)}else setTimeout(f,30)};f()}
 return{has,got,want,fit,drop,ready,store,frame,lab,on,dim,light,mats,U,PLACE,FIN,G,grade,blur,after:()=>{U.mark75.value=1;unaim()},V:VS,F:FS,F0:FS0,off:false}
})();
