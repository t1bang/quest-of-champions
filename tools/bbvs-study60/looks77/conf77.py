# how each of the four is finished
import worn77,worn88,worn90,worn91
def gear_bos(*a): import gear91; return gear91.bos(*a)
def prints_bos(*a): import print91; print91.prints_rim.C=getattr(prints_bos,'C',[]); return print91.bos(*a)
def gear_ike(*a): import gear88; return gear88.ike(*a)
def gear_lou(*a): import gear88; return gear88.lou(*a)
def gear_jay(*a): import gear88; return gear88.jay(*a)
def gear_gp(*a): import gp77; return gp77.gear(*a)
from bake75 import lin
import numpy as np
def box77(b):
    """places in the pictures that do not count for a garment"""
    def f(v,c):
        m=np.zeros(c.shape,bool)
        if v in b: x0,y0,x1,y1=b[v]; m[y0:y1,x0:x1]=True
        return m
    return f
def nearhand(g,r=26):
    """beside the hand the trousers lie in its shadow"""
    import cv2
    def f(v,c):
        m=g(v,c)
        if v in('left','right'): h=(c==0).astype(np.uint8); h[:470]=0; h[900:]=0; m=m|(cv2.dilate(h,np.ones((2*r+1,2*r+1),np.uint8))>0)
        return m
    return f
def fade_jb(P,N,N2,col,ro,cl):
    """the back of the head is in no picture: short black hair that fades out at the neck, like at his sides"""
    from gear77 import vn,nrm
    az=np.degrees(np.arctan2(np.abs(P[:,0]),-(P[:,2]-.02))); w=np.clip((66-az)/26,0,1); w=w*w*(3-2*w)*np.clip((P[:,1]-.33)/.11,0,1)*np.clip((.02-P[:,2])/.03,0,1); y=P[:,1]+.012*(vn(P/.045)-.5); d=np.clip((y-.462)/.135,0,1); d=d*d*(3-2*d); fine=vn(P/.0042); d2=np.clip(d*1.25-(1-d)*(fine-.35)*.9,0,1); sk=np.median(col[(cl[:,0]>.8)&(P[:,1]>.40)&(P[:,1]<.60)&(np.abs(P[:,0])>.12)&(P[:,2]<.1)],0); hair=np.array([.0052,.0046,.0044])*(.7+.7*vn(P/.007))[:,None]; t=sk*(1+.10*(vn(P/.02)-.5))[:,None]; c=t*(1-d2)[:,None]+hair*d2[:,None]; e=.0012; h=lambda Q:vn(Q/.0085)+.6*vn(Q/.0045+7.); g=np.stack([(h(P+np.eye(3)[q]*e)-h(P))/e for q in range(3)],1); g-=(g*N).sum(1,keepdims=True)*N; n2=nrm(N-g*.0042*d[:,None]); return col*(1-w)[:,None]+c*w[:,None],nrm(N2*(1-w)[:,None]+n2*w[:,None]),ro*(1-w)+(.55+.18*d)*w
def gapban(g,px=15):
    """between the legs the backdrop shines into the edge of the cloth"""
    import cv2
    def f(v,c):
        m=g(v,c)
        if v in('front','back'): d=cv2.distanceTransform((c>=0).astype(np.uint8),cv2.DIST_L2,5); r=np.arange(c.shape[0])[:,None]; x=np.arange(c.shape[1])[None]; m=m|((d<px)&(np.abs(x-c.shape[1]/2)<95)&(r>560)&(r<900))
        return m
    return f
