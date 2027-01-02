# heads100.py : second look at all 44 heads, after their drawings: skin as light as drawn, eyes, beards close to the face, hair, hats, glasses
import json,numpy as np
lin=lambda c:np.where(np.asarray(c,float)<=.04045,np.asarray(c,float)/12.92,((np.asarray(c,float)+.055)/1.055)**2.4); Y_=np.array([.2126,.7152,.0722]); SK=('Skin_Head','Skin_Body','Skin_Torso')
T=json.load(open('/home/claude/fm/tone.json')); HAT=('silence','malachi','jlimm','tevin','klazik','royce','roro','djbryan','beezy','capone','bigd','otbkb','dna','tufflaun','uncridikolous','jkilla')
def tone(n,sat=.74,bright=.80,how=.88):
    """what the skin has to be multiplied by, so that in the ring it comes out as in the drawing (a little calmer in colour)"""
    t=T[n]; p=lin(np.array(t['pic'])/255); g=np.mean([lin(np.array(v)/255) for v in t['game']],0); y=p@Y_; q=(y+(p-y)*sat)*bright; r=(q/np.maximum(g,.004))**how; r[2]=min(r[2],r[1]*1.2); r[0]=np.clip(r[0],r[1]*.72,r[1]*1.35); m=(r@Y_); top=2.7 if n=='dna' else 2.05 if n in HAT else 2.35; r=r*min(1,top/m); return np.round(np.maximum(r,.72)*np.array(t.get('fix',[1,1,1])),3)
BROWN=(.058,.023,.009); EYES=dict(heath=(.034,.052,.034),capone=(.035,.130,.30),dna=(.060,.120,.20),omenblack=(.055,.060,.038),felixjones=(.045,.060,.034),djbryan=(.060,.090,.095),neil=(.110,.040,.012),diamond=(.020,.014,.011),chichi=(.030,.018,.012),ember=(.120,.036,.015),streetguy=(.045,.020,.010),chapis=(.050,.045,.020))
PAINTED=('kelz','jilla','mrchampman','royce','beezy','tufflaun','amtrak','jkilla','ejswavv','zaya','felixjones','skinny','streetguy','jlimm','arnold','djcommando','unclu','mills')
TIGHT=dict(jbooth=(.45,.62),rich=(.45,.62),nate=(.42,.60),bfields=(.40,.55),coache=(.42,.55),silence=(.50,.70),malachi=(.42,.60),tevin=(.38,.50),klazik=(.55,.72),bigd=(.50,.65),otbkb=(.60,.85),djbryan=(.50,.60),capone=(.60,.70),dna=(.60,.75),neil=(.50,.60),omenblack=(.45,1.),heath=(.55,1.))
INKBEARD=('jbooth','rich','nate','bfields','coache','silence','malachi','tevin','klazik','bigd','otbkb')      # black beards: combed hairs instead of felt
BEARD=dict(capone=(.17,.072,.026),djbryan=(.115,.050,.021),heath=(.085,.033,.014),neil=(.10,.028,.012),dna=(.12,.115,.11),omenblack=(.20,.058,.016))
JAWSHADE=dict(skinny=dict(col=(.022,.014,.011),k=.92),kelz=dict(col=(.020,.014,.011),k=.45),mills=dict(col=(.016,.011,.009),k=.18),djcommando=dict(col=(.016,.011,.010),k=.35),arnold=dict(col=(.014,.011,.010),k=.30))
STUB=dict(neil=dict(front=.072,back=.022,col=(.085,.030,.016),k=.62),skinny=dict(front=.064,back=.030,col=(.030,.018,.013),k=.66),mills=dict(front=.058,back=.030,col=(.016,.011,.009),k=.80),omenblack=dict(front=.070,back=.030,col=(.34,.17,.09),k=.35),djcommando=dict(front=.072,back=.030,col=(.05,.028,.020),k=.22),silence=dict(front=.05,back=.020,col=(.020,.014,.012),k=.62),tevin=dict(front=.05,back=.020,col=(.020,.014,.012),k=.62),beezy=dict(front=.05,back=.012,col=(.014,.011,.010),k=.85),capone=dict(front=.05,back=.016,col=(.13,.060,.028),k=.55),bigd=dict(front=.05,back=.020,col=(.020,.014,.012),k=.60),djbryan=dict(front=.05,back=.012,col=(.060,.032,.020),k=.70),dna=dict(front=.05,back=.012,col=(.16,.15,.14),k=.70),otbkb=dict(front=.05,back=.006,col=(.016,.012,.010),k=.85),jlimm=dict(front=.05,back=.010,col=(.020,.013,.010),k=.78),klazik=dict(front=.05,back=.012,col=(.014,.011,.010),k=.8),malachi=dict(front=.05,back=.012,col=(.014,.011,.010),k=.8))
LOC=(.021,.0115,.0085)
HAIR=dict(malachi=dict(kind='locs',col=(.010,.032,.17),light=2.0,dark=.5,cap=True,**{'from':122},low=-.150),ember=dict(kind='framed',col=(.120,.024,.011),high=-.007,part=14.,len=.100,light=2.1,each=5),chichi=dict(kind='combed',col=(.026,.012,.008),light=2.3,high=-.013),chapis=dict(kind='parted',col=(.085,.016,.150),col2=(.010,.150,.090),part=12.,side=1,light=1.9,dark=.45),
 amtrak=dict(kind='locs',col=LOC,light=1.9,dark=.55,front=-.130,veil=1),arnold=dict(kind='locs',col=(.015,.0095,.008),light=1.9,dark=.55,front=-.095,low=-.150),uncridikolous=dict(kind='locs',col=LOC,light=1.9,dark=.55,cap=True,**{'from':74},front=-.120),jkilla=dict(kind='locs',col=(.014,.010,.009),light=1.9,dark=.55,cap=True,**{'from':66},front=-.130),streetguy=dict(kind='swept',col=(.046,.019,.012),base=.070),felixjones=dict(kind='fringe',col=(.095,.042,.019),low=-9.,base=.080),diamond=dict(kind='fringe',col=(.0105,.0105,.013),part=6.,low=-5.,light=3.2,dark=.5,base=.091),neil=dict(kind='spikes',col=(.125,.027,.012),base=None,light=2.1,half=.043),
 roro=dict(kind='tufts',col=(.011,.011,.014),bangs=17,root=-13,rootb=-31,side=.040,neck=.048,brim=-2.,low=-19.,light=3.),royce=dict(kind='tufts',col=(.012,.011,.012),**{'from':56},root=-20,rootb=-36,side=.040,neck=.050,light=2.6),aliciamonee=dict(kind='bunch',col=(.42,.225,.060),R=(.074,.054,.066),n=36,light=1.55,dark=.42))
