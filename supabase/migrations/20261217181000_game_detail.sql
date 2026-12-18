-- Read access only to the aggregate games RPC. Provision authorized accounts separately.
create table if not exists bba_private.hub_readers(uid uuid primary key references auth.users(id) on delete cascade);
alter table bba_private.hub_readers enable row level security;
revoke all on bba_private.hub_readers from public, anon, authenticated;
-- Extend the existing owner-gated aggregate RPC. Never return visitor/session identifiers.
create or replace function public.hub_arcade_games(p_key text, p_days integer default 30, p_device text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  output jsonb;
  since timestamptz := now() - make_interval(days => greatest(1,least(coalesce(p_days,30),90)));
begin
  if not exists (select 1 from bba_private.hub_readers r where r.uid=auth.uid()) and (p_key is null or not exists (select 1 from bba_private.hub_keys k where k.hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex'))) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  with mapped as (
    select case when game in ('gta380','gta380_street','gta380_title','gta380_money','gta380_tricks') then 'cruizin' when game <> 'arcade' then game when kind='laser_start' then 'lasertag' else split_part(kind,':',2) end as title,
      case when game <> 'arcade' then kind when kind like 'view:%' then 'preview' else 'opened' end as action,
      vid, sid, at, device, secs,
      case when game <> 'arcade' and val between 0 and 10000000 then val end as n
    from bba_private.hub_events
    where at >= since and (nullif(p_device,'') is null or device = p_device)
      and (game <> 'arcade' or kind ~ '^(view|mini|open):[a-z0-9_]+$' or kind='laser_start')
  ), events as (
    select * from mapped
    where title in ('cruizin','quest','vendetta','guerilla','gamerboy','blankman','tiny',
      'golf','midas','strays','cedar','bslam','bbvs','cacheout','nameless','bowling','pool','hockey','roller','claw',
      'darts','lasertag','shootem','beats','guitar','keys88','kit','vocals','wax','steps','bot','pilot','peg')
    and (action in ('opened','preview','play','level','level_start','level_complete','game_over','victory',
      'score','result','round_end','match_start','match_won','fatality','ready','rally','pocketed',
      'wins','strike_frames','made','shots','best_streak','attempt','basket','hole','swing_camera',
      'tags','chain','relay_score','classic_result','mode:duel','mode:solo','mode:rack','mode:classic',
      'mode:spotlight','mode:relay','mode:bots','mode:friends','mode:arcade','mode:chill','mode:pro',
      'mode:practice','mode:daily','mode:local','mode:online',
      'launch_attempt','launch_success','launch_ready','launch_failed','launch_cancelled','launch_blocked','cabinet_seconds','beat','error',
      'play_click','profile_prompt','token_stop','left_loading','load_timeout','map_pick','shelf_pick','trailer_click','raid_kos','raid_bosses','raid_chain','fight_damage','fight_rounds',
      'course_start','course_done','assist','match_lost','fatal_finish','death','mode:one_player',
      'trip_s','trip_m','crashes','top_mph','busted','escaped','carjack','fish','fight_won','sprint_finish','vr_enter','gl_lost','free_roam','casino_rounds')
      or (title='bbvs' and (action ~ '^(pick|cpu|outcome):(tone|windsay|dachaman|streetguy|saan|unclu|jory|uncridikolous|tufflaun|tonyt|ikemidas|zaya|jlimm|aelo|rich|loukane|jkilla|roro|mills|jbooth|baetresy|amtrak|bigd|klazik|silence|aliciamonee|neil|malachi|tevin|royce|skinny|ember|djbryan|nate|chapis|chichi|bfields|djcommando|beezy|ti|jay)$' or action ~ '^arena:[0-5]$'))
      or action ~ '^(mission_start|mission_done|mission_lost|level_start|level_done|wanted):[0-9]{1,3}$'
      or action ~ '^gear:(nunchucks|plunger|fists)$'
      or (title='cruizin' and action ~ '^(area|ride|vehicle|title|casino|earn|spend|left_loading):[a-z0-9_-]{1,28}$'))
  ), opens as (
    select title,vid,sid,at,lead(title) over(partition by vid,sid order by at,title) as next_title
    from events where action='opened'
  ), paths as (
    select title,count(*) filter(where next_title<>title) as switches,
      count(*) filter(where next_title=title) as reopens
    from opens group by title
  ), first_play as (
    -- First recorded start per game across stored history. Device selects the cohort entry.
    select distinct on (h.game,h.vid) h.game as title,h.vid,h.at,h.device,
      (h.at at time zone 'America/Chicago')::date as day0
    from bba_private.hub_events h
    join (select distinct title,vid from events where action='play') e on h.game=e.title and h.vid=e.vid
    where h.kind='play' order by h.game,h.vid,h.at
  ), eligible as (
    select f.title,f.vid, (now() at time zone 'America/Chicago')::date-f.day0 as age,
      bool_or((e.at at time zone 'America/Chicago')::date-f.day0=1) as d1,
      bool_or((e.at at time zone 'America/Chicago')::date-f.day0=7) as d7,
      bool_or((e.at at time zone 'America/Chicago')::date-f.day0=30) as d30
    from first_play f join events e on e.title=f.title and e.vid=f.vid and e.action='play'
    where f.at>=since and (nullif(p_device,'') is null or f.device=p_device)
    group by f.title,f.vid,f.day0
  ), retention as (
    select title,count(*) as entrants,
      count(*) filter(where age>1) as base1,count(*) filter(where age>1 and d1) as back1,
      count(*) filter(where age>7) as base7,count(*) filter(where age>7 and d7) as back7,
      count(*) filter(where age>30) as base30,count(*) filter(where age>30 and d30) as back30
    from eligible group by title
  ), devices as (
    select title,action, count(*) filter(where device='phone') phones,count(*) filter(where device='desktop') desktops,
      count(*) filter(where device='tablet') tablets,count(*) filter(where device='headset') headsets
    from events where action in ('play','opened','attempt','result') group by title,action
  ), by_browser as (
    select title,action,vid,count(*) as events,count(distinct (at at time zone 'America/Chicago')::date) as days,
      bool_or(device in ('phone','tablet')) as mobile, bool_or(device in ('desktop','phone','tablet','headset')) as known_device
    from events group by title,action,vid
  ), people as (
    select title,action,count(*) as people,count(*) filter(where events>=2) as repeat_people,
      count(*) filter(where days>=2) as returning_people,count(*) filter(where mobile) as mobile_people,
      count(*) filter(where known_device) as device_people
    from by_browser group by title,action
  ), totals as (
    select title as game, action as kind, count(*) as total,
      round(avg(n),1) as avg_val, max(n) as best, sum(n) as sum_val, sum(secs) as tracked_secs,
      count(n) as numeric_count
    from events group by title,action
  ), previews as (
    -- Match visits rather than dividing unmatched event totals. An open must follow a preview in the same visit.
    select title,vid,sid,min(at) filter(where action='preview') as first_preview,
      max(at) filter(where action='opened') as last_open
    from events where action in ('preview','opened') group by title,vid,sid
  ), conversion as (
    select title, count(*) filter(where first_preview is not null) as preview_visits,
      count(*) filter(where first_preview is not null and last_open>=first_preview) as converted_visits
    from previews group by title
  )
  select coalesce(jsonb_agg(to_jsonb(t) || jsonb_build_object(
    'devices',to_jsonb(dv)-'title'-'action', 'retention',case when t.kind='play' then to_jsonb(r)-'title' end,
    'paths',case when t.kind='opened' then to_jsonb(o)-'title' end,
    'people',p.people,'repeat_people',p.repeat_people,
    'returning_people',p.returning_people,'mobile_people',p.mobile_people,'device_people',p.device_people,
    'preview_visits',case when t.kind='preview' then c.preview_visits end,
    'converted_visits',case when t.kind='preview' then c.converted_visits end) order by t.game,t.kind),'[]'::jsonb)
  into output from totals t join people p on p.title=t.game and p.action=t.kind left join conversion c on c.title=t.game
    left join devices dv on dv.title=t.game and dv.action=t.kind left join retention r on r.title=t.game left join paths o on o.title=t.game;
  return output;
end $$;
revoke all on function public.hub_arcade_games(text,integer,text) from public;
grant execute on function public.hub_arcade_games(text,integer,text) to anon,authenticated;
notify pgrst, 'reload schema';