def gear_jb(h,inf,cm,gv,B,pl):
    """ear defenders and shooting glasses, made to his head"""
    import gear77,head75; from cfg77 import O; from geo77 import U
    d=np.load(O+h+'_h1.npz'); X=d['X']; lm=np.load(O+h+'w_lm.npy'); import json; S=json.load(open(f'{O}{h}w.json'))['S']; b0,b1,t0,t1=head75.EARBOX[h]; ye=(S-lm[[33,263],1].mean())/U; ey=(S-(t0+t1)/2)/U; ez=((b0+b1)/2-S/2)/U; m=(np.abs(X[:,1]-ey)<.02)&(np.abs(X[:,2]-ez)<.05); ex=np.abs(X[m,0]).max(); m=(np.abs(X[:,1]-ye)<.03)&(X[:,2]>ez+.15); half=np.abs(X[m,0]).max(); zf=X[(np.abs(X[:,1]-ye)<.03)&(np.abs(X[:,0])<.05),2].max()+1.0*cm; print('   ears at',round(ex,3),round(ey,3),round(ez,3),'glasses',round(ye,3),round(zf,3),round(half,3),'top',round(float(X[:,1].max()),3)); return gear77.defenders((ex-.25*cm,ey,ez),X[:,1].max(),cm)+gear77.visor(ye-.1*cm,zf,half,cm,(ey+1.6*cm,ez+1.0*cm))
def sidebrow(v,c):
    """the end of the brow is taken from the picture in front only, or it shows twice"""
    m=np.zeros(c.shape,bool)
    if v in('left','right'): x=np.arange(c.shape[1])[None]; x=x if v=='left' else c.shape[1]-1-x; r=np.arange(c.shape[0])[:,None]; m=(r>268)&(r<430)&(x>602)
    return m
def softbrow(y0,y1):
    ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
    return lambda P:ss(.080,.124,P[:,2])*ss(y0,y0+.030,P[:,1])*(1-ss(y1-.036,y1,P[:,1]))
def sidebrow_t(v,c):
    m=np.zeros(c.shape,bool)
    if v in('left','right'): x=np.arange(c.shape[1])[None]; x=x if v=='left' else c.shape[1]-1-x; r=np.arange(c.shape[0])[:,None]; m=(r>238)&(r<402)&(x>602)
    return m
def evenhue(P,col,k=.65,r=.036):
    """where one picture is redder than the next, the skin comes back to one tone"""
    from scipy.spatial import cKDTree
    i=np.random.default_rng(4).choice(len(P),min(len(P),24000),replace=False); t=cKDTree(P[i]); q=np.stack([np.log((col[i,0]+.002)/(col[i,1]+.002)),np.log((col[i,2]+.002)/(col[i,1]+.002))],1); d,j=t.query(P[i],k=140,workers=2); a=np.exp(-(d/r)**2); low=(q[j]*a[...,None]).sum(1)/a.sum(1)[:,None]; md=np.median(low,0); d,j=t.query(P,k=6,workers=2); a=1/(d+.002); lo=(low[j]*a[...,None]).sum(1)/a.sum(1)[:,None]; e=np.exp(-k*np.clip(lo-md,-.5,.5)); o=col.copy(); o[:,0]*=e[:,0]; o[:,2]*=e[:,1]; return o
def face_tny(P,N,N2,col,ro,cl):
    """the light band at the temples, where the front picture meets those from the side, goes"""
    from bod77 import evenskin; from cfg77 import O
    y=(1056-np.load(O+'tnyhw_lm.npy')[[13,14],1].mean())/1000.; f=(cl[:,0]>.6)&(P[:,1]>.26); i=np.where(f)[0]
    if len(i)>5000: q=evenskin(P[i],col[i],np.ones(len(i)),None,k=.70,r=.034,floor=9.); q=evenhue(P[i],q); lip=np.clip(1-np.abs(P[i,0])/.11,0,1)*np.clip(1-np.abs(P[i,1]-y)/.055,0,1); w=(1-np.clip(lip*3,0,1))[:,None]; col=col.copy(); col[i]=col[i]*(1-w)+q*w; print('   face evened: texels',len(i))
    return col,N2,ro
