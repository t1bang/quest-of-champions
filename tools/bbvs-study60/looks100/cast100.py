# cast100.py : who wears what. One entry a fighter: what the editor makes, then what is painted and added here
import numpy as np
import sys; sys.path[:0]=['/home/claude/fm']
import paint100 as pa, faces2
from paint100 import H,mix,stamp,S
BUILD=dict(aelo=(.952,.981),mills=(.947,1.048),bigd=(1.23,1.054),jbooth=(1.019,1.025),baetresy=(.941,.989),malachi=(1.03,1.01),jkilla=(.967,1.015),silence=(1.06,1.),streetguy=(.99,.97),aliciamonee=(1.076,1.014),zaya=(.9,.948),unclu=(1.22,1.055),jlimm=(1.04,.987),tevin=(1.04,1.008),klazik=(1.097,1.006),rich=(1.2,1.04),amtrak=(.941,.992),royce=(.917,.934),ember=(1.001,1.),uncridikolous=(.97,1.),roro=(.958,.959),skinny=(.939,1.064),tufflaun=(1.05,.97),neil=(1.087,1.005),djbryan=(1.114,1.023),nate=(1.029,1.04),chapis=(.962,.95),chichi=(.952,.974),bfields=(1.126,1.038),djcommando=(1.161,.993),beezy=(1.026,1.),arnold=(1.14,1.02),capone=(1.08,.99),coache=(1.14,1.05),dna=(1.01,1.),diamond=(.91,.96),ejswavv=(.99,1.02),felixjones=(.92,.99),heath=(1.13,1.),jilla=(.92,.99),kelz=(.96,1.01),mrchampman=(.91,1.11),otbkb=(1.18,1.02),omenblack=(1.32,1.04))
BROW=dict(brow_thick=1,brow_dense=1,brow_tilt=.75,brow_gap=-.35,brow_up=-.35,brow_color='#0b0808',lid_line=.5,lid_line_lower=.25,under_eye=.3,contour=.45)
FIT=dict(Body_Muscle=1,Arms_Muscle=.6,Legs_Muscle=.9,Shape_Shoulders=.35,Shape_Chest=.5,Shape_Back=.4,Shape_VTaper=.4,Neck_Thickness=.35)
SLIM=dict(Body_Muscle=.55,Arms_Muscle=.3,Legs_Muscle=.4,Shape_Shoulders=.2,Shape_Chest=.2,Shape_VTaper=.35,Neck_Thickness=.15)
BIG=dict(Body_Muscle=.9,Body_Fat=.45,Shape_Belly=.25,Arms_Muscle=.6,Legs_Muscle=.7,Shape_Shoulders=.45,Shape_Chest=.5,Shape_Back=.5,Neck_Thickness=.6)
HERO=dict(Jaw_Width=.5,Chin_Width=.35,Chin_Projection=.2,Brow_Ridge=.15,Brow_Angle=-.2,Forehead_Height=-.55,Eyes_Size=.4,Eyes_Open=.15,Cheek_Bones=.4)
AFRO=dict(Heritage_African=.75,Nose_Width=.25); MIX=dict(Heritage_African=.45,Nose_Width=.1); CAUC=dict(Heritage_Caucasian=.6); ASIA=dict(Heritage_Asian=.7)
DARK=(.62,.60,.62); WHITE=(.80,.79,.80); SKIN=(1.,.9,.82); PALE=(.95,.86,.80)
def who(n,sex='male',top=None,bottom=None,shoes=None,body=FIT,face=HERO,race=AFRO,tone='brown',skin='#8c5433',hair='short',hcol='#0d0b0b',hopt=None,hairCol='black',beard='none',eye='darkbrown',paint=None,line=(-.75,-.35),**opt):
    b,h=BUILD[n]; wear={}; R=np.random.default_rng(sum(ord(x)*(i+7) for i,x in enumerate(n))); var={k:float(np.round(np.clip(R.normal(0,.24),-.42,.42),2)) for k in('Nose_Length','Nose_Bridge','Nose_Projection','Nose_Tip','Mouth_Width','Mouth_Height','Lips_Upper','Lips_Lower','Eyes_Spacing','Eyes_Tilt','Cheek_Volume','Chin_Height','Head_Width','Ears_Size','Jaw_Drop')}; bald=hair=='none'; hair='buzz' if bald else hair
    if bald: opt.setdefault('fade',dict(front=.6,back=.6)); opt['nohair']=True
    if hair=='buzz': opt['nohair']=True
    for k,v in(('top',top),('bottom',bottom),('shoes',shoes)):
        if v: wear[k]=dict(k=v[0],col=v[1],print='none',**({'sleeves':-62} if v[0] in('tee','boxy','resort') else {})); wear[k].update(v[2] if len(v)>2 else {})
    sl=faces2.sliders(n) if n in faces2.R1 else {}; fk=('Head_','Face_','Forehead_','Brow_','Eyes_','Nose_','Cheek_','Mouth_','Lips_','Jaw_','Chin_'); keep={k:v for k,v in face.items() if not k.startswith(fk)}; more=opt.pop('more',{})
    mk=dict(sex=sex,wear=wear,body={**body,'Ears_Size':var['Ears_Size'],**keep,**{k:v for k,v in race.items() if not k.startswith('Nose')},**sl,**more} if sl else {**body,**var,**face,**race,**more},beard=beard)
    if hair not in('none','buzz'): mk['hair']=dict(style=hair,col=hcol,all=hopt or dict(len=-15,vol=5,curl=100))
    pt={**BROW,'skin':skin,'hairline_up':line[0] if hair not in('none',) else 0,'hairline_round':line[1],**(paint or {})}
    if n not in('tevin','tufflaun','klazik','uncridikolous','mills'): pt.update(brow_thick=-1,brow_dense=-1)      # the brows come out of the drawing
    g={'Cloth_top':DARK,'Cloth_bottom':DARK,**{k:SKIN for k in('Skin_Head','Skin_Body','Skin_Torso')}}; g.update(opt.pop('gain',{}))
    o=dict(mood='angry',scale=round(1.035+(h-1)*.9,3),gain=g,bulk=dict(torso=1.+.4*(b-1),deep=1.+.4*(b-1),arm=1.05+.3*(b-1),leg=1.06+.3*(b-1),hand=1.05,foot=1.08) if sex=='female' else dict(torso=1.02+.55*(b-1),deep=1.02+.7*(b-1),arm=1.10+.5*(b-1),leg=1.11+.28*(b-1),hand=1.14,foot=1.16)); o.update(opt)
    sec=opt.pop('wear2',None) if False else o.pop('wear2',None)
    if shoes: o.setdefault('shoe',(H(shoes[1]),H(shoes[2]['col2']) if len(shoes)>2 and 'col2' in shoes[2] else None)); o['shoek']=shoes[0]
    if top and top[0] in('tee','boxy','resort'): o.setdefault('snug',.58)
    return dict(second=sec,make=mk,look=dict(tone=tone,hair=hair,hairCol=hairCol,beard=beard,eye=eye),paint=pt,opt=o)
FADE=dict(front=.058,back=.042); CAST={}
def add(n,*a,**k): CAST[n]=who(n,*a,**k)
add('jbooth',top=('shirt','#64121f',dict(fit=-45,sleeves=-8,length=-32)),bottom=('jeans','#223961'),shoes=('hightop','#17171a',dict(col2='#0c0c0e')),beard='full',mood='snarl',fade=FADE,hopt=dict(len=10,vol=35,curl=100),ringlets=dict(n=240),loose=(0,420),gain={'Cloth_top':(.50,.36,.42),'Cloth_bottom':(.40,.42,.47)})
# ---- streetguy
def h_(p,d,g):
    if p['name']=='Cloth_bottom': pa.sidestripe(d,g,(.62,.62,.64),n=1,w=.016)
add('streetguy',top=('tee','#e9b60b',dict(fit=-10)),bottom=('joggers','#141518'),shoes=('hightop','#e0b012',dict(col2='#8a1d1d')),race={**MIX,'Heritage_Asian':.3},tone='tan',skin='#cf9062',hopt=dict(len=45,vol=90,curl=18),hcol='#24140c',hairCol='darkbrown',beard='goatee',mood='angry',tex=('strand','strand'),loose=(900,160),fly=(.014,.009),wide=(.9,.5),paint=dict(brow_color='#1c100a',brow_thick=.8),line=(-.35,-.2),gain={'Cloth_top':(.86,.80,.70)},hook3=h_)
# ---- zaya
def h_(p,d,g):
    if p['name'].startswith('SolidHair') or p['name']=='Ringlets': pass
    if p['name']=='SolidHair': k=S(.085,.115,d['X'][:,1]-g.J['eye_l'][1]); m=d['c'].mean(1,keepdims=True)/.005; d['c']=d['c']*(1-k[:,None])+np.array([.10,.006,.006])*m.clip(.2,2.2)*k[:,None]
    if p['name']=='Cloth_bottom': y=d['X'][:,1]; mix(d,y<y.min()+.016,(.75,.75,.76)); pa.sidestripe(d,g,(.75,.75,.76),n=1,w=.02)
add('zaya',top=('tee','#e9e8ee',dict(fit=25,length=12)),bottom=('shorts','#b3161c'),shoes=('hightop','#c0161c',dict(col2='#e8e8e8')),body=SLIM,skin='#9a5a36',beard='goatee',fade=FADE,coil=.0026,loose=(0,120),gain={'Cloth_top':WHITE,'Cloth_bottom':(.8,.7,.7)},hook3=h_)
# ---- rich
def h_(p,d,g):
    if p['name']=='Skin_Body': pa.legwear(d,g,(.012,.012,.014),.60,.115)
add('rich',top=('tank','#121214',dict(fit=-25)),bottom=('shorts','#77777c'),shoes=('hightop','#26262a',dict(col2='#111113')),body={**FIT,'Arms_Muscle':1,'Shape_Shoulders':.6,'Shape_Chest':.7,'Shape_Back':.6},skin='#8f5230',beard='full',mood='snarl',fade=dict(front=.052,back=.030),coil=.0036,loose=(0,300),hook3=h_,hopt=dict(len=6,vol=30,curl=100),ringlets=dict(n=260))
# ---- skinny
def h_(p,d,g):
    if p['name']=='Cloth_top': stamp(d,pa.star(),0,g.J['spine_05'][1]-.03,.21)
    if p['name']=='Cloth_bottom': pa.sidestripe(d,g,(.45,.02,.05),n=1,w=.007)
