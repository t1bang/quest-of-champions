# surface maps for a cut-out view: one look at the whole, then closer looks at parts whose fine relief is laid over it
import sys; sys.path.insert(0,'/home/claude/n2/py'); import lock77; __name__=='__main__' and lock77.take('nrm','bake')
# python3 nrmset.py list.json      [{im: rgba.png, out: N.png, parts:[[x0,y0,x1,y1],...] as shares of the square}]
import sys,json,time; sys.path.insert(0,'/home/claude/n2/py')
import nrm; from nrm import *
def feather(h,w,m):
    r=np.minimum.outer(np.minimum(np.arange(h)+1,h-np.arange(h)),np.full(w,1e9)); c=np.minimum(np.arange(w)+1,w-np.arange(w))[None]; return np.clip(np.minimum(r,c)/m,0,1).astype(np.float32)
def one(j):
    im=cv2.imread(j['im'],-1); a=im[...,3:]/255. if im.shape[2]==4 else np.ones(im.shape[:2]+(1,)); rgb=(im[...,2::-1]*a+255*(1-a)).astype(np.uint8); S=max(rgb.shape[:2]); W=normal(rgb,j.get('long',1024)).astype(np.float32) if j.get('whole',True) else np.zeros(rgb.shape,np.float32); m=(a[...,0]>.5).astype(np.float32); acc=np.zeros_like(W); wt=np.zeros(W.shape[:2],np.float32)
    for x0,y0,x1,y1 in j.get('parts',[]):
        x0,x1=int(x0*rgb.shape[1]),int(x1*rgb.shape[1]); y0,y1=int(y0*rgb.shape[0]),int(y1*rgb.shape[0]); s=slice(y0,y1),slice(x0,x1); Q=normal(np.ascontiguousarray(rgb[s]),j.get('plong',1024)).astype(np.float32); f=feather(y1-y0,x1-x0,.06*S)*1.; acc[s]+=Q*f[...,None]; wt[s]+=f
    if not j.get('whole',True): W=acc/np.maximum(1e-4,wt)[...,None]
    elif wt.max()>0:
        k=wt>1e-3; Q=acc/np.maximum(1e-3,wt)[...,None]; sg=.018*S; b=lambda X:cv2.GaussianBlur(X*m[...,None],(0,0),sg)/np.maximum(.05,cv2.GaussianBlur(m,(0,0),sg))[...,None]; g=np.clip(wt,0,1)[...,None]
        # broad shape from the whole view, fine shape from the closer one
        L=b(W); H=Q-b(np.where(k[...,None],Q,W)); W=W*(1-g)+(.65*L+.35*b(np.where(k[...,None],Q,W))+H)*g
    W[...,0]*=-1; W/=np.maximum(1e-6,np.linalg.norm(W,axis=2,keepdims=True))      # red to the right, green up, blue to the camera
    o=np.dstack([((W[...,::-1]+1)*127.5).clip(0,255).astype(np.uint8),(a[...,0]*255).astype(np.uint8)]); o[...,:3][a[...,0]<.02]=128; cv2.imwrite(j['out'],o)
if __name__=='__main__':
    for j in json.load(open(sys.argv[1])):
        import os
        if os.path.exists(j['out']) and os.path.getmtime(j['out'])>os.path.getmtime(j['im']): print('kept',j['out'].split('/')[-1]); continue
        t=time.time(); one(j); print('surface',j['out'].split('/')[-1],round(time.time()-t),'s',flush=True)
