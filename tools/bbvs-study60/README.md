# Big Bang Vs. Study 60

Editable source for the Study 60 changes. They are applied on top of the Study 59 bundle, because the original uncompiled game source is not in this repo.

    python3 tools/bbvs-study60/build.py games/big-bang-vs

- `src/forge.js`: sculpted outfits and muscle for Coach E, JBIII, Jay and DNA. Add a fighter by adding an entry to `forge60.cast`.
- `src/impact.js`: stage damage, arena materials, particles, wall splats, squash and stretch. Damage numbers are in `slam`, `wall`, `shatter`, `blast` and the fire loop.
- `edits.py`: every place the bundle is changed. The build stops if an anchor is missing or appears twice.

Build from the Study 59 `index.html` or any later one; it only swaps the bundle name.