def g_(ge,g,sk,sf,caps): return dict(body=[ge.bandon(g,sf,l,.90,.045,.004,dict(C=(.03,.08,.30),ro=.95,cls=.09)) for l in('foreR','foreL')])
add('skinny',top=('tee','#121216',dict(fit=-10)),bottom=('joggers','#1b1c3a'),shoes=('hightop','#e6e6ea',dict(col2='#141418')),body=SLIM,race=MIX,tone='tan',skin='#c98a5e',hair='buzz',hairCol='darkbrown',beard='stubble',mood='angry',line=(0,0),hook3=h_,gear=g_,paint=dict(brow_color='#150d09'),solid=dict(beard=None),loose=(0,420))
# ---- nate
def h_(p,d,g):
    if p['name']=='Cloth_top':
        X,N=d['X'],d['N']; pk=S(.0,.004,.018-np.abs(X[:,0]-.085))*S(0,.003,X[:,1]-(g.J['spine_05'][1]+.008))*(N[:,2]>.2)*S(0,.004,(g.J['spine_05'][1]+.034)+.012*np.abs(np.sin(X[:,0]*190))-X[:,1]); mix(d,pk,(.80,.50,.10),.45,0.)
def g_(ge,g,sk,sf,caps): return dict(head=ge.glasses(g,sk,{**ge.GOLD},w=.029,h=.0195,p=3.4,r=.0019),body=ge.tie(g,sf,dict(C=(.016,.016,.020),ro=.55,cls=.09),length=.36))
add('nate',top=('shirt','#141418',dict(fit=-45,length=-30)),bottom=('chinos','#15161b'),shoes=('chelsea','#0e0e10'),skin='#8f5735',beard='full',fade=dict(front=.055,back=.036),coil=.0026,loose=(0,380),mood='calm',hook3=h_,gear=g_,more=dict(Body_Muscle=.7),hopt=dict(len=-42,vol=-35,curl=100))
# ---- bfields
def h_(p,d,g):
    if p['name']=='Cloth_top': y=d['X'][:,1]; c=g.J['spine_05'][1]; mix(d,S(c+.005,c+.008,y),(.36,.012,.016)); mix(d,S(c-.075,c-.072,y)*(1-S(c+.004,c+.007,y)),(.60,.60,.62)); mix(d,1-S(c-.076,c-.073,y),(.020,.020,.024))
def g_(ge,g,sk,sf,caps): V=ge.necklace(sf,g,.17,wide=.060,off=.006,front=.016); return dict(body=[ge.links('Chain',V,.019,.0125,.0026,ge.GOLD,None,sf)])
add('bfields',plugcol=(.045,.004,.006),top=('hoodie','#8d8d90'),bottom=('baggy','#27406e'),shoes=('chelsea','#a8763a'),body={**FIT,'Body_Fat':.15},skin='#8f5836',beard='full',coil=.0030,fade=dict(front=.055,back=.030,soft=.05),loose=(0,380),mood='calm',grey=((.24,.23,.225),-.064,-.100,.85),hook3=h_,gear=g_,gain={'Cloth_bottom':(.42,.44,.50),'Cloth_top':(.8,.8,.8)},hopt=dict(len=-42,vol=-35,curl=100))
# ---- coache
add('coache',top=('tee','#808080'),wear2=dict(outfit='Athlete'),second=('Skin_Body','Cloth_TankTop'),chest=True,cinch=.07,drop=('Cloth_top',),bottom=('joggers','#d9d0bd'),shoes=('court','#d8d0c0'),body={**FIT,'Arms_Muscle':1,'Shape_Shoulders':.7,'Shape_Chest':.9,'Shape_Back':.8,'Shape_VTaper':.7},skin='#9c5d39',beard='short',fade=dict(front=.056,back=.034),coil=.0030,loose=(0,260),mood='angry',gain={'Cloth_bottom':(.78,.76,.72)},hopt=dict(len=-42,vol=-35,curl=100))
# ---- jilla
def g_(ge,g,sk,sf,caps):
    L=ge.glasses(g,sk,ge.BLACK,lens=dict(C=(.010,.010,.013),ro=.07,me=0.),w=.033,h=.021,p=3.,r=.0021); up=np.array([0,.083,-.022]); e=(g.J['eye_l']+g.J['eye_r'])/2; a=.55; R=np.array([[1,0,0],[0,np.cos(a),np.sin(a)],[0,-np.sin(a),np.cos(a)]]); 
    for q in L: q['V']=(q['V']-e)@R.T+e+up; q['N']=q['N']@R.T
    V=ge.necklace(sf,g,.20,off=.004); n=np.linalg.norm(np.diff(V,axis=0),axis=1).sum(); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(V,axis=0),axis=1))]; B=ge.merge([ge.ball('Bead',np.array([np.interp(t,d,V[:,i]) for i in range(3)]),.0036,dict(C=(.012,.010,.010),ro=.3),None or sf['S'][sf['t'].query([np.interp(t,d,V[:,i]) for i in range(3)])[1]],nu=5,nv=6) for t in np.arange(0,d[-1],.0135)]); return dict(head=L,body=[B,ge.tube('String',V,.0009,dict(C=(.02,.016,.014),ro=.8,cls=.09),None,nv=5)])
add('jilla',top=('tee','#eae4d6',dict(fit=-25)),bottom=('slim','#8fb0d8'),shoes=('hightop','#eeeef0',dict(col2='#d8d8dc')),body=SLIM,skin='#87502f',beard='moustache',fade=FADE,coil=.0026,loose=(0,60),mood='angry',gear=g_,gain={'Cloth_top':WHITE,'Cloth_bottom':(.62,.66,.74)},hook3=lambda p,d,g:pa.rips(d,g) if p['name']=='Cloth_bottom' else None)
# ---- kelz
def h_(p,d,g):
    if p['name']=='Cloth_top':
        X,N=d['X'],d['N']; t,r,a=pa.arm_t(g,X); arm=(t>.10)&(np.abs(X[:,0])>.19); u=np.where(arm,a*.055,X[:,0]); u=np.where(~arm&(np.abs(N[:,0])>.86),X[:,2]+.02,u); k=S(-.12,.12,np.sin(u/.0285*np.pi)); mix(d,1-k,(.66,.66,.67)); mix(d,k,(.010,.010,.012)); mix(d,(X[:,1]>g.J['neck_01'][1]-.034)&(np.hypot(X[:,0],X[:,2])<.118),(.010,.010,.012))
    if p['name']=='Cloth_bottom': y=d['X'][:,1]; mix(d,y<y.min()+.012,(.62,.62,.64))
