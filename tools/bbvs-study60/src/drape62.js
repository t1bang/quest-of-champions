// ---- Study 62. Drawn cloth folds, neutral blacks and true reds, in the same inked style as the portraits ----
const drape62=(()=>{
 const head=`
uniform float seed62,red64;
float lit62=0.;bool red62=false;
// A fold drawn as a tapered wedge from a (thick) to b (point), with a lit edge above it.
vec2 wedge62(vec2 p,vec2 a,vec2 b,float w,float bow){
 vec2 d=b-a;float L=length(d);d/=L;float t=dot(p-a,d)/L;if(t<-.05||t>1.05)return vec2(0.);
 float s=dot(p-a,vec2(-d.y,d.x))-bow*4.*t*(1.-t);float k=w*pow(max(0.,1.-t),.75)*smoothstep(-.04,.10,t);
 float f=clamp(fwidth(p.x)+fwidth(p.y),.0004,.02);
 return vec2(1.-smoothstep(k-f*.6,k+f*.6,abs(s)),(1.-smoothstep(k*.55-f*.5,k*.55+f*.6,abs(s-k*1.9-.0012)))*step(.0009,k));
}
// A fold that wraps round a limb. h runs down the limb, a is the angle about it.
vec2 cuff62(float h,float a,float at,float amp,float ph,float w,float face){
 float win=smoothstep(.0,.9,cos(a-face));float s=h-at-amp*sin(a-ph),k=w*win;float f=clamp(fwidth(h)*1.2,.0004,.02);
 return vec2(1.-smoothstep(k-f*.6,k+f*.6,abs(s)),(1.-smoothstep(k*.5-f*.5,k*.5+f*.6,abs(s+k*1.8+.0012)))*step(.0012,k));
}
`;
 const code=`
 if(polish>.5&&!skin&&(kind==2||kind==4||kind==8)){
  // Black cloth in the portraits is warm black, not navy. Reds stay red in the light.
  float mx=max(c.r,max(c.g,c.b));
  if(br<.05&&!(C.b>.018&&C.b>2.*C.r)){float g=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(g)*vec3(1.10,1.,1.02),.72*(1.-smoothstep(.10,.20,mx)));}
  red62=red64>.5&&C.r>.13&&C.r>3.*C.g&&C.r>6.*C.b;
  vec2 f=vec2(0.);float sg=rest.x<0.?-1.:1.,bk=rest.z<0.?1.:0.,sd=seed62;
  if((m.y>.5&&m.y<1.6)||abs(m.y-5.)<.3){
   vec2 p=vec2(abs(rest.x)+.010*sg*sin(sd*3.),rest.y-1.358+.012*sg*cos(sd*5.)+.02*bk);
   f=max(f,wedge62(p,vec2(.190,.128),vec2(.070,.052),.0125,.010));
   f=max(f,wedge62(p,vec2(.192,.090),vec2(.105,-.020),.0110,.008));
   f=max(f,wedge62(p,vec2(.186,.172),vec2(.108,.150),.0080,-.006));
   f=max(f,wedge62(p,vec2(.205,-.050),vec2(.055,-.098),.0125,-.008));
   f=max(f,wedge62(p,vec2(.205,-.112),vec2(.085,-.146),.0110,.007));
   f=max(f,wedge62(p,vec2(.205,-.190),vec2(.040,-.166),.0100,-.007));
   f=max(f,wedge62(p,vec2(.015,-.225),vec2(.130,-.285),.0085,.007));
   f=max(f,wedge62(p,vec2(.070,.292),vec2(.150,.205),.0080,.008));
   f=max(f,wedge62(p,vec2(.205,-.245),vec2(.120,-.300),.0095,.004));
  }else if(abs(abs(armFrame.w)-1.)<.1){
   float h=-armFrame.y,a=atan(armFrame.z,armFrame.x*armFrame.w),q=sg*.8+sd;
   f=max(f,cuff62(h,a,.070,.030,q,.0085,.6));f=max(f,cuff62(h,a,.128,.034,q+1.4,.0095,2.2));f=max(f,cuff62(h,a,.192,.028,q+2.7,.0085,-1.1));
   f=max(f,cuff62(h,a,.262,.024,q+.6,.0085,1.4));f=max(f,cuff62(h,a,.322,.018,2.2,.0110,-1.3));f=max(f,cuff62(h,a,.358,.014,3.1,.0115,-1.5));f=max(f,cuff62(h,a,.395,.018,4.2,.0095,-1.0));
   f=max(f,cuff62(h,a,.470,.030,q+1.1,.0085,1.7));f=max(f,cuff62(h,a,.545,.024,q+2.4,.0080,-.5));f=max(f,cuff62(h,a,.598,.012,q+3.6,.0090,1.2));f=max(f,cuff62(h,a,.626,.010,q+4.4,.0085,-1.9));
  }else if(abs(m.y-3.)<.3){
   float h=rest.y,a=atan(rest.z,(abs(rest.x)-.118)*sg),q=sg*.9+sd*1.7;
   vec2 p=vec2(abs(rest.x),h);if(rest.z>0.){f=max(f,wedge62(p,vec2(.030,.955),vec2(.165,.900),.0125,.010));f=max(f,wedge62(p,vec2(.028,.905),vec2(.140,.810),.0110,.012));}
   f=max(f,cuff62(h,a,.840,.062,q,.0095,2.6));f=max(f,cuff62(h,a,.700,.070,q+1.6,.0100,1.0));
   f=max(f,cuff62(h,a,.566,.040,.6,.0120,1.5));f=max(f,cuff62(h,a,.518,.034,2.4,.0115,.9));
   f=max(f,cuff62(h,a,.385,.066,q+.7,.0095,.4));f=max(f,cuff62(h,a,.250,.052,q+2.6,.0095,2.2));f=max(f,cuff62(h,a,.140,.026,q+4.,.0105,-.8));f=max(f,cuff62(h,a,.108,.020,q+5.2,.0100,1.6));
  }
  float vis=smoothstep(.10,.34,facing);f*=vis;
  float away=smoothstep(.0045,.0130,fwidth(rest.y)+fwidth(rest.x));f*=vec2(1.-.35*away,1.-.70*away);
  vec3 dk=kind==4?c*vec3(.26,.22,.26):cream?c*vec3(.60,.53,.68):br<.07?c*.26:c*vec3(.42,.33,.46);
  float lamp=.35+.65*cut(.02,key);
  lit62=f.y;vec3 lt=kind==4&&camo61>.5?c*1.22+.012:kind==4?c*1.5+vec3(.150,.146,.160)*lamp:cream?c*1.10+.05:br<.07?c*1.5+vec3(.044,.041,.043)*lamp:c*1.42+vec3(.035,.030,.030)*lamp;
  c=mix(c,lt,f.y*(kind==4?.92:.80));c=mix(c,dk,f.x*(cream?.80:.86));
 }
`;
 function apply(t){
  const m=t.paint,at='float hold=smoothstep(.009,.093,max(c.r,max(c.g,c.b)));',start='void main(){';if(!m||!m.fragmentShader.includes(at))return;
  let h=0;for(const x of t.profile.id)h=(h*31+x.charCodeAt(0))%997;m.uniforms.seed62={value:h/997*6.283};m.uniforms.red64={value:t.profile.id==='ikemidas'?0:1};
  let s=m.fragmentShader;s=s.replace(start,head+start).replace(at,code+at)
   .replace('light=C*vec3(2.,2.23,2.26);','light=C*vec3(2.35,2.25,2.28);')
   .replace('c+=vec3(.041,.040,.068)*cut(.76,gloss)+vec3(.082,.085,.128)*streak;','c+=vec3(.014,.013,.015)*cut(.70,gloss)+vec3(.030,.029,.032)*streak;')
   .replace('c+=vec3(.006,.008,.018)*visible','c+=vec3(.010,.009,.011)*visible')
   .replace('c+=sky*(.034*flank+.22*rimLight);','c+=mix(vec3(.50,.52,.60),sky,.35)*(.024*flank+.22*rimLight)*(1.-seat64);')
   .replace('bool ruby=','float seat64=(1.-smoothstep(.045,.095,abs(rest.x)))*smoothstep(.84,.88,rest.y)*(1.-smoothstep(1.03,1.06,rest.y))*step(1.5,m.x);\n bool ruby=red64>.5&&');
  // The scene lights add white. Hold saturated reds so jackets do not go pink.
  s=s.replace('float hitWash=state.x*.28;','c=mix(c,min(c,C*.55+.004),seat64*(1.-smoothstep(.12,.5,facing)));if(red62){float v=.075+.42*lit62;c.r*=1.06;c.g=min(c.g,c.r*v);c.b=min(c.b,c.r*(v+.03));}\n float hitWash=state.x*.28;');
  m.fragmentShader=s;m.needsUpdate=true;
 }
 return {apply};
})();
