"use strict";
const songs=["first-light.mp3", "home.mp3"];

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=(a,b,dt,speed)=>a+(b-a)*(1-Math.exp(-dt*speed));
const floor=428, height=540;
const coarse=matchMedia("(pointer:coarse)").matches;
// Each flight starts at the lower landing. The alley coordinates follow
// the iron treads in the 1536 x 1024 facade, including the mirrored block.
function facade(offset,reverse){
 const x=n=>offset+(reverse?930-n:n);
 return [[x(276),428,x(536),261],[x(536),261,x(326),144]];
}
function fireEscape(x,mirror=false){
 const direction=mirror?-1:1;
 return [[x,floor,x+direction*156,331],[x+direction*156,331,x,231]];
}
const districts=[
 {
  name:"Juniper Alley",asset:"alleyStairs",time:"8:14 PM",length:2790,goal:5,
  briefing:"Find five snacks for the kits. Climb the iron stairs and lower the bridge to cross the alley.",
  bins:[189,676,1018,1400,1830,2100,2545,[165,144],[1151,238],[1610,144],[2030,144]],
  cover:[433,749,1170,1507,1940,2252,2578],crates:[474,910,1708,2385],
  guards:[[700,1120,879],[1390,1840,1610],[2190,2540,2408]],
  stairs:[...facade(0,false),...facade(930,true),...facade(1860,false)],
  landings:[[113,331,144],[532,634,261],[1226,1328,261],[1529,1747,144],[1973,2191,144],[2392,2494,261]],
  ledges:[[688,819,241],[1071,1184,238],[820,918,355],[1794,1928,183]],
  bridge:[819,1071,241],gaps:[],checkpoints:[620,1220,1890,2495],charm:[1690,130],
  tunnels:[[803,1137]],devices:[{type:"decoy",x:1244,y:floor},{type:"decoy",x:2006,y:floor},
   {type:"winch",x:772,y:241},{type:"winch",x:1092,y:238}],
  friend:[347,"Pip","Follow the stairs to the first landing. Jump right to the awning and turn the winch to lower a bridge."],
  scent:[98,221,135]
 },
 {
  name:"Lantern Market",asset:"market",time:"9:21 PM",length:2600,goal:5,
  briefing:"Find five snacks before the stalls close. Climb the awnings to lift the shutter, or slip underneath.",
  bins:[236,577,1160,1490,2094,2300,[926,317],[1610,311],[390,231],[2249,231]],
  cover:[420,650,1213,1600,1915,2360],crates:[366,688,1270,1988],
  guards:[[520,690,610],[1315,1650,1527],[1950,2370,2090]],
  stairs:[...fireEscape(449),...fireEscape(1329),...fireEscape(2175,true)],
  landings:[[340,453,231],[592,675,331],[1221,1332,231],[1474,1524,331],[1957,2028,331],[2167,2294,231]],
  ledges:[[713,797,329],[823,997,317],[1030,1137,345],[1543,1680,311],[982,1114,231]],
  bridge:[1114,1221,231],gaps:[],road:[757,1030],checkpoints:[695,1230,1910,2280],charm:[1044,215],
  gate:1800,tunnels:[[1724,1880]],devices:[{type:"signal",x:728,y:floor},{type:"signal",x:1090,y:floor},
   {type:"latch",x:1655,y:311},{type:"winch",x:1260,y:231},{type:"winch",x:1091,y:231}],
  friend:[309,"Dot","Use the crossing button by the curb or climb to the awnings. The upper latch opens the market shutter."],
  scent:[253,187,111]
 },
 {
  name:"Moonwater Drains",asset:"sewer",time:"11:06 PM",length:2440,goal:5,
  briefing:"Find the last five snacks and get back to the den. Turn a valve to delay the surge or take the high pipes.",
  bins:[237,599,1110,1400,1905,2221,[909,335],[1684,304],[540,231],[1322,231]],
  cover:[417,1004,1349,2010],crates:[369,1256,2110],
  guards:[],
  stairs:[...fireEscape(469),...fireEscape(1350),...fireEscape(2050,true)],
  landings:[[463,585,231],[620,685,331],[1260,1356,231],[1494,1550,331],[1822,1903,331],[2045,2160,231]],
  ledges:[[737,808,398],[871,962,335],[862,948,384],[1580,1650,394],[1692,1775,373],[1835,1898,386],[1595,1713,304],[1764,1830,285],[848,959,231]],
  bridge:[585,848,231],gaps:[[699,989],[1550,1878]],ferry:[762,894],checkpoints:[652,1208,1470,1950],charm:[1795,270],
  devices:[{type:"valve",x:659,y:floor},{type:"valve",x:1500,y:floor},{type:"winch",x:489,y:231},{type:"winch",x:888,y:231}],
  friend:[323,"Moss","Climb the service stairs and crank the winch. The high bridge stays dry even when the channel surges."],
  scent:[104,225,208]
 }
];
const keys=new Set();
const canvas=$("stage"),ctx=canvas.getContext("2d",{alpha:false});
const saveKey="streetlight-strays-v1";
function tellArcade(bba, data={}) {
 if (window.bbaTrack) window.bbaTrack({bba,...data});
 if (parent !== window) parent.postMessage({bba,v:1,game:'strays',...data}, location.origin);
}
function reportStage(kind) {
 tellArcade('activity',{event:{kind,stage:index+1}});
}
function sendStatus(input) {
 tellArcade('status',{playing:mode==='play'&&!document.hidden,input});
}
let lastActivity=-Infinity;
for(const name of ['keydown','pointerdown']) addEventListener(name,()=>{
 if(performance.now()-lastActivity<250)return;
 lastActivity=performance.now();sendStatus(true);
},true);
addEventListener('message',e=>{
 if(e.origin===location.origin && e.source===parent && e.data?.bba==='passport' && e.data.game==='strays'){
  reportStage('game_ready');sendStatus(false);
 }
});
let progress={animal:"raccoon",unlocked:0,found:[false,false,false],charms:[false,false,false],complete:false,mute:false};
try{
 const old=JSON.parse(localStorage.getItem(saveKey));
 if(old&&Array.isArray(old.charms)&&old.charms.length===3)progress={...progress,...old,unlocked:clamp(Number(old.unlocked)||0,0,2)};
}catch{}
if(!Array.isArray(progress.found)||progress.found.length!==3)progress.found=[false,false,false];
function save(){try{localStorage.setItem(saveKey,JSON.stringify(progress));}catch{}}
// A 1.77 m pedestrian is 145 world units tall. Use the same units for bodies,
// projected contact patches, gravity, gait length and takeoff energy.
const metre=82, gravity=9.81*metre;
const runners={
 raccoon:{label:"Raccoon",perk:"Quick paws",description:"Opens bins fastest and catches ledges easily.",length:.83,span:.30,mass:7.4,apex:.80,drive:.085,walk:140,dash:285,sneak:75,stair:122,step:13,gallop:104,drag:14,grip:34,search:.43,noise:190,notice:1,land:.18,portrait:105,body:16},
 tabby:{label:"Cat",perk:"High jumper",description:"Springs up to the high ledges and lands softly.",length:.76,span:.25,mass:4.1,apex:1.32,drive:.079,walk:156,dash:331,sneak:86,stair:147,step:12,gallop:112,drag:19,grip:29,search:.67,noise:164,notice:.88,land:.13,portrait:89,body:15},
 fox:{label:"Red fox",perk:"Running leap",description:"Dashes fastest and carries speed over long gaps.",length:1.065,span:.40,mass:6.5,apex:.99,drive:.064,walk:172,dash:390,sneak:86,stair:141,step:16,gallop:146,drag:12,grip:26,search:.72,noise:226,notice:1.03,land:.17,portrait:123,body:22},
 opossum:{label:"Opossum",perk:"Quiet feet",description:"Slips past the watch and scrambles up low ledges.",length:.70,span:.24,mass:3.2,apex:.54,drive:.102,walk:115,dash:231,sneak:74,stair:105,step:10,gallop:81,drag:13,grip:32,search:.66,noise:94,notice:.55,land:.22,portrait:101,body:11}
};
for(const s of Object.values(runners)){
 s.width=s.length*metre;s.half=s.span*metre/2;
 s.leap=Math.sqrt(2*gravity*s.apex*metre);
}

const runnerIDs=Object.keys(runners);
function actorKey(pose){
 if(/^(amble|stalk|hero)/.test(pose))return progress.animal+"_"+pose;
 return (progress.animal==="raccoon"&&!["coil","rise","soar","brace"].includes(pose)&&!pose.startsWith("bound")&&!pose.startsWith("up")&&!pose.startsWith("down"))?pose:progress.animal+"_"+pose;
}
function roster(){
 return '<div class="roster" role="group" aria-label="Choose your animal">'+runnerIDs.map(id=>{
  const current=progress.animal===id;
  const img=ART[id+"_hero0"];
  return '<button class="animal" style="--n:'+runnerIDs.indexOf(id)+'" aria-pressed="'+current+'" data-action="animal-'+id+'"><img alt="" src="'+img+'"><span>'+runners[id].label+'</span></button>';
 }).join("")+'</div><p class="trait"><b class="runnerName">'+strays[progress.animal]+'</b><strong>'+species.perk+'</strong> &nbsp; '+species.description+'</p>';
}
function changeRunner(id){
 if(!Object.hasOwn(runners,id))return;
 progress.animal=id;species=runners[id];save();titleReset(true);
 player.pose=player.stairs?"up1":"idle";
 player.motion="idle";player.land=0;player.step=-1;player.stride=0;player.idle=0;
 panel(mode);sound([63,70],"triangle",.03,.05);
 const option=document.querySelector('[data-action="animal-'+id+'"]');
 if(option)option.focus({preventScroll:true});
}

if(!runnerIDs.includes(progress.animal))progress.animal="raccoon";
let species=runners[progress.animal];
const images={};
for(const [id,src] of Object.entries(ART)){const img=new Image();img.src=src;images[id]=img;}
const usable=img=>img?.complete&&img.naturalWidth>0;
let screenH=540;
let index=0,level=districts[0],mode="title",game,player,active,view=960,pixelScale=1,camera=0,verticalPan=0,last=performance.now(),worldAge=0,hudTimer=0,audioEngine;
function resize(){
 const dpr=Math.min(devicePixelRatio,coarse?1.45:1.65);
 canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);
 setLens();
}
function setLens(){
 const title=["title","chapters","controlsTitle","story","done"].includes(mode);
 screenH=title?540:canvas.width/canvas.height<.91?515:444;
 view=canvas.width/canvas.height*screenH;pixelScale=canvas.height/screenH;
}
addEventListener("resize",resize);resize();
function reset(number){
 index=number;level=districts[index];camera=0;verticalPan=0;active=null;
 game={time:0,hunger:100,stamina:100,seen:0,snacks:0,checkpoint:106,lastCheckpoint:0,hold:0,holding:null,grace:0,crouch:false,hidden:false,flash:0,notice:0,noise:null,
  bins:level.bins.map(entry=>{const [x,y]=Array.isArray(entry)?entry:[entry,floor];return {x,y,type:"bin",used:false,lid:0,search:0};}),
  guards:level.guards.map(([min,max,x],i)=>({min,max,x,home:x,dir:i%2?-1:1,focus:0,warn:false,march:0,scan:0,moving:false})),
  cover:level.cover, platforms:[...level.ledges.map(([l,r,y])=>({l,r,y,type:"ledge"})),...level.crates.map(x=>({l:x-24,r:x+24,y:floor-41,type:"crate"}))],
  charm:{x:level.charm[0],y:level.charm[1],type:"charm",used:progress.charms[index]},
  friend:{x:level.friend[0],y:floor,type:"friend",spoken:false},
  exit:{x:level.length-93,y:floor,type:"exit"},
  car:null,roadWarning:false,surge:false,waterRising:false,holdTraffic:0,waterHold:0,gateOpen:false,gateLift:0,crawl:null,particles:[],deck:null,extension:0,scentTime:0,scentTarget:null,
  devices:(level.devices||[]).map(d=>({...d,ready:0})),
  tunnels:(level.tunnels||[]).flatMap(([x,destination])=>[{x,destination,y:floor,type:"tunnel"},{x:destination,destination:x,y:floor,type:"tunnel"}])
 };
 for(const [l,r,y] of level.landings)game.platforms.push({l,r,y,type:"landing"});
 player={x:106,y:floor,vy:0,vx:0,face:1,onGround:true,pose:"idle",motion:"idle",stride:0,step:-1,idle:0,coyote:0,jumpBuffer:0,jumpWasDown:false,land:0,air:0,ride:null,mantle:null,stairs:null,stairDir:0,stairPos:0,launchSpeed:species.leap,longJump:false,load:null,skid:0,reach:0};
 if(level.ferry){
  const [l,r]=level.ferry;
  game.ferry={moving:true,l:l-27,r:l+27,y:397,source:l,destination:r,type:"ferry"};
  game.platforms.push(game.ferry);
 }
 setupRoutes();
 document.querySelector('[data-key="KeyC"]').classList.remove("on");
 $("location").textContent=level.name+"  /  "+level.time;
 $("notice").hidden=true;
 updateHUD();
}
const strays={raccoon:'Rook',tabby:'Fig',fox:'Ember',opossum:'Midge'};
const storyBeats=[
 {image:'bellArt',tag:'Juniper Alley  /  Every evening',head:'Two rings for supper',body:'At eight, the baker rang her brass bell twice and left the last warm rolls on the step. Rook always heard it first. The three little kits always beat him to the door.'},
 {image:'waitingArt',tag:'The last night  /  8:07 PM',head:'Seven minutes late',body:'Tonight, the bakery closed for good. The kits couldn’t read the sign. They sat on the wet step with their ears up, waiting.'},
 {image:'crewArt',tag:'The promise  /  8:12 PM',head:'Before the sun comes up',body:'Fig knew the rooftops. Ember could outrun the rain. Midge knew the drains by heart. Rook tied his scarf. “Go home, little ones. We’ll bring breakfast. Listen for two rings.”'}
];
let theme=null;
function endMusic(){
 const clip=theme;theme=null;
 if(!clip)return;
 const end=setInterval(()=>{
  if(clip.volume<.036||clip.ended||document.hidden){clip.pause();clearInterval(end);}
  else clip.volume=Math.max(0,clip.volume-.034);
 },28);
}
function storyMusic(n){
 endMusic();
 if(progress.mute||document.hidden)return;
 const clip=theme=new Audio(songs[n]);
 clip.volume=.36;
 clip.play().catch(()=>{if(theme===clip)twoRings(n===0);});
}
addEventListener("visibilitychange",()=>{if(document.hidden)endMusic()});
let leaf=0,fromTitle=false,storyStart=0;
function twoRings(quiet=false){
 if(!audioEngine||progress.mute)return;
 const a=audioEngine;
 for(const delay of [0,.48])for(const [partial,vol] of [[1,.068],[2.008,.025],[2.72,.011],[4.1,.006]]){
  const t=a.currentTime+.045+delay;
  const o=a.createOscillator(),g=a.createGain();o.frequency.value=(delay?878:880)*partial;
  g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(vol*(quiet?.48:1),t+.005);
  g.gain.exponentialRampToValueAtTime(.00001,t+1.94/Math.sqrt(partial));
  o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+2.1);
 }
}
function openBook(n){
 leaf=clamp(n,0,storyBeats.length-1);
 panel('story');
 if(!leaf)storyMusic(0);
 else if(leaf===2)sound([50,57,62,65,69],'sine',.042,.17);
 else footSound('street',.75);
}
function closeBook(){
 progress.introSeen=true;save();
 if(fromTitle)panel("title");else {reset(0);panel("brief");}
}
function storyHTML(b){
 const page=storyBeats[leaf];
 let html='<div class="storyInfo" aria-live="polite"><div class="kicker">'+page.tag+'</div><h2 tabindex="-1">'+page.head+'</h2><p class="desc">'+page.body+'</p></div>';
 html+='<div class="actions">'+b(leaf===2?(fromTitle?'Title':'Start the run'):'Next',leaf===2?'bookEnd':'pageNext',true);
 if(leaf)html+=b('Back','pageBack');
 if(leaf!==2)html+=b(fromTitle?'Title':'Skip story','bookEnd');
 return html+'<span class="pageCount">0'+(leaf+1)+'  /  03</span></div>';
}
function endHTML(b){
 const final=index===2;
 const bell=progress.found[0];
 const name=final?'Two rings at dawn':index===0?'The first bag':'One way home';
 const line=final?(bell?'Rook rang the bell he’d found above Juniper Alley. Once. Twice. Three sleepy faces poked out from under the blanket.':'Pip flew in with the old bakery bell. Rook gave it two little shakes. Three sleepy faces poked out from under the blanket.')+' The smallest kit broke her roll in half and nudged a piece back to him.':index===0?(bell?'Pip had rescued the bakery bell. Rook wrapped it in his scarf to keep it quiet. ':'Rook tucked the rolls under his scarf. ')+'A beam swept across the cobbles. The night watch was heading for the market.':'Fig counted the apples. “Enough for three.” Ember looked up at the shutters coming down. “Then let’s get home.” Below them, Midge lifted a grate.';
 return '<div class="storyInfo"><div class="kicker">'+(final?'Under the bridge  /  Sunrise':level.name+'  /  District cleared')+'</div><h2>'+name+'</h2><p class="desc">'+line+'</p><p class="earned">District score  '+game.points+' &nbsp; · &nbsp; Moon charms  '+progress.charms.filter(Boolean).length+' / 3 &nbsp; · &nbsp; Keepsakes  '+progress.found.filter(Boolean).length+' / 3</p></div><div class="actions">'+(final?b('Chapters','chapters',true):b('Next district','next',true))+b('Title','title')+'</div>';
}
function storyView(){
 const id=mode==="story"?storyBeats[leaf].image:["watchArt","crewArt","dawnArt"][index];
 const im=images[id],t=worldAge-storyStart;
 const portrait=innerWidth/innerHeight<.94;
 const wideCast=portrait&&(id==="crewArt"||id==="dawnArt");
 const visible=portrait?screenH*.61:screenH;
 ctx.fillStyle="#071216";ctx.fillRect(0,0,view,screenH);
 if(!usable(im))return;
 const focus={bellArt:.38,crewArt:.495,waitingArt:.663,watchArt:.59,dawnArt:.48}[id];
 const z=Math.max(view/im.naturalWidth,visible/im.naturalHeight)*(lightMotion?1:1+.048*ease(clamp(t/10,0,1)));
 const w=im.naturalWidth*z,h=im.naturalHeight*z;
 if(wideCast){
  ctx.save();ctx.globalAlpha=.45;ctx.filter="blur(14px)";ctx.drawImage(im,(view-w)*focus,(visible-h)*.34,w,h);ctx.restore();
  const sw=Math.max(view*1.065,Math.min(view*1.135,visible*1.5));
  const sh=sw*im.naturalHeight/im.naturalWidth,top=Math.max(0,visible*.454-sh*.5);
  ctx.drawImage(im,(view-sw)*.5,top,sw,sh);
  const edge=ctx.createLinearGradient(0,top,0,top+sh);
  edge.addColorStop(0,"#061118b5");edge.addColorStop(.077,"#06111800");edge.addColorStop(.88,"#06111800");edge.addColorStop(1,"#061118b8");
  ctx.fillStyle=edge;ctx.fillRect(0,top,view,sh);
 }else ctx.drawImage(im,(view-w)*focus,(visible-h)*.34,w,h);
 if(!lightMotion){
  if(id!=="dawnArt"){
   ctx.save();ctx.beginPath();ctx.rect(0,0,view,visible);ctx.clip();rain();ctx.restore();
  }else{
   for(let i=0;i<42;i++)glow(view*rand(i+9)+7*Math.sin(t+i),visible*rand(i+44)-t*1.5,1.9,[255,219,153],.38+.23*Math.cos(i+t));
  }
 }
 const fade=ctx.createLinearGradient(0,0,0,screenH);
 fade.addColorStop(0,"#03101514");fade.addColorStop(portrait?.38:.3,"#03101500");
 fade.addColorStop(portrait?.61:.77,portrait?"#071216":"#031015d6");fade.addColorStop(1,"#071216fa");
 ctx.fillStyle=fade;ctx.fillRect(0,0,view,screenH);
}

