import {TITLES} from './encore.js?v=encore-1';

// Each prop is built in its own wall-local frame. The pick volume and standing
// spot use that same frame so a map destination always faces its controls.
export function buildEncore(k){
  const {box,quad,tri,mat,white,flat,sign,shell,light,stat,R,handlers,N,S,E,W,O,CH}=k;
  const color=(t,emis=.18,spec=.32)=>Object.assign(mat(white,{tint:t,emis,spec}),{zone:[3630,-100]});
  const ebony=color('#151324'), black=color('#070912'), brass=color('#ffbb51',.45,.8),
    wood=color('#773221'),leather=color('#a34a2a'), red=color('#da163b'),steel=color('#9294aa',.38,.85),
    ivory=color('#fff3cd',.5), mint=color('#38ffd6',.95), pink=color('#ff397b',.94),violet=color('#824bff',.89);
  const leds=[pink,brass,mint,violet];
  const fluted=(a,b)=>flat(128,128,c=>{
    c.fillStyle=a;c.fillRect(0,0,128,128);
    for(let x=0;x<128;x+=16){
      c.fillStyle=b;c.fillRect(x,0,12,128);c.fillStyle='#fff1';c.fillRect(x,0,2,128);
    }
    c.fillStyle='#0b0a12';c.fillRect(0,108,128,20);
    c.fillStyle='#e8a95e';c.fillRect(0,108,128,1);
  },{repeat:true,emis:.22});
  const boards=flat(256,256,c=>{
    c.fillStyle='#271424';c.fillRect(0,0,256,256);
    for(let j=0;j<8;j++){
      c.fillStyle=['#562727','#422025','#4d2625'][j%3];c.fillRect(0,j*32,256,31);
      c.fillStyle='#211222';c.fillRect(j*79%256,j*32,1,31);
      c.fillStyle='#fff1';c.fillRect(0,j*32,256,1);
    }
  },{repeat:true,spec:.45,floor:true});
  shell(R.studio,fluted('#110f19','#49201e'),boards,black,{n:[[3620,160]],s:[[3620,160]],e:true});
  shell(R.encore,fluted('#071d1c','#123b32'),boards,black,{e:true,w:true,s:true});
  shell(R.steps,fluted('#090719','#161242'),ebony,black,{n:true,w:true,e:true});
  function portal(T,title,c,m){
    for(const i of [-157,157])box(m,T,i-4,i+4,0,358,0,6);
    box(m,T,-161,161,350,358,0,6);
    sign(title,c,T,211,434);
  }
  portal(N(3620,-898),'NEON STEPS','#ff4ba3',pink);
  portal(S(3620,698),'ENCORE LOUNGE','#ffe686',brass);
  for(const T of [N(3620,702),S(3620,-902)])portal(T,'BANG STUDIOS','#39ffd6',mint);
  portal(W(2802,-100),'ARCADE','#ffb438',brass);
  for(const [z,c,m] of [[-100,'#ffc99f',brass],[1360,'#ffbd77',brass],[-1540,'#bb68ff',violet]]){
    for(const i of [-1,1]){
      for(const j of [0,1,2])box(m,O,3150+j*400,3310+j*400,CH-10,CH-1,z+362*i,z+362*i+18);
      light(O,[3650+500*i,408,z],c,.76);
    }
    light(O,[3650,455,z],'#fff4db',.52);
  }
  // A stepped lathe. Axial drums, dials and records share one bounded mesh budget.
  function round(T,m,x,y,z,r,h,front=false,cap=m,n=16){
    const p=(i,t)=>{const a=2*Math.PI*i/n,b=r*Math.sin(a);return [x+r*Math.cos(a),y+(front?b:t),z+(front?t:b)]};
    for(let i=0;i<n;i++){
      quad(m,T,p(i,0),p(i+1,0),p(i+1,h),p(i,h));
      tri(cap,T,p(i,h),p(i+1,h),[x,y+(front?0:h),z+(front?h:0)],[0,0],[0,1],[1,1]);
    }
  }
  function spot(id,T,half,depth,d,pitch,room2='studio',label=TITLES[id]){
    const side=Math.abs(Math.sin(T.th))>.5, dx=Math.sin(T.th),dz=Math.cos(T.th);
    const x=T.x+dx*depth/2,z=T.z+dz*depth/2,w=side?depth/2:half,h=side?half:depth/2;
    const seat=!TITLES[id], approach={x:T.x+dx*d,z:T.z+dz*d,pitch};
    stat(id,label.toUpperCase(),x,z,T.th,half*2,[x-w,0,z-h],[x+w,365,z+h],
      ()=>seat?handlers.sit(id):handlers.encore(id),{room2,approach,...(seat?{seat:[approach.x,0,approach.z]}:{})});
    if(!seat) sign(label.toUpperCase(),room2==='encore'?'#ffd688':id==='steps'?'#ff4aa9':'#43ffe0',T,Math.min(half+14,258),410);
  }
  function speaker(T,x,y,z,w=46){
    box(black,T,x-w,x+w,y,y+3*w,z,z+w);
    for(const [dy,r] of [[1,.79],[2.35,.37]]){
      round(T,steel,x,y+w*dy,z+w,w*r,4,true,ebony);
      round(T,black,x,y+w*dy,z+w+5,w*r*.77,4,true);
      round(T,brass,x,y+w*dy,z+w+10,w*r*.36,3,true);
    }
  }
  function desk(T,w){
    for(const x of [-w+15,w-15])box(ebony,T,x-12,x+12,0,131,16,126);
    box(wood,T,-w,w,129,152,0,150);
    box(brass,T,-w,w,139,143,150,152);
    box(black,T,-w+6,w-6,152,165,7,144);
  }
  // Guitar, six strings, bridge, pickups and combo amp
  {
    const T=N(3120,-889);
    spot('guitar',T,190,185,478,-.19);
    box(ebony,T,-188,188,0,26,0,181);
    box(brass,T,-188,188,11,15,181,184);
    speaker(T,86,26,56,55);
    box(steel,T,27,146,191,207,56,112);
    for(let i=0;i<6;i++)round(T,black,39+i*19,199,112,5,5,true);
    const x=-68;
    box(black,T,x-10,x+10,25,273,51,65);
    const shape=[[-12,140],[-38,166],[-46,139],[-33,113],[-53,90],[-54,55],[-31,34],[20,36],[46,57],[49,85],[27,116],[43,145],[39,176],[13,146]];
    for(let i=0;i<shape.length;i++){
      const [a,b]=shape[i],[c,d]=shape[(i+1)%shape.length];
      quad(wood,T,[x+a,b,94],[x+c,d,94],[x+c,d,116],[x+a,b,116]);
      tri(red,T,[x+a,b,116],[x+c,d,116],[x,94,116],[0,0],[0,1],[1,1]);
    }
    box(wood,T,x-11,x+11,122,322,104,119);
    box(brass,T,x-16,x+16,310,355,105,120);
    for(let j=0;j<3;j++)for(const i of [-1,1])round(T,ivory,x+17*i,319+j*13,113,5,8,true);
    for(let y=147;y<310;y+=13)box(steel,T,x-11,x+11,y,y+1,119,120);
    round(T,ivory,x+9,91,116,27,2,true);
    for(const y of [67,94,121])box(black,T,x-16,x+16,y,y+8,118,122);
    for(let i=-7.5;i<8;i+=3)box(steel,T,x+i,x+i+.8,70,323,122,123);
    for(const y of [64,81])round(T,brass,x+32,y,116,5,6,true);
    light(T,[0,286,225],'#ffca8c',.72);
  }
  // Four banks of sixteen backlit sequencer switches and a level display
  {
    const T=N(4180,-889);
    spot('beats',T,185,180,402,-.32);desk(T,172);
    box(black,T,-164,164,169,330,5,18);
    for(let j=0;j<32;j++){
      const x=-154+j*9.7;
      box(leds[j%4],T,x,x+6,183,201+Math.sin(j*.82)**2*101,18,20);
    }
    for(let r=0;r<4;r++)for(let i=0;i<16;i++){
      const x=-152+i*19,z=44+r*24;
      box((i*5+r*3)%7<3?leds[r]:steel,T,x,x+16,165,174,z,z+19);
    }
    for(let i=0;i<12;i++)round(T,steel,-138+25*i,165,27,8,17,false,black,8);
    light(T,[0,333,230],'#ff9277',.7);
  }
  {
    const T=S(3120,690);
    spot('keys88',T,214,160,448,-.29);desk(T,212);
    for(let i=0;i<28;i++){
      const x=-196+i*14;
      box(ivory,T,x,x+13,165,174,56,140);
      if([0,1,3,4,5].includes(i%7))box(black,T,x+9,x+17,174,186,56,103);
    }
    for(const i of [-1,1])speaker(T,164*i,165,0,34);
    box(black,T,-115,115,182,322,0,15);
    for(let j=0;j<7;j++)for(let i=0;i<4;i++){
      const x=-105+i*51+(i+j)%4*5,y=198+j*16;
      box(leds[j%4],T,x,x+24+j*2,y,y+7,16,18);
    }
    light(T,[0,313,210],'#bbedff',.66);
  }
  {
    const T=S(4180,690);
    spot('vocals',T,175,187,425,-.13);
    for(let i=-5;i<=5;i++)box(i%2?ebony:black,T,i*31-14,i*31+14,36,356,0,i%2?18:30);
    round(T,brass,0,0,105,58,9);
    round(T,steel,0,9,105,5,188);
    round(T,brass,0,193,105,24,62);
    round(T,steel,0,255,105,25,41);
    for(let y=256;y<297;y+=7)round(T,black,0,y,105,26,2);
    box(steel,T,-10,42,175,181,105,154);
    box(steel,T,37,41,176,248,150,154);
    round(T,steel,39,261,151,42,6,true,ebony);
    box(red,T,-82,82,314,355,35,42);
    sign('ON AIR','#ff6170',{...T,z:T.z-44},76,335,512);
    light(T,[80,333,205],'#ffb393',.7);
  }
  {
    const T=E(4490,-100);
    spot('kit',T,214,184,514,-.25);
    box(red,T,-216,216,0,6,0,185);
    round(T,red,0,88,57,81,100,true);
    round(T,steel,0,88,157,80,9,true,black);
    sign('BB','#ffbd46',E(4322,-100),53,91,512);
    for(const i of [-1,1]){
      for(const [x,y,z,r] of [[i*53,172,72,44],[i*137,80,116,52]]){
        round(T,steel,x,6,z,5,y);
        round(T,red,x,y,z,r,54);
        for(const a of [0,49])round(T,steel,x,y+a,z,r+2,6,false,ivory);
      }
      round(T,steel,i*158,6,55,4,273+i*24);
      round(T,brass,i*158,263+i*24,55,58,5);
      round(T,brass,i*158,268+i*24,55,14,6);
    }
    light(T,[0,355,290],'#ffd1ac',.8);
  }
  // Listening booths and record sleeves, upholstered seats facing the deck.
  for(const [T,id] of [[W(2804,1370),'booth1'],[E(4496,1370),'booth2']]){
    spot(id,T,249,195,258,-.34,'encore','Sit in booth '+id.slice(-1));
    box(wood,T,-245,245,2,58,20,192);
    box(brass,T,-245,245,28,34,192,194);
    for(let j=-1;j<=1;j++){
      const x=j*133;
      box(leather,T,x-65,x+65,58,100,60,194);
      box(wood,T,x-65,x+65,98,232,16,62);
      for(let y=119;y<231;y+=35){
        box(leather,T,x-63,x+63,y-14,y+17,62,72);
        for(const i of [-1,1])round(T,brass,x+30*i,y,72,3,3,true,brass,8);
      }
      box(brass,T,x-60,x+60,262,406,4,10);
      box(ebony,T,x-55,x+55,267,401,10,13);
      round(T,black,x,336,14,49,6,true,j===0?brass:black);
      round(T,leds[j+1],x,336,20,17,4,true);
    }
    for(const i of [-1,1]){
      box(wood,T,i*221-19,i*221+19,48,158,16,195);
      box(leather,T,i*221-21,i*221+21,149,167,18,195);
    }
    light(T,[0,345,204],'#ffb362',.8);
  }
  {
    const T=S(3620,2004);
    spot('wax',T,224,190,520,-.21,'encore','Encore • Vinyl Flip');
    desk(T,208);
    for(const i of [-1,1]){
      speaker(T,310*i,0,48,88);
      round(T,steel,i*106,165,77,63,6);
      round(T,black,i*106,171,77,57,4);
      round(T,i<0?pink:mint,i*106,175,77,19,2);
      box(brass,T,i*106+43,i*106+48,179,185,26,114);
      round(T,brass,i*106,275,10,78,11,true,black);
      round(T,brass,i*106,275,21,26,6,true);
    }
    for(let i=0;i<4;i++)for(let j=0;j<6;j++)
      box(leds[i],T,i*17-32,i*17-21,165,173,23+18*j,36+18*j);
    light(T,[0,410,295],'#ffeeaf',.87);
  }
  {
    const T=N(3620,-2214);
    spot('steps',T,296,195,652,-.24,'steps');
    for(const i of [-1,1]){
      speaker(T,i*379,2,16,97);
      for(let j=0;j<5;j++){
        const rail=j%2===0?pink:mint,s=i*(548+j*31);
        box(rail,T,s-6,s+6,0,433,185+j*208,198+j*208);
        box(rail,T,Math.min(s,0),Math.max(s,0),433,443,185+j*208,198+j*208);
      }
    }
    box(black,T,-290,290,1,363,4,165);
    for(let i=0;i<19;i++){
      const x=-260+28*i;
      for(let j=0;j<5+Math.floor(8*Math.sin(i*1.7)**2);j++)
        box(leds[Math.floor(j/4)],T,x,x+22,53+j*22,68+j*22,166,170);
    }
    for(let i=-3;i<=3;i++)for(let j=0;j<7;j++){
      const x=i*106,z=214+j*106;
      box(black,T,x-52,x+52,0,3,z,z+104);
      box(leds[(i+3+j*3)%4],T,x-49,x+49,3,6,z+3,z+101);
    }
    light(T,[0,352,256],'#42fffe',.75);
  }
}
