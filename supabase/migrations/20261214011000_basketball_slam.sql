-- Allow the existing Basketball Slam cabinet in the shared arcade catalog.
-- The timed solo round is the only mode that posts to its leaderboard.
update public.bba_content
set content = jsonb_set(content, '{games}', (content->'games') || jsonb_build_array(
  '{"id":"bslam","status":"playable","room":"hall","slot":1,"trim":"#ffd23e","hallSlot":1,"model":"hoops","fit":"h","title":"Basketball Slam","color":"#ffd23e",
    "song":"Slam","file":"assets/audio/slam.mp3","art":"assets/slam-cover.jpg",
    "genre":"Sports","play":"games/basketball-slam/","trailer":"","shots":["assets/slam-cover.jpg"],
    "blurb":"Race the 30-second clock, pass the court to a friend or try Rack Rush. Five racks, 25 shots and double points on every gold ball."}'::jsonb
)), revision = revision + 1, updated_at = now()
where id in ('published','draft') and jsonb_typeof(content->'games')='array'
  and not (content->'games' @> '[{"id":"bslam"}]'::jsonb);
