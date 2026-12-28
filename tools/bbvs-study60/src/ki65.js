// ---- Study 65. Drawn energy: layered beams, orbs, clash ball, blast domes, lightning, flame auras. One draw call. ----
var ki65=(()=>{
 const MAX=220,V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},H=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
 // 0 energy, 1 fire, 2 ice, 3 lightning, 4 sound, 5 gold, 6 shadow, 7 earth
 const styles={tone:1,windsay:2,dachaman:7,streetguy:0,saan:0,unclu:7,jory:3,uncridikolous:4,tufflaun:0,tonyt:6,ikemidas:5,zaya:3,jlimm:5,aelo:3,rich:7,loukane:4,jkilla:6,roro:0,mills:5,jbooth:4,baetresy:3,amtrak:7,bigd:7,klazik:5,silence:6,aliciamonee:4,neil:6,malachi:0,tevin:1,royce:0,skinny:3,ember:1,djbryan:4,nate:5,chapis:0,chichi:1,bfields:7,djcommando:4,beezy:3,ti:0,jay:2,arnold:1,capone:0,coache:5,dna:4,diamond:2,ejswavv:3,felixjones:3,heath:1,jbiii:0,jilla:2,kelz:3,mrchampman:0,otbkb:6,omenblack:6,oxmccoy:7,souljagp:1};
 const geo=new It.InstancedBufferGeometry(),quad=new It.PlaneGeometry(2,2,24,1);geo.index=quad.index;geo.setAttribute('position',quad.attributes.position);
 const buf=(n,k)=>{const a=new It.InstancedBufferAttribute(new Float32Array(MAX*k),k).setUsage(It.DynamicDrawUsage);geo.setAttribute(n,a);return a};
 const A={ka:buf('ka',4),kb:buf('kb',4),kc:buf('kc',4),kd:buf('kd',4),ke:buf('ke',4)};
 const mat=new It.ShaderMaterial({transparent:true,depthWrite:false,side:It.DoubleSide,blending:It.CustomBlending,blendSrc:It.OneFactor,blendDst:It.OneMinusSrcAlphaFactor,uniforms:{now:{value:0},soft75:{value:0}},
  vertexShader:`uniform float soft75;attribute vec4 ka,kb,kc,kd,ke;varying vec2 q;varying vec4 C,D,F;varying float K,len;
  void main(){q=position.xy;C=kc;D=kd;F=ke;K=kb.w;vec4 a=viewMatrix*vec4(ka.xyz,1.),b=viewMatrix*vec4(kb.xyz,1.),o=a;len=length(kb.xyz-ka.xyz);
   if(K<.5||(K>5.5&&K<6.5)||(K>8.5&&K<9.5)){float u=q.x*.5+.5;o=mix(a,b,u);vec3 s=cross(b.xyz-a.xyz,o.xyz);float l=length(s);s=l>1e-4?s/l:vec3(0.,1.,0.);o.xyz+=s*q.y*ka.w*1.7;}
   else if(K>4.5&&K<5.5){o=viewMatrix*vec4(ka.xyz+vec3(q.x*ka.w,0.,q.y*ka.w),1.);}
   else if(K>9.5){o.xy+=vec2(q.x*ka.w,q.y*ka.w*1.75);o.z-=.45;}
   else {float s=sin(kd.w),c=cos(kd.w);vec2 p=K>1.5&&K<2.5?q:vec2(q.x*c-q.y*s,q.x*s+q.y*c);o.xy+=p*ka.w;o.z+=K>2.5&&K<3.5?(soft75>.5?-.60:min(ka.w*.45,.8)):K>1.5&&K<2.5?.25:-.10;}
   gl_Position=projectionMatrix*o;}`,
  fragmentShader:`uniform float now,soft75;varying vec2 q;varying vec4 C,D,F;varying float K,len;
  float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
  float fb(vec2 p){return .55*n1(p)+.29*n1(p*2.1+7.3)+.16*n1(p*4.3+1.9);}
  // glowing, soft-edged energy for the new look: heat runs from a cool edge to a white core
  vec3 hot(float h,vec3 M,vec3 Li){return mix(mix(M*.22,M*1.35,smoothstep(0.,.42,h)),mix(Li*1.45,vec3(2.1,1.95,1.72),smoothstep(.78,1.,h)),smoothstep(.36,.80,h));}
  vec4 soft(vec3 M,vec3 Li,vec3 De,float S,bool fire,bool dark,bool rock){
   float t=now,a=0.,h=0.,add=.75;vec3 c=M;
   if(K<.5){float x=(q.x*.5+.5)*len,y=q.y*1.7,n=fb(vec2(x*1.5-t*13.,y*1.6+S)),n2=fb(vec2(x*3.7-t*24.,y*3.+S+5.));float hh=(.22+.78*smoothstep(0.,2.6,x))*(.72+.34*n)*mix(.3,1.,D.y),r=abs(y)/max(hh,.001);h=clamp(1.12-r*.95+(n2-.5)*.55,0.,1.);float glow=exp(-abs(y)*3.2)*.34*D.y;c=hot(h*.94,M,Li)*.92;a=smoothstep(0.,.30,h);c=c*a+M*.8*glow*(1.-a);a=max(a,glow);a*=smoothstep(0.,.04,q.x*.5+.5)*smoothstep(0.,.12,D.y);return vec4(c*smoothstep(0.,.04,q.x*.5+.5)*smoothstep(0.,.12,D.y),min(1.,a*.80));}
   if(K<1.5){float r=length(q),g=atan(q.y,q.x),n=fb(q*2.6+vec2(sin(t*3.)+S,-t*3.4));h=clamp(1.15-r*2.15+(n-.5)*.75,0.,1.);float gl=pow(max(0.,1.-r),2.4)*.55,arc=exp(-pow((r-.62-.05*sin(g*3.+t*7.))/.018,2.))*smoothstep(.55,1.,n1(vec2(g*1.6+S,t*5.)));c=hot(h,M,Li);a=smoothstep(0.,.35,h);return vec4((c*a+M*1.4*gl*(1.-a)+Li*1.6*arc)*D.y,min(1.,a*.8+gl*.2)*D.y);}
   if(K<2.5){vec2 p=q*1.12;float r=length(p),g=atan(p.y,p.x);vec2 ax=vec2(cos(D.w),sin(D.w));float sd=dot(p,ax)+.12*(fb(vec2(dot(p,vec2(-ax.y,ax.x))*5.,t*9.))-.5);vec3 m=mix(M,F.rgb,smoothstep(-.10,.10,sd));float n=fb(p*3.+vec2(S,-t*5.)),sp=pow(n1(vec2(g*4.5+S,t*13.)),2.2),ry=pow(n1(vec2(g*14.+S,t*8.)),5.)*(1.-smoothstep(.35,1.1,r));h=clamp(1.2-r*(1.9-.8*sp)+(n-.5)*.6,0.,1.);c=hot(h,m,mix(m,vec3(1.),.6)*1.4);a=smoothstep(0.,.3,h);float gl=pow(max(0.,1.-r*.9),2.)*.6;c=c*a+m*.9*gl*(1.-a)+mix(m,vec3(1.),.5)*1.1*ry+vec3(1.6)*exp(-pow(sd/.02,2.))*a*.4;return vec4(c,min(1.,a*.86+gl*.2));}
   if(K<3.5){vec2 p=q*1.06;float r=length(p),g=D.x;if(r>1.)discard;float z=sqrt(max(0.,1.-r*r)),n=fb(p*2.3+vec2(S,-t*1.7)+z*.8),n2=fb(p*5.3+vec2(-S,t*2.1)+n*1.5),v=z*.95+(n-.5)*1.1+(n2-.5)*.55-g*1.15;a=smoothstep(.02,.55,v)*(1.-smoothstep(.72,1.,g));h=clamp(v*.92+.20*(1.-g*1.8),0.,1.);c=hot(h*.95,M,Li)*.72;vec3 sm=mix(vec3(.045,.040,.038),M*.10,.4)*(.6+.9*z);float s=smoothstep(.25,.75,g+(.5-n2)*.35);c=mix(c,sm,s);return vec4(c*a,a*mix(.70,.86,s));}
   if(K<4.5){float r=length(q),g=atan(q.y,q.x),w=.040*(1.-D.x)+.010,n=n1(vec2(g*5.+S,t*4.)),d=(r-.84+.04*n)/w,f=(1.-smoothstep(.45,1.,D.x));float k=exp(-d*d)*f*(.45+.75*n),i=exp(-max(0.,.84-r)*7.)*step(r,.84)*f*.16;return vec4((mix(M*.9,Li*1.15,k)*k+M*i*.7),k*.18);}
   if(K<5.5){float r=length(q);if(r>1.)discard;float g=atan(q.y,q.x),l=1.-r,n=fb(vec2(g*2.6+S,r*3.-t*1.6));a=l*l*.55*D.y*(.6+.8*n);float ck=abs(n1(vec2(g*3.2+S,r*3.))-.5);float k=D.x>.5?smoothstep(.055*l+.014,.0,ck)*(1.-smoothstep(.55,.9,r))*D.y:0.;return vec4(M*.85*a+hot(.70,M,Li)*k*.75,k*.4);}
   if(K<6.5){float x=(q.x*.5+.5)*len,k=floor(now*22.)+S,o=(n1(vec2(x*2.6,k*3.3))-.5)*1.5+(n1(vec2(x*8.5,k*5.1))-.5)*.65,en=smoothstep(0.,.10,q.x*.5+.5)*(1.-smoothstep(.9,1.,q.x*.5+.5));float d=abs(q.y*1.7-o*en);if(h1(vec2(k,S))<.22)discard;float co=exp(-d*d*260.),gl=exp(-d*7.)*.42;return vec4((mix(Li,vec3(2.),.4)*.95*co+M*.8*gl)*D.y*en,0.);}
   if(K<7.5){float r=length(q),g=atan(q.y,q.x),k=floor(now*24.),sp=pow(abs(cos(g*2.+S)),40.)*.9+pow(n1(vec2(g*8.,k+S)),4.)*.6,R=(.18+sp)*(1.-D.x*.7),f=pow(max(0.,1.-r/max(R,.01)),1.6);return vec4((mix(M*1.6,vec3(3.2,3.,2.7),f))*f+M*exp(-r*6.)*.5*(1.-D.x),f*.2);}
   if(K<9.5){float x=q.x*.5+.5,w=x*(1.-x)*4.,f=exp(-pow(abs(q.y)*1.7/max(w*.34,.01),2.))*w*D.y;return vec4(mix(M*1.4,Li*2.2,f)*f,0.);}
   {float y=q.y,u=(y+1.)*.5;vec2 w=vec2(q.x*2.1+S,y*1.25-t*2.6);float n=fb(w),n2=fb(vec2(q.x*4.6-S,y*2.4-t*4.4)+n*1.4),wd=.80*pow(max(0.,1.-u*.92),.55)*(.66+.34*smoothstep(0.,.25,u)),r=abs(q.x+(n-.5)*.42*u)/max(wd,.02);float e=1.-smoothstep(.25,1.05,r+(n2-.5)*(.45+.9*u));float rim=smoothstep(.12,.62,r)*(.35+.65*n2);a=e*rim*D.y*(1.-smoothstep(.62,1.,u))*smoothstep(-1.,-.72,y);h=clamp(e*n2*1.35,0.,1.);if(dark){return vec4(mix(M*1.1,vec3(.35,.15,.8),.5)*a*.7,a*.45);}return vec4(hot(h*.72,M,Li)*a*.62,a*.10);}
  }
  void main(){
   float t=floor(now*24.)/24.,S=C.w*61.,st=D.z,a=0.,add=0.;vec3 M=C.rgb,W=vec3(1.9,1.85,1.75),Li=mix(M,vec3(1.),.62)*1.35,De=M*M*.55+M*.10,ink=M*.05,c=M;
   bool fire=st>.5&&st<1.5,ice=st>1.5&&st<2.5,bolt=st>2.5&&st<3.5,snd=st>3.5&&st<4.5,gold=st>4.5&&st<5.5,dark=st>5.5&&st<6.5,rock=st>6.5;
   if(fire){Li=vec3(1.9,1.25,.32);M=mix(M,vec3(1.5,.42,.04),.7);De=vec3(.62,.055,.012);}
   if(gold){Li=vec3(1.9,1.55,.62);M=mix(M,vec3(1.35,.78,.10),.6);De=vec3(.46,.17,.015);}
   if(dark){W=vec3(.03,.02,.05);Li=M*.45;De=M*1.3;M=mix(M,vec3(.32,.16,.62),.5);}
   if(soft75>.5){vec4 r=soft(M,Li,De,S,fire,dark,rock);if(max(r.a,max(r.r,max(r.g,r.b)))<.006)discard;gl_FragColor=vec4(r.rgb,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.a=clamp(r.a,0.,1.);return;}
   if(K<.5){ // beam
    float x=(q.x*.5+.5)*len,y=q.y*1.7,e=fb(vec2(x*1.9-t*15.,y*1.2+S)),e2=n1(vec2(x*6.-t*30.,y*2.+S+9.));
    float j=.34*e+.14*e2;
    if(fire)j=.62*e*e+.30*e2;if(ice)j=.46*abs(fract(x*1.15-t*5.+.25*floor(y*2.))-.5)+.16*step(.6,e2);if(bolt)j=.20+.34*floor(e2*3.)/3.;if(snd)j=.20+.17*sin(x*6.5-t*38.);if(rock)j=.5*floor(e*4.)/4.+.1;
    float hh=(.20+.80*smoothstep(0.,2.6,x))*(.60+j)*mix(.25,1.,D.y),r=abs(y)/max(hh,.001);
    float flow=smoothstep(.60,.68,n1(vec2(x*.85-t*21.,q.y*11.+S)));
    if(r<1.){a=1.;c=r<.27?W:r<.42?Li:r<.82?mix(M*1.25,Li,flow*.7):r<.93?De:ink;
     if(r>.30&&r<.86){float hx=.72*sin(x*2.3-t*19.+S),gx=.72*sin(x*2.3-t*19.+S+3.14);if(abs(y/hh-hx)<.055&&cos(x*2.3-t*19.+S)>0.)c=W;if(abs(y/hh-gx)<.045&&cos(x*2.3-t*19.+S+3.14)>0.)c=Li;}}
    else if(r<1.85){float w=step(.80,n1(vec2(x*.6-t*25.,floor(q.y*19.)*3.7+S)))*step(.16,fract(q.y*19.))*step(fract(q.y*19.),.62);a=w*(1.85-r);c=Li;add=.5;}
    a*=smoothstep(0.,.03,q.x*.5+.5)*smoothstep(0.,.12,D.y);
   }else if(K<1.5){ // charged orb: hot disc, drawn halo, turning arcs
    float r=length(q),g=atan(q.y,q.x),sp=n1(vec2(g*5.+S,t*11.)),R=.50+.13*sp;
    if(fire)R=.46+.30*n1(vec2(g*4.,q.y*2.-t*9.+S));if(ice)R=.44+.22*abs(fract(g*1.114+.2*S)-.5)*2.;if(rock)R=.44+.16*floor(sp*3.)/3.;
    if(r<R){a=1.;c=r<R*.56?W:r<R*.72?Li:r<R*.90?M*1.3:De;}
    else{float hz=(1.-smoothstep(R,1.,r));a=hz*hz*.42;c=M*1.2;add=.8;float arc=step(abs(r-.80-.05*sin(g*2.+t*9.)),.020)*step(.45,fract(g/6.283*2.+t*2.1));float arc2=step(abs(r-.93),.012)*step(.62,fract(g/6.283*3.-t*1.6));if(arc+arc2>.5){a=1.;c=Li;add=0.;}}
    a*=D.y;
   }else if(K<2.5){ // clash ball: two colours grinding on a white core
    vec2 p=q*1.12;float r=length(p),g=atan(p.y,p.x),k=floor(now*15.),sp=pow(n1(vec2(g*4.5+S,k*3.1)),2.2),s2=pow(n1(vec2(g*13.+S,k*1.7+4.)),4.);
    vec2 ax=vec2(cos(D.w),sin(D.w));float sd=dot(p,ax)+.10*(n1(vec2(dot(p,vec2(-ax.y,ax.x))*7.,t*16.))-.5);vec3 B=F.rgb,m=sd<0.?M:B;vec3 l=mix(m,vec3(1.),.6)*1.5;
    float R=.42+.34*sp+.30*s2;
    if(r<R){a=1.;c=r<.27+.05*sp?vec3(2.1):r<.36+.07*sp?l:r<R-.045?m*1.35:r<R-.018?m*m*.5:vec3(.01);float f=step(.74,n1(vec2(g*9.,r*7.-t*17.)));if(r>.34&&r<R-.05)c=mix(c,l,f);if(abs(sd)<.022&&r<R)c=vec3(2.2);}
    else{float ry=step(.86,n1(vec2(g*22.,k*2.3)));a=ry*(1.-smoothstep(.55,1.1,r));c=l;add=.35;float hz=1.-smoothstep(.4,1.1,r);a=max(a,hz*hz*.5);}
   }else if(K<3.5){ // blast dome
    vec2 p=q*1.06;float r=length(p),g=D.x;if(r>1.)discard;float z=sqrt(1.-r*r),n=fb(p*2.7+vec2(S,-t*2.6)+z*.8),n2=fb(p*6.+vec2(-S,t*3.));
    float cut=smoothstep(.42,1.,g)*1.02;if(n*.72+n2*.28<cut)discard;float rim=n*.72+n2*.28-cut,heat=z*.62+n*.62-g*.95;
    c=heat>.66?W:heat>.44?Li:heat>.18?M*1.35:De;if(r>.955)c=Li;if(r>.985||rim<.028)c=ink;a=.96;
   }else if(K<4.5){ // shock ring
    float r=length(q),g=atan(q.y,q.x),w=.060*(1.-D.x)+.008,n=n1(vec2(g*6.+S,t*7.));float d=abs(r-.86+.05*n);a=step(d,w*(.35+.8*n))*(1.-smoothstep(.55,1.,D.x));c=d<w*.28?W:d<w*.62?Li:M*1.3;add=.25;
   }else if(K<5.5){ // light and pressure on the floor
    float r=length(q);if(r>1.)discard;float g=atan(q.y,q.x),l=1.-r;a=l*l*.62*D.y;c=M*1.25;add=.85;float w=fract(r*2.2-now*1.9);float rg=step(w,.10)*step(.30,n1(vec2(g*7.,floor(r*2.2-now*1.9)*5.+S)))*l*D.y;if(rg>.05){a=max(a,rg*1.3);c=Li;add=.4;}
    float ck=abs(n1(vec2(g*3.2+S,r*3.))-.5);if(D.x>.5&&ck<.045*l+.012&&r<.86){a=.95*D.y;c=Li;add=0.;}
   }else if(K<6.5){ // lightning
    float x=(q.x*.5+.5)*len,k=floor(now*19.)+S,o=(n1(vec2(x*2.6,k*3.3))-.5)*1.5+(n1(vec2(x*8.5,k*5.1))-.5)*.65,en=smoothstep(0.,.10,q.x*.5+.5)*(1.-smoothstep(.9,1.,q.x*.5+.5));float d=abs(q.y*1.7-o*en);if(h1(vec2(k,S))<.22)discard;a=step(d,.26)*D.y;c=d<.08?mix(W,Li,.35):d<.18?Li*M*1.5+M*.4:De;
   }else if(K<7.5){ // star flare
    float r=length(q),g=atan(q.y,q.x),k=floor(now*20.),sp=pow(abs(cos(g*4.+S)),14.)*.55+pow(n1(vec2(g*8.,k+S)),3.)*.75,R=(.26+sp)*(1.-D.x*.7);if(r>R)discard;a=1.;c=r<R*.55?W:r<R*.8?Li:M*1.3;
   }else if(K<9.5){ // drawn streak
    float x=q.x*.5+.5,w=x*(1.-x)*4.;a=step(abs(q.y)*1.7,w*.55)*D.y;c=abs(q.y)*1.7<w*.24?W:Li;add=.3;
   }else{ // flame aura standing behind the fighter
    float y=q.y,h=(y+1.)*.5,wd=.70*pow(max(0.,1.-h*.96),.62)*(.70+.30*smoothstep(0.,.22,h))+.015,n=fb(vec2(q.x*2.7+S,y*1.9-t*4.6)),n2=n1(vec2(q.x*7.,y*3.6-t*9.+S));
    if(snd)n=.5+.5*sin(y*9.-t*16.+S);if(bolt)n=floor(n*5.)/5.+.1;if(ice)n=abs(fract(q.x*2.1+S)-.5)*1.7*(.5+h);
    float r=abs(q.x+.09*sin(y*4.-t*9.+S)*h)/wd+(n-.45)*(.35+1.25*h)+(n2-.5)*.30*h;if(r>1.||y<-.985)discard;
    if(r<.50){a=.10;c=Li;add=.6;}else if(r<.72){a=.34;c=Li;add=.3;}else if(r<.92){a=.80;c=M*1.35;}else{a=.80;c=De*.8;}a*=D.y*(1.-smoothstep(.9,1.,h)*.5);
   }
   if(a<.012)discard;gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor=vec4(gl_FragColor.rgb*min(a,1.),min(a,1.)*(1.-add));}`});
 const mesh=new It.Mesh(geo,mat);mesh.name='Study 65 • energy';mesh.frustumCulled=false;mesh.renderOrder=7;mesh.visible=false;df.add(mesh);
 // Darkens only what stands behind the fighters, and draws focus lines there.
 const veil=new It.Mesh(new It.PlaneGeometry(2,2),new It.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{z:{value:0},k:{value:0},l:{value:0},now:{value:0},p:{value:new It.Vector2()},asp:{value:1},c:{value:new It.Color()}},
  vertexShader:'uniform float z;varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,z,1.);}',
  fragmentShader:`uniform float k,l,now,asp;uniform vec2 p;uniform vec3 c;varying vec2 q;float h1(float x){return fract(sin(x*127.1)*43758.5453);}
  void main(){vec2 d=(q-p)*vec2(asp,1.);float r=length(d),g=atan(d.y,d.x),f=floor(now*14.),s=g*34.,i=floor(s),w=abs(fract(s)-.5)*2.,b=h1(i+f*7.);float ln=step(.56,b)*step(w,(r-.55-.5*b)*.9)*l;
   vec3 o=mix(vec3(.004,.005,.016),c*.035,.5);float a=k*(.955+.045*smoothstep(.2,1.6,r))*smoothstep(-1.,-.30,q.y);o=mix(o,mix(c,vec3(1.),.72),ln*.75);a=max(a,ln*.62);gl_FragColor=vec4(o,a);
   #include <colorspace_fragment>
  }`}));veil.frustumCulled=false;veil.renderOrder=3;veil.visible=false;df.add(veil);
 let n=0;const cols=new Map(),tone=f=>{let c=cols.get(f.col);if(!c){c=new It.Color(f.col);const h={};c.getHSL(h);if(h.s>.22)c.setHSL(h.h,Math.max(h.s,.86),cl(h.l,.46,.60));cols.set(f.col,c)}return c};
 const styleOf=f=>styles[f.profile.id]||0;
 // In a clash close-up, keep rings and bolts from crossing the lens.
 const c66=new It.Vector3(),d66=new It.Vector3();
 function clear66(a,b,r){if(!Zf.duel&&!fin65?.on)return false;c66.copy(b).sub(a);const L=c66.lengthSq(),k=L<1e-6?0:Math.max(0,Math.min(1,d66.copy(Je.position).sub(a).dot(c66)/L));return d66.copy(a).addScaledVector(c66,k).distanceTo(Je.position)<1.75+r*.6}
 function put(k,a,w,b,c,seed,d0,d1,st,d3=0,c2=null){if((k===4||k===6||k===9)&&clear66(a,k===4?a:b,k===4?w:0))return;if(n>=MAX)return;const i=n++;A.ka.setXYZW(i,a.x,a.y,a.z,w);A.kb.setXYZW(i,b.x,b.y,b.z,k);A.kc.setXYZW(i,c.r,c.g,c.b,seed);A.kd.setXYZW(i,d0,d1,st,d3);c2&&A.ke.setXYZW(i,c2.r,c2.g,c2.b,0)}
 let drew=-1;const booms=[],low=()=>Ra===0;let last=0,mood=0,lines=0,focus=V(),hue=new It.Color(),wantDark=0,wantLines=0;
 function boom(p,size,f,o={}){booms.push({p:p.clone(),size,c:tone(f),st:o.style??styleOf(f),t:0,life:o.life||.62,seed:Math.random(),delay:o.delay||0,rings:o.rings??2});if(booms.length>14)booms.shift()}
 const u=V(),v=V(),w=V(),e=V();
 const around=(d,x,y)=>{x.set(0,1,0).cross(d);if(x.lengthSq()<1e-4)x.set(1,0,0);x.normalize();y.copy(d).cross(x).normalize()};
 function charge(p,f,k,t){const c=tone(f),st=styleOf(f),z=(.13+.27*k)*(fin65?.on?1.5:1);
  put(1,p,z*(1+.05*Math.sin(t*41)),p,c,f.i*.37+.1,0,1,st,t*1.3);
  if(k>.25)put(4,p,z*(1.2+.6*((t*2.6)%1)),p,c,.3,(t*2.6)%1,.7,st,t*2);
  const m=low()?5:11;for(let i=0;i<m;i++){const a=i*2.399+Math.floor(t*3.1+H(i))*1.7,l=1-((t*3.1+H(i))%1),r=z*(.7+2.1*l);u.set(Math.cos(a)*r,Math.sin(a*1.31)*r,Math.sin(a)*r).add(p);v.copy(u).lerp(p,.42);put(9,u,.028+.03*k,v,c,H(i),0,Math.min(1,k*2),st)}
  if(k>.5&&!low())for(let i=0;i<2;i++){const a=H(Math.floor(t*9)+i*5)*6.28;u.set(Math.cos(a),Math.sin(a),.2).multiplyScalar(z*1.5).add(p);put(6,p,.10,u,c,H(i+Math.floor(t*9)),0,1,st)}}
 function aura(f,k,t){if(k<.02)return;e.set(f.x,f.y+1.52*(f.profile.height||1),f.z);put(10,e,1.12*(.8+.2*k)*(1+.03*Math.sin(t*23+f.i)),e,tone(f),f.i*.41+.2,0,cl(k),styleOf(f));u.set(f.x,.03,f.z);if(f.y<1)put(5,u,1.7,u,tone(f),.4,0,.75*k,styleOf(f))}
 function beam(b,t){const f=b.f,c=tone(f),st=styleOf(f),k=b.strength,s=b.start,x=b.end;v.copy(x).sub(s);const L=v.length();if(L<.05)return;v.divideScalar(L);around(v,w,e.set(0,0,0));
  b.big=fin65?.on?fin65.big:1;const W=(b.clash?.62:.56)*(.4+.6*k)*b.big;
  put(0,s,W,x,c,f.i*.29+.17,0,k,st);
  put(7,u.copy(s).addScaledVector(v,.16),W*.95,s,c,H(Math.floor(t*20)),0,1,st,t*3);
  if(!b.clash){put(1,x,W*1.75,x,c,.5+f.i*.2,0,cl(k*1.4),st,-t*5)}
  const m=low()?0:2;for(let i=0;i<m;i++){const g=(t*2.3+i/m)%1,p=V().copy(s).addScaledVector(v,.5+L*g*.5);put(4,p,W*(1.05+.5*g),p,c,i*.3,g,1,st)}
  for(let i=0;i<(low()?1:4);i++){const q=Math.floor(t*13)+i*17,g0=H(q)*.6,g1=g0+.25+.2*H(q+3),an=H(q+5)*6.28,r=W*(1+.5*H(q+7));around(v,w,e);const o=V().copy(w).multiplyScalar(Math.cos(an)*r).addScaledVector(e,Math.sin(an)*r);put(6,V().copy(s).addScaledVector(v,L*g0).add(o),.12*(b.big||1),V().copy(s).addScaledVector(v,L*Math.min(1,g1)).addScaledVector(o,-.5),c,H(q+9),0,k,st)}
  const gn=low()?2:5;for(let i=0;i<gn;i++){u.copy(s).addScaledVector(v,L*(i+.5)/gn);if(u.y<3.2){u.y=.028;put(5,u,1.3+W,u,c,i*.2,0,.55*k,st)}}}
 function clashBall(a,b,p,t,time){const cam=Je,A0=v.copy(a.start).project(cam),B0=w.copy(b.start).project(cam),an=Math.atan2(B0.y-A0.y,(B0.x-A0.x)*cam.aspect),g=ss(0,200,time),z=(1.05+.95*g)*(1+.06*Math.sin(t*37)+.05*Math.sin(t*61));
  put(2,p,z,p,tone(a.f),.2,g,1,0,an,tone(b.f));
  for(let i=0;i<2;i++){const k=(t*1.9+i/2)%1;put(4,p,z*(.7+1.0*k),p,i%2?tone(a.f):tone(b.f),i*.33,k,1,0,i)}
  const m=low()?3:7;for(let i=0;i<m;i++){const q=Math.floor(t*12)+i*31,f=H(q)<.5?a.f:b.f,a1=H(q+1)*6.28,r=z*(.8+1.1*H(q+2));u.set(Math.cos(a1)*r,(H(q+3)-.35)*r*1.2,Math.sin(a1)*r).add(p);u.y=Math.max(.06,u.y);put(6,p,.17,u,tone(f),H(q+4),0,1,styleOf(f))}
  u.copy(p);u.y=.03;put(5,u,2.6+2.2*g,u,tone(H(Math.floor(t*8))<.5?a.f:b.f),.6,1,.95,0)}
 function light(p,f,t){} 
 function draw(list,t,ki){n=0;const dt=cl(t-last,0,.05);last=t;wantDark=0;wantLines=0;
  for(const f of Ht){const b=f.beam,z=(b?.65*(b.charge||0)+.5*(b.power||0):0)||(f.charge?.55:0)||(f.boost>0?.72:0);f.aura65=(f.aura65||0)+((z||0)-(f.aura65||0))*(1-Math.exp(-dt*11));if(ve==='fight'||fin65?.on)aura(f,Math.max(f.aura65,f.surge65||0),t)}
  const cb=list.filter(b=>b.clash);
  for(const b of list){if(b.strength>.03)beam(b,t);if(b.strength<.5&&b.charge>.02&&!b.clash&&(b.f.beam?.stage==='WINDUP'||b.wind))charge(b.start,b.f,b.charge,t);
   if(!b.clash&&(b.strength>.1||b.charge>.3)){wantDark=Math.max(wantDark,.55*Math.max(b.charge,b.strength)*(b.big||1));focus.copy(b.start);hue.copy(tone(b.f));if(b.wind)wantLines=.8}}
  if(cb.length===2){const time=Zf.duel?.time||60;clashBall(cb[0],cb[1],cb[0].end,t,time);wantDark=.92;wantLines=.75;focus.copy(cb[0].end);hue.copy(tone(cb[0].f)).lerp(tone(cb[1].f),.5);
   if(!low()&&dt>0&&typeof impact60==='object')impact60.storm65?.(cb[0].end,cb,time)}
  if(ki)orbs(ki,t);
  if(fin65?.on){wantDark=Math.max(wantDark,fin65.mood);wantLines=Math.max(wantLines,fin65.lines);const w=fin65.state.w;focus.set(w.x,w.y+1.4,w.z);hue.copy(tone(w))}
  for(let i=booms.length-1;i>=0;i--){const b=booms[i];if((b.delay-=dt)>0)continue;b.t+=dt;const g=b.t/b.life;if(g>=1){booms.splice(i,1);continue}const r=b.size*(1-Math.pow(1-Math.min(1,g*1.7),3))*(1+.12*g);
   put(3,b.p,r,b.p,b.c,b.seed,g,1,b.st);for(let j=0;j<b.rings;j++){const k=cl(g*1.5-j*.18);if(k>0&&k<1)put(4,b.p,b.size*(.5+2.1*k),b.p,b.c,b.seed+j*.2,k,1,b.st,j)}
   if(g<.22)put(7,b.p,b.size*2.3,b.p,b.c,b.seed,g*4,1,b.st);u.copy(b.p);if(u.y<b.size){u.y=.03;put(5,u,b.size*2.1,u,b.c,b.seed,1,(1-g)*1.1,b.st)}}
  flush(t);
  mood+=(wantDark-mood)*(1-Math.exp(-dt*9));lines+=(wantLines-lines)*(1-Math.exp(-dt*12));curtain(t)}
 function flush(t){mat.uniforms.now.value=t%97;geo.instanceCount=n;mesh.visible=n>0;if(n)for(const k in A){A[k].clearUpdateRanges?.();A[k].addUpdateRange?.(0,n*4);A[k].needsUpdate=true}}
 function curtain(t){const on=mood>.02||lines>.02,U=veil.material.uniforms;veil.visible=on;if(!on)return;U.k.value=mood;U.l.value=B7.matches?0:lines*(real75.on()?.20:1);U.now.value=t%97;U.c.value.copy(hue)}
 // Depth is set at draw time, from the camera that is really used, so the backdrop always stays behind both fighters.
 veil.onBeforeRender=(r,sc,cam)=>{const U=veil.material.uniforms,P=cam.projectionMatrix.elements,far=Math.max(...Ht.map(f=>-v.set(f.x,f.y+1,f.z).applyMatrix4(cam.matrixWorldInverse).z)),z=Math.max(1,far)+1.5;
  U.z.value=cl((P[10]*-z+P[14])/z,-1,.9999);v.copy(focus).project(cam);U.p.value.set(cl(v.x,-1.4,1.4),cl(v.y,-1.4,1.4));U.asp.value=cam.aspect;veil.material.uniformsNeedUpdate=true};
 // Everyday ki: charged hand, flying shots, hit sparks.
 function orbs(ki,t){
  for(const f of Ht){const k=f.att?.ki;if(k&&!f.att.landed)charge(ki.wrist[f.i],f,.18+.62*k.charge,t)}
  for(const s of ki.shots){if(!s.path||s.life<=0)continue;const f=s.f,c=tone(f),st=styleOf(f),k=s.ki?s.charge:.35,p=s.m.position,W=(s.ki?.30+.42*k:.17)*(s.reflected?1.2:1),tail=s.path[Math.min(s.count-1,s.path.length-1)];
   if(tail&&tail.distanceTo(p)>.05){u.copy(tail);put(0,u,W*.62,p,c,.3+f.i*.2,0,.9,st)}
   if(s.ki){put(1,p,W*1.5,p,c,.7,0,1,st,t*6);if(k>.45){put(4,p,W*2.6,p,c,.2,(t*4)%1,1,st);u.copy(p);u.x+=(H(Math.floor(t*17))-.5)*W*4;u.y+=(H(Math.floor(t*17)+2)-.5)*W*4;put(6,p,.08,u,c,.3,0,1,st)}}
   if(p.y<3){u.copy(p);u.y=.03;put(5,u,.9+W,u,c,.1,0,.6,st)}}
  for(const s of ki.sparks){if(s.life<=0)continue;const g=1-s.life/s.duration,c=s.guard?new It.Color(.25,.9,1.4):tone(s.f),st=s.guard?0:styleOf(s.f);const z=Math.min(s.radius,.72);if(g<.62)put(3,s.p,z*(.55+.65*g),s.p,c,s.radius%1,Math.min(1,g*1.5),1,st);put(4,s.p,z*(.8+1.3*g),s.p,c,.4,g,1,st);if(g<.4)put(7,s.p,z*1.5,s.p,c,s.radius,g*2.5,1,st)}}
 // Two-frame ink flash. One per big hit, never a strobe.
 let flashAt=-9;function ink(force){const c=y0?.domElement,now=performance.now();if(!c||B7.matches||low()||now-flashAt<700&&!force)return;flashAt=now;const film=real75.on();c.style.filter=film?'brightness(1.32) contrast(1.42) saturate(.42)':'grayscale(1) contrast(4.5) invert(1)';let k=0;const f=()=>{k++;if(k===3)c.style.filter=film?'brightness(.74) contrast(1.30) saturate(.8)':'grayscale(1) contrast(3.2)';if(k>=5){c.style.filter='';return}requestAnimationFrame(f)};requestAnimationFrame(f)}
 return {wrap:o=>({draw(l,t,k){o.reset();drew=t;draw(l,t,k)},reset(){o.reset();n=0;mesh.visible=false}}),tick(t){mat.uniforms.soft75.value=real75.on()?1:0;if(drew===t)return;if(!mesh.visible&&!booms.length&&mood<.02&&lines<.02&&!fin65?.on&&!Ht.some(f=>(f.aura65||0)>.02||f.boost>0||f.charge||f.surge65>0))return;draw([],t,null)},boom,ink,tone,styleOf,styles,reset(){booms.length=0;mood=lines=0;veil.visible=false;for(const f of Ht)f.aura65=f.surge65=0},put,get dark(){return mood}}
})();
