# print91.py : what is printed on Tone's jersey: a black T1 in front, his name and T1 on the back, two small patches of his own on the chest. drawn, then laid straight onto the cloth
import numpy as np,cv2
from belt91 import Art,ARCH,ANT
INK=(.0125,.0120,.0130); GOLD=(.78,.47,.10); RED=(.42,.010,.014); WHITE=(.70,.70,.71)
def slabT(x,y,w,h,s,b,e): return [(x-w/2,y),(x+w/2,y),(x+w/2,y+b+e),(x+w/2-e*1.05,y+b+e),(x+w/2-e*1.35,y+b),(x+s/2,y+b),(x+s/2,y+h),(x-s/2,y+h),(x-s/2,y+b),(x-w/2+e*1.35,y+b),(x-w/2+e*1.05,y+b+e),(x-w/2,y+b+e)]
def one(x,y,w,h,s,f): return [(x+w/2-s,y+f*1.05),(x-w/2+s*.10,y+f*1.35),(x-w/2+s*.10,y+f*.62),(x+w/2-s*.92,y),(x+w/2,y),(x+w/2,y+h),(x+w/2-s,y+h)]
def star(x,y,r): t=np.linspace(0,2*np.pi,11)[:-1]-np.pi/2; q=np.where(np.arange(10)%2==0,r,r*.42); return list(zip(x+q*np.cos(t),y+q*np.sin(t)))
def sheet(front):
    """400 x 480 drawing points, one is a thousandth of a unit. x from the middle, y from .98 downwards"""
    a=Art(400,480,4.); a.C[:]=0; A=np.zeros_like(a.H); c=200.; Y=lambda y:(.98-y)*1000.
    def put(m,col): nonlocal A; a.paint(m,col); A=np.maximum(A,m)
    if front:
        put(np.maximum(a.poly(slabT(c-41,Y(.806),92,175,31,29,13)),a.poly(one(c+50,Y(.806),50,175,31,30))),INK)
        x,y=c-93,Y(.8640); put(a.poly([(x-16,y-17),(x+16,y-17),(x+16,y+17),(x-16,y+17)]),INK); put(np.maximum(a.text('T',ARCH,20,x-4,y-4,13),a.poly(*[star(x-10.5+7*i,y+12,2.6) for i in range(4)])),WHITE); put(a.text('1',ARCH,20,x+7,y-3,8),RED)
        x,y=c+92,Y(.8640); put(a.poly([(x-27,y-11),(x+27,y-11),(x+30,y),(x+27,y+11),(x-27,y+11),(x-30,y)]),INK); put(np.maximum(a.text('VOICE OF',ANT,8.2,x,y-4.6,30),a.text('CHAMPIONS',ANT,9.4,x,y+4.8,45)),GOLD)
    else:
        put(a.text('BOSS',ARCH,36,c,Y(.8060),112,0,4),INK); put(np.maximum(a.poly(slabT(c-25,Y(.777),62,130,23,22,9)),a.poly(one(c+37,Y(.777),35,130,22,21))),INK)
    return a.C,np.clip(A,0,1),a.k
