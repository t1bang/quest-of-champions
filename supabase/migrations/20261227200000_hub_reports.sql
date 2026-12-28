-- Reports for the new Arcade Hub. Adds only: no existing table, function or row is changed.
-- One public door, public.hub_report(key, report, args), and one private function per report. It reads the anonymous
-- events in bba_private.hub_events (random browser ids, no names) and never returns a whole id, only its last four letters.
-- Every game that reports is included by itself; nothing here has to change when a game launches. Safe to run again.

begin;

-- Goals for the month and notes on a day ("posted the golf clip"), shared by everyone who opens the hub.
create table if not exists bba_private.hub_settings (k text primary key check (k in ('goals', 'notes')), v jsonb not null, at timestamptz not null default now());
alter table bba_private.hub_settings enable row level security;
revoke all on bba_private.hub_settings from public, anon, authenticated;

-- Who is asking: 'owner' (the hub password), 'team' (a team sign-in or an approved Google account) or nobody.
-- A team ticket is checked by the function that already accepts it, so there is one rule for tickets, in one place.
create or replace function bba_private.hub_role(p_key text) returns text language plpgsql security definer set search_path = '' as $fn$
begin
  if p_key is not null and exists (select 1 from bba_private.hub_keys k where k.hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')) then return 'owner'; end if;
  if auth.uid() is not null and exists (select 1 from bba_private.hub_readers r where r.uid = auth.uid()) then return 'team'; end if;
  if p_key is null then return null; end if;
  begin perform public.hub_arcade_games(p_key, 0, null); return 'team'; exception when insufficient_privilege then return null; end;
end $fn$;
revoke all on function bba_private.hub_role(text) from public, anon, authenticated;

-- One tidy row per event: which game it belongs to, the Central-time clock, and whether it means someone was playing.
-- act: somebody was playing. GTA380 loads for half a minute after the first tap, so there a visit counts only once the city
--   has opened (its own "ready"). Waiting at the loading screen is neither playing nor time played.
-- secs adds up to the whole arcade's time. gs is the time in that one game: a lobby game's time is already inside the lobby's own.
--   Eight cabinets have no clock of their own, so their time is what the lobby measured while they were open (cabinet_seconds).
-- seen: the game was really opened. Watching its trailer or running out of tokens in the lobby is not a visit to the game.
-- twin: the same person counted a second time. A game on another address gives a browser a new id, so somebody who opens GTA380
--   from the lobby already counts there. They count as the game's player, but not again in the arcade's totals.
-- GTA380 opened from Creator Studio carries the tag live-studio and counts as the LIVE version.
create or replace view bba_private.hub_rows as
select e.id, e.at, e.at at time zone 'America/Chicago' as ct, e.kind, e.vid, e.sid, e.val,
  case when w.waiting then 0 when e.kind <> 'cabinet_seconds' then e.secs when e.game in ('golf', 'bslam', 'midas', 'strays', 'cedar', 'bbvs', 'cacheout', 'nameless') then c.cab else 0 end as secs,
  case when w.waiting then 0 when e.kind <> 'cabinet_seconds' then e.secs else c.cab end as gs, e.device, e.country, nullif(e.browser, '') as browser, nullif(e.input, '') as input, nullif(e.ref, '') as ref, nullif(e.utm, '') as utm, e.build, e.game as raw,
  case when (e.game = 'cruizin' or e.game like 'gta380%') and e.utm like 'live-studio%' then 'live-gta380'
       when e.game like 'gta380%' then 'cruizin'
       when e.game = 'one' then 'live-one-of-one'
       when e.game = 'arcade' and e.kind like 'mini:%' then substr(e.kind, 6)
       when e.game = 'arcade' and e.kind = 'laser_start' then 'lasertag'
       else e.game end as g,
  (not w.waiting and (e.secs > 0 or c.cab > 0 or e.kind in ('play', 'beat', 'attempt', 'basket', 'result', 'round_end', 'hole', 'score', 'match_start') or (e.game = 'arcade' and (e.kind like 'mini:%' or e.kind = 'laser_start')))) as act,
  not (e.kind in ('trailer_click', 'play_click', 'token_stop', 'profile_prompt', 'map_pick', 'shelf_pick')
       or (e.game in ('vendetta', 'guerilla', 'gamerboy', 'cruizin') and (e.kind like 'launch\_%' or e.kind in ('cabinet_seconds', 'left_loading')))) as seen,
  coalesce((e.game in ('vendetta', 'guerilla', 'gamerboy', 'cruizin', 'cedar') or e.game like 'gta380%') and e.ref in ('bigbangarcade.com', 'embedded'), false) as twin
from bba_private.hub_events e
  cross join lateral (select (e.game = 'cruizin' or e.game like 'gta380%') and e.sid not in (select o.sid from bba_private.hub_events o where o.kind = 'ready' and o.game = 'cruizin' and o.sid is not null) as waiting) w
  cross join lateral (select case when e.kind = 'cabinet_seconds' and e.game not in ('quest', 'vendetta', 'guerilla', 'gamerboy', 'blankman', 'cruizin', 'tiny', 'one')
      and e.val >= case when e.game in ('golf', 'bslam', 'midas', 'strays', 'cedar', 'bbvs', 'cacheout') then 15 else 5 end then least(e.val, 7200)::integer else 0 end as cab) c
where e.game <> 'live-stream';
revoke all on bba_private.hub_rows from public, anon, authenticated;

create or replace function bba_private.hub_days(a jsonb, most integer default 90) returns integer language sql immutable set search_path = '' as
$fn$ select greatest(1, least(coalesce(case when a->>'days' ~ '^[0-9]{1,3}$' then (a->>'days')::integer end, 30), most)) $fn$;

-- The main report, for the whole arcade or one game: totals against the period before, the daily line, how far people get,
-- how many return, what they play on, what they do, and how well it runs.
create or replace function bba_private.hub_r_overview(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with p as (select bba_private.hub_days(a) d, now() - make_interval(days => bba_private.hub_days(a)) since, now() - make_interval(days => 2 * bba_private.hub_days(a)) old, nullif(a->>'game', '') one, nullif(a->>'device', '') dev, (now() at time zone 'America/Chicago')::date today),
  e as materialized (select r.g, r.raw, r.kind, r.vid, r.sid, r.at, r.ct, r.secs, r.gs, r.val, r.device, r.country, r.browser, r.input, r.act, r.seen, r.twin and p.one is null as twin, r.at >= p.since cur from bba_private.hub_rows r, p where r.at >= p.old and (p.one is null or r.g = p.one) and (p.dev is null or r.device = p.dev)),
  b as materialized (select g, vid, sid, cur, ct::date d, extract(hour from ct)::int h, bool_or(act) act, sum(secs) s, sum(gs) gs, bool_or(kind = 'ready' or (seen and kind = 'launch_success')) ready, bool_or(seen) seen, bool_or(twin) twin, bool_or(kind like 'load\_failed%' or kind = 'launch_failed') fail, count(*) filter (where kind = 'error') err, max(at) last, max(device) device, max(country) country, max(browser) browser, max(input) input from e group by 1, 2, 3, 4, 5, 6),
  gv as materialized (select g, vid, cur, bool_or(act) act, sum(s) s, sum(gs) gs, count(distinct sid) filter (where act) ses, bool_or(ready) ready, bool_or(seen) seen, bool_or(twin) twin, bool_or(fail) fail, sum(err) err, max(last) last, max(device) device from b group by 1, 2, 3),
  v as materialized (select vid, cur, bool_or(act) act, sum(case when p.one is null then s else gs end) s, sum(ses) ses, bool_or(ready) ready, bool_or(twin) twin, bool_or(seen or act) or p.one is null seen from gv, p group by vid, cur, p.one),
  w as materialized (select vid, max(device) device, max(country) country, max(browser) browser, max(input) input from b where cur and not twin and (act or seen) group by 1),
  dv as materialized (select distinct h.vid, h.ct::date d from bba_private.hub_rows h, p where h.act and h.vid in (select vid from v where cur and act and not twin) and (p.one is null or h.g = p.one)),
  seen as materialized (select vid, min(d) d0, max(d) d1, bool_or(d = m + 1) nxt, bool_or(d = m + 7) wk from (select vid, d, min(d) over (partition by vid) m from dv) q group by 1),
  sp as (select g, percentile_cont(.5) within group (order by val) mid, percentile_cont(.9) within group (order by val) slow from e where cur and kind = 'ready' and val between 1 and 180000 group by 1),
  fp as (select g, round(avg(val)) fps from e where cur and kind = 'beat' and val between 1 and 400 group by 1),
  gm as (select g, count(*) filter (where cur and act) people, count(*) filter (where not cur and act) prev_people, count(*) filter (where cur and (seen or act)) visitors, count(*) filter (where cur and act and gs > 0) timed, round(sum(gs) filter (where cur) / 60.0) minutes, round(sum(gs) filter (where not cur) / 60.0) prev_minutes, coalesce(sum(ses) filter (where cur), 0) sessions, coalesce(sum(err) filter (where cur), 0) errors, max(last) filter (where act) last_at from gv group by 1),
  -- For every game and kind of device: opened it, got in, played, and saw it fail to start.
  gd as (select g, jsonb_agg(jsonb_build_array(device, seen, opened, played, failed) order by seen desc, device) by_device from (select g, coalesce(device, 'unknown') device, count(*) seen, count(*) filter (where ready or act) opened, count(*) filter (where act) played, count(*) filter (where fail and not act) failed from gv where cur and (seen or act) group by 1, 2) x group by 1)
  select jsonb_build_object('now', now(), 'days', (select d from p), 'game', (select one from p), 'device', (select dev from p),
    'totals', (select jsonb_build_object('people', count(*) filter (where cur and act and not twin), 'prev_people', count(*) filter (where not cur and act and not twin), 'visitors', count(*) filter (where cur and seen and not twin), 'prev_visitors', count(*) filter (where not cur and seen and not twin), 'minutes', coalesce(round(sum(s) filter (where cur) / 60.0), 0), 'prev_minutes', coalesce(round(sum(s) filter (where not cur) / 60.0), 0),
        'sessions', coalesce(sum(ses) filter (where cur), 0), 'new_people', (select count(*) from seen, p where d0 >= (p.since at time zone 'America/Chicago')::date), 'people_today', (select count(distinct vid) from b, p where act and not twin and b.d = p.today), 'first_event', (select min(at) from bba_private.hub_events)) from v),
    'days_series', coalesce((select jsonb_agg(x order by x.day) from (select b.d as day, count(distinct vid) filter (where act and not twin) people, count(distinct vid) filter (where not twin and (seen or act or p.one is null)) visitors, round(sum(case when p.one is null then s else gs end) / 60.0) minutes from b, p where cur group by 1) x), '[]'),
    'hours', coalesce((select jsonb_agg(x order by x.hour) from (select h as hour, count(distinct vid) filter (where not twin) people, round(sum(case when p.one is null then s else gs end) / 60.0) minutes from b, p where cur and act group by 1) x), '[]'),
    'funnel', (select jsonb_build_object('visited', count(*), 'ready', count(*) filter (where ready or act), 'played', count(*) filter (where act), 'min1', count(*) filter (where s >= 60), 'min5', count(*) filter (where s >= 300), 'came_back', (select count(*) from seen where d1 > d0)) from v where cur and seen and not twin),
    'retention', (select jsonb_build_object('d1', count(*) filter (where today - d0 > 1 and nxt), 'd1_base', count(*) filter (where today - d0 > 1), 'd7', count(*) filter (where today - d0 > 7 and wk), 'd7_base', count(*) filter (where today - d0 > 7), 'back', count(*) filter (where today > d0 and d1 > d0), 'back_base', count(*) filter (where today > d0)) from seen, p where d0 >= (p.since at time zone 'America/Chicago')::date),
    'games', coalesce((select jsonb_agg(to_jsonb(gm) || jsonb_build_object('game', gm.g, 'load_ms', round(sp.mid), 'load_p90', round(sp.slow), 'fps', fp.fps, 'by_device', gd.by_device) - 'g' order by gm.people desc, gm.visitors desc) from gm left join sp using (g) left join fp using (g) left join gd using (g) where gm.visitors > 0 or gm.prev_people > 0), '[]'),
    'devices', coalesce((select jsonb_agg(x order by x.people desc) from (select coalesce(device, 'unknown') device, count(*) people from w group by 1) x), '[]'),
    'inputs', coalesce((select jsonb_agg(x order by x.people desc) from (select input, count(*) people from w where input is not null group by 1) x), '[]'),
    'countries', coalesce((select jsonb_agg(x order by x.people desc) from (select country, count(*) people from w group by 1 order by 2 desc limit 15) x), '[]'),
    'browsers', coalesce((select jsonb_agg(x order by x.people desc) from (select browser, count(*) people from w where browser is not null group by 1) x), '[]'),
    'stay', (select jsonb_build_object('under1', count(*) filter (where s < 60), 'm1_5', count(*) filter (where s >= 60 and s < 300), 'm5_15', count(*) filter (where s >= 300 and s < 900), 'm15_60', count(*) filter (where s >= 900 and s < 3600), 'h1', count(*) filter (where s >= 3600), 'middle', round(percentile_cont(.5) within group (order by s)), 'average', round(avg(s))) from v where cur and act and not twin),
    'speed', coalesce((select jsonb_agg(x) from (select coalesce(device, 'unknown') device, round(percentile_cont(.5) within group (order by val) filter (where kind = 'ready' and val between 1 and 180000)) mid, round(percentile_cont(.9) within group (order by val) filter (where kind = 'ready' and val between 1 and 180000)) slow, round(avg(val) filter (where kind = 'beat' and val between 1 and 400)) fps from e where cur and kind in ('ready', 'beat') group by 1) x), '[]'),
    'events', coalesce((select jsonb_agg(jsonb_build_array(g, raw, kind, n, people, mean, total, top) order by n desc) from (select g, raw, kind, count(*) n, count(distinct vid) people, round(avg(val), 1) mean, round(sum(val)) total, max(val) top from e where cur and raw <> 'gta380_build' and kind not in ('load', 'play', 'beat', 'pageload', 'ready') and ((select one from p) is not null or kind !~ '^(floor|view|pick|cpu|outcome|arena|area|song|skip|near|talk|punch|mem_|fps|trick):?') group by 1, 2, 3 order by 4 desc limit 700) x), '[]'),
    -- Each version of the game that ran: version, what happened, people, times, the middle value and the total.
    'versions', coalesce((select jsonb_agg(jsonb_build_array(v, what, people, n, mid, total) order by v desc, what) from (select split_part(kind, ':', 1) v, split_part(kind, ':', 2) what, count(distinct vid) people, count(*) n, round((percentile_cont(.5) within group (order by val))::numeric, 1) mid, round(sum(val)) total from e where cur and raw = 'gta380_build' and (select one from p) is not null group by 1, 2) x), '[]'),
    -- And who got in on what: version, device, opened it, got in.
    'versions_on', coalesce((select jsonb_agg(jsonb_build_array(v, device, seen, got) order by v desc, device) from (select split_part(kind, ':', 1) v, coalesce(device, 'unknown') device, count(distinct vid) filter (where kind like '%:visit') seen, count(distinct vid) filter (where kind like '%:ready') got from e where cur and raw = 'gta380_build' and (select one from p) is not null group by 1, 2) x where seen > 0), '[]'))
$fn$;

-- Players, visitors and minutes for every game and both sites, day by day.
create or replace function bba_private.hub_r_trend(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with r as materialized (select ct::date as d, g, vid, sum(secs) s, sum(gs) gs, bool_or(act and g not in ('live-home', 'live-creator-studio')) as act, bool_or(seen or act) as seen, bool_or(twin) as twin
      from bba_private.hub_rows where at >= ((now() at time zone 'America/Chicago')::date - bba_private.hub_days(a, 180) + 1)::timestamp at time zone 'America/Chicago' and (nullif(a->>'device', '') is null or device = a->>'device') group by 1, 2, 3),
  st as materialized (select d, case when g like 'live-%' then 'live' else 'main' end as site, vid, sum(s) s, bool_or(act) act, bool_or(twin) twin from r group by 1, 2, 3)
  select jsonb_build_object(
    'games', coalesce((select jsonb_agg(jsonb_build_array(d, g, p, v, m) order by d, g) from (select d, g, count(*) filter (where act) p, count(*) filter (where seen) v, round(sum(gs) / 60.0) m from r group by 1, 2) x where v > 0), '[]'),
    'sites', coalesce((select jsonb_agg(jsonb_build_array(d, site, p, v, m) order by d, site) from (select d, site, count(*) filter (where act and not twin) p, count(*) filter (where not twin) v, round(sum(s) / 60.0) m from st group by 1, 2) x), '[]'),
    'all', coalesce((select jsonb_agg(jsonb_build_array(d, p, v, m) order by d) from (select d, count(*) filter (where act and not twin) p, count(*) filter (where not twin) v, round(sum(s) / 60.0) m from (select d, vid, sum(s) s, bool_or(act) act, bool_or(twin) twin from st group by 1, 2) y group by 1) x), '[]'))
$fn$;

-- One day (or an average day) in quarter hours: how many people were at each game. Drives the replay.
create or replace function bba_private.hub_r_replay(a jsonb) returns jsonb language plpgsql stable set search_path = '' as $fn$
declare today date := (now() at time zone 'America/Chicago')::date; d0 date; d1 date;
begin
  if a->>'day' ~ '^\d{4}-\d{2}-\d{2}$' then d0 := (a->>'day')::date; d1 := d0; else d1 := today; d0 := today - bba_private.hub_days(a) + 1; end if;
  return (with r as (select ct::date d, (extract(hour from ct) * 4 + floor(extract(minute from ct) / 15))::int b, g, vid, twin from bba_private.hub_rows
      where at >= d0::timestamp at time zone 'America/Chicago' and at < (d1 + 1)::timestamp at time zone 'America/Chicago' and act and g not in ('arcade', 'live-home', 'live-creator-studio')
        and (nullif(a->>'device', '') is null or device = a->>'device')),
    k as (select greatest(1, count(distinct d)) n from r)
    select jsonb_build_object('from', d0, 'to', d1, 'days', (select n from k),
      'games', coalesce((select jsonb_agg(jsonb_build_array(b, g, v) order by b, g) from (select b, g, round(sum(c)::numeric / (select n from k), 2) v from (select d, b, g, count(distinct vid) c from r group by 1, 2, 3) q group by 1, 2) x), '[]'),
      'all', coalesce((select jsonb_agg(jsonb_build_array(b, v) order by b) from (select b, round(sum(c)::numeric / (select n from k), 2) v from (select d, b, count(distinct vid) c from r where not twin group by 1, 2) q group by 1) x), '[]')));
end $fn$;

-- The usual week: people playing by weekday (0 = Sunday) and hour.
create or replace function bba_private.hub_r_week(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with r as (select ct::date d, extract(hour from ct)::int h, vid from bba_private.hub_rows where at > now() - make_interval(days => bba_private.hub_days(a)) and act
      and (nullif(a->>'device', '') is null or device = a->>'device') and case when nullif(a->>'game', '') is null then not twin else g = a->>'game' end and (nullif(a->>'site', '') is null or (g like 'live-%') = (a->>'site' = 'live'))),
  c as (select extract(dow from d)::int w, count(distinct d) n from r group by 1)
  select coalesce(jsonb_agg(jsonb_build_array(w, h, round(v::numeric / n, 2)) order by w, h), '[]') from (select extract(dow from d)::int w, h, count(distinct (d, vid)) v from r group by 1, 2) x join c using (w)
$fn$;

-- Which game people play next, first and last in a visit. A visit ends after 45 quiet minutes.
create or replace function bba_private.hub_r_flow(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with r as (select vid, g, at, id from bba_private.hub_rows where at > now() - make_interval(days => bba_private.hub_days(a)) and not twin and (act or (kind = 'cabinet_seconds' and val >= case when g = 'cruizin' then 40 else 15 end)) and g not in ('arcade', 'live-home', 'live-creator-studio')
      and (nullif(a->>'device', '') is null or device = a->>'device')),
  o as (select vid, g, at, lag(g) over w pg, lag(at) over w pa, lead(at) over w na from r window w as (partition by vid order by at, id)),
  t as (select *, pa is null or at - pa > interval '45 minutes' as first, na is null or na - at > interval '45 minutes' as last from o)
  select jsonb_build_object(
    'next', coalesce((select jsonb_agg(jsonb_build_array(pg, g, n) order by n desc) from (select pg, g, count(distinct vid) n from t where not first and pg <> g group by 1, 2 order by 3 desc limit 160) x), '[]'),
    'first', coalesce((select jsonb_agg(jsonb_build_array(g, n) order by n desc) from (select g, count(distinct vid) n from t where first group by 1) x), '[]'),
    'last', coalesce((select jsonb_agg(jsonb_build_array(g, n) order by n desc) from (select g, count(distinct vid) n from t where last group by 1) x), '[]'))
$fn$;

-- People grouped by the week they first played, and how many played again in each week after.
create or replace function bba_private.hub_r_cohorts(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with r as (select vid, date_trunc('week', ct)::date w from bba_private.hub_rows where act and case when nullif(a->>'game', '') is null then not twin else g = a->>'game' end and (nullif(a->>'site', '') is null or (g like 'live-%') = (a->>'site' = 'live')) group by 1, 2),
  f as (select vid, min(w) c from r group by 1)
  select coalesce(jsonb_agg(jsonb_build_array(c, k, n) order by c, k), '[]') from (select c, (w - c) / 7 k, count(*) n from f join r using (vid) where c > (now() at time zone 'America/Chicago')::date - 7 * 11 group by 1, 2) x
$fn$;

-- Where people come from (or, with a game, where that game's players come from) and how good each place is: visitors, players,
-- minutes, came back on another day, favourite game. Moving between our own sites, or coming back from a sign-in page, is not a source.
create or replace function bba_private.hub_r_sources(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with r as (select vid, at, ct::date d, g, case when nullif(a->>'game', '') is null then secs else gs end secs, act, case when utm is not null and utm not like 'live-studio%' then 'link ' || utm when twin then 'lobby'
        when ref is null or ref ~ '(^|\.)(bigbangarcade\.com|gta380\.com|chucksi\.com|t1bang\.com|vercel\.app)$' or ref ~ '^(embedded$|big-bang-arcade|accounts\.google\.|appleid\.apple\.com|localhost)' then 'direct' else ref end src
      from bba_private.hub_rows where at > now() - make_interval(days => bba_private.hub_days(a)) and (nullif(a->>'device', '') is null or device = a->>'device') and case when nullif(a->>'game', '') is null then not twin else g <> a->>'game' or seen or act end),
  p as (select vid, bool_or(act) pl, sum(secs) s, count(distinct d) filter (where act) days, mode() within group (order by g) filter (where act and g <> 'arcade') top from r where nullif(a->>'game', '') is null or g = a->>'game' group by 1),
  f as (select distinct on (vid) vid, src, d d0 from r where nullif(a->>'game', '') is null or vid in (select vid from p) order by vid, (src = 'direct'), at)
  select jsonb_build_object(
    'list', coalesce((select jsonb_agg(x order by x.visitors desc, x.src) from (select src, count(*) visitors, count(*) filter (where pl) players, round(sum(s) / 60.0) minutes, count(*) filter (where days > 1) back, mode() within group (order by top) top, min(d0) first_day, max(d0) last_day from f join p using (vid) group by 1 order by 2 desc limit 30) x), '[]'),
    'days', coalesce((select jsonb_agg(jsonb_build_array(src, d0, n) order by src, d0) from (select src, d0, count(*) n from f where src in (select src from f group by 1 order by count(*) desc limit 8) group by 1, 2) x), '[]'))
$fn$;

-- What each game has really sent lately, so a game that goes quiet is noticed. rows: game, signal, times, times in the last day,
-- the last one, how many visits had it, and how many visits have come since without it. visits: every game's visits by day.
-- A visit here is one browser on one day, because the lobby and the game it opens each keep their own count of a visit.
create or replace function bba_private.hub_r_signals(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with r as materialized (select g, vid, at, ct::date d, case
        when gs > 0 then 'time' when kind in ('load', 'launch_success', 'opened') or (raw = 'arcade' and g <> 'arcade') then 'visit' when kind in ('play', 'attempt', 'match_start') then 'start'
        when kind in ('pageload', 'ready') and val is not null then 'load' when kind = 'error' then 'error'
        when kind in ('result', 'score', 'round_end', 'level', 'level_complete', 'game_over', 'victory', 'wins', 'hole', 'made', 'basket', 'fatality', 'course_done', 'match_won', 'match_lost', 'sprint_finish') or kind ~ '^(level_done|mission_done|mission_lost|outcome|wanted|area):' then 'result' end s,
      kind = 'beat' and val between 1 and 400 fps from bba_private.hub_rows where at > now() - interval '14 days' and (seen or act)),
  v as materialized (select g, vid, d, min(at) start from r group by 1, 2, 3),
  k as (select g, s, sum(n) n, sum(n1) n1, max(last) last, count(*) had from (select g, s, vid, d, count(*) n, count(*) filter (where at > now() - interval '24 hours') n1, max(at) last from (select g, s, vid, d, at from r where s is not null union all select g, 'fps', vid, d, at from r where fps) x group by 1, 2, 3, 4) y group by 1, 2)
  select jsonb_build_object('since', now() - interval '14 days',
    'rows', coalesce((select jsonb_agg(jsonb_build_array(g, s, n, n1, last, had, (select count(*) from v where v.g = k.g and v.start > k.last)) order by g, s) from k), '[]'),
    'visits', coalesce((select jsonb_agg(jsonb_build_array(g, d, n) order by g, d) from (select g, d, count(*) n from v group by 1, 2) x), '[]'),
    'busiest', (select max(n) from (select count(*) n from bba_private.hub_events where at > now() - interval '14 days' group by vid, date_trunc('hour', at)) x))
$fn$;

-- The arcade's best days, longest visits and lifetime totals.
create or replace function bba_private.hub_r_records(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with r as materialized (select ct::date d, g, vid, sum(secs) s, min(at) first, max(country) c, bool_or(twin) twin from bba_private.hub_rows where act group by 1, 2, 3),
  one as materialized (select d, vid, sum(s) s, count(*) filter (where g <> 'arcade') gs, bool_or(twin) twin from r group by 1, 2),
  days as (select d, count(*) filter (where not twin) p, round(sum(s) / 60.0) m from one group by 1),
  slot as (select b, count(*) n from (select distinct date_bin('15 minutes', at, timestamptz '2026-01-01') b, vid from bba_private.hub_rows where act and not twin and at > now() - interval '120 days') q group by 1 order by 2 desc, 1 desc limit 1)
  select jsonb_build_object('since', (select min(first) from r), 'players', (select count(distinct vid) from one where not twin), 'minutes', (select sum(m) from days), 'countries', (select count(distinct c) from r where c ~ '^[A-Z]{2}$'),
    'day', (select jsonb_build_array(d, p) from days order by p desc, d desc limit 1), 'day_minutes', (select jsonb_build_array(d, m) from days order by m desc, d desc limit 1),
    'busiest', (select jsonb_build_array(b, n) from slot), 'longest', (select jsonb_build_array(d, s) from one order by s desc limit 1), 'most_games', (select jsonb_build_array(d, gs) from one order by gs desc, d desc limit 1),
    'games', coalesce((select jsonb_agg(jsonb_build_array(g, d, n)) from (select distinct on (g) g, d, n from (select g, d, count(*) n from r group by 1, 2) q order by g, n desc, d desc) x), '[]'))
$fn$;

-- Each LIVE: length, viewers, likes, follows, shares, gifts and coins. Hosts are a one-way code, never a username.
create or replace function bba_private.hub_r_live(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with e as (select *, coalesce(build, '?') slug, case when kind like 'gift:%' then 'gift' else kind end k from bba_private.hub_events where game = 'live-stream' and at > now() - make_interval(days => 2 * bba_private.hub_days(a))),
  s as (select sid, vid, mode() within group (order by slug) slug, min(at) - interval '2 minutes' start, max(at) stop, round(sum(val) filter (where k = 'on') / 60.0) mins, coalesce(sum(val) filter (where k = 'joins'), 0) joins, coalesce(sum(val) filter (where k = 'comments'), 0) comments,
      coalesce(sum(val) filter (where k = 'likes'), 0) likes, coalesce(sum(val) filter (where k = 'follows'), 0) follows, coalesce(sum(val) filter (where k = 'shares'), 0) shares, coalesce(sum(val) filter (where k = 'gifts'), 0) gifts, coalesce(sum(val) filter (where k = 'coins'), 0) coins, coalesce(max(val) filter (where k = 'peak'), 0) peak from e group by 1, 2),
  cur as (select * from s where start > now() - make_interval(days => bba_private.hub_days(a))), old as (select * from s where start <= now() - make_interval(days => bba_private.hub_days(a))),
  st as (select kind, count(distinct vid) n from bba_private.hub_events where game = 'live-creator-studio' and at > now() - make_interval(days => bba_private.hub_days(a)) group by 1)
  select jsonb_build_object(
    'totals', (select to_jsonb(x) from (select count(*) streams, count(distinct vid) hosts, coalesce(sum(mins), 0) mins, coalesce(sum(joins), 0) joins, coalesce(sum(comments), 0) comments, coalesce(sum(likes), 0) likes, coalesce(sum(follows), 0) follows, coalesce(sum(shares), 0) shares, coalesce(sum(gifts), 0) gifts, coalesce(sum(coins), 0) coins, coalesce(max(peak), 0) peak from cur) x),
    'before', (select to_jsonb(x) from (select count(*) streams, count(distinct vid) hosts, coalesce(sum(mins), 0) mins, coalesce(sum(coins), 0) coins, coalesce(sum(follows), 0) follows from old) x),
    'games', coalesce((select jsonb_agg(x order by x.mins desc) from (select slug, count(*) streams, count(distinct vid) hosts, sum(mins) mins, sum(joins) joins, sum(likes) likes, sum(follows) follows, sum(gifts) gifts, sum(coins) coins from cur group by 1) x), '[]'),
    'streams', coalesce((select jsonb_agg(x) from (select right(vid, 4) host, slug, start, stop > now() - interval '5 minutes' on_air, mins, joins, comments, likes, follows, shares, gifts, coins, peak from cur order by start desc limit 40) x), '[]'),
    'hosts', coalesce((select jsonb_agg(x) from (select right(vid, 4) host, count(*) streams, sum(mins) mins, sum(coins) coins, sum(follows) follows, max(start) last from cur group by vid order by sum(mins) desc limit 20) x), '[]'),
    'gifts', coalesce((select jsonb_agg(jsonb_build_array(name, n) order by n desc) from (select substr(kind, 6) name, sum(val) n from e where k = 'gift' and at > now() - make_interval(days => bba_private.hub_days(a)) group by 1 order by 2 desc limit 15) x), '[]'),
    'studio', coalesce((select jsonb_object_agg(kind, n) from st), '{}'))
$fn$;

-- Right now: how many people are at each game, and the last hour minute by minute.
create or replace function bba_private.hub_r_now(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with r as (select g, vid, at from bba_private.hub_rows where at > now() - interval '60 minutes' and act and g not in ('live-home', 'live-creator-studio')), n as (select distinct g, vid from r where at > now() - interval '3 minutes')
  select jsonb_build_object('at', now(), 'all', (select count(distinct vid) from n), 'games', coalesce((select jsonb_agg(jsonb_build_array(g, c) order by c desc) from (select g, count(*) c from n group by 1) x), '[]'),
    'minutes', coalesce((select jsonb_agg(jsonb_build_array(m, c) order by m) from (select floor(extract(epoch from now() - at) / 60)::int m, count(distinct vid) c from r group by 1) x), '[]'))
$fn$;
-- The latest moments, newest first. Owner only.
create or replace function bba_private.hub_r_feed(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  select coalesce(jsonb_agg(x), '[]') from (select id, at, g, kind, val, device, country, right(vid, 4) who from bba_private.hub_rows where at > now() - interval '2 days' and (nullif(a->>'game', '') is null or g = a->>'game')
    and raw not in ('gta380_build', 'gta380_health', 'gta380_title', 'gta380_money', 'gta380_cars') and kind !~ '^(beat|pageload|ready|floor:|launch_|cabinet_seconds|play_click|trip_|top_mph|crashes|near:|mem_|fps:|view:|cpu:|arena:|mode:|fight_(rounds|damage)|raid_|host:|title[:_]|free_roam|profile_prompt|vehicle:|account_nudge$|song:|skip:|radio_off|ride_s:|cash|casino_rounds|hub_check|map_open|waypoint|bag$|landed$|bails|best_combo)' order by id desc limit 140) x
$fn$;

-- Visits told as a story: when, from where, on what, which games in order and for how long. Owner only.
create or replace function bba_private.hub_r_visits(a jsonb) returns jsonb language sql stable set search_path = '' as $fn$
  with r as (select id, at, kind, vid, val, device, country, utm, ref, g, act, seen, k.away + secs as secs, k.away + gs as gs from bba_private.hub_rows
      cross join lateral (select case when kind = 'cabinet_seconds' and gs = 0 and raw in ('vendetta', 'guerilla', 'gamerboy', 'cruizin') and val >= case when raw = 'cruizin' then 40 else 15 end then least(val, 7200)::integer else 0 end as away) k
      where at > now() - make_interval(days => least(bba_private.hub_days(a), 7)) and g <> 'live-creator-studio' and (nullif(a->>'device', '') is null or device = a->>'device') and case when nullif(a->>'game', '') is null then not twin else g <> a->>'game' or seen or act end),
  o as (select *, case when at - lag(at) over (partition by vid order by at, id) < interval '30 minutes' then 0 else 1 end st from r), v as materialized (select *, sum(st) over (partition by vid order by at, id) n from o),
  h as (select vid, n, min(at) start, max(at) stop, sum(secs) secs, max(device) device, max(country) country, (array_agg(utm order by at) filter (where utm is not null and utm not like 'live-studio%'))[1] utm, (array_agg(ref order by at) filter (where ref is not null and ref <> 'embedded'))[1] ref, bool_or(act) played, bool_or(kind = 'error') error
      from v group by 1, 2 having (nullif(a->>'game', '') is null or bool_or(act and g = a->>'game')) and (a->>'played' is distinct from 'true' or bool_or(act)) order by min(at) desc limit 40),
  mine as materialized (select v.* from v join h using (vid, n)),
  gs as (select vid, n, jsonb_agg(jsonb_build_array(g, s) order by first) games from (select vid, n, g, sum(gs) s, min(at) first from mine where act or gs > 0 or kind = 'load' group by 1, 2, 3) q group by 1, 2),
  ms as (select vid, n, jsonb_agg(jsonb_build_array(g, kind, m, c) order by c desc, kind) filter (where k <= 6) moments from (select *, row_number() over (partition by vid, n order by c desc, kind) k from (select vid, n, g, kind, max(val) m, count(*) c from mine
      where kind ~ '^(score|result|wins|victory|fatality|level_done|level_complete|mission_done|course_done|hole|signin|prize|quest_done|boss_ko|loot|versus_win|casino_win|busted|escaped|wanted|error)' group by 1, 2, 3, 4) q) q2 group by 1, 2)
  select coalesce(jsonb_agg(jsonb_build_object('who', right(h.vid, 4), 'start', start, 'stop', stop, 'secs', secs, 'device', device, 'country', country, 'utm', utm, 'ref', ref, 'played', played, 'error', error,
    'new', not exists (select 1 from bba_private.hub_events p where p.vid = h.vid and p.at < h.start - interval '1 minute'), 'games', coalesce(gs.games, '[]'), 'moments', coalesce(ms.moments, '[]')) order by start desc), '[]') from h left join gs using (vid, n) left join ms using (vid, n)
$fn$;

-- ---------- the one door ----------
create or replace function public.hub_report(p_key text, p_report text, p_args jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path = '' as $fn$
declare who text := bba_private.hub_role(p_key); a jsonb := coalesce(p_args, '{}'::jsonb);
begin
  if who is null then raise exception 'not allowed' using errcode = '42501'; end if;
  if jsonb_typeof(a) <> 'object' or octet_length(a::text) > 20000 then raise exception 'Bad request' using errcode = '22023'; end if;
  case p_report
    when 'hello' then return jsonb_build_object('role', who, 'version', 1);
    when 'overview' then return bba_private.hub_r_overview(a); when 'now' then return bba_private.hub_r_now(a); when 'trend' then return bba_private.hub_r_trend(a); when 'replay' then return bba_private.hub_r_replay(a); when 'week' then return bba_private.hub_r_week(a);
    when 'flow' then return bba_private.hub_r_flow(a); when 'cohorts' then return bba_private.hub_r_cohorts(a); when 'sources' then return bba_private.hub_r_sources(a);
    when 'signals' then return bba_private.hub_r_signals(a); when 'records' then return bba_private.hub_r_records(a); when 'live' then return bba_private.hub_r_live(a);
    when 'settings' then return coalesce((select jsonb_object_agg(k, v) from bba_private.hub_settings), '{}'::jsonb);
    else null;
  end case;
  if who <> 'owner' then raise exception 'not allowed' using errcode = '42501'; end if;
  case p_report
    when 'feed' then return bba_private.hub_r_feed(a); when 'visits' then return bba_private.hub_r_visits(a);
    when 'save' then
      if a->>'k' not in ('goals', 'notes') or a->'v' is null or jsonb_typeof(a->'v') not in ('object', 'array') then raise exception 'Bad request' using errcode = '22023'; end if;
      insert into bba_private.hub_settings(k, v) values (a->>'k', a->'v') on conflict (k) do update set v = excluded.v, at = now();
      return jsonb_build_object('ok', true);
    else raise exception 'Unknown report' using errcode = '22023';
  end case;
end $fn$;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace where n.nspname = 'bba_private' and (p.proname like 'hub\_r\_%' or p.proname = 'hub_days') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
revoke all on function public.hub_report(text, text, jsonb) from public;
grant execute on function public.hub_report(text, text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';

commit;
