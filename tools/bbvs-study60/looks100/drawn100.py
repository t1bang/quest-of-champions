# drawn100.py : paints a fighter's own drawing into the face of his model. The near half of the drawn face is laid onto the head's texture map
# feature on feature (468 points), mirrored to the far half, cleaned of hats, glasses and glints, and mixed with the skin that is there.
import sys,numpy as np,cv2; sys.path[:0]=['/home/claude/fm']
import warp as W
from scipy.ndimage import gaussian_filter,map_coordinates
EYE=([33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249])
LIPI=[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]; CHEEK=[50,205,101,118,117,123,187,36,142]; CHEEKL=[280,425,330,347,346,352,411,266,371]
BROWS=([70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276])
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
# places in the upright face, 0..1 from the left and from the top, left half only (the right half follows)
EDGE=[(.50,.00),(.31,.00),(.255,.06),(.205,.13),(.165,.20),(.175,.30),(.205,.38),(.24,.46),(.245,.54),(.21,.62),(.20,.70),(.24,.80),(.31,.88),(.40,.95),(.50,.97)]
OUT={   # sunglasses, hats and things in front of the face
 'mills':[[(.08,.32),(.20,.28),(.29,.235),(.31,.20),(.36,.172),(.42,.178),(.47,.215),(.51,.21),(.51,.355),(.475,.36),(.455,.44),(.445,.49),(.38,.53),(.32,.515),(.29,.46),(.285,.40),(.22,.37),(.09,.34)]],
 'klazik':[[(0,0),(.51,0),(.51,.20),(.51,.365),(.475,.375),(.45,.46),(.41,.505),(.30,.51),(.22,.46),(.19,.28),(0,.25)]],
 'tevin':[[(.12,.18),(.24,.12),(.30,.06),(.36,.03),(.40,.08),(.51,.115),(.51,.24),(.475,.33),(.445,.41),(.41,.475),(.35,.475),(.27,.42),(.255,.30),(.22,.235),(.12,.22)]],
 'tufflaun':[[(0,0),(.51,0),(.51,.145),(.25,.15),(.0,.17)],[(.08,.20),(.25,.192),(.40,.20),(.51,.212),(.51,.345),(.475,.36),(.46,.45),(.445,.505),(.33,.53),(.25,.505),(.21,.43),(.19,.33),(.10,.28)]],
 'uncridikolous':[[(0,0),(.51,0),(.51,.03),(.36,.09),(.18,.12),(.10,.18),(0,.31)],[(.05,.34),(.15,.24),(.25,.185),(.30,.10),(.34,.095),(.42,.14),(.51,.185),(.51,.30),(.465,.345),(.445,.475),(.38,.50),(.28,.465),(.245,.40),(.15,.36)]],
 'ejswavv':[[(0,0),(.44,0),(.29,.07),(.19,.15),(.12,.20),(0,.20)],[(.10,.165),(.15,.17),(.25,.222),(.35,.205),(.45,.208),(.51,.235),(.51,.36),(.475,.375),(.46,.485),(.42,.52),(.33,.53),(.25,.51),(.225,.40),(.19,.32),(.11,.28)]],
 'jkilla':[[(0,0),(.51,0),(.51,.05),(.42,.065),(.30,.135),(.24,.19),(.20,.26),(.165,.33),(.16,.60),(0,.6)]]}
