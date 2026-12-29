# fine88.py : the pictures at twice the size, ready to paint with: flat colours with their small shadows, and the fine surface
import sys; sys.path[:0]=['/home/claude/n3/m4']
from cfg77 import *
import cv2
from bake75 import lin
from sculpt75 import AX,DIR,VIEW
G_=np.array([.3,.6,.1],np.float32)
def has(p): return all(os.path.exists(f'{RF}{p}X{q}_{v}.png') for v in VIEW for q in('','A','N'))
def bl(a,s): return cv2.GaussianBlur(a,(0,0),s) if s<14 else cv2.resize(cv2.GaussianBlur(cv2.resize(a,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),s/4.),(a.shape[1],a.shape[0]),interpolation=cv2.INTER_LINEAR)
def alb1(p,v,Vw,sig,ex,lo=.35,hi=1.7,soft=2.3,skin=(0,)):
    """flat colour of one view at twice the size. the fine weave the picture model leaves on skin is smoothed"""
    A=cv2.imread(f'{RF}{p}XA_{v}.png',-1); X=cv2.imread(f'{RF}{p}X_{v}.png',-1); S2=A.shape[0]; k=S2/Vw.S; c=cv2.resize(Vw.cl[v].astype(np.int16),(S2,S2),interpolation=cv2.INTER_NEAREST); a=lin(A[...,2::-1].astype(np.float32)/255.).astype(np.float32); L=lin(X[...,2::-1].astype(np.float32)/255.).astype(np.float32)@G_; del A,X
    s=np.isin(c,skin)
    if soft and s.any():
        w=bl(s.astype(np.float32),soft); q=np.maximum(.05,w); t=np.stack([bl(a[...,i]*s,soft)/q for i in range(3)],2); d=-np.log((L+.01)/(bl(L*s,3.2*soft)/np.maximum(.05,bl(s.astype(np.float32),3.2*soft))+.01)); u=((1-np.clip((d-.17)/.15,0,1))*s*.96)[...,None].astype(np.float32); u=bl(u[...,0],.8)[...,None]*s[...,None]; a=a*(1-u)+t*u; L=L*(1-u[...,0])+bl(L*s,soft)/q*u[...,0]      # only dark marks stay sharp: freckles, creases, stubble
    m=(c>=0).astype(np.float32); w=bl(m,sig*k); B=bl(L*m,sig*k)/np.maximum(.05,w); r=np.clip((L+.004)/(B+.004),lo,hi)**ex
    return (a*(r*m+1-m)[...,None]).astype(np.float16)
def det1(p,v,Vw,sig,soft=1.3,skin=(0,)):
    """fine surface of one view without its broad slopes"""
    N=cv2.imread(f'{RF}{p}XN_{v}.png',-1); X=cv2.imread(f'{RF}{p}X_{v}.png',-1); S2=X.shape[0]; k=S2/Vw.S; n=N[...,2::-1].astype(np.float32)/127.5-1; n[...,2]=np.maximum(n[...,2],.02); n/=np.maximum(1e-3,np.linalg.norm(n,axis=2,keepdims=True)); m=(X[...,3]>200)&(cv2.resize(Vw.cl[v].astype(np.int16),(S2,S2),interpolation=cv2.INTER_NEAREST)>=0); m=m.astype(np.float32); w=(n[...,0:1]*AX[v].astype(np.float32)+n[...,1:2]*np.array([0,1.,0],np.float32)+n[...,2:3]*DIR[v].astype(np.float32)).astype(np.float32); del n,N,X
    if soft: q=np.maximum(.05,bl(m,soft)); w=np.stack([bl(w[...,i]*m,soft)/q for i in range(3)],2)
    b=bl(m,sig*k); q=np.maximum(.08,b); g=(m*np.clip((b-.55)/.35,0,1)); return np.stack([(w[...,i]-bl(w[...,i]*m,sig*k)/q)*g for i in range(3)],2).astype(np.float16)
def alb(p,Vw,sig,ex,lo=.35,hi=1.7,**o): return {v:alb1(p,v,Vw,sig,ex,lo,hi,**o) for v in VIEW}
def det(p,Vw,sig,**o): return {v:det1(p,v,Vw,sig,**o) for v in VIEW}
if __name__=='__main__':
    import t_head,time; from shell77 import GV
    h=sys.argv[1]; g=GV(h,'g'); t0=time.time(); a=alb(h+'w',g,7.,.38,.5,1.35); print('colours',round(time.time()-t0,1)); d=det(h+'w',g,9.); print('surface',round(time.time()-t0,1)); from bake75 import srgb
    S=a['front'].shape[0]; r=np.s_[int(S*.36):int(S*.70),int(S*.30):int(S*.70)]; o=(srgb(a['front'][r].astype(np.float32))*255).clip(0,255)[...,::-1]; q=(d['front'][r].astype(np.float32)*300+128).clip(0,255)[...,::-1]; cv2.imwrite('/tmp/m76/fine.jpg',np.hstack([o,q]).astype(np.uint8))