function panel(type){
 const book=type==="done"||type==="story";
 if(mode!==type&&(mode==="done"||mode==="story"))endMusic();
 $("overlay").classList.toggle("storyMode",book);
 if(book){storyStart=worldAge;$("overlay").classList.remove("friendly");$("overlay").scrollTop=0;}
 const wasTitle=["title","chapters","controlsTitle"].includes(mode);
 const changed=mode!==type;
 const previous=mode;
 mode=type;keys.clear();setLens();
 if(changed){
  sendStatus(false);
  if(type==='play')reportStage(previous==='brief'?'level_start':'resume');
  if(type==='pause'&&previous==='play')reportStage('pause');
 }
 $("overlay").dataset.screen=type;
 if(wasTitle||type==="brief")verticalPan=screenH*.797-floor;
 player.jumpBuffer=0;player.jumpWasDown=false;game.usePressed=false;
 document.querySelectorAll(".touch button.active").forEach(btn=>btn.classList.remove("active"));
 $("hud").hidden=type!=="play";$("overlay").hidden=type==="play";
 citySound();
 if(type==="play")return;
 $("overlay").classList.toggle("center",["brief","pause","controlsPause"].includes(type));
 const b=(label,id,primary=false)=>'<button class="action '+(primary?"primary":"")+'" data-action="'+id+'">'+label+'</button>';
 const rosterLabel='<div class="rosterLabel">Choose your animal</div>';
 let html="";
 if(type==="title"){
  if(changed)titleReset(false);
  html='<div class="edition">Big Bang Arcade</div><h1><img class="paint" alt="Streetlight Strays" src="'+ART.logo+'"></h1>'+rosterLabel+roster()+'<div class="actions">'+b(progress.unlocked?"Continue":"Play now","start",true)+b("Story","storyOpen")+b("Chapters","chapters")+b("Controls","controlsTitle")+"</div>";
 }else if(type==="story"){
  html=storyHTML(b);
 }else if(type==="chapters"){
  html='<div class="kicker">Chapter select</div><h2>After dark</h2><p class="desc">Five snacks in each district. Three hungry kits waiting at home.</p>'+districts.map((d,i)=>'<button class="chapter" '+(i>progress.unlocked?"locked ":"")+'data-action="level'+i+'" '+(i>progress.unlocked?"disabled":"")+'><i>0'+(i+1)+'</i>'+d.name+'<span>'+(i>progress.unlocked?"Locked":progress.charms[i]&&progress.found[i]?"Both found":progress.found[i]?"Keepsake":progress.charms[i]?"Moon charm":"Play")+'</span></button>').join("")+'<div class="actions" style="margin-top:16px">'+b("Back","title")+"</div>";
 }else if(type==="controlsTitle"||type==="controlsPause"){
  html='<div class="kicker">Controls</div><h2>On the move</h2><div class="controls"><b>A / D or ← / →</b><span>Move left or right</span><b>W / S or ↑ / ↓</b><span>Climb or descend at the lit stair ends</span><b>Space</b><span>Tap to hop. Hold to leap. Jump off stairs at any point.</span><b>↓ + Space</b><span>Drop through a platform away from the stairs</span><b>F</b><span>Sniff out the nearest snack or the exit</span><b>Shift</b><span>Dash</span><b>C</b><span>Crouch. Move into ferns to hide.</span><b>E</b><span>Hold to rummage. Tap to talk, lower a bridge, or use an exit.</span><b>Esc</b><span>Pause</span></div>'+b("Back",type==="controlsPause"?"pause":"title",true);
 }else if(type==="brief"){
  html='<div class="kicker">Chapter 0'+(index+1)+' / 03  ·  '+level.time+'</div><h2>'+level.name+'</h2><p class="desc">'+level.briefing+'</p><p class="sideGoal">'+(game.keep.used?'✓ '+game.keep.name+' recovered':'Optional · '+game.keep.tip)+'</p>'+roster()+'<div class="actions">'+b("Head out","resume",true)+b("Title","title")+"</div>";
 }else if(type==="pause"){
  html='<div class="kicker">'+level.name+'</div><h2>Taking cover</h2><p class="desc">'+level.briefing+'</p><p class="sideGoal">'+(game.keep.used?'✓ '+game.keep.name+' recovered':'Optional · '+game.keep.tip)+'</p>'+roster()+'<div class="actions">'+b("Resume","resume",true)+b("Controls","controlsPause")+b("Title","title")+"</div>";
 }else if(type==="done"){
  html=endHTML(b);
 }
 const menu=$("menu");
 menu.innerHTML=html;
 if(book){
  menu.querySelector("h2").setAttribute("tabindex","-1");
  menu.querySelector("h2").focus({preventScroll:true});
  if(!lightMotion)menu.animate([{opacity:0,translate:"0 7px"},{opacity:1,translate:"0 0"}],{duration:360,easing:"ease-out"});
 }
 for(const el of menu.querySelectorAll(".animal")){
  const id=el.dataset.action.slice(7);
  const thumb=el.querySelector("img");
  el.addEventListener("pointerenter",()=>{thumb.src=ART[id+"_hero3"];});
  el.addEventListener("pointerleave",()=>{thumb.src=ART[id+"_hero0"];});
 }
 menu.classList.toggle("enter",changed||!menu.dataset.ready);
 menu.dataset.ready="yes";
 if(type==="chapters"){
  menu.querySelectorAll(".chapter").forEach((button,i)=>{
   const art=ART[districts[i].asset];
   button.style.backgroundImage='linear-gradient(90deg,#0e1a20fa 12%,#1120279e 73%,#0c171ac9),url("'+art+'")';
  });
 }
 if(changed){
  menu.querySelector("h1,h2")?.setAttribute("tabindex","-1");
  menu.querySelector("h1,h2")?.focus({preventScroll:true});
 }
}
function toast(text,duration=3){
 const notice=$("notice");
 notice.textContent=text;notice.hidden=false;game.notice=duration;
 if(!lightMotion){
  notice.getAnimations().forEach(a=>a.cancel());
  notice.animate([{opacity:.15,translate:"0 6px"},{opacity:1,translate:"0 0"}],{duration:210,easing:"ease-out"});
 }
}
function audio(){
 if(progress.mute||audioEngine)return;
 try{audioEngine=new (window.AudioContext||window.webkitAudioContext)();}
 catch{}
}
function sound(notes,kind="sine",volume=.06,gap=.11){
 if(progress.mute||!audioEngine)return;
 const engine=audioEngine;
 if(engine.state==="suspended")engine.resume().catch(()=>{});
 notes.forEach((note,i)=>{
  const begin=engine.currentTime+i*gap;
  const osc=engine.createOscillator(),amp=engine.createGain();
  osc.type=kind;osc.frequency.value=440*2**((note-69)/12);
  amp.gain.setValueAtTime(.0001,begin);amp.gain.exponentialRampToValueAtTime(volume,begin+.028);
  amp.gain.exponentialRampToValueAtTime(.0001,begin+.23);
  osc.connect(amp);amp.connect(engine.destination);osc.start(begin);osc.stop(begin+.25);
 });
}
let friction;
function footSound(material,energy){
 if(!audioEngine||progress.mute||audioEngine.state!=="running")return;
 const a=audioEngine;
 if(!friction){
  friction=a.createBuffer(1,Math.floor(a.sampleRate*.33),a.sampleRate);
  const data=friction.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 }
 const metal=material==="landing"||material==="bridge"||material==="lift";
 const wet=material==="street"||material==="ferry";
 const duration=(wet?.115:metal?.094:.073)*(.74+.22*energy);
 const t=a.currentTime,noise=a.createBufferSource(),amp=a.createGain(),filter=a.createBiquadFilter();
 noise.buffer=friction;
 filter.type="bandpass";filter.Q.value=metal?4:wet?.85:1.25;
 const hz=(metal?1260:wet?2100:480)*(.91+Math.random()*.21);
 filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(hz*.41,t+duration);
 amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(.048*energy,t+.003);
 amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
 noise.connect(filter);filter.connect(amp);amp.connect(a.destination);noise.start(t,.06*Math.random());noise.stop(t+duration+.005);
}
function fail(message){
 clearStairs();player.load=null;player.skid=0;player.reach=0;game.hidden=false;game.scentTime=0;
 game.footY=floor;game.look=0;verticalPan=screenH*.797-floor;player.x=game.checkpoint;player.y=floor;player.vx=player.vy=0;player.onGround=true;
 player.ride=null;player.mantle=null;player.air=0;player.jumpBuffer=0;player.land=0;player.coyote=0;
 game.crawl=null;game.grace=1.55;game.flash=.4;game.seen=0;game.hunger=Math.max(61,game.hunger-13);game.stamina=79;game.hold=0;game.noise=null;
 for(const guard of game.guards){guard.focus=0;guard.x=guard.home;guard.scan=0;}
 keys.delete("KeyE");toast(message);sound([44,39],"triangle",.10);
 camera=clamp(player.x-view*.36,0,Math.max(0,level.length-view));
}
const inGap=x=>level.gaps.some(([a,b])=>x>a+2&&x<b-2);
const onCover=x=>game.cover.some(cx=>Math.abs(x-cx)<37);
function landingSurfaces(x){
 const surfaces=game.platforms.filter(p=>!p.disabled&&x>p.l-species.half&&x<p.r+species.half);
 if(!inGap(x))surfaces.push({y:floor});
 return surfaces;
}
const errands=[
 {name:"Pip’s bell",x:1125,y:142,tip:"Ride the cable basket to recover the bakery bell for Pip.",color:"#ffda84"},
 {name:"Dot’s collar",x:860,y:147,tip:"Pull the striped cord above the first stairs. Dash over the awnings for Dot’s collar.",color:"#8ee7ec"},
 {name:"Moss’s button",x:1776,y:156,tip:"Turn the second valve and board the rising grate to reach Moss’s button.",color:"#b7e9c7"}
];
function setupRoutes(){
 game.fanSpin=0;game.waterline=438;
 game.birds=index===0?[[313,144],[722,241],[724,428],[758,428],[1093,238],[1412,428],[1580,144],[2406,261],[2667,428]].map(([x,y])=>({x,y,start:Infinity,dir:x%2?-1:1})):[];
 game.air={time:0,beat:.84,vapor:[]};game.wind=0;
 game.keep={...errands[index],type:"lost",used:!!progress.found[index]};
 game.effectTime=0;game.bent=new Map();game.look=0;game.footY=floor;game.sway=0;game.kick=0;
 if(index===0){
  const b=game.basket={l:350,r:438,y:144,x:394,type:"basket",moving:true,rideTime:0,motion:0,dest:0};
  game.platforms.push(b,{l:1040,r:1188,y:142,type:"ledge"});
  game.devices.push({x:394,y:144,type:"ride",ready:0},{x:306,y:144,type:"west",ready:0},{x:1065,y:142,type:"east",ready:0});
 }else if(index===1){
  game.canopyUntil=-1;
  game.canopies=[[485,590,202],[637,742,174],[784,917,147]].map(([l,r,y],i)=>({l,r,y,type:"canopy",open:i===2?1:0,disabled:i!==2,order:i}));
  game.platforms.push(...game.canopies,{l:941,r:975,y:274,type:"sign"});
  game.devices.push({x:439,y:231,type:"cord",ready:0});
 }else{
  game.lift=game.platforms.find(p=>p.l===1580);
  Object.assign(game.lift,{moving:true,type:"lift",l:1554,r:1652,y:400,start:-40});
  game.platforms.push({l:1709,r:1836,y:156,type:"ledge"});
 }
}
function routeAction(item){
 if(item.type==="lost"){
  item.used=true;progress.found[index]=true;save();
  game.hunger=100;game.stamina=100;
  toast(item.name+" recovered. Hunger and stamina restored.",3.3);
  burst(item.x,item.y-18,22,"gold");
  sound([62,69,74,78,81],"sine",.067,.086);
  return true;
 }
 if(item.type==="ride"||item.type==="west"||item.type==="east"){
  const b=game.basket;if(b.motion)return true;
  b.from=b.x;b.to=item.type==="west"?394:item.type==="east"?978:b.x>600?394:978;
  b.motion=Math.sign(b.to-b.from);b.rideTime=0;
  if(!b.motion)return true;
  if(item.type==="ride")player.ride=b;
  sound([49,56,63],"triangle",.045,.09);
  toast(item.type==="ride"?"Cable moving. Jump to the far balcony.":"Basket called to this side.",2.1);
  return true;
 }
 if(item.type==="cord"){
  if(game.canopyUntil<=game.time){
   game.canopyUntil=game.time+12;
   sound([68,56,61],"triangle",.052);
   burst(item.x,item.y-26,9,"splash");toast("Awnings open for 12 seconds. Jump across to the striped roof.",2.6);
  }
  return true;
 }
 return false;
}
function enabledRoute(item){
 const b=game.basket;
 if(item.type==="ride")return !b.motion&&player.ride===b;
 if(item.type==="west")return !b.motion&&b.x>600;
 if(item.type==="east")return !b.motion&&b.x<600;
 if(item.type==="cord")return game.canopyUntil<=game.time;
 return true;
}
const ease=t=>t*t*(3-2*t);
function routeMotion(dt){
 const b=game.basket;
 if(b){
  b.prevY=b.y;
  if(b.motion){
   const last=b.x;
   b.rideTime+=dt;
   const t=Math.min(1,b.rideTime/4.6);
   b.x=b.from+(b.to-b.from)*ease(t);
   b.y=144+Math.sin(t*Math.PI)*15;
   b.l=b.x-44;b.r=b.x+44;
   if(player.ride===b){player.x+=b.x-last;player.y=b.y;}
   const control=game.devices.find(d=>d.type==="ride");control.x=b.x;control.y=b.y;
   if(Math.floor((b.rideTime-dt)*4)!==Math.floor(b.rideTime*4)){
    sound([43,55],"triangle",.012,.026);
    burst(b.x-b.motion*15,b.y-53,2,"splash");
   }
   if(t===1){b.motion=0;sound([63,70],"sine",.04);burst(b.x,b.y,5,"splash");}
  }
 }
 if(game.canopies){
  for(const c of game.canopies){
   if(c.order===2)continue;
   const left=game.canopyUntil-game.time;
   const expanding=left>0&&left<12-.28*c.order;
   const last=c.open;
   c.open=clamp(last+dt*(expanding?2.6:-3.1),0,1);
   c.disabled=c.open<.82;
   if(last<.82&&!c.disabled||last>=.82&&c.disabled){
    burst((c.l+c.r)/2,c.y,8,"splash");sound([52+c.order*3],"triangle",.03);
   }
  }
 }
 if(game.lift){
  const p=game.lift,t=game.time-p.start;
  p.prevY=p.y;
  const up=ease(clamp((t-2.2)/2.35,0,1)),down=ease(clamp((t-10.5)/2.35,0,1));
  p.y=400-216*(up-down);
  if(player.ride===p)player.y=p.y;
  if(p.y!==p.prevY&&Math.floor(t*18)!==Math.floor((t-dt)*18)){
   burst(p.l+Math.random()*(p.r-p.l),p.y+10,2,"spray");burst(1603,412,1,"mist");
  }
  if((t>=4.55&&t-dt<4.55)||(t>=12.85&&t-dt<12.85)){
   burst(1603,p.y,9,"spray");sound([45,51],"triangle",.05);
  }
 }
}
function renderRouteDevice(item,x,y){
 const active=enabledRoute(item);
 if(item.type==="ride"){
  if(active)pingMarker(x,y-74,"#f6ce86");
 }else if(item.type==="cord"){
  for(let i=0;i<10;i++)line(x,y-72+i*5,x,y-67+i*5,i%2?"#ecd5ad":"#a34332",3);
  const pull=active?Math.sin(worldAge*3)*1.8:8;
  ctx.strokeStyle="#d9b46a";ctx.lineWidth=2.6;ctx.beginPath();ctx.arc(x,y-18+pull,6,0,7);ctx.stroke();
  if(active)pingMarker(x,y-84,"#ffdd99");
 }else{
  line(x,y-30,x,y,"#263836",4);
  ctx.fillStyle=active?"#e0ba70":"#747672";ctx.fillRect(x-5,y-31,10,9);
  if(active)pingMarker(x,y-44,"#f6ce86");
 }
}
function drawBasket(){
 const b=game.basket;if(!b||camera>1070||camera+view<334)return;
 const left=394-camera,right=978-camera,x=b.x-camera,y=b.y;
 const cable=z=>86+15*Math.sin((z-left)/584*Math.PI);
 for(const post of [left-16,right+16]){
  line(post,78,post,144,"#10191e",4);
  line(post-1,78,post-1,144,"#6a7168",1);
  line(post-13,80,post+13,80,"#152128",6);
 }
 for(const q of [0,-4]){
  for(let a=left-16;a<right+16;a+=11){
   line(a,cable(a)+q,a+11,cable(a+11)+q,"#10181b",2.5);
   line(a,cable(a)+q-1,a+11,cable(a+11)+q-1,"#898078",.65);
  }
 }
 if(!inView(x))return;
 const ty=cable(x);
 for(const k of [-1,1]){
  const ax=x+k*12;
  line(ax,ty,x+k*39,y-2,"#121d20",3);line(ax,ty,x+k*39,y-2,"#afb8a7",.7);
  ctx.save();ctx.translate(ax,ty-5);ctx.rotate(b.x/6);ctx.beginPath();ctx.arc(0,0,6,0,7);
  ctx.fillStyle="#293738";ctx.fill();ctx.strokeStyle="#bd9861";ctx.lineWidth=1.5;ctx.stroke();
  line(-5,0,5,0,"#d4b486",1);ctx.restore();
 }

 asset("sling",x,y+15,90,17);
 const sw=b.motion?Math.sin(Math.PI*b.rideTime/4.6)*Math.cos(3*b.rideTime)*4:1.1*Math.sin(game.time*1.5);
 line(x+36,y+10,x+36+sw,y+21,"#818888",1.05);
 asset("cageLamp",x+36+sw,y+31,8,12);
 glow(x+36+sw,y+25,18,[255,196,111],.46);
 glow(x-37,y+4,17,[243,170,79],.4);
 ctx.fillStyle="#ffda84";ctx.fillRect(x-40,y+1,5,6);
}
function drawCanopy(p){
 const w=(p.r-p.l)*ease(p.open),x=p.l-camera,y=p.y;
 if(!inView(x))return;
 line(x,y-21,x,y+15,"#1b2527",5);
 line(x-2,y-20,x-2,y+13,"#83928a",.8);
 if(w<2){
  line(x,y-4,x+5,y+16,"#a95036",7);line(x,y-5,x+5,y+16,"#e1b385",2);return;
 }
 line(x,y+20,x+w*.43,y+3,"#233230",3);
 const warning=p.order<2&&game.canopyUntil-game.time<3;
 if(w>40&&p.order<2)rainDrain(p.l+w-4,p.y+13,p.y+65,0,false,p.l);

 ctx.save();ctx.beginPath();ctx.rect(x,y-2,w,25);ctx.clip();
 asset("awning",x+(p.r-p.l)/2,y+17,p.r-p.l,18);
 ctx.restore();
 line(x,y,x+w,y,"#f7d4a191",1);
 if(warning)glow(x+w-4,y,20,[255,106,49],.36+.25*Math.sin(worldAge*15));
}
function drawLift(p){
 const x=(p.l+p.r)/2-camera;if(!inView(x))return;
 for(const k of [-1,1]){
  const a=x+25*k;
  line(a,417,a,p.y+4,"#182221",11);line(a-2,417,a-2,p.y+4,"#73857b",4);
  line(a-4,417,a-4,p.y+4,"#bad1b7",.9);
  line(a,418,a,368,"#172624",17);line(a-3,418,a-3,368,"#395247",7);
  line(a-9,368,a+9,368,"#936f49",5);
 }
 const t=game.time-p.start;
 const lit=t<10.5;
 if(lit&&t>0){
  const count=Math.max(1,Math.ceil((10.5-t)*.72));
  for(let i=0;i<count;i++){
   ctx.fillStyle=t>8?"#fda367":"#95ecca";
   ctx.fillRect(x-18+i*5,p.y+12,3,1.6);
  }
 }
 asset("hazard",x,p.y+13,p.r-p.l,14);
 const rgb=lit?[126,240,199]:[236,163,88];
 glow(x,p.y+8,22,rgb,.44);
 ctx.fillStyle="rgb("+rgb+")";ctx.fillRect(x-3,p.y+2,6,6);
}
function drawKeepsake(){
 const o=game.keep,x=o.x-camera,y=o.y-19+Math.sin(worldAge*2.8)*2;
 if(o.used||!inView(x))return;
 glow(x,y,29,[248,207,119],.4);
 ctx.save();ctx.translate(x,y);ctx.rotate(.09*Math.sin(worldAge*3));
 ctx.lineWidth=1.5;ctx.strokeStyle="#fff2ce";ctx.fillStyle=o.color;
 if(index===0){
  ctx.beginPath();ctx.moveTo(-8,5);ctx.bezierCurveTo(-3,2,-9,-8,0,-8);ctx.bezierCurveTo(9,-8,3,2,8,5);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(0,7,2,0,7);ctx.fill();
 }else if(index===1){
  ctx.strokeStyle=o.color;ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,10,5,-.3,0,7);ctx.stroke();
  ctx.fillStyle="#fff0aa";ctx.beginPath();ctx.arc(3,6,3,0,7);ctx.fill();
 }else{
  ctx.beginPath();ctx.arc(0,0,8,0,7);ctx.fill();ctx.stroke();
  ctx.fillStyle="#53655e";for(const i of [-1,1])for(const j of [-1,1])ctx.fillRect(i*2-1,j*2-1,2,2);
 }
 ctx.restore();
 for(let i=0;i<5;i++){
  const a=worldAge*1.6+i*1.257;star(x+16*Math.cos(a),y+15*Math.sin(a),1.7+.9*Math.sin(worldAge*5+i),"#ffeba4");
 }
}

