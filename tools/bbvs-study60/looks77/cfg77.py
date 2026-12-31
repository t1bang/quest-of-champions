# the four new fighters: everything that is personal, in one place. the 3D steps of the first four read it from here
import sys; sys.path[:0]=[p for p in('/home/claude/n3/m4','/home/claude/n2/look','/home/claude/n1/py') if p not in sys.path]
sys.path.insert(0,'/home/claude/n3/m4')      # the local copies come first
import json,os,numpy as np
RF='/home/claude/n1/ref/'; O='/home/claude/n1/out/'
WHO={'kir':'windsay','tib':'ti','gpb':'souljagp','jbb':'jbiii','jor':'jory','saa':'saan','ike':'ikemidas','lou':'loukane','jay':'jay','tny':'tonyt','bos':'tone'}; HEAD={'kir':'kirh','tib':'tih','gpb':'gph','jbb':'jbh','jor':'jorh','saa':'saah','ike':'ikeh','lou':'louh','jay':'jayh','tny':'tnyh','bos':'bosh'}
NEW=('jor','saa','ike','lou','jay','tny','bos'); NEWH=tuple(HEAD[q] for q in NEW)
import hprep      # the local one, before others change the search order
import t_tmpl,rig75,place75,head75,pieces75
sys.path.insert(0,'/home/claude/n3/m4')
t_tmpl.P.update(kir=dict(gender=1.,age=.62,muscle=1.,weight=.75,height=.55,proportions=.9),tib=dict(gender=1.,age=.66,muscle=.7,weight=1.05,height=.5,proportions=.75),gpb=dict(gender=0.,age=.72,muscle=.85,weight=1.6,height=.6,proportions=.5),jbb=dict(gender=0.,age=.64,muscle=.95,weight=.85,height=.6,proportions=.9))
t_tmpl.P.update(jor=dict(gender=0.,age=.62,muscle=.95,weight=.75,height=.6,proportions=.95),saa=dict(gender=0.,age=.64,muscle=1.,weight=.95,height=.55,proportions=.85),ike=dict(gender=0.,age=.68,muscle=1.,weight=1.2,height=.6,proportions=.8),lou=dict(gender=0.,age=.68,muscle=.75,weight=.75,height=.7,proportions=.95),jay=dict(gender=0.,age=.65,muscle=.95,weight=.95,height=.6,proportions=.85))
t_tmpl.P.update(bos=dict(gender=0.,age=.68,muscle=1.,weight=1.30,height=.6,proportions=.8))
t_tmpl.P.update(tny=dict(gender=0.,age=.68,muscle=1.,weight=1.0,height=.6,proportions=.9))
RAD={'bos':((1.32,1.28,1.15,1.15),1.35),'tny':((1.25,1.2,1.1,1.1),1.22),'kir':((1.18,1.15,1.05,1.05),1.05),'tib':((1.12,1.1,1.05,1.05),1.),'gpb':((1.25,1.2,1.12,1.12),1.25),'jbb':((1.2,1.15,1.08,1.08),1.15),'jor':((1.2,1.15,1.05,1.05),1.12),'saa':((1.25,1.2,1.1,1.1),1.2),'ike':((1.32,1.28,1.15,1.15),1.35),'lou':((1.12,1.08,1.05,1.05),1.1),'jay':((1.24,1.18,1.1,1.1),1.2)}
rig75.G0.update(tny=1.88,bos=1.94); rig75.HEADUP.update(tny=1.05,bos=1.05)
rig75.G0.update(jor=1.82,saa=1.86,ike=1.96,lou=1.86,jay=1.88); rig75.HEADUP.update(jor=1.05,saa=1.05,ike=1.05,lou=1.05,jay=1.05)
rig75.G0.update(kir=1.80,tib=1.78,gpb=1.96,jbb=1.88); rig75.HEADUP.update(kir=1.06,tib=1.06,gpb=1.05,jbb=1.05)
place75.PAIR.update(HEAD)
# material keys: skin top glove trousers metal hair shoe belt
LAY={'bos':[('top',[1,2,7]),('pants',[3]),('shoes',[6]),('skin',[0,5])],
     'tny':[('top',[1]),('pants',[3,7,4]),('shoes',[6]),('skin',[0,2,5])],
     'kir':[('top',[1]),('pants',[3,7]),('shoes',[6]),('skin',[0,2,5,4])],
     'tib':[('pants',[3,7,4]),('top',[1]),('shoes',[6]),('skin',[0,2,5])],
     'gpb':[('top',[1]),('pants',[3,7,4]),('shoes',[6]),('skin',[0,2,5])],
     'jbb':[('vest',[2]),('top',[1]),('pants',[3,7]),('shoes',[6]),('skin',[0,5,4])],
     'jor':[('top',[1]),('pants',[3]),('shoes',[6]),('skin',[0,2,5])],'saa':[('top',[1]),('pants',[3]),('shoes',[6]),('skin',[0,2,5])],'ike':[('top',[1]),('pants',[3]),('shoes',[6]),('skin',[0,2,5])],'jay':[('top',[1]),('pants',[3]),('shoes',[6]),('skin',[0,2,5])],
     'lou':[('vest',[2]),('top',[1]),('pants',[3,7]),('shoes',[6]),('skin',[0,5])]}
