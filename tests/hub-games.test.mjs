import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGameStats,createCabinetVisit} from '../arcade-stats.js';
import {readFileSync} from 'node:fs';
import {GAMES} from '../config.js';
import {BBVS} from '../bbvs.js';
import {CACHEOUT} from '../cacheout.js';
import {CEDAR} from '../cedar-cabinet.js';
import {TITLES} from '../encore.js';

function capture(){
  const log=[];
  const stats=createGameStats((...args)=>log.push(args));
  const frame=(game,action,details={})=>stats.cabinet(game,{bba:'stats',v:1,game,action,...details});
  return {stats,frame,log};
}
test('native and new arcade cabinets are in the gated report',()=>{
  const sql=readFileSync(new URL('../supabase/migrations/20261216224500_arcade_player_journey.sql',import.meta.url),'utf8');
  const hub=readFileSync(new URL('../hub-time.js',import.meta.url),'utf8');
  for(const id of [...GAMES.map(g=>g.id),CEDAR.id,BBVS.id,CACHEOUT.id,...Object.keys(TITLES),'darts','bowling','pool','hockey','roller','claw','lasertag','bot','pilot','peg','shootem','nameless']){
    assert.ok(sql.includes("'"+id+"'"),id);
    assert.match(hub,new RegExp("[' ]"+id+"[':]"),id);
  }
  assert.ok(sql.includes('bba_private.hub_keys')&&sql.includes('group by title,action,vid'));
});
test('replays count, duplicate finishes do not, duels are not zero-point solo games',()=>{
  const {stats,log}=capture();
  stats.start('pool','duel');
  stats.physicsEnd('pool',0,{duel:true,sunk:6,count:12});
  stats.finish('pool',0);
  stats.start('pool','solo');
  stats.physicsEnd('pool',500,{sunk:5,count:7});
  assert.deepEqual(log.filter(r=>r[1]==='round_end').map(r=>r[2]),[undefined,500]);
  assert.deepEqual(log.filter(r=>r[1]==='shots').map(r=>r[2]),[12,7]);
  stats.start('bowling');
  stats.physicsEnd('bowling',51,{frames:[[10],[6,1],[10,7,2]]});
  assert.deepEqual(log.at(-1),['bowling','strike_frames',2]);
});
test('Cedar only counts a score, stage resumes and previews are not plays',()=>{
  const {stats,log}=capture();
  stats.cabinet('cedar',{bba:'score',score:1200});
  for(const kind of ['game_ready','level_start','pause','resume','level_complete','victory']){
    stats.cabinet('strays',{bba:'activity',game:'strays',v:1,event:{kind,stage:3}});
  }
  assert.deepEqual(log.map(r=>r[1]),['result','play','level_start','level_complete','round_end','victory']);
});
test('game and circuit bridges reject arbitrary events, names, cross-game data and invalid scores',()=>{
  const {stats,frame,log}=capture();
  stats.circuit({bba:'stats',v:1,game:'pool',action:'start'});
  stats.cabinet('bslam',{bba:'stats',v:1,game:'golf',action:'start'});
  frame('bslam','start',{mode:'private text'});
  frame('bslam','finish',{score:Infinity});
  frame('bslam','finish',{score:8,hits:4,shots:5,streak:3});
  assert.deepEqual(log.map(r=>r[1]),['play','round_end','made','shots','best_streak']);
  frame('golf','start',{mode:'solo'});frame('golf','hole',{strokes:4});
  stats.exit('golf');frame('golf','finish');
  assert.deepEqual(log.at(-1),['golf','hole',4]);
  assert.doesNotThrow(()=>createGameStats(()=>{throw Error()}).start('darts'));
});
test('Cache Out counts one raid per deployment and one result for a shared lift',()=>{
  const {stats,frame,log}=capture();
  const id='cacheout';
  stats.ready(id,444.7);
  for(const mode of ['practice','duel','private text'])frame(id,'start',{mode});
  frame(id,'start',{mode:'solo',game:'bbvs'});
  frame(id,'start',{mode:'solo',v:2});
  frame(id,'finish',{score:450,won:true});
  const expected=[[id,'ready',445]];
  for(const [mode,score] of [['solo',0],['local',1310],['online',1000000]]){
    frame(id,'start',{mode});
    frame(id,'start',{mode});
    for(const bad of [Infinity,-1,2.5,'100',1000001])frame(id,'finish',{score:bad,won:true});
    frame(id,'finish',{score,won:score===0});
    frame(id,'finish',{score,won:score>0});
    frame(id,'finish',{score,won:score>0});
    if(score)stats.cabinet(id,{bba:'score',game:id,v:1,score});
    expected.push([id,'play',undefined],[id,'mode:'+mode,undefined],[id,'round_end',score],[id,'wins',Number(score>0)]);
  }
  frame(id,'start',{mode:'solo'});
  stats.exit(id);
  frame(id,'finish',{score:400,won:true});
  expected.push([id,'play',undefined],[id,'mode:solo',undefined]);
  assert.deepEqual(log,expected);
});
test('Big Bang Vs. counts one finish per live CPU match and ignores practice and score echoes',()=>{
  const {stats,frame,log}=capture();
  stats.ready('bbvs',321.2);
  frame('bbvs','start',{mode:'practice'});
  frame('bbvs','finish',{score:900});
  frame('bbvs','start',{mode:'solo',game:'bslam'});
  frame('bbvs','start',{mode:'solo',v:2});
  frame('bbvs','start',{mode:'solo'});
  for(const score of [Infinity,-1,10.5,'1000',1000001]) frame('bbvs','finish',{score});
  frame('bbvs','finish',{score:8500,won:true});
  frame('bbvs','finish',{score:8500,won:true});
  stats.cabinet('bbvs',{bba:'score',game:'bbvs',v:1,score:8500});
  frame('bbvs','start',{mode:'solo'});
  frame('bbvs','finish',{score:0,won:false});
  frame('bbvs','start',{mode:'solo'});
  stats.exit('bbvs');frame('bbvs','finish',{score:8500});
  assert.deepEqual(log,[
    ['bbvs','ready',321],
    ['bbvs','play',undefined],['bbvs','mode:solo',undefined],['bbvs','round_end',8500],['bbvs','wins',1],
    ['bbvs','play',undefined],['bbvs','mode:solo',undefined],['bbvs','round_end',0],['bbvs','wins',0],
    ['bbvs','play',undefined],['bbvs','mode:solo',undefined]
  ]);
});

