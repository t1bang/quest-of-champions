# head75.py : the template's head pulled onto a fighter's four head pictures. keeps the template's corners, so its face actions still work
import sys,json,time; sys.path.insert(0,'/home/claude/n1/py')
import ann75
from sculpt75 import *
from sculpt75 import _l
import face2d, trimesh
O='/home/claude/n1/out/'
KEY=np.array([[255,0,0],[0,255,0],[0,0,255],[0,255,255],[255,255,0],[255,0,255],[255,255,255],[255,128,0]],float)   # skin cotton leather denim metal hair eye satin
CH={'toneh':dict(ph=dict(african=1.),yaw=4.8,hat=2),'dachamanh':dict(ph=dict(african=.8,caucasian=.2),yaw=4.,hat=5),'tonyth':dict(ph=dict(african=1.,age=.8),yaw=.6,hat=None,patch=True),'oxh':dict(ph=dict(caucasian=1.,age=.75,weight=1.2),yaw=3.,hat=None,beard=True)}
def turncam(deg):
    t=np.radians(deg); AX['front']=np.array([np.cos(t),0,np.sin(t)]); DIR['front']=np.array([-np.sin(t),0,np.cos(t)])
def classes(k,v):
    im=cv2.imread(f'{R}ref/{k}wI_{v}.png',-1); q=im[...,2::-1].astype(np.float32); d=np.stack([((q-c)**2).sum(2) for c in KEY],2); c=d.argmin(2); c[im[...,3]<128]=-1; return c
def slotweights(m):
    n=m.template_vertices.shape[0]; W=np.zeros((n,len(SLOTS))); wd=m.vertex_bone_weights.numpy(); ii=m.vertex_bone_indices.numpy(); lab=list(m.bone_labels); Wa=np.zeros((n,len(lab))); np.add.at(Wa,(np.repeat(np.arange(n),ii.shape[1]),ii.ravel()),wd.ravel()); s=slotmap()
    for i,l in enumerate(lab):
        for a,v in s[l].items(): W[:,SI[a]]+=v*Wa[:,i]
    return W/W.sum(1,keepdims=True)
def tface(V,F,skin):
    """468 face points on the template: draw it, find the points, look up the surface"""
    f=F[skin]; S=1100; lo,hi=V[np.unique(f)].min(0),V[np.unique(f)].max(0); c=(lo+hi)/2; sc=S*.8/(hi[1]-lo[1]); P=np.column_stack([(V[:,0]-c[0])*sc+S/2,S/2-(V[:,1]-c[1])*sc,V[:,2]*sc]); z,i=raster(P,f,S); vn=vnorm(V,F); m=i>=0; g=f[i[m]]; yy,xx=np.where(m); A,B,C=[P[g[:,k]] for k in range(3)]; ar=(B[:,0]-A[:,0])*(C[:,1]-A[:,1])-(B[:,1]-A[:,1])*(C[:,0]-A[:,0]); px,py=xx+.5,yy+.5
    w1=((px-A[:,0])*(C[:,1]-A[:,1])-(py-A[:,1])*(C[:,0]-A[:,0]))/ar; w2=((B[:,0]-A[:,0])*(py-A[:,1])-(B[:,1]-A[:,1])*(px-A[:,0]))/ar; n=nrm(vn[g[:,0]]*(1-w1-w2)[:,None]+vn[g[:,1]]*w1[:,None]+vn[g[:,2]]*w2[:,None]); L=nrm(np.array([-.35,.55,.75])); s=.28+.72*np.clip(n@L,0,1)
    im=np.full((S,S,3),150,np.uint8); im[m]=np.clip(s[:,None]*np.array([130,165,215]),0,255); q,sc_=face2d.points(im,S/2,S*.42,S*.55); print('  template face score',np.round(sc_,1)); T=np.full(468,-1); W=np.zeros((468,3))
    for j,(x,y,_) in enumerate(q):
        x_,y_=int(np.clip(x,0,S-1)),int(np.clip(y,0,S-1)); t=i[y_,x_]
        if t<0:
            r=8; b=i[max(0,y_-r):y_+r,max(0,x_-r):x_+r]; t=b[b>=0][0] if (b>=0).any() else -1
        if t<0: continue
        A,B,C=P[f[t]]; ar=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]); a=((x-A[0])*(C[1]-A[1])-(y-A[1])*(C[0]-A[0]))/ar; b=((B[0]-A[0])*(y-A[1])-(B[1]-A[1])*(x-A[0]))/ar; w=np.clip([1-a-b,a,b],0,1); T[j]=t; W[j]=w/w.sum()
    return f[np.maximum(T,0)],W,T>=0,im,q

