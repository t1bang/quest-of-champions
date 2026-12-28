// The Arcade Hub: every game has a place in it, every short code turns into words, and the database update only adds.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs';
import {GAMES as CABS} from '../config.js';
import {BBVS} from '../bbvs.js';
import {CACHEOUT} from '../cacheout.js';
import {CEDAR} from '../cedar-cabinet.js';
import {TITLES} from '../encore.js';
globalThis.document={addEventListener(){},getElementById:()=>null}; globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
const root=new URL('../',import.meta.url), read=p=>readFileSync(new URL(p,root),'utf8');
const {GAMES,PAGES,FIGHTERS,FACES,game,isGame,art,expects,since,bySlug}=await import('../hub/js/catalog.js');
const {said,label,sort,places,source}=await import('../hub/js/words.js');
const ui=await import('../hub/js/ui.js'), {notes,headline,quiet,progress,locked,uneven,fair}=await import('../hub/js/insights.js');
const sample=Object.fromEntries(JSON.parse(read('hub/demo/data.json')).map(r=>[r.name,r.data])), week=sample['overview days=7'];
const files=(d,out=[])=>{for(const f of readdirSync(new URL(d,root))){const p=d+f;statSync(new URL(p,root)).isDirectory()?files(p+'/',out):out.push(p);}return out;};

