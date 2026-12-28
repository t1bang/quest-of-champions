#!/bin/bash
cd /home/claude/w73; while pgrep -f "all.sh" > /dev/null; do sleep 3; done; touch stamp/CODE; mv out/progress.txt out/progress2.txt
A="tone windsay ti jbiii souljagp heath tonyt klazik oxmccoy diamond jory zaya streetguy saan rich roro jbooth amtrak neil malachi tevin aelo nate mrchampman omenblack coache silence djbryan"
B="mills loukane dachaman bigd chichi tufflaun bfields skinny ikemidas arnold ember chapis royce uncridikolous jlimm beezy jay capone dna ejswavv felixjones jilla kelz djcommando aliciamonee baetresy otbkb unclu jkilla"
./all.sh $A & ./all.sh $B & wait
