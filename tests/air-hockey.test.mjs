// Run with node --test tests/air-hockey.test.mjs (Node 22.7+)
import test from 'node:test';
import assert from 'node:assert/strict';
import {newMatch,serve,tick,STEP} from '../air-hockey.js';

test('wait for serve, keep both strikers in bounds and cap puck speed',()=>{
  const m=newMatch();
  tick(m);
  assert.equal(m.phase,'ready');
  assert.equal(m.clock,0);
  serve(m);
  for(let i=0;i<10000;i++){
    m.target.x=Math.sin(i*.015)*500+200;
    m.target.y=Math.cos(i*.07)*300+410;
    tick(m);
    assert.ok(m.player.y>=327 && m.player.y<=573);
    assert.ok(m.cpu.y>=27 && m.cpu.y<=273);
    for(const p of [m.cpu,m.player]) assert.ok(p.x>=27 && p.x<=373);
    assert.ok(Math.hypot(m.puck.vx,m.puck.vy)<=960.0001);
  }
});

test('bank shots bounce and a player strike changes the direction of travel',()=>{
  const m=newMatch();serve(m);
  Object.assign(m.puck,{x:16,y:315,vx:-480,vy:20});tick(m);
  assert.ok(m.puck.vx>0);
  Object.assign(m.puck,{x:200,y:465,vx:0,vy:260});tick(m);
  assert.ok(m.puck.vy<0);
  Object.assign(m.puck,{x:52,y:16,vx:0,vy:-350});tick(m);
  assert.ok(m.puck.vy>0);assert.equal(m.you,0);
});

test('score one point per goal and finish at five',()=>{
  const m=newMatch();serve(m);
  for(let i=1;i<=5;i++){
    Object.assign(m.puck,{x:200,y:-13,vx:0,vy:-420});tick(m);
    assert.equal(m.you,i);assert.equal(m.event,'goal');
    for(let j=0;j<140;j++)tick(m);
    assert.equal(m.you,i);assert.equal(m.phase,i===5?'over':'live');
  }
  serve(m);assert.equal(m.phase,'over');
});

test('a corner trap clears and complete matches can go either way',()=>{
  const m=newMatch();serve(m);
  Object.assign(m.puck,{x:15,y:15,vx:0,vy:0});
  Object.assign(m.cpu,{x:27,y:27});
  for(let i=0;i<2/STEP;i++)tick(m);
  assert.ok(m.puck.x>45 || m.puck.y>45);
  for(const follow of [true,false]){
    const g=newMatch();serve(g);
    for(let i=0;i<150/STEP && g.phase!=='over';i++){
      if(follow){g.target.x=g.puck.x;g.target.y=g.puck.y+20}
      tick(g);
    }
    assert.equal(g.phase,'over');
    assert.equal(follow?g.you:g.them,5);
  }
});
