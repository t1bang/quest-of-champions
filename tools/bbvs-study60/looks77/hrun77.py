# heads, step by step: hrun77.py cut|surf|flat|frame|build kirh ...
import sys; sys.path[:0]=['/home/claude/n3/m4','/home/claude/n2/look','/home/claude/n2/py']
from cfg77 import *
import cv2,json,subprocess,os
from cut77 import *
from cut77 import matte,classes,paintid,KEY,back
from views77 import split,flats
import hconf
WHOH={'kirh':'windsay','tih':'ti','gph':'souljagp','jbh':'jbiii'}
def cut(h,flip=True,S=1056):
    """front and side pictures of one size -> squares. he or she looks to the left in the side picture"""
    q=WHOH[h]; out={}
    for n,v in(('hf','front'),('hs','right')):
        im=cv2.imread(f'{P}{q}_{n}.png'); I=cv2.imread(f'{P}{q}_{n}id.png'); a,M,I2,l,box=split(im,I,1); c=classes(I2,M); w_=np.zeros(im.shape[:2],np.uint8); [cv2.fillPoly(w_,[np.array(p,np.int32)],1) for p in hconf.E.get(h,{}).get(v,[])]; a=np.where(w_>0,0,a); c=np.where(w_>0,-1,c); H,W=im.shape[:2]; x0=(S-W)//2; y0=(S-H)//2; A=np.zeros((S,S,4),np.uint8); C=np.full((S,S),-1); m=cv2.dilate((l==box[0][0]).astype(np.uint8),np.ones((5,5),np.uint8)); A[y0:y0+H,x0:x0+W]=np.dstack([im,(a*m*255).astype(np.uint8)]); c=np.where(a*m>.5,c,-1); C[y0:y0+H,x0:x0+W]=c; out[v]=(A,C)
    A,C=out['right']; out['left']=(A[:,::-1].copy(),C[:,::-1].copy())
    for v,(A,C) in out.items(): cv2.imwrite(f'{RF}{h}_{v}.png',A); cv2.imwrite(f'{RF}{h}I_{v}.png',paintid(C))
    print(h,{v:np.bincount(C[C>=0],minlength=8).tolist() for v,(A,C) in out.items()})
def surf(h,parts=((.12,.10,.88,.86),)): json.dump([dict(im=f'{RF}{h}_{v}.png',out=f'{RF}{h}N_{v}.png',parts=[list(p) for p in parts]) for v in('front','right')],open(f'{P}n_{h}.json','w')); subprocess.run([sys.executable,'/home/claude/n2/py/nrmset.py',f'{P}n_{h}.json'],check=True); b=cv2.imread(f'{RF}{h}N_right.png',-1)[:,::-1].copy(); b[...,2]=255-b[...,2]; cv2.imwrite(f'{RF}{h}N_left.png',b)
def rear(h,hairrow):
    """nothing was drawn from behind: the outline of the front, mirrored, hair above a row and skin below"""
    A=cv2.imread(f'{RF}{h}_front.png',-1)[:,::-1].copy(); C=np.where(A[...,3]>128,0,-1); C[:hairrow][C[:hairrow]>=0]=5; f=cv2.imread(f'{RF}{h}A_front.png',-1); c=cv2.imread(f'{RF}{h}I_front.png',-1); hr=(c[...,2]>200)&(c[...,0]>200)&(c[...,1]<80); sk=(c[...,2]>200)&(c[...,0]<80)&(c[...,1]<80); o=np.zeros_like(A); o[...,3]=A[...,3]; o[C==5,:3]=np.median(f[hr][:,:3],0) if hr.any() else 60; o[C==0,:3]=np.median(f[sk][:,:3],0)
    for p,q in(('',o),('A',o),('I',paintid(C))): cv2.imwrite(f'{RF}{h}{p}_back.png',q)
    # its surface: round from side to side, and up and down as the outline of the side view runs
    M=A[...,3]>128; S=M.shape[0]; L=cv2.imread(f'{RF}{h}_left.png',-1)[...,3]>128; r=np.arange(S); xb=np.array([np.where(L[i])[0].min() if L[i].any() else np.nan for i in r]); ok=~np.isnan(xb); xb=np.interp(r,r[ok],xb[ok]); k=np.exp(-(np.arange(-40,41)/14.)**2); k/=k.sum(); xb=np.convolve(np.pad(xb,40,'edge'),k,'valid'); sl=np.gradient(xb); n=np.zeros((S,S,3),np.float32); n[...,2]=1
    for i in r:
        x=np.where(M[i])[0]
        if len(x)<4: continue
        a,b=x.min(),x.max(); u=(np.arange(S)-(a+b)/2)/max(2,(b-a)/2); v=np.clip(u,-.985,.985); n[i]=np.stack([np.sign(v)*np.abs(v)**1.25,-sl[i]*(1-v*v)**.5,np.sqrt(1-v*v)],1)
    n/=np.linalg.norm(n,axis=2,keepdims=True); o=np.zeros_like(A); o[...,:3]=((n[...,::-1]+1)*127.5).clip(0,255); o[...,3]=A[...,3]; cv2.imwrite(f'{RF}{h}N_back.png',o)
