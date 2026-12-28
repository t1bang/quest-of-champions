-- The rules behind the hub's numbers, run against the real report functions with a few made-up visits.
-- Everything happens in one transaction that is rolled back, so nothing is kept. It compares each report before and after.
begin;
create function pg_temp.ev(ago interval, g text, k text, v text, s text, secs int default 0, val numeric default null, dev text default 'phone', ref text default '', utm text default '') returns void language sql as
$$ insert into bba_private.hub_events(at, game, kind, vid, sid, secs, val, device, ref, utm, input, browser, country) values (now() - ago, g, k, v, s, secs, val, dev, ref, utm, '', 'Safari', 'US') $$;
create function pg_temp.total(r jsonb, k text) returns int language sql as $$ select coalesce((r->'totals'->>k)::int, 0) $$;
create function pg_temp.of(r jsonb, g text, k text) returns int language sql as $$ select coalesce((select (x->>k)::int from jsonb_array_elements(r->'games') x where x->>'game' = g), 0) $$;
create function pg_temp.source(r jsonb, src text) returns int language sql as $$ select coalesce((select (x->>'visitors')::int from jsonb_array_elements(r->'list') x where x->>'src' = src), 0) $$;
create function pg_temp.same(what text, a anyelement, b anyelement) returns void language plpgsql as $$ begin if a is distinct from b then raise exception '%: got %, expected %', what, a, b; end if; end $$;

-- How things stood before, kept for this transaction only.
do $$ begin
  perform set_config('hubcheck.o', bba_private.hub_r_overview('{"days":7}')::text, true), set_config('hubcheck.s', bba_private.hub_r_sources('{"days":7}')::text, true), set_config('hubcheck.gta', bba_private.hub_r_overview('{"days":7,"game":"cruizin"}')::text, true);
  -- A phone taps GTA380, waits half a minute at the loading screen and gives up. A second one sees it fail.
  perform pg_temp.ev('50 min', 'cruizin', 'load', 'hubcheck-phone-0001', 'hubcheck-s1'); perform pg_temp.ev('49 min', 'cruizin', 'play', 'hubcheck-phone-0001', 'hubcheck-s1'); perform pg_temp.ev('48 min', 'cruizin', 'beat', 'hubcheck-phone-0001', 'hubcheck-s1', 30, 40);
  perform pg_temp.ev('50 min', 'cruizin', 'load', 'hubcheck-phone-0002', 'hubcheck-s2'); perform pg_temp.ev('49 min', 'cruizin', 'play', 'hubcheck-phone-0002', 'hubcheck-s2'); perform pg_temp.ev('48 min', 'gta380', 'load_failed', 'hubcheck-phone-0002', 'hubcheck-s2');
  -- A computer gets in and drives for two minutes, coming from Facebook.
  perform pg_temp.ev('50 min', 'cruizin', 'load', 'hubcheck-desk-00001', 'hubcheck-s3', dev => 'desktop', ref => 'm.facebook.com'); perform pg_temp.ev('49 min', 'cruizin', 'play', 'hubcheck-desk-00001', 'hubcheck-s3', dev => 'desktop', ref => 'm.facebook.com');
  perform pg_temp.ev('49 min', 'cruizin', 'ready', 'hubcheck-desk-00001', 'hubcheck-s3', 0, 36000, 'desktop', 'm.facebook.com'); for i in 1..4 loop perform pg_temp.ev(make_interval(mins => 49 - i), 'cruizin', 'beat', 'hubcheck-desk-00001', 'hubcheck-s3', 30, 50, 'desktop', 'm.facebook.com'); end loop;
  -- Somebody walks into the lobby and opens T1 Versus, which gives the same browser a second id.
  perform pg_temp.ev('40 min', 'arcade', 'load', 'hubcheck-lobby-0001', 'hubcheck-s4'); perform pg_temp.ev('40 min', 'arcade', 'play', 'hubcheck-lobby-0001', 'hubcheck-s4');
  perform pg_temp.ev('39 min', 'vendetta', 'launch_attempt', 'hubcheck-lobby-0001', 'hubcheck-s4'); perform pg_temp.ev('39 min', 'vendetta', 'launch_success', 'hubcheck-lobby-0001', 'hubcheck-s4'); perform pg_temp.ev('35 min', 'vendetta', 'cabinet_seconds', 'hubcheck-lobby-0001', 'hubcheck-s4', 0, 240);
  perform pg_temp.ev('39 min', 'vendetta', 'load', 'hubcheck-twin-00001', 'hubcheck-s5', ref => 'bigbangarcade.com'); perform pg_temp.ev('38 min', 'vendetta', 'play', 'hubcheck-twin-00001', 'hubcheck-s5', ref => 'bigbangarcade.com'); for i in 1..6 loop perform pg_temp.ev(make_interval(mins => 38 - i / 2), 'vendetta', 'beat', 'hubcheck-twin-00001', 'hubcheck-s5', 30, 60, 'phone', 'bigbangarcade.com'); end loop;
  -- Then golf for four minutes, which the lobby times, and a look at Big Bang Vs. with no tokens left.
  perform pg_temp.ev('34 min', 'golf', 'launch_success', 'hubcheck-lobby-0001', 'hubcheck-s4'); perform pg_temp.ev('30 min', 'golf', 'cabinet_seconds', 'hubcheck-lobby-0001', 'hubcheck-s4', 0, 240); perform pg_temp.ev('29 min', 'bbvs', 'play_click', 'hubcheck-lobby-0001', 'hubcheck-s4'); perform pg_temp.ev('29 min', 'bbvs', 'token_stop', 'hubcheck-lobby-0001', 'hubcheck-s4');
  -- Somebody opens Cache Out for a moment and closes it again. Somebody else comes back from a sign-in page.
  perform pg_temp.ev('20 min', 'cacheout', 'launch_success', 'hubcheck-quick-0001', 'hubcheck-s6'); perform pg_temp.ev('20 min', 'cacheout', 'cabinet_seconds', 'hubcheck-quick-0001', 'hubcheck-s6', 0, 8);
  perform pg_temp.ev('20 min', 'arcade', 'load', 'hubcheck-signin-001', 'hubcheck-s7', ref => 'accounts.google.com');