INK={   # thin frames that are painted out: (width, points)
 'ember':[(.020,[(.314,.150),(.317,.240)])],
 'dna':[(.028,[(.235,.207),(.30,.192),(.40,.190),(.50,.203)]),(.026,[(.235,.21),(.215,.29),(.202,.33),(.215,.40),(.24,.455),(.29,.487),(.35,.49),(.395,.47),(.42,.42),(.433,.36),(.46,.30),(.467,.25),(.455,.21)]),(.03,[(.09,.30),(.15,.25),(.215,.225)]),(.026,[(.46,.265),(.50,.247)]),(.03,[(.262,.235),(.275,.23)]),(.02,[(.436,.245)])],
 'nate':[(.030,[(.10,.345),(.17,.29),(.23,.255),(.28,.255)]),(.016,[(.275,.222),(.34,.217),(.42,.217),(.455,.24),(.467,.29),(.452,.35),(.437,.40),(.432,.445),(.40,.437),(.31,.412),(.265,.392),(.275,.35),(.30,.31),(.28,.27),(.263,.24),(.275,.222)]),(.040,[(.46,.285),(.50,.268)]),(.014,[(.462,.35),(.47,.45)])],
 'neil':[(.020,[(.305,.24),(.308,.27),(.322,.33),(.317,.40),(.33,.455),(.37,.482),(.42,.47),(.44,.43),(.442,.38),(.463,.33),(.485,.28)]),(.030,[(.12,.258),(.20,.235),(.27,.212)]),(.030,[(.455,.235),(.50,.24)])],
 'chapis':[(.018,[(.25,.20),(.29,.157),(.35,.146),(.41,.167),(.45,.21),(.476,.28),(.466,.33),(.452,.42),(.447,.487),(.40,.503),(.35,.497),(.30,.465),(.272,.43),(.285,.34),(.265,.28),(.25,.22)]),(.034,[(.11,.25),(.20,.222),(.25,.24)]),(.026,[(.475,.285),(.50,.277)]),(.014,[(.43,.40),(.437,.34)])]}
BABY=('chichi','aelo','baetresy')      # little curls drawn along the hairline stay
CLEAN={   # shadows of brims, strands and rims that are no part of the face: back to plain skin (how much, where)
 'malachi':[(1.,[(0,0),(.51,0),(.51,.40),(.465,.345),(.445,.315),(.42,.285),(.385,.262),(.35,.252),(.31,.256),(.275,.272),(.24,.290),(.19,.295),(0,.30)]),(.5,[(.27,.345),(.39,.345),(.45,.36),(.44,.43),(.36,.46),(.28,.44)])],
 'silence':[(1.,[(0,0),(.51,0),(.51,.345),(.465,.33),(.44,.30),(.415,.272),(.385,.248),(.345,.236),(.30,.236),(.265,.25),(.22,.262),(.15,.262),(0,.27)]),(.70,[(.19,.345),(.29,.345),(.33,.325),(.40,.33),(.435,.35),(.445,.46),(.36,.48),(.27,.48),(.19,.40)])],
 'jlimm':[(1.,[(0,0),(.51,0),(.51,.36),(.465,.345),(.44,.32),(.42,.295),(.395,.268),(.36,.256),(.32,.258),(.285,.275),(.25,.29),(.15,.28),(0,.28)]),(.55,[(.18,.31),(.27,.31),(.31,.335),(.40,.345),(.45,.33),(.46,.45),(.35,.49),(.24,.48),(.18,.40)])],
 'bigd':[(1.,[(0,0),(.51,0),(.51,.40),(.47,.385),(.445,.345),(.425,.305),(.40,.28),(.36,.262),(.32,.265),(.285,.285),(.22,.30),(.15,.29),(0,.28)]),(.55,[(.18,.33),(.30,.335),(.33,.352),(.40,.362),(.45,.38),(.45,.50),(.34,.51),(.25,.48),(.18,.40)])],
 'beezy':[(1.,[(0,0),(.51,0),(.51,.27),(.455,.262),(.40,.248),(.35,.238),(.30,.238),(.25,.247),(.20,.25),(0,.25)]),(.75,[(.455,.28),(.51,.28),(.51,.46),(.455,.44)])],
 'dna':[(1.,[(0,0),(.51,0),(.51,.50),(.455,.47),(.44,.40),(.46,.33),(.445,.29),(.41,.262),(.37,.250),(.33,.255),(.29,.28),(.25,.31),(.19,.31),(.10,.25),(0,.25)]),(.95,[(.18,.35),(.30,.345),(.40,.345),(.45,.38),(.47,.50),(.36,.54),(.25,.52),(.18,.45)])],
 'ember':[(1.,[(.17,.0),(.51,0),(.51,.33),(.462,.33),(.447,.275),(.40,.248),(.36,.235),(.31,.235),(.26,.244),(.17,.245)])],
 'chapis':[(1.,[(.17,.05),(.51,.03),(.51,.36),(.47,.345),(.45,.30),(.42,.262),(.36,.245),(.30,.262),(.25,.285),(.17,.285)]),(1.,[(.18,.37),(.43,.37),(.435,.44),(.43,.53),(.435,.62),(.40,.66),(.18,.66)]),(1.,[(.425,.29),(.51,.335),(.51,.480),(.425,.480)])],
 'felixjones':[(1.,[(.0,.0),(.51,0),(.51,.33),(.455,.33),(.445,.275),(.40,.250),(.35,.238),(.30,.245),(.25,.265),(.0,.27)]),(.7,[(.465,.53),(.51,.53),(.51,.615),(.465,.615)])],
 'amtrak':[(1.,[(0,0),(.285,0),(.262,.06),(.247,.12),(.243,.20),(.238,.26),(.205,.30),(.215,.38),(.225,.44),(.215,.60),(0,.60)])],
 'streetguy':[(1.,[(0,0),(.29,0),(.29,.08),(.275,.14),(.248,.205),(.215,.225),(.17,.30),(0,.40)])],
 'diamond':[(1.,[(0,0),(.36,0),(.368,.166),(.33,.169),(.30,.165),(.255,.19),(.24,.24),(.17,.34),(0,.34)])],
 'arnold':[(.85,[(.10,0),(.235,0),(.245,.165),(.236,.20),(.20,.28),(.185,.44),(.10,.44)])],
 'rich':[(.85,[(.20,0),(.345,0),(.352,.12),(.325,.155),(.30,.17),(.25,.205),(.20,.25)])],
 'jbooth':[(.85,[(.14,0),(.335,0),(.335,.12),(.30,.150),(.245,.185),(.20,.25),(.14,.25)])],
 'roro':[(.6,[(.33,.35),(.45,.34),(.45,.47),(.36,.47)]),(.6,[(.42,.70),(.51,.70),(.51,.80),(.42,.80)])],
 'mrchampman':[(.5,[(.28,.50),(.41,.53),(.40,.62),(.38,.78),(.30,.80),(.25,.62)])]}