def face_bos(P,N,N2,col,ro,cl):
    """broad shade out of the cheeks, and dark hair on the skin under the beard so nothing light shines through it"""
    import gear91; from gear77 import vn; from scipy.spatial import cKDTree; from bod77 import evenskin
    f=(cl[:,0]>.6)&(P[:,1]>.26)&(P[:,2]>-.16); i=np.where(f)[0]
    if len(i)>5000: q=evenskin(P[i],col[i],np.ones(len(i)),None,k=.62,r=.036,floor=9.); q=evenhue(P[i],q); lip=np.clip(1-np.abs(P[i,0])/.11,0,1)*np.clip(1-np.abs(P[i,1]-.425)/.055,0,1); w=(1-np.clip(lip*3,0,1))[:,None]; col=col.copy(); col[i]=col[i]*(1-w)+q*w
    L=gear91.LAST
    if L.get('M') is not None:
        d,j=cKDTree(L['V']).query(P,k=4,workers=2); a=1/(d+.002)**2; m=(L['M'][j]*a).sum(1)/a.sum(1); u=np.clip((m-.42)/.22,0,1)*np.clip((.022-d[:,0])/.010,0,1)*(cl[:,0]>.2)*np.clip((.478-P[:,1])/.012,0,1); u=np.clip(u*1.5-(1-u)*vn(P/.0045)*.8,0,1)[:,None]; h=np.array([.0085,.0072,.0070])*(.7+.8*vn(P/.004))[:,None]; col=col*(1-u)+h*u; ro=ro*(1-u[:,0])+.7*u[:,0]; print('   hair on the skin under the beard: texels',int((u>.5).sum()))
    return col,N2,ro
def onebrow(v,c):
    """the brow of the side picture sits a little off the one in front: only the front counts"""
    import cv2
    m=np.zeros(c.shape,bool)
    if v in('left','right'): h=(c==5).astype(np.uint8); h[:392]=0; h[474:]=0; x=np.arange(c.shape[1])[None]; x=x if v=='left' else c.shape[1]-1-x; h=h*(x>610); m=cv2.dilate(h,np.ones((13,13),np.uint8))>0
    return m
def belt_ti(P,N,N2,col,ro,met,cl):
    """a black leather belt all the way round, and a steel buckle in front"""
    from gear77 import vn,nrm
    from scipy.spatial import cKDTree
    a=np.arctan2(P[:,0],P[:,2]); b=np.linspace(-np.pi,np.pi,73); i=np.clip(((a+np.pi)/(2*np.pi)*72).astype(int),0,71); top=np.array([np.percentile(P[i==q,1],99.7) if (i==q).sum()>30 else np.nan for q in range(72)]); ok=~np.isnan(top); top=np.interp(np.arange(72),np.where(ok)[0],top[ok]); top=np.convolve(np.r_[top[-2:],top,top[:2]],np.ones(5)/5,'valid'); d=np.interp(a,(b[:-1]+b[1:])/2,top)-P[:,1]
    l=col@np.array([.3,.6,.1]); sat=(col.max(1)-col.min(1))/np.maximum(1e-4,col.max(1)); up=np.clip((.0265+.0155*np.clip((P[:,2]+.02)/.05,0,1)-d)/.004,0,1); lea=np.clip((cl[:,7]+cl[:,4]-.30)/.2,0,1); grey=np.clip((.50-sat)/.12,0,1); w=np.maximum(np.maximum(lea,grey),np.clip((col[:,0]-col[:,2])/.004,0,1)*(l<.09)*(P[:,2]>.02))*up; bk=(P[:,2]>.02)&(np.abs(P[:,0])<.032); steel=w*np.clip((l-.10)/.08,0,1)*bk; w=w*(1-steel); c=np.array([.0135,.0130,.0135])*(.75+.6*vn(P/.004))[:,None]*np.clip(.6+2.2*l,.6,1.5)[:,None]; col=col*(1-w)[:,None]+c*w[:,None]; col=col*(1-steel)[:,None]+np.array([.30,.30,.31])*steel[:,None]; ro=ro*(1-w-steel)+.80*w+.42*steel; met=met*(1-w)*(1-steel)+steel; return col,ro,np.clip(met,0,1),nrm(N2*(1-.4*w)[:,None]+N*(.4*w)[:,None])
