# Study 100. Which recorded takes become which moves. (capture, first, contact, last, limb, kind, side offset at contact)
# ac_*  Open Motion Project, ACCAD / The Ohio State University, CC BY 3.0 (a trained martial artist, 120 frames a second)
# ky_*  Multimodal dataset of 37 Kyokushin karate athletes, Szczesna, Blaszczyszyn, Pawlyta, CC0 (black belts on shields and against each other, 200 frames a second)
B='ky_b0367_'
STRIKE={
 # hands
 'aJab':('ac_e1_jab_left',55,69,90,'L','straight',.02),'aJabR':('ac_e2_jab_right',36,49,70,'R','straight',-.02),'aCrossL':('ac_e3_cross_left',33,48,84,'L','straight',.02),'aCross':('ac_e4_cross_right',26,42,78,'R','straight',-.02),
 'aHookL':('ac_e5_hook_left',33,57,92,'L','hook',.10),'aHookR':('ac_e6_hook_right',42,66,96,'R','hook',-.10),'aUpL':('ac_e7_uppercut_left',30,51,84,'L','upper',.03),'aUpR':('ac_e8_uppercut_right',20,41,70,'R','upper',-.03),
 'aBHookL':('ac_e9_body_hook_left',46,69,106,'L','bhook',.08),'aBHookR':('ac_e11_body_hook_right_t2',23,46,80,'R','bhook',-.08),'aBackL':('ac_e11_backfist_left',20,36,58,'L','backfist',.05),'aBackR':('ac_e12_backfist_right',39,56,78,'R','backfist',-.05),
 'aBodyL':('ac_e14_body_cross_left_t2',7,22,54,'L','body',.04),'aBodyR':('ac_e14_body_cross_right',46,61,90,'R','body',-.04),'aBJabL':('ac_e16_body_jab_left',30,43,64,'L','body',.04),'aBJabR':('ac_e15_body_jab_right',34,47,66,'R','body',-.04),
 'kRev':(B+'s01_e02_t01',230,257,284,'R','straight',-.02),'kRev2':(B+'s01_e02_t02',188,213,242,'R','body',-.02),'aSpinFist':('ac_extended_3',1626,1649,1658,'L','backfist',0.),
 # feet
 'aSideL':('ac_g2_sidekick_leading_left',42,65,104,'L','side',0.),'aSideR':('ac_g3_sidekick_leading_right',18,40,78,'R','side',0.),'aFront':('ac_g3_front_kick',22,44,72,'R','front',0.),'aPushL':('ac_g17_push_kick_left',140,173,212,'L','push',0.),'aPushR':('ac_g18_push_kick_right',22,54,92,'R','push',0.),
 'aSpinBack':('ac_g4_spinning_back_kick',40,70,106,'L','side',0.),'aBackK':('ac_g5_back_kick',26,51,88,'R','side',0.),'aRoundL':('ac_g8_roundhouse_left',16,42,84,'L','round',.06),'aRoundR':('ac_g9_roundhouse_right',0,20,62,'R','round',-.06),'aLeadL':('ac_g10_roundhouse_leading_left',26,48,84,'L','round',.06),
 'aMidL':('ac_g14_roundhouse_body_left',10,37,74,'L','mid',.06),'aMidR':('ac_g15_roundhouse_body_right',22,48,88,'R','mid',-.06),'aCresR':('ac_g13_cresent_right',26,51,84,'R','cres',0.),'aSpinCresL':('ac_g19_reverse_spin_cresent_left',34,65,96,'L','spin',0.),'aSpinCresR':('ac_g20_reverse_spin_cresent_right',26,55,88,'R','spin',0.),
 'aCapo':('ac_g7_capoera',12,49,86,'L','spin',0.),'aFly':('ac_form_1',722,750,784,'R','front',0.),'aAxe':('ac_g6_axe_kick',84,112,138,'R','axe',0.),
 'kFront':(B+'s02_e02_t01',157,182,214,'R','front',0.),'kFront2':('ky_b0372_s02_e04_t01_b',206,230,262,'R','front',0.),'kLow':(B+'s03_e02_t02',226,252,288,'R','low',-.06),'kLow2':('ky_b0374_s03_e04_t01_b',130,153,180,'R','low',-.06),
 'kHigh':(B+'s04_e02_t02',310,335,372,'R','round',-.06),'kHigh2':(B+'s04_e02_t01',220,246,280,'R','round',-.06),'kHighL':('ky_b0369_s04_e04_t01_b',208,230,262,'L','round',.06),'kUshiro':(B+'s05_e02_t01',428,466,500,'R','spin',0.),'kUshiro2':('ky_b0372_s05_e04_t01_b',440,467,504,'R','spin',0.),
}
# guard loops: (capture, first, length, step)
STANCE={'sBounce':('ac_e8_bounce',150,150,2),'sKick':('ac_d16_switch_stance_and_bounce',185,95,3),'sKar1':('ky_b0367_s01_e04_t01_a',150,92,3),'sKar2':('ky_b0372_s01_e04_t01_a',285,92,3),'sTall':('ky_b0375_s01_e04_t01_b',240,92,3),'sHands':('ky_b0382_s04_e04_t01_a',30,175,3)}
# steps on the spot: (capture, first, length, step, mirror, heading: t = along the way travelled, b = against it, c = where the chest points)
FOOT={'fwd1':('ac_e3_advance',71,61,2,0,'t'),'fwd2':('ac_e4_quick_advance',69,25,1,0,'t'),'bwd1':('ac_e5_retreat',133,60,2,0,'b'),'bwd2':('ac_e6_quick_retreat',193,24,1,0,'b'),'lft2':('hd_d5_fast_2',75,29,1,0,'c'),'rgt2':('hd_d5_fast_2',75,29,1,1,'c')}
# answers to a blow: (capture, first, moment of contact, last, step, heading from: o = the opponent in the same take, h = own head)
BLOCK={'bHigh':('ky_b0369_s04_e04_t01_a',214,231,252,1,'o'),'bHigh2':('ky_b0375_s04_e04_t01_a',365,382,402,1,'o'),'bCheck':('ky_b0367_s03_e04_t02_a',168,187,208,1,'o'),'bCheck2':('ky_b0374_s03_e04_t01_a',137,153,176,1,'o'),'bParry':('ky_b0367_s02_e04_t01_a',176,192,212,1,'o'),
 'bHiL':('ac_e11_block_left_high',32,48,90,2,'h'),'bHiR':('ac_e13_block_right_high',22,38,96,2,'h'),'bMidL':('ac_e15_block_left_middle',34,49,84,2,'h'),'bMidR':('ac_e16_block_right_middle',40,54,84,2,'h'),'bLoL':('ac_e12_block_left_low',232,247,290,2,'h'),'bLoR':('ac_e14_block_right_low',46,61,104,2,'h'),
 'dodgeL':('ac_e19_dodge_left_t2',28,62,106,2,'h'),'dodgeR':('ac_e20_dodge_right',20,56,104,2,'h'),'duckL':('ac_e21_duck_left',44,76,130,2,'h'),'duckR':('ac_e22_duck_right',22,56,120,2,'h'),
 'ouchTurn':('ky_b0373_s05_e04_t01_a',214,222,252,1,'o'),'ouchBend':('ky_b0372_s05_e04_t01_a',456,466,500,1,'o')}
