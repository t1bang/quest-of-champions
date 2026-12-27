// The counter for games without one of their own: what it sends in the lobby, on its own address, and when it must stay quiet.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'), load="import(new URL('/arcade-stats.js?v=detail1', tag.src || location.href).href)", code=read('track.js').replace(load,'loadRules()');
import * as rules from '../arcade-stats.js';
const PAGES={golf:'golf','basketball-slam':'bslam','midas-kong':'midas','streetlight-strays':'strays','big-bang-vs':'bbvs','cache-out':'cacheout',sword:'nameless',circuit:'bot'};
const FIELDS=['p_browser','p_build','p_device','p_game','p_input','p_kind','p_ref','p_sid','p_secs','p_utm','p_val','p_vid','p_w'].sort();

function open({game='golf',attrs={},url='https://bigbangarcade.com/games/golf/',lobby=false,framed=false,nav={},ready,store={}}={}){
  const u=new URL(url), sent=[], on={}, every=[]; let clock=0;
  const tag={getAttribute:k=>k==='data-game'?game:attrs[k]??null,hasAttribute:k=>k in attrs};
  const w={console,URL,URLSearchParams,crypto:globalThis.crypto,Uint8Array,Math,JSON,Promise,isFinite,innerWidth:390,screen:{width:390},location:{search:u.search,hostname:u.hostname,origin:u.origin,protocol:u.protocol,href:u.href},
    navigator:{userAgent:'Mozilla/5.0 (iPhone) Safari/605',maxTouchPoints:5,getGamepads:()=>[],...nav},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);}},performance:{now:()=>clock},Date:{now:()=>clock},
    document:{currentScript:tag,readyState:'complete',visibilityState:'visible',referrer:lobby?'':'https://www.tiktok.com/x',querySelector:()=>null},addEventListener:(k,f)=>{(on[k]??=[]).push(f);},requestAnimationFrame(){},
    setTimeout:f=>{queueMicrotask(f);},setInterval:f=>every.push(f),fetch:(_,o)=>{sent.push(JSON.parse(o.body));return Promise.resolve();}};
  w.window=w; w.parent=lobby?{location:{origin:u.origin}}:framed?{get location(){throw Error('blocked');}}:w; if(ready)w[game+'Ready']=ready;
  w.loadRules=async()=>rules; vm.runInContext(code,vm.createContext(w));
  return {w,sent,store,kinds:()=>sent.map(r=>r.p_kind),touch:()=>on.pointerdown.forEach(f=>f({type:'pointerdown',pointerType:'touch'})),fail:()=>on.error.forEach(f=>f({message:'x'})),pass(ms){for(let t=0;t<ms;t+=30000){clock+=30000;every.forEach(f=>f());}},settle:()=>new Promise(r=>setTimeout(r,30))};
}
test('it uses the same copy of the rules as the lobby',()=>{assert.ok(read('track.js').includes(load));assert.ok(read('app.js').includes("from './arcade-stats.js?v=detail1'"));});
test('every page without a counter has this one, once, under the name the hub uses',()=>{
  for(const [dir,id] of Object.entries(PAGES)){const tags=read(`games/${dir}/index.html`).match(/<script src="\/track\.js"[^>]*>/g)||[];assert.equal(tags.length,1,dir);assert.ok(tags[0].includes(`data-game="${id}"`)&&tags[0].includes('defer'),dir);}
  for(const dir of ['quest-of-champions','blankman','tiny-prompters'])assert.doesNotMatch(read(`games/${dir}/index.html`),/\/track\.js/,dir+' already has a counter');
});
test('in the lobby it adds only what the lobby cannot see',async()=>{
  const g=open({lobby:true,ready:Promise.resolve(true)}); await g.settle(); g.touch(); g.w.bbaTrack({bba:'stats',action:'start',mode:'solo'}); g.pass(60000); g.fail(); await g.settle();
  assert.deepEqual(g.kinds(),['pageload','beat','beat','error']); assert.ok(g.sent.every(r=>r.p_secs===0),'the lobby keeps the time'); assert.equal(g.sent[1].p_ref,'embedded');
});
test('the Daily Circuit keeps its own time and names the event being played',async()=>{
  const g=open({game:'bot',attrs:{'data-circuit':'','data-clock':'','data-ready':'load'},url:'https://bigbangarcade.com/games/circuit/',lobby:true}); await g.settle(); g.touch(); g.w.bbaTrack({bba:'stats',game:'pilot',action:'start'}); g.pass(30000);
  assert.deepEqual(g.sent.filter(r=>r.p_kind==='beat').map(r=>[r.p_game,r.p_secs]),[['pilot',30]]);
});
test('on its own address it reports the whole visit',async()=>{
  const g=open({url:'https://bigbangarcade.com/games/golf/?utm_source=x&utm_campaign=clip',ready:Promise.resolve(true)}); await g.settle(); g.touch();
  for(const d of [{bba:'stats',action:'start',mode:'solo'},{bba:'stats',action:'hole',strokes:4},{bba:'score',score:120},{bba:'stats',action:'finish'}])g.w.bbaTrack(d);
  await g.settle(); g.pass(60000);
  assert.deepEqual(g.kinds(),['load','pageload','ready','play','mode:solo','hole','result','round_end','beat','beat']);
  assert.deepEqual(g.sent.filter(r=>r.p_kind==='beat').map(r=>r.p_secs),[30,30]); assert.equal(g.sent[0].p_ref,'tiktok.com'); assert.equal(g.sent[0].p_utm,'x clip'); assert.equal(g.sent.find(r=>r.p_kind==='hole').p_val,4);
  g.pass(240000); assert.ok(g.kinds().filter(k=>k==='beat').length<=4,'time stops 90 seconds after the last touch');
  assert.ok(g.sent.every(r=>r.p_game==='golf'&&r.p_vid===g.store['bbh.vid']&&JSON.stringify(Object.keys(r).sort())===JSON.stringify(FIELDS)));
});
test('messages sent before the rules load are kept, and nothing else gets through',async()=>{
  const g=open({game:'bslam',url:'https://bigbangarcade.com/games/basketball-slam/'}); g.w.bbaTrack({bba:'stats',action:'start',mode:'private text'}); g.w.bbaTrack({bba:'stats',action:'finish',score:8,hits:4,shots:5,streak:3}); g.w.bbaTrack({bba:'anything',name:'Chuck'}); g.w.bbaTrack(null); await g.settle();
  assert.deepEqual(g.kinds().filter(k=>k!=='pageload'),['load','play','round_end','made','shots','best_streak']); assert.doesNotMatch(JSON.stringify(g.sent),/Chuck|private/);
});
test('Cedar Crush on its own address is counted, and inside the lobby it is not counted twice',async()=>{
  const url='https://crush.chucksi.com/', alone=open({game:'cedar',url}); await alone.settle(); alone.touch(); alone.pass(30000); assert.deepEqual(alone.kinds().filter(k=>k!=='pageload'),['load','play','beat']); assert.equal(alone.sent.at(-1).p_secs,30);
  const inside=open({game:'cedar',url:url+'?arcade=1',framed:true}); await inside.settle(); inside.touch(); inside.pass(60000); assert.equal(inside.sent.length,0);
});
test('it stays quiet when it should',async()=>{
  for(const o of [{url:'https://bigbangarcade.com/games/golf/?hub=off'},{store:{'bbh.off':'1'}},{nav:{globalPrivacyControl:true}},{nav:{webdriver:true}},{nav:{userAgent:'Googlebot'}},{url:'http://localhost:8080/games/golf/'},{url:'https://bigbangarcade.com/games/golf/?solo=1'}]){const g=open(o);await g.settle();g.touch();g.pass(60000);g.fail();assert.equal(g.sent.length,0,JSON.stringify(o));}
});
test('the lobby times its own games and says when somebody is still in Cedar Crush',()=>{
  const app=read('app.js'); assert.match(app,/hub\('mini:' \+ kind\); seatFor = kind;/); assert.match(app,/hub\('mini:'\+id\); sit\(id\);/); assert.match(app,/function closePanel\(\) \{ panelVersion\+\+; leaveSeat\(\);/); assert.match(app,/g\.id === 'cedar'\) stats\.report\('cedar', 'beat'\)/);
});