function moveFerry(dt){
 const p=game.ferry;if(!p)return;
 p.prevY=p.y;game.bob=Math.max(0,(game.bob||0)-dt);
 const phase=(1-Math.cos(game.time*1.15))*.5;
 const x=p.source+(p.destination-p.source)*phase, y=(game.surge?389:407)+Math.sin(game.time*2.3)*2.2+Math.sin((.52-game.bob)*13)*game.bob*7;
 if(player.ride===p){player.x+=x-(p.l+p.r)/2;player.y=y;}
 p.l=x-28;p.r=x+28;p.y=y;
}
function availableFlight(direction){
 if(player.stairs)return player.stairs;
 if(!player.onGround||player.mantle||game.crawl)return null;
 const end=direction>0?0:2;
 return level.stairs.find(f=>Math.abs(player.y-f[end+1])<5&&Math.abs(player.x-f[end])<=42);
}
function clearStairs(){
 player.stairs=null;player.stairDir=0;player.stairPos=0;
}
function travelStairs(dt,horizontal){
 const vertical=Number(keys.has("KeyW"))-Number(keys.has("KeyS"));
 let flight=player.stairs;
 if(!flight&&vertical){
  flight=availableFlight(vertical);
  if(flight){
   player.stairs=flight;player.stairPos=vertical>0?0:1;
   player.ride=null;player.vy=0;player.vx=0;game.crouch=false;
   document.querySelector('[data-key="KeyC"]').classList.remove("on");
  }
 }
 if(!flight)return false;
 const [bottomX,bottomY,topX,topY]=flight;
 const orientation=Math.sign(topX-bottomX);
 const length=Math.hypot(topX-bottomX,topY-bottomY);
 const along=vertical||horizontal*orientation;
 const progress=player.stairPos;
 const startX=bottomX+(topX-bottomX)*progress;
 const offset=startX-player.x;
 const step=species.stair*dt;
 player.stairDir=along||player.stairDir;
 game.hidden=false;
 if(Math.abs(offset)>.25){
  const delta=clamp(offset,-step,step);
  player.x+=delta;player.vx=delta/dt;player.face=Math.sign(delta);
  return true;
 }
 player.onGround=true;player.vy=0;player.coyote=.1;
 player.stairPos=clamp(progress+along*step/length,0,1);
 if(along)player.face=orientation*along;
 player.vx=along*orientation*species.stair;
 player.x=bottomX+(topX-bottomX)*player.stairPos;
 player.y=bottomY+(topY-bottomY)*player.stairPos;
 if(along&&((player.stairPos===0&&along<0)||(player.stairPos===1&&along>0))){
  clearStairs();player.vx=0;player.land=.045;
  sound([58,51],"triangle",.021,.032);
 }
 return true;
}
function deployBridge(dt){
 if(!game.deck)return;
 const [l,r,y]=level.bridge;
 game.extension=Math.min(1,game.extension+dt);
 const t=game.extension*game.extension*(3-2*game.extension);
 game.deck.l=game.extendLeft?r-(r-l)*t:l;
 game.deck.r=game.extendLeft?r:l+(r-l)*t;
 game.deck.y=y;
}
// Flash the scent of the closest untouched food in world space.
function sniff(){
 if((game.scentTime>3.8&&!game.scentTarget?.used)||game.crawl)return;
 const candidates=game.snacks>=level.goal?[game.exit]:game.bins.filter(bin=>!bin.used);
 game.scentTarget=candidates.reduce((best,b)=>{
  const separation=o=>Math.hypot(player.x-o.x,(player.y-o.y)*1.25);
  return !best||separation(b)<separation(best)?b:best;
 },null);
 game.scentTime=4.2;
 sound([55,62,67],"sine",.026,.08);
}
function startJump(dir,sprint){
 const dash=clamp((Math.abs(player.vx)-species.walk)/(species.dash-species.walk),0,1);
 const strongRun=progress.animal==="fox"&&dash>.48;
 player.load={age:0,press:0,from:player.y,time:species.drive*(1-.34*dash),speed:species.leap*(game.crouch?.87:1),dir};
 player.vy=-.01;player.launchY=player.y;
 player.onGround=false;player.coyote=0;player.air=0;player.ride=null;
 player.land=0;player.jumpBuffer=0;player.longJump=strongRun;
 player.skid=0;player.reach=0;
 game.stamina=Math.max(0,game.stamina-6);
 clearStairs();
}
function movePlayer(dt){
 const dir=Number(keys.has("ArrowRight")||keys.has("KeyD"))-Number(keys.has("ArrowLeft")||keys.has("KeyA"));
 const sprint=dir!==0&&keys.has("ShiftLeft")&&game.stamina>4&&!game.crouch;
 const held=keys.has("Space");
 if(held&&!player.jumpWasDown)player.jumpBuffer=.145;
 player.jumpWasDown=held;player.jumpBuffer=Math.max(0,player.jumpBuffer-dt);
 player.land=Math.max(0,player.land-dt);
 player.skid=Math.max(0,player.skid-dt);
 player.reach=Math.max(0,player.reach-dt);
 game.stamina=clamp(game.stamina+dt*(sprint&&!player.stairs?-25:20),0,100);
 game.hunger=clamp(game.hunger-dt*(sprint?1.05:game.crouch?.47:.60),0,100);
 if(game.hunger<=0){fail("Too hungry to keep going. Back at your last safe spot.");return false;}
 if(game.crawl)return false;
 if(player.mantle){
  const m=player.mantle;m.t+=dt;
  const f=clamp(m.t/(progress.animal==="tabby"?.17:.26),0,1);
  player.x=m.fromX+(m.x-m.fromX)*f*f*(3-2*f);
  player.y=m.fromY+(m.y-m.fromY)*(1-(1-f)**2);
  if(f>=1){
   player.mantle=null;player.onGround=true;player.vy=0;player.vx*=.35;player.land=.075;player.air=0;
  }
  return false;
 }
 if(player.onGround)player.coyote=.10;
 else player.coyote=Math.max(0,player.coyote-dt);
 const wantsJump=player.jumpBuffer>0&&!player.load&&(player.onGround||player.coyote>0)&&game.stamina>=6;
 if(!wantsJump&&travelStairs(dt,dir))return false;
 if(wantsJump){
  const drop=keys.has("KeyS")&&player.onGround&&!availableFlight(-1)&&
    landingSurfaces(player.x).some(p=>Math.abs(p.y-player.y)<1&&["ledge","landing","bridge","canopy","basket","lift","sign"].includes(p.type));
  if(drop){
   player.y+=2;player.vy=38;player.air=0;player.jumpBuffer=0;player.coyote=0;
   player.onGround=false;player.ride=null;player.longJump=false;player.land=0;
  }else startJump(dir,sprint);
 }
 const speed=game.crouch?species.sneak:sprint?species.dash:species.walk;
 const airControl=player.longJump&&sprint?1.065:1;
 const turning=dir&&Math.sign(player.vx)===-dir;
 if(player.onGround&&!player.load&&(!dir||turning)&&Math.abs(player.vx)>species.walk*1.32&&!player.skid){
  player.skid=.105;
  if(player.y>floor-2)burst(player.x+player.face*species.half,floor,9,"splash",player.vx*.23);
 }
 const accel=player.onGround?(dir?(turning?species.drag*.9:species.drag):player.skid?13:23):
    player.load?species.drag+4:turning?4.2:dir?6.4:5.1;
 player.vx=smooth(player.vx,dir*speed*airControl,dt,accel);
 if(dir&&(!turning||Math.abs(player.vx)<species.walk*.5))player.face=dir;
 const dx=player.vx*dt,oldX=player.x;
 let next=clamp(oldX+dx,38,level.length-38);
 const hw=species.half;
 for(const p of game.platforms){
  if(p.type!=="crate"||player.y<=p.y+3)continue;
  if(dx>0&&oldX<=p.l&&next+hw>p.l)next=p.l-hw;
  if(dx<0&&oldX>=p.r&&next-hw<p.r)next=p.r+hw;
 }
 if(level.gate&&game.gateLift<.88&&player.y>floor-146){
  const gate=level.gate;
  if(oldX<gate&&next>gate-hw-6)next=gate-hw-6;
  if(oldX>gate&&next<gate+hw+6)next=gate+hw+6;
 }
 player.x=next;
 if(player.onGround&&!player.load)player.vx=(next-oldX)/dt;
 // Power is set while the paws are pushing against the ground. Once in the
 // air, all four animals follow the same gravitational acceleration.
 let airDt=dt;
 if(player.load){
  const m=player.load;m.age+=dt;
  if(held)m.press+=dt;
  if(m.age<m.time)return false;
  player.launchSpeed=m.speed*(.775+.225*clamp(m.press/m.time,0,1));
  player.vy=-player.launchSpeed;
  if(player.longJump)player.vx*=1.06;
  airDt=m.age-m.time;player.load=null;
  if(player.y>floor-3)burst(player.x-player.face*species.half,player.y,6,"splash",-player.vx*.23);
  sound([49+runnerIDs.indexOf(progress.animal)*2],"triangle",.022,.05);
 }
 const surfaces=landingSurfaces(player.x);
 if(player.onGround){
  const tread=surfaces.find(p=>Math.abs(player.y-p.y)<.8)||surfaces.find(p=>Math.abs(player.y-p.y)<=4);
  if(tread){player.y=tread.y;player.ride=tread.moving?tread:null;}
 }
 const before=player.y;
 const stays=player.onGround&&surfaces.some(p=>Math.abs(before-p.y)<.8);
 if(!stays){
  player.onGround=false;player.ride=null;player.air+=airDt;
  player.y+=player.vy*airDt+.5*gravity*airDt*airDt;player.vy+=gravity*airDt;
  if(player.vy>=0){
   const hits=surfaces.filter(p=>before<=Math.max(p.prevY||0,p.y)+.15&&player.y>=p.y).sort((a,b)=>a.y-b.y);
   if(hits.length){
    const surface=hits[0],impact=player.vy;
    player.y=surface.y;player.vy=0;player.onGround=true;player.air=0;player.ride=surface.moving?surface:null;
    player.longJump=false;
    if(impact>114){
     player.land=species.land*clamp(impact/334,.66,1.35);
     touchDown(surface,impact);
     footSound(surface.type||"street",clamp(impact/274,.48,2)*(progress.animal==="tabby"?.62:1));
    }
   }else if(dir&&player.air>.15){
    const edge=game.platforms.find(p=>{
     if(p.moving||p.disabled||player.y<p.y+2||player.y>p.y+species.grip)return false;
     return dir===1?oldX<p.l+9&&player.x>p.l-hw-8&&player.x<p.l+12:oldX>p.r-9&&player.x<p.r+hw+8&&player.x>p.r-12;
    });
    if(edge){
     player.mantle={fromX:player.x,fromY:player.y,x:dir===1?edge.l+hw+3:edge.r-hw-3,y:edge.y,t:0};
     player.ride=null;player.vy=0;player.face=dir;
    }
   }
  }
 }
 game.hidden=game.crouch&&player.onGround&&player.y>floor-10&&onCover(player.x);
 if(player.y>floor+13&&inGap(player.x)&&game.grace<=0){fail("You slipped into the channel. Catch a plank or take the stairs.");return false;}
 if(player.y>height+45){fail("Back on dry ground.");return false;}
 if(game.surge&&inGap(player.x)&&player.y>410&&game.grace<=0){fail("The surge swept you back. Stay above the waterline.");return false;}
 for(const x of level.checkpoints){
  if(player.x>=x&&x>game.lastCheckpoint&&!inGap(player.x)){
   game.lastCheckpoint=x;game.checkpoint=x;game.checkTime=game.time;burst(player.x,player.y-15,6,"spark");if(game.notice<.2)toast("Safe spot reached",1.3);
  }
 }
 return sprint;
}

