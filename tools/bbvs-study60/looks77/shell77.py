# shell77.py : hair, cap and beard as solid forms, from pictures of the same head wearing them
import sys; sys.path[:0]=['/home/claude/n3/m4']
from geo77 import *
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
from cut77 import KEY as K8,paintid
import json
def nearkey(I,K):
    """which of the key colours each pixel is, one colour at a time"""
    b=None
    for i,k in enumerate(np.asarray(K,np.float32)):
        d=((I.astype(np.float32)-k)**2).sum(2)
        if b is None: b=d; c=np.zeros(d.shape,np.int8)
        else: m=d<b; c[m]=i; b=np.where(m,d,b)
    return c
class GV:
    """pictures brought into the bare head's own frame, on a larger canvas. same reading as Views"""
    def __init__(s,h,tag):
        s.meta=json.load(open(f'{O}{h}{tag}.json')); s.S=s.meta['S']; s.by={v:s.meta['by'] for v in VIEW}; s.im={};s.cl={};s.N={};s.M={};s.ed={};s.alb={}; s.h=h
        for v in VIEW:
            im=cv2.imread(f'{RF}{h}{tag}_{v}.png',-1); I=cv2.imread(f'{RF}{h}{tag}I_{v}.png',-1); c=nearkey(I[...,2::-1],K8); c[I[...,3]<128]=-1; s.im[v]=im; c=c.astype(np.int8); s.cl[v]=c; b=cv2.imread(f'{RF}{h}{tag}N_{v}.png',-1); A=im[...,3]>128
            if b is None: s.N[v]=np.zeros(im.shape[:2]+(3,),np.float32); s.M[v]=np.zeros(im.shape[:2],bool)
            else: n=b[...,2::-1].astype(np.float32)/127.5-1; l=np.linalg.norm(n,axis=2); ok=(b[...,3]>200)&A; n=n/np.maximum(.2,l)[...,None]; n[...,2]=np.maximum(n[...,2],.02); n/=np.linalg.norm(n,axis=2,keepdims=True); w=n[...,0:1]*AX[v]+n[...,1:2]*np.array([0,1.,0])+n[...,2:3]*DIR[v]; s.M[v]=ok; s.N[v]=(w*ok[...,None]).astype(np.float16)
            a=cv2.imread(f'{RF}{h}{tag}A_{v}.png',-1); s.alb[v]=lin((a if a is not None else im)[...,2::-1].astype(np.float32)/255.).astype(np.float16)
    def sample(s,I,p): return Views.sample(s,np.asarray(I,np.float32),p)
    def only(s,M,own=True,blur=0,rim=None):
        """the same pictures, but only one material counts"""
        o=object.__new__(GV); o.__dict__.update(s.__dict__); o.N={};o.M={};o.ed={}
        for v in VIEW:
            K=M[v]&(s.im[v][...,3]>128); o.M[v]=s.M[v]&(cv2.erode(K.astype(np.uint8),np.ones((5,5),np.uint8))>0); m_=o.M[v].astype(np.float32); n=s.N[v].astype(np.float32)*m_[...,None]
            if blur: w=cv2.GaussianBlur(m_,(0,0),blur); n=cv2.GaussianBlur(n,(0,0),blur)/np.maximum(.05,w)[...,None]; l=np.linalg.norm(n,axis=2,keepdims=True); n=n/np.maximum(.05,l)*m_[...,None]
            o.N[v]=n.astype(np.float16); K=cv2.morphologyEx(K.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); cs,_=cv2.findContours(K,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); cs=[q[:,0] for q in cs if len(q)>40]
            if not cs: o.ed[v]=(np.full((20,2),-1e4),np.tile([[1.,0]],(20,1))); continue
            cs=np.concatenate(cs).astype(float)+.5; g=cv2.GaussianBlur(K.astype(np.float32),(0,0),3); gx,gy=cv2.Sobel(g,cv2.CV_32F,1,0),cv2.Sobel(g,cv2.CV_32F,0,1); q=cs.astype(int); nn=nrm(-np.stack([gx[q[:,1],q[:,0]],gy[q[:,1],q[:,0]]],1)); keep=np.ones(len(q),bool)
            if not own: A=s.im[v][...,3]>128; oth=cv2.dilate((A&~K.astype(bool)).astype(np.uint8),np.ones((9,9),np.uint8))>0; keep=~oth[q[:,1].clip(0,s.S-1),q[:,0].clip(0,s.S-1)]
            if rim is not None: keep&=~rim(v,q,nn)
            o.ed[v]=(cs[keep],nn[keep]) if keep.sum()>20 else (np.full((20,2),-1e4),np.tile([[1.,0]],(20,1)))
        return o