def gear_ti(h,inf,cm,gv,B,pl):
    import gear77,head75; from cfg77 import O; d=np.load(O+h+'_h1.npz'); X=d['X']; S=1056; b0,b1,t0,t1=head75.EARBOX[h]; yl=(S-t1)/1000.+.45*cm; zl=((b0*.35+b1*.65)-S/2)/1000.; q=(np.abs(X[:,1]-yl)<.35*cm)&(np.abs(X[:,2]-zl)<1.6*cm)&(X[:,0]>0); p=X[q][X[q,0].argmax()]; print('   ear lobe at',p.round(3)); return gear77.hoops(p,cm,r=2.6,t=.17)
def goldlike(col):
    l=col@np.array([.3,.6,.1]); sat=(col.max(1)-col.min(1))/np.maximum(1e-4,col.max(1)); rg=col[:,0]/np.maximum(1e-4,col[:,1]); return np.clip((sat-.45)/.15,0,1)*np.clip((rg-1.15)/.15,0,1)*np.clip((2.6-rg)/.3,0,1)*np.clip((l-.025)/.03,0,1),l
def shine_(col,l,w,ro,met,r=.24):
    md=np.median(l[w>.6]) if (w>.6).sum()>30 else .2; g=np.array([1.,.62,.18])[None]*np.clip((l/max(1e-4,md))**.55,.40,1.20)[:,None]; return col*(1-w)[:,None]+g*w[:,None],ro*(1-w)+r*w,np.where(w>.5,1.,met*(1-w))
def gold_lou(P,N,N2,col,ro,met,cl):
    """the cuffs of his jacket are gold metal"""
    from bod77 import fighter; r=gold_lou.r=getattr(gold_lou,'r',None) or fighter('lou'); w=np.zeros(len(P)); g,l=goldlike(col)
    for s in'LR': a=r['A']['Wrist'+s]; e=r['A']['Elbow'+s]; ax=(a-e)/np.linalg.norm(a-e); t=(P-a)@ax; w=np.maximum(w,np.clip((t+.0395)/.0025,0,1)*(np.linalg.norm(P-a,axis=1)<.09))
    w=w*np.clip(g*1.6,0,1); print('   gold cuffs: texels',int((w>.5).sum())); c,ro,met=shine_(col,l,w,ro,met)
    # gold piping along the open front and the hem
    from bod77 import arc; A=arc(gold_lou.C)
    if A is not None:
        d,j=A[0].query(P,distance_upper_bound=.012,workers=2); ok=np.isfinite(d); X=np.zeros_like(P); X[ok]=A[0].data[j[ok]]; o=P-X; o/=np.maximum(1e-6,np.linalg.norm(o,axis=1))[:,None]; b=.0056; k=ok&(np.abs(P[:,0])<.135)&(X[:,1]<.738)&(X[:,1]>.45)&(P[:,1]<.745); k=k*np.clip((b-d)/.0008,0,1); k=np.where(np.isfinite(k),k,0); t=np.clip((d-b*.45)/(b*.55),-1,1); t=np.where(np.isfinite(t),t,0); N2=N2*(1-k)[:,None]+(N+o*(t*.75)[:,None])*k[:,None]; N2/=np.maximum(1e-6,np.linalg.norm(N2,axis=1))[:,None]; g_=np.array([.78,.50,.13])*(.92+.08*np.cos(t*3))[:,None]; c=c*(1-k)[:,None]+g_*k[:,None]; ro=ro*(1-k)+.30*k; met=np.maximum(met,k); print('   gold piping: texels',int((k>.5).sum()))
    return c,ro,met,N2
