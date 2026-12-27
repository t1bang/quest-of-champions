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
const {GAMES,PAGES,FIGHTERS,FACES,game,isGame,art,expects,bySlug}=await import('../hub/js/catalog.js');
const {said,label,sort,places,source}=await import('../hub/js/words.js');
const ui=await import('../hub/js/ui.js'), {notes,headline,quiet,progress}=await import('../hub/js/insights.js');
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
});
test('the headline and notes only say what the numbers say',()=>{
  const t=week.totals, h=headline(week); assert.ok(h.startsWith(`${t.people} people played this week`)); const up=Math.round(Math.abs(t.people/t.prev_people-1)*100); if(up>=3)assert.ok(h.includes(up+'%'));
  const list=notes(week,{signals:sample.signals,sources:sample['sources days=7'],week:sample.week,records:sample.records}); assert.ok(list.length>=3); for(const x of list)assert.doesNotMatch(x.title+x.text,/NaN|undefined|Infinity|null/,x.title);
  const none={days:7,totals:{people:0,prev_people:0,visitors:0,minutes:0},games:[],retention:{},funnel:{}}; assert.equal(headline(none),'Nobody has played this week'); assert.deepEqual(notes(none),[]);
  const old={...week,games:week.games.map(g=>({...g,prev_people:null}))}; assert.ok(!notes(old).some(x=>/first players|taking off|losing/.test(x.title)),'nothing is called new when the time before is unknown');
});
test('a game that goes quiet is noticed, and one nobody opened is not blamed',()=>{
  const now=Date.now(), at=d=>new Date(now-d*864e5).toISOString(), rows=[]; for(const s of ['visit','start','time','load','fps'])rows.push(['golf',s,40,4,at(.1)]); rows.push(['golf','result',30,0,at(6)]);
  const q=quiet({rows}); assert.deepEqual(q.stopped.map(s=>[s.g,s.what]),[['golf','results']]); assert.ok(q.rows.find(r=>r.g==='midas').idle);
});
test('the database update only adds, and only the one door is open',()=>{
  const sql=read('supabase/migrations/20261227200000_hub_reports.sql').replace(/--.*$/gm,'');
  assert.doesNotMatch(sql,/\b(delete\s+from|truncate|drop\s+(table|function|schema|policy)|alter\s+table\s+(?!bba_private\.hub_settings))/i); assert.deepEqual([...sql.matchAll(/drop view if exists (\S+);/g)].map(m=>m[1]),['bba_private.hub_rows']);
  assert.deepEqual([...sql.matchAll(/create or replace function (public\.\w+)/g)].map(m=>m[1]),['public.hub_report']); assert.deepEqual([...sql.matchAll(/insert into (\S+)\(/g)].map(m=>m[1]),['bba_private.hub_settings']);
  assert.equal((sql.match(/security definer/g)||[]).length,2); assert.ok(sql.includes("revoke all on bba_private.hub_rows from public, anon, authenticated")&&/^\s*begin;/m.test(sql)&&/commit;\s*$/.test(sql));
  const door=sql.slice(sql.indexOf('function public.hub_report')); assert.ok(door.indexOf("if who is null then raise")<door.indexOf("when 'overview'")); assert.ok(door.indexOf("if who <> 'owner' then raise")<door.indexOf("when 'visits'")&&door.indexOf("if who <> 'owner' then raise")<door.indexOf("when 'save'"));
});
test('the hub carries no secrets and loads nothing from strangers',()=>{
  const text=files('hub/').filter(f=>/\.(js|html|css|json|webmanifest)$/.test(f)&&!f.includes('vendor/')).map(f=>[f,read(f)]), ok=/^https:\/\/(tdjvnhuygpobdcmhlcms\.supabase\.co|bba-hub-analyst\.tinyprompters\.workers\.dev|([a-z]+\.)?bigbangarcade\.com|gta380\.com|t1game\.chucksi\.com|crush\.chucksi\.com|gamer-boyz\.vercel\.app)/;
  for(const [f,s] of text){for(const m of s.match(/https:\/\/[a-z0-9.-]+[^\s'"`)]*/g)||[])assert.match(m,ok,f+' '+m);assert.doesNotMatch(s,/service_role|sb_secret|eyJhbGci|password['"]?\s*[:=]\s*['"][^'"]+['"]/i,f);assert.doesNotMatch(s,/[\w.]+@[\w-]+\.(com|net|org)/,f);}
  assert.match(read('hub/index.html'),/name="robots" content="noindex, nofollow"/);
});
