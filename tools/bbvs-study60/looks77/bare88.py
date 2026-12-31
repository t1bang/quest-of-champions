# bare88.py : the pictures without arms, told apart into shirt, trousers and skin. and cloth that no picture shows, cut from a clean piece of the same cloth
from cfg77 import *
import json,cv2
G_=np.array([.3,.6,.1]); U=1000.
RING={'bos':dict(left=(597,348,66),right=(626,348,66)),'tny':dict(left=(573,325,66),right=(642,330,66)),'saa':dict(left=(579,354,62),right=(639,353,62)),'ike':dict(left=(574,356,78),right=(652,356,78)),'jay':dict(left=(579,353,56),right=(630,353,56))}      # the closed arm holes: left out
TOPROW={'bos':275,'tny':246,'saa':300,'ike':300,'jay':318,'jor':240,'lou':250}
def classes(k,Bv,o):
    J=json.load(open('/home/claude/n3/ref/cut88.json'))[k]; F=J['meta']['front']; hem=1170-(F[3]-F[2])*J['s']; S=Bv.S; r=np.arange(S)[:,None]; Y,X=np.mgrid[:S,:S]
    for v in Bv.cl:
        m=o[v][1]; c=np.full((S,S),-1); c[m&(r<hem-5)&(r>TOPROW[k])]=1; c[m&(r>hem+6)]=3
        q=RING.get(k,{}).get(v)
        if q: c[(X-q[0])**2+(Y-q[1])**2<q[2]**2]=-1
        if k=='jor':      # bare flank inside the armhole
            a=o[v][0]; s=(a[...,0]>1.25*a[...,1])&(a@G_>.10)&(r<hem-40)&m; s=cv2.morphologyEx(s.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); e=cv2.dilate(s,np.ones((9,9),np.uint8))>0; c[e&(r<hem)]=-1; c[(cv2.erode(s,np.ones((5,5),np.uint8))>0)&(r>TOPROW[k])]=0
        Bv.cl[v]=c
    print('   pictures without arms: hem at row',round(hem)); return Bv
ALLOW=lambda k,n:{'pants':[3],'top':[1] if k!='lou' else [9],'vest':[1]}.get(n,[9])
def pattern(P,N,see,col,A,S,box,hi=.84,lo=.58):
    """cloth with a pattern: what no picture shows gets the pattern from a clean piece of it, mirrored on and on"""
    z=A.shape[0]/S; x0,y0,x1,y1=[int(round(q*z)) for q in box]; T=np.asarray(A[y0:y1,x0:x1],np.float32); h,w=T.shape[:2]; i=np.where(see<hi)[0]
    if not len(i): return col
    q=P[i]; side=np.abs(N[i,0])>.72; u=np.where(side,q[:,2]*np.sign(N[i,0]),q[:,0]*np.sign(N[i,2]+1e-9))*U*z; v=-q[:,1]*U*z; f=lambda t,n:np.abs((t/(n-2))%2-1)*(n-2); a,b=f(u,w).astype(np.float32),f(v,h).astype(np.float32); o=np.zeros((len(i),3),np.float32)
    for s in range(0,len(i),30000): e=slice(s,s+30000); o[e]=cv2.remap(T,a[e][None],b[e][None],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)[0]
    m=np.median((col@G_)[see>.8]) if (see>.8).sum()>200 else np.median(T@G_); t=np.median(T@G_); g=np.clip((col[i]@G_)/m,.55,1.15)*m/t; k=np.clip((hi-see[i])/(hi-lo),0,1); k=(k*k*(3-2*k))[:,None]; col=col.copy(); col[i]=col[i]*(1-k)+o*g[:,None]*k; print('   pattern cut from the clean piece: texels',int((k>.5).sum()),'of',len(P)); return col
