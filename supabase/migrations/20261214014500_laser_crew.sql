-- Free team outfits and studio basics for the existing wear action.
insert into bba_private.avatar_items (id, name, slot, cost) values
  ('tag-volt', 'Volt Jersey', 'shirt', 0),
  ('tag-pulse', 'Pulse Jersey', 'shirt', 0),
  ('tag-stripe', 'Orbit Joggers', 'pants', 0),
  ('tag-kicks', 'Afterglow Highs', 'shoes', 0),
  ('tag-visor', 'Prism Visor', 'eyes', 0),
  ('studio-mix', 'Monitor Pros', 'hat', 0),
  ('studio-vinyl', 'Wax Works Tee', 'shirt', 0)
on conflict (id) do nothing;