end $$;
do $$ declare o jsonb := bba_private.hub_r_overview('{"days":7}'); s jsonb := bba_private.hub_r_sources('{"days":7}'); g jsonb := bba_private.hub_r_overview('{"days":7,"game":"cruizin"}'); v jsonb;
  was_o jsonb := current_setting('hubcheck.o')::jsonb; was_s jsonb := current_setting('hubcheck.s')::jsonb; was_gta jsonb := current_setting('hubcheck.gta')::jsonb; begin
  perform pg_temp.same('people', pg_temp.total(o, 'people') - pg_temp.total(was_o, 'people'), 2);              -- the computer and the lobby visitor, once each
  perform pg_temp.same('visitors', pg_temp.total(o, 'visitors') - pg_temp.total(was_o, 'visitors'), 6);        -- everyone but the second id
  perform pg_temp.same('GTA380 players', pg_temp.of(o, 'cruizin', 'people') - pg_temp.of(was_o, 'cruizin', 'people'), 1);
  perform pg_temp.same('GTA380 visitors', pg_temp.of(o, 'cruizin', 'visitors') - pg_temp.of(was_o, 'cruizin', 'visitors'), 3);
  perform pg_temp.same('T1 Versus players', pg_temp.of(o, 'vendetta', 'people') - pg_temp.of(was_o, 'vendetta', 'people'), 1);
  perform pg_temp.same('T1 Versus visitors', pg_temp.of(o, 'vendetta', 'visitors') - pg_temp.of(was_o, 'vendetta', 'visitors'), 1);
  perform pg_temp.same('golf players', pg_temp.of(o, 'golf', 'people') - pg_temp.of(was_o, 'golf', 'people'), 1);
  perform pg_temp.same('no tokens is not a visit', pg_temp.of(o, 'bbvs', 'visitors') - pg_temp.of(was_o, 'bbvs', 'visitors'), 0);
  perform pg_temp.same('eight seconds is not playing', pg_temp.of(o, 'cacheout', 'people') - pg_temp.of(was_o, 'cacheout', 'people'), 0);
  perform pg_temp.same('minutes', abs(pg_temp.total(o, 'minutes') - pg_temp.total(was_o, 'minutes') - 9) <= 1, true);   -- 2 of driving, 3 of T1 Versus, 4 of golf, none of the waiting
  perform pg_temp.same('GTA380 opened', (g->'funnel'->>'visited')::int - (was_gta->'funnel'->>'visited')::int, 3); perform pg_temp.same('GTA380 got in', (g->'funnel'->>'ready')::int - (was_gta->'funnel'->>'ready')::int, 1);
  perform pg_temp.same('from Facebook', pg_temp.source(s, 'm.facebook.com') - pg_temp.source(was_s, 'm.facebook.com'), 1); perform pg_temp.same('no nameless source', pg_temp.source(s, 'link ') + pg_temp.source(s, ''), 0); perform pg_temp.same('a sign-in page is not a source', pg_temp.source(s, 'accounts.google.com'), 0);
  perform pg_temp.same('nothing is blank', exists (select 1 from jsonb_array_elements(o->'inputs') x where x->>'input' = ''), false);
  select x->'games' into v from jsonb_array_elements(bba_private.hub_r_visits('{"days":1}')) x where x->>'who' = '0001' and x->'games' @> '[["golf",240]]'; perform pg_temp.same('one visit, both games', v, '[["arcade", 0], ["vendetta", 240], ["golf", 240]]'::jsonb);
  perform pg_temp.same('the second id tells no story of its own', exists (select 1 from jsonb_array_elements(bba_private.hub_r_visits('{"days":1}')) x where x->>'ref' = 'bigbangarcade.com' and x->'games' @> '[["vendetta",180]]'), false);
end $$;
rollback;
select 'The hub counts the way it says it does.' as result;
