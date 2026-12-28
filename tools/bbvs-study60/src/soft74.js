// Study 74 • The out-of-focus background is gathered at half size: a quarter of the pixels, same look.
var soft74src=n=>`uniform sampler2D frame;uniform highp sampler2D depth;uniform vec2 px;uniform float focus,opening;varying vec2 v;
float distanceZ(vec2 uv){return (.047*220.)/(220.-texture2D(depth,uv).x*(220.-.047));}
void main(){
 float z=distanceZ(v),far=smoothstep(focus+.04,focus+.38,z),rad=max(opening*smoothstep(.025,.98,1.-(focus+.19)/z),opening*.4*(1.-far));
 vec3 c=texture2D(frame,v).rgb*1.6*far;float sum=1.6*far;vec2 r=vec2(1.,0.);
 for(int i=0;i<${n};i++){if(i>${n>>1}&&far<=0.)break;r=mat2(-.73737,.67549,-.67549,-.73737)*r;vec2 q=v+r*px*rad*.72*sqrt((float(i)+.5)/${n}.);vec3 h=texture2D(frame,q).rgb;
  float wt=(1.+min(dot(h,vec3(.2126,.7152,.0722))*.68,1.9))*smoothstep(focus+.04,focus+.38,distanceZ(q));c+=h*wt;sum+=wt;}
 float a=min(1.,sum*4.);gl_FragColor=vec4(c/max(sum,.0001)*a,a);}`;