function traffic(){
 if(!level.road){game.car=null;return;}
 const [left,right]=level.road, cycle=game.time%8.3, passes=Math.floor(game.time/8.3), dir=passes%2===0?-1:1;
 if(cycle>=4.45&&cycle<7.2&&(game.holdTraffic<=game.time||game.car)){
  const t=(cycle-4.45)/2.75;
  game.car={x:dir>0?left-130+t*(right-left+260):right+130-t*(right-left+260),dir};
 }else game.car=null;
 const warning=cycle>=3.7&&cycle<4.45&&game.holdTraffic<=game.time;
 if(warning&&!game.roadWarning&&player.x>left-245&&player.x<right+210)sound([46,46],"triangle",.12,.18);
 game.roadWarning=warning;
 if(game.car&&player.x>left-14&&player.x<right+14&&Math.abs(game.car.x-player.x)<91&&player.y>floor-60&&game.grace<=0)fail("Too close to traffic. Wait at the curb for the headlights to pass.");
}
function water(){
 if(!level.gaps.length)return;
 const phase=game.time%9.3, enabled=game.waterHold<=game.time, rising=enabled&&phase>5.15&&phase<6.4;
 if(rising&&!game.waterRising)sound([36,38],"sine",.10,.29);
 game.waterRising=rising;game.surge=enabled&&phase>=6.4&&phase<8.85;
}
function watch(dt,sprinting){
 let gain=0;
 for(const guard of game.guards){
  const gap=Math.abs(player.x-guard.x);
  const sameHeight=player.y>=floor-63;
  const front=guard.dir*(player.x-guard.x)>0;
  const sees=sameHeight&&!game.hidden&&(gap<33||(front&&gap<169)||(sprinting&&gap<65));
  if(sees){guard.focus=1.3;guard.target=player.x;guard.scan=0;}
  else if(game.noise&&Math.abs(guard.x-game.noise.x)<game.noise.radius){
   guard.focus=1.7;guard.target=game.noise.x;guard.scan=0;
  }
  guard.focus=Math.max(0,guard.focus-dt);
  guard.scan=Math.max(0,guard.scan-dt);
  guard.warn=sees;
  if(guard.focus>0&&Math.abs(guard.target-guard.x)>12)guard.dir=Math.sign(guard.target-guard.x);
  if(guard.focus===0&&guard.scan===0&&((guard.x<=guard.min&&guard.dir<0)||(guard.x>=guard.max&&guard.dir>0))){
   guard.dir*=-1;guard.scan=.47;
  }
  const speed=guard.focus>0?76:44;
  guard.moving=!guard.scan&&(!guard.focus||Math.abs(guard.target-guard.x)>12);
  guard.stopped=guard.moving?0:(guard.stopped||0)+dt;
  if(guard.moving){
   const last=guard.march;
   guard.x+=guard.dir*speed*dt;guard.march+=speed*dt;
   if(Math.floor(guard.march/40)!==Math.floor(last/40)&&inView(guard.x-camera)){
    burst(guard.x+guard.dir*11,floor,4,"splash",guard.dir*7,.68);
    burst(guard.x+guard.dir*11,floor,1,"ripple",0,.9);
    if(gap<178)footSound("street",.78*(1-gap/178));
   }
  }
  guard.x=clamp(guard.x,guard.min-190,guard.max+190);
  if(sees)gain=Math.max(gain,(gap<65?1.26:.64)*species.notice);
 }
 game.seen=clamp(game.seen+(gain||-(game.hidden?.85:.52))*dt,0,1);
 if(game.seen>=1&&game.grace<=0)fail("Spotted by the night watch. Try the ferns or an overhead route.");
 if(game.noise&&(game.noise.timer-=dt)<=0)game.noise=null;
}
function target(){
 if(game.crawl||player.stairs||player.mantle)return null;
 const objects=[...game.bins.filter(o=>!o.used),...game.devices,...game.tunnels,game.friend,game.exit];
 if(!game.charm.used)objects.push(game.charm);
 if(!game.keep.used)objects.push(game.keep);
 let next=null,d=52;
 for(const item of objects){
  if(!enabledRoute(item))continue;
  if(item.type==="lost"&&(!player.onGround||Math.abs(item.y-player.y)>9))continue;
  if(item.type==="winch"&&game.deck)continue;
  if(item.type==="latch"&&game.gateOpen)continue;
  const gap=Math.hypot(item.x-player.x,(item.y-player.y)*1.1);
  if(["bin","tunnel","latch"].includes(item.type)&&Math.abs(item.y-player.y)>32)continue;
  const range=item.type==="bin"&&item.y===floor?52:item.type==="ride"?51:item.type==="exit"?49:40;
  if(gap<d&&gap<range){d=gap;next=item;}
 }
 return next;
}
function finish(){
 // Each completed district stands alone so chapter retries never stack points.
 game.points=100*(index+1)+game.snacks*60+(game.charm.used?150:0)+(game.keep.used?200:0)
    +Math.max(0,300-Math.floor(game.time))+Math.round(clamp(game.hunger,0,100));
 reportStage('level_complete');
 if(index===2)reportStage('victory');
 tellArcade('score',{score:game.points});
 progress.unlocked=Math.max(progress.unlocked,Math.min(2,index+1));
 if(index===2)progress.complete=true;
 save();panel("done");if(index===2)storyMusic(1);else sound([48,55,60,64,67],"triangle",.08,.12);
}
function doAction(item){
 player.reach=.19;
 if(routeAction(item))return;
 if(item.type==="bin"){
  item.used=true;
  game.find={bin:item,age:0,side:item.side||player.face,start:player.x,quiet:game.crouch};
  game.snacks++;
  $("objective").classList.remove("updated");
  void $("objective").offsetWidth;
  $("objective").classList.add("updated");game.hunger=Math.min(100,game.hunger+29);
  if(!game.crouch)game.noise={x:item.x,timer:1.1,radius:species.noise};
  burst(item.x,item.y-(item.y===floor?61:36),12,"crumb");
  if(game.snacks===level.goal)toast(index===2?"You have enough food. Reach the den.":"You have enough food. Keep right to the exit.",3.5);
  else toast(["A rain-soaked bun.","Apple slices.","A pocket of crackers.","Half a cinnamon roll.","A soft pretzel."][(game.snacks-1)%5],2.2);
  sound(game.crouch?[53,62]:[47,54,62],"triangle",.075,.065);
 }else if(item.type==="exit"){
  if(game.snacks>=level.goal)finish();
  else toast("Find "+(level.goal-game.snacks)+" more "+(level.goal-game.snacks===1?"snack":"snacks")+" before leaving.");
 }else if(item.type==="friend"){
  item.reply=game.time;
  if(!item.spoken){game.hunger=Math.min(100,game.hunger+10);item.spoken=true;}
  toast(level.friend[1]+" · "+(game.keep.used?level.friend[2]:game.keep.tip),5.5);
  sound([60,65], "sine",.042,.08);
 }else if(item.type==="tunnel"){
  if(!game.crouch||!player.onGround){toast("Crouch at the grate to squeeze through.");return;}
  player.face=Math.sign(item.destination-item.x);player.vx=player.vy=0;player.ride=null;game.seen=0;
  game.crawl={time:0,origin:player.x,mouth:item.x,exit:item.destination};
  sound([47,51],"triangle",.045);
 }else if(item.type!=="charm"){
  if(item.ready>game.time){toast("Give it a moment.",1.2);return;}
  if(item.type==="winch"){
   if(game.deck)return;
   const [l,r,y]=level.bridge;
   game.extendLeft=item.x>(l+r)/2;
   const start=game.extendLeft?r:l;
   game.deck={l:start,r:start,y,type:"bridge"};
   game.platforms.push(game.deck);
   toast("Bridge lowered. You can cross in either direction.",2.1);
   sound([43,49,50,55],"triangle",.06,.18);
  }else if(item.type==="decoy"){
   game.throw={start:item.x,end:item.x+player.face*152,age:0};item.ready=game.time+7;
   burst(item.x,item.y-24,8,"spark");toast("Bottle tossed. Move while the watch investigates.");sound([69,62,77],"triangle",.065,.12);
  }else if(item.type==="signal"){
   game.holdTraffic=game.time+10;item.ready=game.time+11;
   toast("Crossing signal on. Wait for the lane to clear.");sound([58,65],"sine",.05);
  }else if(item.type==="latch"){
   if(!game.gateOpen){game.gateOpen=true;toast("Market shutter opened");sound([43,49,56],"triangle",.07);}
  }else if(item.type==="valve"){
   burst(item.x,item.y-26,12,"spray",player.face*19,.66);game.waterHold=game.time+13;game.surge=false;game.waterRising=false;item.ready=game.time+14;
   if(item.x===1500){
    game.lift.start=game.time;toast("Valve open. Jump right onto the striped lift before it rises.",3.4);
   }else toast("Flow diverted for 13 seconds.");sound([44,52],"triangle",.065);
  }
 }else{
  item.used=true;progress.charms[index]=true;save();toast("Moon charm found");sound([67,74,81],"sine",.07,.09);
 }
}
function rummageTime(){return species.search*(game.crouch?1.54:1);}
function action(dt){
 const tapped=game.usePressed;game.usePressed=false;
 active=target();
 if(active!==game.holding){game.holding=active;game.hold=0;}
 if(!active)return;
 if(active.type==="bin"&&(!player.onGround||Math.abs(player.vx)>46)){
  game.hold=0;
  return;
 }
 if(keys.has("KeyE")||tapped){
  if(active.type==="bin"&&game.hold===0)active.side=Math.sign(active.x-player.x)||player.face;
  game.hold+=dt;
  if(active.type==="bin"&&Math.abs(active.x-player.x)>9)player.face=Math.sign(active.x-player.x);
  const needed=active.type==="bin"?rummageTime():0;
  if(game.hold>=needed){
   keys.delete("KeyE");doAction(active);game.hold=0;active=target();
  }
 }else game.hold=0;
}
function moveCrawl(dt){
 const crawl=game.crawl;if(!crawl)return;
 const previous=crawl.time;crawl.time+=dt;game.grace=.5;game.hidden=true;
 if(crawl.time<.23)player.x=crawl.origin+(crawl.mouth-crawl.origin)*(crawl.time/.23);
 else{
  player.x=crawl.exit+player.face*20*clamp((crawl.time-.23)/.28,0,1);
  if(previous<.23)camera=clamp(player.x-view*.43,0,Math.max(0,level.length-view));
 }
 if(crawl.time>=.51){game.crawl=null;toast("Through the crawlspace",1.8);}
}
const cycles={
 walk:Array.from({length:8},(_,i)=>"amble"+(i+1)),
 run:Array.from({length:8},(_,i)=>"bound"+(i+1)),
 creep:["stalk1","stalk2","stalk3","stalk4"],
 up:["up1","up2","up3","up4","up3","up2"],
 down:["down1","down2","down3","down4","down3","down2"],
 quietSearch:["creep1","crouch","creep2"],search:["rummage","search1","search2","search1"]
};
const jumpTiming={
 raccoon:{gather:.048,stretch:.72,extend:.28,fold:.27,reach:.65,center:24},
 tabby:{gather:.052,stretch:.68,extend:.32,fold:.24,reach:.58,center:23},
 fox:{gather:.036,stretch:.74,extend:.41,fold:.37,reach:.64,center:27},
 opossum:{gather:.061,stretch:.69,extend:.28,fold:.22,reach:.56,center:17}
};
function airbornePose(){
 // The velocity thresholds follow the arc, including interrupted hops and falls.
 const phase=player.vy/player.launchSpeed;
 const timing=jumpTiming[progress.animal];
 if(player.load)return "coil";
 if(phase<-timing.stretch)return "launch";
 if(phase<-timing.extend)return "rise";
 if(phase>0){
  const distance=player.vy*.09+.5*gravity*.09*.09;
  if(landingSurfaces(player.x).some(p=>p.y>=player.y&&p.y<=player.y+distance))return "brace";
 }
 if(phase<timing.fold)return player.longJump||Math.abs(player.vx)>species.walk*.95?"soar":"jump";
 if(phase<timing.reach)return "fall";
 return "brace";
}
function motionState(running){
 if(game.crawl)return "squeeze";
 if(player.mantle)return "climb";
 if(player.stairs)return player.stairDir>0?"up":"down";
 if(!player.onGround)return airbornePose();
 if(game.hold>.035&&active?.type==="bin"&&Math.abs(player.vx)<45)return game.crouch?"quietSearch":"search";
 if(player.land>species.land*.44)return "land";
 if(player.skid>.035)return "land";
 if(player.reach>.065&&Math.abs(player.vx)<25&&!game.crouch)return "sniff";
 if(game.scentTime>3.65&&Math.abs(player.vx)<15)return "sniff";
 if(game.crouch)return Math.abs(player.vx)>14?"creep":"crouch";
 if(Math.abs(player.vx)<20)return "idle";
 return running&&Math.abs(player.vx)>species.walk*.93?"run":"walk";
}
function animatePlayer(dt,running){
 const motion=motionState(running);
 if(motion!==player.motion){
  if(["up","down","run","walk","creep"].includes(motion)){
   player.stride=0;player.step=-1;
  }
  player.motion=motion;player.idle=0;
 }
 player.idle+=dt;
 if(motion==="squeeze"){player.pose="stalk"+(Math.floor(player.idle*12)%4+1);return;}
 const moving=["walk","run","creep","up","down"].includes(motion);
 if(moving){
  const gallop=motion==="run";
  let stride=gallop?species.gallop/8:motion==="walk"?species.step*.5:species.step*.75;
  if(player.stairs){
   const [a,b,c,d]=player.stairs;
   stride=Math.hypot(c-a,d-b)/(2*Math.ceil(Math.abs(d-b)/8));
  }
  player.stride+=Math.abs(player.vx)*dt/stride;
  const step=Math.floor(player.stride);
  if(step!==player.step){
   player.step=step;
   const contact=gallop?step%4===1:motion==="walk"?step%4===0:step%2===0;
   if(contact&&Math.abs(player.vx)>8){
    const front=gallop?step%8===1:motion==="walk"?step%8===0:step%4===0;
    const paw=player.x+(front?1:-1)*species.half*player.face;
    if(player.y>floor-3){
     burst(paw,player.y,gallop?5:game.crouch?1:2,"splash",-player.vx*.26,gallop?.85:.54);
     burst(paw,player.y,1,"ripple",0,gallop?1:.53);
    }
    if(player.stairs&&step%4===0)burst(player.x,player.y,1,"splash",-player.vx*.08,.25);
    if(!game.crouch)footSound(player.stairs?"landing":player.y===floor?"street":player.ride?.type||"ledge",(gallop?.76:.4)*Math.sqrt(species.mass/5));
   }
  }
 }
 const cycle=cycles[motion];
 if(cycle){
  const frame=moving?Math.floor(player.stride):Math.floor(player.idle*10);
  player.pose=cycle[frame%cycle.length];
 }else if(motion==="idle"){
  const loop=player.idle%5.1;
  player.pose=loop>3.5&&loop<4.03||loop>4.24&&loop<4.53?"sniff":"idle";
 }else if(motion==="climb"&&player.mantle.t>.145)player.pose="coil";
 else player.pose=motion;
}
function follow(dt){
 // Hold a little space in front of the nose. Change framing on a turn gradually.
 const ratio=clamp(player.vx/species.walk,-1,1);
 const lead=player.stairs?0:clamp(view*.13,32,113)*(Math.abs(ratio)>.12?ratio:player.face*.37);
 game.look=smooth(game.look,lead,dt,3.2);
 const target=clamp(player.x+game.look-view*.46,0,Math.max(0,level.length-view));
 camera=smooth(camera,target,dt,view<350?12:7.5);
 if(player.onGround||player.stairs||player.y>game.footY)game.footY=player.y;
 const high=clamp((game.footY-player.y)*.31,0,44);
 const low=screenH*.797-floor;
 const aim=clamp(screenH*.525-game.footY+high,low,117);
 verticalPan=smooth(verticalPan,aim,dt,player.vy>160?10:5.8);
 verticalPan=Math.min(verticalPan,screenH*.86-player.y);
}

