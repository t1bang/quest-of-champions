const FS73=`
varying vec4 m73,tint,rest;varying vec3 P,N;vec4 armFrame,m;flat varying float side73,code73,tag73;
uniform vec3 state,a,b,ac,bc,affinity;uniform mat4 skull;uniform float matte,grime67,polish;uniform vec4 rimCue;
uniform sampler2D print61,brushwork,back73,front73;uniform vec4 bbox73,fbox73;uniform float ftag73;uniform float person;uniform vec4 box61;uniform float camo61;
float cut(float e,float x){float w=clamp(fwidth(x)*.6,.0015,.12);return smoothstep(e-w,e+w,x);}
float h73(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n73(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h73(i),h73(i+vec3(1,0,0)),f.x),mix(h73(i+vec3(0,1,0)),h73(i+vec3(1,1,0)),f.x),f.y),mix(mix(h73(i+vec3(0,0,1)),h73(i+vec3(1,0,1)),f.x),mix(h73(i+vec3(0,1,1)),h73(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 spill(vec3 pt,vec3 rgb,vec3 n){vec3 d=pt-P;return rgb*(.09+.81*cut(.18,dot(n,normalize(d))))/(1.+3.*dot(d,d));}
/*PATTERN*/
void main(){
 // where on its own limb this point sits. the limb is fixed per triangle, so patterns never smear across a joint
 {float s=code73<0.?-1.:1.,k=abs(code73);armFrame=vec4(rest.xyz-(k<1.5?vec3(s*ARMX,1.579,0.):k<2.5?vec3(s*HIPX,1.02,0.):vec3(0.,1.358,0.)),code73);}
 m=vec4(m73.x,tag73,m73.zw);int kind=int(m.x+.5);vec3 C=tint.rgb;float ao=tint.a,cr=clamp(m.w,-1.,1.),tag=m.y;
 vec3 eye=normalize(cameraPosition-P);float inJ=1.;
 vec3 n=normalize(N);bool in73=side73>.5&&(kind==2||kind==4||kind==8);   // the inside of the cloth
 // the blend between two poses can point a fold the wrong way: the shape on screen has the last word
 float flatf=0.;if(in73)n=-n;if(kind<3||kind==4||kind==8){vec3 gn=cross(dFdx(P),dFdy(P));float gl=length(gn);if(gl>1e-12){gn/=gl;flatf=dot(eye,gn);n=normalize(n+gn*max(0.,.50-dot(n,gn))*2.2);}}float back=dot(eye,n);
 /*DYE*/
 if(!in73&&box61.z>0.&&(kind==2||kind==8)&&abs(tag-PRTAG)<.3&&rest.z>.02){vec2 q=(rest.xy-box61.xy)/box61.zw*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 s=texture2D(print61,q);C=C*(1.-s.a)+pow(max(s.rgb/max(s.a,.01),vec3(.002)),vec3(2.2))*s.a*1.28;}}
 if(!in73&&fbox73.z>0.&&(kind==2||kind==4||kind==8)&&abs(tag-ftag73)<.3&&rest.z>.02){vec2 q=(rest.xy-fbox73.xy)/fbox73.zw*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 s=texture2D(front73,q,-.8);C=mix(C,pow(max(s.rgb,vec3(.002)),vec3(2.2)),s.a);}}
 if(!in73&&bbox73.z>0.&&(kind==2||kind==4||kind==8)&&abs(tag-1.)<.3&&rest.z<-.02){vec2 q=vec2(bbox73.x-rest.x,rest.y-bbox73.y)/bbox73.zw*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 s=texture2D(back73,q,-.8);C=mix(C,pow(max(s.rgb,vec3(.002)),vec3(2.2)),s.a);}}
 if(in73){C*=vec3(.50,.44,.54);ao*=.72;cr=0.;}if(back<0.)n-=1.02*back*eye;n=normalize(n);
 vec3 vn=normalize(mat3(viewMatrix)*n),sun=normalize(vec3(-.69,.85,.50));float key=dot(sun,vn),facing=clamp(dot(eye,n),0.,1.);
 float br=max(C.r,max(C.g,C.b)),lum=dot(C,vec3(.3,.55,.15));bool skin=kind==1,gold=kind==3,hide=kind==4,steel=kind==5||kind==10,knit=kind==8,cloth=kind==2||knit||hide;bool cream=lum>.42;
 float occ=1.-ao,px=fwidth(rest.x)+fwidth(rest.y)+fwidth(rest.z),near=1.-smoothstep(.006,.016,px);
 float ember=state.y;
 // light: form first, then folds and contact
 float lift=key-.62*smoothstep(.16,.78,occ)-(skin?.16:.42)*max(cr,0.)+(skin?.05:.20)*max(-cr,0.);
 vec3 h=mat3(viewMatrix)*(skull[3].xyz-P);float behind=dot(h,sun);vec3 rad=h-sun*behind;
 float chin=cut(.119,h.y)*(1.-cut(.50,h.y))*cut(.13,behind)*(1.-cut(.172,length(rad*vec3(.95,1.,1.13))));
 float line=.17,hi=.80;vec3 shade=C*vec3(.34,.21,.40),base=C,light=C*1.42,deep;
 if(skin){line=.10;hi=.765;shade=C*vec3(.47,.255,.275)+vec3(.010,.003,.005);base=C*vec3(1.16,1.10,1.05);light=C*vec3(1.62,1.72,1.66)+vec3(.085,.050,.028);}
 else if(cream){line=.09;hi=.72;shade=C*vec3(.60,.50,.70);light=C*1.20+.02;chin*=.8;}
 else if(br<.10){line=.15;hi=.70;shade=C*vec3(.24,.18,.34);base=C*1.12+vec3(.0030,.0026,.0042);light=C*vec3(2.3,2.2,2.35)+vec3(.020,.019,.024);}
 else if(C.r>.22&&C.r>C.g*3.&&C.r>C.b*2.2){line=.17;hi=.74;shade=C*vec3(.42,.12,.60)+vec3(.012,.002,.012);light=C+vec3(.19,.066,.046);}
 if(skin&&abs(abs(armFrame.w)-1.)<.1){float u=.5+atan(armFrame.z,armFrame.x*armFrame.w)/6.283185,v=1.-(.08-armFrame.y)/.768;vec3 mk=texture2D(brushwork,vec2(u,v)).rgb*(person>.5?1.:.69);vec3 k=1.-vec3(.80,.78,.60)*mk.r*INKED;base*=k;light*=k;shade*=mix(vec3(1.),k,.7);}
 float day=cut(line,lift);vec3 c=mix(shade,base,day);float hot=cut(hi,lift);c=mix(c,light,hot);c=mix(c,shade,chin*day);
 deep=shade*vec3(.46,.34,.62);float pit=cut(.60,occ+.30*max(cr,0.));c=mix(c,deep,(skin?.82:cream?.30:cloth?.52:.82)*pit);
 // hatching along the edge of the shadow, the way the portraits are inked
 if((skin||cloth)&&near>.01){vec3 g=skin?vec3(.55,.80,.25):vec3(.62,-.70,.36);float s=dot(rest.xyz,g)*(skin?1150.:980.),w=fwidth(s);float band=smoothstep(line-.015,line+.005,lift)*(1.-smoothstep(line+.03,line+.15,lift));float ln=1.-smoothstep(.36-w*.3,.36+w*.3,abs(fract(s/6.2832)-.5)*2.*1.0);c=mix(c,mix(shade,base,.18),band*ln*near*(1.-smoothstep(1.2,2.6,w))*(skin?.62:.50)*(1.-chin));}
 vec3 pen=vec3(.004,.002,.008);
 if(cloth){float fc=smoothstep(.10,.34,facing),v=cut(.50,cr)*fc;c=mix(c,min(c,shade),v*.92*mix(.55,1.,near));float k9=cut(.90,cr)*fc;c=mix(c,cream?shade*.70:mix(pen,shade*.30,.45),k9*.72*near);float r=cut(.50,-cr)*day*(1.-chin);c=mix(c,light,r*.55);
  // seams and hems: two rows of thread just inside every open edge
  float e=rest.w;float t1=1.-smoothstep(.0009,.0009+px*.7,abs(e-.0145)),t2=1.-smoothstep(.0009,.0009+px*.7,abs(e-.0185));if(tag<4.5&&e<.05&&!in73){c=mix(c,c*.42,(t1+.7*t2)*near);c=mix(c,c*.35,(1.-smoothstep(.0016,.0016+px,e))*near);}
  // zip teeth along the open front
  if(ZIP73>.5&&!in73&&tag<1.5&&rest.z>0.&&abs(rest.x)<.17&&rest.y<1.56&&rest.y>1.03&&e<.0105){float tt=abs(fract(rest.y/.0082)-.5);c=mix(c,vec3(.010,.009,.012),near);c=mix(c,vec3(.62,.63,.70)*(.35+.75*day),step(.17,tt)*step(.002,e)*step(e,.0085)*mix(.45,1.,near));}
 }else if(skin){float v=cut(.62,cr)*smoothstep(.16,.40,facing);c=mix(c,C*vec3(.20,.07,.075),v*.62*near);
  // skin catches the light: one clean plane on the crown of each muscle
  vec3 hv=normalize(sun+vec3(0.,0.,1.));float gl=dot(vn,hv);float sp=cut(.955,gl+.02*max(-cr,0.))*day*(1.-chin);c=mix(c,C*vec3(1.75,1.85,1.80)+vec3(.20,.135,.085),sp*.80);}
 if(hide){float wv=.010*sin(rest.y*61.+rest.x*23.),g1=dot(vn,normalize(vec3(-.32,.58,.75)))+wv,g2=dot(vn,normalize(vec3(.55,.42,.72)))+wv;vec3 hc=mix(vec3(.150,.145,.160),C*1.1+vec3(.045,.042,.045),smoothstep(.02,.10,br));c+=hc*(.16*cut(.72,g1)*day*(1.-smoothstep(.03,.09,br))+cut(.965,g1)*(1.-pit)*day+.34*cut(.950,g2)*(1.-pit));}
 if(knit&&near>.01){float s=sin(rest.x*900.)*.5+.5;c*=1.-.10*near*smoothstep(.55,.9,s)*(1.-smoothstep(.003,.006,px));}
 if(steel){vec3 r=reflect(-normalize(mat3(viewMatrix)*eye),vn);float bd=dot(r,normalize(vec3(-.39,.95,.15)));float sh=cut(.09,bd)*(1.-cut(.31,bd))+.56*(1.-cut(.035,abs(bd-.4)));c=mix(C*vec3(.31,.25,.45),C*1.26+vec3(.07,.09,.11),cut(.12,key));c=mix(c,vec3(1.18,1.26,1.42),max(sh,cut(.80,key))*.85);}
 if(gold){c=mix(vec3(.49,.094,.012),C,cut(.018,key));c=mix(c,vec3(1.37,.67,.075),cut(.51,key));float gm=dot(vn,normalize(vec3(-.47,.55,.7)));c=mix(c,vec3(1.47,1.18,.68),cut(.80,gm));vec3 r=reflect(-normalize(mat3(viewMatrix)*eye),vn);float bd=dot(r,vec3(-.23,.95,.19));c=mix(c,vec3(.30,.044,.016),(1.-cut(-.43,bd))*.53);c=mix(c,vec3(1.,.79,.356),(1.-cut(.048,abs(bd+.218)))*.7);c+=ember*vec3(.31,.125,.012);}
 // rim from the far side, then the ink contour
 float rim=cut(.44,dot(vn,normalize(vec3(.95,.39,-.26))))*(1.-cut(skin?.40:.36,facing))*(1.-.8*smoothstep(.3,.7,occ))*(1.-.85*smoothstep(.62,.86,flatf));
 vec3 bounce=skin?C*1.5+vec3(.34,.15,.06):cream?vec3(1.04,.92,.72):mix(C*1.3+vec3(.20,.17,.28),affinity,.25);c=mix(c,bounce,rim*(gold||steel?.35:.86));
 float edge=(1.-cut(gold?.08:.135,facing))*(1.-smoothstep(.34,.52,flatf));if(skin&&abs(armFrame.w)>2.5)edge*=1.-smoothstep(1.592,1.625,rest.y);c=mix(c,pen,edge*(gold?.35:.88));
 float hold=smoothstep(.009,.093,max(c.r,max(c.g,c.b)));vec3 lights=min(vec3(1.65),spill(a,ac,n)+spill(b,bc,n))*(c+.08);c+=hold*(lights*.62+ember*affinity*(.068+.65*(1.-cut(.34,facing))));
 if(rimCue.x+rimCue.y>.0001){float eb=1.-smoothstep(.23,.49,facing),ns=smoothstep(-.16,.086,rest.x*rimCue.z),belt=1.-smoothstep(.19,.58,abs(rest.y-(1.45+.281*rimCue.w))),pl=smoothstep(.35,.48,dot(vn,vec3(-.65,.37,.59)));c+=(vec3(1.,.43,.115)*rimCue.x+(.52*affinity+vec3(.30,.67,.97))*rimCue.y)*max(eb,.22*pl)*(.33+.67*ns)*(.35+.65*belt)*hold*.89;}
 if(grime67>.02&&!gold){float g=.55*n73(rest.xyz*vec3(17.,12.,17.))+.45*n73(rest.xyz*39.+4.),low=1.-smoothstep(.2,1.3,rest.y),t=.83-grime67*(.23+.09*low);float sm=smoothstep(t-.012,t+.012,g);c=mix(c,c*vec3(.42,.34,.30)+vec3(.012,.008,.005),sm*.72);}
 c=mix(c,vec3(.79,.89,1.1),state.x*.28*.48*hold);c=mix(c,vec3(dot(c,vec3(.213,.715,.072))),matte*.072);
 gl_FragColor=vec4(c,1.-matte*.875);
 #include <colorspace_fragment>
}`;
