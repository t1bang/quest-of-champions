// ---- Study 61. Drawn shirt art, camouflage and face marks. Original artwork, painted once to a small canvas ----
const print61=(()=>{
 const art={
  arnold:[0,1.385,.150,.150,(c)=>{ // plain player number, outlined
   c.textAlign='center';c.lineJoin='miter';c.miterLimit=3;c.font='900 330px Impact,"Arial Black",sans-serif';c.save();c.translate(256,390);c.scale(1.12,1);c.lineWidth=52;c.strokeStyle='#f3eee2';c.strokeText('10',0,0);c.lineWidth=30;c.strokeStyle='#c4141c';c.strokeText('10',0,0);c.fillStyle='#f3eee2';c.fillText('10',0,0);c.restore()}],
  skinny:[0,1.395,.125,.125,(c)=>{ // star roundel
   c.fillStyle='#e3186a';c.beginPath();c.arc(256,256,246,0,7);c.fill();c.fillStyle='#120d18';c.beginPath();c.arc(256,256,206,0,7);c.fill();c.fillStyle='#2347b8';c.beginPath();c.arc(256,256,194,0,7);c.fill();
   c.fillStyle='#16307f';for(let i=0;i<9;i++){c.beginPath();c.moveTo(90+i*42,430-i*8);c.lineTo(150+i*42,300-i*6);c.lineTo(110+i*42,440-i*8);c.fill()}
   const st=(r,q)=>{c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,R=i%2?r*.40:r;c.lineTo(256+R*Math.cos(a),262+R*Math.sin(a))}c.closePath();c.fillStyle=q;c.fill()};st(198,'#120d18');st(182,'#f6f4ff');c.fillStyle='#b9c3ee';c.beginPath();c.moveTo(256,262);c.lineTo(256,80);c.lineTo(299,203);c.moveTo(256,262);c.lineTo(429,206);c.lineTo(325,284);c.moveTo(256,262);c.lineTo(363,409);c.lineTo(256,335);c.fill()}],
  felixjones:[.005,1.412,.128,.135,(c)=>{ // slanted title over a lifter, pink on black
   c.save();c.translate(256,120);c.transform(1,-.10,-.24,1,0,0);c.textAlign='center';c.lineJoin='round';
   for(const [t,y,s] of [['FELIX',-28,118],['JONES',66,118]]){c.font=`900 ${s}px Impact,"Arial Black",sans-serif`;c.lineWidth=16;c.strokeStyle='#2a0618';c.strokeText(t,0,y);c.fillStyle='#f0388f';c.fillText(t,0,y);c.fillStyle='#ff9ccb';c.save();c.beginPath();c.rect(-260,y-s*.74,520,s*.24);c.clip();c.fillText(t,0,y);c.restore()}
   c.restore();
   c.fillStyle='#e83388';c.beginPath();c.moveTo(40,262);for(let i=0;i<=16;i++)c.lineTo(40+i*27,250+(i%2?10:0));c.lineTo(472,470);c.lineTo(40,480);c.fill();
   c.fillStyle='#1b0610';c.beginPath();c.arc(256,330,32,0,7);c.fill();c.beginPath();c.moveTo(196,470);c.lineTo(206,392);c.quadraticCurveTo(256,362,306,392);c.lineTo(316,470);c.fill();
   c.lineWidth=30;c.lineCap='round';c.strokeStyle='#1b0610';for(const s of [-1,1]){c.beginPath();c.moveTo(256+s*44,396);c.lineTo(256+s*112,364);c.lineTo(256+s*126,292);c.stroke();c.beginPath();c.arc(256+s*128,284,20,0,7);c.fill()}
   c.fillStyle='#ff9ccb';c.fillRect(230,420,52,16);c.fillStyle='#e83388';for(let i=0;i<60;i++){c.globalAlpha=.5;c.fillStyle=i%2?'#1b0610':'#ff7ab8';c.fillRect(44+(i*71)%420,258+(i*37)%40,9,4)}c.globalAlpha=1}],
  souljagp:[0,1.405,.150,.165,(c)=>{ // skull with a slouch cap and rope locs
   const bone='#e9b36a',lite='#ffdf9e',ink='#1c0608';c.lineCap='round';c.lineJoin='round';
   for(const s of [-1,1])for(let k=0;k<5;k++){const x=256+s*(92+k*20),y=190+k*4,e=[x+s*(24+k*10),430-k*30];for(const [w,col] of [[30,ink],[20,k%2?'#c98838':bone]]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(x-s*20,y);c.bezierCurveTo(x+s*30,y+60,x-s*14,y+130,...e);c.stroke()}c.strokeStyle=ink;c.lineWidth=4;for(let j=1;j<9;j++){const q=j/9,X=x-s*20+(e[0]-x+s*20)*q+s*8*Math.sin(q*6),Y=y+(e[1]-y)*q;c.beginPath();c.moveTo(X-9,Y-5);c.lineTo(X+9,Y+5);c.stroke()}}
   c.fillStyle=bone;c.strokeStyle=ink;c.lineWidth=12;c.beginPath();c.moveTo(150,240);c.bezierCurveTo(140,130,372,130,362,240);c.bezierCurveTo(366,300,346,322,330,336);c.lineTo(322,420);c.quadraticCurveTo(256,452,190,420);c.lineTo(182,336);c.bezierCurveTo(166,322,146,300,150,240);c.fill();c.stroke();
   c.fillStyle=lite;c.beginPath();c.ellipse(206,206,34,18,-.3,0,7);c.fill();
   for(const s of [-1,1]){c.fillStyle=ink;c.beginPath();c.moveTo(256+s*22,284);c.lineTo(256+s*88,252);c.quadraticCurveTo(256+s*92,312,256+s*50,314);c.quadraticCurveTo(256+s*24,310,256+s*22,284);c.fill();c.fillStyle='#e2141c';c.beginPath();c.arc(256+s*56,288,13,0,7);c.fill();c.fillStyle='#ffc1a0';c.beginPath();c.arc(256+s*56-4,284,4,0,7);c.fill();c.strokeStyle=ink;c.lineWidth=11;c.beginPath();c.moveTo(256+s*14,262);c.lineTo(256+s*94,228);c.stroke()}
   c.fillStyle=ink;c.beginPath();c.moveTo(256,306);c.lineTo(276,346);c.lineTo(256,338);c.lineTo(236,346);c.fill();
   c.fillStyle=lite;c.fillRect(200,366,112,48);c.strokeStyle=ink;c.lineWidth=5;c.strokeRect(200,366,112,48);c.beginPath();for(let i=1;i<7;i++){c.moveTo(200+i*16,366);c.lineTo(200+i*16,414)}c.moveTo(200,390);c.lineTo(312,390);c.stroke();
   c.fillStyle='#d79a4a';c.lineWidth=12;c.beginPath();c.moveTo(130,212);c.bezierCurveTo(70,110,200,20,330,56);c.bezierCurveTo(440,84,430,180,384,212);c.quadraticCurveTo(256,168,130,212);c.fill();c.stroke();c.fillStyle='#a5641f';c.beginPath();c.moveTo(126,214);c.quadraticCurveTo(256,164,388,214);c.lineTo(384,240);c.quadraticCurveTo(256,192,130,240);c.fill();c.stroke();c.strokeStyle='#8a5018';c.lineWidth=6;c.beginPath();c.moveTo(190,90);c.quadraticCurveTo(240,120,220,166);c.moveTo(320,78);c.quadraticCurveTo(310,120,336,160);c.stroke()}],
  oxmccoy:[0,1.392,.155,.140,(c)=>{ // dry brush letters
   c.lineCap='butt';const b=(p,w)=>{for(let k=0;k<22;k++){const o=(k/21-.5)*w,j=(k*37%11)-5;c.lineWidth=w/15;c.globalAlpha=k%5===3?.35:1;c.strokeStyle=k%7===2?'#b9b2ac':'#f4efe8';c.beginPath();p.forEach(([x,y],i)=>{const X=x+o*.7+(i===p.length-1?j*2.4:0),Y=y+o*.7+(i===0?j*2:i===p.length-1?j*3:0);i?c.lineTo(X,Y):c.moveTo(X,Y)});c.stroke()}c.globalAlpha=1};
   const O=[];for(let i=0;i<=30;i++){const a=-2.2+i/30*6.7;O.push([158+92*Math.cos(a)*(1+.02*i/30),262+132*Math.sin(a)])}b(O,50);b([[292,96],[372,262],[478,452]],54);b([[486,70],[392,236],[268,470]],54);
   c.fillStyle='#f4efe8';for(let i=0;i<46;i++){c.globalAlpha=.8;c.beginPath();c.arc(40+(i*97)%440,60+(i*61)%400,1.5+(i*7)%5,0,7);c.fill()}c.globalAlpha=1}],
  omenblack:[0,1.425,.160,.125,(c)=>{ // barbed wire and a red paw splat
   const wire=(x0,y0,x1,y1)=>{c.strokeStyle='#e9e6e2';c.lineWidth=8;c.beginPath();for(let i=0;i<=40;i++){const u=i/40;c.lineTo(x0+(x1-x0)*u,y0+(y1-y0)*u+9*Math.sin(u*19))}c.stroke();c.beginPath();for(let i=0;i<=40;i++){const u=i/40;c.lineTo(x0+(x1-x0)*u,y0+(y1-y0)*u-9*Math.sin(u*19))}c.stroke();c.lineWidth=7;for(let k=1;k<6;k++){const u=k/6,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u;c.beginPath();c.moveTo(x-16,y-30);c.lineTo(x+14,y+30);c.moveTo(x+18,y-28);c.lineTo(x-14,y+28);c.stroke()}};
   wire(36,150,216,112);wire(312,96,478,60);c.fillStyle='#d3121a';for(const [x,y,r] of [[140,330,46],[78,276,24],[122,244,26],[176,250,25],[214,296,23]]){c.beginPath();c.arc(x,y,r,0,7);c.fill()}
   for(let i=0;i<34;i++){const a=i*2.4,r=60+(i*29)%60;c.beginPath();c.arc(142+Math.cos(a)*r,304+Math.sin(a)*r,2+(i*5)%6,0,7);c.fill()}c.fillStyle='#7c070d';c.beginPath();c.arc(150,342,20,0,7);c.fill()}],
  tevin:[0,1.392,.158,.150,(c)=>{ // sunset, palms and a skyline
   const g=c.createLinearGradient(0,60,0,400);g.addColorStop(0,'#ffe04a');g.addColorStop(.45,'#ff9a1f');g.addColorStop(.75,'#ff3f5e');g.addColorStop(1,'#d3187f');c.fillStyle=g;c.beginPath();c.arc(256,250,186,0,7);c.fill();
   c.globalCompositeOperation='destination-out';for(let i=0;i<7;i++)c.fillRect(0,214+i*30,512,3+i*2.4);c.globalCompositeOperation='source-over';
   c.fillStyle='#1b0d33';const H=[70,120,84,150,104,190,120,170,92,142,76,112];H.forEach((h,i)=>c.fillRect(56+i*34,440-h*.62,30,h*.62+20));c.fillStyle='#ff5aa8';H.forEach((h,i)=>{for(let k=0;k<h/26;k++)c.fillRect(62+i*34+(k%2)*11,446-h*.6+k*16,5,7)});
   for(const [x,y,s] of [[96,440,1],[420,440,-1]]){c.strokeStyle='#160a2b';c.lineWidth=14;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*2,300,x+s*30,214);c.stroke();c.lineWidth=11;for(const a of [-2.9,-2.4,-1.8,-1.1,-.5,.05,.5]){c.beginPath();c.moveTo(x+s*30,214);c.quadraticCurveTo(x+s*30+52*Math.cos(a),214+52*Math.sin(a)-14,x+s*30+88*Math.cos(a),214+70*Math.sin(a)+30);c.stroke()}}
   c.fillStyle='#ff3f8e';c.fillRect(40,458,432,7);c.fillRect(90,474,332,5)}],
  capone:[0,1.392,.150,.135,(c)=>{ // lowrider under power lines
   c.save();c.beginPath();c.roundRect(20,50,472,410,22);c.clip();const g=c.createLinearGradient(0,50,0,330);g.addColorStop(0,'#1c62c8');g.addColorStop(1,'#8fd0ff');c.fillStyle=g;c.fillRect(0,0,512,512);
   c.fillStyle='#f2f8ff';for(const [x,y,r] of [[90,130,30],[130,118,40],[178,132,28],[330,170,26],[370,156,36],[414,172,26]]){c.beginPath();c.ellipse(x,y,r*1.5,r*.62,0,0,7);c.fill()}
   c.strokeStyle='#0c1a33';c.lineWidth=9;for(const x of [392,466]){c.beginPath();c.moveTo(x,340);c.lineTo(x,70);c.moveTo(x-34,96);c.lineTo(x+34,96);c.moveTo(x-26,122);c.lineTo(x+26,122);c.stroke()}c.lineWidth=3;for(let i=0;i<4;i++){c.beginPath();c.moveTo(0,130+i*13);c.quadraticCurveTo(220,196+i*13,392,98+i*8);c.stroke()}
   c.fillStyle='#17345f';c.fillRect(0,316,512,34);c.fillStyle='#2b2f3b';c.fillRect(0,350,512,160);
   c.fillStyle='#d8a92e';c.strokeStyle='#221503';c.lineWidth=7;c.beginPath();c.moveTo(44,398);c.lineTo(52,344);c.lineTo(158,334);c.lineTo(204,282);c.lineTo(320,282);c.lineTo(356,332);c.lineTo(462,346);c.lineTo(470,398);c.closePath();c.fill();c.stroke();c.fillStyle='#ffe48a';c.fillRect(58,350,396,8);c.fillStyle='#17253f';c.beginPath();c.moveTo(180,332);c.lineTo(214,294);c.lineTo(258,294);c.lineTo(258,332);c.moveTo(270,332);c.lineTo(270,294);c.lineTo(312,294);c.lineTo(336,332);c.fill();
   for(const x of [128,384]){c.fillStyle='#0a0a0d';c.beginPath();c.arc(x,400,38,0,7);c.fill();c.fillStyle='#e8edf5';c.beginPath();c.arc(x,400,23,0,7);c.fill();c.strokeStyle='#5a6373';c.lineWidth=2.5;for(let k=0;k<12;k++){c.beginPath();c.moveTo(x,400);c.lineTo(x+22*Math.cos(k*.524),400+22*Math.sin(k*.524));c.stroke()}}c.fillStyle='#fff6c8';c.fillRect(446,352,16,14);c.restore()}]
 };
 const marks={
  otbkb:c=>{c.fillStyle='rgba(20,10,14,.86)';c.textAlign='center';c.save();c.translate(128,140);c.rotate(-.16);c.font='italic 800 24px Georgia,serif';c.fillText('NO EXCUSES',0,0);c.restore();c.save();c.translate(70,262);c.rotate(-.10);c.font='italic 800 24px "Brush Script MT",Georgia,cursive';c.fillText('God',-4,0);c.fillText('Got Me',4,21);c.restore()},
  saan:c=>{for(let i=0;i<92;i++){const s=i%2?1:-1,x=256+s*(20+(i*53)%150),y=258+((i*31)%66)-Math.abs(((x-256)/9));c.fillStyle=`rgba(96,34,14,${.42+.3*((i*7)%5)/5})`;c.beginPath();c.arc(x,y,1.7+(i*3)%3*.9,0,7);c.fill()}},
  jay:c=>{for(const [x,Y,r] of [[150,236,3],[172,258,2.4],[132,262,2.6],[196,228,2.2],[334,240,3],[352,262,2.4],[318,268,2.2],[376,236,2.6],[290,200,2.2],[164,290,2.4],[344,298,2.6]]){const y=Y+36;c.fillStyle='rgba(70,26,14,.75)';c.beginPath();c.arc(x,y,r,0,7);c.fill()}},
  chichi:c=>{c.fillStyle='rgba(38,10,12,.95)';c.beginPath();c.arc(116,276,4.4,0,7);c.fill();for(const s of [-1,1]){c.strokeStyle='rgba(170,24,32,.55)';c.lineWidth=13;c.lineCap='round';c.beginPath();c.moveTo(256+s*76,196);c.quadraticCurveTo(256+s*122,170,256+s*166,180);c.stroke()}},
  ti:c=>{c.fillStyle='rgba(48,16,12,.95)';c.beginPath();c.arc(120,282,4,0,7);c.fill()},
  zaya:c=>{c.strokeStyle='rgba(255,206,170,.85)';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(178,122);c.lineTo(152,184);c.stroke();c.strokeStyle='rgba(110,36,20,.8)';c.lineWidth=2;c.beginPath();c.moveTo(182,124);c.lineTo(156,185);c.stroke()}
 };
 const cache=new Map();let blank;
 function paint(key,fn){if(cache.has(key))return cache.get(key);const e=document.createElement('canvas');e.width=e.height=512;const c=e.getContext('2d');fn(c);const t=new It.CanvasTexture(e);t.generateMipmaps=true;t.minFilter=It.LinearMipmapLinearFilter;t.anisotropy=4;t.premultiplyAlpha=true;cache.set(key,t);return t}
 const none=()=>blank??=paint('none',()=>{});
 function body(t){
  const id=t.profile.id,m=t.paint,a=art[id],from='varying vec3 P,N,C,rest;',start='void main(){';if(!m||!m.fragmentShader.includes(from))return;
  m.uniforms.print61={value:a?paint(id,a[4]):none()};m.uniforms.box61={value:new It.Vector4(...(a?a.slice(0,4):[0,0,0,0]))};m.uniforms.camo61={value:id==='otbkb'?1:0};
  m.fragmentShader=m.fragmentShader.replace(from,from+`
vec3 dye61(){return C;}
vec3 C61;
uniform sampler2D print61;uniform vec4 box61;uniform float camo61;
float rnd61(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cloud61(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(rnd61(i),rnd61(i+vec3(1,0,0)),f.x),mix(rnd61(i+vec3(0,1,0)),rnd61(i+vec3(1,1,0)),f.x),f.y),mix(mix(rnd61(i+vec3(0,0,1)),rnd61(i+vec3(1,0,1)),f.x),mix(rnd61(i+vec3(0,1,1)),rnd61(i+vec3(1)),f.x),f.y),f.z);}
#define C C61
`).replace(start,start+`
 C61=dye61();
 {int k61=int(m.x+.5);
  if(box61.z>0.&&(k61==2||k61==8)&&abs(m.y-1.)<.2&&rest.z>.02){
   vec2 q=(rest.xy-box61.xy)/box61.zw*.5+.5;
   if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 s=texture2D(print61,q);C61=C61*(1.-s.a)+pow(max(s.rgb/max(s.a,.01),vec3(.002)),vec3(2.2))*s.a*1.28;}
  }
  if(camo61>.5&&k61==4&&rest.y>.99){
   vec3 p=vec3(rest.x,rest.y*1.25,rest.z)*21.;float a=cloud61(p)*.65+cloud61(p*2.3+7.)*.35,b=cloud61(p*1.15+31.)*.65+cloud61(p*2.6+3.)*.35;
   float w=max(fwidth(a),.004);vec3 k=vec3(.135,.118,.100);k=mix(k,vec3(.030,.027,.026),smoothstep(.52-w,.52+w,a));k=mix(k,vec3(.330,.295,.245),smoothstep(.60-w,.60+w,b)*.9);k=mix(k,vec3(.008,.007,.009),smoothstep(.66-w,.66+w,a));
   C61=k*(.72+2.6*min(.2,dot(C61,vec3(.33))));
  }}
`)
  // Skin on the body gets the warmer shadow and harder light used on the new faces.
  .replace('shade=C*vec3(.51,.265,.39)+vec3(.011,.003,.009);','shade=C*vec3(.46,.235,.27)+vec3(.010,.003,.005);')
  .replace('light=C*vec3(1.61,1.72,1.59)+vec3(.044,.017,.008);','light=C*vec3(1.72,1.84,1.74)+vec3(.075,.040,.022);')
  .replace('c=mix(c,c*vec3(.47,.23,.41),size*cut(.265,-m.z)*.48);','c=mix(c,c*vec3(.42,.20,.26),size*cut(.225,-m.z)*.66);')
  .replace('c=mix(c,c*1.35+vec3(.058,.021,.003),size*cut(.128,m.z)*cut(.06,lifted));','c=mix(c,c*1.42+vec3(.075,.036,.014),size*cut(.115,m.z)*cut(.02,lifted));');
  m.needsUpdate=true;
 }
 return {body,mark:id=>marks[id]?paint('m-'+id,marks[id]):none(),marked:id=>!!marks[id]};
})();