function update(dt){
 game.time+=dt;game.grace=Math.max(0,game.grace-dt);game.flash=Math.max(0,game.flash-dt);
 if(game.notice>0&&(game.notice-=dt)<=0)$("notice").hidden=true;
 game.scentTime=Math.max(0,game.scentTime-dt);
 water();moveFerry(dt);routeMotion(dt);moveCrawl(dt);deployBridge(dt);
 const running=movePlayer(dt);
 boardEffects(dt);traffic();watch(dt,running);action(dt);
 game.wind=smooth(game.wind,running||!player.onGround?1:0,dt,running?1.7:.48);
 updateRummage(dt);
 game.gateLift=smooth(game.gateLift,game.gateOpen?1:0,dt,5);
 stepParticles(dt);animatePlayer(dt,running);follow(dt);
}
function asset(id,x,y,w,h,dir=1,opacity=1){
 const img=images[id];
 if(!usable(img))return;
 ctx.save();ctx.globalAlpha=opacity;ctx.translate(x,y);ctx.scale(dir,1);
 if(id==="launch")ctx.drawImage(img,0,0,img.naturalWidth,270,-w/2,-h,w,h);
 else ctx.drawImage(img,-w/2,-h,w,h);
 ctx.restore();
}
function glow(x,y,r,rgb,opacity){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,"rgba("+rgb.join(",")+","+opacity+")");g.addColorStop(1,"rgba("+rgb.join(",")+",0)");
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function shadow(x,y,w,h,alpha=.48){
 ctx.save();ctx.translate(x,y);ctx.scale(1,h/w);
 const g=ctx.createRadialGradient(0,0,w*.13,0,0,w);
 g.addColorStop(0,"rgba(3,8,10,"+alpha+")");g.addColorStop(1,"#03080a00");ctx.fillStyle=g;ctx.fillRect(-w,-w,w*2,w*2);ctx.restore();
}
function mirrorPerspective(id,x,y,w,h,dir,alpha=.12){
 const img=images[id];if(!usable(img))return;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,-.53);ctx.globalAlpha=alpha;ctx.filter="blur(1.5px)";
 ctx.drawImage(img,-w/2,-h,w,h);ctx.restore();
}
function background(name,scroll){
 const img=images[name], wide=name==="sewer"?660:930, variant=name==="sewer"?23:name==="market"?21:0;
 ctx.fillStyle="#101719";ctx.fillRect(0,0,view,height);
 if(usable(img)){
  const first=Math.floor(scroll/wide), last=Math.floor((view+scroll)/wide);
  for(let n=first;n<=last;n++){
   const left=n*wide-scroll;
   ctx.save();ctx.translate(left,0);
   if(n%2!==0){ctx.translate(wide,0);ctx.scale(-1,1);}
   if(name==="market"&&verticalPan>20)roofline(wide,-variant);
   if(name==="sewer")ctx.drawImage(img,img.naturalWidth*.152,0,img.naturalWidth*.692,img.naturalHeight,0,-variant,wide+1,620);
   else ctx.drawImage(img,0,-variant,wide+1,620);
   ctx.restore();
  }
 }
 const fade=ctx.createLinearGradient(0,0,0,height);
 fade.addColorStop(0,"#12181b52");fade.addColorStop(.43,"#18252b00");fade.addColorStop(.79,"#07131800");fade.addColorStop(1,"#07131880");
 ctx.fillStyle=fade;ctx.fillRect(0,0,view,height);
}
function pingMarker(x,y,color,opacity=.9){
 ctx.save();ctx.globalAlpha=opacity;ctx.translate(x,y+Math.sin(worldAge*3.4+x*.01)*3);
 ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=8;
 ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(4,0);ctx.lineTo(0,4);ctx.lineTo(-4,0);ctx.closePath();ctx.fill();ctx.restore();
}
function wood(l,r,y,kind){
 const w=r-l;
 const material=kind==="ferry"?"raft":kind==="sign"?"hazard":index===2?"iron":"timber";
 const height=kind==="ferry"?12:clamp(w*.19,10,22);
 asset(material,l+w/2,y+height-2,w,height);
}
function channel(l,r){
 const top=game.waterline;
 const w=r-l;
 const wash=ctx.createLinearGradient(0,top-2,0,top+48);
 wash.addColorStop(0,game.surge?"#85c5b38a":"#19393475");
 wash.addColorStop(.24,game.surge?"#427f706b":"#122d2c4c");
 wash.addColorStop(1,"#102f2d00");
 ctx.fillStyle=wash;
 ctx.beginPath();ctx.moveTo(l,top+12);
 for(let x=l;x<=r;x+=4)ctx.lineTo(x,top+Math.sin(x*.064-worldAge*4.7)*(game.surge?3.4:1.1));
 ctx.lineTo(r,top+48);ctx.lineTo(l,top+48);ctx.closePath();ctx.fill();
 for(const edge of [l,r]){
  const lip=ctx.createLinearGradient(edge-12,0,edge+12,0);
  lip.addColorStop(0,"#07131300");lip.addColorStop(.5,"#a1bfa55c");lip.addColorStop(1,"#07131300");
  ctx.fillStyle=lip;
  ctx.beginPath();ctx.moveTo(edge-11,floor);ctx.lineTo(edge+9,floor);ctx.lineTo(edge+8,top+18);ctx.lineTo(edge-13,top+13);ctx.closePath();ctx.fill();
 }
 const foam=ctx.createLinearGradient(l,0,r,0);
 foam.addColorStop(0,"#9cdcca00");foam.addColorStop(.15,game.surge?"#b2ebd2c4":"#89b5a858");foam.addColorStop(.87,game.surge?"#b2ebd2c4":"#89b5a858");foam.addColorStop(1,"#9cdcca00");
 ctx.strokeStyle=foam;ctx.lineWidth=game.surge?1.7:.9;
 ctx.beginPath();ctx.moveTo(l,top);
 for(let x=l;x<=r;x+=3)ctx.lineTo(x,top+Math.sin(x*.064-worldAge*4.7)*(game.surge?3.4:1.1));
 ctx.stroke();
 for(let n=0;n<27;n++){
  const xx=l+((n*53+worldAge*(game.surge?81:25))%w), yy=top+3+(n*7)%29;
  const alpha=(1-(yy-top)/33)*(game.surge?.57:.23);
  ctx.strokeStyle="rgba(151,218,198,"+alpha+")";ctx.lineWidth=.75;
  ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(Math.min(r,xx+7+4*Math.sin(n+worldAge)),yy+Math.sin(n*.4));ctx.stroke();
 }
}
function renderWatch(guard,x){
 const stopped=guard.stopped||0;
 const frame=guard.moving?[0,1,2,7,4,5,6,3][Math.floor(guard.march/10)%8]:guard.focus>0?stopped>.47?11:stopped>.21?10:9:guard.scan>.26?8:9;
 const id="patrol"+frame,img=images[id];
 if(!usable(img))return;
 const s=145/394;
 const w=img.naturalWidth*s,h=img.naturalHeight*s;
 const v=guard.dir;
 const alert=guard.warn;
 const lampX=x+v*w*[.11,.08,.23,.23,.11,.10,.09,.06,.12,.12,.30,.38][frame];
 const lampY=floor-h*[.429,.448,.45,.47,.45,.44,.46,.46,.45,.43,.395,.25][frame];
 const pulse=lightMotion?0:Math.sin(game.time*3.3+guard.home)*9;
 const beamEnd=x+v*(alert?140:163+pulse);
 const beam=ctx.createLinearGradient(lampX,lampY,beamEnd,floor);
 beam.addColorStop(0,alert?"#ffd19eab":"#ffeeaf78");beam.addColorStop(.8,"#ffdd9940");beam.addColorStop(1,"#ffeabc01");
 ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(lampX,lampY);
 ctx.lineTo(beamEnd+v*10,floor-29+pulse);
 ctx.lineTo(beamEnd+v*41,floor+9);ctx.lineTo(beamEnd-v*76,floor+5);
 ctx.closePath();ctx.fill();
 ctx.save();ctx.translate(beamEnd-v*26,floor+1);ctx.scale(1,.135);
 glow(0,0,68,[255,221,154],alert?.38:.23);ctx.restore();
 shadow(x,floor,38,7,.65);
 mirrorPerspective(id,x,floor,w,h,v,.16);
 asset(id,x,floor,w,h,v);
 glow(lampX,lampY,10,[255,203,99],.63);
 glow(lampX,lampY,3,[255,249,211],.95);
 if(alert){
  const y=floor-h-9+Math.sin(stopped*8)*2;
  glow(x,y,12,[255,137,89],.47);
  line(x,y-6,x,y+1,"#ffd7a6",2.8);line(x,y+3.5,x,y+6,"#ffe9b1",2.8);
 }
}
function renderFriend(x,y){
 const a=game.friend;
 const near=Math.abs(a.x-player.x)<92&&player.y>floor-60;
 const t=game.time,answer=t-(a.reply??-10),facing=player.x<a.x?-1:1;
 const loop=(answer<1.15?answer:t%4.4);
 let num=0,dy=0,dx=0;
 if(index===0){
  if(loop<.81&&(answer<1||!near)){
   num=4+[0,1,2,3,2,1][Math.floor(loop*17)%6];
   dy=Math.sin(loop*Math.PI/.81)*(answer<1?29:14);
  }else num=near?1:[0,1,0,2,3,2,0][Math.floor(t*4.1)%7];
 }else if(index===1){
  num=8+(answer<1.1?(answer<.4?1:2):near?0:[0,0,1,1,2,2,3,3,2][Math.floor(t*1.94)%9]);
 }else{
  const jump=loop/.51;
  num=jump<1?jump<.13?13:jump<.74?15:14:12;
  if(jump<1){dy=4*jump*(1-jump)*23;dx=facing*Math.sin(Math.PI*jump)*9;}
 }
 const name="pal"+num,im=images[name];
 if(!usable(im))return;
 const scale=[.086,.12,.073][index];
 const w=im.naturalWidth*scale,h=im.naturalHeight*scale;
 shadow(x+dx,y,12,3,.53);
 asset(name,x+dx,y-dy,w,h,facing);
 if(answer<.82){
  const u=answer/.82;
  for(let i=0;i<3;i++)star(x+dx+9*(i-1),y-h-dy-5-10*u+Math.sin(i*2)*3,(1-u)*3,"#ffe29b");
 }else if(!a.spoken)pingMarker(x,y-dy-[31,47,21][index],"#b1e1e8",.78);
}
function backDetail(key,worldX,y,w,h,d=1,a=.94){
 const x=worldX-camera;
 if(inView(x))asset(key,x,y,w,h,d,a);
}
function rainDrain(worldX,top,bottom,width,flow,phase){
 const x=worldX-camera;
 if(!inView(x))return;
 if(width>0&&index!==2){
  line(x,top-width*1.55,x,top-width*2.7,"#1e1b1b",width*.71);
  line(x-width*.23,top-width*1.55,x-width*.23,top-width*2.7,"#65554a",width*.1);
 }
 const end=bottom-top;
 if(width>0)asset("spout",x,top+3,width,width*1.65);
 for(let i=0;i<(flow?20:4);i++){
  const f=(rand(phase+i+9)+game.time*(flow?1.5:.94))%1;
  const x1=x+(rand(i+11)-.5)*(flow?13:1.6);
  if(f<.76){
   const h=(f/.76)**2;
   line(x1,top+h*end,x1+.5,top+h*end-Math.min(h*end,2+h*(flow?29:11)),"#c2ebfb72",flow?1.4:.83);
  }else{
   const q=(f-.76)/.24;
   ctx.strokeStyle="rgba(192,226,236,"+(.46*(1-q))+")";ctx.lineWidth=.7;
   ctx.beginPath();ctx.ellipse(x1,bottom,1+q*10,.33+q*2,0,0,7);ctx.stroke();
  }
 }
}
function driftingLeaves(){
 const t=game.time;
 for(let i=0;i<96;i++){
  const ground=rand(i+409)*level.length,x=ground-camera;
  if(!inView(x))continue;
  const gust=(t*.14+rand(i+18))%1,y=floor+rand(i+819)*29;
  const distance=ground-player.x;
  const wind=Math.abs(distance)<65&&player.y>floor-20?Math.max(0,1-Math.abs(distance)/64)*Math.min(1,Math.abs(player.vx)/225):0;
  const loft=wind*Math.max(0,Math.sin(Math.PI*(distance+65)/130));
  ctx.save();ctx.translate(x+wind*10*Math.sign(distance),y-loft*13);
  ctx.rotate(rand(i)*5+loft*3.6+Math.sin(gust*6.28)*.11);
  const size=4+rand(i+142)*6;
  asset("maple",0,1,size,size*(.39+.53*loft),1,.58);ctx.restore();
 }
 if(lightMotion)return;
 for(let i=0;i<12;i++){
  const f=(t*(.104+.055*rand(i+35))+rand(i+29))%1;
  const x=(i+rand(i+51))*230-camera+Math.sin(14*f+i)*31+f*78;
  if(!inView(x))continue;
  ctx.save();ctx.translate(x,-78+f*512);ctx.rotate(f*11+i);
  asset("maple",0,2,7,3+Math.sin(f*21)*2,1,.81);ctx.restore();
 }
}
function cityLife(){
 const t=game.time;
 if(index===0){
  for(const [x,y,scale] of [[129,202,63],[617,314,51],[1285,310,53],[1701,212,73],[1998,191,51],[2434,313,53]]){
   backDetail("ivy",x,y,scale,scale*1.07);
  }
  for(const x of [535,1332,2301])backDetail("bicycle",x,423,117,81,x===1332?-1:1,.89);
  for(const x of [37,1091,1682,2650])backDetail("hydrant",x,425,39,62);
  for(const x of [242,704,1365,1772,2158,2509])backDetail("sacks",x,426,63,46);
  for(const x of [272,1553,2160])backDetail("spiderplant",x,146,40,38);
  for(const x of [261,1320,2216])rainDrain(x,207,428,23,false,x);
  for(const [x,y] of [[201,197],[634,292],[1535,207],[2161,199],[2490,294]]){
   if(inView(x-camera))glow(x-camera,y,62,[255,165,68],.122+.03*Math.sin(t*3.4+x));
  }
  for(const bird of game.birds){
   const dt=Math.max(0,t-bird.start);
   const x=bird.x-camera+dt*bird.dir*(72+13*dt);
   if(!inView(x)||dt>4)continue;
   const airborne=dt>0;
   const n=airborne?4+[0,1,2,3,2,1][Math.floor(dt*17)%6]:[0,1,0,2,3,2][Math.floor(t*3+bird.x)%6];
   const y=bird.y-85*dt-3*Math.sin(dt*11);
   const im=images["pal"+n];
   if(usable(im))asset("pal"+n,x,y,im.naturalWidth*.077,im.naturalHeight*.077,bird.dir,.93);
  }
 }else if(index===1){
  for(let i=0;i<8;i++){
   const start=i*369-53-camera;
   if(start>view||start<-400)continue;
   const base=90+Math.sin(i*2)*12;
   for(let j=0;j<=16;j++){
    const f=j/16,x=start+369*f;
    const y=base+Math.sin(Math.PI*f)*51+f*12*(Math.sin(2*i+2)-Math.sin(i*2));
    if(j<16)line(x,y,x+369/16,base+Math.sin(Math.PI*(f+1/16))*51+(f+1/16)*12*(Math.sin(2*i+2)-Math.sin(i*2)),"#18171b",1.6);
    if(j%4!==2)continue;
    const size=22+rand(i*29+j)*11;
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*1.74+i*3+j*.18)*.097);
    asset("lantern",0,size*1.54,size,size*1.57);
    glow(0,size*.84,53,[255,126,35],.36+.06*Math.cos(t*3.9+j));
    ctx.restore();
    if(x>0&&x<view){
     ctx.save();ctx.translate(x,436);ctx.scale(1,2.4);glow(0,1,14,[254,160,72],.115);ctx.restore();
    }
   }
  }
  for(const x of [82,506,1110,1442,2030,2415]){
   backDetail("produce",x,425,63,51);backDetail("produce",x+56,425,50,40,-1);
   backDetail("flowers",x-52,425,45,54);
  }
  for(const x of [358,1240,2184])backDetail("flowers",x,230,31,39);
  for(const x of [797,1883,2332])rainDrain(x,245,428,0,false,x);
 }else{
  const low=game.waterHold>t;
  for(const a of [153,781,1175,1530,2020,2298]){
   const x=a-camera;
   if(!inView(x))continue;
   ctx.save();ctx.translate(x,189+(a%19)*3);
   ctx.fillStyle="#061611";ctx.beginPath();ctx.arc(0,0,41,0,7);ctx.fill();
   ctx.rotate(lightMotion?0:game.fanSpin+a);
   asset("fan",0,41,82,82,1,.93);ctx.restore();
  }
  for(const a of [87,522,981,1433,1876,2225]){
   const x=a-camera;
   if(!inView(x))continue;
   line(x,-20,x,165,"#222e28",3);
   asset("cageLamp",x,208,32,47);
   const warning=game.surge||game.waterRising;
   const rgb=low?[108,255,205]:warning?[255,105,64]:[244,230,160];
   glow(x,185,74,rgb,warning?.36+.26*Math.sin(t*8):.37+.035*Math.sin(t*4+a));
   glow(x,185,16,rgb,.53);
  }
  for(const a of [659,1500]){
   const x=a-camera+39;
   if(!inView(x))continue;
   line(x,327,x,381,"#272e25",7);line(x+3,380,x-39,380,"#272e25",7);line(x-39,380,x-39,floor,"#272e25",7);
   asset("pressure",x,343,42,52);
   ctx.beginPath();ctx.fillStyle="#e7ce98";ctx.arc(x,311,11.6,0,7);ctx.fill();
   const angle=(low?-2.64:game.surge?-.34:game.waterRising?-.85:-1.69)+Math.sin(t*5)*.036;
   line(x,311,x+Math.cos(angle)*13,311+Math.sin(angle)*13,"#a64024",2);
  }
  for(const x of [333,883,1146,1716,2139]){
   const overWater=inGap(x);
   rainDrain(x,overWater?235:302,overWater?game.waterline:floor,overWater?45:29,!low&&overWater,x+4);
  }
 }
 if(index<2)driftingLeaves();
}
function boardEffects(dt){
 if(index===2){
  game.fanSpin+=dt*(game.waterHold>game.time?.39:game.surge?3.3:1.53);
  game.waterline=smooth(game.waterline,game.surge?410:game.waterRising?427:438,dt,game.surge?12:4);
 }
 for(const bird of game.birds){
  if(bird.start===Infinity&&Math.abs(player.x-bird.x)<48&&Math.abs(player.y-bird.y)<61&&!game.crouch){
   bird.start=game.time;bird.dir=player.face;
   burst(bird.x,bird.y,3,"splash",6,.44);
   footSound("crate",.56);
  }
 }
 const f=game.throw;
 if(f){
  f.age+=dt;
  if(f.age>=.54){
   game.noise={x:f.end,timer:3.25,radius:295};game.throw=null;
   burst(f.end,floor-3,9,"spark");burst(f.end,floor,11,"splash");burst(f.end,floor,1,"ripple",0,1.35);
   sound([83,75],"triangle",.068,.07);
  }
 }
}
function drawBottle(){
 const f=game.throw;
 if(f){
  const q=f.age/.54,y=floor-24*(1-q)-79*4*q*(1-q);
  const x=f.start+(f.end-f.start)*q-camera;
  shadow(x,floor,11,3,.31);
  ctx.save();ctx.translate(x,y);ctx.rotate(11*q*Math.sign(f.end-f.start));
  ctx.fillStyle="#628579";ctx.fillRect(-4,-7,8,15);ctx.fillRect(-2,-12,4,6);
  line(-2,-6,-2,5,"#d5e9c3",1.2);ctx.restore();
 }
 if(game.noise&&game.noise.radius===295){
  const x=game.noise.x-camera;
  for(let i=0;i<3;i++){
   const f=(3.25-game.noise.timer-i*.32)/1.34;
   if(f<0||f>1)continue;
   ctx.strokeStyle='rgba(184,249,222,'+(.73*(1-f))+')';ctx.lineWidth=1.15;
   ctx.beginPath();ctx.arc(x,floor,3+f*44,Math.PI,Math.PI*2);ctx.stroke();
  }
 }
}

function currentPose(pose){
 // Use the photographed landing and reaching poses that match each animal.
 if(progress.animal==="raccoon")return pose==="land"?"crouch":pose;
 if(pose==="climb")return "rummage";
 if(pose==="search2")return "rummage";
 if(pose==="creep2")return "creep1";
 return pose;
}
const poseWidths={coil:.86,rise:1.03,soar:1.19,brace:.98,launch:.96,jump:.98,fall:.96,
 run1:1.13,run2:.99,search1:.84,rummage:.81,search2:.89,climb:.81,land:1.01};