test('foreground cabinet duration pauses while hidden and reports at most once',()=>{
  let time=0;const log=[];const visit=createCabinetVisit(n=>log.push(n),()=>time);
  visit.visible(true);time=4200;visit.visible(false);time=104200;visit.visible(true);
  time=109600;visit.visible(true);time=110000;visit.close();time=200000;visit.close();
  assert.deepEqual(log,[10]);
});
test('foreground visit cap and immediate close are well defined',()=>{
  let time=0;const log=[];const visit=createCabinetVisit(n=>log.push(n),()=>time);
  visit.visible(false);time=5000;visit.close();
  const long=createCabinetVisit(n=>log.push(n),()=>time);long.visible(true);time=50000000;long.close();
  assert.deepEqual(log,[0,28800]);
});

test('launcher and discovery signals reach the gated report and CSV without free text',()=>{
  const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
  const sql=read('supabase/migrations/20261216224500_arcade_player_journey.sql');
  const app=read('app.js'),hub=read('hub-time.js');
  for(const k of ['map_pick','shelf_pick','trailer_click','play_click','profile_prompt','token_stop','load_timeout','left_loading']){
    assert.ok(app.includes(`,'${k}')`) && sql.includes(`'${k}'`) && hub.includes(k+':'),k);
  }
  assert.ok(hub.includes('...r.signals') && hub.includes('...Object.values(signals)'));
});

test('fighter breakdown accepts roster IDs only and counts each outcome once',()=>{
 const {frame,log}=capture();
 frame('bbvs','start',{mode:'solo',fighter:'tone',opponent:'tonyt',arena:3});
 frame('bbvs','finish',{score:3300,won:true,fighter:'tone',damage:1300,rounds:2});
 frame('bbvs','finish',{score:3300,won:true,fighter:'tone'});
 frame('bbvs','start',{mode:'solo',fighter:'unknown',opponent:'arbitrary',arena:60});
 assert.deepEqual(log.filter(r=>/^(pick:|cpu:|arena:|outcome:|fight_)/.test(r[1])).map(r=>r[1]),['pick:tone','cpu:tonyt','arena:3','fight_rounds','fight_damage','outcome:tone']);
 frame('cacheout','start',{mode:'solo'});
 frame('cacheout','finish',{score:0,won:false,knockouts:5,bosses:1,streak:3});
 assert.deepEqual(log.slice(-3).map(r=>r[2]),[5,1,3]);
});

test('insights keep floor samples separate from opens and reader access separate from the owner key',()=>{
  const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
  const sql=read('supabase/migrations/20261217190000_floor_activity.sql');
  const hub=read('hub-time.js'),app=read('app.js');
  assert.ok(sql.includes("then 'floor'") && sql.includes('r.uid=auth.uid()') && sql.includes('val between 1 and 120'));
  assert.ok(app.includes("hub('floor:'+id,seconds)") && app.includes('gameShell.hidden&&!document.hidden'));
  assert.ok(hub.includes("fn!=='hub_arcade_games'") && hub.includes("p_key:null"));
  assert.ok(hub.includes("game") && hub.includes("games>=5") && hub.includes('components.length>=2'));
});