def g_(ge,g,sk,sf,caps):
    V=ge.necklace(sf,g,.23,off=.004); m=V[len(V)//2]; X,Y=np.array([1.,0,0]),np.array([0,1.,0]); a=np.linspace(0,2*np.pi,19)[:-1]; P=[(-.011+.011*np.cos(x),-.012+.011*np.sin(x)) for x in a if np.cos(x)<.75]+[(.022,-.004),(.022,.001),(-.006,.001)]
    S_=sf['S'][sf['t'].query(m)[1]]; return dict(body=[ge.tube('Cord',V,.0019,dict(C=(.012,.012,.014),ro=.8,cls=.09),None,nv=6),ge.slab('Whistle',P,m+[0,-.006,.012],X,Y,.016,ge.STEEL,S_)])
add('kelz',top=('tee','#e8e8ea',dict(fit=-25)),bottom=('shorts','#131318'),shoes=('hightop','#ececf0',dict(col2='#cfcfd4')),body={**SLIM,'Body_Muscle':.7},skin='#8f5939',beard='goatee',fade=dict(front=.056,back=.036,soft=.05),coil=.0023,loose=(0,90),mood='calm',hook3=h_,gear=g_,gain={**{k:tuple(1.15*x for x in SKIN) for k in('Skin_Head','Skin_Body','Skin_Torso')},'Cloth_top':WHITE},hopt=dict(len=-42,vol=-35,curl=100))
# ---- mr champman
def h_(p,d,g):
    if p['name']=='Cloth_bottom': pa.sidestripe(d,g,(.02,.30,.26),n=1,w=.006)
def g_(ge,g,sk,sf,caps):
    o=[]; X,Y=np.array([1.,0,0]),np.array([0,1.,0]); a=np.linspace(0,2*np.pi,25)[:-1]
    for dr,r in((.155,.017),(.235,.015)): V=ge.necklace(sf,g,dr,off=.005); m=V[len(V)//2]; S_=sf['S'][sf['t'].query(m)[1]]; o+=[ge.tube('Chain',V,.0019,ge.GOLD,None,nv=6),ge.slab('Medal',np.stack([np.cos(a)*r,np.sin(a)*r],1),m+[0,-r-.002,.006],X,Y,.005,ge.GOLD,S_)]
    return dict(body=o,head=ge.earring(g,sk,dict(C=(.9,.9,.95),ro=.12,me=1.)))
add('mrchampman',top=('sweatshirt','#8b8b8d'),bottom=('jeans','#2b2f3c'),shoes=('hightop','#ececf0',dict(col2='#d4d4d8')),body=SLIM,skin='#7f4c2c',beard='goatee',fade=dict(front=.054,back=.034,soft=.05),coil=.0026,loose=(0,80),mood='smile',hook3=h_,gear=g_,gain={'Cloth_top':(.62,.62,.63)},hopt=dict(len=-42,vol=-35,curl=100))
# ---- omenblack
def h_(p,d,g):
    if p['name']=='Cloth_top': stamp(d,pa.scratch(),0,g.J['spine_05'][1]-.01,.30)
    if p['name']=='Cloth_bottom': pa.sidestripe(d,g,(.42,.012,.016),n=2,w=.009,gap=.022)
def g_(ge,g,sk,sf,caps): return dict(body=[ge.bandon(g,sf,l,.86,.075,.005,dict(C=(.012,.012,.014),ro=.95,cls=.09)) for l in('foreR','foreL')])
add('omenblack',top=('tank','#111113',dict(fit=-5)),bottom=('joggers','#121215'),shoes=('hightop','#17171b',dict(col2='#7a1418')),body=BIG,race=CAUC,tone='light',skin='#d99c7c',hair='none',hairCol='auburn',hcol='#6a2c12',beard='full',mood='angry',tex=('strand','strand'),loose=(0,420),face={**HERO,'Face_Fat':.35,'Jaw_Width':.7},paint=dict(brow_color='#5a2a14',brow_thick=.6),hook3=h_,gear=g_,gain={k:PALE for k in('Skin_Head','Skin_Body','Skin_Torso')},beardcol=(.14,.036,.012))
# ---- dj commando
def h_(p,d,g):
    if p['name']=='Cloth_top': pa.sidestripe(d,g,(.72,.42,.03),n=2,w=.011,gap=.024,legs=False); pa.zipper(d,g,col=(.85,.55,.14))
    if p['name']=='Cloth_bottom': pa.sidestripe(d,g,(.72,.42,.03),n=2,w=.009,gap=.020)
def g_(ge,g,sk,sf,caps): return dict(body=ge.phones(g,sf,dict(C=(.42,.012,.018),ro=.3),dict(C=(.36,.010,.016),ro=.4)))
add('djcommando',top=('longsleeve','#111113',dict(fit=5)),bottom=('joggers','#121215'),shoes=('court','#17171b',dict(col2='#e8e8ea')),body={**FIT,'Body_Fat':.2},skin='#a0623c',hair='none',beard='goatee',mood='angry',loose=(0,120),hook3=h_,gear=g_)
# ---- heath
def h_(p,d,g):
    if p['name']=='Cloth_top': pa.zipper(d,g)
add('heath',top=('hoodie','#121214'),bottom=('chinos','#4a3520'),shoes=('chelsea','#1a1512'),body=BIG,race=CAUC,tone='light',skin='#d6a284',hair='short',hopt=dict(len=-40,vol=-40,curl=0),hcol='#5d351a',hairCol='brown',beard='full',mood='angry',tex=('strand','strand'),solid=dict(hair=None),loose=(0,500),line=(1.,-1.),paint=dict(brow_color='#5a321a',brow_thick=.5),hook3=h_,gain={k:PALE for k in('Skin_Head','Skin_Body','Skin_Torso')},beardcol=(.13,.042,.014),chinlocks=dict(n=150,L=.145,col=(.20,.066,.020)))
# ---- felix jones
def h_(p,d,g):
    if p['name']=='Cloth_top': stamp(d,pa.words('FELIX JONES','Anton',190,'#ff4fae','#18060f',8,skew=.18),0,g.J['spine_05'][1]-.005,.27); im,dr=pa.canvas(1024,640); dr.rectangle([40,40,984,600],fill='#e0378f'); dr.rectangle([70,70,954,570],fill='#1a0b16'); [dr.line([(90,140+i*56),(934,120+i*56)],fill='#ff61b2',width=5) for i in range(8)]; dr.polygon([(300,560),(420,210),(520,330),(640,150),(740,560)],fill='#ff61b2'); stamp(d,im,0,g.J['spine_05'][1]-.115,.18)
    if p['name']=='Cloth_bottom': y=d['X'][:,1]; mix(d,y<y.min()+.014,(.75,.05,.25)); pa.sidestripe(d,g,(.75,.05,.25),n=1,w=.014)
    if p['name']=='Skin_Body': t,r,a=pa.arm_t(g,d['X']); m=(t>.55)&(t<1.9)&(d['X'][:,0]>0)&(r<.1); d['c']=np.where(m[:,None],np.array([.012,.012,.014]),d['c']); d['cls']=np.where(m,.09,d['cls']); d['ro']=np.where(m,.85,d['ro'])
def g_(ge,g,sk,sf,caps): V=ge.necklace(sf,g,.115,off=.005); return dict(body=[ge.links('Chain',V,.011,.0075,.0015,ge.SILVER,None,sf),ge.bandon(g,sf,'foreR',.88,.05,.004,dict(C=(.012,.012,.014),ro=.95,cls=.09))])
add('felixjones',top=('tank','#111113',dict(fit=-5)),bottom=('shorts','#121216'),shoes=('hightop','#e0378f',dict(col2='#121216')),body={**SLIM,'Body_Muscle':.75},race=CAUC,tone='light',skin='#dca888',hopt=dict(len=105,vol=5,curl=0),hcol='#4a2814',hairCol='brown',beard='stubble',mood='cocky',tex=('strand','strand'),solid=dict(beard=None),loose=(900,0),fly=(.012,.009),wide=(.9,.5),line=(-.9,.3),paint=dict(brow_color='#2e180c',brow_thick=.5),hook3=h_,gear=g_,gain={k:PALE for k in('Skin_Head','Skin_Body','Skin_Torso')},bangs=300)
# ---- mills
def h_(p,d,g):
    if p['name']=='Cloth_top': X,N=d['X'],d['N']; k=(N[:,2]>.0)*S(.030,.034,np.abs(X[:,0]))*(1-S(.082,.086,np.abs(X[:,0]))); t,r,a=pa.arm_t(g,X); k=np.maximum(k*(t<.3),S(1.72,1.75,t)); k=np.maximum(k,S(0,.004,X[:,1]-(g.J['neck_01'][1]-.036))*(np.hypot(X[:,0],X[:,2])<.125)); pa.scrolls(d,k); e=(N[:,2]>0)*(1-S(.0018,.0026,np.minimum(np.abs(np.abs(X[:,0])-.030),np.abs(np.abs(X[:,0])-.086))))*(t<.3); d['c']=d['c']*(1-e[:,None])+np.array([.95,.58,.14])*e[:,None]; d['me']=np.where(e>.5,1.,d['me']); d['ro']=np.where(e>.5,.3,d['ro'])
def g_(ge,g,sk,sf,caps):
    V=ge.necklace(sf,g,.19,off=.006); m=V[len(V)//2]; a=np.linspace(0,2*np.pi,33)[:-1]; S_=sf['S'][sf['t'].query(m)[1]]; X,Y=np.array([1.,0,0]),np.array([0,1.,0]); r=.034; return dict(head=ge.glasses(g,sk,ge.GOLD,lens=dict(C=(.020,.012,.006),ro=.07,me=0.),w=.0225,h=.0225,p=2.,r=.0016),body=[ge.links('Chain',V,.013,.009,.0019,ge.GOLD,None,sf),ge.slab('Record',np.stack([np.cos(a)*r,np.sin(a)*r],1),m+[0,-r-.003,.008],X,Y,.005,ge.GOLD,S_),ge.slab('Label',np.stack([np.cos(a)*.012,np.sin(a)*.012],1),m+[0,-r-.003,.012],X,Y,.003,ge.BLACK,S_)])
add('mills',top=('shirt','#121214',dict(fit=-25,length=25)),bottom=('slim','#121215'),shoes=('chelsea','#b98a22'),body=SLIM,race=MIX,skin='#a86a41',beard='none',fade=dict(front=.050,back=.032,soft=.05),coil=.0022,solid=dict(hair=dict(bump=.001)),mood='cocky',hook3=h_,gear=g_)

# ==== the ones with something on their heads
def front(w0,w1,top=.0):
    """how an open jacket falls: half width at the collar and at the hem"""
    def f(V,N,g): y0=g.J['neck_01'][1]; t=np.clip((y0-V[:,1])/.55,0,1); w=w0+(w1-w0)*t; back=(V[:,2]<g.J['spine_05'][2]+.02)|(np.abs(V[:,0])>.17); return np.where(back,.05,np.abs(V[:,0])-w)
    return f
def rim(d,g,w0,w1,col,wide=.007,me=0.,ro=.5):
    X=d['X']; t=np.clip((g.J['neck_01'][1]-X[:,1])/.55,0,1); e=np.abs(X[:,0])-(w0+(w1-w0)*t); k=(X[:,2]>.02)*(e<wide)*(np.abs(X[:,0])<.16); d['c']=np.where(k[:,None],np.asarray(col),d['c']); d['me']=np.where(k,me,d['me']); d['ro']=np.where(k,ro,d['ro'])
def capmark(d,g,im,w=.05,dy=.083): stamp(d,im,0,g.J['eye_l'][1]+dy,w,limit=.25)
def seams(d,col=None):
    """six panels, a stitched rim"""
    u,v=d['u'][:,0],d['u'][:,1]; a=np.abs(((u*6)%1)-0.); a=np.minimum(a,1-a)/6*.58; k=(1-S(.0006,.0016,a*np.clip(1-v*1.6,.12,1)))*.55; k=np.maximum(k,(1-S(.0,.012,np.abs(v-.035)-.002))*.35); d['c']=d['c']*(1-k[:,None]); d['ao']=d['ao']*(1-.5*k)
def bucket(d):
    """a sewn hat: seams at the sides, a stitched top edge and two rows above the brim"""
    X=d['X']; u=d['u'][:,0]; top=X[:,1].max(); a=np.abs(((u*4+.5)%1)-.5)/4*.58; k=(1-S(.0006,.0017,a))*.5*(X[:,1]<top-.012); r=np.hypot(X[:,0],X[:,2]-np.median(X[:,2])); e=np.abs(X[:,1]-(top-.013)); k=np.maximum(k,(1-S(.0006,.0018,e))*.55); lo=X[:,1]-X[:,1].min()-.05*0; k=np.maximum(k,(1-S(.004,.012,np.abs(d['u'][:,1]-.03)))*.28); d['c']=d['c']*(1-k[:,None]); d['ao']=d['ao']*(1-.5*k)
def wrapped(d):
    """a cloth tied round the head: one seam over the middle and soft folds towards the knot"""
    X=d['X']; u,v=d['u'][:,0],d['u'][:,1]; k=(1-S(.0012,.0026,np.abs(X[:,0])))*.55; f=np.sin(u*2*np.pi*7+v*26)*S(.05,.3,np.minimum(u,1-u))*(1-S(.28,.45,v)); d['n']=pa.nrm(d['n']+np.stack([0*f,f*.30,0*f],1)); d['c']=d['c']*(1+.25*f)[:,None]*(1-k[:,None]); b=(1-S(.045,.055,v)); d['c']=d['c']*(1+.5*b)[:,None]; d['c']=d['c']*(1-.6*(np.abs(v-.052)<.006))[:,None]; v=v*2; a=np.minimum(u,1-u)*2*np.pi; f=np.sin(v*26-a*2.1)*np.sin(np.pi*np.clip(v*1.15+.04,0,1))*(.35+.65*np.clip(a/1.6,0,1))+.5*np.sin(v*41-a*3.3+1.)*np.clip(1-v*1.5,0,1)*np.clip(a/1.2,0,1); d['c']=d['c']*(1-.72*np.clip(-f*1.3-.15,0,1)+.55*np.clip(f*1.2-.25,0,1))[:,None]; d['ao']=d['ao']*(1-.45*np.clip(-f*1.3-.15,0,1)); d['ro']=np.full(len(X),.88)
def mark(t,bg=None,fg='#f2f2f4',f='Anton',shape='none',size=420):
    im,dr=pa.canvas(1024,1024)
    if shape=='hex': dr.polygon([(512+470*np.sin(a),512-470*np.cos(a)) for a in np.arange(6)*np.pi/3],outline=fg,width=46,fill=bg)
    if shape=='disc': dr.ellipse([40,40,984,984],fill=bg,outline=fg,width=34)
    if shape=='plate': dr.rounded_rectangle([60,300,964,724],60,fill=bg,outline=fg,width=26)
    b=dr.textbbox((0,0),t,font=pa.font(f,size)); dr.text((512-(b[0]+b[2])/2,512-(b[1]+b[3])/2),t,font=pa.font(f,size),fill=fg); return im
DK=(.012,.012,.014)
def g_(ge,g,sk,sf,caps):
    o=ge.cap(g,sk,DK,front=.036,flatb=.55); e=g.J['eye_l']; hv=np.vstack([q['V'] for q in o]); at=lambda s:np.array([s*.016,e[1]+.083,hv[(np.abs(hv[:,0]-s*.016)<.012)&(np.abs(hv[:,1]-e[1]-.083)<.012)][:,2].max()+.0005]); o+=[ge.ball('Stud',at(s),.0036,ge.SILVER,ge.one('Head'),nu=6,nv=7) for s in(-1,1)]; return dict(head=o)
def h_(p,d,g):
    if p['name']=='Skin_Body': pa.ink(d,g,lo=.45)
    if p['name']=='Hat': seams(d)
add('silence',crown=.006,want={'Cloth_bottom':H('#2f323b')},top=('tee','#131316'),bottom=('baggy','#3b3f49'),shoes=('chelsea','#131315'),skin='#a06a44',hair='buzz',beard='full',mood='angry',race=MIX,loose=(0,420),hook3=h_,gear=g_)
# malachi
def g_(ge,g,sk,sf,caps): return dict(head=ge.cap(g,sk,(.016,.105,.030),front=.036,flatb=.22))
def h_(p,d,g):
    if p['name']=='Skin_Body': pa.ink(d,g,lo=.30,seed=2.)
    if p['name']=='Hat': u=d['u'][:,0]; a=np.minimum(u,1-u)*2*np.pi; k=1-S(.66,.70,a); d['c']=d['c']*(1-k[:,None])+np.array([.70,.70,.68])*k[:,None]; seams(d)
add('malachi',crown=.006,top=('tee','#131316'),bottom=('jeans','#274a86'),shoes=('hightop','#1d55b8',dict(col2='#d8dce6')),skin='#7c4a31',hair='buzz',beard='full',mood='angry',loose=(0,420),hook3=h_,gear=g_,gain={**{k:tuple(1.45*x for x in SKIN) for k in('Skin_Head','Skin_Body','Skin_Torso')},'Cloth_bottom':(.46,.50,.58)},locks=dict(kind='dreads',col='blue',tone=.5,len=.21,where='back',cap=True))
# jlimm
def g_(ge,g,sk,sf,caps): return dict(head=ge.cap(g,sk,(.50,.40,.27),brim=(.018,.015,.014),front=.036,flatb=.15,square=3.2))
def h_(p,d,g):
    if p['name']=='Hat': seams(d); capmark(d,g,mark('JL',fg='#17130f',shape='hex'),.046,.086)
    if p['name']=='Cloth_top': stamp(d,mark('JL',fg='#1a1510',shape='hex'),.085,g.J['spine_05'][1]-.01,.075)
add('jlimm',crown=.006,top=('tee','#d9c7a3'),bottom=('jeans','#2f568f'),shoes=('hightop','#ececf0',dict(col2='#cfcfd4')),race={**MIX,'Heritage_Asian':.2},tone='tan',skin='#c98d62',hair='buzz',hairCol='darkbrown',beard='goatee',mood='calm',paint=dict(brow_color='#150d09'),loose=(0,140),hook3=h_,gear=g_,gain={'Cloth_top':(.78,.74,.66),'Cloth_bottom':(.46,.50,.58)})
# tevin
def g_(ge,g,sk,sf,caps):
    V=ge.necklace(sf,g,.15,off=.006); return dict(head=ge.cap(g,sk,(.42,.010,.014),back=True,front=.046,rear=.006)+ge.glasses(g,sk,ge.BLACK,lens=dict(C=(.008,.008,.010),ro=.06,me=0.),w=.033,h=.0235,p=3.2,r=.0028,fwd=.0300),body=[ge.links('Chain',V,.019,.0125,.0026,ge.SILVER,None,sf),ge.bandon(g,sf,'foreR',.90,.022,.005,ge.GOLD),ge.bandon(g,sf,'foreL',.90,.020,.005,ge.SILVER)])
def h_(p,d,g):
    if p['name']=='Hat': seams(d)
    if p['name']=='Cloth_top': stamp(d,pa.sunset(),0,g.J['spine_05'][1]-.055,.26)
    if p['name']=='Cloth_bottom': pa.rips(d,g)
add('tevin',crown=.006,top=('tee','#2a1f63'),bottom=('jeans','#3766ab'),shoes=('hightop','#d01f2b',dict(col2='#ececf0')),skin='#8f5334',hair='buzz',beard='full',mood='smile',loose=(0,420),hook3=h_,gear=g_,gain={'Cloth_bottom':(.46,.50,.58)})
# klazik
def g_(ge,g,sk,sf,caps):
    V=ge.necklace(sf,g,.235,off=.009); m=V[len(V)//2]; S_=sf['S'][sf['t'].query(m)[1]]; X,Y=np.array([1.,0,0]),np.array([0,1.,0]); R=lambda w,h:[(-w,-h),(w,-h),(w,h),(-w,h)]; a=np.linspace(0,2*np.pi,21)[:-1]; C=lambda x,y,r:[(x+r*np.cos(t),y+r*np.sin(t)) for t in a]; c=m+[0,-.062,.014]
    bx=[ge.slab('Box',R(.0828,.0455),c,X,Y,.0276,ge.GOLD,S_),ge.slab('Box',R(.0469,.0069),c+[0,.0566,0],X,Y,.011,ge.GOLD,S_)]+[ge.slab('Box',C(s*.0497,-.0055,.0276),c+[0,0,.0138],X,Y,.0069,dict(C=(.35,.17,.03),ro=.35,me=1.),S_) for s in(-1,1)]+[ge.slab('Box',C(s*.0497,-.0055,.0124),c+[0,0,.0193],X,Y,.0055,ge.GOLD,S_) for s in(-1,1)]+[ge.slab('Box',R(.0152,.0138),c+[0,.0083,.0138],X,Y,.0069,dict(C=(.30,.14,.025),ro=.4,me=1.),S_)]
    return dict(head=ge.brimhat(g,sk,DK,length=.050,drop=.80,front=.040,rear=.006,crown=-.008,taper=.17,rows=True)+ge.glasses(g,sk,ge.GOLD,lens=dict(C=(.105,.040,.008),ro=.08,me=0.),w=.0330,h=.0250,p=4.6,r=.0030),body=[ge.links('Chain',V,.046,.032,.0074,ge.GOLD,None,sf),ge.bandon(g,sf,'foreL',.90,.040,.0080,ge.GOLD),ge.bandon(g,sf,'foreR',.90,.040,.0080,ge.GOLD)]+bx)
def h_(p,d,g):
    if p['name']=='Cloth_top': pa.sidestripe(d,g,(.72,.42,.03),n=2,w=.011,gap=.024,legs=False); pa.zipper(d,g,col=(.85,.55,.14))
    if p['name']=='Cloth_bottom': pa.sidestripe(d,g,(.72,.42,.03),n=2,w=.009,gap=.020)
h_k=h_
def h_(p,d,g):
    h_k(p,d,g)
    if p['name']=='Hat': bucket(d); capmark(d,g,mark('K',fg='#e0a92e',shape='none',size=900,f='ArchivoBlack'),.030,.078)
add('klazik',crown=.006,top=('longsleeve','#111113',dict(fit=15)),bottom=('joggers','#121215'),shoes=('hightop','#caa02c',dict(col2='#1a1a1e')),body={**FIT,'Body_Fat':.15},skin='#85502f',hair='buzz',beard='full',mood='calm',loose=(0,420),hook3=h_,gear=g_)
# royce
def g_(ge,g,sk,sf,caps):
    V=ge.necklace(sf,g,.13,off=.005); o=ge.brimhat(g,sk,(.50,.49,.54),length=.052,drop=.78,front=.042,rear=.008,crown=-.008,taper=.17,rows=True); ey=g.J['eye_l'][1]; o+=[ge.ring('Ring',*ge.on(o[0],a_,ey+.083),.0052,.0011,ge.STEEL,ge.one('Head')) for a_ in(24,42,-120,-138)]+[ge.ball('Snap',ge.on(o[0],a_,ey+.083,.0002)[0],.0042,dict(C=(.02,.02,.025),ro=.9,cls=0.),ge.one('Head'),nu=5,nv=7,sq=(1,1,.3)) for a_ in(24,42)]; return dict(head=o,body=[ge.links('Chain',V,.013,.009,.0018,ge.SILVER,None,sf),ge.bandon(g,sf,'foreL',.90,.016,.0045,ge.SILVER),ge.bandon(g,sf,'foreL',.90,.030,.0065,dict(C=(.5,.5,.52),ro=.25,me=1.))])
def h_(p,d,g):
    if p['name']=='Cloth_top': X=d['X']; y0=g.J['neck_01'][1]; r=np.hypot(X[:,0],X[:,2]); k=(r<.125)&(X[:,1]>y0-.045); mix(d,k*(np.abs(X[:,1]-(y0-.040))<.0022),(.07,.07,.09)); q=(d['N'][:,2]>0)*(np.abs(X[:,0])<.019)*(X[:,1]>y0-.17)*(X[:,1]<y0-.03); mix(d,q*(np.abs(np.abs(X[:,0])-.016)<.0012),(.25,.25,.28)); mix(d,q*(np.hypot(X[:,0],((X[:,1]-y0+.05)%.045)-.0225)<.0042),(.05,.05,.06))
h_r=h_
def h_(p,d,g):
    h_r(p,d,g)
    if p['name']=='Hat': bucket(d)
add('royce',crown=.006,top=('tee','#eceaf0',dict(fit=-5)),bottom=('chinos','#e6e5ea'),shoes=('hightop','#eeeef2',dict(col2='#c9c9d0')),body=SLIM,race=MIX,tone='tan',skin='#bd7a4c',hair='buzz',beard='goatee',mood='cocky',loose=(0,90),hook3=h_,gear=g_,gain={'Cloth_top':WHITE,'Cloth_bottom':WHITE})
# roro
def g_(ge,g,sk,sf,caps): return dict(head=ge.cap(g,sk,DK,front=.038,flatb=.60,box=2.45))
def h_(p,d,g):
    if p['name']=='Hat': seams(d); capmark(d,g,mark('RR',fg='#e8e8ee',size=560),.030,.084)
    if p['name']=='Cloth_top':
        pa.zipper(d,g); pa.sidestripe(d,g,(.62,.62,.65),n=2,w=.010,gap=.023,legs=False); X=d['X']; y=g.J['spine_05'][1]-.005; f=(d['N'][:,2]>0)*(np.abs(X[:,0])>.018)*(np.abs(X[:,0])<.15); z=X[:,1]-(y+(np.abs(X[:,0])-.02)*.42); mix(d,f*(np.abs(z)<.011),(.64,.64,.67)); mix(d,f*(np.abs(z+.024)<.005),(.05,.36,.46))
    if p['name']=='Cloth_bottom': pa.sidestripe(d,g,(.62,.62,.65),n=2,w=.008,gap=.019)
add('roro',crown=.006,top=('longsleeve','#111114',dict(fit=10)),bottom=('joggers','#121216'),shoes=('hightop','#18181c',dict(col2='#dcdce0')),body=SLIM,race={**MIX,'Heritage_Asian':.35},tone='tan',skin='#a8663f',hair='buzz',beard='none',mood='angry',hook3=h_,gear=g_)
# dj bryan
def g_(ge,g,sk,sf,caps): return dict(head=ge.cap(g,sk,DK,back=True,front=.042,rear=.006,gap=(.040,.020,.012)),body=ge.phones(g,sf,dict(C=(.66,.65,.67),ro=.3),dict(C=(.60,.60,.62),ro=.35))+[ge.bandon(g,sf,l,.88,.055,.004,dict(C=DK,ro=.95,cls=.09)) for l in('foreR','foreL')])
def h_(p,d,g):
    if p['name']=='Hat': seams(d)
    if p['name']=='Cloth_top': stamp(d,pa.bars(),0,g.J['spine_05'][1]-.075,.27)
add('djbryan',crown=.006,top=('tee','#121215'),bottom=('cargos','#3c4a2c'),shoes=('hightop','#1f4fb0',dict(col2='#ececf0')),body={**FIT,'Body_Fat':.2},race=CAUC,tone='light',skin='#d8a080',hair='buzz',hairCol='brown',beard='short',mood='angry',tex=('coil','strand'),paint=dict(brow_color='#3a2416',brow_thick=.7),loose=(0,420),hook3=h_,gear=g_,gain={k:PALE for k in('Skin_Head','Skin_Body','Skin_Torso')},beardcol=(.060,.028,.014))
# beezy
def g_(ge,g,sk,sf,caps): return dict(head=ge.cap(g,sk,DK,brim=DK,under=(.30,.29,.28),front=.046,flatb=.10,square=3.4,tilt=.08)+ge.earring(g,sk,dict(C=(.9,.9,.95),ro=.12,me=1.)))
def bolt(): im,dr=pa.canvas(700,1024); dr.polygon([(420,40),(140,560),(330,560),(250,984),(590,420),(390,420),(560,40)],fill='#8fe21f',outline='#1c2b08',width=14); return im
def h_(p,d,g):
    if p['name']=='Hat': seams(d)
    if p['name']=='Cloth_under': stamp(d,bolt(),0,g.J['spine_05'][1]-.05,.10)
    if p['name']=='Cloth_top': y=d['X'][:,1]; t,r,a=pa.arm_t(g,d['X']); q=np.where(t>.2,t*.34,y)/.052; w=np.abs(np.sin(q*np.pi)); d['c']=d['c']*(.55+.6*w**.6)[:,None]; d['ao']=d['ao']*(.45+.55*w**.5); k=np.cos(q*np.pi)*np.sign(np.sin(q*np.pi))*np.clip(1.15-w,0,1)*.9; d['n']=pa.nrm(d['n']+np.stack([0*k,k,0*k],1)); d['ro']=np.full(len(y),.55); d['cls']=np.full(len(y),0.); rim(d,g,.040,.060,(.55,.55,.57),.005,1.,.35)
add('beezy',crown=.006,top=('shirt','#4b5a2a',dict(fit=25,fab='nylon')),wear2=dict(wear=dict(top=dict(k='hoodie',col='#8d8d95',fit=-15),bottom=dict(k='cargos',col='#55552f'))),second=('Cloth_top',),hood=True,open=front(.066,.098),bottom=('cargos','#55552f'),shoes=('hightop','#ececf0',dict(col2='#cfcfd4')),skin='#8d5333',hair='buzz',beard='goatee',mood='cocky',loose=(0,160),hook3=h_,gear=g_,gain={**{k:tuple(1.20*x for x in SKIN) for k in('Skin_Head','Skin_Body','Skin_Torso')}})
# capone
def g_(ge,g,sk,sf,caps): V=ge.necklace(sf,g,.17,off=.006); return dict(head=ge.cap(g,sk,(.011,.036,.18),brim=None,under=(.30,.30,.33),front=.041,flatb=.45),body=[ge.links('Chain',V,.012,.008,.0017,ge.GOLD,None,sf)])
def h_(p,d,g):
    if p['name']=='Hat': seams(d); capmark(d,g,mark('C',fg='#f4f4f8',size=900,f='ArchivoBlack'),.050,.086)
    if p['name']=='Cloth_top': stamp(d,pa.car(),0,g.J['spine_05'][1]-.075,.27)
add('capone',crown=.006,top=('tee','#1a2748'),bottom=('jeans','#2f5a9e'),shoes=('hightop','#2158b8',dict(col2='#ececf0')),body={**FIT,'Body_Fat':.15},race=CAUC,tone='light',skin='#d6a082',hair='buzz',hairCol='brown',beard='short',mood='angry',tex=('coil','strand'),paint=dict(brow_color='#3c2617',brow_thick=.6),loose=(0,420),hook3=h_,gear=g_,gain={**{k:PALE for k in('Skin_Head','Skin_Body','Skin_Torso')},'Cloth_bottom':(.46,.50,.58)},beardcol=(.085,.036,.015))
# big d
def g_(ge,g,sk,sf,caps): return dict(head=ge.cap(g,sk,DK,front=.037,flatb=.22,square=3.))
def h_(p,d,g):
    if p['name']=='Hat': seams(d); capmark(d,g,mark('BIG D',bg='#3a3b40',fg='#c9cad0',shape='plate',size=250),.045,.080)
    if p['name']=='Cloth_top': d['cls']=np.zeros(len(d['cls'])); d['ro']=np.full(len(d['ro']),.34); rim(d,g,.085,.120,(.55,.55,.57),.006,1.,.3)
    if p['name']=='Cloth_bottom': pa.rips(d,g,at=((.13,.78,.036),(-.15,.66,.036),(.16,.50,.03)))
add('bigd',crown=.006,top=('shirt','#131316',dict(fit=40,fab='leather')),wear2=dict(wear=dict(top=dict(k='hoodie',col='#d98c86',fit=-10),bottom=dict(k='jeans',col='#4a4e58'))),second=('Cloth_top',),hood=True,open=front(.085,.120),bottom=('jeans','#4a4e58'),shoes=('chelsea','#6a3a1c'),body=BIG,face={**HERO,'Face_Fat':.35,'Jaw_Width':.65},skin='#96563a',hair='buzz',beard='full',mood='angry',loose=(0,420),hook3=h_,gear=g_,gain={**{k:tuple(1.35*x for x in SKIN) for k in('Skin_Head','Skin_Body','Skin_Torso')},'Cloth_under':(.74,.62,.60)})
# otb kb
def g_(ge,g,sk,sf,caps): return dict(head=ge.brimhat(g,sk,DK,length=.092,drop=.06,front=.040,rear=.014,crown=.008,taper=.12,pinch=.016,curl=.020,band=dict(C=(.05,.028,.016),ro=.5)))
def h_(p,d,g):
    if p['name']=='Cloth_top': pa.camo(d,[(.16,.16,.15),(.055,.058,.055),(.30,.30,.28),(.012,.012,.013)],s=.050); rim(d,g,.075,.105,(.012,.012,.013),.008)
add('otbkb',crown=.006,top=('shirt','#7a7a74',dict(fit=40,fab='canvas')),wear2=dict(wear=dict(top=dict(k='hoodie',col='#121214',fit=-15),bottom=dict(k='cargos',col='#2c3024'))),second=('Cloth_top',),hood=True,open=front(.075,.105),bottom=('cargos','#2c3024'),shoes=('chelsea','#1c1a17'),body=BIG,face={**HERO,'Face_Fat':.3,'Jaw_Width':.6},race=MIX,tone='tan',skin='#a96f4b',hair='buzz',beard='full',mood='angry',tex=('coil','strand'),loose=(0,420),grey=((.17,.165,.16),-.040,-.120,.72),hook3=h_,gear=g_)
# dna
def g_(ge,g,sk,sf,caps):
    V=ge.necklace(sf,g,.17,off=.006); m=V[len(V)//2]; S_=sf['S'][sf['t'].query(m)[1]]; a=np.linspace(0,2*np.pi,9)[:-1]; return dict(head=ge.cap(g,sk,(.42,.27,.12),front=.044,rear=.004,length=.046,flatb=.75,tall=.002,off=.013,box=2.1,soft=.004)+ge.glasses(g,sk,dict(C=(.022,.012,.008),ro=.25),w=.0325,h=.0275,p=2.9,r=.0025,fwd=.0310),body=ge.bow(g,sf,dict(C=(.45,.25,.06),ro=.55,cls=.09))+[ge.tube('Cord',V,.0016,ge.GOLD,None,nv=6),ge.slab('Medal',[(.016*np.cos(t),.019*np.sin(t)) for t in a],m+[0,-.021,.006],np.array([1.,0,0]),np.array([0,1.,0]),.006,ge.SILVER,S_)])
def h_(p,d,g):
    if p['name']=='Cloth_top': X=d['X']; t=np.clip((g.J['neck_01'][1]-X[:,1])/.55,0,1); e=np.abs(X[:,0])-(.050+.030*t); lap=(X[:,2]>.02)*(e<.052*(1-t*1.9))*(t<.50)*(np.abs(X[:,0])<.14); d['c']=d['c']*(1-.14*lap[:,None]); d['c']=np.where(((X[:,2]>.02)*(np.abs(e-.052*(1-t*1.9))<.0018)*(t<.50))[:,None]>0,d['c']*.35,d['c'])
    if p['name']=='Hat': pa.plaid(d,(.42,.27,.12),(.30,.19,.085),(.55,.38,.20),.022)
add('dna',crown=.006,top=('shirt','#b98a4c',dict(fit=30,fab='cord',length=8)),wear2=dict(wear=dict(top=dict(k='shirt',col='#d98a78',fit=-40),bottom=dict(k='chinos',col='#4b331d'))),second=('Cloth_top',),open=front(.050,.080),bottom=('chinos','#4b331d'),shoes=('chelsea','#a5763c'),body={**SLIM,'Body_Muscle':.45,'Body_Fat':.1},face={**HERO,'Jaw_Width':.25,'Age_Plus':.5},skin='#9a6540',hair='buzz',hairCol='grey',beard='short',mood='smile',beardcol=(.20,.195,.19),tex=('coil','coil'),loose=(0,300),paint=dict(brow_color='#4a4644',brow_thick=.5),hook3=h_,gear=g_,gain={'Cloth_under':(.72,.66,.62),'Cloth_top':(.72,.68,.62)})
# tuff laun
def g_(ge,g,sk,sf,caps):
    V=ge.necklace(sf,g,.20,off=.006); m=V[len(V)//2]; S_=sf['S'][sf['t'].query(m)[1]]; X,Y=np.array([1.,0,0]),np.array([0,1.,0]); R_=dict(C=(.42,.012,.018),ro=.95,cls=.09); return dict(head=ge.cap(g,sk,DK,back=True,front=.043,rear=.006)+ge.glasses(g,sk,ge.BLACK,lens=dict(C=(.008,.008,.010),ro=.06,me=0.),w=.0350,h=.0245,p=4.6,r=.0030,gap=.0355),body=[ge.links('Chain',V,.014,.010,.0021,dict(C=(.16,.16,.17),ro=.3,me=1.),None,sf),ge.slab('Cross',ge.cross(0,.030,.018,.0048),m+[0,-.032,.007],X,Y,.006,ge.SILVER,S_)]+[ge.bandon(g,sf,l,.86,.065,.005,R_) for l in('foreR','foreL')])
def h_(p,d,g):
    if p['name']=='Hat': seams(d)
    if p['name']=='Skin_Body': pa.legwear(d,g,(.012,.012,.014),.60,.115)
    if p['name']=='Cloth_bottom': y=d['X'][:,1]; mix(d,(y<y.min()+.034)*(y>y.min()+.012),(.50,.014,.020)); pa.sidestripe(d,g,(.50,.014,.020),n=1,w=.016)
add('tufflaun',crown=.006,top=('tee','#e9e8ee',dict(fit=5)),bottom=('shorts','#0f7f76'),shoes=('hightop','#ececf0',dict(col2='#7a4cc0')),race=MIX,skin='#a5623d',hair='buzz',beard='goatee',mood='angry',loose=(0,110),hook3=h_,gear=g_,gain={'Cloth_top':WHITE,'Cloth_bottom':(.7,.8,.8)},locks=dict(kind='braids',n=2,len=.25,where='sides',cap=True))
# unc ridikolous
def g_(ge,g,sk,sf,caps): V=ge.necklace(sf,g,.17,off=.007); return dict(head=ge.cap(g,sk,(.66,.65,.62),brim=None,under=(.10,.09,.12),front=.039,flatb=.25,square=3.)+ge.glasses(g,sk,ge.BLACK,lens=dict(C=(.008,.008,.010),ro=.06,me=0.),w=.031,h=.021,p=3.,r=.0024),body=[ge.links('Chain',V,.020,.0135,.0029,ge.GOLD,None,sf),ge.bandon(g,sf,'foreR',.90,.020,.005,ge.GOLD)])
def h_(p,d,g):
    if p['name']=='Hat': seams(d); capmark(d,g,mark('U',bg='#15130f',fg='#e7b23a',shape='plate',size=420),.054,.086)
    if p['name']=='Cloth_top': mix(d,np.ones(len(d['X'])),(.30,.008,.016)); pa.flowers(d,(.05,.16,.06),(.86,.50,.06),(.60,.10,.02))
add('uncridikolous',crown=.006,top=('resort','#a8182a',dict(fit=25,sleeves=-20)),wear2=dict(wear=dict(top=dict(k='tee',col='#121214',fit=-25),bottom=dict(k='jeans',col='#3a69ad'))),second=('Cloth_top',),open=front(.045,.075),bottom=('jeans','#3a69ad'),shoes=('hightop','#d01f2b',dict(col2='#ececf0')),body=SLIM,race=AFRO,skin='#925433',hair='buzz',beard='none',mood='smile',hook3=h_,gear=g_,gain={'Cloth_bottom':(.46,.50,.58)},locks=dict(kind='dreads',n=46,len=.42,where='all',cap=True))

# ==== long hair, robes and the women
FEM=dict(Body_Muscle=.45,Shape_Hips=.35,Shape_Waist=-.35,Shape_Chest=.25,Legs_Muscle=.35,Arms_Muscle=.10)
LADY=dict(Eyes_Size=.45,Eyes_Open=.20,Lips_Upper=.35,Lips_Lower=.35,Cheek_Bones=.45,Jaw_Width=-.15,Chin_Width=-.10,Nose_Width=-.10,Forehead_Height=-.30,Brow_Angle=-.10)
def made(lip='#8a3a34',**k): return dict(brow_thick=.15,brow_dense=.9,brow_tilt=.6,brow_gap=-.1,brow_up=0,lid_line=.9,lid_wing=.6,lash_length=.7,lip_color=lip,lip_strength=.75,lip_gloss=.4,lip_edge=.4,blush=.2,contour=.3,under_eye=0,lid_line_lower=.35,**k)
def scar(ge,g,sf,drop,m,pend=None,links=None):
    V=ge.necklace(sf,g,drop,off=.005); c=V[len(V)//2]; S_=sf['S'][sf['t'].query(c)[1]]; o=[ge.links('Chain',V,*links,m,None,sf) if links else ge.tube('Chain',V,.0017,m,None,nv=6)]; return o+([ge.slab('Pend',pend,c+[0,min(y for x,y in pend)*-1*-1-.002,.007],np.array([1.,0,0]),np.array([0,1.,0]),.005,m,S_)] if pend else [])
# unc lu
def g_(ge,g,sk,sf,caps): a=np.linspace(0,2*np.pi,25)[:-1]; return dict(head=[ge.slick(g,sk,(.012,.009,.008),parts=15,front=.068)]+ge.earring(g,sk,dict(C=(.9,.9,.95),ro=.12,me=1.)),body=scar(ge,g,sf,.235,ge.GOLD,[(.030*np.cos(t),.030*np.sin(t)) for t in a],(.020,.0135,.0029)))
def h_(p,d,g):
    if p['name']=='Cloth_top': rim(d,g,.070,.095,(.55,.55,.60),.004)
add('unclu',top=('shirt','#e9e8ef',dict(fit=30,sleeves=-40)),wear2=dict(wear=dict(top=dict(k='tank',col='#ecebf0',fit=-30),bottom=dict(k='wide',col='#a0906a'))),second=('Cloth_top','Skin_Body'),open=front(.070,.095),bottom=('wide','#a0906a'),shoes=('court','#ececf0',dict(col2='#e39a9c')),body=BIG,skin='#7c452d',hair='buzz',beard='goatee',mood='calm',loose=(0,200),hook3=h_,gear=g_,gain={'Cloth_top':WHITE,'Cloth_under':WHITE,'Cloth_bottom':(.66,.64,.60)},locks=dict(kind='braids',len=.18,where='back',w=.0120))
# amtrak
def h_(p,d,g):
    if p['name']=='Cloth_top': X=d['X']; t,r,a=pa.arm_t(g,X); u=np.where(t>.15,t*.30+.01,X[:,1]-.02)/.092; mix(d,S(-.06,.06,np.sin(u*np.pi*2)),(.20,.115,.060))
add('amtrak',top=('hoodie','#d9c6a2'),bottom=('chinos','#3c3a22'),shoes=('hightop','#b3161c',dict(col2='#ececf0')),body=SLIM,skin='#83492c',hair='buzz',beard='goatee',mood='angry',line=(-.4,-.2),loose=(0,120),hook3=h_,gain={'Cloth_top':(.72,.66,.56),'Cloth_bottom':(.66,.66,.60)},gear=lambda ge,g,sk,sf,caps:dict(head=[ge.slick(g,sk,(.012,.009,.008),parts=17,front=.060)]),locks=dict(kind='dreads',len=.44,where='all',w=.0125))
# arnold
def h_(p,d,g):
    if p['name']=='Cloth_top':
        X=d['X']; t,r,a=pa.arm_t(g,X); mix(d,np.ones(len(X)),(.016,.032,.085)); arm=t>.25; mix(d,arm*S(.66,.68,t),(.80,.20,.020)); mix(d,arm*(S(.58,.595,t)-S(.63,.645,t)),(.62,.62,.64)); mix(d,arm*(S(.47,.485,t)-S(.52,.535,t)),(.70,.17,.018)); s=g.J['spine_05'][1]; stamp(d,pa.words('10','Anton',470,'#f2f2f4','#e2571a',26,w=800,h=640),0,s-.055,.23); stamp(d,pa.words('10','Anton',470,'#f2f2f4','#e2571a',26,w=800,h=640),0,s-.06,.27,side=-1); y0=g.J['neck_01'][1]; mix(d,(X[:,1]>y0-.040)*(np.hypot(X[:,0],X[:,2])<.125),(.70,.17,.018))
add('arnold',top=('longsleeve','#1a2444',dict(fit=20)),bottom=('joggers','#a5a5a8'),shoes=('runner','#8f8f96',dict(col2='#d98a94')),body={**FIT,'Body_Fat':.2},skin='#935838',hair='buzz',beard='short',mood='smile',line=(-.3,-.1),loose=(0,260),hook3=h_,gain={'Cloth_top':(.9,.9,.9),'Cloth_bottom':(.64,.64,.66)},gear=lambda ge,g,sk,sf,caps:dict(head=[ge.slick(g,sk,(.012,.009,.008),parts=17,front=.060)]),locks=dict(kind='dreads',len=.30,where='all',w=.0118))
# jkilla
def sequins(d,base=(.10,.10,.11)):
    from scipy.spatial import cKDTree
    X=d['X']; R=np.random.default_rng(3); st=.0052; lo=X.min(0)-.01; n=np.ceil((X.max(0)+.01-lo)/st).astype(int); G=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3)*st+lo; G=G[cKDTree(X[::40]).query(G,distance_upper_bound=st*2,workers=2)[0]<9]; G=G+R.uniform(-.3,.3,G.shape)*st; dd,i=cKDTree(G).query(X,workers=2); tl=R.normal(0,.42,(len(G),3))[i]; d['n']=pa.nrm(d['n']+tl); v=R.random(len(G))[i]; k=dd<st*.52; d['c']=np.where(k[:,None],np.array([.62,.62,.68])*(.35+.9*v)[:,None],np.array(base)*.2); d['me']=np.where(k,1.,0.); d['ro']=np.where(k,.26,.8); d['cls']=np.zeros(len(X))
def g_(ge,g,sk,sf,caps): return dict(head=ge.durag(g,sk,(.0075,.0075,.009)),body=scar(ge,g,sf,.20,ge.SILVER,ge.cross(0,.036,.022,.0055),(.013,.009,.0019)))
def h_(p,d,g):
    if p['name']=='Hat': wrapped(d)
    if p['name']=='Cloth_top': sequins(d)
    if p['name']=='Cloth_under': im=pa.words('J','Anton',640,'#8b4bff','#1a0b33',14,w=700,h=900); stamp(d,im,0,g.J['spine_05'][1]-.07,.15)
    if p['name']=='Cloth_bottom': d['cls']=np.zeros(len(d['cls'])); d['ro']=np.full(len(d['ro']),.30)
add('jkilla',crown=.006,top=('shirt','#222226',dict(fit=25)),wear2=dict(wear=dict(top=dict(k='tee',col='#121214',fit=-25),bottom=dict(k='slim',col='#101013'))),second=('Cloth_top',),open=front(.062,.085),bottom=('slim','#101013'),shoes=('hightop','#1a1a1e',dict(col2='#9a9aa2')),body=SLIM,skin='#8d5230',hair='buzz',beard='goatee',mood='smile',loose=(0,110),hook3=h_,gear=g_,want={'Cloth_bottom':(.018,.018,.022)},locks=dict(kind='dreads',len=.46,where='all',cap=True,w=.0118))
# ej swavv
def g_(ge,g,sk,sf,caps):
    q,c=ge.afro(g,sk,(.060,.026,.013),R=.062,front=.084); P,c2,az=ge.shell(g,sk,off=.0078,front=.040,back=-.006); P1,_,_=ge.shell(g,sk,off=.0090,front=.086,back=.036); b=ge.sheet('BandH',np.stack([P[0]+(P1[0]-P[0])*t+ge.nrm(P[0]-c2)*.0034*np.sin(np.pi*t)**.6 for t in np.linspace(0,1,8)],0),dict(C=(.010,.010,.012),ro=.95,cls=.09),ge.one('Head'),uvs=(.12,1.),dens=1.3); N0=(b['V']-c2); b['N']=np.where((b['N']*N0).sum(1,keepdims=True)<0,-b['N'],b['N']); b['F']=ge.face(b['V'],b['N'],b['F'])
    return dict(head=[q,b]+ge.glasses(g,sk,dict(C=(.030,.30,.085),ro=.25),lens=dict(C=(.008,.016,.012),ro=.07,me=0.),w=.0330,h=.0245,p=4.8,r=.0046),body=[ge.bandon(g,sf,'foreR',.90,.016,.005,ge.GOLD),ge.bandon(g,sf,'foreR',.84,.014,.005,dict(C=(.03,.02,.015),ro=.5)),ge.bandon(g,sf,'foreL',.90,.022,.006,ge.SILVER)],curls=(q,dict(n=560,rad=.0078,tube=.0026,turn=1.15,nu=8,gap=1.05)))
def h_(p,d,g):
    if p['name']=='Cloth_top': d['cls']=np.zeros(len(d['cls'])); d['ro']=np.full(len(d['ro']),.33)
    if p['name']=='BandH': r_=np.sin(d['u'][:,0]*2*np.pi*58); d['c']=np.maximum(d['c'],.014)*(.62+.62*np.clip(r_+.35,0,1))[:,None]; d['ao']=d['ao']*(.7+.3*np.clip(r_+.5,0,1))
add('ejswavv',top=('resort','#131417',dict(fit=5,sleeves=-25,fab='leather')),bottom=('jeans','#262c3a'),shoes=('hightop','#16302a',dict(col2='#5cc98e')),body=SLIM,race=MIX,tone='tan',skin='#a66b45',hair='buzz',hairCol='darkbrown',beard='goatee',mood='cocky',loose=(0,110),hook3=h_,gear=g_,want={'Cloth_bottom':H('#252b39')})
# neil
def g_(ge,g,sk,sf,caps): return dict(head=ge.glasses(g,sk,dict(C=(.02,.014,.012),ro=.3),w=.0315,h=.0235,p=3.4,r=.0024,fwd=.0300),body=[ge.bandon(g,sf,l,.88,.050,.004,dict(C=DK,ro=.95,cls=.09)) for l in('foreR','foreL')])
def h_(p,d,g):
    if p['name']=='Skin_Body': pa.ink(d,g,lo=.05,seed=4.)
    if p['name']=='Cloth_top': im=pa.words('7','Anton',640,'#8a4dff','#16091f',14,w=600,h=900,skew=.12); stamp(d,im,0,g.J['spine_05'][1]-.11,.13)
add('neil',top=('tank','#121215',dict(fit=-20)),bottom=('shorts','#33323a'),shoes=('hightop','#5b2fa8',dict(col2='#1a1820')),race=CAUC,tone='light',skin='#cc8a64',hopt=dict(len=95,vol=120,curl=8),hcol='#5a2012',hairCol='auburn',beard='short',mood='snarl',tex=('strand','strand'),fade=dict(front=.072,back=.072,soft=.05),loose=(1100,360),fly=(.020,.009),wide=(1.,.5),haircol=(.19,.040,.014),beardcol=(.16,.040,.014),line=(-.4,-.5),paint=dict(brow_color='#4a1f10',brow_thick=.7),hook3=h_,gear=g_,gain={k:PALE for k in('Skin_Head','Skin_Body','Skin_Torso')})
# diamond
def g_(ge,g,sk,sf,caps):
    y=g.J['spine_01'][1]+.030; b,z=ge.beltring(g,sf,y,.040,.007,dict(C=(.012,.012,.014),ro=.8,cls=.09)); S_=np.zeros(len(ge.SLOTS)); S_[ge.SI['Pelvis']]=.7; S_[ge.SI['Lumbar']]=.3; o=[b,ge.ball('Knot',np.array([0,y,z+.004]),.021,dict(C=(.012,.012,.014),ro=.8,cls=.09),S_,sq=(1.3,.95,.7))]
    for s in(-1,1): t=np.linspace(0,1,9)[:,None]; P=np.array([s*.010,y-.006,z+.006])+t*np.array([s*.060,-.22,.016]); o.append(ge.tube('Tail',P,.017,dict(C=(.012,.012,.014),ro=.8,cls=.09),S_,nv=7,flat=.16,up=[0,.05,1.]))
    o+=ge.lapels(g,sf,y+.012,m=dict(C=(.74,.73,.76),ro=.9,cls=.09)); return dict(body=o)
def h_(p,d,g):
    if p['name']=='Cloth_top':
        X,N=d['X'],d['N']; y0=g.J['neck_01'][1]-.030; yb=g.J['spine_01'][1]+.042; u=(y0-X[:,1])/(y0-yb); v=S(0,.004,(.066-.151*u.clip(0,1)**1.05)-np.abs(X[:,0]))*(u<.46)*(N[:,2]>-.2)*(X[:,1]<y0+.075)*(X[:,2]>g.J['neck_01'][2]-.02); mix(d,v,(.56,.30,.17),.5,0.); d['cls']=np.where(v>.5,.49,d['cls']); flat=pa.nrm(np.einsum('nij,nj->ni',d['G3i'],N)); d['n']=pa.nrm(d['n']*(1-v[:,None])+flat*v[:,None]); w=.5+.5*np.sin(X[:,0]*2100)*np.sin(X[:,1]*2100); d['c']=d['c']*(1-.10*w*(1-v))[:,None]
add('diamond',top=('longsleeve','#eceaf0',dict(fit=60,length=22,sleeves=-22,fab='canvas')),bottom=('wide','#eceaf0',dict(length=-25)),shoes=('none','#111111'),body=SLIM,race=ASIA,tone='light',skin='#d5a173',hopt=dict(len=75,vol=40,curl=0),hcol='#0e0d10',hairCol='black',beard='none',mood='angry',tex=('strand','strand'),loose=(900,0),bangs=260,fly=(.014,.009),wide=(.95,.5),line=(-.6,0),paint=dict(brow_thick=.5),hook3=h_,gear=g_,gain={**{k:PALE for k in('Skin_Head','Skin_Body','Skin_Torso')},'Cloth_top':WHITE,'Cloth_bottom':WHITE})
# ---- aelo
def g_(ge,g,sk,sf,caps):
    V=sk['V']; top=V[:,1].max(); m=np.abs(V[:,1]-g.J['eye_l'][1]+.01)<.012; zc=(V[m,2].min()+V[m,2].max())/2; ties=[]; t=np.linspace(0,2*np.pi,19)[:-1]
    for s in(-1,1): ax=pa.nrm(np.array([s*.9,.75,-.15])); u=pa.nrm(np.cross(ax,[0,0,1.])); v=np.cross(ax,u); c=np.array([s*.062,top-.012,zc-.017])+ax*.019; ties+=[ge.tube('Tie',c+ax*o_+np.outer(np.cos(t),u)*.0205+np.outer(np.sin(t),v)*.0205,.0036,ge.GOLD,ge.one('Head'),nv=6,closed=True) for o_ in(0.,.0062)]
    return dict(head=[ge.slick(g,sk,(.014,.009,.007),parts=19,front=.072,root=[0,top,0])]+ties+ge.earring(g,sk,ge.GOLD,hoop=.026))
def h_(p,d,g):
    if p['name']=='Cloth_top': im,dr=pa.canvas(1024,360); dr.polygon([(60,250),(620,120),(960,60),(940,130),(640,190),(80,300)],fill='#e9b93a'); dr.polygon([(600,120),(700,60),(760,210),(660,230)],fill='#c98f22'); stamp(d,im,.0,g.J['spine_05'][1]-.055,.20)
add('aelo',sex='female',top=('tee','#131316',dict(fit=-15)),bottom=('wide','#e3b512'),shoes=('hightop','#1a1a1e',dict(col2='#8a8a90')),body=FEM,face=LADY,race=AFRO,skin='#96552f',hair='buzz',mood='angry',paint=made('#7a3a32'),hook3=h_,gear=g_,gain={**{k:tuple(1.45*x for x in SKIN) for k in('Skin_Head','Skin_Body','Skin_Torso')},'Cloth_bottom':(.80,.72,.55)},locks=dict(kind='dreads',style='tails',sides=(1,-1),len=.32,n=26,w=.0122))
# ---- bae tresy
def g_(ge,g,sk,sf,caps): return dict(head=[ge.slick(g,sk,(.016,.010,.007),parts=21,front=.073)]+ge.earring(g,sk,ge.GOLD,hoop=.028),body=scar(ge,g,sf,.14,ge.GOLD,ge.cross(0,.024,.015,.0038)))
add('baetresy',sex='female',top=('tee','#e9e8ee',dict(fit=-20)),bottom=('jeans','#8db4e0'),shoes=('hightop','#ececf0',dict(col2='#cfcfd4')),body=FEM,face=LADY,race=MIX,tone='brown',skin='#a0603a',hair='buzz',mood='cocky',paint=made('#a81f2c'),gear=g_,hook3=lambda p,d,g:pa.rips(d,g) if p['name']=='Cloth_bottom' else None,gain={'Cloth_top':WHITE,'Cloth_bottom':(.60,.64,.72)},locks=dict(kind='braids',style='tails',sides=(0,),len=.62,n=26,w=.0098,col='honey',tones=(.1,.15,.2,.9,.95)))
# ---- alicia monee
def g_(ge,g,sk,sf,caps):
    b_=ge.bun(g,sk,(.50,.30,.10)); return dict(head=[ge.slick(g,sk,(.30,.175,.062),front=.072,root=[0,sk['V'][:,1].max()+.02,-.02])]+ge.earring(g,sk,ge.GOLD,hoop=.030),body=scar(ge,g,sf,.13,ge.GOLD,None,(.016,.011,.0024)))
def h_(p,d,g):
    if p['name']=='Cloth_top': pa.plaid(d,(.020,.20,.075),(.70,.42,.03),(.012,.012,.012)); rim(d,g,.072,.10,(.012,.012,.013),.006)
    if p['name']=='Cloth_bottom': pa.sidestripe(d,g,(.72,.45,.08),n=1,w=.010)
add('aliciamonee',sex='female',top=('shirt','#3a7a4a',dict(fit=25)),wear2=dict(wear=dict(top=dict(k='tank',col='#121214',fit=-30),bottom=dict(k='slim',col='#0f5a34'))),second=('Cloth_top','Skin_Body'),open=front(.072,.10),bottom=('slim','#0f5a34'),shoes=('hightop','#c79a2a',dict(col2='#3a2a10')),body={**FEM,'Shape_Hips':.5,'Body_Muscle':.6},face=LADY,race=MIX,tone='brown',skin='#a8653c',hair='buzz',hairCol='blonde',mood='angry',paint={**made('#9c2230'),'brow_color':'#3a2212'},hook3=h_,gear=g_,want={'Cloth_bottom':H('#0f5a34')},locks=dict(kind='mane',ring=1.,col='blonde',len=.30,vol=.062,w=.0120,R=.0125,turn=.062,n=(44,38,26),face=.95),gain={k:tuple(1.42*x for x in SKIN) for k in('Skin_Head','Skin_Body','Skin_Torso')})
# ---- ember
def g_(ge,g,sk,sf,caps): return dict(head=[ge.slick(g,sk,(.085,.016,.008),front=.079)]+ge.earring(g,sk,ge.GOLD,hoop=.020),body=[])
def gloves(d,g,col,t0=1.86):
    t,r,a=pa.arm_t(g,d['X']); m=(t>t0)&(r<.14); w=np.min([np.linalg.norm(d['X']-g.J['hand_'+l],axis=1) for l in'lr'],0)<.16; m|=w; d['c']=np.where(m[:,None],np.asarray(col)*d['ao'].clip(.45,1)[:,None],d['c']); d['cls']=np.where(m,0.,d['cls']); d['ro']=np.where(m,.42,d['ro'])
def h_(p,d,g):
    if p['name']=='Cloth_top': d['cls']=np.zeros(len(d['cls'])); d['ro']=np.full(len(d['ro']),.36); rim(d,g,.085,.125,(.75,.45,.12),.005,1.,.3)
    if p['name']=='Skin_Body': gloves(d,g,(.24,.010,.014))
    if p['name']=='Cloth_bottom': pa.belt(d,g,y=d['X'][:,1].max()-.020)
add('ember',sex='female',top=('shirt','#a31c1c',dict(fit=20,length=-55,fab='leather')),wear2=dict(outfit='Athlete'),second=('Cloth_SportsTop','Skin_Body'),cinch=.07,open=front(.085,.125),bottom=('slim','#3a1519'),shoes=('hightop','#c8792c',dict(col2='#3a2010')),body=FEM,face=LADY,race={**CAUC,'Heritage_Caucasian':.35},tone='tan',skin='#c9835a',hair='buzz',hairCol='auburn',mood='cocky',paint={**made('#a5342c'),'brow_color':'#4a1a0e'},hook3=h_,gear=g_,want={'Cloth_bottom':H('#33141a'),'Cloth_under':(.60,.57,.52),'Cloth_top':(.28,.012,.014)},locks=dict(kind='pony',col='red',len=.50,n=104,w=.0135,R=.0135,turn=.125,fat=1.35,wide=2.1,rise=.75,frame=2))
def pierced(ge,g,sk):
    """a stud in the cheek, one at the nostril and a ring under the nose"""
    e=(g.J['eye_l']+g.J['eye_r'])/2; V=sk['V']; H_=ge.one('Head'); f=V[(V[:,2]>e[2]-.02)]; tip=f[(np.abs(f[:,0])<.006)&(f[:,1]<e[1]-.018)&(f[:,1]>e[1]-.060)]; tip=tip[np.argmax(tip[:,2])]; z=lambda x,y:(lambda q:q[np.argsort(-q[:,2])[:3]].mean(0)[2])(f[np.hypot(f[:,0]-x,f[:,1]-y)<.006])
    o=[ge.ball('Stud',np.array([-.037,e[1]-.050,z(-.037,e[1]-.050)+.0006]),.0023,ge.SILVER,H_,nu=6,nv=7)]; un=f[(np.abs(f[:,0])<.004)&(f[:,1]<tip[1]-.002)&(f[:,1]>tip[1]-.022)&(f[:,2]>tip[2]-.014)]; yb=un[:,1].min() if len(un) else tip[1]-.010; a=np.linspace(-.25,np.pi+.25,15); o.append(ge.tube('Ring',np.stack([np.cos(a)*.0058,yb+.0030-np.sin(a)*.0070,np.full(15,tip[2]-.0062)],1),.0009,ge.SILVER,H_,nv=6)); return o
# ---- chapis
def g_(ge,g,sk,sf,caps): return dict(head=[ge.slick(g,sk,(.030,.010,.050),front=.086,root=[0,sk['V'][:,1].max()+.02,-.02])]+ge.glasses(g,sk,ge.GOLD,w=.0300,h=.0285,p=2.05,r=.0015,fwd=.0275)+ge.earring(g,sk,ge.GOLD,hoop=.022)+pierced(ge,g,sk),body=[])
def h_(p,d,g):
    if p['name']=='Skin_Body': X=d['X']; m=(X[:,1]>g.J['spine_05'][1]-.02)&(np.abs(X[:,0])<.17); u,v=X[:,0]*46,X[:,1]*46; f=np.sin(u+1.6*np.sin(v*.8))*np.cos(v+1.4*np.cos(u*.9)); k=m*S(.25,.35,np.abs(f))*(1-S(.55,.65,np.abs(f)))*.75; d['c']=d['c']*(1-k[:,None])+np.array([.014,.014,.030])*k[:,None]
    if p['name']=='Cloth_bottom': pa.belt(d,g,y=d['X'][:,1].max()-.020)
add('chapis',sex='female',top=('jumper','#a51c22',dict(fit=5)),bottom=('slim','#4b2a78'),shoes=('hightop','#b98a5a',dict(col2='#5a3a20')),body=FEM,face=LADY,race={**CAUC,'Heritage_Caucasian':.25},tone='tan',skin='#c07c50',hair='buzz',mood='smile',paint=made('#a02a3a'),hook3=h_,gear=g_,gain={'Cloth_top':(.66,.56,.56)},want={'Cloth_bottom':H('#47286f')},locks=dict(kind='mane',col='prism',two=1,len=.30,vol=.068,w=.0150,R=.0165,turn=.092,n=(42,36,26),face=.92))
# ---- chichi
def g_(ge,g,sk,sf,caps):
    e=sk['V'][:,1].max(); z=-.030; X,Y=np.array([.25,0,.97]),np.array([0,1.,0]); fl=[(.022*np.cos(t)*(1+.35*np.cos(5*t)),.022*np.sin(t)*(1+.35*np.cos(5*t))) for t in np.linspace(0,2*np.pi,41)[:-1]]; c=np.array([.050,e-.008,z]); return dict(head=[ge.slick(g,sk,(.016,.008,.006),front=.070),ge.slab('Flower',fl,c,np.array([0,0,-1.]),np.array([-.35,.93,0]),.005,ge.GOLD,ge.one('Head')),ge.tube('Pin',np.array([[.075,e-.012,z-.02],[0,e+.012,z-.045],[-.085,e+.030,z-.055]]),.0022,ge.GOLD,ge.one('Head'),nv=6)]+ge.earring(g,sk,ge.GOLD,hoop=.026),body=scar(ge,g,sf,.12,ge.GOLD,[(.010*np.cos(t),.010*np.sin(t)) for t in np.linspace(0,2*np.pi,17)[:-1]]))
def h_(p,d,g):
    if p['name']=='Cloth_top': X=d['X']; t,r,a=pa.arm_t(g,X); mix(d,np.ones(len(X)),(.012,.012,.014)); y=g.J['spine_05'][1]+.01; arm=t>.2; mix(d,(~arm)*(np.abs(X[:,1]-y)<.030),(.62,.62,.64)); mix(d,(~arm)*(X[:,1]<y-.030),(.34,.012,.016)); mix(d,arm*(np.abs(a)<.55),(.62,.62,.64)); mix(d,arm*(np.abs(a)<.28),(.34,.012,.016)); rim(d,g,.080,.120,(.62,.62,.65),.005,1.,.3)
    if p['name']=='Cloth_bottom': pa.belt(d,g,y=d['X'][:,1].max()-.020)
add('chichi',sex='female',top=('shirt','#2a2a2e',dict(fit=20,length=-50,fab='nylon')),wear2=dict(outfit='Athlete'),second=('Cloth_SportsTop','Skin_Body'),cinch=.07,open=front(.080,.120),bottom=('slim','#4a4a50'),shoes=('hightop','#1a1a1e',dict(col2='#a81c22')),body=FEM,face=LADY,race={**ASIA,'Heritage_Asian':.4},tone='light',skin='#d79a72',hair='buzz',hairCol='brown',mood='angry',paint={**made('#a02430'),'brow_color':'#1c0f0a'},hook3=h_,gear=g_,want={'Cloth_bottom':H('#45454b'),'Cloth_under':(.42,.014,.020)},gain={k:PALE for k in('Skin_Head','Skin_Body','Skin_Torso')},locks=dict(kind='pony',col='brown',len=.56,n=98,w=.0130,R=.0110,turn=.150,fat=1.25,wide=1.75,rise=.70,frame=1))
if __name__=='__main__': print(len(CAST),list(CAST))
import heads100; heads100.apply(CAST)