function renderAnimal(x,y,pose,dir,large=1){
 const title=large>1;
 let poseID=currentPose(pose);
 const air=game.air;
 if(pose==="idle"){
  const phase=player.idle%6.77;
  poseID=phase>1.71&&phase<1.88||phase>5.83&&phase<5.98?"hero1":phase>2.49&&phase<3.13?"hero3":phase>4.88&&phase<5.46?"hero4":"hero0";
 }else if(pose==="sniff")poseID="hero2";
 else if(pose==="crouch")poseID="stalk2";
 else if(pose==="land"&&player.skid>.035)poseID="stalk4";
 else if(pose==="land"&&player.land<species.land*.69)poseID="stalk1";
 else if(pose==="jump"&&player.vy<-.15*species.leap)poseID="run2";
 else if(pose==="soar"&&player.vy>.20*species.leap)poseID="run1";
 else if(pose==="fall"&&player.vy<=.37*species.leap&&Math.abs(player.vx)>species.walk*.8)poseID="run2";
 const id=actorKey(poseID),img=images[id];
 if(!usable(img))return;
 const bound=poseID.startsWith("bound"),cat=progress.animal==="tabby";
 let factor=bound?img.naturalWidth/329:(poseWidths[poseID]||1);
 if(poseID.startsWith("hero"))factor=[.86,.80,.93,.94][runnerIDs.indexOf(progress.animal)];
 if(poseID.startsWith("amble"))factor=cat?.90:1;
 if(cat&&!title){
  if(poseID==="idle")factor=.76;
  else if(poseID.startsWith("walk"))factor=.82;
 }
 if(poseID==="rummage"||poseID==="search1"||poseID==="search2")factor*=.88;
 const width=(title?species.portrait:species.width*factor)*large;
 const h=width*(id==="launch"?270:img.naturalHeight)/img.naturalWidth;
 
 if(!title){
  // The tail is outside the collision box. Keep the chest over the planted paws.
  const tail=cat&&pose==="idle"?.04:progress.animal==="opossum"?.135:.09;
  x-=dir*width*(poseID==="rummage"?.03:tail);
  if(bound){
   const phase=player.stride%8;
   y-=3.5*Math.max(0,Math.cos((phase+.55)*Math.PI/4))**2;
  }else if(player.stairs)y-=Math.sin(player.stride*Math.PI*.5)**2*1.38;
  else if(pose.startsWith("amble"))y-=Math.sin(player.stride*Math.PI*.25)**2*.62;
  else if(player.skid>0)y-=Math.sin(player.skid*27)*.65;

 }
 const opacity=game.crawl?clamp(Math.abs(game.crawl.time-.23)/.19,0,1):game.hidden?.7:1;
 const alpha=game.grace>.9?.78+.14*Math.sin(worldAge*22):opacity;
 if(player.stairs&&!title){
  // The low paw is downhill of the body center on the slanted treads.
  y+=species.width*(player.stairDir>0?.12:.16);
 }else if(player.onGround||title){
  shadow(x,title?y:player.y,width*.50,(title?8:5)*large,.65);
  if(y>=floor-.8&&index!==2)mirrorPerspective(id,x,y,width,h,dir,title?.13:.09);
 }else{
  const below=landingSurfaces(player.x).filter(p=>p.y>=y).sort((a,b)=>a.y-b.y)[0];
  if(below)shadow(x,below.y,width*.40,5,clamp(.4-(below.y-y)*.002,.1,.4));
  // Ground the coiled rear paws, then register each silhouette at the torso.
  // The spread legs of the airborne animal can move freely around that arc.
  if(player.load)y=player.launchY;
  else if(!player.mantle){
   const pivot={launch:.53,rise:.54,soar:.46,jump:.50,fall:.48,brace:.43}[pose];
   if(pivot!==undefined){
    const clearance=below?clamp((below.y-y)/29,0,1):1;
    y+=(h*pivot-species.body)*clearance;
   }
  }
 }
 asset(id,x,y,width,h,dir,title?1:alpha);
 const head=poseID.startsWith("hero")?muzzle[runnerIDs.indexOf(progress.animal)][Number(poseID.at(-1))]:[.976,bound?.54:poseID.startsWith("stalk")?.32:.57];
 const forward=x+dir*(head[0]-.5)*width,high=y-h*head[1];
 puff(air,game.time,forward+camera,high,dir,width*1.32,.49+.62*game.wind,player.vx,index!==2&&player.onGround&&!player.stairs&&!game.crawl&&!game.hidden&&Math.abs(player.vx)<species.walk*1.08);
}
const rand=i=>{const v=Math.sin(i*48.217+1.146)*81772.114;return v-Math.floor(v);};
const lightMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
function burst(x,y,n,kind,drift=0,force=1){
 const spray=kind==="splash"||kind==="spray";
 if(lightMotion)n=Math.max(1,Math.floor(n*.55));
 for(let i=0;i<n;i++){
  const r=Math.random(),l=Math.random(),dx=(Math.random()-.5)*2;
  const p={x,y,kind,vx:dx*63+drift,vy:-37-r*86,r:1.2+l*1.25,life:.29+.22*l,g:340,angle:r*6.28,spin:dx*7};
  if(spray){
   p.r=.45+l*1.15;p.vx=drift+dx*(44+force*41);p.vy=-(24+r*94)*force;
   p.g=gravity;p.life=.3+r*.22;p.floor=kind==="splash"?y+Math.random()*5:421;
  }else if(kind==="ripple"){
   p.vx=p.vy=p.g=0;p.life=.36+.28*l;p.r=force*(6+r*8);p.y+=1;
  }else if(kind==="leaf"){
   p.spin=6+dx*5;p.vy=-51-r*51;p.vx=drift+dx*63;p.r=2.4+3*l;p.g=211;p.life=.86+r*.4;p.floor=floor+2;
  }else if(kind==="mist"){
   p.vx=drift+dx*12;p.vy=-16-r*18;p.g=-6;p.life=1.1+l*1.1;p.r=12+r*17;
  }else if(kind==="gold"||kind==="spark"){
   p.g=178;p.vy=-13-r*91;p.life=.4+.45*l;p.vx=dx*93;p.r=1+2*l;
  }else if(kind==="paper"){
   p.life=.67+l*.36;p.floor=y+59;p.g=322;p.vy=-78-r*66;p.r=2.2+2*l;p.spin=10*dx;
  }else if(kind==="crumb"){
   p.floor=y+58;p.life=.59+.33*l;p.g=432;
  }
  p.max=p.life;game.particles.push(p);
 }
 const cap=coarse?121:218;if(game.particles.length>cap)game.particles.splice(0,game.particles.length-cap);
}
function touchDown(surface,v){
 const f=clamp(v/365*Math.sqrt(species.mass/5),.53,1.7);
 const ground=surface.y===floor;
 const count=Math.round((ground?12:5)*f);
 const x=player.x+player.face*species.half;
 if(ground){
  burst(x,floor,count,"splash",player.vx*.09,f);
  burst(player.x,floor,1,"ripple",0,f*1.55);
  if(onCover(player.x))burst(player.x,floor-8,5,"leaf",player.vx*.14);
 }else{
  burst(x,surface.y,count,surface.type==="ferry"?"spray":"splash",player.vx*.1,f*.72);
  if(surface.type==="ferry")game.bob=.52;
 }
 if(!lightMotion)game.kick=Math.min(2.6,f*f*1.15);
}
function stepParticles(dt){
 game.kick*=Math.exp(-dt*13);
 for(let i=game.particles.length-1;i>=0;i--){
  const p=game.particles[i];p.life-=dt;
  if(p.life<=0){game.particles.splice(i,1);continue;}
  p.x+=p.vx*dt;p.y+=p.vy*dt+.5*p.g*dt*dt;p.vy+=dt*p.g;p.angle+=dt*p.spin;
  if(p.kind==="leaf"||p.kind==="paper"){p.x+=Math.cos(p.angle)*dt*25;p.vx*=Math.exp(-dt*1.8);}
  if(p.floor!==undefined&&p.y>=p.floor&&p.vy>0){
   p.y=p.floor;
   if(p.kind==="leaf"){p.spin=0;p.vy=p.vx=p.g=0;}
   else if(p.kind==="crumb"&&p.vy>50){p.vy*=-.34;p.vx*=.64;}
   else if(p.kind==="splash"&&p.r>1.3){
    p.life=p.max=.21;p.kind="ripple";p.r*=3;p.g=p.vx=p.vy=0;
   }else p.life=0;
  }
 }
 const bush=game.cover.find(q=>Math.abs(q-player.x)<39&&player.y>floor-18);
 if(bush&&Math.abs(player.vx)>32&&game.bent.get(bush)!==1){
  if(!game.bent.has(bush))burst(player.x,floor-12,game.crouch?2:6,"leaf",player.vx*.22);
  game.bent.set(bush,1);
 }
 for(const [x,t] of game.bent){
  if(x===bush&&Math.abs(player.vx)>32)continue;
  if(t<.01)game.bent.delete(x);else game.bent.set(x,t-dt*1.65);
 }
 if((game.effectTime-=dt)>0)return;
 game.effectTime=coarse?.18:.11;
 for(const [x,y] of [[[90,429],[863,427],[1789,428],[2540,428]],[[718,429],[1221,429],[1810,428]],[[652,430],[1003,428],[1534,430],[1864,429]]][index]){
  if(inView(x-camera)&&Math.random()>.32)burst(x+Math.random()*16,y,1,"mist",index===2?1:13);
 }
 if(game.car){
  for(const wheel of [-74,72])burst(game.car.x+game.car.dir*wheel,floor,5,"spray",-game.car.dir*97,.75);
  burst(game.car.x-game.car.dir*123,floor-11,1,"mist",-game.car.dir*53,.48);
 }
 if(game.ferry&&inView(game.ferry.l-camera)){
  burst(game.ferry.l+(game.ferry.r-game.ferry.l)*Math.random(),game.ferry.y+9,1,"ripple");
 }
 if(index===2&&game.surge){
  for(const [l,r] of level.gaps)if(inView(l-camera)||inView(r-camera))burst(l+Math.random()*(r-l),413,2,"spray",22,.71);
 }
}
function star(x,y,r,color){
 ctx.fillStyle=color;
 ctx.beginPath();ctx.moveTo(x,y-r*1.6);ctx.lineTo(x+r*.27,y-r*.28);ctx.lineTo(x+r*1.3,y);
 ctx.lineTo(x+r*.28,y+r*.3);ctx.lineTo(x,y+r*1.6);ctx.lineTo(x-r*.28,y+r*.3);
 ctx.lineTo(x-r*1.3,y);ctx.lineTo(x-r*.26,y-r*.3);ctx.closePath();ctx.fill();
}
const wisp=document.createElement("canvas");
wisp.width=wisp.height=72;
{
 const c=wisp.getContext("2d");
 for(let i=0;i<19;i++){
  const x=20+Math.random()*32,y=20+Math.random()*32,r=9+Math.random()*11;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,"#d1e4e240");g.addColorStop(1,"#a3c5cc00");
  c.fillStyle=g;c.fillRect(0,0,72,72);
 }
}
function renderParticles(back=false){
 ctx.save();
 for(const p of game.particles){
  if(back!==(p.kind==="mist"||p.kind==="ripple"))continue;
  const x=p.x-camera,y=p.y;
  if(!inView(x))continue;
  const f=clamp(p.life/p.max,0,1),age=1-f;
  ctx.globalAlpha=Math.min(1,f*2);
  if(p.kind==="mist"){
   const size=p.r*(1+age*2.4);
   ctx.globalAlpha=Math.sin(age*Math.PI)*.26;
   ctx.drawImage(wisp,x-size,y-size*1.32,size*2,size*1.65);
  }else if(p.kind==="ripple"){
   const r=p.r*(.23+age);
   ctx.strokeStyle="#d4f1eb";ctx.lineWidth=.67;ctx.globalAlpha=f*.52;
   ctx.beginPath();ctx.ellipse(x,y,r,r*.19,0,0,Math.PI*2);ctx.stroke();
  }else if(p.kind==="splash"||p.kind==="spray"){
   ctx.strokeStyle="#c6e8ed";ctx.lineWidth=p.r*.85;ctx.globalAlpha=f*.84;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-p.vx*.017,y-p.vy*.019);ctx.stroke();
  }else if(p.kind==="leaf"){
   ctx.fillStyle=p.r>4?"#b2944f":"#769254";
   ctx.beginPath();ctx.ellipse(x,y,p.r,p.r*(.2+Math.abs(Math.cos(p.angle))*.29),p.angle,0,Math.PI*2);ctx.fill();
  }else if(p.kind==="paper"){
   ctx.save();ctx.translate(x,y);ctx.rotate(p.angle);ctx.fillStyle=p.r>3?"#d2bf9c":"#9dacae";
   ctx.fillRect(-p.r,-p.r*.6,p.r*2,p.r*(.35+Math.abs(Math.sin(p.angle))));ctx.restore();
  }else if(p.kind==="crumb"){
   ctx.fillStyle=p.r>1.85?"#dda267":"#fbe2b0";
   ctx.beginPath();ctx.ellipse(x,y,p.r,p.r*.6,p.angle,0,7);ctx.fill();
  }else star(x,y,p.r*(.7+.3*Math.cos(p.angle*3)),p.kind==="spark"?"#bbebd2":"#ffe089");
 }
 ctx.restore();
}
function rain(){
 const playing=!["title","chapters","controlsTitle"].includes(mode);
 const tilt=index===2?0:.21+Math.sin(worldAge*.7)*.055, span=view+130;
 const tiers=lightMotion?1:3;
 for(let layer=0;layer<tiers;layer++){
  const count=(coarse?46:90)*(playing?1:.52)/(1+layer*.8);
  const advance=(playing?camera:0)*(.59+.3*layer);
  const slide=worldAge*(index===2?0:53+20*layer);
  ctx.lineWidth=.46+.26*layer;
  ctx.strokeStyle=index===2?"#b2e6d054":["#d1e7ed44","#dceaf044","#b6dbe534"][layer];ctx.beginPath();
  for(let n=0;n<count;n++){
   const i=n+layer*200,h=screenH+46;
   const x=((rand(i)*span+slide-advance)%span+span)%span-65;
   const y=(rand(i+128)*h+worldAge*(186+layer*133+rand(i+3)*153))%h-33;
   if(index===2&&(n%6!==0||y>floor+verticalPan))continue;
   const len=(index===2?3:7)+rand(i+269)*6+layer*5;
   ctx.moveTo(x,y);ctx.lineTo(x+len*tilt,y+len);
  }
  ctx.stroke();
 }
 const wet=floor+(playing?verticalPan:0);
 if(wet>screenH)return;
 ctx.lineWidth=.74;
 for(let i=0;i<38;i++){
  const phase=(worldAge*(.8+rand(i+910))+rand(i+985))%1;
  const x=((rand(i+534)*span-(playing?camera:0))%span+span)%span-60,y=wet+4+rand(i+625)*109;
  ctx.strokeStyle="rgba(193,222,230,"+((1-phase)*.31)+")";ctx.beginPath();ctx.ellipse(x,y,1+phase*9,.4+phase*1.75,0,0,7);ctx.stroke();
 }
}

function foreground(){
 const f=ctx.createLinearGradient(0,screenH-82,0,screenH);f.addColorStop(0,"#101b2000");f.addColorStop(1,"#0b161cb6");
 ctx.fillStyle=f;ctx.fillRect(0,screenH-82,view,82);
 if(game.flash>0&&mode==="play"){
  ctx.fillStyle="rgba(117,156,154,"+(game.flash*.29)+")";ctx.fillRect(0,0,view,height);
 }
}
const inView=x=>x>-170&&x<view+170;
const deviceLabels={west:"Call the basket",east:"Call the basket",ride:"Ride the cable",cord:"Open awnings",lost:"Recover keepsake",winch:"Lower the bridge",tunnel:"Enter crawlspace",decoy:"Toss a bottle",signal:"Hold traffic",latch:"Pull shutter latch",valve:"Turn sluice valve"};
function renderGate(){
 if(!level.gate||!inView(level.gate-camera))return;
 const x=level.gate-camera,y=floor-146;
 ctx.save();ctx.beginPath();
 ctx.rect(x-32,y-1,13,146);ctx.rect(x+19,y-1,13,146);ctx.rect(x-31,y-2,63,12);ctx.clip();
 asset("door",x,floor,68,147,1,.86);ctx.restore();
 ctx.save();ctx.beginPath();ctx.rect(x-9,y,20,146);ctx.clip();
 const lift=game.gateLift*149;
 const metal=ctx.createLinearGradient(x-8,0,x+8,0);
 metal.addColorStop(0,"#252c28");metal.addColorStop(.48,"#737869");metal.addColorStop(1,"#303830");
 ctx.fillStyle=metal;ctx.fillRect(x-9,y-lift,20,146);
 ctx.fillStyle="#202723";
 ctx.save();ctx.translate(x,y+73-lift);ctx.rotate(-Math.PI*.5);asset("slat",0,10,147,20);ctx.restore();
 ctx.restore();
 ctx.fillStyle=game.gateOpen?"#bad9a7":"#ee9270";ctx.fillRect(x+14,y+24,4,6);
 glow(x+16,y+28,18,game.gateOpen?[143,234,171]:[233,113,85],.32);
}
function renderDevice(item){
 const x=item.x-camera,y=item.y;
 if(!inView(x))return;
 const ready=item.ready===undefined||item.ready<=game.time;
 if(["cord","west","east","ride"].includes(item.type)){renderRouteDevice(item,x,y);return;}
 if(item.type==="winch"){renderWinch(item,x,y,!game.deck);return;}
 ctx.save();ctx.translate(x,y);
 if(item.type==="tunnel"){
  shadow(0,1,34,7,.63);
  ctx.fillStyle="#090f0e";ctx.fillRect(-24,-34,48,34);
  const traveling=game.crawl;
  const lift=traveling?(traveling.mouth===item.x?Math.sin(Math.PI*clamp(traveling.time/.36,0,1)):traveling.exit===item.x?Math.sin(Math.PI*clamp((traveling.time-.115)/.4,0,1)):0):0;
  asset("grate",0,3-lift*30,54,42);
  line(-18,-38-lift*30,18,-38-lift*30,"#91cba8",1.6);
 }else if(item.type==="valve"){
  ctx.fillStyle="#354840";ctx.fillRect(-8,-32,16,32);
  ctx.translate(0,-29);
  const turning=1-clamp((item.ready-game.time-13.34)/.66,0,1);
  ctx.save();ctx.rotate(ready?0:Math.PI*2*ease(turning));
  asset("wheel",0,18,35,36);ctx.restore();
  if(!ready){
   ctx.lineWidth=1.6;ctx.strokeStyle="#9ee9c3";ctx.beginPath();
   ctx.arc(0,0,21,-1.57,-1.57+6.28*(item.ready-game.time)/14);ctx.stroke();
  }
 }else if(item.type==="decoy"){
  shadow(0,1,16,6,.5);
  ctx.fillStyle=ready?"#477363":"#394641";
  for(let i=0;i<3;i++){
   ctx.fillRect(-12+i*9,-18+i%2*3,7,18-i%2*3);ctx.fillRect(-10+i*9,-22+i%2*3,3,5);
  }
 }else{
  ctx.fillStyle="#44554c";ctx.fillRect(-3,-42,6,42);ctx.fillRect(-9,-49,18,17);
  const lit=item.type==="latch"?game.gateOpen:game.holdTraffic>game.time;
  ctx.fillStyle=lit?"#b8f6bb":"#d39477";ctx.fillRect(-4,-45,8,6);
  glow(0,-42,17,lit?[174,240,167]:[229,142,96],.36);
 }
 ctx.restore();
 pingMarker(x,y-(item.type==="decoy"?36:61),ready?"#a6dfc0":"#748b7c",.82);
}

