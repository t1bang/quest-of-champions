# Big Bang Golf

A golf cabinet for [Big Bang Arcade](https://bigbangarcade.com/) that also runs as a standalone browser game. Pick a mapped layout, draw a new course or bring your own JSON. All gameplay, rendering, sound and course editing run in the browser. Standalone play needs no account, token, API key or build step.

## Play locally

Serve this folder over HTTP using `python3 -m http.server 8080 --bind 127.0.0.1` and open [the clubhouse](http://127.0.0.1:8080/). From the arcade repository root use [the cabinet path](http://127.0.0.1:8080/games/golf/) instead. Append `?course=DR097` for Cedar Rapids Country Club or `?course=ELM` for Elmcrest.

| Mode | How it works |
| --- | --- |
| Cedar Rapids Tour | CRCC 1, Elmcrest 3, Ellis 5, Gardner 8 and Twin Pines 18 |
| Choose course | Search by name, location, ID or architect. Star favorites. Select a starting hole and play one, three, nine or all remaining holes. Optional links open the original 3D simulators. |
| Daily Three | Every player with the same catalog gets the same three holes and wind for the UTC day. A completed challenge sends points to the arcade when launched in its cabinet. |
| Add a course | Draw up to 18 holes, test them, export a file or open someone else's course. Practice stays on the device. |

**Taking a shot**  Tap the ground to aim, or use left and right. Up and down select a club. M toggles the map. Tap Swing or press Space to start, tap again at the yellow power target, then hit Strike at the center. Putts skip the accuracy step. Aim restores a suggested line. Fairway, rough, sand, wind, elevation, landing and roll all affect a shot. Water and out of bounds add a penalty and return the ball. Each hole has a limit of five over par.

The browser keeps favorites, a single saved non-practice round, personal bests and one design draft in local storage. Importing a file leaves the saved round intact. Opening a second imported file replaces the in-memory practice course. Export a design before clearing site storage or moving to another device. Standalone play stores scores locally. Each stroke under par across the Daily Three adds about 33 points to a base of 1,000. The arcade uses a cumulative personal high score across daily challenges. Practice and regular rounds never submit scores. Client scores are for casual play.

## Build and share a course

Choose **Add a course → Design a course**. Tap once to set the tee and again to set the pin. Add another point for a dogleg. The previous pin becomes a bend. Use Water and Sand to stamp hazards, Undo to remove the last mark, and + Hole to continue. Give the course a name. Play tests the current draft and Export JSON saves a shareable copy. The drawing grid is 50 yards. The editor measures the routed length, while the game displays direct distance to the pin.

For custom geometry, download [starter.json](starter.json) or an existing Course file. Open JSON file on the Add a course menu accepts a version 1 course of up to 1 MiB. No upload or account is involved.

```json
{
  "version": 1,
  "name": "Prairie Creek",
  "place": "Practice grounds",
  "architect": "Community",
  "holes": [{ "par": 3, "line": [[0, 0], [8, 94], [22, 155]], "rise": 8 }],
  "bunker": [[[28, 146], [35, 130], [42, 147]]]
}
```

- All holes share one local coordinate system in yards. Positive x points right, positive y points up. Use a common origin, with each coordinate within 50,000 yards of it. Latitude and longitude need projection first.
- Files support 1–36 holes. Each line has 2–64 points in playing order from tee to pin, a minimum straight distance of 10 yards and a maximum routed distance of 1,600 yards. Par is an integer from 2 to 7. Optional rise is pin elevation minus tee elevation in feet, within ±600.
- Optional fairway, green, bunker and water fields are arrays of polygons. Use 3–2,048 points per polygon, up to 2,000 polygons per layer and 45,000 points overall. The renderer closes each polygon. File URLs and scripts are ignored.
- To contribute a course, use original or compatible open geometry. Include the source, attribution, data license and any estimated sections in the pull request. Avoid proprietary maps and personal paths. Handle adjustments to existing IDs as corrections.
- From this directory run `node catalog.mjs my-course.json COMM-PRAIRIE "Original design by your name"` with Node 22. This checks the file and adds a new JSON and index entry locally. Play it with `?course=COMM-PRAIRIE`. The helper rejects duplicate IDs and identical routes. Submit both changed files for review. No publishing happens automatically.

## Code and release

`engine.js` handles geometry, wind, clubs and ball flight. `round.js` handles suggested shots, scorecards and saved rounds. `course-view.js` projects the same geometry for the camera and map. `course-maker.js` is loaded on demand. `game.js` owns the screens, audio, input and same-origin cabinet messages. There are no external runtime dependencies for arcade golf.

Run `npm ci --ignore-scripts` and `npm test` at the repository root. The [golf tests](../../tests/golf.test.mjs) use the same inputs as a correctly timed shot to check every bundled hole. This verifies playability in the arcade simulation. Real-world accuracy needs separate review. See the [course sources and known limits](courses/README.md).

An arcade deployment serves this directory at `/games/golf/`. The lobby link is `/?cabinet=golf`. The embedded game sets its ready flag after loading the catalog and opening course, before the launcher spends a token. Apply the [golf catalog migration](../../supabase/migrations/20261213235900_big_bang_golf.sql) when releasing the cabinet to enable the existing Supabase score, comment and activity integrations. The migration preserves the other games in draft and published content and is safe to rerun. The standalone game has no database dependency.

## Licensing

The [MIT license](LICENSE) covers the new golf HTML, CSS and JavaScript, the catalog tool, starter course, this guide and the golf test file. Retain the copyright and license notice when reusing the code. Its scope is limited to the golf project.

The [course database](courses/README.md) has its own ODbL 1.0 terms. Bungee and Press Start 2P retain their [respective](fonts/Bungee-OFL.txt) [OFL notices](fonts/Press-OFL.txt). The clubhouse and cabinet illustrations, Big Bang branding, existing arcade, and linked simulators are separate from this code grant. Replace the two JPEGs and branding in independent distributions.