BROW={    # brows drawn again where brim, hair or glasses cross them: colour, upper line, lower line (from the temple to the nose)
 'malachi':((20,13,11),[(.205,.238),(.25,.198),(.30,.184),(.36,.197),(.42,.226),(.457,.254)],[(.452,.284),(.41,.263),(.35,.236),(.30,.220),(.25,.226)]),
 'silence':((20,14,12),[(.200,.224),(.245,.184),(.30,.168),(.36,.180),(.42,.210),(.459,.239)],[(.453,.269),(.41,.246),(.35,.218),(.30,.204),(.25,.210)]),
 'jlimm':((24,15,11),[(.215,.234),(.26,.196),(.31,.183),(.37,.197),(.42,.222),(.457,.251)],[(.452,.279),(.41,.257),(.36,.232),(.31,.217),(.26,.222)]),
 'bigd':((20,13,11),[(.200,.247),(.25,.206),(.31,.190),(.37,.206),(.42,.234),(.459,.266)],[(.453,.301),(.41,.276),(.36,.246),(.31,.230),(.25,.236)]),
 'beezy':((20,13,11),[(.222,.220),(.27,.186),(.33,.171),(.39,.180),(.44,.201),(.456,.215)],[(.449,.238),(.40,.219),(.34,.207),(.28,.213)]),
 'dna':((58,46,40),[(.235,.219),(.28,.187),(.33,.176),(.39,.188),(.44,.215),(.459,.235)],[(.45,.258),(.40,.233),(.34,.209),(.29,.211),(.245,.230)]),
 'ember':((46,18,12),[(.235,.168),(.29,.148),(.35,.163),(.41,.203),(.449,.240)],[(.440,.264),(.40,.240),(.345,.196),(.295,.174)]),
 'chapis':((30,18,16),[(.215,.214),(.26,.166),(.32,.143),(.38,.156),(.44,.196),(.462,.226)],[(.455,.246),(.41,.210),(.35,.179),(.30,.172),(.25,.196)]),
 'felixjones':((46,26,17),[(.235,.222),(.28,.186),(.33,.172),(.39,.186),(.43,.206),(.446,.224)],[(.440,.252),(.39,.226),(.33,.205),(.28,.210)])}