def spanrows(gv,M,front=('front','back'),side=('left','right')):
    S=gv.S; X=np.full((S,2),np.nan); Z=np.full((S,2),np.nan)
    for r in range(S):
        x=[];z=[]
        for v in front:
            e=np.where(M[v][r])[0]; sg=1 if v=='front' else -1
            if len(e)>3: x.append(np.sort((e[[0,-1]]-S/2)*sg/U))
        for v in side:
            e=np.where(M[v][r])[0]; sg=1 if v=='left' else -1
            if len(e)>3: z.append(np.sort((e[[0,-1]]-S/2)*sg/U))
        if x: X[r]=np.mean(x,0)
        if z: Z[r]=np.mean(z,0)
    return ~np.isnan(X[:,0])&~np.isnan(Z[:,0]),X,Z
def solidform(gv,rows,p=2.2,g=.008,carve=None,grow=0.,sig=1.3):
    """rows of ovals, then what the pictures show in front of it is cut away"""
    ok,X,Z=rows; S=gv.S; by=gv.by['front']; r=np.where(ok)[0]; r0,r1=r.min(),r.max(); f=lambda a:np.convolve(np.pad(np.interp(np.arange(r0,r1+1),r,a[r]),4,'edge'),np.ones(9)/9,'valid'); x0,x1,z0,z1=f(X[:,0]),f(X[:,1]),f(Z[:,0]),f(Z[:,1]); lo=np.array([x0.min(),(by-r1)/U,z0.min()])-.05; hi=np.array([x1.max(),(by-r0)/U,z1.max()])+.05; n=np.ceil((hi-lo)/g).astype(int); o=np.zeros((n[1],n[0],n[2]),np.float32); xx=lo[0]+np.arange(n[0])*g; zz=lo[2]+np.arange(n[2])*g; yy=lo[1]+np.arange(n[1])*g
    for j in range(n[1]):
        rr=by-yy[j]*U
        if rr<r0 or rr>r1: continue
        q=[np.interp(rr,np.arange(r0,r1+1),a) for a in(x0,x1,z0,z1)]; a,b=(q[1]-q[0])/2+grow,(q[3]-q[2])/2+grow
        if a<.004 or b<.004: continue
        o[j]=((np.abs((xx[:,None]-(q[0]+q[1])/2)/a)**p+np.abs((zz[None]-(q[2]+q[3])/2)/b)**p)<1)
    if carve is not None: o*=carve(xx,yy,zz)
    o=gaussian_filter(o,sig); v,fa,_,_=marching_cubes(o,.5); v=v[:,[1,0,2]]*g+lo; fa=fa[:,[0,2,1]]; q=np.cross(v[fa[:,1]]-v[fa[:,0]],v[fa[:,2]]-v[fa[:,0]]); vol=(q*v[fa[:,0]]).sum()/6; fa=fa if vol>0 else fa[:,::-1]; return v,biggest_(fa,len(v))
def biggest_(F,n): l=lab_(F,n); b=np.bincount(l[F.ravel()]).argmax(); return F[l[F[:,0]]==b]
def carver(gv,M,hX,hF,views=('front','left','right'),slack=.012,deep={}):
    """keeps a place only if no picture looks through it: backdrop, or skin that lies behind it"""
    S=gv.S; D={}
    for v in views: z,_=raster(cam(hX,v,S,gv.by[v]),hF,S); A=gv.im[v][...,3]>128; hair=cv2.dilate(M[v].astype(np.uint8),np.ones((3,3),np.uint8))>0; D[v]=(np.where(z<-1e20,-1e9,z)/U,A,hair)
    def f(xx,yy,zz):
        ny,nx,nz=len(yy),len(xx),len(zz); k=np.ones((ny,nx,nz),bool)
        for v in views:
            z,A,hair=D[v]; r=np.clip((gv.by[v]-yy*U).astype(int),0,S-1)
            if v in('front','back'): sg=1 if v=='front' else -1; c=np.clip((xx*sg*U+S/2).astype(int),0,S-1); dep=z[r][:,c]; a=A[r][:,c]; h=hair[r][:,c]; d=zz[None,None]*sg; cut=(~h)[:,:,None]&((~a)[:,:,None]|(d>dep[:,:,None]-deep.get(v,slack)))
            else: sg=1 if v=='left' else -1; c=np.clip((zz*sg*U+S/2).astype(int),0,S-1); dep=z[r][:,c]; a=A[r][:,c]; h=hair[r][:,c]; d=xx[None,:,None]*(-sg); cut=(~h)[:,None]&((~a)[:,None]|(d>dep[:,None]-deep.get(v,slack)))
            k&=~cut
        return k
    return f
