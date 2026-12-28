# Study 76 clips. name: (capture, start, contact, end, limb that hits, kind, side offset of the fist at contact in m (+ = fighter's left), mirror, step)
# captures named NN_NN: CMU Graphics Lab Motion Capture Database. captures named og_*: OpenGame Game Character Database animations (own-game licence, raw files are not ours to share).
C={
 # punches
 'jabA':('14_03',2502,2511,2521,'L','straight',.02,0,1),'jabB':('14_02',1385,1395,1405,'L','straight',.02,0,1),'jabC':('80_10',278,289,301,'L','straight',.02,0,1),'tJab':('og_jab_cross',10,22,31,'L','straight',.02,0,1),'tBJab':('og_boxing_jab',12,25,46,'L','body',.02,0,1),
 'crossA':('14_02',1399,1410,1428,'R','straight',-.02,0,1),'crossB':('13_17',98,118,142,'R','over',-.02,0,1),'crossC':('14_03',1020,1031,1049,'R','straight',-.02,0,1),'tCross':('og_jab_cross',28,37,54,'R','straight',-.02,0,1),'tOver':('og_cross_punch',38,61,88,'R','over',-.02,0,1),
 'bodyR':('14_03',1606,1621,1632,'R','body',-.05,0,1),'bodyL':('14_03',1624,1633,1642,'L','body',.05,0,1),
 'hookR1':('14_02',1101,1116,1138,'R','hook',-.12,0,1),'hookR2':('14_01',1410,1427,1450,'R','hook',-.12,0,1),'hookR3':('15_13',2019,2037,2062,'R','hook',-.12,0,1),'hookL':('15_13',3860,3880,3904,'L','hook',.12,0,1),'tHook':('og_hook_punch',40,62,86,'R','hook',-.10,0,1),
 'upperL':('15_13',3586,3606,3627,'L','upper',.04,0,1),'upperR':('15_13',3271,3291,3313,'L','upper',.04,1,1),'tUpper':('og_elbow_uppercut_combo',60,75,104,'R','upper',-.03,0,1),
 'chop1':('86_05',3320,3343,3372,'R','chop',-.08,0,1),'chop2':('86_06',2422,2444,2474,'R','chop',-.08,0,1),'tHead':('og_headbutt',16,38,72,'H','head',0,0,2),
 # kicks
 'front':('135_04',163,187,212,'R','push',0,0,1),'round':('135_07',363,385,412,'R','round',-.10,0,1),'side':('135_11',283,304,330,'R','side',0,0,1),'high':('113_13',473,495,520,'R','front',0,0,1),
 'push':('86_01',1792,1820,1850,'R','push',0,0,2),'quick':('141_14',163,179,197,'L','front',0,0,1),'low':('143_24',288,309,335,'R','low',-.10,0,1),'wheel':('135_01',1859,1880,1904,'R','round',-.10,0,1),
 'tSparta':('og_sword_and_shield_kick',8,30,58,'R','push',0,0,1),'tCres':('og_inside_crescent_kick',58,79,106,'R','round',-.10,0,1),
}
# taking it: (capture, first, last, step, mirror)
R={'fold':('og_livershot_knockdown',6,118,3,0),'reel':('og_hit_reaction',4,92,2,0),'cover':('14_02',2104,2118,2,1),'lean':('13_17',2098,2130,2,0),'duck':('14_02',2164,2190,2,1),'jump':('og_jump',44,84,2,0)}
# guard loops: (capture, first frame, length, step, mirror)
L={'boxer':('og_boxing_stance',0,198,3,0),'fighter':('og_fight_idle',0,141,3,0),'stA':('14_02',2388,60,2,0),'stB':('13_17',1524,60,2,0),'stC':('15_13',3032,60,2,1),'stE':('14_01',206,60,2,0),'stF':('17_10',908,60,2,0)}
# running: (capture, cycle length, step). on the spot, one full cycle, both feet marked by height
M={'runF':('og_fast_run',32,2),'runN':('og_standard_run',44,2),'runB':('og_run_backward',38,2)}