def buckle_lou(P,N,N2,col,ro,met,cl):
    g,l=goldlike(col); w=g*np.clip((.034-np.abs(P[:,0]-.004))/.004,0,1)*np.clip((P[:,1]-.590)/.004,0,1)*np.clip((.628-P[:,1])/.004,0,1)*(P[:,2]>.03)*np.clip((cl[:,7]+cl[:,4]-.3)/.3,0,1); print('   buckle: texels',int((w>.5).sum())); c,ro,met=shine_(col,l,w,ro,met); return c,ro,met,N2
def patch_ike(P,N,N2,col,ro,met,cl):
    """the sewn patch on his chest straight from the front picture, sharp and whole"""
    import cv2
    A=lin(cv2.imread('/home/claude/n1/ref/ikeXA_front.png',-1)[...,2::-1].astype(np.float32)/255.).astype(np.float32); S=A.shape[0]; m=np.zeros((S,S),np.uint8); cv2.fillPoly(m,[np.array([[1328,679],[1433,685],[1435,772],[1334,764]],np.int32)],255); d=cv2.dilate(m,np.ones((29,29),np.uint8)).astype(np.float32)/255.; d=cv2.GaussianBlur(d,(0,0),4.); x=(S/2+P[:,0]*2000.).astype(np.float32); y=(2*1170-P[:,1]*2000.).astype(np.float32); i=np.where((P[:,2]>.02)&(N[:,2]>-.15)&(x>1290)&(x<1475)&(y>640)&(y<810))[0]
    if len(i)<200: print('   patch not found'); return col,ro,met,N2
    f=lambda I:cv2.remap(I,x[i][None],y[i][None],cv2.INTER_LINEAR)[0]; k=f(d); c=f(A); o=(k>.03)&(k<.5)&(c[:,2]<.4*c[:,0]); g=np.clip(np.median(col[i][o],0)/np.maximum(.004,np.median(c[o],0)),.75,1.3) if o.sum()>60 else np.ones(3); g=np.full(3,g[0]); col=col.copy(); col[i]=col[i]*(1-k)[:,None]+c*g*k[:,None]; print('   patch: texels',int((k>.5).sum()),'gain',g[0].round(2)); return col,ro,met,N2
