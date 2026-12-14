import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, MACHINES } from '../config.js';
import { WEAR, MOVES, PRIZES } from '../prizes.js';
import { EMOTES, samplePose } from '../avatar.js';
import { beatCopy, stepSeconds, sequence, challenge, pitches, chords, TITLES } from '../encore.js';
import { buildEncore } from '../encore-rooms.js';
import { PLAN } from '../rooms2.js';
import { createX2 } from '../x2.js';

test('shared beats are bounded and detached from sender data',()=>{
  const beat={bpm:126,swing:32,rows:[0xFFFF,0,4,32768],unrelated:'ignored'};
  const copy=beatCopy(beat);
  assert.ok(Math.abs(16*60/126/4-Array.from({length:16},(_,i)=>stepSeconds(copy,i)).reduce((a,b)=>a+b))<1e-9);
  assert.ok(stepSeconds(copy,0)>stepSeconds(copy,1));
  assert.equal(copy.unrelated,undefined);
  beat.rows[0]=0;assert.equal(copy.rows[0],65535);
  for (const b of [{bpm:0},{bpm:NaN},{bpm:'126'},{swing:-1},{rows:[-1,0,0,0]},{rows:[0,0,0,65536]},{rows:[1,2,3]}])
    assert.equal(beatCopy({...beat,...b}),null);
});
test('same seed repeats a challenge and only playable IDs can issue one',()=>{
  const a=sequence(444),b=sequence(444);
  for(let j=0;j<80;j++)assert.equal(a(8),b(8));
  assert.ok(challenge('steps',42,300));
  for (const tuple of [['beats',42,4],['unknown',1,1],['steps',0,4],['steps',1,-5],['kit',1,3.5]])assert.equal(challenge(...tuple),false);
});
test('guitar diagrams skip muted strings and sound the correct frets',()=>{
  assert.deepEqual(pitches(chords[0]),[40,47,52,55,59,64]);
  assert.deepEqual(pitches(chords[3]),[50,57,62,66]);
  for(const c of chords)assert.equal(c.frets.length,c.fingers.length);
});
test('shop SKUs stay unique and legacy avatar indices remain stable',()=>{
  assert.deepEqual(WEAR.slice(0,8).map(w=>w.id),['tee-red','tee-black','tee-white','tee-blue','tee-green','tee-gold','tee-purple','tee-orange']);
  const drop=WEAR.filter(w=>w.design&&w.id.startsWith("studio-"));
  assert.equal(drop.length,13);assert.equal(drop.filter(w=>!w.cost).length,2);
  for(const w of [...drop,...MOVES])assert.equal(PRIZES.filter(p=>p.id===w.id).length,w.cost?1:0);
  assert.ok(GAMES.find(g=>g.id==='bslam')?.play);
  assert.ok(!MACHINES.some(g=>g.id==='slamjam'));
  assert.ok(!PLAN.hallSolids.some(([x,z,X,Z])=>x<=-200&&X>=-200&&z<-2100&&Z>-2100));
});
test('all joint clips have finite interpolated frames',()=>{
  for(const move of [...EMOTES,'walk','kick','punch','spin','jump','blast']){
    const frames=Array.from({length:12},(_,i)=>samplePose(move+':'+i));
    for(const p of frames) for(const k of ['aL','aR','lL','lR'])assert.ok(p[k].every(Number.isFinite));
    assert.ok(new Set(frames.map(p=>JSON.stringify(p))).size>=5,move);
  }
});
function fixture(){
  const stations={},noop=()=>{}, R=PLAN.rooms;
  const transform=th=>(x,z)=>({x,z,th});
  const stat=(id,label,x,z,th,w,min,max,open,extra)=>{stations[id]={id,x,z,T:{th},min,max,open,...extra}};
  buildEncore({R,N:transform(0),S:transform(Math.PI),W:transform(Math.PI/2),E:transform(-Math.PI/2),stat,
    box:noop,quad:noop,tri:noop,mat:()=>({}),flat:noop,sign:noop,shell:noop,light:noop,CH:560,handlers:{}});
  const P={x:2600,z:-100,eye:300,yaw:0,pitch:0};
  const room={hideFb:noop,setBalls:noop};
  const c={room,P,stations,toast:noop,hub:noop,show:noop,closePanel:noop,legacyCollide:noop,setGoal:g=>c.goal=g,
    peers:new Map(),store:{get:noop,set:noop},paused:()=>!!c.frozen};
  return {P,c,x:createX2(c),stations};
}
test('the three rooms have walkable entries, usable stations and clear approaches',()=>{
  const {P,c,x,stations}=fixture();
  for(const name of ['studio','steps','encore']){
    const r=PLAN.rooms[name];
    assert.equal(x.roomOf(r.entry),name);
    assert.ok(PLAN.lanes.some(([x0,z0,x1,z1])=>x0<r.x1-110&&x1>r.x0+110&&z0<r.z1-110&&z1>r.z0+110));
  }
  for(const id of [...Object.keys(TITLES),'booth1','booth2']){
    const s=stations[id];assert.ok(s);
    assert.ok(x.goTo(id));const dest=c.goal.path.at(-1);
    assert.equal(x.roomOf(dest),s.room2);
    Object.assign(P,dest);x.collide();
    assert.deepEqual([P.x,P.z],[dest.x,dest.z],id);
    assert.ok(s.min.every((n,i)=>n<s.max[i]));
  }
});
test('laser relay scores a visible disc once, pauses and clears when leaving',()=>{
  const {P,x,c}=fixture();Object.assign(P,{x:-1700,z:-2820,yaw:Math.PI});
  const old=globalThis.document;
  const hidden=new Map();
  c.room.hideFb=(id,hide)=>hidden.set(id,hide);
  const el={remove(){},querySelectorAll:()=>[{},{}],querySelector:()=>({}),getContext:()=>new Proxy({},{get:()=>()=>{}})};
  globalThis.document={createElement:()=>el,querySelector:()=>el,body:{append(){},classList:{add(){},remove(){}}}};
  try{
    x.laser.relay();const lz=x.dbg.LZ;
    assert.ok(lz.on);assert.equal(PLAN.targets.length,15);
    assert.equal(hidden.get('relay-discs'),false);assert.equal(hidden.get('power-0'),true);
    const [a,b,d]=PLAN.targets[lz.target];
    P.yaw=Math.atan2(a-P.x,P.z-d);P.pitch=Math.atan2(b-P.eye,Math.hypot(a-P.x,d-P.z));
    x.override().open();x.override().open();assert.equal(lz.score,1);
    c.frozen=true;x.update(.25,[]);assert.equal(lz.t,45);
    c.frozen=false;x.update(.25,[]);assert.equal(lz.t,44.75);
    P.x=0;P.z=0;x.update(.01,[]);assert.equal(lz.on,false);assert.equal(lz.target,-1);
    assert.equal(hidden.get('relay-discs'),true);assert.equal(hidden.get('power-0'),false);
  }finally{globalThis.document=old}
});