HOODIE=np.array([.0165,.0160,.0168])
def twocloths(P,N,col,ro,rim=None):
    """white jersey over a black hoodie: the line between them runs clean, and the inside of the hood is black too"""
    from scipy.spatial import cKDTree
    rng=np.random.default_rng(2); l=col@np.array([.3,.6,.1]); z=((P[:,1]>.775)&(np.abs(P[:,0])<.17))|((np.abs(P[:,0])>.15)&(P[:,1]>.55)); i=np.where(z)[0]
    if len(i)<2000: return col,ro
    s=rng.choice(i,min(len(i),90000),replace=False); b=(l[s]<.105).astype(float); inner=np.zeros(len(P))
    if rim is not None: d,j=cKDTree(rim).query(P); inner=np.clip((.021-d)/.006,0,1); b=np.maximum(b,(inner[s]>.5))
    Q=np.column_stack([P[s],N[s]*.006]); t=cKDTree(Q); m=b.copy()
    for r in(.0085,.0070,.0070): d,j=t.query(Q,k=80,workers=2); w=np.exp(-(d/r)**2); m=(m[j]*w).sum(1)/w.sum(1); m=np.clip((m-.5)*1.7+.5,0,1)
    J=getattr(prints_rim,'J',None)
    if J is not None:      # sleeves: white down to the hem, black from there to the elbow, whatever the pictures left open
        for sd in'LR':
            a_,q_=J['Shoulder'+sd],J['Elbow'+sd]; ln=np.linalg.norm(q_-a_); ax=(q_-a_)/ln; v=P[s]-a_; tt=v@ax/ln; rr=np.linalg.norm(v-(tt*ln)[:,None]*ax,axis=1); arm=(tt>.30)&(rr<.10)&(P[s][:,0]*(1 if sd=='L' else -1)>.12); g=np.linspace(.35,1.15,41); f=arm&(N[s][:,2]>.35); w_=np.array([(b[f&(np.abs(tt-x)<.02)]).mean() if (f&(np.abs(tt-x)<.02)).sum()>12 else np.nan for x in g]); ok=~np.isnan(w_); hit=[x for x,y in zip(g[ok],w_[ok]) if y>.5 and x>.45]
            if not hit: continue
            t0=hit[0]-.010; k0=np.clip((tt-t0)/.016+.5,0,1); far=np.clip((np.abs(tt-t0)-.012)/.02,0,1); m[arm]=(m*(1-far)+k0*far)[arm]; print('   sleeve',sd,'ends at',round(float(t0),3),'of the upper arm, corners',int(arm.sum()))
    d,j=t.query(np.column_stack([P[i],N[i]*.006]),k=16,workers=2); w=np.exp(-(d/.0032)**2)+1e-6; k=(m[j]*w).sum(1)/w.sum(1); k=np.clip((k-.5)/.16+.5,0,1); k=np.maximum(k,inner[i]); white=(l[s]>.22)&(m<.35); tw=cKDTree(P[s][white]); d,j=tw.query(P[i],k=24,workers=2); w=1/(d+.003)**2; W=(col[s][white][j]*w[...,None]).sum(1)/w.sum(1)[:,None]
    c=col[i]; li=l[i]; dark=np.clip((.15-li)/.06,0,1); bl=c*dark[:,None]+HOODIE[None]*(.80+.35*np.clip(li/.45,0,1.2))[:,None]*(1-dark)[:,None]; wh=c*(1-dark)[:,None]+W*dark[:,None]; col=col.copy(); ro=ro.copy(); col[i]=bl*k[:,None]+wh*(1-k)[:,None]; ro[i]=ro[i]*(1-k)+np.maximum(ro[i],.84)*k; print('   hood and undersleeves: texels made black',int(((k>.5)&(dark<.5)).sum()),'made white',int(((k<.5)&(dark>.5)).sum())); return col,ro
class prints_rim: C=[]
def bos(P,N,N2,col,ro,met,cl):
    import hood91; rim=[c for c in getattr(prints_rim,'C',[]) if hood91.kind(c)=='neck']; col,ro=twocloths(P,N,col,ro,hood91.even(max(rim,key=len),12,220) if rim else None)
    l=col@np.array([.3,.6,.1]); jersey=np.clip((cl[:,1]-.35)/.3,0,1)*np.clip((l-.10)/.08,0,1); ref=np.median(l[jersey>.9]) if (jersey>.9).sum()>500 else .45; sh=np.clip(l/ref,.45,1.35); col=col.copy(); tot=0
    for front in(True,False):
        C,A,k=sheet(front); s=1. if front else -1.; w=np.clip((N[:,2]*s-.16)/.16,0,1)*np.clip((.152-np.abs(P[:,0]))/.006,0,1)*jersey; i=np.where((w>.01)&(P[:,1]>.55)&(P[:,1]<.95))[0]
        if not len(i): continue
        x=((P[i,0]*s*1000+200)*k).astype(np.float32); y=((.98-P[i,1])*1000*k).astype(np.float32); g=lambda I:np.concatenate([cv2.remap(I.astype(np.float32),x[q:q+30000][None],y[q:q+30000][None],cv2.INTER_LINEAR,borderValue=0)[0] for q in range(0,len(x),30000)]); a=g(cv2.GaussianBlur(A,(0,0),1.))*w[i]; c=g(C)*(.35+.65*sh[i])[:,None]; col[i]=col[i]*(1-a)[:,None]+c*a[:,None]; ro[i]=ro[i]*(1-a)+.58*a; tot+=int((a>.5).sum())
    print('   prints on the jersey: texels',tot); return col,ro,met,N2
if __name__=='__main__':
    o=[]
    for f in(True,False): C,A,k=sheet(f); I=C*A[...,None]+.62*(1-A[...,None]); I=np.where(I<.0031308,I*12.92,1.055*np.clip(I,1e-6,1)**(1/2.4)-.055); o.append((I[...,::-1]*255).clip(0,255).astype(np.uint8))
    cv2.imwrite('/tmp/m90/two.jpg',cv2.resize(np.hstack(o),None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA))