INKW={'dna':1.75,'chapis':1.6,'nate':1.5,'neil':1.75}
MORE={'ejswavv':[[(.43,.30),(.51,.30),(.51,.565),(.43,.565)]],'felixjones':[[(0,0),(.51,0),(.51,.170),(.465,.188),(.40,.160),(.33,.146),(.275,.172),(.215,.222),(.10,.30),(0,.35)]],'ember':[[(0,0),(.20,0),(.238,.12),(.175,.20),(.15,.30),(.16,.42),(.20,.515),(.29,.53),(.275,.80),(.25,1),(0,1)],[(.18,0),(.51,0),(.51,.105),(.40,.07),(.24,.135)],[(.33,.535),(.51,.535),(.51,.81),(.33,.81)],[(.45,.455),(.51,.455),(.51,.525),(.45,.525)]],'chapis':[[(.33,.615),(.51,.615),(.51,.78),(.33,.78)]],'silence':[[(0,0),(.51,0),(0.51, 0.15),(0.45, 0.15),(0.36, 0.18),(0.34, 0.192),(0.25, 0.195),(0.17, 0.212),(0.12, 0.25),(0, 0.3)]],'malachi':[[(0,0),(.51,0),(0.51, 0.05),(0.46, 0.075),(0.36, 0.135),(0.3, 0.175),(0.25, 0.195),(0.17, 0.205),(0.12, 0.23),(0, 0.27)]],'jlimm':[[(0,0),(.51,0),(0.51, 0.11),(0.46, 0.14),(0.36, 0.165),(0.3, 0.195),(0.22, 0.205),(0.15, 0.215),(0, 0.28)]],'bigd':[[(0,0),(.51,0),(0.51, 0.16),(0.42, 0.19),(0.36, 0.2),(0.3, 0.212),(0.2, 0.215),(0.1, 0.22),(0, 0.26)]],'capone':[[(0,0),(.51,0),(0.51, 0.15),(0.42, 0.168),(0.3, 0.176),(0.24, 0.186),(0.19, 0.21),(0.12, 0.25),(0, 0.33)]],'royce':[[(0,0),(.51,0),(0.51, 0.165),(0.4, 0.18),(0.34, 0.195),(0.29, 0.205),(0.22, 0.245),(0.15, 0.29),(0.1, 0.36),(0, 0.42)]],'roro':[[(0,0),(.51,0),(0.51, 0.135),(0.42, 0.14),(0.3, 0.15),(0.25, 0.18),(0.21, 0.22),(0.16, 0.28),(0, 0.3)]],'beezy':[[(0,0),(.51,0),(0.51, 0.04),(0.4, 0.07),(0.25, 0.105),(0.18, 0.15),(0.165, 0.24),(0.13, 0.27),(0, 0.3)]],'dna':[[(0,0),(.51,0),(0.51, 0.095),(0.4, 0.1),(0.3, 0.125),(0.25, 0.165),(0.2, 0.2),(0.12, 0.24),(0, 0.3)]],'tevin':[[(.24,.53),(.51,.53),(.51,.72),(.24,.72)]],'amtrak':[[(.10,0),(.34,0),(.31,.12),(.26,.20),(.10,.23)]],'arnold':[[(.10,0),(.27,0),(.22,.12),(.10,.2)]],'uncridikolous':[[(.24,.545),(.51,.545),(.51,.82),(.40,.82),(.24,.74)]],'jkilla':[[(.24,.555),(.51,.555),(.51,.74),(.24,.74)]],'diamond':[[(.13,.02),(.30,.02),(.315,.155),(.275,.165),(.23,.19),(.13,.20)]]}      # strands of drawn hair over the brow
SOLO={'otbkb':[[(.14,.0),(.37,.0),(.37,.175),(.14,.175)],[(.10,.24),(.245,.24),(.245,.42),(.10,.42)]]}      # lettering that is not mirrored
def poly(shape,q,soft=0.):
    m=np.zeros(shape,np.uint8); cv2.fillPoly(m,[np.round(np.asarray(q,float)*16).astype(np.int32)],255,shift=4,lineType=cv2.LINE_AA); m=m.astype(np.float32)/255; return gaussian_filter(m,soft) if soft else m
def up2px(h,w,P,side=0):
    """upright places -> places in the map's window (the map holds the face lying on its side)"""
    P=np.asarray(P,float); X=P[:,0] if not side else 1-P[:,0]; return np.c_[P[:,1]*w,(1-X)*h]