ROPE=dict(amtrak=dict(w=.0150,col='dark',tone=.45),arnold=dict(w=.0145,col='dark',tone=.35),uncridikolous=dict(w=.0145,col='dark',tone=.45),jkilla=dict(w=.0145,col='dark',tone=.30),aelo=dict(w=.0160,col='dark',tone=.45,n=30),malachi=dict(w=.0140),unclu=dict(w=.0125,col='dark',tones=(.25,.40)),tufflaun=dict(col='dark'))
def apply(CAST):
    for n,c in CAST.items():
        o=c['opt']; G=tone(n); g=o['gain']
        for k in SK: g[k]=tuple(float(a*b) for a,b in zip(g.get(k,(1.,.9,.82)),G))
        o['eye']=EYES.get(n,BROWN); o['drawo']=dict(o.get('drawo',{})); female=c['make']['sex']=='female'
        if c['look']['beard']=='none': o['drawo'].update(bare=n!='mills',lip=True)
        if n in PAINTED: o['solid']={**o.get('solid',{}),'beard':None}; o['loose']=(o.get('loose',(900,420))[0],0)
        if n in TIGHT: o['tight']=TIGHT[n]
        if n in BEARD: o['beardcol']=BEARD[n]
        if n in STUB: o['stubble']=STUB[n]
        if n in INKBEARD: t_=o.get('tex',('coil','coil')); o['tex']=(t_[0],'strand'); o['beardcol']=(.0165,.0115,.0090); o['beardhl']=(.072,.043,.028); o['growcol']=(.014,.010,.008); o['strand']=.0010; o['loose']=(o.get('loose',(900,420))[0],0)
        if n in JAWSHADE: o['jawshade']=JAWSHADE[n]
        if n in HAIR: o['drawnhair']=HAIR[n]; o['solid']={**o.get('solid',{}),'hair':None}; o['loose']=(0,o.get('loose',(0,0))[1]); o.pop('bangs',None)
        if n in ROPE: o['locks']={**o['locks'],**ROPE[n]}
    for n in CAST: CAST[n]['opt']['teeth']=2600      # rows of teeth keep their shape
    CAST['mills']['opt']['solid']={'hair':None,'beard':None}; CAST['mills']['opt']['loose']=(0,0)
    for n,col,ln,tp in(('heath',(.105,.040,.016),.165,-.066),('omenblack',(.23,.066,.018),.105,-.072)): o=CAST[n]['opt']; o.pop('chinlocks',None); o['drawnbeard']=dict(col=col,len=ln,top=tp,light=1.7,dark=.5); pass
    CAST['dna']['opt']['tex']=('coil','strand'); CAST['dna']['opt']['grey']=((.42,.41,.40),.02,-.10,.85)
    CAST['aliciamonee']['opt']['locks']=dict(kind='mane',col='blonde',len=.30,vol=.066,w=.0155,R=.0165,turn=.090,n=(42,36,26),face=.93)
    CAST['jkilla']['opt']['blackest']=.0035
    for n,m in dict(mrchampman='grin',tevin='grin',uncridikolous='grin',chapis='grin',arnold='grin',jkilla='meangrin',ember='halfgrin',dna='calm').items(): CAST[n]['opt']['mood']=m      # as drawn
    for n in('ember','chichi'): CAST[n]['opt']['locks']={**CAST[n]['opt']['locks'],'frame':0}
    CAST['tufflaun']['opt']['drawo']['tone']=(228,120,54); CAST['jkilla']['opt']['drawo']['soft']=.012
