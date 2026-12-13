import {newRound,advance,shoot,flight,FLIGHT,lane,rim} from './physics.js';
const $ = id => document.getElementById(id);
const canvas=$('court'), c=canvas.getContext('2d'), menu=$('menu');
const demo=location.search==='?demo';
const post=(bba,props={})=>{if (!demo && parent!==window) parent.postMessage({bba,v:1,game:'bslam',...props},location.origin)};
let r=newRound(), phase='ready', player=1, duel=false, first=0, best=0, muted=false;
try {best=Number(localStorage.getItem('slam-best'))||0; muted=localStorage.getItem('slam-muted')==='1'||localStorage.getItem('bba-mute')==='true'} catch {}
let audio, song, last=performance.now(), lastShot=-5, message='', flash=-2, W,H,S;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function sound() {
  $('sound').textContent=muted?'SOUND OFF':'SOUND ON';
  if (demo || muted || phase!=='play') {song?.pause(); return}
  if (!song) { song=new Audio('../../assets/audio/slam.mp3'); song.loop=true; song.volume=.24 }
  song.play().catch(()=>{});
  try {audio ||= new AudioContext(); if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function beep(hz,end,len,delay=0){
  if(demo||muted||!audio)return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;
  o.type='triangle';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len);
}
function panel(state,title,info,primary,secondary=''){
  phase=state; menu.hidden=false; $('pause').hidden=true;
  $('title').textContent=title;$('info').textContent=info;
  $('primary').textContent=primary;$('secondary').hidden=!secondary;$('secondary').textContent=secondary;
  sound();post('status',{playing:false});
}
function ready(){
  player=1;duel=false;r=newRound();flash=-2;
  panel('ready','BASKETBALL SLAM','Tap the court or press Space when the ball lines up. Last 10 seconds • moving hoop, 3 points per make.','SOLO','2 PLAYERS');
}
function start(resume=false){
  if(!resume){r=newRound();lastShot=-5;flash=-2}
  phase='play';menu.hidden=true;$('pause').hidden=false;last=performance.now();sound();
  post('status',{playing:true,input:true});
}
function finish(){
  const stats=r.score+' PTS  •  '+r.hits+'/'+r.shots+' made  •  Best streak '+r.bestStreak;
  if(!duel){
    if(r.score>best){best=r.score;try{localStorage.setItem('slam-best',best)}catch{}}
    if(r.score)post('score',{score:r.score});
    panel('over','FINAL BUZZER',stats+'  •  Record on this device '+best,'PLAY AGAIN','MENU');
  }else if(player===1){
    first=r.score;player=2;
    panel('pass','PASS TO PLAYER 2','Player 1 scored '+first+'. Take your turn on the same court.','START P2','MENU');
  }else panel('over',first===r.score?'TIE GAME':'PLAYER '+(first>r.score?1:2)+' WINS','Player 1  •  '+first+'     /     Player 2  •  '+r.score,'REMATCH','MENU');
}
function primary(){
  if(phase==='pause')return start(true);
  if(phase==='over')player=1;
  start();
}
function togglePause(){
  if(phase==='play')panel('pause','TIMEOUT','Tap the court, press Space or use the bottom controller button to shoot.','RESUME','MENU');
  else if(phase==='pause')start(true);
}
function trigger(){
  if(phase!=='play')return;
  if(shoot(r)){beep(240,75,.13);post('status',{playing:true,input:true})}
}
$('primary').onclick=primary;
$('secondary').onclick=()=>{if(phase==='ready'){duel=true;player=1;start()}else ready()};
$('pause').onclick=togglePause;
$('sound').onclick=()=>{muted=!muted;try{localStorage.setItem('slam-muted',muted?'1':'0')}catch{}sound()};
canvas.onpointerdown=e=>{if(e.isPrimary && e.button===0){e.preventDefault();trigger()}};
addEventListener('keydown',e=>{
  if(e.repeat || demo)return;
  if(e.code==='KeyP'||e.code==='Escape')togglePause();
  if(e.code==='Space'||e.code==='Enter'){
    if(e.target.tagName==='BUTTON' && phase!=='play')return;
    e.preventDefault();phase==='play'?trigger():primary();
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play')togglePause()});
let held=true, pauseHeld=true;
function controller(){
  let pad;
  try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')}catch{return}
  if(!pad)return;
  const a=pad.buttons[0]?.pressed, p=pad.buttons[9]?.pressed;
  if(a&&!held)phase==='play'?trigger():primary();
  if(p&&!pauseHeld)togglePause();
  held=a;pauseHeld=p;
}
function resize(){
  W=innerWidth;H=innerHeight;S=Math.min(H,W/.60);
  const d=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
  c.setTransform(d,0,0,d,0,0);
}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(x,y,X,Y,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
}
function oval(x,y,w,h,color,stroke=0){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);
  if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function text(str,x,y,size,color='#fff',align='center'){
  c.fillStyle=color;c.font='1000 '+size+'px system-ui';c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);
}
function ball(x,y,R,spin){
  c.save();c.translate(x,y);c.rotate(spin);
  const g=c.createRadialGradient(-R*.35,-R*.5,0,0,0,R);
  g.addColorStop(0,'#ffcc66');g.addColorStop(.47,'#ff8127');g.addColorStop(1,'#ba3216');
  oval(0,0,R,R,g);oval(0,0,R,R,'#2a101d',R*.075);
  c.clip();line(-R,0,R,0,'#40151b',R*.075);line(0,-R,0,R,'#40151b',R*.075);
  for(const sign of [-1,1])oval(R*1.15*sign,0,.7*R,1.08*R,'#40151b',R*.07);
  c.restore();
}
function draw(t){
  const center=W/2, top=(H-S)/2, X=center+rim(t)*S, Y=top+.36*S;
  const grad=c.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,'#120e28');grad.addColorStop(.56,'#392241');grad.addColorStop(.57,'#a83b2a');grad.addColorStop(1,'#f49034');box(0,0,W,H,grad);
  // Stands, ribbon lights and perspective hardwood.
  for(let row=0;row<5;row++){
    const y=H*(.38+row*.037);
    box(0,y,W,H*.006,'#120e26');
    for(let i=0;i<W;i+=Math.max(10,S*.025))box(i,y-7,5,5,['#753856','#1d1433','#bd5963','#fbc556'][Math.floor(i*17+row*7)%4]);
  }
  for(const side of [-1,1]){
    for(let k=0;k<6;k++)line(center+side*(.24+k*.052)*S,top+.12*S,center+side*(.30+k*.11)*S,.57*H,'#734161',2);
    line(center+side*.245*S,top+.12*S,center+side*.30*S,.57*H,'#ffaf53',4);
    for(let i=0;i<14;i++)line(center+side*.065*S*i,.57*H,center+side*.17*S*i,H,'#b04c2966',2);
  }
  for(let i=0;i<10;i++)box(0,H*(.57+.43*(i/10)**1.7),W,1,'#66183166');
  oval(center,.61*H,S*.21,S*.098,'#fdd49d',3);
  box(0,.56*H,W,H*.012,'#ffcc41');
  const w=S*.36,h=S*.182,b=Y-h-S*.012;
  box(X-w/2-4,b-4,w+8,h+8,'#100e21');box(X-w/2,b,w,h,'#ffd561');
  box(X-w/2+4,b+4,w-8,h-8,'#212443');
  text('BIG BANG',X,b+h*.25,S*.032,'#fff4cd');
  c.lineWidth=3;c.strokeStyle='#ffebc7';c.strokeRect(X-S*.068,Y-S*.096,S*.136,S*.082);
  const a=S*.078, shake=t-flash<.25&&message.startsWith('+')&&!reduced.matches?S*.02*Math.sin((t-flash)*12):0;
  for(let i=-4;i<=4;i++)for(const j of [-1,1]){
    line(X+a*i/4,Y,X+a*(i*.13+j*.19)+shake,Y+S*.092,'#e9e5fb',1.5);
  }
  oval(X,Y,a,.015*S,'#ff5c20',S*.011);
  const bll=r.ball;
  if(bll){
    const age=t-bll.release, pos=flight(bll.x,age);
    let y=pos.y, x=pos.x;
    if(bll.result && !bll.result.made && Math.abs(bll.result.error)<.117){
      const d=age-FLIGHT;y=.36-.7*d+3*d*d;x+=Math.sign(bll.result.error)*d*.55;
    }
    ball(center+x*S,top+y*S,pos.radius*S,age*9);
    if(age<FLIGHT+.08){c.beginPath();c.ellipse(X,Y,a,.015*S,0,0,Math.PI);c.strokeStyle='#ff722d';c.lineWidth=S*.011;c.stroke()}
  }
  if(phase==='play'&&!bll){
    const x=center+lane(t)*S,y=top+.82*S;
    const good=Math.abs(lane(t)-rim(t+FLIGHT))<=.048;
    box(center-.25*S,y-3,.5*S,6,'#37172a');
    box(center+(rim(t+FLIGHT)-.048)*S,y-6,.096*S,12,'#62ffd7');
    oval(x,y+.066*S,.067*S,.012*S,'#39172a77');
    if(good)oval(x,y,.071*S,.071*S,'#77ffe5',4);
    ball(x,y,.062*S,t*2.2);
  }
  if(phase==='play'){
    const font=Math.max(13,S*.026);
    text(t-flash<.55?message:t>=20?'FINAL 10   •   3 PTS':'TAP IN THE GREEN',center,top+.665*S,font,'#fff6d0');
    text('TAP  /  SPACE  /  A',center,top+.95*S,font,'#29162d');
    if(r.streak>=2)text(r.streak+' IN A ROW',center,top+.515*S,font,'#ffe951');
  }
  const bar=Math.max(50,top+S*.113);
  box(0,0,W,bar,'#0c0d20');box(0,bar-3,W,3,'#ffcd45');
  const size=Math.min(28,Math.max(16,W*.045),S*.052);
  text((duel?'P'+player:'PTS')+'  '+String(r.score).padStart(2,'0'),Math.max(12,W*.045),bar/2,size,'#ffdc54','left');
  text('0:'+String(Math.ceil(Math.max(0,30-t))).padStart(2,'0'),W<370?W*.36:W*.465,bar/2,size,t>=20?'#ff655e':'#fff');
}
function tick(now){
  const dt=Math.max(0,(now-last)/1000);last=now;
  if(demo){
    if(!reduced.matches && now-lastShot<40){requestAnimationFrame(tick);return}
    lastShot=now;
    const time=reduced.matches?0:now/1000%2;
    r.ball={x:0,release:0,result:null};draw(time*.46);
    if(!reduced.matches)requestAnimationFrame(tick);
    return;
  }
  if(!document.hidden && document.hasFocus())controller();
  if(phase==='play'){
    const before=r.ball?.result;
    advance(r,dt);
    if(!before && r.ball?.result){
      flash=r.time;message=r.ball.result.made?'+'+r.ball.result.points+'   SWISH!':'MISS';
      if(r.ball.result.made){beep(660,660,.12);beep(990,990,.18,.08)}else beep(150,66,.15);
    }
    if(r.done)finish();
  }
  draw(r.time);requestAnimationFrame(tick);
}
resize();addEventListener('resize',resize);
if(demo){menu.hidden=true;$('controls').hidden=true}else{
  $('primary').disabled=$('secondary').disabled=false;ready();
}
canvas.dataset.ready='yes';requestAnimationFrame(tick);
