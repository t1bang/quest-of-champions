# Arcade Hub

The private stats site for Big Bang Arcade and Big Bang Arcade LIVE, at hub.t1bang.com. Plain web files, no build step.

- `index.html`, `app.css`: the frame and the look. The page colour is gold, blue for LIVE, and a game's own colour on its page.
- `js/catalog.js`: every game in one list. **Add a row here when a game launches.** The model, lists, search and signal check all read from it. A game that reports without a row still shows up, marked as new.
- `js/floor.js`: the 3D model of the arcade. `js/pages/`: one file per page. `js/words.js`: turns the short codes games send into sentences.
- `js/api.js`: everything asked of the database. Reports come from one function, `hub_report`, in `supabase/migrations/20261227200000_hub_reports.sql`.
- `demo/data.json`: made-up numbers. Open the hub with `?demo` to look around without signing in.
- `art/`: pictures of each game. `tools/atlas.py` rebuilds them after a game changes its cover.

**Who can see what.** The owner password opens everything. A team sign-in or an approved Google account sees totals only: no single visits, players, messages or boss button.

**Who counts as a player.** Somebody who was really playing. GTA380 loads for half a minute after the first tap, so there it takes the city opening, not the tap. A cabinet on another address (GTA380, T1 Versus, Gorilla City, Gamer Boyz) gives a browser a second id, so a person who opens one from the lobby counts as that game's player but only once in the arcade's totals. Running out of tokens or watching a trailer is not a visit to the game. These rules are in the `hub_rows` view, and `tests/hub-database.sql` checks them. The hub from before December 2026 (`/classic/`) counts every tap, so its totals are higher.

**How counting works.** Games with their own counter load `hub.js`. The others load `/track.js`. The lobby adds opens, rounds and time (`arcade-stats.js`). LIVE pages load `/assets/stats.js`, and each connected LIVE sends totals from `services/tally.mjs` in the LIVE repo. Health shows any game that goes quiet.
