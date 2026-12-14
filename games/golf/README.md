# Big Bang Golf

A golf cabinet for [Big Bang Arcade](https://bigbangarcade.com/) that also runs as a standalone browser game. Pick a mapped layout, draw a new course or bring your own JSON. All gameplay, rendering, sound and course editing run in the browser. Standalone play needs no account, token, API key or build step.

## Play locally

From the arcade repository root, run `python3 -m http.server 8080 --bind 127.0.0.1` and open [the clubhouse](http://127.0.0.1:8080/games/golf/). Serving the golf directory by itself supports Classic and same-device play. The 3D and online options use the repository’s shared vendor modules. Append `?course=DR097` for Cedar Rapids Country Club or `?course=ELM` for Elmcrest.

| Mode | How it works |
| --- | --- |
| Cedar Rapids Tour | CRCC 1, Elmcrest 3, Ellis 5, Gardner 8 and Twin Pines 18 |
| Choose course | Search by name, location, ID or architect. Star favorites. Select a starting hole and play one, three, nine or all remaining holes. Optional links open the original 3D simulators. |
| Daily Three | Every player with the same catalog gets the same three holes and wind for the UTC day. A completed challenge sends points to the arcade when launched in its cabinet. |
| Multiplayer | Choose a Cedar Rapids Tour or use **Play with friends** on a mapped layout. Select 2–4 golfers on this device or create an online room. |
| Webcam swing | Select **Webcam** on your turn to practice, calibrate or arm one shot. |
| Add a course | Draw up to 18 holes, test them, export a file or open someone else's course. Practice stays on the device. |

**Taking a shot**  Tap the ground to aim, or use left and right. Up and down select a club. M toggles the map. Tap Swing or press Space to start, tap again at the yellow power target, then hit Strike at the center. Putts skip the accuracy step. Aim restores a suggested line. Fairway, rough, sand, wind, elevation, landing and roll all affect a shot. Water and out of bounds add a penalty and return the ball. Each hole has a limit of five over par.

**Reading a hole**  Choose Flyover to scout the tee-to-green route. With reduced motion on, this gives a stationary aerial view. Tap the map to set a layup target and recommended power for the selected club. Punch travels lower through the wind with extra roll. Loft gives a softer landing. The dotted guide includes wind, roll and approximate putting break. The carry number measures the airborne part of a shot. The terrain is sampled, so treat the slope and break as game suggestions. Classic is available on the tee or as a fallback without WebGL2.

**Playing together**  Each golfer has a separate ball and card. Take one stroke at a time. Anyone who holes out or hits the limit skips the rest of the hole. The opening tee rotates, and the lowest total wins. Ties stand. Asterisks mark strokes on an unfinished hole. Multiplayer leaves the solo save and leaderboard untouched.

Choose Host online and share the 12-character code or invite link with friends. The host starts once everyone joins. Keep the tab open. Leaving, refreshing or a prolonged disconnect ends the match. Rooms use the arcade’s Supabase Realtime broadcast service. The host sequences shot inputs and resends missed turns. Participants see nicknames and shot parameters. The code is a shared invitation to an unranked public-channel game, with no authenticated player identity, server adjudication or persistent room history. Use nicknames and trusted groups. The invite link carries the code in the URL fragment.

**Webcam**  Use HTTPS or localhost, a steady front-facing camera and clear space. Stand facing the camera, with both shoulders, wrists and hips visible. Swing empty-handed. Choose Calibrate for three comfortable practice swings or use the default. The game stores a single median reach value in browser storage for solo rounds. Multiplayer holds separate values in memory until the match ends. Use Reset calibration from the solo camera menu to clear the saved value.

Aim and select a club before pressing Arm swing. Hold both hands together near your waist for the ready cue. Swing to either side and follow through. Shorten your backswing for lower power. The putter recognizes smaller movements. The model estimates hand travel and rhythm, without measuring actual club speed, face angle or ball launch. Practice does not count as a stroke. Re-arm each shot. Use the X to stop. Changing tabs, opening the round menu, leaving a hole or passing a turn stops the camera. Pressing Swing returns to manual controls.

The optional [tracking runtime](vision/README.md) loads a pinned model from Google on demand before the browser requests video access. Frames and pose landmarks stay in memory on the device. Audio input is disabled. Without camera permission or model access, button controls remain available.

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

`engine.js` handles geometry, wind, clubs and ball flight. `round.js` handles suggested shots, scorecards and saved rounds. `course-view.js` projects the same geometry for the camera and map. `course-maker.js` is loaded on demand. `game.js` owns the screens, audio, input and same-origin cabinet messages. The 3D renderer in `tour-view.js` uses the arcade’s [Three.js](../../vendor/three/LICENSE) bundle. `landscape.js` samples the separate [terrain](terrain/README.md) data. `match.js` applies turn rules, and `room.js` connects the [Supabase client](../../vendor/THIRD-PARTY-NOTICES.txt) for online matches. `webcam.js` runs the model and owns the camera lifecycle. `swing.js` recognizes gestures without a camera dependency.

Run `npm ci --ignore-scripts` and `npm test` at the repository root. The [golf tests](../../tests/golf.test.mjs) use the same inputs as a correctly timed shot to check every bundled hole. This verifies playability in the arcade simulation. The [multiplayer and gesture tests](../../tests/golf-play.test.mjs) use simulated network and camera inputs. Real-world accuracy and camera performance need separate review. See the [course sources and known limits](courses/README.md).

An arcade deployment serves this directory at `/games/golf/`. The lobby link is `/?cabinet=golf`. The embedded game sets its ready flag after loading the catalog and opening course, before the launcher spends a token. Apply the [golf catalog migration](../../supabase/migrations/20261213235900_big_bang_golf.sql) when releasing the cabinet to enable the existing Supabase score, comment and activity integrations. The migration preserves the other games in draft and published content and is safe to rerun. Solo and pass-and-play have no database dependency. Online rooms need Realtime enabled and the existing public project configuration.

## Licensing

The [MIT license](LICENSE) covers the new golf HTML, CSS and JavaScript, the catalog tool, starter course, this guide and the golf tests. Shared dependencies and the third-party [MediaPipe runtime](vision/LICENSE) keep their own licenses. Retain the copyright and license notice when reusing the code. Its scope is limited to the golf project.

The [course database](courses/README.md) has its own ODbL 1.0 terms. See the separate [landscape sources](terrain/README.md). Bungee and Press Start 2P retain their [respective](fonts/Bungee-OFL.txt) [OFL notices](fonts/Press-OFL.txt). The clubhouse and cabinet illustrations, Big Bang branding, existing arcade, and linked simulators are separate from this code grant. Replace the two JPEGs and branding in independent distributions.
