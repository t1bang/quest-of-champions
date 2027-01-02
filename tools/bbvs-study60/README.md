# Big Bang Vs. Study 60

Editable source for the Study 60 changes. They are applied on top of the Study 59 bundle, because the original uncompiled game source is not in this repo.

    python3 tools/bbvs-study60/build.py games/big-bang-vs

- `src/forge.js`: sculpted outfits and muscle for Coach E, JBIII, Jay and DNA. Add a fighter by adding an entry to `forge60.cast`.
- `src/impact.js`: stage damage, arena materials, particles, wall splats, squash and stretch. Damage numbers are in `slam`, `wall`, `shatter`, `blast` and the fire loop.
- `src/body73.js`: loads each fighter's new body, bends it with joint limits and blends the cloth poses.
- `src/frag73.js`, `src/pattern73.js`: skin, cloth, prints, zips, buttons and seams.
- `src/life73.js`: spine twist, shoulder reach, breathing and follow-through.
- `src/hit73.js`: hit boxes, jumps, and the hit box view in Training.
- `src/act76.js`: how fighters move. A recorded move sets the goal, joints with weight follow it, feet stay where they are put, blows land on skin, a hit travels through the joints. `STYLE` and `TYPE` say who uses which moves.
- `src/skin76.js`: the surface of each body, measured once: where blows land and what nothing may sink through.
- `src/motion76.js`: the moves, already fitted to our skeleton. Made by `moves/` from recordings that are not in this repo. Do not take single clips out of it: some come from a library that may be used in our games but not passed on (see CREDITS.txt).
- `src/real75.js`: the new look. Bodies, heads and light without ink. `strand75.js`: dreads and long hair. `swoosh75.js`: trails. A device that cannot open the pictures or run the shaders gets the earlier look.
- `look75.json`: which fighters have the new look and their files, `look-*` in the game folder: one mesh, six pictures for computers, six for phones. `looks/` holds the scripts that made them.
- `src/lite74.js`, `src/bake74.js`: skeletons and rig numbers made once here, not on the player's device. `bake74.py` writes them.
- `src/load74.js`: what is fetched when, early shaders, the versus card.
- `src/view74.js`, `src/soft74.js`, `src/pace74.js`: draws only what is seen, half-size background blur, holds 60 frames a second.
- `src/first74.js`: straight into the fight, a freshly drawn opponent, new stage, streak, today's fight.
- `src/unzip74.js`: unpacker for iPhones before iOS 16.4.
- `pics74.py`, `page74.css`: one file per picture, the page's own styles.
- `bodies/`: how the body files are made.
- `bodies/pack74.py`, `bodies/lod.py`: `head-*` (computers) and `fighter-*` (phones) from the raw bakes. Without the bakes the files in the game folder are kept.
- `edits.py`: every place the bundle is changed. The build stops if an anchor is missing or appears twice.

Build from the Study 59 `index.html` or any later one; it only swaps the bundle name.

- `looks77/`: the second set of new fighters (Kirsten, Ti, Soulja GP, JB3), from pictures to game files. `conf77.py` holds what is special about each one, `make77.py` does the work, `pack77.py` writes the files, `style77.py` lays the loose hair that `src/lock77.js` moves. `old4.py` gave the first four the same mouths, lids and elbows.
- `pictures77/`: the design pictures and their surface maps, made with open models on our own machine (see CREDITS.txt).

- `looks90/`: the second pass over the 13 new-look fighters, run on their finished meshes just before packing: new cloth and skin under the arms, a body under every gap a camera can look into, necks that follow the skin they sit on, clean collars and jacket corners. `pack90.py <id>` does one fighter.

- Tony T was rebuilt after that with a new face and a new outfit. `looks77/worn90.py` models what is worn over the clothes (harness, shoulder cap, chains, cross, pouches, gloves) and `looks90/cling90.py` keeps it on the cloth. `faces/<id>.webp` is a redrawn portrait: it takes the place of that fighter's old picture everywhere, `pics74.py` puts it in.

- Tone Da Boss followed: `looks77/belt91.py` draws his title belt, `print91.py` what is printed on the jersey, `gear91.py` makes headphones, glasses, nose ring and the full beard, `worn91.py` lays belt, chain, cords, bracelet and watch on him, `hood91.py` gives the hood a clean hem. `sword91.py` is the blade on Tony T's back (`HARN['sword']=0` in `worn90.py` leaves it out). In `looks90/`, `crotch91.py` sews a clean strip into trousers whose legs touch and `strap91.py` makes the leather of the belt in one piece round the waist. All of these are drawn by the scripts, no pictures of brands or leagues are used.

- `looks100/`: the other 44 fighters. Their bodies, faces, clothes and hair come from Crayon Humans (CC BY 4.0, credit in CREDITS.txt, which the game links from its title screen and must keep). `cast100.py` says who wears what, `make100.py` makes them in the editor, `hero75.py <id>` turns one into game files: our proportions, a rounder skull, prints (`paint100.py`), hats, glasses, chains and belts (`gear100.py`), dreads, braids and loose hair (`locks100.py`), big drawn locks (`hair100.py`).
- `looks100/likeness/`, `drawn100.py`, `heads100.py`: how the faces follow the drawings. 468 face points are found on each portrait (`lm.py`), the head's own sliders are fitted to them (`solve.py`, `faces2.py`), and the drawing itself is laid feature on feature into the face's texture (`warp.py`, `drawn100.py`), cleaned of hats, glasses and glints. `tone.json` holds the skin tones. Everything runs on one machine, no portrait is sent anywhere.
- `moves100/`: recorded martial arts for everyone. `styles.txt` says who fights how, `bake100.py` writes the moves into `src/motion76.js`. `cat.py` is the list of moves, falls, get-ups and powers. The recordings are not in this repo.
- `src/rag100.js`, `src/fall100.js`: what a body does when it is knocked down, thrown or hit in the air: a body of weights and joints that lands, slides, bounces off walls and ropes, and then finds the recorded get-up that fits the way it lies.
- `moves100/side101.py`, `side102.py`: where head, arms and legs are during the close-up before a big power, and the camera that shows the face. The result is the table `SIDE101` in `edits.py`.
- `src/crowd100.js`, `crowd100.json`, `crowd100/`: the people round the arena, one mesh and one picture for all of them.
