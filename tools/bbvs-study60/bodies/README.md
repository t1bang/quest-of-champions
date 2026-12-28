# Fighter bodies

These scripts make the `body-<fighter>-<hash>.bin` files in `games/big-bang-vs`. The game loads one file per fighter, about 1.3 MB each, when that fighter is picked. If a file can't load, the fighter keeps the older body.

1. `exp73b.py`, `heads.py`, `guards.py` and `pose73.py` read each fighter's parts, head, guard stance and key poses out of the running game.
2. `run.py <fighter>` shapes an anatomical body (`base.py`), sews the outfit listed in `cast.py`, drapes it with the cloth solver (`cloth.c`) in the guard and six more poses, moves prints, chains and shoes over, and simplifies the result.
3. `nape.py <fighter>` joins the neck to the head.
4. `../build.py` squeezes the results (`squeeze.py`) and writes them into the game folder with the new bundle.

`all.sh` runs steps 2 and 3 for a list of fighters, `again.sh` for all 57. The paths at the top of the scripts point at the work folder they were made in; set `BODY73` for `build.py`. Python needs `anny`, `torch`, `numpy`, `scipy`; build the C files with `gcc -O3 -march=native -shared -fPIC`.

The body comes from the MakeHuman base mesh (CC0) through Anny (Apache License 2.0). See `../CREDITS.txt`.
