// Study 88 • Braids and dreads. Thick ropes of hair on the same strands as lock77: plaited from three strands, twisted from two, or matted.
const rope88=(()=>{
 // height of the surface (0..1), which strand it is, place across that strand, which side it comes from. A: angle round the rope, s: way along it counted in crossings
 const PLAIT={1:`vec4 lobe(float A,float s,float e){float x=cos(A),v=s-.86*(1.-x),k=floor(v),a=(v-k)*2.-1.,h=sqrt(max(0.,1.-a*a*.97))*smoothstep(-.60,-.05,x)*(.70+.30*cos((x-.22)*1.75)),w=s+.5-.86*(1.+x),j=floor(w),b=(w-j)*2.-1.,g=sqrt(max(0.,1.-b*b*.97))*smoothstep(-.60,-.05,-x)*(.70+.30*cos((-x-.22)*1.75));return h>g?vec4(h,mod(2.*k+1.,3.),a,1.):vec4(g,mod(2.*j,3.),b,-1.);}`,
  2:`vec4 lobe(float A,float s,float e){float v=A*.3183099+s*.5+.10*sin(s*2.1+e*40.),k=floor(v),a=(v-k)*2.-1.;return vec4(pow(max(0.,1.-a*a*.985),.42)*(.86+.14*sin(s*1.7+e*60.)),mod(k,2.),a,1.);}`,
  3:`vec4 lobe(float A,float s,float e){float v=A*.4774648+s*.34+.25*sin(s*1.3+e*40.),k=floor(v),a=(v-k)*2.-1.,b=n75r(vec3(cos(A)*1.1+e*37.,sin(A)*1.1,s*1.25+e*91.));return vec4(clamp(pow(max(0.,1.-a*a*.96),.5)*.42+b*.72,0.,1.),mod(k,3.),a,1.);}`};
 const NOISE=`float h75r(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n75r(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h75r(i),h75r(i+vec3(1,0,0)),f.x),mix(h75r(i+vec3(0,1,0)),h75r(i+vec3(1,1,0)),f.x),f.y),mix(mix(h75r(i+vec3(0,0,1)),h75r(i+vec3(1,0,1)),f.x),mix(h75r(i+vec3(0,1,1)),h75r(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
 const VS=(K,o)=>NOISE+PLAIT[o.rope]+`
attribute vec4 st;uniform highp sampler2D rope;uniform highp sampler2D kind;uniform vec4 hq;varying vec3 P,N0,T0,O;varying vec4 q0,q1;varying vec2 q2;
vec3 at(float i,float k){return texelFetch(rope,ivec2(int(clamp(k,0.,${K-1}.)),int(i)),0).xyz;}
vec3 turn(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
void main(){float i=st.x,t=st.y,s=t*${K-1}.,k=min(floor(s),${K-2}.),f=s-k;vec3 a=at(i,k-1.),b=at(i,k),c=at(i,k+1.),d=at(i,k+2.);if(k<.5)a=b*2.-c;if(k>${K-2.5})d=c*2.-b;
 vec3 p=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f),D=.5*((c-a)+2.*(2.*a-5.*b+4.*c-d)*f+3.*(3.*b-a-3.*c+d)*f*f)*${K-1}.;
 vec4 w=texelFetch(kind,ivec2(0,int(i)),0),h=texelFetch(kind,ivec2(1,int(i)),0),o=texelFetch(kind,ivec2(2,int(i)),0);
 vec3 T=normalize(D),ou=turn(hq,o.xyz),B=normalize(cross(T,ou+vec3(.001,.0,.002))),M=cross(B,T);
 // w: half width, half depth, place of a gold cuff (0 none), crossings. h: start of the pattern, how thin the end gets, tone, seed
 float A=st.z*6.2832,sp=t*w.w+h.x,H=lobe(A,sp,h.w).x,cu=w.z>.01?1.-smoothstep(.0085,.0100,abs(t-w.z)*length(D)):0.;
 float R=(${(1-.55*(o.bulge??.30)).toFixed(3)}+${(o.bulge??.30).toFixed(3)}*H)*mix(1.,h.y,smoothstep(.62,1.,t))*smoothstep(-.03,.045,t);R*=sqrt(max(0.,1.-pow(max(0.,(t-.968)/.032),2.)));R=mix(R,1.16,cu);
 vec3 r=B*(cos(A)*w.x)+M*(sin(A)*w.y);N0=normalize(B*(cos(A)*w.y)+M*(sin(A)*w.x));T0=T;P=p+r*R;O=P;q0=vec4(t,A,h.z,h.w);q1=vec4(length(D),w.x,cu,o.w);q2=vec2(sp,w.w);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
 const SURF=o=>` float t=q0.x,A=q0.y,tone=q0.z,seed=q0.w,len=q1.x,rw=q1.y,cuff=smoothstep(.4,.6,q1.z),deep=q1.w,s=q2.x;vec3 v=normalize(cameraPosition-P),N=normalize(N0),T=normalize(T0),B=cross(T,N);
 float dist=distance(cameraPosition,P),near=1.-smoothstep(1.4,5.2,dist);vec4 L=lobe(A,s,seed);float H=L.x,dA=(lobe(A+.07,s,seed).x-H)/.07,ds=(lobe(A,s+.05,seed).x-H)/.05*q2.y/len;
 float along=t*len,f1=n75(vec3(L.z*${o.rope===3?'3.2':'4.4'}+L.y*9.,along*46.+L.w*A,seed*90.)),f2=near>.01?n75(vec3(L.z*13.+L.y*17.,along*120.,seed*40.)):.5,f3=near>.01?n75(vec3(A*9.+s*2.,along*420.,seed*60.)):.5;f1=mix(.5,f1,.35+.65*near);f2=mix(.5,f2,near);f3=mix(.5,f3,near);
 // loose hairs: the outline is not a clean edge
 {float e=dot(N,v);if(near>.05&&cuff<.5&&e<${o.rope===1?'.16':'.30'}&&f3*.62+f2*.38>.30+e*${o.rope===1?'5.':'2.6'})discard;}
 float amp=${(o.bulge??.30).toFixed(3)}*${o.rope===3?'1.55':'1.75'};vec3 n=normalize(N-(B*clamp(dA*amp,-1.5,1.5)+T*clamp(ds*rw*amp,-1.6,1.6)-B*((f1-.5)*.55+(f2-.5)*${o.rope===1?'.62':'1.10'})*(.35+.65*near)-T*((f3-.5)*${o.rope===1?'.26':'1.05'})*near)*(1.-cuff));
 float ao=mix(.24,1.,smoothstep(.06,.70,H))*mix(.42,1.,deep)*mix(.50,1.,smoothstep(.0,.10,t)),ro=.52,metal=0.,skin=0.;
 ${o.rope===1?`// each of the three strands keeps its colour from the root to the end
 float ho=step(L.y+.5,tone),va=n75(vec3(floor(s-.86)+L.w*3.,seed*50.,L.y));vec3 C=mix(mix(hairA,hairB,f1),mix(hairC,hairD,f1*.75+.35*va),ho);C*=(.60+.80*f2)*(.78+.44*va);`
 :`// roots dark, ends in their own colour, with a ragged border
 float rag=n75(vec3(cos(A)*1.6+seed*20.,sin(A)*1.6,along*26.+seed*70.)),g=smoothstep(-.10,.10,t-tone+(rag-.5)*.30);vec3 C=mix(mix(hairA,hairB,smoothstep(.02,.45,t+(rag-.5)*.3)),mix(hairC,hairD,smoothstep(.0,.35,t-tone)*(.35+.65*rag)),g);C*=(.52+.96*mix(f1,f2,.5))*(.80+.40*rag);ro=.90;C*=.80+.40*n75(vec3(A*16.,along*240.,seed*33.));`}
 C*=mix(.42,1.,smoothstep(.08,.62,H));
 if(cuff>.01){float g=.5+.5*sin(A*14.),r2=.5+.5*sin(along*1500.);C=mix(C,vec3(.80,.43,.085)*(.80+.25*r2),cuff);ro=mix(ro,.24,cuff);metal=cuff;ao=mix(ao,1.,cuff);n=normalize(mix(n,normalize(N+T*(r2-.5)*.5),cuff));}
 vec3 dir=normalize(T-B*L.w*${o.rope===1?'.75':'.35'}),Ta=normalize(dir+n*(-.08+(f1-.5)*.30)),Tb=normalize(dir+n*(.14+(f2-.5)*.36));
 float nv=dot(n,v);if(nv<.02){n=normalize(n+v*(.02-nv));nv=.02;}`;
 const shader=(o,K)=>({vs:VS(K,o),surf:SURF(o),pre:NOISE+PLAIT[o.rope]});
 return{shader}
})();
