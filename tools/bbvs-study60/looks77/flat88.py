# flat88.py k.. : surface maps at both sizes, light taken out of the pictures, the fine pictures too
import sys; sys.path[:0]=['/home/claude/n3/m4','/home/claude/n2/look','/home/claude/n2/py']
from cfg77 import *
import cv2,hrun77
from cut77 import *
V4=('front','left','back','right')
def small(k):
    for v in V4:
        N=cv2.imread(f'{RF}{k}XN_{v}.png',-1); A=cv2.imread(f'{RF}{k}_{v}.png',-1); S=A.shape[0]; n=N[...,:3].astype(np.float32)/127.5-1; n=cv2.resize(n,(S,S),interpolation=cv2.INTER_AREA); n/=np.maximum(1e-3,np.linalg.norm(n,axis=2,keepdims=True)); cv2.imwrite(f'{RF}{k}N_{v}.png',np.dstack([((n+1)*127.5).clip(0,255),A[...,3]]).astype(np.uint8))
def cls(I): c=((I[...,2::-1].astype(np.int32)[:,:,None]-KEY.astype(np.int32)[None,None])**2).sum(3).argmin(2); c[I[...,3]<128]=-1; return c
def flats(k,head):
    for v in V4:
        A=cv2.imread(f'{RF}{k}_{v}.png',-1); N=cv2.imread(f'{RF}{k}N_{v}.png',-1); c=cls(cv2.imread(f'{RF}{k}I_{v}.png',-1)); n=N[...,2::-1].astype(np.float32)/127.5-1; n/=np.maximum(1e-3,np.linalg.norm(n,axis=2,keepdims=True)); M=(A[...,3]>128).astype(np.uint8)
        if head: o,_,q=flat(A[...,:3],n,np.where(c==6,0,c),M,shine=(0,)); c_=np.where((c==0)|(c==6),0,c); o=hrun77.even(hrun77.unshine(o,np.where(c==0,0,9)),c_)
        else:
            o,_,q=flat(A[...,:3],n,c,M,shine=(0,6)); o=hrun77.even(hrun77.unshine(o,np.where(c==0,0,9),sig=26),c,k=.55,sig=30,keep=.34)
            for z in EVEN.get(k,()): o=hrun77.even(o,c,cls=z,k=.55,sig=46,keep=.45)
        cv2.imwrite(f'{RF}{k}A_{v}.png',np.dstack([o,A[...,3]])); print(k,v,'light',np.round(q,2),flush=True); fine(k,v)
EVEN={'bos':(1,3),'tny':(1,3),'jor':(1,3),'saa':(1,3),'ike':(1,),'jay':(1,)}
def fine(k,v):
    """what was taken out of the small picture goes out of the fine one as well, its detail stays"""
    A=cv2.imread(f'{RF}{k}_{v}.png',-1); B=cv2.imread(f'{RF}{k}A_{v}.png',-1); X=cv2.imread(f'{RF}{k}X_{v}.png',-1); m=(A[...,3]>128).astype(np.float32)[...,None]; b=lambda q:cv2.GaussianBlur(q*m,(0,0),1.2)/np.maximum(.05,cv2.GaussianBlur(m[...,0],(0,0),1.2))[...,None]; r=(b(lin(B[...,:3]/255.))+.0015)/(b(lin(A[...,:3]/255.))+.0015); r=np.where(m>0,r,0); r=cv2.resize(r,X.shape[:2],interpolation=cv2.INTER_LINEAR)/np.maximum(.05,cv2.resize(m[...,0],X.shape[:2],interpolation=cv2.INTER_LINEAR))[...,None]; o=np.clip(srgb(lin(X[...,:3]/255.)*np.clip(r,.1,6))*255,0,255).astype(np.uint8); cv2.imwrite(f'{RF}{k}XA_{v}.png',np.dstack([o,X[...,3]]))
if __name__=='__main__':
    for k in sys.argv[1:]: small(k); flats(k,k.endswith('h'))
