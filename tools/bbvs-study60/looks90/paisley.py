# paisley.py : a flat piece of Lou Kane's cloth, taken from his back, to be laid where no picture shows it
from pit92 import *
def swatch(p,tex,gu,box=(-.17,.17,1.02,1.52),mm=1.):
    """the back seen straight on, paint only, one point a millimetre"""
    x0,x1,y0,y1=box; W,H=int((x1-x0)*1000/mm),int((y1-y0)*1000/mm); X=p['X']*gu; q=np.column_stack([(x1-X[:,0])*1000/mm,(y1-X[:,1])*1000/mm,-X[:,2]]); F=p['F']; z,i=raster(q,F,W,H); m=i>=0; f=F[i[m]]; yy,xx=np.nonzero(m); A,B,C=[q[f[:,k],:2] for k in range(3)]; P=np.column_stack([xx+.5,yy+.5]); d=(B[:,0]-A[:,0])*(C[:,1]-A[:,1])-(B[:,1]-A[:,1])*(C[:,0]-A[:,0]); w1=((P[:,0]-A[:,0])*(C[:,1]-A[:,1])-(P[:,1]-A[:,1])*(C[:,0]-A[:,0]))/d; w2=((B[:,0]-A[:,0])*(P[:,1]-A[:,1])-(B[:,1]-A[:,1])*(P[:,0]-A[:,0]))/d; uv=p['uv'][f[:,0]]*(1-w1-w2)[:,None]+p['uv'][f[:,1]]*w1[:,None]+p['uv'][f[:,2]]*w2[:,None]; T=tex['base'].shape[0]; o=np.zeros((H,W,3),np.float32); o[yy,xx]=tex['base'][np.clip((uv[:,1]*T).astype(int),0,T-1),np.clip((uv[:,0]*T).astype(int),0,T-1)]; return o,m
def cloth(p,tex,gu):
    """a function that gives the pattern at flat places (metres). the left half of the back, mirrored on and on"""
    o,m=swatch(p,tex,gu,(-.24,.24,.95,1.60)); E=o[45:590,64:236]; H,W=E.shape[:2]; fl=cv2.GaussianBlur(E,(0,0),45); E=E*np.clip(E.mean((0,1))/np.maximum(fl,1e-3),.6,1.7)      # even light
    def mir(v,n): v=np.mod(v,2*n); return np.where(v<n,v,2*n-1e-3-v)
    def f(U,col,ang=.0):
        x,y=U[:,0]*1000+31,U[:,1]*1000+140; u,v=mir(y,W-1),mir(x,H-1); n=len(u); k=int(np.ceil(np.sqrt(n))); a=lambda q:np.r_[q,np.zeros(k*k-n)].astype(np.float32).reshape(k,k); return cv2.remap(E,a(u),a(v),cv2.INTER_LINEAR).reshape(-1,3)[:n]
    return f
