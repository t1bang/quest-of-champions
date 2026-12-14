// Static, batched room details. No extra model downloads. Positions are local
// to the same transforms used for picking, reflection and room construction.
export function makeProps({ mat, white, tex, box, quad, fitText, glow, light }) {
  const paint = new Map();
  let zone;
  function color(hex, emis=.23, spec=.23) {
    const key = [zone, hex, emis, spec].join('/');
    if (!paint.has(key)) paint.set(key, Object.assign(mat(white,{tint:hex,emis,spec}),{zone}));
    return paint.get(key);
  }
  const art = (w,h,draw,emis=.55,spec=.08) =>
    Object.assign(mat(tex(w,h,draw),{emis,spec}),{zone});
  const face = (m,T,x,y,z,w,h) => quad(m,T,[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],[x-w/2,y-h/2,z]);
  // Sweep horizontal rings, with optional lateral and depth offsets.
  function loft(m,T,x,z,rows,sides=12) {
    let last;
    for(const [y,w,d=w,off=0,dx=0] of rows) {
      const pts=Array.from({length:sides},(_,i)=>{
        const a=i*2*Math.PI/sides;
        return [x+dx+Math.cos(a)*w,y,z+off+Math.sin(a)*d];
      });
      if(last) for(let i=0;i<sides;i++){
        const j=(i+1)%sides;
        quad(m,T,pts[i],pts[j],last[j],last[i]);
      }
      last=pts;
    }
  }
  function drum(m,T,x,y,z,r,h,n=12){
    loft(m,T,x,z,[[y,r],[y+h,r],[y+h,0]],n);
  }
  // Padded rectangles with a chamfered rim and a soft roll into the top.
  function pad(m,T,x,y,z,w,h,d,r=3){
    const loop=(a,b,H)=>{
      const t=Math.min(r,a/2,b/2);
      return [[-a+t,-b],[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]].map(([u,v])=>[x+u,y+H,z+v]);
    };
    const low=loop(w/2,d/2,0), high=loop(w/2,d/2,h-r),top=loop(w/2-r,d/2-r,h);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      quad(m,T,low[i],low[j],high[j],high[i]);
      quad(m,T,high[i],high[j],top[j],top[i]);
      if(i%2===0)quad(m,T,[x,y+h,z],top[i],top[i+1],top[(i+2)%8]);
    }
  }
  function plaque(text,bg,fg,w=512,h=128){
    return art(w,h,(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(7,7,W-14,H-14);
      fitText(c,text,W/2,H/2+2,H*.68,W-40,fg);
    },.88);
  }
  function cinema(O,PC,seatRows){
    zone=[-1800,-250];
    const velvet=color('#b41d39',.36,.14),wine=color('#611128'),brass=color('#dda34b',.55,.65),
      steel=color('#171321'),leather=color('#391526'),bulb=color('#ffe198',.96,0);
    const stitched=art(128,256,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,0);
      for(let i=0;i<=4;i++)g.addColorStop(i/4,i%2?'#d32b41':'#84122a');
      c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='#651123';c.lineWidth=3;c.setLineDash([4,3]);
      for(let i=1;i<4;i++){c.beginPath();c.moveTo(i*32,0);c.lineTo(i*32,h);c.stroke()}
    },.37);
    const tags=['A','B','C','D'].map(a=>plaque(a,'#331425','#ffd478',64,64));
    for(const [row,z] of seatRows.entries()){
      const y=36+row*4;
      for(const start of [-2250,-1780]){
        box(steel,O,start,start+330,0,6,z+8,z+64);
        for(let i=0;i<5;i++){
          const T={x:start+33+i*66,z,th:Math.PI};
          box(steel,T,-19,19,5,y,-58,-17);
          pad(wine,T,0,y-7,-35,53,12,51);
          pad(velvet,T,0,y,-33,49,15,49,4);
          pad(wine,T,0,y,-62,54,84,15,5);
          pad(velvet,T,0,y+11,-54,49,61,11,3);
          face(stitched,T,0,y+40,-48.35,42,48);
          pad(velvet,T,0,y+64,-55,46,18,17,4);
          face(tags[row],T,0,y+55,-69.6,11,11);
          for(const a of [-27,27]){
            box(leather,T,a-4,a+4,6,y+25,-61,-13);
            pad(steel,T,a,y+24,-35,11,9,53,2);
            drum(brass,T,a,y+33,-18,4.4,1,8);
            drum(steel,T,a,y+34,-18,3.5,.5,8);
          }
        }
      }
      for(const x of [-1906,-1794])box(bulb,O,x-3,x+3,0,2,z+3,z+62);
    }
    // Glass case, hanging kettle, hand crank, striped base and a lit canopy.
    const red=color('#d11c32',.46),ivory=color('#fff1c6',.8),metal=color('#a48b73',.48,.6);
    const stripe=art(128,128,(c,w,h)=>{
      c.fillStyle='#fff4ca';c.fillRect(0,0,w,h);
      c.fillStyle='#c4112c';for(let i=0;i<w;i+=16)c.fillRect(i,0,8,h);
    });
    const title=plaque('POPCORN','#a30e23','#ffe797');
    const T=PC;
    box(wine,T,-66,66,0,10,2,72);
    box(red,T,-65,65,10,114,2,72,{front:stripe,left:stripe,right:stripe});
    box(brass,T,-70,70,110,116,0,78);
    box(steel,T,-69,69,116,122,0,77);
    face(plaque('BBA','#a90c23','#fff1b4',256,128),T,0,60,72.5,84,44);
    for(const x of [-61,61])for(const z of [7,66])box(red,T,x-3,x+3,122,232,z-3,z+3);
    box(wine,T,-62,62,122,233,2,6);
    for(const x of [-20,20])box(metal,T,x-2,x+2,197,230,32,36);
    loft(metal,T,0,34,[[166,0],[170,23],[182,28],[201,28],[202,0]]);
    drum(brass,T,0,201,34,31,3);drum(steel,T,0,204,34,6,6);
    box(brass,T,26,56,185,189,32,36);drum(red,T,54,187,34,4,15);
    const kernels=[ivory,bulb,color('#ffc649',.77),color('#e39228',.7)];
    let seed=124;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    box(ivory,T,-59,59,122,134,9,64);
    for(let i=0;i<135;i++){
      const x=rand()*108-54,z=12+rand()*49,y=132+rand()*9+9*Math.cos(x*.11);
      loft(kernels[i%4],T,x,z,[[y-5,1],[y,6],[y+4,3],[y+5,0]],5);
    }
    for(const side of [-1,1]){
      const pop=Object.assign(mat(white,{tint:'#ffedaa',emis:.8}),{zone});
      pop.motion=t=>{
        const u=(t*1.3+(side+1)*.25)%1;
        return [0,Math.max(0,4*u*(1-u)*52-7),0];
      };
      for(let i=0;i<3;i++){
        const y=134+5*i;
        loft(pop,T,side*(31+7*i),44+5*i,[[y,1],[y+4,5],[y+8,0]],6);
      }
    }
    const glass=art(128,128,(c,w,h)=>{
      c.fillStyle='#f9d18919';c.fillRect(0,0,w,h);
      c.fillStyle='#fff8d82a';c.transform(1,0,-.45,1,0,0);c.fillRect(55,0,8,h);c.fillRect(68,0,2,h);
    },.82,.24);glass.blend=true;
    box(glass,T,-61,61,123,229,6,68);
    box(red,T,-72,72,229,271,-1,78,{front:title});
    box(brass,T,-74,74,271,276,-2,79);
    box(red,T,-60,60,276,286,4,72);
    for(const y of [226,273])for(let x=-66;x<=66;x+=12)face(bulb,T,x,y,79.5,4,4);
    box(ivory,T,-59,59,221,226,6,67);
    light(T,[0,194,83],'#ffb743',.54);glow('#ffb43b',T,0,208,81,205,198);
  }
  function wardrobe(){
    zone=[-1550,570];
    const pole=color('#ca975a',.42,.5),oak=color('#542d25'),ink=color('#201926',.3,.1),
      cream=color('#f7ead2',.5,.05),led=color('#ffeec4',.92,0);
    const kits=[['#172c51','#f1d6a3','03'],['#b5152b','#ffead2','11'],['#157770','#fbeac7','24'],
      ['#251c2c','#ffbe37','01'],['#e9dec3','#9a2026','23'],['#563e95','#e9c4fa','88']];
    const jerseys=kits.map(([bg,fg,no],i)=>art(256,256,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);
      c.fillStyle=fg;
      for(const y of [84,94,231,242])c.fillRect(0,y,w,5);
      c.fillStyle=bg;c.fillRect(51,75,154,38);
      c.beginPath();c.arc(128,0,43,0,Math.PI);c.fillStyle=fg;c.fill();
      c.beginPath();c.arc(128,0,36,0,Math.PI);c.fillStyle='#191421';c.fill();
      fitText(c,['ARCADE','T1 BANG','CEDAR','BIG BANG','IOWA','ALL STAR'][i],128,74,28,144,fg);
      fitText(c,no,128,145,105,140,fg);
      c.fillStyle=fg;c.fillRect(155,207,32,14);c.fillStyle=bg;c.fillRect(159,210,24,3);
      for(let j=0;j<6;j++){
        const g=c.createLinearGradient(j*43,0,j*43+43,0);g.addColorStop(0,'#19092146');g.addColorStop(.48,'#ffffff16');g.addColorStop(1,'#18071843');
        c.fillStyle=g;c.fillRect(j*43,0,43,h);
      }
    },.62,.03));
    // The front print follows the sleeve silhouette, with actual side seams and a back.
    function jersey(T,x,i){
      const m=color(kits[i][0],.55,.03);
      const outline=[[-11,264],[-37,254],[-46,218],[-30,212],[-26,220],[-27,146],[27,146],[26,220],[30,212],[46,218],[37,254],[11,264]];
      const v=([u,y],z)=>[x+u,y,z];
      for(let j=0;j<outline.length;j++){
        const a=outline[j],b=outline[(j+1)%outline.length];
        quad(m,T,v(a,40),v(b,40),v(b,50),v(a,50));
      }
      for(const [a,b,c,d] of [[0,11,10,1],[1,10,7,4],[4,7,6,5],[1,4,3,2],[7,10,9,8]]){
        // Piecewise UV mapping keeps stripes continuous at the sleeves.
        const corners=[a,b,c,d].map(n=>outline[n]);
        const uv=([u,y])=>[(u+46)/92,(264-y)/118];
        quad(m,T,...corners.map(p=>v(p,40)));
        quad(jerseys[i],T,...corners.map(p=>v(p,50)),corners.flatMap(uv));
      }
      for(const side of [-1,1]){
        quad(oak,T,[x,282,45],[x+side*34,259,45],[x+side*34,254,45],[x,277,45]);
        quad(pole,T,[x,282,46],[x+side*34,259,46],[x+side*34,258,46],[x,281,46]);
      }
      drum(pole,T,x,280,45,1.5,20,6);
    }
    function sneaker(T,x,i){
      const upper=color(kits[i][0],.55,.03);
      loft(cream,T,x,40,[[20,8,21],[25,9,23],[26,0]],10);
      loft(upper,T,x,40,[[25,9,22],[32,8,21],[39,7,11,-9],[47,7,9,-12],[47,0]],10);
      drum(ink,T,x,47,28,5,.4,8);
      for(let j=0;j<3;j++)box(cream,T,x-5,x+5,33+j*1.6,34+j*1.6,52-j*4,54-j*4);
    }
    const signs=[plaque('HOME  /  01','#241a23','#ffd394'),plaque('AWAY  /  02','#241a23','#ffd394')];
    return (r,N,S,O)=>{
      for(const [side,T] of [N(-1560,r.z0+2),S(-1560,r.z1-2)].entries()){
        box(oak,T,-310,310,0,20,0,70);
        box(ink,T,-310,310,68,78,0,70);box(pole,T,-310,310,70,73,70,71);
        box(ink,T,-310,310,312,326,0,70);box(led,T,-306,306,310,313,62,69);
        box(pole,T,-304,304,294,300,42,48);
        for(const x of [-305,0,305]){drum(pole,T,x,78,45,3.5,235,8);drum(ink,T,x,78,45,9,6,8)}
        box(oak,T,-308,308,78,312,0,6);
        for(let j=0;j<6;j++){
          const x=-250+100*j,i=side?5-j:j;
          box(ink,T,x-47,x+47,88,304,6,9);
          jersey(T,x,i);
          for(const s of [-1,1])sneaker(T,x+s*11,i);
          box(oak,T,x-32,x+32,78,90,21,60);
          box(color(kits[i][0],.55,.03),T,x-33,x+33,90,99,20,61);
        }
        face(signs[side],T,0,362,10,204,50);
      }
      const T=N(-1550,580);
      pad(ink,T,0,0,0,126,14,67);
      pad(pole,T,0,12,0,134,7,76);
      pad(color('#891830',.41),T,0,17,0,140,35,80,8);
      for(const x of [-35,0,35])for(const z of [-16,16])drum(ink,T,x,52,z,2,.4,8);
    };
  }
  function library(){
    zone=[-2950,-260];
    const wood=color('#562e1c',.28),gold=color('#ca9351',.48,.4),edge=color('#2a1515',.29);
    const sets=[0,1,2].map(seed=>art(1024,512,(c,w,h)=>{
      const cols=['#904537','#39476b','#3e7066','#9f652e','#624163','#762937','#264455','#c29156','#593c30'];
      c.fillStyle='#180e11';c.fillRect(0,0,w,h);
      let n=seed*13+4;
      for(let r=0;r<4;r++){
        const y=r*128+118;
        for(let x=5;x<w-9;){
          const bw=14+n*19%23,bh=79+n*7%34;
          const g=c.createLinearGradient(x,0,x+bw,0);g.addColorStop(0,'#241621');g.addColorStop(.2,cols[(n+seed)%cols.length]);g.addColorStop(.84,cols[(n+seed)%cols.length]);g.addColorStop(1,'#1e1011');
          c.fillStyle=g;c.fillRect(x,y-bh,bw,bh);
          c.fillStyle='#f7cb83';for(const d of [5,10,bh-12])c.fillRect(x+3,y-d,bw-6,1.8);
          if(bw>19){c.fillStyle='#221320aa';c.fillRect(x+3,y-bh+18,bw-6,23);c.fillStyle='#f7d6a2';c.font='bold 11px serif';c.textAlign='center';c.fillText(['✦','I','II','III','◆'][n%5],x+bw/2,y-bh+34)}
          x+=bw+1;n++;
        }
      }
    },.43));
    const ends=['ARCADE','LEGENDS'].map(t=>plaque(t,'#133734','#f7d993',512,128));
    return (T,hw,h=420,d=50,seed=1,name)=>{
      const frame=name?Object.assign(mat(white,{tint:'#562e1c',emis:.28}),{fb:name}):wood;
      const sp=sets[seed%3];
      if(name){
        const secret=Object.assign(mat(sp.t,{emis:.43}),{fb:name});
        box(frame,T,-hw,hw,0,h,0,d,{front:secret});return;
      }
      const low=h<400,rows=low?2:4;
      box(frame,T,-hw,hw,0,h,0,d-5);
      for(let j=0;j<rows;j++){
        let y=j*h/rows,u=Math.min(1,hw/(h/rows*4)),v=(j+seed)%4/4;
        quad(sp,T,[-hw,y+h/rows,d-4],[hw,y+h/rows,d-4],[hw,y,d-4],[-hw,y,d-4],[0,v,u,v+.25]);
        box(wood,T,-hw,hw,y,y+10,0,d+2);box(gold,T,-hw,hw,y+6,y+7, d+2,d+3);
      }
      for(let x=-hw;x<=hw+.1;x+=2*hw/Math.ceil(hw/110))box(wood,T,x-5,x+5,0,h,d-5,d+4);
      box(edge,T,-hw-7,hw+7,h,h+13,0,d+6);
      box(gold,T,-hw-7,hw+7,h+4,h+7,0,d+7);
      if(low) for(const s of [-1,1]){
        const x=s*(hw+5.5);
        quad(ends[seed%2],T,[x,95,1],[x,95,39],[x,85,39],[x,85,1]);
      }
    };
  }
  function sports(H,B){
    zone=[440,1420];
    const frame=color('#131526',.28,.44),steel=color('#49516c',.31,.55),gold=color('#ffc153',.8),
      blue=color('#1361db',.58,.3),red=color('#ce1747',.58,.3),cyan=color('#39edff',.98,0),pink=color('#ff3f6d',.98,0);
    const rink=art(512,1024,(c,w,h)=>{
      const ice=c.createLinearGradient(0,0,0,h);
      ice.addColorStop(0,'#731134');ice.addColorStop(.5,'#141c3b');ice.addColorStop(1,'#063a7d');
      c.fillStyle=ice;c.fillRect(0,0,w,h);
      c.fillStyle='#8caff579';
      for(let y=8;y<h;y+=14)for(let x=8;x<w;x+=14)c.fillRect(x,y,2,2);
      c.strokeStyle='#94dbff';c.lineWidth=5;
      c.strokeRect(10,10,w-20,h-20);
      c.fillStyle='#b9dcff';c.fillRect(0,508,w,8);
      for(const [y,r,col] of [[0,168,'#ff4b79'],[1024,168,'#40e4ff'],[512,111,'#85bfff'],[512,94,'#99bcec']]){
        c.strokeStyle=col;c.beginPath();c.arc(256,y,r,0,Math.PI*2);c.stroke();
      }
      for(const x of [87,425])for(const y of [265,759]){c.beginPath();c.arc(x,y,39,0,Math.PI*2);c.stroke();c.fillRect(x-4,y-4,8,8)}
      c.save();c.translate(256,512);c.rotate(Math.PI/2);c.fillStyle='#132650';c.fillRect(-79,-28,158,56);
      fitText(c,'BBA',0,1,48,140,'#ffffff');c.restore();
    },.86,.075);
    for(const s of [-1,1]){
      const tint=s<0?red:blue, led=s<0?pink:cyan;
      for(const a of [-70,70]){
        pad(frame,H,a,0,s*121,34,9,38);
        pad(tint,H,a,9,s*121,26,60,30);
        pad(led,H,a,13,s*121,27,5,31,1);
      }
      box(led,H,-83,83,56,60,s*71-71,s*71+71);
      pad(frame,H,0,60,s*74,195,39,150,7);
      box(tint,H,-98,98,71,93,s*72-72,s*72+72);
      box(led,H,-99,99,92,95,s*71-71,s*71+71);
      pad(tint,H,0,101,s*149,193,16,12,3);
      box(frame,H,-40,40,103,115,s*149-7,s*149+7);
      for(const x of [-91,91])box(led,H,x-2,x+2,114,116,s*70-70,s*70+70);
      const x=s*18,z=s*97;
      drum(frame,H,x,103,z,17,2);drum(tint,H,x,105,z,16,5);
      drum(led,H,x,110,z,13,1);
      loft(tint,H,x,z,[[111,11],[115,6],[127,7],[130,5],[130,0]]);
    }
    box(frame,H,-92,92,96,103,-144,144,{top:rink});
    for(const x of [-92,92])pad(steel,H,x,100,0,14,14,295,3);
    const title=plaque('AIR HOCKEY','#10192c','#e1fbff');
    for(const s of [-1,1]){
      const side={x:H.x+s*99,z:H.z,th:s*Math.PI/2};
      face(title,side,0,81,0,94,24);
      for(let j=0;j<5;j++)for(const a of [-1,1])box(frame,side,a*(65+7*j)-2,a*(65+7*j)+2,76,87,0,1);
    }
    const glide=t=>[49*Math.sin(t*1.69),0,55*Math.sin(t*2.2)];
    const puck=Object.assign(mat(white,{tint:'#17111d',emis:.26}),{zone,motion:glide});
    const logo=Object.assign(mat(white,{tint:'#ffc153',emis:.8}),{zone,motion:glide});
    drum(puck,H,0,103,0,12,5);drum(logo,H,0,108,0,8,.5);
    light(H,[0,158,140],'#3285ff',.38);
    // Polished maple deck, arrows, recessed gutters, illuminated pinsetter.
    const maple=art(256,1024,(c,w,h)=>{
      for(let i=0;i<16;i++){
        c.fillStyle=['#dea65c','#e9b570','#db9f59','#efbf80','#e8b478'][i%5];c.fillRect(i*16,0,16,h);
        c.fillStyle='#5a2e153a';c.fillRect(i*16,0,1,h);
        for(let j=0;j<4;j++)c.fillRect(i*16,(j*260+i*93)%h,16,1);
        c.fillStyle='#8b461411';for(let j=0;j<6;j++)c.fillRect(i*16+2*j+2,(j*127+i*57)%h,1,300);
      }
      c.fillStyle='#532628';c.fillRect(0,950,w,8);
      for(let i=-3;i<=3;i++){
        const x=128+i*31,y=683+Math.abs(i)*28;
        c.beginPath();c.moveTo(x,y);c.lineTo(x-7,y+25);c.lineTo(x+7,y+25);c.fill();
        c.beginPath();c.arc(x,878,3,0,Math.PI*2);c.fill();
      }
    },.52,.22);
    box(frame,B,-94,94,0,8,-630,0);
    box(steel,B,-68,68,8,11,-625,0,{top:maple});
    for(const s of [-1,1]){
      const x=87*s;
      box(steel,B,x-6,x+6,7,16,-622,0);box(s>0?pink:cyan,B,x-2,x+2,16,17,-617,0);
      box(frame,B,x-7,x+7,12,189,-644,-613);box(pink,B,x-2,x+2,14,145,-613,-612);
      for(let j=1;j<8;j++)box(blue,B,x-6,x+6,9,14,-j*75-16,-j*75+16);
    }
    box(frame,B,-88,88,0,170,-646,-626);
    box(frame,B,-94,94,99,180,-645,-587);
    box(pink,B,-94,94,172,176,-589,-586);
    face(plaque('BANG LANES','#160d32','#ffdb72'),B,0,147,-586,165,39);
    face(plaque('01  /  TEN PIN','#07122c','#57f5ff'),B,0,114,-586,109,24);
    box(cyan,B,-84,84,95,100,-608,-590);
    light(B,[0,76,-560],'#85dcff',.55);
    // Ball return is beside the foul line, clear of the club door.
    pad(frame,B,127,0,-111,54,42,174,7);
    for(const x of [108,146])box(steel,B,x-4,x+4,41,51,-189,-30);
    for(const [i,c] of [color('#8c3ee8',.41,.7),blue,gold].entries()){
      const z=-61-i*44;
      loft(c,B,127,z,[[43,0],[47,11],[53,16],[61,18],[69,16],[76,11],[79,0]],16);
      for(const [a,b] of [[-4,2],[4,2],[0,8]])drum(frame,B,127+a,76,z+b,1.9,b===8?1.1:2.5,8);
    }
    pad(steel,B,127,0,-203,55,91,53,8);face(plaque('RETURN','#0e1322','#ffcb62'),B,127,72,-175,50,15);
  }
  return {cinema,wardrobe,library,sports};
}