def browink(h,w,top,bot,side):
    """a brow as it is inked: a solid shape that ends in hairs along its upper edge and at the temple"""
    R=np.random.default_rng(5); P=np.array(list(top)+list(bot),float); k=poly((h,w),up2px(h,w,P,side)); T=np.array(top,float); B=np.array(bot,float)[::-1]; at=lambda L,t:np.array([np.interp(t,np.linspace(0,1,len(L)),L[:,i]) for i in(0,1)])
    for L,n_,up in((T,58,1.),(B,26,.35)):
        for t in np.linspace(0,1,n_):
            p=at(L,np.clip(t+R.normal()*.01,0,1)); a=np.radians(14+46*t+R.normal()*7)*up; l=(.016+.012*R.random())*(1.25-.5*t)*(1 if up==1 else .7); d=np.array([-np.cos(a)*l,-np.sin(a)*l*h/w]); o=np.array([d[1]*w/h,-d[0]*h/w])*.10; q=np.array([p-d*.5-o,p-d*.5+o,p+d*.9]); k=np.maximum(k,poly((h,w),up2px(h,w,q,side)))
    return k
class Drawn:
    def __init__(s,n,sex,o=None):
        o=o or {}; s.n=n; U=W.UV[sex].copy(); col,q,near,p=W.warp(n,sex,both=o.get('both',False),soft=o.get('soft',.0062)); s.near=near; s.U=U; h,w=col.shape[:2]; im=np.asarray(W.Image.open(f'/home/claude/fm/up/{n}.png').convert('RGB')).astype(np.float64)/255; c8=(col*255).round().astype(np.uint8)
        px=lambda ids,g=1.:(lambda v:(v-v.mean(0))*g+v.mean(0))(np.c_[(U[ids,0]-W.R[0])*W.S,(U[ids,1]-W.R[2])*W.S][np.isfinite(U[ids,0])])
        P=[]
        for k in(CHEEK if near else CHEEKL): x,y=p[k]; r=14; a=im[max(0,int(y)-r):int(y)+r,max(0,int(x)-r):int(x)+r].reshape(-1,3); P.append(np.median(a,0)) if len(a) else None
        P=np.array(P); l=P.mean(1); s.tone_srgb=np.array(o['tone'])/255. if 'tone' in o else np.median(P[l>=np.median(l)],0); s.tone=lin(s.tone_srgb)
        if n in INK:
            k=np.zeros((h,w),np.uint8)
            for side in(0,1):
                for wd,L in INK[n]:
                    L=up2px(h,w,L,side).round().astype(np.int32)
                    if len(L)==1: cv2.circle(k,tuple(int(v) for v in L[0]),int(wd*h*.7),255,-1)
                    else: cv2.polylines(k,[L],False,255,int(wd*h*INKW.get(n,1.35)))
            c8=cv2.inpaint(c8,k,7,cv2.INPAINT_TELEA)
        for a_,L_ in CLEAN.get(n,[]):
            k=np.zeros((h,w),np.float32)
            for side in(0,1): k=np.maximum(k,poly((h,w),up2px(h,w,L_,side),h*.0065))
            k=(k*a_)[...,None]; c8=(c8*(1-k)+np.minimum(255,s.tone_srgb*255)*k).round().astype(np.uint8)
        if n in BROW:
            k=np.zeros((h,w),np.float32)
            for side in(0,1): k=np.maximum(k,browink(h,w,*BROW[n][1:],side))
            k=gaussian_filter(k,h*.0012)[...,None]*.95; c8=(c8*(1-k)+np.array(BROW[n][0])*k).round().astype(np.uint8)
        yy=np.arange(h)/h; mid=np.abs(yy-.5)[:,None]*np.ones((1,w)); Y=np.ones((h,1))*(np.arange(w)/w)[None]
        r=lin(c8.astype(np.float64)/255)/np.maximum(s.tone,.01); L=r@np.array([.3,.6,.1]); rr=r[...,0]/np.maximum(r[...,1],1e-4)
        odd=((L>1.45)|(rr<.45)&(L>.5)|(rr>2.6)&(L>.3))&(mid<o.get('fold',.07))&(Y>.18)&(Y<.56)      # what lies behind the drawn profile shows along the fold
        if odd.sum()>40: k=cv2.dilate(odd.astype(np.uint8)*255,np.ones((13,13),np.uint8)); c8=cv2.inpaint(c8,k,9,cv2.INPAINT_TELEA); r=lin(c8.astype(np.float64)/255)/np.maximum(s.tone,.01); L=r@np.array([.3,.6,.1]); rr=r[...,0]/np.maximum(r[...,1],1e-4)
        bright=(rr<.55)&(L>.42); hue=(rr>2.8)&(L>.16)|((rr<.35)&(L>.10)&(r[...,1]>1.5*r[...,2]*s.tone[2]/max(1e-4,s.tone[1])*.8)&False)      # white of an eye, brim, band: not skin, not ink
        D_=r*s.tone; ly=lambda a:a@np.array([.2126,.7152,.0722]); sat=np.abs(D_/np.maximum(ly(D_),1e-4)[...,None]-s.tone/ly(s.tone)).sum(-1); far=np.clip((sat-.9)/1.3,0,1)*np.clip((ly(D_)-.0)/.002,0,1); s.far=gaussian_filter(far,1.2)
        flash=(L>1.38)&(Y>.33)&(Y<.58)&(mid<.34)&(rr>.3)      # the white flashes on cheek and nose
        if flash.sum()>60: k=cv2.dilate(flash.astype(np.uint8)*255,np.ones((15,15),np.uint8)); c8=cv2.inpaint(c8,k,9,cv2.INPAINT_TELEA); r=lin(c8.astype(np.float64)/255)/np.maximum(s.tone,.01); L=r@np.array([.3,.6,.1]); rr=r[...,0]/np.maximum(r[...,1],1e-4)
        ridge=(mid<.040)&(Y>.285)&(Y<.455)&((L<.62)|(L>1.22))|((mid<.045)&(Y>.525)&(Y<.625)&((L<.66)|(L>1.25)) if o.get('lip',o.get('bare',False)) else False)      # marks on the ridge of the nose are the far outline of the drawing
        if ridge.sum()>30: k=cv2.dilate(ridge.astype(np.uint8)*255,np.ones((15,15),np.uint8)); c8=cv2.inpaint(c8,k,9,cv2.INPAINT_TELEA); r=lin(c8.astype(np.float64)/255)/np.maximum(s.tone,.01); L=r@np.array([.3,.6,.1]); rr=r[...,0]/np.maximum(r[...,1],1e-4)
        s.fold=int(odd.sum()); hi=o.get('glint',.28); k=np.where(L>1,(1+(L-1)*hi)/np.maximum(L,1e-6),1.); r=r*k[...,None]; L2_=(r*s.tone)@np.array([.2126,.7152,.0722])/(s.tone@np.array([.2126,.7152,.0722])); s.r=np.maximum(r*np.minimum(1,1.9/np.maximum(L2_,1e-4))[...,None],.0)
        cl=lambda x:np.clip(x,0,1); q_=.5-mid; f1=cl((.192-Y)/.035)*cl((.090-mid)/.03)*.88; f2=cl((.036-mid)/.018)*cl((Y-.165)/.03)*cl((.37-Y)/.03)*.60; f3=cl((.335-q_)/.05)*cl((.165-Y)/.03)*.85*(n not in SOLO)*(n not in BABY); f1=f1*(n not in BABY)      # signs that only the mirror makes: on the forehead, over the root of the nose, at the corners
        f=gaussian_filter(np.maximum(np.maximum(f1,f2),f3),h*.004)[...,None]; dk=cl((1.02-s.r.mean(-1))/.2)[...,None]; s.r=s.r+(1-s.r)*f*dk; s.far=s.far*(1-(f*dk)[...,0])
        E=[(x,y) for x,y in EDGE]; E=E+[(1-x,y) for x,y in E[::-1]]; M=poly((h,w),up2px(h,w,E),h*o.get('feather',.016))
        brow=np.zeros((h,w),np.float32)
        for b in BROWS: q_=px(b); c=q_.mean(0); brow=np.maximum(brow,poly((h,w),c+(q_-c)*[2.6,1.45]))
        skin=((rr>.5)&(rr<2.4)&(L>.13)).astype(np.uint8); ksz=int(h*.022)|1; skin=cv2.morphologyEx(skin,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(ksz,ksz))); skin=cv2.morphologyEx(skin,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); K=gaussian_filter(np.maximum(skin.astype(np.float32),(brow>.5)),h*.006); T=np.clip((.275-Y)/.05,0,1); K=np.clip((K-.35)/.5,0,1); M*=1-T*(1-K)
        foreign=cv2.dilate(cv2.morphologyEx(((bright|hue)&(Y<.46)).astype(np.uint8),cv2.MORPH_OPEN,np.ones((8,8),np.uint8)),np.ones((11,11),np.uint8)).astype(np.float32); M*=1-np.clip(gaussian_filter(foreign,2.2)*1.3,0,1)
        if o.get('bare'): T=np.clip((Y-.80)/.05,0,1); M*=1-T*(1-np.clip((gaussian_filter((L>.45).astype(np.float32),h*.010)-.5)/.4,0,1))
        for L_ in SOLO.get(n,[]): M*=1-poly((h,w),up2px(h,w,L_,1 if near else 0),h*.007)
        for L_ in OUT.get(n,[])+MORE.get(n,[]):
            for side in(0,1): M*=1-poly((h,w),up2px(h,w,L_,side),h*.007)
        for e in EYE: M*=1-poly((h,w),px(e,.90),h*.0016)
        M*=1-poly((h,w),px(LIPI),h*.002)
        for L_ in o.get('out',[]):
            for side in(0,1): M*=1-poly((h,w),up2px(h,w,L_,side),h*.012)
        t_=np.clip(Y/o.get('top',.085),0,1); M*=t_*t_*(3-2*t_); s.M=np.clip(M,0,1)
    def at(s,A,u):
        x=(u[:,0]-W.R[0])*W.S-.5; y=(u[:,1]-W.R[2])*W.S-.5; return np.stack([map_coordinates(A[...,i],[y,x],order=1,mode='constant',cval=0.) for i in range(A.shape[2])],1)
    def apply(s,d,src,amt=1.,gamma=.92,pores=.8):
        u=d['u']; H_,W_=src.shape[:2]; a=src[int(W.R[2]*H_):int(W.R[3]*H_),int(W.R[0]*W_):int(W.R[1]*W_),:3].astype(np.float32).mean(2)+4; a=cv2.resize(a,(s.M.shape[1],s.M.shape[0]),interpolation=cv2.INTER_AREA); hp=a/gaussian_filter(a,9.); m=s.at(s.M[...,None],u)[:,0]*amt; on=m>.003
        if not on.any(): print('    the drawing found no place'); return
        sel=m>.5; base=np.median(d['c'][sel],0); r=s.at(s.r,u[on]); far=s.at(s.far[...,None],u[on]); det=d['c'][on]; l=s.at(hp[...,None],u[on]); new=s.mix(base,r,far,gamma)*np.clip(l,.6,1.4)**(pores*2.2); k=m[on][:,None]; d['c'][on]=det*(1-k)+new*k; dark=np.clip(1-r.mean(1)/.35,0,1)*m[on]; d['ro'][on]=d['ro'][on]*(1-dark)+.72*dark
    def mix(s,base,r,far,gamma):
        """skin: light and shade of the drawing on the skin of the game. Ink, lips, beard: the drawing's own colour"""
        y=lambda a:a@np.array([.2126,.7152,.0722]); L=np.maximum(y(r*s.tone)/y(s.tone),.012)[...,None]; own=r*s.tone*(y(base)/y(s.tone)); own=own/np.maximum(y(own),1e-5)[...,None]*y(base)*L**gamma; tint=np.clip(r/np.maximum(L,1e-3),.75,1.25)**.3; tint=np.stack([tint[...,0],tint[...,1],np.minimum(tint[...,2],1.02)],-1); return base*tint*L**gamma*(1-far)+own*far
    def preview(s):
        t=np.array([.42,.15,.07]); g=s.mix(t,s.r,s.far[...,None],.92)*s.M[...,None]+t*(1-s.M[...,None]); return np.rot90((np.clip(g,0,1)**(1/2.2)*255).astype(np.uint8),-1)
if __name__=='__main__':
    from cast100 import CAST; from PIL import Image,ImageDraw
    N=sys.argv[2:] or list(CAST); L=[]
    for n in N: s=Drawn(n,'female' if CAST[n]['make']['sex']=='female' else 'male',CAST[n]['opt'].get('drawo')); im=Image.fromarray(s.preview()); im=im.resize((int(im.width*.28),int(im.height*.28)),Image.LANCZOS); ImageDraw.Draw(im).text((4,3),f'{n} {s.fold}',fill='white'); L.append(im)
    c=8; w,h=L[0].size; T=Image.new('RGB',(w*c,h*((len(L)+c-1)//c)))
    for i,im in enumerate(L): T.paste(im,(i%c*w,i//c*h))
    T.save(sys.argv[1],quality=90); print(T.size)