EARBOX={'toneh':(653,790,724,972),'dachamanh':(603,728,606,843),'tonyth':(448,592,462,735),'oxh':(652,778,485,712)}       # back, tragus, top, lobe in the left picture
RIM=[12005,11989,12006,12012,11986,12008,12007,7564,11997,11975,12130,11976,11999,11996,12017,11987,12009,12002,12004,12014,12015,12016,12013,12044,12023,12010,12003]
MID=[10,151,9,8,168,6,197,195,5,4,1,2,164,0,17,18,200,199,175]
def mirror(V):
    from scipy.spatial import cKDTree
    return cKDTree(V).query(V*[-1,1,1])[1]
def loops(F,sel):
    """boundary loops of the chosen triangles, each in order"""
    f=F[sel]; e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); s=set(map(tuple,e)); b={a:c for a,c in s if (c,a) not in s}; out=[]
    while b:
        a=next(iter(b)); l=[a]; n=b.pop(a)
        while n in b: l.append(n); n=b.pop(n)
        out.append(np.array(l))
    return out
def arcs(p,up=True):
    """closed polygon (x,y up) -> upper and lower line as functions of the share from the first to the last corner"""
    a,b=p[:,0].argmin(),p[:,0].argmax(); i,j=sorted((a,b)); q1=p[i:j+1]; q2=np.vstack([p[j:],p[:i+1]]); 
    o=[]
    for q in(q1,q2):
        if q[0,0]>q[-1,0]: q=q[::-1]
        o.append(q)
    o.sort(key=lambda q:-np.interp(.5*(q[0,0]+q[-1,0]),q[:,0],q[:,1])); return o,p[a],p[b]
def white(k):
    """eye openings in the front picture: contour per eye, image left first"""
    c=(classes(k,'front')==6).astype(np.uint8); lm=np.load(O+k+'w_lm.npy'); out=[]
    for a,b in((33,133),(362,263)):
        x0,x1=lm[a,0],lm[b,0]; w=x1-x0; y=(lm[a,1]+lm[b,1])/2; m=np.zeros_like(c); r=slice(int(y-w*.6),int(y+w*.6)),slice(int(x0-w*.25),int(x1+w*.25)); m[r]=c[r]; n,l,s,_=cv2.connectedComponentsWithStats(m)
        if n<2 or s[1:,4].max()<w*w*.08: out.append(None); continue
        q=(l==1+s[1:,4].argmax()).astype(np.uint8); q=cv2.GaussianBlur(q*255,(0,0),1.2); cs,_=cv2.findContours((q>127).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); out.append(max(cs,key=len)[:,0].astype(float)+.5)
    return out
class HV(Views):
    """like Views, for the common frame, with some materials left out"""
    def __init__(s,k,skip=None,own=False,rim=None):
        """own: every edge of the piece counts, also where it lies over skin. rim: rows below which the cut neck edge is ignored"""
        s.S=cv2.imread(f'{R}ref/{k}w_front.png',-1).shape[0]; s.k=k; s.by={v:s.S for v in VIEW}; s.im={}; s.N={}; s.M={}; s.ed={}; s.cl={}; S=s.S
        for v in VIEW:
            im=cv2.imread(f'{R}ref/{k}w_{v}.png',-1); s.im[v]=im; A=im[...,3]>128; b=cv2.imread(f'{R}ref/{k}wN_{v}.png',-1); n=b[...,2::-1].astype(np.float32)/127.5-1; l=np.linalg.norm(n,axis=2); ok=(b[...,3]>200)&A; n=n/np.maximum(.2,l)[...,None]; n[...,2]=np.maximum(n[...,2],.02); n/=np.linalg.norm(n,axis=2,keepdims=True); c=classes(k,v); s.cl[v]=c; X=np.zeros((S,S),bool) if skip is None else skip(k,v,c)&A
            E=cv2.dilate(X.astype(np.uint8),np.ones((9,9),np.uint8))>0; w=n[...,0:1]*AX[v]+n[...,1:2]*np.array([0,1.,0])+n[...,2:3]*DIR[v]; s.M[v]=ok&~E; s.N[v]=(w*s.M[v][...,None]).astype(np.float32)
            K=A&~X; K=cv2.morphologyEx(K.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); cs,_=cv2.findContours(K,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); cs=np.concatenate([q[:,0] for q in cs if len(q)>40]).astype(float)+.5; g=cv2.GaussianBlur(K.astype(np.float32),(0,0),3); gx,gy=cv2.Sobel(g,cv2.CV_32F,1,0),cv2.Sobel(g,cv2.CV_32F,0,1); q=cs.astype(int); nn=nrm(-np.stack([gx[q[:,1],q[:,0]],gy[q[:,1],q[:,0]]],1)); keep=np.ones(len(q),bool) if own else ~(cv2.dilate(X.astype(np.uint8),np.ones((13,13),np.uint8))>0)[q[:,1],q[:,0]]
            if rim is not None: keep&=~((q[:,1]>rim)&(nn[:,1]>.45))
            s.ed[v]=(cs[keep],nn[keep])