test('every game in the arcade has a row, a picture and a colour in the hub',()=>{
  const ids=new Set(GAMES.map(g=>g.id));
  for(const id of [...CABS.map(g=>g.id),BBVS.id,CACHEOUT.id,CEDAR.id,...Object.keys(TITLES),'darts','bowling','pool','hockey','roller','claw','lasertag','bot','pilot','peg','shootem','nameless'])assert.ok(ids.has(id),id+' is missing from hub/js/catalog.js');
  assert.equal(ids.size,GAMES.length); for(const g of [...GAMES,...PAGES]){assert.match(g.color,/^#[0-9a-f]{6}$/);if(art(g))assert.ok(existsSync(new URL('hub/'+art(g),root)),art(g));}
  for(const s of ['one','last','tunnel','t1','vs','rush','night','gta','golf','slam','cedar'])assert.ok(bySlug(s),s);
  assert.ok(FACES.every(k=>FIGHTERS[k])); const fresh=game('live-moon-golf'); assert.equal(fresh.name,'Moon Golf LIVE'); assert.ok(fresh.fresh&&isGame('live-moon-golf')&&expects(fresh).includes('time'));
});
test('every moment the games report reads as plain words',()=>{
  const kinds=new Set(Object.entries(sample).filter(([k])=>/^overview/.test(k)).flatMap(([,d])=>d.events.map(e=>e[2]))); assert.ok(kinds.size>100);
  for(const k of kinds)for(const t of [said(k,3),said(k,null),label(k)]){assert.ok(t.length>2,k);assert.doesNotMatch(t,/_|\{v\}|undefined|NaN|null/,k+': '+t);}
  // Codes the real games were seen sending that made-up numbers never had.
  for(const k of ['token_stop','profile_prompt','trailer_click','map_pick','shelf_pick','avatar_saved','house_buy','house_sell','house_repair','gl_lost','free_roam','claw_done','roller_done','bowling_done','relay_score','chain','gear:nunchucks','vehicle:cr-tow','vehicle:policesuv','host:gta380','load_failed:files','title:free','mission_done:52','can','hoop','waypoint','map_open','knocked_out','all_city','fight_start','landed','bails','best_combo','cash_end','left','menu','bag','move_bought','case:3','first:play','start:casino','ride:apex380','ride:sportbike','ride_s:riverliner','left_loading:files','left_loading:city','load_failed','talk:tony-t','station:kojc-dj-commandos-hits'])for(const t of [said(k,3),said(k,null),label(k)])assert.doesNotMatch(t,/[_:]\w|\{v\}|undefined|NaN|null/,k+': '+t);
  assert.equal(said('vehicle:rm-apex'),'tried the RM Apex'); assert.equal(said('ride:apex380'),'got on the Apex380'); assert.equal(said('ride:sportbike'),'got on a sport bike'); assert.equal(said('left_loading:files',25),'left while it downloaded'); assert.equal(said('case:3'),'got to “At the crates” in Jorel’s story'); assert.equal(label('vehicle:policesuv'),'Cars tried: Police SUV'); assert.equal(label('host:gta380'),'Front doors: gta380.com');
  assert.equal(said('level_done:3'),'finished level 3'); assert.equal(said('trip_m',8045),'drove 5.0 miles'); assert.equal(said('wins',0),'lost a match'); assert.equal(label('earn:jobs'),'Money earned: Fares and jobs');
});
test('names and messages from players can never become part of the page',()=>{
  assert.equal(String(ui.html`<b>${'<img src=x onerror=alert(1)>'}</b>`),'<b>&lt;img src=x onerror=alert(1)&gt;</b>'); assert.equal(String(ui.html`<i title="${'"><script>'}">${[ui.html`<u>${'&'}</u>`,null,false]}</i>`),'<i title="&quot;&gt;&lt;script&gt;"><u>&amp;</u></i>');
  assert.match(ui.csv(['a'],[['=HYPERLINK("x")'],[-4],['a,"b"']]),/^a\n"'=HYPERLINK\(""x""\)"\n-4\n"a,""b"""$/);
  // Only the shared filler and the chart drawing touch innerHTML, and charts put names through esc().
  assert.deepEqual(files('hub/js/').filter(f=>/innerHTML/.test(read(f))).map(f=>f.slice(7)).sort(),['charts.js','pages/people.js','ui.js']);
});
test('one place is one source, however its links look',()=>{
  const row=(src,visitors)=>({src,visitors,players:1,minutes:2,back:0}), list=[row('facebook.com',3),row('l.facebook.com',2),row('link facebook golf-clip',4),row('direct',10),row('link tiktok',1)];
  assert.deepEqual(places(list).map(s=>[s.name,s.visitors]),[['Typed it in or a saved link',10],['Facebook',9],['TikTok',1]]); assert.deepEqual(places(list,true).map(s=>[s.name,s.what,s.visitors]),[['Facebook','Golf Clip',4],['TikTok','',1]]); assert.equal(source('example.org').name,'example.org');
  assert.deepEqual([source('link chatgpt.com').name,source('link chatgpt.com').link],['ChatGPT',false],'a site that tags its own links is a place, not one of our posts'); assert.ok(places([row('link ',5)],true).every(s=>s.name),'a link always has a name');
});
test('the headline and notes only say what the numbers say',()=>{
  const t=week.totals, h=headline(week); assert.ok(h.startsWith(`${t.people} people played this week`)); const up=Math.round(Math.abs(t.people/t.prev_people-1)*100); if(up>=3)assert.ok(h.includes(up+'%'));
  const list=notes(week,{signals:sample.signals,sources:sample['sources days=7'],week:sample.week,records:sample.records}); assert.ok(list.length>=3); for(const x of list)assert.doesNotMatch(x.title+x.text,/NaN|undefined|Infinity|null/,x.title);
  const none={days:7,totals:{people:0,prev_people:0,visitors:0,minutes:0},games:[],retention:{},funnel:{}}; assert.equal(headline(none),'Nobody has played this week'); assert.deepEqual(notes(none),[]);
  const old={...week,games:week.games.map(g=>({...g,prev_people:null}))}; assert.ok(!notes(old).some(x=>/first players|taking off|losing/.test(x.title)),'nothing is called new when the time before is unknown');
});
test('a game that opens on computers and not on phones is the first thing said',()=>{
  const g=(id,by_device,more={})=>({game:id,people:by_device.reduce((a,x)=>a+x[3],0),prev_people:null,visitors:by_device.reduce((a,x)=>a+x[1],0),minutes:900,timed:20,errors:0,load_ms:35000,load_p90:80000,by_device,...more});
  // The real week this was written for: 32 of 182 phones got in, 117 of 162 computers.
  const real=g('cruizin',[['phone',182,32,30,42],['desktop',162,117,115,1],['tablet',8,7,7,0]]), d={...week,games:[real,g('quest',[['phone',9,3,3,0],['desktop',30,29,29,0]])],events:[]}, first=notes(d)[0];
  assert.equal(first.title,'GTA380 rarely opens on phones'); assert.match(first.text,/^32 of the 182 people who tried it on phones got in\. On computers it was 117 of 162\. 42 saw it fail to start/); assert.ok(!notes(d).some(x=>/GTA380 loses people/.test(x.title)),'it is said once');
  assert.equal(locked({games:[g('quest',[['phone',9,3,3,0],['desktop',30,29,29,0]])]}),null,'nine people are too few to blame a device'); assert.deepEqual(uneven(g('quest',[['phone',60,20,20,0],['desktop',60,24,24,0]])),{},'slow everywhere is not a phone problem'); assert.equal(locked({games:[{game:'quest'}]}),null,'older reports have no devices');
});
test('nothing is compared with a time before counting began',()=>{
  const d={now:'2026-12-27T18:00:00-06:00',days:30,totals:{people:1083,prev_people:49,prev_minutes:515,prev_visitors:119,minutes:7246,first_event:'2026-11-12T09:00:00-06:00'},games:[{game:'cruizin',people:700,prev_people:12,prev_minutes:90}]};
  const y=fair(d); assert.ok(y.young&&y.totals.prev_people===null&&y.games[0].prev_people===null); assert.equal(headline(y),'1,083 people played in the last 30 days'); assert.equal(fair({...d,days:7}).totals.prev_people,49,'a week has a full week before it');
  assert.equal(headline({days:30,totals:{people:300,prev_people:100}}),'300 people played in the last 30 days, 3 times as many as the 30 days before'); assert.equal(headline({days:7,totals:{people:192,prev_people:368}}),'192 people played this week, 48% fewer than the week before');
});
test('a few people more is worded as a few people more',()=>{
  const g=(id,people,prev_people)=>({game:id,people,prev_people,visitors:people,minutes:people*3,timed:people,errors:0}), say=(...games)=>notes({days:7,totals:{people:240,prev_people:240,visitors:300,minutes:900},games,retention:{},funnel:{},events:[]}).map(x=>x.title+' '+x.text).join('\n');
  assert.match(say(g('bbvs',12,5)),/Big Bang Vs\. is picking up 12 people played it, up from 5/); assert.doesNotMatch(say(g('bbvs',12,5)),/taking off|%/); assert.match(say(g('bbvs',80,40)),/Big Bang Vs\. is taking off/); assert.match(say(g('vendetta',7,14)),/T1 Versus is down 7 people/); assert.match(say(g('vendetta',30,90)),/T1 Versus is losing players/);
  const dry=notes({days:7,totals:{people:40,prev_people:40,visitors:60,minutes:90},games:[],retention:{},funnel:{},events:[['bbvs','bbvs','token_stop',12,9],['golf','golf','token_stop',2,1]]}); assert.deepEqual(dry.map(x=>[x.title,x.text]),[['9 people had no tokens left for Big Bang Vs.','They pressed Play and were turned away. It happened 14 times across all games.']]);
});
test('a game that goes quiet is noticed, judged by visits and not by the clock',()=>{
  const now=Date.now(), at=d=>new Date(now-d*864e5).toISOString(), day=d=>new Date(now-d*864e5).toISOString().slice(0,10), full=['visit','start','time','load','fps'].map(s=>['golf',s,40,4,at(.1),38,0]), visits=Array.from({length:10},(_,i)=>['golf',day(i+1),4]);
  const q=rows=>quiet({rows:[...full,...rows],visits}); assert.deepEqual(q([['golf','result',30,0,at(6),30,20]]).stopped.map(s=>[s.g,s.what,s.after]),[['golf','results',20]]); assert.ok(q([]).rows.find(r=>r.g==='midas').idle);
  assert.equal(q([['golf','result',30,0,at(6),30,2]]).stopped.length,0,'two visits without a result prove nothing'); assert.equal(q([['golf','result',4,0,at(6),4,20]]).stopped.length,0,'a result that was always rare is allowed to be rare');
  const state=(rows,visits,g,s)=>quiet({rows,visits}).rows.find(r=>r.g===g).cells.find(c=>c.s===s).state, seen=(g,n,d)=>[[g,'visit',n,1,at(.1),n,0]], days=(g,n,d)=>[[g,d,n]];
  assert.equal(state(seen('quest',20),days('quest',20,day(3)),'quest','result'),'no'); assert.equal(state(seen('quest',3),days('quest',3,day(3)),'quest','result'),'wait','three visits are too few to say it is missing');
  assert.equal(since(game('golf'),'fps'),'2026-12-27'); assert.equal(state(seen('golf',30),days('golf',30,'2026-12-26'),'golf','fps'),'wait','visits from before the counter was added do not count against it'); assert.equal(state(seen('golf',30),days('golf',30,'2026-12-28'),'golf','fps'),'no');
});
test('the samples show what the real reports show',()=>{
  const gta=sample['overview days=7 game=cruizin'], me=week.games.find(g=>g.game==='cruizin'), phone=me.by_device.find(x=>x[0]==='phone'); assert.ok(phone[1]>=phone[2]&&phone[2]>=phone[3]); assert.ok(gta.funnel.visited>=gta.funnel.ready&&gta.funnel.ready>=gta.funnel.played&&gta.versions.length>5); assert.ok(gta.versions_on.some(r=>r[1]==='phone')&&gta.versions_on.every(r=>r[2]>=r[3])); assert.ok(sample.signals.rows.every(r=>r.length===7)&&sample.signals.visits.length);
  for(const k of Object.keys(sample).filter(k=>/^sources/.test(k)))assert.ok(sample[k].list.every(s=>places([s])[0].name),k+' has a source with no name');
});
test('the database update only adds, and only the one door is open',()=>{
  const sql=read('supabase/migrations/20261227200000_hub_reports.sql').replace(/--.*$/gm,'');
  assert.doesNotMatch(sql,/\b(delete\s+from|truncate|drop\s|alter\s+table\s+(?!bba_private\.hub_settings))/i); assert.deepEqual([...sql.matchAll(/create or replace view (\S+) as/g)].map(m=>m[1]),['bba_private.hub_rows']);
  assert.deepEqual([...sql.matchAll(/create or replace function (public\.\w+)/g)].map(m=>m[1]),['public.hub_report']); assert.deepEqual([...sql.matchAll(/insert into (\S+)\(/g)].map(m=>m[1]),['bba_private.hub_settings']);
  assert.equal((sql.match(/security definer/g)||[]).length,2); assert.ok(sql.includes("revoke all on bba_private.hub_rows from public, anon, authenticated")&&/^\s*begin;/m.test(sql)&&/commit;\s*$/.test(sql));
  const door=sql.slice(sql.indexOf('function public.hub_report')); assert.ok(door.indexOf("if who is null then raise")<door.indexOf("when 'overview'")); assert.ok(door.indexOf("if who <> 'owner' then raise")<door.indexOf("when 'visits'")&&door.indexOf("if who <> 'owner' then raise")<door.indexOf("when 'save'"));
});
test('the hub carries no secrets and loads nothing from strangers',()=>{
  const text=files('hub/').filter(f=>/\.(js|html|css|json|webmanifest)$/.test(f)&&!f.includes('vendor/')).map(f=>[f,read(f)]), ok=/^https:\/\/(tdjvnhuygpobdcmhlcms\.supabase\.co|bba-hub-analyst\.tinyprompters\.workers\.dev|([a-z]+\.)?bigbangarcade\.com|gta380\.com|t1game\.chucksi\.com|crush\.chucksi\.com|gamer-boyz\.vercel\.app)/;
  for(const [f,s] of text){for(const m of s.match(/https:\/\/[a-z0-9.-]+[^\s'"`)]*/g)||[])assert.match(m,ok,f+' '+m);assert.doesNotMatch(s,/service_role|sb_secret|eyJhbGci|password['"]?\s*[:=]\s*['"][^'"]+['"]/i,f);assert.doesNotMatch(s,/[\w.]+@[\w-]+\.(com|net|org)/,f);}
  assert.match(read('hub/index.html'),/name="robots" content="noindex, nofollow"/);
});
