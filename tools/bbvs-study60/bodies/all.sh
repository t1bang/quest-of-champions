#!/bin/bash
# all.sh list... : bake each id unless its stamp is newer than the CODE stamp
cd /home/claude/w73; mkdir -p stamp
for id in "$@"; do if [ stamp/$id -nt stamp/CODE ]; then continue; fi; if timeout 900 python3 bake/run.py $id > out/b_$id.txt 2>&1; then python3 bake/nape.py $id >> out/nape.txt 2>&1; touch stamp/$id; grep BAKED out/b_$id.txt >> out/progress.txt; else echo "FAIL $id" >> out/progress.txt; fi; done; echo "END $1" >> out/progress.txt
