// ---- Study 63. Legwear: washed denim, cargos, track stripes, pressed slacks, moto leather and sport panels ----
const leg64=(()=>{
 // id: [style, cloth, accent]. 1 denim, 2 cargo, 3 track stripe, 4 slacks, 5 moto leather, 6 sport panel, 7 ripped denim. No cloth keeps the old colour.
 const cast={
  dachaman:[1,'3a5688','d9a34a'],unclu:[4,'a8926e','d8c49c'],jory:[6,'4c4e62','8a5cff'],uncridikolous:[1,'5273a6','e2b45c'],
  tonyt:[5,'201d22','5a5562'],ikemidas:[7,'2d4574','f08a2c'],jlimm:[1,'2b4272','d9a34a'],jkilla:[5,'1c1b20','8a8a98'],jbooth:[1,'2a4a80','c9964a'],
  baetresy:[7,'6f92c6','e8d4a8'],amtrak:[2,'5e4c34','2c2418'],bigd:[7,'434859','d06a80'],silence:[2,'414b58','1c2028'],aliciamonee:[6,'1f6b47','f0b52a'],
  malachi:[1,'2c4d88','4fa8ff'],tevin:[7,'3b5590','ff7a3c'],skinny:[6,'1c2340','d0244e'],ember:[2,'4a2b30','1f1216'],djbryan:[2,'46503c','1e231a'],
  nate:[4,'2a2a31','55555f'],chapis:[2,'553a60','2a1a32'],bfields:[1,'33507f','c9964a'],djcommando:[3,'','f2b428'],beezy:[2,'7c6b48','3a3020'],
  ti:[7,'41669f','e8c98a'],jay:[1,'4a4d59','8a8d99'],arnold:[3,'','20305c'],capone:[1,'31558c','cfd8ea'],dna:[4,'553f2a','8a6a48'],
  ejswavv:[1,'353944','4fae5a'],heath:[2,'5d4833','2a2016'],jbiii:[2,'5c593d','2b2a1c'],jilla:[7,'6c8cbd','e8e4da'],mrchampman:[6,'3d434c','2fae74'],
  otbkb:[2,'3b3c35','191a16'],omenblack:[6,'201d20','b01c2c'],oxmccoy:[7,'3f424d','8a5cc0'],souljagp:[7,'38548a','d9a34a']
 };
 const lin=h=>[0,2,4].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
 const head='uniform float leg64;uniform vec3 cloth64,trim64;uniform float dye64;float n64(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);\n#define h64(q) fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453)\n return mix(mix(h64(i),h64(i+vec2(1.,0.)),f.x),mix(h64(i+vec2(0.,1.)),h64(i+vec2(1.,1.)),f.x),f.y);}\n';
 const code=`
 if(leg64>.5&&(k61==2||k61==4)&&(abs(m.y-3.)<.3||abs(m.y-4.)<.3&&rest.y<1.04)){
  float mx=max(C61.r,max(C61.g,C61.b)),lm=dot(C61,vec3(.33)),old=dye64>.5?1.-smoothstep(.13,.22,mx):1.;
  if(old>.01){
   bool leg=abs(m.y-3.)<.3;float y=rest.y,sg=armFrame.w<0.?-1.:1.,ox=leg?armFrame.x*sg:abs(rest.x)-.10,a=atan(armFrame.z,ox);if(!leg)a=atan(rest.z,ox+.04);
   float px=clamp(fwidth(rest.y)+fwidth(rest.x)+fwidth(rest.z),.0008,.02),s=a*.105;
   #define L64(d,w) (1.-smoothstep((w)-px*.5,(w)+px*.6,abs(d)))
   vec3 b=dye64>.5?cloth64*mix(.80,1.10,smoothstep(.006,.045,lm)):C61;float fr=max(0.,sin(a));
   if(leg64<1.5||leg64>6.5){
    // Denim: washed thighs and knees, whiskers at the hip, contrast stitching and a turned cuff.
    float w=.55*exp(-pow((y-.80)/.13,2.))*smoothstep(.35,.9,fr)+.50*exp(-pow((y-.53)/.075,2.))*smoothstep(.3,.9,fr)+.32*exp(-pow((y-.88)/.12,2.))*smoothstep(.4,.95,-sin(a));
    b=mix(b,vec3(dot(b,vec3(.3,.5,.2))),.16)*.80;w*=.75+.5*n64(vec2(s*60.,y*16.));w+=.10*(n64(vec2(s*34.,y*11.))-.5);
    b=mix(b,b*1.75+vec3(.030,.040,.060),clamp(w,0.,.85));
    float q=y-.93+s*.55;b=mix(b,b*1.5+.02,.5*L64(q,.004)*smoothstep(.5,.9,fr));q=y-.90+s*.75;b=mix(b,b*1.5+.02,.45*L64(q,.0035)*smoothstep(.5,.9,fr));
    if(leg){b=mix(b,b*.45,L64(s,.0022));float st=step(.35,fract(y*70.));b=mix(b,trim64*.75,.8*max(L64(s-.007,.0013),L64(s+.007,.0013))*st*(1.-smoothstep(.004,.009,px)));}
    if(leg&&y<.128){b=mix(b,b*1.6+vec3(.05,.06,.075),.85);b*=1.-.55*L64(y-.126,.003);}
    if(leg64>6.5&&leg){
     // Rips: pale threads pulled across a dark opening.
     float side=rest.x>0.?1.:-1.;vec2 c1=side>0.?vec2(.165,.545):vec2(.150,.735),c2=side>0.?vec2(.175,.790):vec2(.170,.420);
     float rr=9.;vec2 d=vec2(s-c1.x,y-c1.y)/vec2(.050,.024);rr=length(d)+.35*(n64(vec2(s*130.,y*110.))-.5);d=vec2(s-c2.x,y-c2.y)/vec2(.036,.014);rr=min(rr,length(d)+.35*(n64(vec2(s*130.+7.,y*110.))-.5));
     float in_=1.-smoothstep(.86,.98,rr),rim=(1.-smoothstep(1.05,1.35,rr))*(1.-in_);
     float th=smoothstep(.30,.62,.5+.5*sin(y*620.+3.*n64(vec2(s*50.,y*60.))));vec3 pale=mix(b*2.+.10,vec3(.62,.66,.74),.55);
     b=mix(b,pale,rim*.75);b=mix(b,mix(b*.18,pale,th*.85),in_);
    }
   }else if(leg64<2.5){
    // Cargo: flapped thigh pocket, knee darts and a taped hem.
    if(leg){
     vec2 d=abs(vec2(s-.040,y-.665))-vec2(.066,.068);float r=max(d.x,d.y);
     float inP=1.-step(0.,r);b=mix(b,b*1.16+.004,inP);b=mix(b,trim64*.6,.9*L64(r,.0030));
     b=mix(b,trim64*.6,.85*inP*L64(y-.703,.0026));b=mix(b,trim64*.6,.55*inP*L64(s-.040,.0020)*step(y,.703));
     if(r<0.&&length(vec2(s-.040,y-.715))<.0075)b=b*2.2+.08;
     b=mix(b,b*.45,.8*max(L64(y-.592-.10*abs(s-.165),.0024),L64(y-.468+.10*abs(s-.165),.0024))*smoothstep(.45,.75,fr));
     b=mix(b,b*.80,(1.-step(.592+.10*abs(s-.165),y))*step(.468-.10*abs(s-.165),y)*smoothstep(.45,.70,fr));
     b=mix(b,b*.5,L64(s-.012,.0018)*(1.-inP)*.8);if(y<.115){b*=.80;b=mix(b,trim64*.6,L64(y-.113,.0026));}
    }
   }else if(leg64<3.5){
    if(leg){float t1=L64(s-.017,.0085),t2=L64(s+.017,.0085);b=mix(b,trim64,max(t1,t2));}
   }else if(leg64<4.5){
    // Slacks: pressed crease with a lit side, slant pocket.
    if(leg){float e=s-.165;b=mix(b,b*1.55+.012,.75*L64(e-.0045,.0032));b=mix(b,b*.50,.85*L64(e,.0020));b=mix(b,b*.55,.7*L64(s,.0018));
     b=mix(b,trim64,.30*L64(fract(s*24.)/24.-.02,.0008)*(1.-smoothstep(.003,.006,px)));if(y<.11)b=mix(b,b*.5,L64(y-.108,.0024));}
    else b=mix(b,b*.45,.8*L64(y-.985+1.1*(abs(rest.x)-.115),.0024)*step(0.,rest.z));
   }else if(leg64<5.5){
    // Moto leather: ribbed knee, zip and hard shine.
    if(leg){float k=smoothstep(.42,.60,fr)*step(.445,y)*(1.-step(.625,y)),rb=.5+.5*sin(y*330.);b=mix(b,b*mix(.45,2.1,smoothstep(.35,.75,rb))+.006*rb,k);b=mix(b,b*.35,L64(max(abs(y-.535)-.092,.56-fr),.0030)*step(.35,fr));
     b=mix(b,trim64,.75*L64(s,.0022)*step(.45,fract(y*95.)));float g=smoothstep(.80,.97,sin(a-.35))*smoothstep(.30,.60,n64(vec2(s*22.,y*7.)))*(1.-k);b+=vec3(.060,.060,.072)*g;}
   }else{
    // Sport: coloured outer panel with piping and a knee wedge.
    if(leg){float w=.030+.020*smoothstep(.75,.35,y),pn=1.-smoothstep(w-px*.5,w+px*.5,abs(s));b=mix(b,b*.62,pn);b=mix(b,trim64,.95*L64(abs(s)-w,.0036));
     float kd=y-.500-.55*abs(s-.165);b=mix(b,trim64,.9*L64(kd,.0040)*smoothstep(.45,.62,fr)*step(abs(s-.165),.085));if(y<.105)b=mix(b,trim64*.8,step(.092,y));}
   }
   C61=mix(C61,b,old);
  }
 }
`;
 function apply(t){
  const o=cast[t.profile.id],m=t.paint,at='{int k61=int(m.x+.5);';if(!o||!m||!m.fragmentShader.includes(at))return;
  m.uniforms.leg64={value:o[0]};m.uniforms.dye64={value:o[1]?1:0};m.uniforms.cloth64={value:new It.Vector3(...lin(o[1]||'808080'))};m.uniforms.trim64={value:new It.Vector3(...lin(o[2]))};
  m.fragmentShader=m.fragmentShader.replace('void main(){',head+'void main(){').replace(at,at+code);m.needsUpdate=true;
 }
 return {apply,cast,head,code};
})();