function updateRummage(dt){
 for(const bin of game.bins){
  const progress=game.holding===bin?clamp(game.hold/rummageTime(),0,1):0;
  const result=game.find?.bin===bin?game.find:null;
  if(progress>=.23&&bin.search<.23){
   footSound("landing",game.crouch?.25:.54);
   burst(bin.x,bin.y-binHeight(bin)+10,4,"splash",player.face*18,.45);
  }
  if(progress>=.62&&bin.search<.62){
   footSound("ledge",game.crouch?.23:.47);
   burst(bin.x-player.face*12,bin.y-binHeight(bin)*.83,4,"paper",player.face*27,.65);
  }
  if(progress>.85&&bin.search<=.85)footSound("street",game.crouch?.22:.59);
  bin.search=progress;
  const opening=ease(clamp(progress/.44,0,1));
  const rest=result?1-ease(clamp((result.age-.26)/.37,0,1)):0;
  const oldLid=bin.lid;
  bin.lid=smooth(bin.lid,Math.max(rest,opening),dt,result?13:24);
  if(oldLid>=.13&&bin.lid<.13&&!progress){
   footSound("landing",.36);bin.bounced=game.time;
   burst(bin.x,bin.y-binHeight(bin),3,"splash",9,.46);
  }
 }
 if(game.find&&(game.find.age+=dt)>1.17)game.find=null;
}
const binHeight=bin=>bin.y===floor?76:41;
function rummageSequence(){
 const bin=game.holding?.type==="bin"?game.holding:null;
 if(!player.onGround||player.stairs||Math.abs(player.vx)>46)return null;
 if(bin&&game.hold>0)return {bin,phase:clamp(game.hold/rummageTime(),0,1),side:bin.side||player.face,quiet:game.crouch};
 const found=game.find;
 if(found&&found.age<.57&&Math.abs(player.x-found.start)<19)
  return {bin:found.bin,phase:1+found.age,side:found.side,quiet:found.quiet};
 return null;
}
function renderRummage(){
 const action=rummageSequence();
 if(!action)return false;
 const {bin,phase,side,quiet}=action;
 const tall=bin.y===floor, w=tall?90:46, rim=bin.y-binHeight(bin)*(tall?.79:.81);
 const up=ease(clamp(phase/.30,0,1));
 const down=1-ease(clamp((phase-1.06)/.41,0,1));
 const amount=up*down;
 const digging=phase>=.49&&phase<1.1;
 const number=phase<.31?1:phase<.49?2:phase<1?3:4;
 const id=progress.animal+"_dig"+number;
 const img=images[id];
 const pose=["rummage","search1","search1","sniff"][number-1];
 const sprite=usable(img)?id:actorKey(currentPose(pose));
 const pic=images[sprite];
 if(!usable(pic))return false;
 const width=species.width*[.71,.93,1.03,.84][number-1];
 const h=width*pic.naturalHeight/pic.naturalWidth;
 const sway=digging?Math.sin(phase*Math.PI*7)*(quiet?.9:2.2):0;
 const grip=bin.x-side*(w*.50+width*[.13,.03,-.035,.14][number-1])-camera;
 const x=player.x-camera+(grip-(player.x-camera))*amount+sway*side;
 const dip=digging?Math.sin(Math.PI*clamp((phase-.49)/.51,0,1))*(quiet?3:6):0;
 const atRim=rim+h*[.47,.16,.115,.21][number-1]+sway+dip;
 const y=player.y+(atRim-player.y)*amount-5.5*Math.sin(Math.PI*amount);
 shadow(player.x-camera,player.y,species.width*.35,4,.6);
 if(phase<.10){renderAnimal(player.x-camera,player.y,"coil",side);return true;}
 const hideHead=digging&&phase>.58&&phase<.975;
 if(hideHead){
  ctx.save();ctx.beginPath();
  ctx.rect(x-width,y-h-2,width*2,h+4);
  ctx.rect(bin.x-camera-w*.48,rim+2,w*.96,binHeight(bin)*.76);
  ctx.clip("evenodd");
 }
 asset(sprite,x,y,width,h,side);
 if(hideHead)ctx.restore();
 return true;
}
function drawFind(){
 const find=game.find;if(!find)return;
 const t=find.age/1.17;
 const x=find.bin.x-camera,y=find.bin.y-binHeight(find.bin)-15-t*26-6*Math.sin(Math.PI*t);
 ctx.save();ctx.globalAlpha=Math.min(1,t*12,(1-t)*4);
 glow(x,y-4,24,[251,190,94],.38);
 ctx.translate(x,y);const pop=1+.17*Math.sin(Math.PI*Math.min(1,t*4));
 ctx.scale(pop,pop);ctx.translate(-x,-y);
 ctx.font="800 11px system-ui";ctx.textAlign="center";ctx.lineWidth=3;
 ctx.strokeStyle="#201713";ctx.strokeText("+1 SNACK",x,y);
 ctx.fillStyle="#ffe1a5";ctx.fillText("+1 SNACK",x,y);ctx.restore();
}

function renderBin(bin){
 const x=bin.x-camera,y=bin.y,tall=y===floor;
 if(!inView(x))return;
 const w=tall?90:46,h=tall?76:41,img=images.bin;
 shadow(x,y,w*.55,8,.66);
 if(tall)mirrorPerspective("bin",x,y,w,h,1);
 if((bin.lid<.045&&game.time-(bin.bounced??-1)>.12)||!usable(img))asset(tall?"bin":"crate",x,y,w,h);
 else{
  const side=bin.side||1;
  const binImg=tall?img:images.crate;
  const split=Math.floor(binImg.naturalHeight*.20),body=tall?.79:.81;
  const jolt=bin.search>.44?Math.sin(bin.search*Math.PI*8)*bin.lid*.8:0;
  ctx.drawImage(binImg,0,split,binImg.naturalWidth,binImg.naturalHeight-split,x-w/2+jolt,y-h*body,w,h*body);
  ctx.fillStyle="#13191a";
  ctx.beginPath();ctx.ellipse(x,y-h*body,w*.475,tall?5:3,0,0,7);ctx.fill();
  ctx.save();ctx.translate(x+side*w*.48,y-h*body);ctx.scale(side,1);
  const settle=game.time-(bin.bounced??-1);
  ctx.rotate(bin.lid*1.05+jolt*.045+.19*Math.sin(Math.min(Math.PI,settle*27))*Math.exp(-9*settle));
  ctx.drawImage(binImg,0,0,binImg.naturalWidth,split,-w*.96,-h*.20,w,h*.20);
  ctx.restore();
 }
 if(!bin.used&&bin.lid<.16)pingMarker(x,y-h-11,"#f2c07e",.87);
}
function roofline(w,y){
 const img=images.roofline;
 if(!usable(img))return;
 ctx.drawImage(img,0,0,img.naturalWidth,680,0,y-251,w+1,252);
}
function facadeBackdrop(){
 const img=images.alleyStairs;
 ctx.fillStyle="#0f171c";ctx.fillRect(0,-140,view,height+175);
 if(!usable(img))return;
 const w=930;
 for(let col=0;col<3;col++){
  const left=col*w-camera;
  if(left>view||left+w<0)continue;
  ctx.save();ctx.translate(left,0);
  if(col%2){ctx.translate(w,0);ctx.scale(-1,1);}
  // The top and lower receding street continue beyond the main play area.
  ctx.drawImage(img,0,0,img.naturalWidth,887,0,-6,w+.4,434);
  ctx.drawImage(img,0,885,img.naturalWidth,139,0,427,w+.4,117);
  if(verticalPan>5)roofline(w,-6);
  if(col===1){ctx.fillStyle="#102e381e";ctx.fillRect(0,-6,w,height+6);}
  ctx.restore();
 }
 // The narrow cross street has its own slower-moving skyline behind the two facades.
 const gap=930-camera;
 if(gap>-100&&gap<view+100&&usable(images.vista)){
  ctx.save();ctx.beginPath();ctx.rect(gap-90,-6,180,433);ctx.clip();
  const offset=clamp((view*.5-gap)*.045,-15,15);
  asset("vista",gap+offset,428,218,436);
  const shade=ctx.createLinearGradient(gap-90,0,gap+90,0);
  shade.addColorStop(0,"#071017ed");shade.addColorStop(.13,"#07101710");shade.addColorStop(.87,"#07101710");shade.addColorStop(1,"#071017ed");
  ctx.fillStyle=shade;ctx.fillRect(gap-90,-6,180,435);
  ctx.restore();
 }
}
function line(x1,y1,x2,y2,color,width){
 ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();
 ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}
function tread(left,right,y){
 const w=right-left;
 ctx.fillStyle="#121c20";ctx.fillRect(left,y,w,5);
 ctx.fillStyle="#776654";ctx.fillRect(left,y+2,w,1);
 ctx.fillStyle="#bdbea3";ctx.fillRect(left,y,w,1);
}
function walkway(l,r,y){
 if(r-l<2||l>view+20||r<0)return;
 const tiles=Math.max(1,Math.ceil((r-l)/117)),width=(r-l)/tiles;
 for(let i=0;i<tiles;i++)asset("span",l+(i+.5)*width,y+10,width+.2,11);
 line(l,y-35,r,y-35,"#172123",3);
 line(l,y-37,r,y-37,"#788382",.8);
 for(let x=l+4;x<=r;x+=15)line(x,y-35,x,y,"#243533",1.8);
}
function renderStaircase(flight){
 const [a,y0,b,y1]=flight;
 const x0=a-camera,x1=b-camera,dx=x1-x0,dy=y1-y0;
 if(Math.max(x0,x1)<-35||Math.min(x0,x1)>view+35)return;
 if(index!==0){
  line(x0,y0+8,x1,y1+8,"#12191b",8);line(x0,y0+6,x1,y1+6,"#554c43",2);
  line(x0,y0-37,x1,y1-37,"#162024",3);
  line(x0,y0-38.8,x1,y1-38.8,"#81938b",1);
  const count=Math.ceil(Math.abs(dy)/8);
  for(let i=0;i<count;i++){
   const x=x0+i*dx/count,y=y0+i*dy/count;
   const end=x+dx/count;
   line(x,y-37,x,y+5,"#1c2828",1.9);
   if(i%3===0)line(x+.9,y-37,x+.9,y-3,"#889686",.6);
   tread(Math.min(x,end)-1,Math.max(x,end)+1,y);
  }
 }
 for(const [x,y,up] of [[x0,y0,true],[x1,y1,false]]){
  glow(x,y-5,13,[194,230,181],.32);
  ctx.fillStyle="#c9e9b9";ctx.fillRect(x-4,y-2,8,2);
  if(!player.stairs&&Math.abs(player.x-(x+camera))<41&&Math.abs(player.y-y)<5){
   const t=y-58+Math.sin(worldAge*3)*2,dy=up?-4:4;
   line(x-5,t,x,t+dy,"#e3f7d8",1.8);line(x,t+dy,x+5,t,"#e3f7d8",1.8);
  }
 }
}
function drawHardware(){
 for(const f of level.stairs)renderStaircase(f);
 if(!game.deck)return;
 const deck=game.deck;
 if(deck.r-deck.l<2)return;
 const hinge=game.extendLeft?deck.r:deck.l;
 const end=game.extendLeft?deck.l:deck.r;
 const x=hinge-camera,edge=end-camera;
 line(x,deck.y-41,edge,deck.y+2,"#1a2426",2.3);
 line(x,deck.y-42,edge,deck.y+1,"#807972",.65);
}
function renderWinch(item,x,y,ready){
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle="#132320";ctx.fillRect(-8,-31,16,31);
 ctx.fillStyle="#a68653";ctx.fillRect(-6,-22,4,21);
 ctx.translate(0,-26);ctx.rotate(game.extension*4*Math.PI);
 asset("wheel",0,13,26,27);
 ctx.restore();
 if(ready)pingMarker(x,y-46,"#b1efbf");
}
function scentTrail(){
 const target=game.scentTarget;
 if(game.scentTime<=0||!target||target.used)return;
 const dx=target.x-player.x,dy=target.y-player.y;
 const x=player.x-camera,y=player.y-23;
 const wave=game.scentTime;
 ctx.save();ctx.globalAlpha=Math.min(1,wave*1.7,(4.2-wave)*4.6);
 for(let i=0;i<24;i++){
  const t=(i/24+worldAge*.29)%1,px=x+dx*t;
  const py=y+dy*t-14*t-22*Math.sin(t*Math.PI)+Math.sin(worldAge*5+t*16)*4;
  if(!inView(px))continue;
  const r=1+1.1*Math.sin(Math.PI*t);
  glow(px,py,7,level.scent,.42);
  ctx.fillStyle="rgb("+level.scent.join(",")+")";
  ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
 }
 const xx=clamp(target.x-camera,16,view-16);
 glow(xx,target.y-44,35,level.scent,.6);
 ctx.restore();
}
function renderPlay(){
 ctx.save();ctx.translate(0,verticalPan+game.kick);
 if(index===0)facadeBackdrop();
 else{
  ctx.fillStyle="#141c1e";ctx.fillRect(0,-135,view,136);
  background(level.asset,camera*.74+123);
 }
 cityLife();drawHardware();drawBasket();
 for(const [a,b] of level.gaps)if(inView(a-camera)||inView(b-camera))channel(a-camera,b-camera);
 if(level.road){
  const [left,right]=level.road;
  const x=left-camera,w=right-left;
  ctx.fillStyle="#0d171950";ctx.fillRect(x,floor-7,w,64);
  ctx.fillStyle="#b0bdba7f";
  for(let n=0;n<7;n++)ctx.fillRect(x+13+n*37,floor+21,21,4);
  for(const curb of [x,x+w]){
   ctx.fillStyle=game.roadWarning?"#f9ac70a8":"#acb5a77f";ctx.fillRect(curb-1,floor-8,2,49);
   if(game.roadWarning)glow(curb,floor+13,42,[251,161,93],.47);
  }
 }
 renderParticles(true);
 for(const cx of game.cover){
  const x=cx-camera;
  if(inView(x)){
   const t=game.bent.get(cx)||0;
   shadow(x,floor,47,8);
   asset("bush",x+Math.sin(t*11)*t*3,floor+2,105,48-t*4,1,1);
  }
 }
 for(const p of game.platforms){
  if(p.r-camera<-15||p.l-camera>view+15)continue;
  if(p.type==="basket")continue;
  if(p.type==="canopy"){drawCanopy(p);continue;}
  if(p.type==="lift"){drawLift(p);continue;}
  if(p.type==="landing"||p.type==="bridge"){
   if(p.type==="bridge"||index!==0)walkway(p.l-camera,p.r-camera,p.y);
   continue;
  }
  if(p.type==="crate"){
   const x=(p.l+p.r)/2-camera;
   shadow(x,floor,31,7,.54);asset("crate",x,floor,p.r-p.l+7,44);
  }else{
   wood(p.l-camera,p.r-camera,p.y,p.type);

  }
 }
 drawKeepsake();
 for(const bin of game.bins)renderBin(bin);
 renderGate();
 for(const item of game.devices)renderDevice(item);
 for(const item of game.tunnels)renderDevice(item);
 const exitX=game.exit.x-camera;
 if(inView(exitX)){
  glow(exitX,floor-46,95,[106,235,171],game.snacks>=level.goal?.37:.18);
  mirrorPerspective("door",exitX,floor,117,144,1);asset("door",exitX,floor,117,144);
  pingMarker(exitX,floor-153,game.snacks>=level.goal?"#c8f6bd":"#74a597");
 }
 if(inView(game.friend.x-camera))renderFriend(game.friend.x-camera,floor);
 if(!game.charm.used&&inView(game.charm.x-camera)){
  const x=game.charm.x-camera,y=game.charm.y-12+Math.sin(worldAge*2.1)*3;
  for(let i=0;i<3;i++){
   const a=i*2.09+worldAge*1.5;
   star(x+Math.cos(a)*13,y+Math.sin(a)*8,1.1+.55*Math.sin(a*4),"#fff5b7");
  }
  glow(x,y,17,[228,224,156],.43);
  ctx.lineWidth=2;ctx.strokeStyle="#f5dca1";ctx.beginPath();ctx.arc(x,y,6,.61,5.64);ctx.stroke();
 }
 for(const guard of game.guards){
  const x=guard.x-camera;
  if(!inView(x))continue;
  renderWatch(guard,x);
 }
 if(game.car){
  const x=game.car.x-camera,dir=game.car.dir;
  if(inView(x)){
   const head=x+dir*121;
   glow(x-dir*117,floor-31,27,[251,74,34],.39);
   ctx.save();ctx.translate(head+dir*60,floor+4);ctx.scale(1,.18);
   glow(0,0,97,[255,246,207],.34);ctx.restore();
   const light=ctx.createLinearGradient(head,floor-28,head+dir*227,floor-24);
   light.addColorStop(0,"#ffefbba8");light.addColorStop(1,"#fff5cd00");
   ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(head,floor-22);ctx.lineTo(head+dir*227,floor-42);ctx.lineTo(head+dir*250,floor+20);ctx.closePath();ctx.fill();
   glow(head,floor-23,37,[255,232,172],.34);shadow(x,floor+4,100,10,.73);
   mirrorPerspective("car",x,floor+2,255,104,dir,.22);
   asset("car",x,floor+2,255,104,dir);
  }
 }
 drawBottle();
 const feet=player.x-camera;
 if(!renderRummage())renderAnimal(feet,player.y,player.pose,player.face);
 drawFind();
 scentTrail();
 renderParticles();
 if(game.hidden&&!game.crawl&&onCover(player.x))asset("bush",game.cover.find(x=>Math.abs(x-player.x)<37)-camera,floor+3,112,52,1,.82);
 ctx.restore();
}
// Accumulate each exhale in world space. Air leaves the nose, catches a
// little of the runner's momentum, then drifts up independently of the head.
const portraitState={since:0,pointerT:-8,hover:0,toss:-10,mouth:0,box:null,vapor:[],beat:0,pose:0,prev:-1};
const muzzle=[
 [[.996,.684],[.993,.61],[.998,.873],[.845,.58],[.994,.38],[.888,.035]],
 [[.99,.67],[.99,.65],[.986,.81],[.878,.55],[.94,.42],[.884,.034]],
 [[.998,.65],[.998,.62],[.997,.825],[.86,.58],[.996,.44],[.855,.027]],
 [[.996,.54],[.996,.53],[.997,.795],[.83,.497],[.989,.207],[.91,.033]]
];
function puff(track,clock,x,y,dir,size,rate,drift=0,enabled=true){
 const delay=track.time===undefined?0:Math.max(0,clock-track.time);
 track.time=clock;
 const dt=Math.min(delay,.06),vapor=track.vapor;
 track.beat=(track.beat+dt*rate)%1;
 const pulse=track.beat;
 if(pulse<.345&&enabled&&clock>=(track.nextPuff||0)){
  const f=Math.sin(Math.PI*pulse/.345);
  const r=(rand(clock*13)-.5);
  vapor.push({x,y,t:0,s:size,ttl:.74+r*.44,a:f*.45+.18,dx:(.27+.105*f+r*.13)*size*dir+drift*.25,dy:(-.03+r*.19)*size,r,dir});
  track.nextPuff=clock+(lightMotion?.094:.043);
 }
 ctx.save();ctx.globalCompositeOperation="screen";
 for(let i=vapor.length-1;i>=0;i--){
  const p=vapor[i];p.t+=dt;const u=p.t/p.ttl;
  if(u>=1){vapor.splice(i,1);continue;}
  p.dx*=Math.exp(-dt*2.75);p.dy-=p.s*dt*.34;
  p.x+=dt*(p.dx-p.s*.04*u);p.y+=dt*p.dy;
  const d=p.s*(.06+u*(.32+p.r*.13));
  ctx.globalAlpha=Math.min(1,u*12)*(1-u)**1.25*p.a*(lightMotion?.53:1);
  ctx.drawImage(wisp,p.x-(track===portraitState?0:camera)-d*.62,p.y-d*.5,d*1.24,d);
 }
 ctx.restore();
}
function titleReset(greet){
 const s=portraitState;
 Object.assign(s,{since:worldAge,pointerT:-8,toss:-10,hover:0,pose:greet?3:0,prev:-1,greet,beat:greet?.69:.015,time:worldAge,nextPuff:0,box:null});
 s.vapor.length=0;
}
function heroPoint(e){
 const box=portraitState.box;if(!box)return false;
 const x=e.clientX/innerWidth*view,y=e.clientY/innerHeight*540;
 return Math.abs(x-box.x)<box.w*.5&&y<box.base+5&&y>box.base-box.h;
}
window.addEventListener("pointermove",e=>{
 if(mode!=="title"||!portraitState.box||e.pointerType==="touch")return;
 const s=portraitState,b=s.box,x=e.clientX/innerWidth*view,y=e.clientY/innerHeight*540;
 $("overlay").classList.toggle("friendly",heroPoint(e));
 if(e.target.closest("button")||x<b.x-b.w*.89)return;
 s.pointerT=worldAge;
 s.hover=y<b.base-b.h*.86?2:y>b.base-b.h*.21?4:x>b.x-b.w*.29?3:0;
});
function toss(){
 const s=portraitState;
 if(worldAge-s.toss<1.55)return;
 audio();footSound("ledge",.8);
 s.toss=worldAge;s.pointerT=-8;s.prev=-1;
}
function headPose(id,t,shot){
 const s=portraitState;
 if(shot<2.46){
  if(shot<.31)return 2;
  if(shot<.5)return 0;
  if(shot<.92)return 4;
  if(shot<1.75)return 5;
  if(shot<1.95)return 4;
  if(shot<2.15)return 0;
  return 3;
 }
 if(t<.74&&s.greet)return 3;
 if(worldAge-s.pointerT<1.4)return s.hover;
 const phase=(t*[1,1.12,.89,.96][id])%11.7;
 if(phase>1.32&&phase<1.49||phase>6.2&&phase<6.37||phase>9.75&&phase<9.91)return 1;
 if(phase>2.36&&phase<3.47||phase>7.3&&phase<8.09)return 3;
 if(phase>4.39&&phase<5.42||phase>10.42&&phase<10.95)return 2;
 if(phase>8.61&&phase<9.46)return 4;
 return 0;
}
function tossBread(s,x,y,w,id,shot){
 if(shot>1.85)return;
 const q=Math.min(1,shot/.59),b=Math.max(0,shot-.59),h=4*q*(1-q);
 const land=x+w*(.5-muzzle[id][5][0]),d=w*.078;
 const left=land-w*((view<580?.10:.145)*(1-q)+.039*(1-Math.min(b/.35,1)));
 const up=w*.33*h+(b<.29?w*.049*Math.sin(Math.PI*b/.29):0);
 const size=d*(1-.40*clamp((shot-1.13)/.23,0,1)-.60*clamp((shot-1.36)/.13,0,1));
 if(s.prev<.59&&shot>=.59)footSound("street",1.6);
 if(s.prev<1.11&&shot>=1.11||s.prev<1.37&&shot>=1.37){footSound("landing",.6);footSound("crate",1);}
 s.prev=shot;
 if(size>0){
  shadow(left,y,size*.74,size*.16,.54);
  ctx.save();ctx.translate(left,y-up-size*.4);ctx.rotate((q-1)*7.3+.3*Math.sin(28*b));
  asset("bun",0,size*.407,size,size*.814);ctx.restore();
 }
 if(b>0&&b<.57){
  ctx.strokeStyle='rgba(175,217,230,'+(.68-b)+')';ctx.lineWidth=.85;
  ctx.beginPath();ctx.ellipse(land-d*.44,y,d*b*3,d*b*.38,0,0,7);ctx.stroke();
 }
 for(let i=0;i<14;i++){
  const age=shot-1.035-rand(i)*.35;if(age<0||age>.46)continue;
  const px=land+age*(rand(i+53)-.5)*w*.37;
  const py=y-w*.04+Math.min(w*.04,w*(.59*age*age-age*(.08+.19*rand(i+87))));
  ctx.fillStyle='rgba(252,203,123,'+Math.min(1,(.46-age)*6)+')';
  ctx.beginPath();ctx.arc(px,py,w*(.0015+.0028*rand(i+1)),0,7);ctx.fill();
 }
}
// Separate guard hairs catch light along the shoulder and back. Their
// roots follow the silhouette, and the tips follow breath and wind.
const furRoots=new WeakMap();
function winterCoat(pic,x,base,w,h,s,id,nx,ny){
 if(lightMotion||w<130)return;
 const iw=pic.naturalWidth,ih=pic.naturalHeight;
 if(!furRoots.has(pic)){
  const c=document.createElement("canvas");c.width=iw;c.height=ih;
  const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(pic,0,0);
  const a=g.getImageData(0,0,iw,ih).data;
  const roots=[];
  for(let i=Math.floor(iw*.34);i<iw*.716;i++){
   let j=0;while(j<ih-3&&a[(j*iw+i)*4+3]<187)j++;
   if(j>ih*.68)continue;
   const k=((j+2)*iw+i)*4;
   roots.push({u:i/iw,v:j/ih,r:rand(i*3),c:'rgba('+[a[k],a[k+1],a[k+2],.77].join(',')+')'});
  }
  furRoots.set(pic,roots);
 }
 const q=(1+Math.cos((s.beat+.055)*Math.PI*2))*.5;
 const rain=Math.sin(worldAge*3.25);
 const f=id===1?.52:id===2?.84:1;
 ctx.save();ctx.lineCap="round";ctx.lineWidth=w*.003;
 for(const root of furRoots.get(pic)){
  const a=x+w*(.5-root.u),b=base+h*(root.v-1);
  const bias=Math.max(0,Math.sin((root.u-.34)*8.35));
  const lift=w*f*bias*(.002+q*.009+root.r*.008);
  const yaw=(.008+.004*rain+.005*Math.sin(worldAge*4+root.u*25))*w;
  ctx.strokeStyle=root.c;ctx.beginPath();ctx.moveTo(a,b+2);
  ctx.quadraticCurveTo(a+yaw*.35,b-lift*.82,a+yaw,b-lift);ctx.stroke();
  if(root.r>.7){
   line(a+yaw*.5,b-lift*.83,a+yaw*1.39,b-lift-w*.002,"#ffe2a465",.49);
  }
 }
 if(s.pose!==3&&s.pose!==5){
  const by=ny+.023*w;
  for(let i=0;i<7;i++){
   const l=w*(.055+rand(i+3)*.042);
   const bob=.007*w*Math.sin(i*.61+worldAge*3.42);
   ctx.lineWidth=.48;ctx.strokeStyle="rgba(249,238,205,"+(.23+rand(i)*.23)+")";
   ctx.beginPath();ctx.moveTo(nx+w*.049,by+i*.002*w);
   ctx.quadraticCurveTo(nx+w*.009,by+(.004*i-.008)*w+bob,nx+w*.049-l,by+(.009*i-.004)*w+bob);
   ctx.stroke();
  }
 }
 ctx.restore();
}
let bed=null;
function citySound(){
 if(!audioEngine||!audioEngine.createGain||audioEngine.constructor.name==="Object")return;
 const a=audioEngine;
 if(!bed){
  const noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate),samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  const band=(freq,q)=>{
   const source=a.createBufferSource(),filter=a.createBiquadFilter(),amp=a.createGain();
   source.buffer=noise;source.loop=true;
   filter.type="bandpass";filter.Q.value=q;filter.frequency.value=freq; amp.gain.value=0;
   source.connect(filter);filter.connect(amp);amp.connect(a.destination);source.start();
   return amp.gain;
  };
  bed=[band(2600,.77),band(225,.84),band(730,2.6)];
 }
 const time=a.currentTime,off=progress.mute||document.hidden||mode!=="play",under=index===2;
 const engine=game.car?Math.max(0,1-Math.abs(game.car.x-player.x)/405):0;
 const street=game.hidden?.006:.012;
 const levels=under?[.002,.039,game.waterHold>game.time?.007:game.surge?.042:.022]:[street,.017+.071*engine,.003+engine*.024];
 for(let i=0;i<3;i++)bed[i].setTargetAtTime(off?0:levels[i],time,off?.045:.32);
}