def look(h,out='/tmp/m76/h.jpg',grid=True):
    r=[]
    for v in('front','left'):
        for p in('','N','A','I'):
            A=cv2.imread(f'{RF}{h}{p}_{v}.png',-1); 
            if A is None: continue
            a=A[...,3:]/255.; q=(A[...,:3]*a+90*(1-a)).astype(np.uint8)
            if p=='' and grid:
                for y in range(0,q.shape[0],50): cv2.line(q,(0,y),(q.shape[1],y),(0,255,255) if y%100==0 else (0,140,140),1); cv2.putText(q,str(y),(2,y+14),0,.45,(255,255,255),1)
                for x in range(0,q.shape[1],100): cv2.line(q,(x,0),(x,q.shape[0]),(255,160,0),1); cv2.putText(q,str(x),(x+2,q.shape[0]-6),0,.45,(255,255,255),1)
            r.append(cv2.resize(q,(760,760),interpolation=cv2.INTER_AREA) if p=='' else cv2.resize(q,(760,760),interpolation=cv2.INTER_AREA))
    n=len(r)//2; cv2.imwrite(out,np.vstack([np.hstack(r[:n]),np.hstack(r[n:])]))
def unshine(o,c,cls=0,sig=38):
    """white gloss on skin: brightness stays for the next step, the colour comes back from the skin around it"""
    L=lin(o[...,2::-1]/255.); g=L@np.array([.3,.6,.1],np.float32)+1e-4; m=c==cls; v=g[m]; q=m&(g>np.percentile(v,25))&(g<np.percentile(v,60)); D=np.median(L[q]/g[q][:,None],0); r=L[...,2]/g/D[2]; w=np.clip((r-1.10)/.30,0,1)*np.clip((np.log(g/np.median(v))+.9)/.5,0,1)*m; w=cv2.GaussianBlur(w.astype(np.float32),(0,0),1.5); a=(m*(1-w)**2).astype(np.float32); b=cv2.GaussianBlur(a,(0,0),sig); C=cv2.GaussianBlur((L/g[...,None])*a[...,None],(0,0),sig)/np.maximum(.02,b)[...,None]; k=np.clip(b/.10,0,1)[...,None]; C=C*k+D*(1-k); C/=np.maximum(1e-4,C@np.array([.3,.6,.1],np.float32))[...,None]; e=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)*w; L=L*(1-e)[...,None]+C*g[...,None]*e[...,None]; return np.clip(srgb(L)*255,0,255).astype(np.uint8)[...,::-1]
def even(o,c,cls=0,k=.72,sig=34,keep=.26):
    """broad light and shade left on the skin go; brows, lips, freckles and cheeks stay"""
    L=lin(o[...,2::-1]/255.); l=np.log(L@np.array([.3,.6,.1],np.float32)+.004); m=cv2.erode((c==cls).astype(np.uint8),np.ones((3,3),np.uint8)).astype(np.float32); md=np.median(l[m>0]); w=m*np.exp(-((l-md)/.75)**2); low=None
    for s_ in(1.6,1.,1.):
        low=cv2.GaussianBlur(l*w,(0,0),sig*s_)/np.maximum(1e-3,cv2.GaussianBlur(w,(0,0),sig*s_)); w=m*np.exp(-((l-low)/keep)**2)
    g=np.exp(-k*np.clip(low-md,-.75,.55)); fade=cv2.GaussianBlur((c==cls).astype(np.float32),(0,0),2.5); L=L*(1+(g-1)*fade)[...,None]; return np.clip(srgb(L)*255,0,255).astype(np.uint8)[...,::-1]
def flat_(h):
    for v in('front','right','left'):
        A=cv2.imread(f'{RF}{h}_{v}.png',-1); N=cv2.imread(f'{RF}{h}N_{v}.png',-1); I=cv2.imread(f'{RF}{h}I_{v}.png',-1); c=((I[...,2::-1].astype(int)[:,:,None]-KEY.astype(int)[None,None])**2).sum(3).argmin(2); c[I[...,3]<128]=-1; k_,l_,s_,_=cv2.connectedComponentsWithStats((c==5).astype(np.uint8)); c[np.isin(l_,[i for i in range(1,k_) if s_[i,4]<7000])]=0; n=N[...,2::-1].astype(np.float32)/127.5-1; n/=np.maximum(1e-3,np.linalg.norm(n,axis=2,keepdims=True)); o,_,q=flat(A[...,:3],n,np.where(c==6,0,c),(A[...,3]>128).astype(np.uint8),shine=(0,)); c_=np.where((c==0)|(c==6),0,c); o=even(unshine(o,np.where(c==0,0,9)),c_); cv2.imwrite(f'{RF}{h}A_{v}.png',np.dstack([o,A[...,3]])); print(h,v,'light',np.round(q,2))
if __name__=='__main__':
    a=sys.argv[1]
    for h in sys.argv[2:]:
        if a=='cut': cut(h)
        if a=='surf': surf(h)
        if a=='flat': flat_(h)
        if a=='look': look(h)
        if a=='rear': rear(h,hconf.REAR[h])
