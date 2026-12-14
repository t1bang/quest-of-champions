import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CEDAR, cedarCabinet } from '../cedar-cabinet.js';
import { GAMES, MACHINES } from '../config.js';
import { matches } from '../discovery.js';
import { GAME_SERVICES } from '../game-services.js';
const file = path => new URL('../'+path,import.meta.url);

test('The Cedar Crush shelf entry has artwork, search terms and a game service',()=>{
  assert.equal(GAMES.some(g=>g.id===CEDAR.id),false);
  assert.ok(GAME_SERVICES[CEDAR.id]);
  for (const query of ['cedar crush','match-3','candy','daily dash']) assert.ok(matches(query,CEDAR));
  for (const src of [CEDAR.art,CEDAR.touchscreen,CEDAR.cabinetPhoto,...CEDAR.shots]) assert.ok(existsSync(file(src)),src);
});
test('The East Wing keeps all prior stations and places Cedar beside Claw',()=>{
  const source=readFileSync(file('room.js'),'utf8');
  const layout = new Function('GAMES','MACHINES','cabinet',
    'const HD=1100,CW=1500,CZ=-3200,WZ0=-900,WZ1=700;'+
    source.slice(source.indexOf('const hallPosition ='),source.indexOf('// Cabinet slots:'))+
    source.slice(source.indexOf('const BACK = ['),source.indexOf('// hallway banner')));
  function positions(games){
    const result={};
    layout(games,MACHINES,(g,T)=>{result[g.id]=T});
    return result;
  }
  const {cedar,...others}=positions([...GAMES,CEDAR]);
  assert.deepEqual(others,positions(GAMES));
  assert.deepEqual(cedar,{x:2500,z:698,th:Math.PI});
  assert.equal(others.strays.x,cedar.x);
  assert.equal(others.claw.z,cedar.z);
  assert.equal(others.claw.x,2170);
});
test('Cabinet geometry and interaction target are valid',()=>{
  const T={x:2500,z:698,th:Math.PI}, empty=()=>({}), calls=[];
  let faces=0;
  cedarCabinet(CEDAR,T,{
    quad(m,t,a,b,c,d,uv=[0,0,1,1]){
      assert.equal(t,T);
      assert.ok([a,b,c,d].flat().every(Number.isFinite));
      assert.ok([4,8].includes(uv.length)&&uv.every(n=>n>=0&&n<=1));
      faces++;
    },
    mat:empty,solid:empty,neon:empty,glow:empty,light:empty,imgTex:empty,
    cabinetLights:new Map([[T,{}]]),handlers:{game:g=>calls.push(g.id)},
    add:(id,label,t,w,d,h,open)=>{assert.equal(id,'cedar'); assert.equal(t,T); open()}
  });
  assert.ok(faces>30);
  assert.deepEqual(calls,['cedar']);
});