function titleScene(){
 const s=portraitState,id=runnerIDs.indexOf(progress.animal);
 const narrow=innerWidth/innerHeight<1.06;
 const t=worldAge-s.since,shot=worldAge-s.toss;
 const im=images.winter;
 ctx.fillStyle="#10171b";ctx.fillRect(0,0,view,540);
 if(usable(im)){
  const z=Math.max(view/im.naturalWidth,540/im.naturalHeight)*(lightMotion?1:1.025+.007*Math.cos(t*.49));
  const w=im.naturalWidth*z,h=im.naturalHeight*z;
  ctx.drawImage(im,(view-w)*(narrow?.687:.48)+(lightMotion?0:Math.sin(t*.35)*3),(540-h)*.68,w,h);
 }
 const width=narrow?Math.min(view*.795,221):Math.min(462,view*.444);
 const base=narrow?454:430,center=view*(narrow?.525:.732);
 const variant=headPose(id,t,shot);
 if(s.pose!==variant&&(worldAge>=(s.turn||0)||shot<2.5)){
  s.pose=variant;s.turn=worldAge+.115;
 }
 const key=progress.animal+"_hero"+s.pose,pic=images[key];
 if(!usable(pic))return;
 const w=width*pic.naturalWidth/[586,564,599,593][id];
 const h=w*pic.naturalHeight/pic.naturalWidth;
 // Register on the supporting rear feet. Their screen position stays
 // constant while the head reaches past the shoulder.
 const x=center+[0,.005,-.005,-.004,.016,.010][s.pose]*w;
 s.box={x,base,w,h:width*[.64,.68,.62,.51][id]};
 const nose=muzzle[id][s.pose];
 const nx=x+w*(.50-nose[0]),ny=base-h*nose[1];
 shadow(center-w*.038,base,w*.64,w*.075,.87);
 shadow(center-w*.08,base,w*.40,w*.021,.96);
 mirrorPerspective(key,x,base,w,h,-1,.22);
 if(shot<1.87)tossBread(s,x,base,w,id,shot);
 asset(key,x,base,w,h,-1);
 winterCoat(pic,x,base,w,h,s,id,nx,ny);
 puff(s,worldAge,nx,ny,s.pose===3?-.36:-1,width,[.477,.527,.435,.55][id],0,shot>1.96&&s.pose!==5);
 if(shot>1.47&&shot<2.42){
  const u=(shot-1.47)/.95;
  ctx.save();ctx.globalAlpha=Math.sin(u*Math.PI);
  for(let i=0;i<3;i++)star(center-w*(.37-.09*i),base-w*(.47+u*.19+.046*Math.sin(i*3+u*6)),w*(i===1?.016:.01),"#ffe5a6");
  ctx.restore();
 }
 if(!lightMotion){
  for(let i=0;i<12;i++){
   const x=((rand(i+3)*view+t*(3+rand(i+8)*4))%(view+25))-10,y=(rand(i+55)*340-t*3+1700)%340;
   glow(x,y,1.7+rand(i+1)*2.1,[255,209,123],.3+.22*Math.sin(t*2+i));
  }
 }
}

function render(){
 ctx.setTransform(pixelScale,0,0,pixelScale,0,0);
 if(mode==="story"||mode==="done"){storyView();return;}
 if(["title","chapters","controlsTitle"].includes(mode)){
  titleScene();
 }else renderPlay();
 rain();foreground();
}
function updateHUD(){
 $("objective").textContent=game.snacks>=level.goal?(index===2?"Reach the den":"Reach the exit"):"Snacks for the kits  "+game.snacks+" / "+level.goal;
 for(const [id,num] of [["hunger",game.hunger],["stamina",game.stamina],["seen",game.seen*100]]){
  const i=$(id),value=Math.round(num);i.style.width=value+"%";i.parentElement.setAttribute("aria-valuenow",value);
 }
 $("condition").textContent=game.hidden?"Hidden":game.seen>.4?"Being watched":game.crouch?"Sneaking":game.surge?"Surge active":game.waterRising?"Water rising":game.roadWarning?"Headlights incoming":game.holdTraffic>game.time?"Traffic held":game.waterHold>game.time?"Flow diverted":"Stay low";
 $("charms").textContent="Charms "+progress.charms.filter(Boolean).length+"/3";
 $("sound").textContent=progress.mute?"Muted":"Sound";
 $("route").style.width=Math.round(player.x/level.length*100)+"%";
 const up=availableFlight(1),down=availableFlight(-1);
 const eventText=$("eventTime"),left=index===1?game.canopyUntil-game.time:index===2?game.lift.start+12.85-game.time:0;
 eventText.hidden=left<=0;
 if(left>0){
  eventText.textContent=index===1?"Awnings  "+Math.ceil(left)+"s":left>10.65?"Board lift now":left>8.3?"Lift rising":left>2.35?"Lift holds  "+Math.ceil(left-2.35)+"s":"Lift lowering";
  eventText.classList.toggle("soon",left<3);
 }
 $("stairHint").hidden=!(up||down);
 if(up||down){
  const arrows=up&&down?"↑ ↓":up?"↑":"↓";
  $("stairHint").textContent=arrows+(up&&down?"  Stairs":up?"  Go upstairs":"  Go downstairs");
 }
 $("prompt").hidden=!active;
 if(active){
  $("promptKey").textContent=coarse?"Pocket":"E";
  $("promptText").textContent=active.type==="lost"?"Recover "+game.keep.name:active.type==="bin"?(game.hold>0?(game.hold/rummageTime()<.34?"Lifting lid…":"Searching…"):"Hold to rummage"):active.type==="friend"?"Talk to "+level.friend[1]:active.type==="charm"?"Pocket moon charm":active.type==="tunnel"&&!game.crouch?"Crouch to enter":deviceLabels[active.type]|| (game.snacks>=level.goal?(index===2?"Enter den":"Leave district"):"Check exit");
  $("hold").hidden=active.type!=="bin"||game.hold<=0;
  $("fill").style.width=clamp(game.hold/rummageTime()*100,0,100)+"%";
 }
}
function crouch(){
 if(player.stairs||game.crawl)return;
 game.crouch=!game.crouch;
 document.querySelector('[data-key="KeyC"]').classList.toggle("on",game.crouch);
}
$("overlay").addEventListener("click",event=>{
 const action=event.target.closest("[data-action]")?.dataset.action;
 if(!action){
  if(mode==="title"&&heroPoint(event))toss();
  return;
 }
 if(action==="treat"){toss();return;}
 audio();
 if(action==="storyOpen"){fromTitle=true;openBook(0);return;}
 if(action==="pageNext"||action==="pageBack"){openBook(leaf+(action==="pageNext"?1:-1));return;}
 if(action==="bookEnd"){closeBook();return;}
 if(action==="start"&&!progress.introSeen&&!progress.unlocked){fromTitle=false;openBook(0);return;}
 if(action.startsWith("animal-")){changeRunner(action.slice(7));return;}
 if(action==="start"||action==="next"||action.startsWith("level")){
  const next=action==="start"?progress.unlocked:action==="next"?index+1:Number(action.at(-1));
  reset(next);panel("brief");
 }else if(action==="resume"){
  panel("play");canvas.focus();if(game.time<.12)toast(level.briefing,3.6);
 }else if(action==="title"||action==="chapters"){
  reset(0);panel(action);
 }else panel(action);
});
$("pause").onclick=()=>panel("pause");
$("sound").onclick=()=>{
 progress.mute=!progress.mute;save();
 if(!progress.mute){audio();sound([58,63],"sine",.04);}
 citySound();
 updateHUD();
};
function inputCode(code){
 return ({ArrowUp:"KeyW",ArrowDown:"KeyS",ShiftRight:"ShiftLeft"})[code]||code;
}
function press(code){
 if(code==="KeyC"){crouch();return;}
 if(code==="KeyF"){sniff();return;}
 if(code==="Space")player.jumpBuffer=.145;
 if(code==="KeyE")game.usePressed=true;
 keys.add(code);
}
const supported=new Set(["KeyW","KeyS","KeyF","ArrowLeft","ArrowRight","KeyA","KeyD","KeyC","Space","KeyE","ShiftLeft"]);
addEventListener("keydown",event=>{
 if(mode==="story"){
  if(event.repeat)return;
  if(event.code==="Escape"){event.preventDefault();closeBook();return;}
  if(event.code==="ArrowLeft"){event.preventDefault();if(leaf>0)openBook(leaf-1);return;}
  if(event.code==="ArrowRight"||((event.code==="Enter"||event.code==="Space")&&!event.target.closest("button"))){
   event.preventDefault();if(leaf<2)openBook(leaf+1);else closeBook();return;
  }
 }
 if(event.code==="Escape"){
  if(mode==="play")panel("pause");
  else if(mode==="pause")panel("play");
  else if(mode==="controlsPause")panel("pause");
  else if(mode==="controlsTitle"||mode==="chapters")panel("title");
  return;
 }
 if(mode==="title"&&!event.repeat){
  if(event.code==="KeyT"){event.preventDefault();toss();return;}
  if(event.code==="ArrowRight"||event.code==="ArrowLeft"){
   event.preventDefault();changeRunner(runnerIDs[(runnerIDs.indexOf(progress.animal)+(event.code==="ArrowLeft"?3:1))%4]);return;
  }
  if(event.code==="Enter"&&(!event.target.closest("button")||event.target.closest(".animal"))){
   event.preventDefault();document.querySelector('[data-action="start"]').click();return;
  }
 }
 const code=inputCode(event.code);
 if(mode!=="play"||!supported.has(code))return;
 event.preventDefault();
 if(event.repeat)return;
 press(code);
});
addEventListener("keyup",event=>keys.delete(inputCode(event.code)));
addEventListener("blur",()=>keys.clear());
document.addEventListener("visibilitychange",()=>{if(document.hidden&&mode==="play")panel("pause");});
for(const button of document.querySelectorAll(".touch button")){
 const code=button.dataset.key;
 button.addEventListener("pointerdown",event=>{
  event.preventDefault();button.setPointerCapture(event.pointerId);button.classList.add("active");
  press(code);
 });
 for(const action of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(action,()=>{keys.delete(code);button.classList.remove("active");});
}
function frame(now){
 const dt=clamp((now-last)/1000,0,.05);last=now;worldAge+=dt;
 if(mode==="play"){
  // Keep landings and moving platforms consistent at low frame rates.
  const steps=Math.max(1,Math.ceil(dt*120));
  for(let i=0;i<steps&&mode==="play";i++)update(dt/steps);
  if((hudTimer-=dt)<=0){updateHUD();hudTimer=.062;}
  if((game.soundTime??0)<=game.time){citySound();game.soundTime=game.time+.25;}
 }
 render();requestAnimationFrame(frame);
}
document.querySelector("#treat img").src=ART.bun;
// Keep the decode queue small while the arcade is drawing its WebGL scene.
async function prepareArtwork(){
 const list=Object.values(images);
 for(let i=0;i<list.length;i+=12){
  await Promise.all(list.slice(i,i+12).map(async img=>{
   try { await img.decode(); }
   catch(e) {
    // The browser may decline to retain a decoded texture under GPU pressure.
    // Reject missing artwork, but let the canvas decode a valid image on demand.
    if(!usable(img))throw e;
   }
  }));
 }
}
window.straysReady=prepareArtwork().then(()=>{
 if(Object.keys(images).length!==314)throw Error('Incomplete city artwork');
 reset(0);panel("title");render();
 canvas.dataset.ready='yes';
 $('boot').remove();
 requestAnimationFrame(frame);
 return true;
}).catch(()=>{
 $('boot').textContent='Load failed. Please reload to try again.';
 return false;
});

