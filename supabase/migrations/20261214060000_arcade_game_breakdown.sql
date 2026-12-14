-- Aggregate only. Reuse the hub gate and never return browser IDs, handles or event payloads.
create or replace function public.hub_arcade_games(p_key text, p_days integer default 30, p_device text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  output jsonb;
  since timestamptz := now() - make_interval(days => greatest(1,least(coalesce(p_days,30),90)));
begin
  if p_key is null or not exists (select 1 from bba_private.hub_keys k where k.hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  with events as (
    select
      case when game <> 'arcade' then game
           when kind='laser_start' then 'lasertag'
           else split_part(kind,':',2) end as title,
      case when game <> 'arcade' then kind
           when kind like 'view:%' then 'preview'
           else 'opened' end as action,
      vid, case when game <> 'arcade' and val between 0 and 10000000 then val end as n
    from bba_private.hub_events
    where at >= since and (nullif(p_device,'') is null or device = p_device)
      and (game <> 'arcade' or kind ~ '^(view|mini|open):[a-z0-9_]+$' or kind='laser_start')
  ), totals as (
    select title as game, action as kind, count(*) as total, count(distinct vid) as people,
           round(avg(n),1) as avg_val, max(n) as best, sum(n) as sum_val
    from events
    where title in ('cruizin','quest','vendetta','guerilla','gamerboy','blankman','tiny',
      'golf','midas','strays','cedar','bslam','nameless','bowling','pool','hockey','roller','claw',
      'darts','lasertag','shootem','beats','guitar','keys88','kit','vocals','wax','steps','bot','pilot','peg')
    and action in ('opened','preview','play','level','level_start','level_complete','game_over','victory',
      'score','result','round_end','match_start','match_won','fatality','ready','rally','pocketed',
      'wins','strike_frames','made','shots','best_streak','attempt','basket','hole','swing_camera',
      'tags','chain','relay_score','classic_result','mode:duel','mode:solo','mode:rack','mode:classic',
      'mode:spotlight','mode:relay','mode:bots','mode:friends','mode:arcade','mode:chill','mode:pro',
      'mode:practice','mode:daily','mode:local','mode:online')
    group by title,action
  )
  select coalesce(jsonb_agg(to_jsonb(t) order by game,kind),'[]'::jsonb) into output from totals t;
  return output;
end $$;
revoke all on function public.hub_arcade_games(text,integer,text) from public;
grant execute on function public.hub_arcade_games(text,integer,text) to anon,authenticated;
