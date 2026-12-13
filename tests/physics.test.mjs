import test from 'node:test';
import assert from 'node:assert/strict';
import {bowling,pool,roller,claw,tally,step,launch,guide} from '../physics/simulation.js';
import {SOON,MACHINES} from '../config.js';

function play(m) {
  assert.equal(launch(m),true);
  assert.equal(launch(m),false);
  for(let i=0;i<920;i++){
    step(m);
    if(['over','aim'].includes(m.phase))return;
  }
  assert.fail(m.kind+' stuck in '+m.phase);
}
test('machines retain their floor slots, and only the two released cabinets leave Coming Soon',()=>{
  assert.deepEqual(MACHINES.filter(g=>!SOON.includes(g)).map(g=>g.id),['roller','claw']);
});
test('tenpin bonuses include the final fill balls, with no fourth frame',()=>{
  assert.equal(tally([[10],[10],[10,10,10]]),90);
  assert.equal(tally([[6,4],[5,3],[8,2,10]]),43);
  const m=bowling();m.power=1;
  for(let i=0;i<5;i++)play(m);
  assert.equal(m.score,90);assert.equal(m.phase,'over');assert.equal(launch(m),false);
});
test('gutters, individual pinfall and a second ball on the same rack',()=>{
  const m=bowling();m.aim=1;play(m);
  assert.equal(m.score,0);assert.equal(m.pins.length,10);
  m.aim=-.35;play(m);assert.ok(m.score>0&&m.score<10);
  play(m);assert.equal(m.pins.length,10-m.frames[1][0]);
  const hook=bowling();hook.hook=1;launch(hook);
  for(let i=0;i<42;i++)step(hook);
  assert.ok(hook.ball.x>10);
});
test('pool contact transfers momentum, then twelve shots end the game',()=>{
  const m=pool();assert.equal(guide(m).target.id,1);
  launch(m);
  for(let i=0;i<37;i++)step(m);
  assert.ok(m.balls.slice(1).some(p=>Math.hypot(p.vx,p.vy)>100));
  while(m.phase==='moving')step(m);
  for(let i=0;i<11;i++){m.aim=i*.42;play(m)}
  assert.equal(m.phase,'over');assert.equal(launch(m),false);
});
test('pool cushions, pocket scoring, scratch penalty and clear bonus',()=>{
  const m=pool();m.aim=Math.PI/2;launch(m);
  for(let i=0;i<24;i++)step(m);
  assert.ok(m.balls[0].vx<0);
  const t=pool();t.score=100; t.balls[0].x=60;t.balls[0].y=60;
  t.aim=-Math.PI/4;play(t);
  assert.equal(t.score,50);assert.equal(t.balls[0].gone,false);
  const p=pool();p.balls.slice(2).forEach(b=>b.gone=true);p.sunk=8;
  Object.assign(p.balls[1],{x:60,y:60});play(p);
  assert.equal(p.score,100+11*50);assert.equal(p.phase,'over');
});
test('all scoring rings reachable and only nine rolls per round',()=>{
  for(const [a,p,score] of [[1,0,10],[0,.6,20],[1,.45,30],[0,.95,40],[0,1,50],[-.75,1,100],[.75,1,100]]){
    const m=roller();m.aim=a;m.power=p;play(m);assert.equal(m.score,score);
  }
  const m=roller();for(let i=0;i<9;i++)play(m);
  assert.equal(m.remaining,0);assert.equal(m.phase,'over');assert.equal(launch(m),false);
});
test('claw only awards on delivery, five drops, all eight collectible IDs reachable',()=>{
  const ids=new Set();
  for(let i=0;i<8;i++){
    const m=claw(i);m.aim=168;
    for(let k=0;k<180;k++)step(m);
    launch(m);
    for(let k=0;k<240;k++)step(m);
    assert.equal(m.score,0);assert.equal(m.won,null);
    for(let k=0;k<600;k++)step(m);
    assert.equal(m.score,1);assert.equal(m.toys.filter(t=>t.collected).length,1);
    ids.add(m.won);
  }
  assert.equal(ids.size,8);
  const m=claw();m.aim=210;
  for(let k=0;k<180;k++)step(m);
  play(m);assert.equal(m.won,null);
  for(let i=0;i<4;i++)play(m);
  assert.equal(m.phase,'over');assert.equal(m.tries,0);assert.equal(launch(m),false);
});
