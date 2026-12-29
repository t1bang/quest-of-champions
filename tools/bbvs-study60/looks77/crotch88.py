# crotch88.py : between the legs the sculpt has torn folds. a calm piece of cloth is laid under them: made with the legs open, moved with both legs and the hips
from geo77 import *
from bod77 import SI,SLOTS
from scipy.ndimage import gaussian_filter,minimum_filter,distance_transform_edt
LEGS=('Leg0','Leg1','Shin','Ankle','Toe')
def spread(W,A,deg,fwd=0.):
    """turn and shift of every corner with the legs opened to the sides, one forward and one back"""
    n=len(W); M=np.zeros((n,3,3)); t=np.zeros((n,3)); rest=np.ones(n)
    for s,sg in(('L',1),('R',-1)): w=W[:,[SI[a+s] for a in LEGS]].sum(1); a=np.radians(deg)*sg; b=np.radians(fwd)*sg; c=A['Hip'+s]; R=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); Q=np.array([[1,0,0],[0,np.cos(b),np.sin(b)],[0,-np.sin(b),np.cos(b)]]); R=Q@R; M+=w[:,None,None]*R; t+=w[:,None]*(c-R@c); rest-=w
    return M+rest[:,None,None]*np.eye(3),t
def opened(X,W,A,deg,fwd=0.): M,t=spread(W,A,deg,fwd); return np.einsum('nij,nj->ni',M,X)+t
def seatw(X,W,yc):
    W=W.copy(); L_=[SI[a+s] for a in('Leg0','Leg1','Shin') for s in'RL']; cw=np.clip(1-np.abs(X[:,0])/.060,0,1)*np.clip((X[:,1]-yc+.004)/.045,0,1)*np.clip((yc+.32-X[:,1])/.06,0,1); mv=W[:,L_].sum(1)*cw*.80; W[:,L_]*=(1-cw*.80)[:,None]; W[:,SI['Pelvis']]+=mv; return W
def seat(X,W):
    """the seat stays with the hips, as in the game"""
    q=(np.abs(X[:,0])<.015)&(X[:,1]>.42)&(X[:,1]<.70)&(W[:,SI['Pelvis']]>.45); yc=float(np.percentile(X[q,1],2)) if q.sum()>5 else .52; return seatw(X,W,yc),yc
def gusset(X,F,W,A,deg=24,half=.062,nx=25,drop=.0028,log=True):
    W1,yc=seat(X,W); Y=opened(X,W1,A,deg); S=300; g=.002; ok=(Y[:,1]<A['HipL'][1]+.05)&(Y[:,1]>.25)&(np.abs(Y[:,0])<.25); f=F[ok[F].all(1)]; P=np.column_stack([Y[:,0]/g+S/2,Y[:,2]/g+S/2,-Y[:,1]/g]); z,_=raster(P,f,S); H=np.where(z<-1e19,np.nan,-z*g); x=np.arange(S)*g-S/2*g+g/2; i0=np.where(np.abs(x)<half+.006)[0]; H=H[:,i0]; xx=x[i0]; mid=np.abs(xx)<.012; has=~np.isnan(H[:,mid]).any(1); r=np.where(has)[0]; r=max(np.split(r,np.where(np.diff(r)>14)[0]+1),key=len); H=H[r[0]:r[-1]+1]; zz=x[r[0]:r[-1]+1]
    for c in range(H.shape[1]): v=~np.isnan(H[:,c]); H[:,c]=np.interp(zz,zz[v],H[v,c]) if v.sum()>5 else H[:,c]
    md=np.nanmedian(gaussian_filter(H[:,mid],(3,0)),1); lo=np.where(md<np.nanpercentile(md,8)+.024)[0]; lo=max(np.split(lo,np.where(np.diff(lo)>8)[0]+1),key=len); H=H[lo[0]:lo[-1]+1]; zz=zz[lo[0]:lo[-1]+1]
    H=np.where(np.isnan(H),np.nanmax(H),H); E=minimum_filter(H,5); G=gaussian_filter(E,(5.,4.),mode='nearest'); G=np.minimum(G,gaussian_filter(E,(2.,2.),mode='nearest')+.0015)-drop
    # front and back edge turn up behind the cloth of the fly and the seat
    m=int(np.ceil((zz[-1]-zz[0])/.0055)); zg=np.linspace(zz[0]+.004,zz[-1]-.004,m); xg=np.linspace(-half,half,nx); from scipy.interpolate import RegularGridInterpolator as RG; q=np.stack(np.meshgrid(zg,xg,indexing='ij'),-1); y=RG((zz,xx),G,bounds_error=False,fill_value=None)(q); e=np.minimum(zg-zg[0],zg[-1]-zg); up=np.clip(1-e/.016,0,1)**2*.010; y=y+up[:,None]; s=np.abs(xg)/half; y=y+(np.clip((s-.80)/.20,0,1)**2*.0060)[None]; V=np.column_stack([q[...,1].ravel(),y.ravel(),q[...,0].ravel()]); K=[]
    for a in range(m-1):
        for b in range(nx-1): u=a*nx+b; K+=[[u,u+1,u+nx],[u+1,u+nx+1,u+nx]]
    K=np.array(K); n=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); K=K if n[:,1].mean()<0 else K[:,::-1]
    # weights from the cloth above it, calm from leg to leg
    t=cKDTree(Y[ok]); d,j=t.query(V,k=12); w=1/(d+.004); w/=w.sum(1,keepdims=True); WW=(W1[ok][j]*w[...,None]).sum(1).reshape(m,nx,-1); WW=gaussian_filter(WW,(2.5,2.5,0),mode='nearest').reshape(m*nx,-1); WW/=WW.sum(1,keepdims=True); M,tt=spread(WW,A,deg); R=np.linalg.solve(M,(V-tt)[...,None])[...,0]; log and print('   cloth between the legs: crotch at',round(yc,3),'from',zg[0].round(3),'to',zg[-1].round(3),'corners',len(V)); return R,K,WW
if __name__=='__main__':
    import sys,face,cv2; from bod77 import fighter
    out=[]
    for k in sys.argv[1:]:
        d=np.load(f'{O}{k}_t1.npz'); X,W,F=d['X'],d['W'],d['F'].astype(int); A=fighter(k)['A']; R,K,WW=gusset(X,F,W,A); W1,_=seat(X,W); XX=np.vstack([X,R]); FF=np.vstack([F,K+len(X)]); WA=np.vstack([W1,WW]); col=np.vstack([np.tile([170.,150,90],(len(X),1)),np.tile([60.,150,220],(len(R),1))]); r=[face.close(opened(XX,WA,A,a,b),FF,y,p,(0,.46,.34),400,col=col) for a,b,y,p in((34,0,0,0),(34,0,20,-28),(34,0,180,-20),(18,40,40,-15),(18,40,-60,-20),(0,0,0,0),(0,0,30,-20))]; out.append(np.hstack(r))
    cv2.imwrite('/tmp/m76/z.jpg',np.vstack(out))