def shape(gv,V,F,levels=((.022,8,60),(.0135,8,30),(.0095,5,14)),free=None,log=False,w=(4.,2.,.8),kn=.9):
    for (L,it,near),ws in zip(levels,w): V,F=remesh(V,F,L); fr=np.ones(len(V)) if free is None else free(V); V=fit(V,F,gv,fr,it=it,k_n=kn,w_s=ws,near=near,smooth={.022:.08,.0135:.04}.get(L,.015),log=log)
    return V,F
def dress(h,tag,views,rows,top=.16,size=1.9,cx=None):
    """views: name -> (rgba, class) of the dressed head as cut out. rows: {'left':[(row there, row in the bare front)...],'nose':(column there, column in the bare side)}. everything lands in the bare head's frame on a larger canvas"""
    lb=np.load(f'{O}{h}w_lm.npy'); S=json.load(open(f'{O}{h}w.json'))['S']; lg=np.load(f'{O}{h}{tag}_lm.npy'); S2=int(S*size); pt=int(S*top); by=S+pt; use=np.array([33,263,133,362,1,2,4,5,6,168,61,291,0,17,13,14,105,334,70,300,152,199]); a,b=lg[use,:2],lb[use,:2]; ma,mb=a.mean(0),b.mean(0); k=((a-ma)*(b-mb)).sum()/((a-ma)**2).sum(); t=mb-k*ma; print('  dressed front: scale',round(float(k),3),'off by',np.round(np.abs(k*a+t-b).mean(0),1)); out={}
    def put(v,fx,fy,q):
        A,ci=views[v]; X_,Y_=np.meshgrid(fx(np.arange(S2)-S2/2+S/2).astype(np.float32),fy(np.arange(S2)-pt).astype(np.float32)); al=cv2.remap(A[...,3].astype(np.float32)/255,X_,Y_,cv2.INTER_LINEAR); rgb=cv2.remap(A[...,:3].astype(np.float32),X_,Y_,cv2.INTER_CUBIC).clip(0,255); c=cv2.remap((ci+1).astype(np.float32),X_,Y_,cv2.INTER_NEAREST).astype(int)-1; c[al<.5]=-1; out[v]=(np.dstack([rgb,al*255]).astype(np.uint8),c)
    put('front',lambda x:(x-t[0])/k,lambda y:(y-t[1])/k,1)
    if 'left' in views: p=np.array(rows['left'],float); ks=k*rows.get('side',1.05); o_=np.mean(p[:,1]-ks*p[:,0]); p=np.array([[(y-o_)/ks,y] for y in(p[0,1],p[-1,1])]); nx,nb=rows['nose']; f=lambda y:np.where(y<p[0,1],p[0,0]+(y-p[0,1])/ks,np.where(y>p[-1,1],p[-1,0]+(y-p[-1,1])/ks,np.interp(y,p[:,1],p[:,0]))); put('left',lambda x:(x-nb)/ks+nx,f,1); print('  side: scale',round(ks,3)); A,c=out['left']; out['right']=(A[:,::-1].copy(),c[:,::-1].copy())
    if 'back' in views:
        A,ci=views['back']; r=np.where((A[...,3]>128).any(1))[0].min(); r2=np.where((out['front'][0][...,3]>128).any(1))[0].min()-pt; xs=np.where((A[r:r+int(.5*S/k),:,3]>128).any(0))[0]; xm=(xs.min()+xs.max())/2 if cx is None else cx; put('back',lambda x:(x-S/2)/k+xm,lambda y:(y-r2)/k+r,1)
    for v,(A,c) in out.items(): cv2.imwrite(f'{RF}{h}{tag}_{v}.png',A); cv2.imwrite(f'{RF}{h}{tag}I_{v}.png',paintid(c))
    json.dump(dict(S=S2,by=by,k=float(k)),open(f'{O}{h}{tag}.json','w')); return out