# kept from the earlier set: OpenGame runs, its two guard loops and a few blows, CMU punches
KEEP=['tJab','tBJab','tCross','tOver','tHook','tUpper','tHead','tSparta','tCres','hookR2','hookR3','hookL','crossB','chop1','chop2','upperL','jabB','jabC','cover','jump','boxer','fighter','stB','stF','runF','runN','runB']

# powers: (capture, first, moment of release, last, step, heading: hand = where the hands push, h = own head at release, hold from, hold to, travel: k = keep, 0 = on the spot)
POWER={'pBeam':('og_magic_2h_beam',14,70,250,2,'hand',88,186,'k'),'pPalms':('og_casting_spell',282,328,424,2,-16,338,388,'k'),'pBurst':('og_magic_2h_blast',30,108,168,2,4,58,92,'k'),'pSlam':('og_magic_2h_slam',18,80,142,2,3,0,0,'k'),'pLeap':('og_jump_attack',8,99,176,2,2,0,0,'0'),
 'pHammer':('og_great_sword_jump_attack',16,68,84,2,30,0,0,'0'),'pRoar':('og_roar',28,97,176,2,2,0,0,'k'),'pRaise':('og_magic_1h_upward',2,40,104,2,-14,0,0,'k'),'pThrow':('og_magic_1h_forward',10,50,106,2,'hand1',28,36,'k'),'pSwipe':('og_magic_1h_sweep',8,40,102,2,0,0,0,'k'),
 'pYell':('og_yelling',40,60,200,3,'h',70,190,'k'),'pGather':('og_summon_spell',56,76,190,2,'h',78,172,'k')}
# off the floor: (capture, first, last, step, lies on: b back, f front, s side, seconds it takes in the game, who: a agile, h heavy, x anyone)
RISE={'uRoll':('og_dive_roll',78,130,1,'b',.62,'x'),'uKnee':('og_falling_to_roll',61,112,1,'b',.64,'x'),'uSit':('og_getting_up',6,92,2,'b',.78,'h'),'uHand':('140_09',112,262,2,'b',.84,'h'),'uBack':('90_01',200,300,2,'b',.78,'a'),'uTurn':('og_corkscrew_evade',80,150,1,'s',.78,'x'),
 'uPush':('139_16',110,214,2,'f',.80,'x'),'uHop':('140_02',148,284,2,'f',.82,'a'),'uOne':('140_01',128,256,2,'f',.86,'h')}
# falling back to the feet after a throw
ROLL={'uTech':('og_falling_to_roll',34,112,1)}
