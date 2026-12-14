-- Register the cabinet for arcade events, comments and Daily Three scores.
-- Preserve the contents of each catalog, including independent draft edits.
update public.bba_content
set content = jsonb_set(content, '{games}', (content->'games') || jsonb_build_array(
  '{"id":"golf","title":"Big Bang Golf","genre":"Sports","room":"east","style":"golf",
    "status":"playable","color":"#35e06f","trim":"#35e06f","play":"games/golf/",
    "art":"games/golf/cover.jpg","trailer":"","shots":["games/golf/cover.jpg"],
    "blurb":"Play the Cedar Rapids Tour, take on the Daily Three or design your own course."}'::jsonb
)), revision = revision + 1, updated_at = now()
where id in ('published','draft') and jsonb_typeof(content->'games')='array'
  and not (content->'games' @> '[{"id":"golf"}]'::jsonb);
