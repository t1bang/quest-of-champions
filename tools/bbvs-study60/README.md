# Big Bang Vs. Study 60

Editable source for the Study 60 changes. They are applied on top of the Study 59 bundle, because the original uncompiled game source is not in this repo.

    python3 tools/bbvs-study60/build.py games/big-bang-vs

- `src/forge.js`: sculpted outfits and muscle for Coach E, JBIII, Jay and DNA. Add a fighter by adding an entry to `forge60.cast`.
- `src/impact.js`: stage damage, arena materials, particles, wall splats, squash and stretch. Damage numbers are in `slam`, `wall`, `shatter`, `blast` and the fire loop.
- `src/body73.js`: loads each fighter's new body, bends it with joint limits and blends the cloth poses.
- `src/frag73.js`, `src/pattern73.js`: skin, cloth, prints, zips, buttons and seams.
- `src/life73.js`: spine twist, shoulder reach, breathing and follow-through.
- `src/hit73.js`: hit boxes, jumps, and the hit box view in Training.
- `src/lite74.js`, `src/bake74.js`: skeletons and rig numbers made once here, not on the player's device. `bake74.py` writes them.
- `src/load74.js`: what is fetched when, early shaders, the versus card.
- `src/view74.js`, `src/soft74.js`, `src/pace74.js`: draws only what is seen, half-size background blur, holds 60 frames a second.
- `src/first74.js`: straight into the fight, next rival, new stage, streak, today's fight.
- `src/unzip74.js`: unpacker for iPhones before iOS 16.4.
- `pics74.py`, `page74.css`: one file per picture, the page's own styles.
- `bodies/`: how the body files are made.
- `bodies/pack74.py`, `bodies/lod.py`: `head-*` (computers) and `fighter-*` (phones) from the raw bakes. Without the bakes the files in the game folder are kept.
- `edits.py`: every place the bundle is changed. The build stops if an anchor is missing or appears twice.

Build from the Study 59 `index.html` or any later one; it only swaps the bundle name.