def underarm(P,N): return np.clip((np.abs(N[:,0])-.30)/.25,0,1)*np.clip((np.abs(P[:,0])-.07)/.02,0,1)*np.clip((.165-np.abs(P[:,0]))/.02,0,1)*np.clip((P[:,1]-.52)/.03,0,1)*np.clip((.80-P[:,1])/.04,0,1)
ALLV=('front','left','right','back')
C={
'kir':dict(headcfg=dict(ban=onebrow),cap=720,captris=6500,caplook=dict(ro=.80,tuck=1),lashes=dict(),worn=worn77.kir,ring=.12,tilt=-14.,
  bodycfg=dict(blotch=.85,paint={'top':{1:(178,190,240)},'pants':{3:(178,190,240),7:(40,62,176)}},hem={'top':dict(w=.0062)},level={'pants':.55,'top':.45},power={'pants':6.,'top':7.},cuff=(lin(np.array([34,62,176.])/255.)*np.array([.80,.85,.92]),.36,.030,.030),relief={'skin':1.2,'top':1.15,'pants':1.2,'shoes':1.2})),
'tib':dict(cap=720,captris=6500,caplook=dict(ro=.80,tuck=1,noskin=1),lashes=dict(L=(.70,1.0)),worn=worn77.tib,ring=.12,tilt=-14.,gear=gear_ti,
  bodycfg=dict(fixup={'pants':belt_ti},blotch=.85,grain=('pants','top'),near={'top':3},hem={'top':dict(w=.0050)},level={'top':.30},ban={'pants':box77(dict(right=(636,530,722,622),left=(494,530,580,622),back=(601,674,621,754))),'top':box77(dict(right=(532,356,582,406),left=(634,356,684,406)))},relief={'skin':1.1,'top':1.15,'pants':1.15,'shoes':1.2})),
'gpb':dict(elbow=('L','R'),worn=worn77.gpb,gear=gear_gp,beard=.40,lashes=dict(L=(.42,.62),low=.35),ring=-.20,tilt=-10.,tris=dict(top=4400,pants=5000,skin=6600),bodycfg=dict(paint={'top':{1:(134,34,43)}},prints=('top',),odd=9.,even=.12,clean={'top':lambda P:P[:,1]>.853},power={'skin':24.,'top':16.},grain=('pants','top'),trim={'top':(5,10)},hem={'top':dict(w=.0066)},level={'top':.35},levelin={'top':(.85,.022,lambda P,N:np.clip((.655-P[:,1])/.03,0,1)*np.clip((-N[:,2]+.45)/.3,0,1)),'pants':(.7,.026,lambda P,N:np.clip((np.abs(N[:,0])-.35)/.25,0,1)*np.clip((P[:,1]-.30)/.05,0,1)*np.clip((.56-P[:,1])/.03,0,1))},ban={'pants':gapban(nearhand(box77(dict(left=(552,1040,622,1086),right=(593,1040,663,1086))))),'top':box77(dict(back=(430,538,790,652),front=(420,598,800,640)))},relief={'skin':1.15,'top':1.1,'pants':1.15,'shoes':1.2})),
'jbb':dict(chinhair=True,throat=.040,skinfix=(.80,.80,.95),headcfg=dict(face=fade_jb,gain=np.array([1.08,1.08,1.06])),worn=worn77.jbb,ring=-.13,tilt=-12.,gear=gear_jb,tris=dict(vest=5600,top=3000,pants=5200,skin=5600),bodycfg=dict(blotch=.85,clean={'top':lambda P:np.ones(len(P),bool),'vest':lambda P:P[:,1]>.862},grain=('pants','top'),hem={'top':dict(w=.0054),'vest':dict(w=.0046)},level={'top':.30,'pants':.2},ban={'pants':gapban(nearhand(lambda v,c:np.zeros(c.shape,bool)))},relief={'skin':1.15,'top':1.1,'pants':1.15,'vest':1.3,'shoes':1.2})),
# ---- the new Tone: jersey over a hoodie, title belt, headphones and red locs
'bos':dict(chinhair=True,throat=.030,skinfix=(.80,.76,.74),headcfg=dict(views=ALLV,crown=1,ban=sidebrow,softban=softbrow(.632,.750),face=face_bos,gain=np.array([.80,.76,.74])),headtris=11000,facecm=12.4,worn=worn91.bos,gear=gear_bos,beard=.30,ring=-.02,tilt=-14.,place=dict(s=.189,t=[.001,.8862,.0185]),tris=dict(top=7600,pants=5000,skin=3400),evenedge='top',shorter=(.570,.018),allow=dict(top=[1,2,7]),
  bodycfg=dict(ban={'pants':gapban(lambda v,c:np.zeros(c.shape,bool))},pattern={'top':('back',(502,275,650,422))},ownpattern=1,hem={'top':dict(w=.0060)},stripe=(.42,.012,.016),fixup={'top':prints_bos},near={'top':5},blotch=.85,power={'skin':24.,'top':16.},grain=('pants',),relief={'skin':1.15,'top':1.15,'pants':1.2,'shoes':1.2})),
# ---- the new Tony T: head, body, harness and rig as real pieces
'tny':dict(chinhair=True,throat=.034,headcfg=dict(views=ALLV,crown=1,ban=sidebrow_t,softban=softbrow(.660,.812),face=face_tny),headtris=12000,lashes=dict(L=(.40,.58),low=.3),worn=worn90.tny,ring=-.13,tilt=-12.,tris=dict(top=4400,pants=5400,skin=6600),
  bodycfg=dict(ban={'pants':gapban(lambda v,c:np.zeros(c.shape,bool))},near={'top':3},blotch=.85,power={'skin':24.,'top':16.},grain=('top','pants'),hem={'top':dict(w=.0058)},gloves=worn90.gloves,relief={'skin':1.15,'top':1.15,'pants':1.2,'shoes':1.2})),
# ---- the five from the four-view sheets
'saa':dict(chinhair=True,throat=.040,headcfg=dict(views=ALLV,crown=1),headtris=13000,lashes=dict(L=(.40,.58),low=.3),facecm=12.4,worn=worn88.saa,ring=-.13,tilt=-12.,tris=dict(top=4200,pants=5200,skin=5600),
  bodycfg=dict(ban={'pants':gapban(lambda v,c:np.zeros(c.shape,bool))},stripe=(.012,.27,.27),blotch=.85,power={'skin':24.,'top':16.},grain=('top','pants'),near={'top':4},level={'top':.72,'pants':.35},relief={'skin':1.15,'top':1.15,'pants':1.2,'shoes':1.2})),
'ike':dict(chinhair=True,throat=.040,headcfg=dict(views=ALLV,crown=1),headtris=13000,facecm=12.6,worn=worn88.ike,gear=gear_ike,ring=-.13,tilt=-12.,tris=dict(top=4200,pants=5400,skin=5600),
  bodycfg=dict(ban={'pants':gapban(lambda v,c:np.zeros(c.shape,bool))},fixup={'top':patch_ike},levelin={'top':(.85,.030,underarm)},near={'top':5},grain=('pants',),hemband={'pants':dict(w=.0115,thread=(.30,.15,.055))},blotch=.85,power={'skin':24.,'top':16.},relief={'skin':1.15,'top':1.15,'pants':1.2,'shoes':1.2})),
'jay':dict(chinhair=True,throat=.034,headcfg=dict(views=ALLV,crown=(.84,.14)),headtris=13000,lashes=dict(L=(.40,.58),low=.3),worn=worn88.jay,gear=gear_jay,beard=.25,ring=-.02,tilt=-12.,tris=dict(top=4600,pants=5400,skin=5600),
  bodycfg=dict(ban={'pants':gapban(lambda v,c:np.zeros(c.shape,bool))},levelin={'top':(.85,.030,underarm)},near={'top':5},grain=('pants',),hemband={'pants':dict(w=.0115,thread=(.30,.20,.11))},blotch=.85,odd=9.,even=.12,power={'skin':24.,'top':16.},relief={'skin':1.15,'top':1.2,'pants':1.2,'shoes':1.2})),
'lou':dict(chinhair=True,throat=.030,headcfg=dict(views=ALLV,crown=1),headtris=10000,facecm=11.8,worn=worn88.lou,gear=gear_lou,beard=.40,ring=.10,tilt=-14.,tris=dict(vest=7600,top=2600,pants=5000,skin=2600),
  bodycfg=dict(ban={'pants':gapban(lambda v,c:np.zeros(c.shape,bool))},fixup={'vest':gold_lou,'pants':buckle_lou},pattern={'vest':('back',(618,300,700,632)),'pants':('back',(520,690,596,900))},blotch=.85,power={'skin':24.,'top':16.,'vest':22.,'pants':22.},relief={'skin':1.15,'top':1.15,'vest':1.1,'pants':1.1,'shoes':1.2})),
'jor':dict(cap=9999,captris=5200,caplook=dict(ro=.62,rim=3.,round=1),lashes=dict(L=(.44,.66),low=.35),worn=worn88.jor,ring=.12,tilt=-14.,tris=dict(top=3400,pants=5200,skin=7600),
  bodycfg=dict(ban={'pants':gapban(lambda v,c:np.zeros(c.shape,bool))},stripe=(.24,.09,.42),blotch=.85,power={'skin':24.,'top':16.},grain=('top','pants'),near={'top':3},level={'top':.72,'pants':.35},relief={'skin':1.15,'top':1.15,'pants':1.2,'shoes':1.2})),
}
