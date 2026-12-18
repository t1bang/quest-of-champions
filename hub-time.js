// Arcade Hub add-on: TIME PLAYED in hours and minutes, and time on each player profile.
// The hub page (cruizin.chucksi.com/hub/) loads this file. It reads public.hub_playtime with the hub password the
// page already keeps in this browser, and draws one panel at the top of the Overview tab. Nothing shows while the
// hub is locked. The people here are anonymous browser IDs (last four characters), the same ones the hub counts.
((hostGames) => {
  const API = 'https://tdjvnhuygpobdcmhlcms.supabase.co/rest/v1/rpc/hub_playtime', PUB = 'sb_publishable_hQBcSsJqxa9vLTCAwx2W-w_ZlZDVMxy';
  const NAME = { arcade: 'Arcade Lobby', cruizin: 'GTA380', quest: 'Quest of Champions', vendetta: 'T1 Vs.', guerilla: 'Gorilla City 2032', gamerboy: 'Gamer Boyz', blankman: 'Blankman', tiny: 'Tiny Prompters' };
  const COLOR = { arcade: '--gold', cruizin: '--orange', quest: '--red', vendetta: '--pink', guerilla: '--green', gamerboy: '--cyan', blankman: '--gold', tiny: '--violet' };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hm = secs => { const s = Math.round(secs || 0), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}h ${String(m).padStart(2, '0')}m` : m ? `${m}m` : `${s}s`; };
  const ago = at => { const m = Math.max(0, Math.round((Date.now() - new Date(at)) / 60000)); return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  const days = () => +(document.querySelector('#range .btn.on')?.dataset.d || 30);
  let busy = false, last = '';

  function host() {
    let el = document.getElementById('bbt'); if (el) return el;
    const grid = document.querySelector('#v-overview .grid2'); if (!grid) return null;
    el = document.createElement('div'); el.id = 'bbt'; el.className = 'p'; el.style.setProperty('--c', 'var(--gold)'); grid.prepend(el);
    return el;
  }
  const tile = (label, value, sub, c) => `<div class="tile" style="--c:var(${c})"><span>${label}</span><b style="font-size:28px">${value}</b><em>${sub}</em></div>`;
  const rows = (list, max) => list.length ? list.map(([l, v, text, c]) => `<div class="row" style="--c:var(${c || '--gold'})"><span class="lab" title="${esc(l)}">${esc(l)}</span><span class="track"><i style="width:${Math.round(100 * v / Math.max(1, max))}%"></i></span><span class="v">${text}</span></div>`).join('') : '<div class="empty">Nothing yet.</div>';

  function render(d) {
    const el = host(); if (!el) return;
    const label = d.days === 1 ? 'last 24 hours' : 'last ' + d.days + ' days', b = d.buckets || {}, games = d.games || [], top = d.top || [], named = d.named || [];
    const stay = [['Under 1 minute', b.under1], ['1 to 5 minutes', b.m1_5], ['5 to 15 minutes', b.m5_15], ['15 to 60 minutes', b.m15_60], ['Over an hour', b.h1]].map(([l, v]) => [l, v || 0, (v || 0) + (v === 1 ? ' person' : ' people'), '--cyan']);
    el.innerHTML = `<h2>TIME PLAYED <small>hours and minutes · ${label} · all devices and games</small></h2>
      <div class="tiles">
        ${tile('TOTAL TIME', hm(d.total_secs), `${d.people} people · ${d.sessions} sessions`, '--gold')}
        ${tile('PER PERSON', hm(d.avg_person_secs), 'average over the period', '--green')}
        ${tile('TYPICAL PERSON', hm(d.median_person_secs), 'half play longer, half shorter', '--cyan')}
        ${tile('PER SESSION', hm(d.avg_session_secs), 'average sitting', '--orange')}
        ${tile('LONGEST SITTING', hm(d.longest_session_secs), 'one session', '--pink')}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px">
        <div><h2 style="--c:var(--orange)">BY GAME <small>total · each person</small></h2><div class="rows">${rows(games.map(g => [NAME[g.game] || g.game, g.secs, `${hm(g.secs)} <small style="color:var(--dim)">${hm(g.avg_secs)} × ${g.people}</small>`, COLOR[g.game]]), Math.max(...games.map(g => g.secs), 1))}</div></div>
        <div><h2 style="--c:var(--cyan)">HOW LONG PEOPLE STAY</h2><div class="rows">${rows(stay, Math.max(...stay.map(x => x[1]), 1))}</div></div>
        <div><h2 style="--c:var(--pink)">MOST TIME <small>anonymous visitors</small></h2><div class="rows">${rows(top.slice(0, 8).map(t => ['…' + t.who + ' · ' + (t.device || '?') + ' · ' + (NAME[t.top_game] || t.top_game || ''), t.secs, `${hm(t.secs)} <small style="color:var(--dim)">${t.days}d · ${ago(t.last_at)}</small>`, '--pink']), top[0]?.secs || 1)}</div></div>
      </div>
      ${named.length ? `<h2 style="--c:var(--green);margin-top:16px">ACCOUNT PLAYERS <small>only those who switched activity sharing on</small></h2><div class="rows">${rows(named.map(p => [p.name, p.secs, `${hm(p.secs)} <small style="color:var(--dim)">${p.runs} runs</small>`, '--green']), named[0].secs)}</div>` : ''}`;
  }

  async function load(force) {
    if(window.arcadeReader)return;
    let key = null; try { key = localStorage.getItem('bbh.key'); } catch (e) {}
    const app = document.getElementById('app');
    if (!key || !app || app.hidden || busy) return;
    const want = key + '|' + days(); if (!force && want === last && document.getElementById('bbt')) return;
    busy = true;
    try {
      const r = await fetch(API, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_key: key, p_days: days() }) });
      if (r.ok) { render(await r.json()); last = want; }
    } catch (e) {} finally { busy = false; }
  }
  setInterval(() => load(false), 1500);          // picks up unlocking and range changes
  setInterval(() => load(true), 60000);          // and refreshes every minute

  // ---- Players tab: time played on each profile (public.hub_profile_time), sorting, and one profile opened up
  // (public.hub_player). The hub page leaves three hooks for this: window.bbx.head / bbx.cells(p) add the table
  // columns, and each profile row carries data-pid / data-pname. `profiles` and `drawProfiles` are the page's own.
  const RPC = 'https://tdjvnhuygpobdcmhlcms.supabase.co/rest/v1/rpc/';
  let reader=window.arcadeReader;
  const hubKey = () => { if(reader)return reader.active?'reader':null; try { return localStorage.getItem('bbh.key'); } catch (e) { return null; } };
  const call = async (fn, body) => { if(reader)return reader.call(fn,body); const r = await fetch(RPC + fn, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_key: hubKey(), ...body }) }); if (!r.ok) throw new Error(fn); return r.json(); };
  const none = '<span class="muted">—</span>', gname = g => g ? (NAME[g] || g) : '';
  const list = () => { try { return Array.isArray(profiles) ? profiles : null; } catch (e) { return null; } };
  let times = null, timesAt = 0, loading = false, sortBy = 'default', done = null, doneSort = '';
  const first = new WeakMap();
  window.bbx = {
    head: '<th class="r">TIME PLAYED</th><th class="r">THIS WEEK</th><th>MOST PLAYED</th>',
    cells: p => p.secs == null ? '<td class="r muted">…</td><td></td><td></td>'
      : `<td class="r">${p.secs ? '<b>' + hm(p.secs) + '</b>' : none}</td><td class="r">${p.secs7 ? hm(p.secs7) : none}</td><td>${p.top_game ? esc(gname(p.top_game)) : none}</td>`,
  };
  function bar() {
    const q = document.getElementById('profq'); if (!q) return;
    let el = document.getElementById('bbsort'); if (!el) { el = document.createElement('div'); el.id = 'bbsort'; el.style.cssText = 'margin:0 0 10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center'; q.after(el); }
    el.innerHTML = '<span class="stamp">SORT BY</span> ' + [['default', 'NEWEST'], ['secs', 'TIME PLAYED'], ['secs7', 'THIS WEEK'], ['earned', 'TOKENS EARNED'], ['boss_dmg', 'BOSS DAMAGE']].map(([k, l]) => `<button class="mini ${k === sortBy ? 'on' : ''}" data-bbsort="${k}">${l}</button>`).join(' ')
      + ' <span class="stamp">Click a player to open the profile. Time is counted on profiles from Nov 15, 2026.</span>';
  }
  function merge() {
    const ps = list(); if (!ps || !times) return;
    if (done === ps && doneSort === sortBy + '|' + timesAt) return;
    const by = new Map(times.map(t => [t.id + '|' + t.name, t]));
    ps.forEach((p, i) => { if (!first.has(p)) first.set(p, i); Object.assign(p, by.get(p.id + '|' + p.name) || { secs: 0, secs7: 0, secs_today: 0, days: 0 }); });
    ps.sort(sortBy === 'default' ? (a, b) => first.get(a) - first.get(b) : (a, b) => (b[sortBy] || 0) - (a[sortBy] || 0) || first.get(a) - first.get(b));
    done = ps; doneSort = sortBy + '|' + timesAt;
    try { drawProfiles(); } catch (e) {}
  }
  async function loadTimes() {
    if (loading || !hubKey()) return; loading = true;
    try { times = await call('hub_profile_time', {}); timesAt = Date.now(); merge(); } catch (e) {} finally { loading = false; }
  }
  setInterval(() => {
    const v = document.getElementById('v-players'), app = document.getElementById('app');
    if (!v || v.hidden || !app || app.hidden) return;
    if (!document.getElementById('bbsort')) bar();
    if (!times || Date.now() - timesAt > 60000) loadTimes(); else merge();
  }, 1000);

  function card() {
    let el = document.getElementById('bbp'); if (el) return el;
    const host = document.getElementById('profiles'); if (!host) return null;
    el = document.createElement('div'); el.id = 'bbp'; el.hidden = true;
    el.style.cssText = 'border:2px solid var(--gold);border-radius:10px;padding:14px;margin:0 0 14px;background:rgba(0,0,0,.25)';
    host.before(el); return el;
  }
  const when = t => t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  function month(daysIn) {
    const have = new Map((daysIn || []).map(x => [x.day, x.secs])), today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
    const [y, m, d] = today.split('-').map(Number), out = [];
    for (let i = 29; i >= 0; i--) { const k = new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10); out.push([k, have.get(k) || 0]); }
    const max = Math.max(...out.map(x => x[1]), 1);
    return `<div style="display:flex;align-items:flex-end;gap:2px;height:70px">${out.map(([k, v]) => `<i title="${k}: ${hm(v)}" style="flex:1;min-width:3px;height:${v ? Math.max(4, Math.round(100 * v / max)) : 2}%;background:${v ? 'var(--cyan)' : 'var(--line)'};border-radius:2px 2px 0 0"></i>`).join('')}</div><div class="stamp" style="display:flex;justify-content:space-between"><span>30 days ago</span><span>today</span></div>`;
  }
  async function show(id, name) {
    const el = card(); if (!el) return;
    const head = `<h2 style="--c:var(--gold)">${esc(name)} <small>…${esc(id)}</small><button class="mini x" data-bbclose>CLOSE</button></h2>`;
    el.hidden = false; el.innerHTML = head + '<div class="empty">Loading…</div>'; el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    let d = null; try { d = await call('hub_player', { p_id: id, p_name: name }); } catch (e) {}
    if (!d) { el.innerHTML = head + '<div class="empty">Could not load this profile.</div>'; return; }
    const p = (list() || []).find(x => x.id === id && x.name === name) || {}, games = d.games || [], scores = d.scores || [], bosses = d.bosses || [], loot = d.loot || [], prizes = d.prizes || [], buys = d.purchases || [];
    const sec = (title, c, body) => `<div><h2 style="--c:var(${c})">${title}</h2>${body}</div>`;
    el.innerHTML = head
      + `<p class="stamp" style="margin:-4px 0 12px">${p.signed_in ? 'Account (' + esc(p.provider || 'signed in') + ')' : 'Guest nickname'} · level ${p.level ?? '?'} · joined ${p.joined ? when(p.joined) : 'before tracking'} · last active ${p.last_day ? when(p.last_day + 'T12:00') : '—'}${d.sharing ? ' · shares detailed activity' : ''}</p>`
      + `<div class="tiles">
        ${tile('TIME PLAYED', hm(p.secs), `${p.days || 0} ${p.days === 1 ? 'day' : 'days'} played`, '--gold')}
        ${tile('THIS WEEK', hm(p.secs7), `${hm(p.secs_today)} today`, '--green')}
        ${tile('DAILY STREAK', p.streak || 0, p.last_daily ? 'last daily ' + when(p.last_daily + 'T12:00') : 'no daily bonus yet', '--orange')}
        ${tile('TOKENS', Number(p.tokens || 0).toLocaleString(), `${Number(p.earned || 0).toLocaleString()} earned in all`, '--cyan')}
        ${tile('BOSS DAMAGE', Number(p.boss_dmg || 0).toLocaleString(), `${p.loot || 0} loot drops · ${p.items || 0} items owned`, '--red')}
        ${tile('PRIZES', p.prizes || 0, `$${((p.spent_cents || 0) / 100).toFixed(2)} spent on tokens`, '--pink')}
      </div>`
      + `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:18px">
        ${sec('TIME BY GAME', '--orange', games.length ? `<div class="rows">${rows(games.map(g => [gname(g.game), g.secs, `${hm(g.secs)} <small style="color:var(--dim)">${g.days}d</small>`, COLOR[g.game]]), games[0].secs)}</div>` : '<div class="empty">No time recorded yet. It starts the next time this player plays.</div>')}
        ${sec('LAST 30 DAYS', '--cyan', month(d.days))}
        ${sec('HIGH SCORES', '--pink', scores.length ? `<div class="rows">${rows(scores.map(x => [gname(x.game), 1, `${Number(x.score).toLocaleString()} <small style="color:var(--dim)">#${x.place}</small>`, '--pink']), 1)}</div>` : '<div class="empty">No scores posted.</div>')}
        ${sec('BOSS FIGHTS', '--red', bosses.length ? `<div class="rows">${rows(bosses.map(b => [`${b.kind} · ${b.period}`, b.dmg, `${Number(b.dmg).toLocaleString()} dmg <small style="color:var(--dim)">${b.hits} hits${b.claimed ? ' · claimed' : ''}</small>`, '--red']), Math.max(...bosses.map(b => b.dmg), 1))}</div>` : '<div class="empty">No boss fights.</div>')}
        ${loot.length ? sec('LOOT', '--violet', `<div class="rows">${rows(loot.map(l => [l.item || 'drop', 1, `<small style="color:var(--dim)">${esc(l.rarity || '')} ${when(l.at)}</small>`, '--violet']), 1)}</div>`) : ''}
        ${prizes.length ? sec('PRIZES CLAIMED', '--green', `<div class="rows">${rows(prizes.map(x => [x.prize, 1, `<small style="color:var(--dim)">${when(x.created_at)}${x.fulfilled_at ? ' · sent' : ' · waiting'}</small>`, '--green']), 1)}</div>`) : ''}
        ${buys.length ? sec('TOKEN PURCHASES', '--gold', `<div class="rows">${rows(buys.map(x => [`${x.tokens} tokens`, 1, `$${(x.cents / 100).toFixed(2)} <small style="color:var(--dim)">${when(x.created_at)}</small>`, '--gold']), 1)}</div>`) : ''}
      </div>`;
  }
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-bbsort]'); if (s) { sortBy = s.dataset.bbsort; bar(); merge(); return; }
    if (e.target.closest('[data-bbclose]')) { const el = document.getElementById('bbp'); if (el) el.hidden = true; return; }
    const tr = e.target.closest('#profiles tr[data-pid]'); if (tr && !e.target.closest('a,button')) show(tr.dataset.pid, tr.dataset.pname);
  });
  // The launcher owns this extension. Keep the host's native cabinets, filters and feed in sync.
  function installBreakdown(host) {
    const gamesView=document.getElementById('v-games'), overview=document.getElementById('tiles');
    if (!gamesView || !overview || !host) return;
    const added=[
      ['bbvs','Big Bang Vs.','--orange'],['cacheout','Cache Out','--cyan'],
      ['cedar','Cedar Crush','--pink'],['strays','Streetlight Strays','--cyan'],['midas','Midas Kong','--gold'],
      ['bslam','Basketball Slam','--orange'],['golf','Big Bang Golf','--green'],['pool','Pool','--green'],
      ['hockey','Air Hockey','--cyan'],['bowling','Bowling','--red'],['roller','Big Bang Roll','--orange'],
      ['claw','Prize Claw','--pink'],['darts','Darts','--gold'],['lasertag','Laser Tag','--cyan'],
      ['shootem',"Big Bang Shoot'em",'--orange'],['nameless','The Blade With No Name','--violet'],
      ['bot','Bot Bopper','--green'],['pilot','Star Pilot','--cyan'],['peg','Peg Rush','--gold'],
      ['beats','Beat Lab','--red'],['keys88','Studio Keys','--cyan'],['kit','Drum Kit','--orange'],
      ['guitar','Guitar Coach','--green'],['vocals','Mic Check','--pink'],['wax','Vinyl Flip','--violet'],
      ['steps','Neon Steps','--gold']
    ];
    const fighters={"tone": "TONE DA BOSS", "windsay": "KIRSTEN", "dachaman": "DACHAMAN", "streetguy": "STREET GUY", "saan": "SAAN", "unclu": "UNC LU", "jory": "JORY", "uncridikolous": "UNC RIDIKOLOUS", "tufflaun": "TUFF LAUN", "tonyt": "TONY T.", "ikemidas": "IKE MIDAS", "zaya": "ZAYA", "jlimm": "JLIMM", "aelo": "AELO", "rich": "RICH", "loukane": "LOU KANE", "jkilla": "JKILLA", "roro": "RORO", "mills": "MILLS", "jbooth": "J BOOTH", "baetresy": "BAE TRESY", "amtrak": "AMTRAK", "bigd": "BIG D", "klazik": "KLAZIK", "silence": "SILENCE", "aliciamonee": "ALICIA MONEE", "neil": "NEIL DA RULER", "malachi": "MALACHI", "tevin": "TEVIN JONES", "royce": "ROYCE", "skinny": "SKINNY", "ember": "EMBER RAE", "djbryan": "DJ BRYAN LEE", "nate": "NATE THE DEALER", "chapis": "CHAPIS", "chichi": "CHICHI", "bfields": "B", "djcommando": "DJ COMMANDO", "beezy": "BEEZY", "ti": "TI", "jay": "JAY"};
    const extra=new Set(added.map(([id])=>id));
    for (const row of added) {
      const [id,title,color]=row;
      if (!host.list.some(([x])=>x===id)) host.list.push(row);
      NAME[id]=host.names[id]=title;
      COLOR[id]=color;
      host.kinds['mini:'+id]='opened '+title;
      host.kinds['view:'+id]='previewed '+title;
      host.kinds['open:'+id]='opened '+title;
    }
    Object.assign(host.kinds,{round_end:'finished a round',result:'reported a score',level_start:'started a stage',
      level_complete:'cleared a stage',strike_frames:'reported bowling strikes',swing_camera:'used swing mode',
      hole:'finished a hole',attempt:'took a shot',basket:'made a basket',rally:'reported longest rally',
      launch_attempt:'attempted to launch',launch_ready:'loaded cabinet',launch_failed:'cabinet load failed',
      launch_success:'entered cabinet',launch_cancelled:'cancelled launch',launch_blocked:'launch blocked',cabinet_seconds:'closed cabinet visit'});
    const catalog=[...added,...host.list.filter(([id])=>id!=='arcade'&&!extra.has(id))];
    const panel=document.createElement('div'), summary=document.createElement('div');
    panel.className=summary.className='p';
    panel.id='arcade-breakdown';
    panel.style.cssText='--c:var(--cyan);margin-bottom:16px;min-width:0';
    summary.style.cssText='--c:var(--gold);margin:14px 0';
    gamesView.prepend(panel);
    overview.after(summary);
    const n=v=>v==null?'—':Number(v).toLocaleString('en-US',{maximumFractionDigits:1});
    const ratio=(a,b)=>b>0&&a!=null?100*a/b:null;
    const pct=v=>v==null?'—':n(v)+'%';
    const seconds=v=>v==null?'—':n(v/1000)+'s';
    // A start and a result can have different units. Never use lobby opens as plays.
    function row([id,title,color],events) {
      const e=Object.fromEntries(events.filter(x=>x.game===id).map(x=>[x.kind,x]));
      const count=k=>e[k]?.total || 0;
      const stage=id==='midas'||id==='strays', hoop=id==='shootem', cedar=id==='cedar';
      const result=e.result||e.score||e.round_end;
      const starts=cedar?null:hoop?count('attempt'):count('play');
      const audience=cedar?e.result:hoop?e.attempt:e.play;
      const people=audience?.people;
      const ends=cedar?count('result'):hoop?count('basket'):stage?count('level_complete'):
        id==='beats'||!extra.has(id)?null:count('round_end');
      const details=[];
      const unit=stage?'Stages started / cleared':hoop?'Shots / makes':cedar?'Scores reported':
        id==='beats'?'Free play':!extra.has(id)?'Sessions started':id==='golf'?'Rounds started / finished':id==='bbvs'?'CPU matches':id==='cacheout'?'Raids / raid results':'Plays / finishes';
      if(stage&&e.level_start)details.push('Stage '+e.level_start.best+' reached');
      if(hoop&&starts)details.push(n(100*ends/starts)+'% made');
      if(id==='bslam'&&e.shots?.sum_val&&e.made)details.push(n(100*e.made?.sum_val/e.shots.sum_val)+'% made');
      if(id==='claw'&&e.round_end)details.push(n(e.round_end.sum_val)+' prizes');
      if(id==='golf'&&e.hole)details.push(n(count('hole'))+' solo holes · '+n(e.hole.avg_val)+' strokes/hole');
      if(id==='hockey'&&e.round_end)details.push(n(e.round_end.sum_val)+' goals');
      if(['bbvs','cacheout'].includes(id)&&e.wins?.numeric_count)details.push(pct(ratio(e.wins.sum_val,e.wins.numeric_count))+(id==='bbvs'?' win rate':' extraction rate')+' ('+n(e.wins.numeric_count)+' results)');
      for(const [key,label] of Object.entries({preview:'previews',victory:'victories',game_over:'game overs',
        match_start:'matches',fatality:'finishers',swing_camera:'camera rounds',level:'levels',result:'scores'}))
        if(count(key))details.push(n(count(key))+' '+label);
      for(const [key,label] of Object.entries({strike_frames:'strike frames',pocketed:'pocketed',shots:'shots',
        wins:'wins',tags:'tags',made:'made'}))
        if(e[key])details.push(n(e[key].sum_val)+' '+label);
      for(const [key,label] of Object.entries({rally:'longest rally',best_streak:'best streak',chain:'best chain',
        relay_score:'relay best',classic_result:'classic best'}))
        if(e[key])details.push(label+' '+n(e[key].best));
      for(const [key,r] of Object.entries(e))if(key.startsWith('mode:'))details.push(key.slice(5)+' '+n(r.total));
      return {id,title,color,ret:e.play?.retention,paths:e.opened?.paths,
        signals:Object.keys(signals).map(k=>e[k]?.total??null),opens:count('opened'),people:people||0,starts,ends,unit,
        previews:count('preview'),conversion:ratio(e.preview?.converted_visits,e.preview?.preview_visits),
        repeat:!hoop&&!stage&&!cedar&&extra.has(id)?ratio(audience?.repeat_people,people):null,
        returning:ratio(audience?.returning_people,people),mobile:ratio(audience?.mobile_people,audience?.device_people),
        attempts:e.launch_attempt?.total,success:e.launch_success?.total??(e.launch_attempt?0:null),
        failures:e.launch_failed?.total??(e.launch_attempt?0:null),cancelled:e.launch_cancelled?.total??(e.launch_attempt?0:null),
        blocked:e.launch_blocked?.total??(e.launch_attempt?0:null),
        loadMs:e.launch_ready?.avg_val??(extra.has(id)?e.ready?.avg_val:null),
        cabinetVisits:e.cabinet_seconds?.total,avgDwell:e.cabinet_seconds?.avg_val,
        errorCount:e.error?.total,heartbeats:e.beat?.total,fps:e.beat?.avg_val,
        average:stage||id==='golf'?e.result?.avg_val:result?.avg_val,
        best:stage||id==='golf'?e.result?.best:result?.best,details:details.join(' · ')};
    }
    const signals={map_pick:'Map picks',shelf_pick:'My Arcade picks',trailer_click:'Trailer clicks',play_click:'Play clicks',profile_prompt:'Profile prompts',token_stop:'Token blocks',load_timeout:'Timeouts',left_loading:'Page exits during launch'};
    Object.assign(host.kinds,signals);
    const daysBack=[1,7,30];
    const returns=(r,d)=>r.ret?.['base'+d]?pct(ratio(r.ret['back'+d],r.ret['base'+d]))+' ('+n(r.ret['back'+d])+'/'+n(r.ret['base'+d])+')':'—';
    const fields=['Game','Lobby opens','Players','Starts','Results','Average score','Best score','Counted actions','Highlights','Previews','Preview visit conversion %','Repeat play %','Multi-day browsers %','Mobile browsers %','Launch attempts','Entered','Load failures','Cancelled','Blocked','Avg load ms','Measured closes','Avg foreground cabinet seconds','Errors reported','Heartbeat FPS','First recorded players',...daysBack.flatMap(d=>['Day '+d+' returned','Day '+d+' eligible']),'Next open same game','Next open different game',...Object.values(signals)];
    const arenaNames=['Skywalk','Jim’s Foods','May’s Island','Quaker Oats','Riverside','Westdale'];
    const labels={raid_kos:'Knockouts',raid_chain:'Best chains',raid_bosses:'Bosses defeated',fight_damage:'Damage dealt',fight_rounds:'Rounds per match',trip_m:'Trip distance (m)',trip_s:'Trip duration (s)',top_mph:'Top speed (mph)',wins:'Wins',strike_frames:'Strike frames',best_streak:'Best streak',hole:'Strokes per hole',swing_camera:'Camera rounds',rally:'Longest rally',pocketed:'Balls pocketed',made:'Shots made',shots:'Shots',ready:'Ready time (ms)',beat:'Frame rate (FPS)',cabinet_seconds:'Visible visit (s)',round_end:'Round results',play:'Starts',opened:'Lobby opens',preview:'Previews'};
    function detail(r,events){
      const list=events.filter(e=>e.game===r.id);
      const get=k=>list.find(e=>e.kind===k);
      const group=(title,items)=>items.length?`<section><h3>${title}</h3>${rows(items.slice(0,10).map(([label,num,desc])=>[label,num,desc,r.color]),Math.max(1,...items.map(i=>i[1])))}</section>`:'';
      const rank=(title,prefix)=>group(title,list.filter(e=>e.kind.startsWith(prefix+':')).sort((a,b)=>b.total-a.total).map(e=>{
        const id=e.kind.split(':')[1],out=prefix==='pick'&&get('outcome:'+id);
        const name=prefix==='arena'?arenaNames[id]:['cpu','pick'].includes(prefix)?fighters[id]:id.replaceAll('_',' ');
        return [name||id,e.total,n(e.total)+(out?.numeric_count?' · '+pct(ratio(out.sum_val,out.numeric_count))+' won ('+n(out.numeric_count)+')':'')];
      }));
      const device=get(r.id==='cedar'?'result':r.id==='shootem'?'attempt':'play')?.devices;
      const charts=[device?group('Devices · counted actions',Object.entries(device).filter(([,v])=>v>0).map(([k,v])=>[k,v,n(v)])):'',
        ...[['Game modes','mode'],['Fighter picks · win rate','pick'],['CPU opponents','cpu'],['Arenas','arena'],['Areas visited','area'],['Vehicles','vehicle'],['Rides','ride'],['Title choices','title'],['Mission starts','mission_start'],['Missions cleared','mission_done'],['Level starts','level_start'],['Levels cleared','level_done'],['Gear','gear']].map(a=>rank(...a))].join('');
      const activity=list.filter(e=>!Object.hasOwn(signals,e.kind)&&!e.kind.startsWith('launch_')).sort((a,b)=>b.total-a.total);
      return `<section id="game-detail" style="border-top:4px solid var(${r.color});padding:16px 0">
        <button class="mini" data-clear="1">← All games</button>
        <h2 style="margin-top:16px">${esc(r.title)} <small>${days()} days · ${esc(host.filters().dev||'all devices')}</small></h2>
        <div class="tiles">${tile('PLAYERS',n(r.people),'distinct browsers','--cyan')}${tile('OPENS',n(r.opens),'from lobby','--gold')}${tile('STARTS',n(r.starts),r.unit,'--green')}${tile('RESULTS',n(r.ends),'recorded outcomes','--orange')}</div>
        <p>${esc(r.details)}</p>
        ${r.id==='cruizin'&&!reader?'<button class="mini" data-tab="gta380">GTA380 • Full city report →</button>':''}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:18px">${charts}</div>
        <h3>In-game activity</h3>
        <div style="overflow:auto;max-height:48vh"><table style="min-width:520px"><thead><tr><th>Action</th><th>Events</th><th>Browsers</th><th>Avg value</th><th>Max</th><th>Sum</th></tr></thead><tbody>
        ${activity.map(e=>`<tr><td>${esc(labels[e.kind]||e.kind.replaceAll('_',' '))}</td>${[e.total,e.people,e.avg_val,e.best,['beat','ready','top_mph','best_streak','level_start','level_complete','raid_chain'].includes(e.kind)?null:e.sum_val].map(v=>`<td class="r">${n(v)}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="6">No recorded activity for this selection.</td></tr>'}
        </tbody></table></div></section>`;
    }
    let mode='analysis',heat='opens',order='picks',roomId='main',revision=0;
    const zones={
      outside:['Outside',3,1],laser:['Laser Tag',1,2],hall:['Game hall',3,2],kids:['Kid Zone',4,2],
      daycare:['Daycare',4,3],steps:['Neon Steps',5,3],library:['Library',1,4],theater:['Theater',2,4],
      main:['Main floor',3,4],wing:['East Wing',4,4],studio:['Studio',5,4],chamber:['Chamber',1,5],
      closet:['Closet',2,5],lounge:['Lounge',3,5],encore:['Encore',5,5],arena:['Arena',2,6],club:['Club',4,6]
    };
    function lab(root,events,items){
      const version=++revision;
      const by=(id,k)=>events.find(e=>e.game===id&&e.kind===k);
      const val=(id,k)=>by(id,k)?.total||0;
      const health=items.map(r=>{
        const play=by(r.id,'play'),p=by(r.id,'preview'),ret=play?.retention;
        const components=[
          ['Entry',r.success,r.success+(r.failures||0),35],
          ['Preview → open',p?.converted_visits,p?.preview_visits,25],
          ['Repeat',r.repeat==null?null:play?.repeat_people,play?.people,20],
          ['Day 1',ret?.back1,ret?.base1,20]
        ].filter(([,a,b])=>a!=null&&b>=5&&a>=0&&a<=b);
        const weight=components.reduce((a,c)=>a+c[3],0);
        const score=components.length>=2?Math.round(100*components.reduce((a,[,v,b,w])=>a+w*v/b,0)/weight):null;
        return {...r,components,score};
      }).sort((a,b)=>(b.score??-1)-(a.score??-1));
      const gameBtn=r=>`<button class="mini" data-game="${r.id}">${esc(r.title)}</button>`;
      const controls=(key,options,current)=>Object.entries(options).map(([id,title])=>`<button class="btn ${current===id?'on':''}" style="min-height:42px;margin:3px" data-${key}="${id}" aria-pressed="${current===id}">${title}</button>`).join('');
      const frame=(cols,body)=>`<div style="overflow:auto;max-height:48vh"><table style="min-width:570px"><thead><tr>${cols.map(c=>'<th>'+c+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
      let html='';
      if(mode==='health'){
        html=frame(['Game','Health / 100','Measured rates'],health.map(r=>`<tr><td>${gameBtn(r)}</td><td><b style="color:var(--gold)">${r.score??'Pending'}</b></td><td style="white-space:normal">${r.components.map(([label,a,b])=>label+' '+pct(100*a/b)+' ('+a+'/'+b+')').join(' · ')||'Collecting data'}</td></tr>`).join(''))+
        '<p class="muted">Entry success among successes and failures 35%, preview conversion 25%, repeat play 20%, Day 1 returns 20%. Each rate needs five observations. Two rates are required. Available weights are rescaled. Compare games with similar coverage.</p>';
      }else if(mode==='fighters'){
        const ranked=Object.entries(fighters).map(([id,title])=>{
          const o=by('bbvs','outcome:'+id),games=o?.numeric_count||0,wins=o?.sum_val||0;
          return {title,picks:val('bbvs','pick:'+id),games,wins,rate:games>=5?wins/games:-1};
        }).sort((a,b)=>b[order]-a[order]||b.games-a.games||a.title.localeCompare(b.title));
        html='<h3>Big Bang Vs. · CPU matches</h3>'+controls('sort',{picks:'Picks',wins:'Wins',rate:'Win rate'},order)+frame(['Rank','Fighter','Picks','Wins','Losses','Win rate'],ranked.map((r,i)=>`<tr><td>${r[order]>0||order==='rate'&&r.rate===0?i+1:'—'}</td><td>${esc(r.title)}</td><td>${r.picks}</td><td>${r.wins}</td><td>${r.games-r.wins}</td><td>${r.games?pct(100*r.wins/r.games):'—'}</td></tr>`).join(''))+'<p class="muted">Win-rate rankings require five recorded results. Training is excluded. Picks can include unfinished matches.</p>';
      }else if(mode==='heat'){
        html=controls('heat',{opens:'Lobby opens',starts:'Starts',time:'Room time'},heat);
        const floor=heat==='time';
        const cells=floor?Object.entries(zones).map(([id,[title,x,y]])=>({id,title,x,y,v:by('floor','floor:'+id)?.sum_val||0})):items.map(r=>({...r,v:r[heat]}));
        const max=Math.max(1,...cells.map(c=>c.v||0));
        const chosen=by('floor','floor:'+roomId);
        html+=`<div style="overflow:auto"><div style="display:grid;gap:6px;grid-template-columns:${floor?'repeat(5,1fr);min-width:510px':'repeat(auto-fit,minmax(130px,1fr))'}">${cells.map(c=>`<button data-${floor?'zone':'game'}="${c.id}" style="${floor?'grid-area:'+c.y+' / '+c.x+';':''}cursor:pointer;min-height:76px;border-radius:7px;border:2px solid ${floor&&roomId===c.id?'#ffcd42':'#ffffff28'};background:${c.v?'hsl('+Math.round(245-235*Math.sqrt(c.v/max))+' 67% 33%)':'#211d2e'};color:white;font:600 14px system-ui">${esc(c.title)}<br><strong style="font-size:19px">${floor?hm(c.v):n(c.v)}</strong></button>`).join('')}</div></div>
        <p class="muted">Gray means no recorded activity or unavailable. Blue to red shows relative volume. ${floor?'Schematic layout · estimated foreground time from recent activity, excluding menus and cabinets.':'Select a game to see its report. Starts use each game’s own unit.'}</p>
        ${floor?'<b>'+zones[roomId][0]+' · '+hm(chosen?.sum_val||0)+' · '+n(chosen?.people||0)+' browsers</b>':''}`;
      }else{
        // Empirical Bayes estimate: pooled conversion supplies a ten-visit prior.
        const sample=items.map(r=>({...r,a:by(r.id,'preview')?.converted_visits||0,b:by(r.id,'preview')?.preview_visits||0}));
        const base=sample.reduce((s,r)=>s+r.b,0),prior=base?sample.reduce((s,r)=>s+r.a,0)/base:0;
        const opportunities=sample.filter(r=>r.b>=5).map(r=>({...r,estimate:(r.a+10*prior)/(r.b+10)})).sort((a,b)=>(prior-b.estimate)*b.b-(prior-a.estimate)*a.b);
        const issues=items.filter(r=>r.failures>0).sort((a,b)=>b.failures-a.failures);
        const lines=[];
        for(const r of issues.slice(0,2))lines.push([r,r.failures+' failed launches · '+val(r.id,'load_timeout')+' timeouts. Check the device filters and retry the slowest loading path.']);
        for(const r of opportunities.filter(r=>r.estimate<prior).slice(0,3))lines.push([r,r.a+' of '+r.b+' preview visits opened the game. Estimated conversion '+pct(100*r.estimate)+' vs '+pct(100*prior)+' overall. Test a shorter preview and review token stops before changing gameplay.']);
        for(const r of items.filter(r=>r.repeat>=50&&r.people>=5).slice(0,2))lines.push([r,pct(r.repeat)+' repeat play across '+r.people+' browsers. Test a featured cabinet placement.']);
        html='<h3>What to investigate</h3>'+ (lines.map(([r,t])=>'<p>'+gameBtn(r)+' '+esc(t)+'</p>').join('')||'<p>Too little evidence to recommend a change for this selection.</p>')+
          '<p class="muted">Local statistical model · conversion estimates blend observed visits with 10 visits at the arcade average. Suggestions are experiments. The optional briefing uses your browser’s model and may require a model download.</p>'+
          '<button class="btn" data-ai="1" style="min-height:44px">Generate local AI briefing</button><p role="status" id="brief"></p>';
      }
      root.innerHTML='<h2>ARCADE INSIGHTS <small>'+days()+' days · '+esc(host.filters().dev||'all devices')+'</small></h2>'+controls('mode',{analysis:'Analyst',heat:'Heatmap',fighters:'Fighters',health:'Health'},mode)+html;
      root.onclick=async ev=>{
        const b=ev.target.closest('button');if(!b)return;
        const d=b.dataset;
        if(d.ai){
          const out=root.querySelector('#brief');b.disabled=true;out.textContent='Preparing local briefing…';
          let model;
          try{
            if(!window.LanguageModel||!['available','downloadable','downloading'].includes(await LanguageModel.availability()))throw Error();
            model=await LanguageModel.create();
            const facts=health.map(r=>[r.title,r.opens,r.starts,r.failures,r.score,r.people,r.ends]);
            const reply=await model.prompt('You are an arcade analyst. In under 100 words suggest two tests based only on these rows [title,opens,starts,load failures,health,browsers,results]. Null is unknown. Do not infer causes or compare different game units. Mention small samples. '+JSON.stringify(facts));
            if(revision===version)out.textContent=reply;
          }catch{out.textContent='On-device language model unavailable. Statistical recommendations remain available above.';}
          finally{model?.destroy();b.disabled=false;}return;
        }
        if(d.mode)mode=d.mode;else if(d.sort)order=d.sort;else if(d.heat)heat=d.heat;else if(d.zone)roomId=d.zone;else return;
        lab(root,events,items);
      };
    }
    function draw(events,selected) {
      const rows=catalog.map(c=>row(c,events)).filter(r=>!selected||selected===r.id)
        .sort((a,b)=>b.opens-a.opens || b.people-a.people);
      panel.hidden=summary.hidden=!rows.length;
      if(!rows.length)return;
      const button=r=>`<button class="mini" data-game="${r.id}" style="color:var(${r.color})">${esc(r.title)}</button>`;
      const top=rows.filter(r=>r.opens).slice(0,4);
      const launchRows=rows.filter(r=>r.attempts!=null||r.loadMs!=null||r.cabinetVisits!=null);
      const total=k=>rows.reduce((a,r)=>a+(r[k]||0),0);
      summary.innerHTML=`<h2>ARCADE OPENS <small>Most opened games from the lobby</small><button class="mini x" data-tab="games">INSIGHTS + GAME STATS →</button></h2>
        <div style="display:flex;gap:16px;flex-wrap:wrap">${top.map(r=>`<span>${button(r)} <b>${n(r.opens)}</b></span>`).join('')||'See game stats for starts and results.'}</div>`;
      const table=(headers,items,cells,empty)=>`<div style="overflow:auto;max-height:42vh"><table style="min-width:720px"><thead><tr><th>GAME</th>${headers.map(h=>`<th class="r">${esc(h)}</th>`).join('')}</tr></thead><tbody>${items.map(r=>`<tr><td>${button(r)}</td>${cells(r).map(v=>`<td class="r">${esc(v)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${headers.length+1}">${esc(empty)}</td></tr>`}</tbody></table></div>`;
      panel.innerHTML=(selected?detail(rows[0],events):'')+`<h2>ARCADE RESULTS <small>${rows.length} ${rows.length===1?'game':'games'}</small><button class="mini x" id="arcade-export">CSV ↓</button></h2>
        <p class="muted">Opens include earlier lobby history. Players count distinct browsers with a start or, for Cedar Crush, a reported score. A dash means unavailable. Scores are game points. Averages exclude classic rounds, laser relays and Pool duels.</p>
        <div style="overflow:auto;max-height:58vh"><table style="min-width:780px"><thead style="position:sticky;top:0;background:#151228;z-index:1"><tr>
        ${['GAME','OPENS','PLAYERS','STARTS','RESULTS','AVG','BEST','DETAILS'].map((s,i)=>`<th class="${i&&i<7?'r':''}">${s}</th>`).join('')}
        </tr></thead><tbody>${rows.map(r=>`<tr><td>${button(r)}<div class="muted" style="font-size:12px;margin-top:4px">${r.unit}</div></td>
        ${[r.opens,r.people,r.starts,r.ends,r.average,r.best].map(v=>`<td class="r">${n(v)}</td>`).join('')}
        <td style="white-space:normal;max-width:320px">${esc(r.details)||'—'}</td></tr>`).join('')}</tbody></table></div>
        <p class="muted">Stage games count stage starts and clears. Studio starts include free play. Original cabinets also count direct visits.</p>
        <h2 style="margin-top:24px">ENGAGEMENT <small>Anonymous browsers · selected range and device</small></h2>
        <div style="overflow:auto;max-height:46vh"><table style="min-width:720px"><thead><tr>
        ${['GAME','PREVIEWS','VISIT → OPEN','REPEAT PLAY','MULTI-DAY','MOBILE'].map((v,i)=>`<th class="${i?'r':''}">${v}</th>`).join('')}
        </tr></thead><tbody>${rows.map(r=>`<tr><td>${button(r)}</td>${[n(r.previews),pct(r.conversion),pct(r.repeat),pct(r.returning),pct(r.mobile)].map(v=>`<td class="r">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="muted">Visit → open is the share of preview visits that later opened that cabinet in the same visit. Repeat play is the share of starting browsers with 2+ play events where rounds are tracked. Multi-day means activity on 2+ calendar days within the selected window, not cohort retention. Mobile means phone or tablet among known devices.</p>
        <h2 style="margin-top:24px">PLAYER RETURNS <small>First recorded start in the selected period</small></h2>
        ${table(['FIRST PLAYERS','DAY 1','DAY 7','DAY 30'],rows.filter(r=>r.ret?.entrants),r=>[n(r.ret.entrants),...daysBack.map(d=>returns(r,d))],'No first starts in this selection.')}
        <p class="muted">Each percentage shows browsers that started the same game again on that exact Central calendar day, divided by those with a full day to return. Choose 90 days to see Day 30. Device filters apply to both starts.</p>
        <h2 style="margin-top:24px">NEXT GAME <small>Consecutive lobby opens within a visit</small></h2>
        ${table(['SAME GAME','DIFFERENT GAME'],rows.filter(r=>r.paths),r=>[n(r.paths.reopens),n(r.paths.switches)],'No lobby opens recorded.')}
        <p class="muted">The final open in a visit has no next game and is excluded from both counts.</p>
        <h2 style="margin-top:24px">GAME DISCOVERY &amp; LAUNCHES</h2>
        ${table(Object.values(signals),rows.filter(r=>r.signals.some(Boolean)),r=>r.signals.map(n),'New selections and launch events will appear here.')}
        <p class="muted">Counts begin with this update. Trailer clicks exclude autoplay. Profile and token prompts occur before launch. Timeouts also count as load failures. Page exits cover reported departures before entry.</p>
        <h2 style="margin-top:24px">CABINET HEALTH <small>Launcher attempts and foreground visit duration</small></h2>
        <div class="tiles">${tile('LAUNCH ATTEMPTS',n(total('attempts')),'since instrumentation','--gold')}${tile('ENTERED',n(total('success')),'playable cabinet entered','--green')}${tile('LOAD FAILURES',n(total('failures')),'explicit failures / timeouts','--red')}${tile('CANCELLED / BLOCKED',n(total('cancelled')+total('blocked')),'cancel or access / token step','--orange')}</div>
        <div style="overflow:auto;max-height:46vh"><table style="min-width:850px"><thead><tr>
        ${['GAME','ATTEMPTS','ENTERED','FAILED','CANCELLED','BLOCKED','AVG LOAD','AVG VISIT','CLOSES'].map((v,i)=>`<th class="${i?'r':''}">${v}</th>`).join('')}
        </tr></thead><tbody>${launchRows.map(r=>`<tr><td>${button(r)}</td>${[n(r.attempts),n(r.success),n(r.failures),n(r.cancelled),n(r.blocked),seconds(r.loadMs),r.avgDwell==null?'—':hm(r.avgDwell),n(r.cabinetVisits)].map(v=>`<td class="r">${v}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="9">New launcher metrics will appear once games are opened.</td></tr>'}</tbody></table></div>
        <p class="muted">Launch outcomes are reported events, and attempts may remain unresolved if a tab closes or a connection drops. Average load uses verified readiness when available, otherwise the earlier cabinet-ready signal. Visits include game menus while the page is visible and only measured closes; they are not active-play minutes. Native mini-games are not measured by this launcher.</p>`;
      if(!selected){
        const root=document.createElement('section');root.id='arcade-lab';root.style.cssText='margin:0 0 24px;min-width:0';panel.prepend(root);
        lab(root,events,rows);
      }
      panel.querySelector('#arcade-export').onclick=()=>{
        const values=[fields,...rows.map(r=>[r.title,r.opens,r.people,r.starts,r.ends,r.average,r.best,r.unit,r.details,r.previews,r.conversion,r.repeat,r.returning,r.mobile,r.attempts,r.success,r.failures,r.cancelled,r.blocked,r.loadMs,r.cabinetVisits,r.avgDwell,r.errorCount,r.fps,r.ret?.entrants,...daysBack.flatMap(d=>[r.ret?.['back'+d],r.ret?.['base'+d]]),r.paths?.reopens,r.paths?.switches,...r.signals])];
        const csv=values.map(cells=>cells.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
        a.download='arcade-results-'+days()+'d.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
      };
    }
    // bbHubAs does not emit time heartbeats. Keep unmeasured minutes off cabinet cards.
    const cabs=document.getElementById('cabs');
    function adjustCards() {
      for (const el of cabs.querySelectorAll('.cab[data-game]')) {
        if (!extra.has(el.dataset.game)) continue;
        const id=el.dataset.game, untracked=id==='cedar'||id==='shootem';
        if(untracked) {
          el.querySelector('.scr b').textContent='—';
          el.querySelector('.scr span').textContent=id==='cedar'?'SEE SCORES ABOVE':'SEE SHOTS ABOVE';
        }
        for(const dt of el.querySelectorAll('dt')) {
          if(dt.textContent==='Minutes played'||dt.textContent==='Errors'||(untracked&&dt.textContent==='Sessions'))dt.nextElementSibling.textContent='—';
        }
      }
    }
    new MutationObserver(adjustCards).observe(cabs,{childList:true});
    adjustCards();
    let priorKey, filter, focus, updated=0, cached, request=0;
    async function refresh() {
      const key=hubKey(), app=document.getElementById('app');
      if(!key||!app||app.hidden||priorKey!==key) {
        request++;priorKey=key;cached=filter=null;updated=0;
        panel.textContent=summary.textContent='';panel.hidden=summary.hidden=true;
        if(!key||!app||app.hidden)return;
      }
      if(document.hidden)return;
      const {selected,dev}=host.filters(), range=days(), next=range+'|'+dev;
      if(filter===next && cached && focus!==selected) {focus=selected;draw(cached,focus);}
      if(filter===next && Date.now()-updated<30000)return;
      if(filter!==next){panel.hidden=summary.hidden=true;cached=null;}
      filter=next;updated=Date.now();
      const seq=++request;
      try {
        const rows=await call('hub_arcade_games',{p_days:range,p_device:dev});
        if(seq!==request||app.hidden||hubKey()!==key||days()!==range||host.filters().dev!==dev)return;
        if(!Array.isArray(rows))throw Error('unexpected game data');
        const selection=host.filters().selected;
        if(!cached||focus!==selection||JSON.stringify(cached)!==JSON.stringify(rows))draw(rows,selection);
        focus=selection;
        cached=rows;
      } catch {
        if(seq!==request||app.hidden||hubKey()!==key)return;
        cached=null;panel.hidden=false;summary.hidden=true;
        panel.textContent='Arcade results unavailable. Retrying in 30 seconds.';
      }
    }
    document.addEventListener('click',event=>{
      if(!event.target.closest('[data-game],[data-clear]'))return;
      setTimeout(()=>{refresh();if(host.filters().selected)panel.scrollIntoView?.({block:'start'});},0);
    });
    refresh();setInterval(refresh,1000);
  }
  installBreakdown(reader?.host || hostGames);
  const gate=document.querySelector('#gate .gbox');
  if(gate&&!reader){
    const google=document.createElement('button');
    google.className='btn';google.textContent='Continue with Google';
    google.style.cssText='width:100%;min-height:48px;margin-top:12px;color:var(--gold)';
    gate.append(google);
    const msg=document.getElementById('gateerr');
    const owner=document.createElement('details');
    owner.innerHTML='<summary style="cursor:pointer;padding:16px;font:15px system-ui">Owner password</summary>';
    for(const el of [gate.querySelector('p'),document.getElementById('keyin'),document.getElementById('keygo')])owner.append(el);
    gate.append(owner);
    const form=document.createElement('form');
    form.innerHTML='<p>TEAM REPORTS</p><input aria-label="Username" name="username" placeholder="Username" autocapitalize="none" autocomplete="username" required maxlength="60"><input aria-label="Team password" style="margin-top:10px" name="password" type="password" placeholder="Password" required autocomplete="current-password"><button style="background:#c0ff14;box-shadow:none" type="submit">Sign in</button>';
    gate.insertBefore(form,msg);
    msg.setAttribute('role','alert');
    async function teamRpc(fn,body){
      const r=await fetch(RPC+fn,{method:'POST',headers:{apikey:PUB,'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true,cache:'no-store'});
      if(!r.ok)throw Error();
      if(fn==='arcade_team_enter')return r.json();
    }
    form.onsubmit=async e=>{
      e.preventDefault();
      const button=form.querySelector('button');
      if(button.disabled)return;
      button.disabled=google.disabled=true;
      msg.textContent='Checking access…';
      try{
        const ticket=await teamRpc('arcade_team_enter',{p_user:form.elements.username.value.trim(),p_password:form.elements.password.value});
        if(!ticket){msg.textContent='Check your username and password. After six failed attempts, wait 10 minutes.';return;}
        form.reset();
        await showReader(null,3600,ticket);
      }catch{msg.textContent='Could not load reports. Please retry.';}
      finally{button.disabled=google.disabled=false;}
    };
    async function showReader(access_token,expires_in,ticket=null){
          const account={active:true,async call(fn,body){
            if(fn!=='hub_arcade_games'||!account.active)throw Error();
            const r=await fetch(RPC+fn,{method:'POST',headers:{apikey:PUB,...(ticket?{}:{Authorization:'Bearer '+access_token}),'Content-Type':'application/json'},body:JSON.stringify({...body,p_key:ticket})});
            if(!r.ok){if(reader===account&&[401,403].includes(r.status))location.replace('/');throw Error();}
            return r.json();
          }};
          await account.call('hub_arcade_games',{p_days:1,p_device:null});
          if(!document.getElementById('app').hidden)return;
          reader=window.arcadeReader=account;
          hostGames.range(1);
          const app=document.getElementById('app');
          gate.parentElement.hidden=true;app.hidden=false;
          document.getElementById('live').hidden=true;
          document.getElementById('stamp').textContent='Game reports · Read-only';
          document.getElementById('lock').onclick=()=>{account.active=false;if(ticket)teamRpc('arcade_team_leave',{p_ticket:ticket}).catch(()=>{});location.replace('/');};
          setTimeout(()=>location.replace('/'),Math.max(1,expires_in-10)*1000);
          const update=()=>{
            tab='games';controls();
            document.getElementById('tabs').replaceChildren();
            for(const el of document.querySelectorAll('#v-games > :not(#arcade-breakdown)'))el.hidden=true;
          };
          update();
          document.addEventListener('click',event=>{
            const b=event.target.closest('[data-game],[data-clear],[data-dev],[data-d],[data-tab]');
            if(!b)return;
            event.stopImmediatePropagation();
            if(b.dataset.game)game=b.dataset.game===game?null:b.dataset.game;
            if('clear' in b.dataset)game=null;
            if('dev' in b.dataset)device=b.dataset.dev||null;
            if(b.dataset.d)hostGames.range(Number(b.dataset.d));
            update();document.getElementById('arcade-breakdown').scrollIntoView({block:'start'});
          },true);
          window.addEventListener('keydown',e=>{if(/^[1-6]$/.test(e.key))e.stopImmediatePropagation();},true);
    }
    const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
    google.onclick=async()=>{
      try{
        const verifier=encode(crypto.getRandomValues(new Uint8Array(48)));
        sessionStorage.setItem('hub-verifier',verifier);
        const challenge=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
        location.assign('https://bigbangarcade.com/reports.html#start='+challenge);
      }catch{msg.textContent='Allow session storage to sign in.';}
    };
    const code=new URLSearchParams(location.hash.slice(1)).get('report-code');
    if(code){
      history.replaceState(null,'',location.pathname);
      const verifier=sessionStorage.getItem('hub-verifier');
      sessionStorage.removeItem('hub-verifier');
      (async()=>{
        try{
          if(!verifier)throw Error();
          google.disabled=true;msg.textContent='Checking access…';
          const res=await fetch(API.split('/rest/')[0]+'/auth/v1/token?grant_type=pkce',{method:'POST',headers:{apikey:PUB,'Content-Type':'application/json'},body:JSON.stringify({auth_code:code,code_verifier:verifier})});
          if(!res.ok)throw Error();
          const {access_token,expires_in}=await res.json();
          if(!access_token)throw Error();
          await showReader(access_token,expires_in);
        }catch{google.disabled=false;msg.textContent='Access unavailable. Use an approved Google account.';}
      })();
    }
  }
})(
  typeof GAMES==='undefined'||typeof NAME==='undefined'||typeof KIND==='undefined' ? null : {
    list:GAMES,names:NAME,kinds:KIND,range:d=>{days=d;},
    filters:()=>({selected:typeof game==='string'?game:null,dev:typeof device==='string'?device:null})
  }
);