ROUGH={'bos':[.48,.62,.92,.92,.30,.66,.42,.40],'tny':[.46,.90,.42,.88,.30,.66,.50,.72],'kir':[.50,.88,.40,.90,.27,.62,.46,.80],'tib':[.50,.90,.40,.86,.27,.62,.52,.42],'gpb':[.55,.94,.90,.86,.27,.72,.50,.42],'jbb':[.50,.94,.90,.92,.40,.72,.70,.80],'jor':[.50,.92,.90,.88,.30,.62,.40,.60],'saa':[.52,.94,.90,.90,.30,.66,.62,.60],'ike':[.50,.92,.90,.86,.27,.72,.50,.60],'lou':[.48,.62,.52,.54,.27,.72,.24,.40],'jay':[.52,.92,.90,.88,.30,.70,.66,.60]}
CH=head75.CH; EARBOX=head75.EARBOX

def rich(Vw,alb,sig,ex,lo=.35,hi=1.7,classes=None):
    """small shadows of the lit pictures go into the flat colours: folds, strands, pores. in single precision"""
    import cv2,numpy as np
    from bake75 import lin
    o={}; g=np.array([.3,.6,.1],np.float32)
    for v in alb:
        L=(lin(Vw.im[v][...,2::-1].astype(np.float32)/255.).astype(np.float32)@g); m=(Vw.cl[v]>=0).astype(np.float32); w=cv2.GaussianBlur(m,(0,0),sig); B=cv2.GaussianBlur(L*m,(0,0),sig)/np.maximum(.05,w); r=np.clip((L+.004)/(B+.004),lo,hi)**ex; del L,B,w
        if classes is not None: r=np.where(np.isin(Vw.cl[v],classes),r,1).astype(np.float32)
        o[v]=(alb[v][...,:3].astype(np.float32)*(r*m+1-m)[...,None]).astype(np.float32)
    return o

class Lazy:
    """one view at a time, made when it is asked for"""
    def __init__(s,f): s.f=f
    def __getitem__(s,v): return s.f(v)

NECKKEEP={'tib':.95,'gpb':.95,'jbb':.95,'jor':.95,'saa':.95,'ike':.95,'lou':.95,'jay':.95,'tny':.95,'bos':.95}      # how far up the body's own neck is kept

# ---- pictures twice as fine as the frame: the same places, read at their own size
import sculpt75,cv2 as _cv
_smp=sculpt75.Views.sample
def _sample(s,I,p):
    k=I.shape[0]/s.S
    if k>1.01: q=np.array(p[:,:2],np.float64)*k; return _smp(s,I,q)
    return _smp(s,I,p)
sculpt75.Views.sample=_sample
