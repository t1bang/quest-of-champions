# posed88.py id poses.npz [n] : the finished body of a fighter in the poses of a real match. finds corners that pull threads or spikes, and draws them
import sys; sys.path[:0]=['/home/claude/n3/m4','/home/claude/n1/py']
import json,numpy as np,cv2,os
from PIL import Image
W88='/home/claude/w88/'
def load(id_):
    L=json.load(open(W88+'list.json'))[id_]; b=open(W88+L['bin'],'rb').read(); n=int.from_bytes(b[:4],'little'); h=json.loads(b[4:4+n]); B=b[4+n:]; o=[]
    for s in h['sets']:
        a={}
        for nm,dt,k,_,off,ln in s['tab']: v=np.frombuffer(B[off:off+ln],dt); a[nm]=v.reshape(-1,k) if k>1 else v
        o.append(dict(X=a['position'][:,:3].astype(np.float64)*s['ps'],N=a['normal'][:,:3]/127.,uv=a['uv']/65535.,j=a['jx'].astype(int),w=a['jw']/255.,F=a['index'].astype(int).reshape(-1,3)))
    T=[np.asarray(Image.open(W88+L['hi'][i]).convert('RGB')) for i in(0,3)]; return h,o,T
def bend(X,j,w,dq,N=None):
    """dual quaternions, as the card does it"""
    q=dq.reshape(-1,8)[j]; s=np.sign((q[...,:4]*q[:,:1,:4]).sum(-1)); s[s==0]=1; b=(q*(w*s)[...,None]).sum(1); l=np.linalg.norm(b[:,:4],axis=1,keepdims=True); b/=l; r,d=b[:,:4],b[:,4:]; v,c=r[:,:3],r[:,3:]; t=2*(c*d[:,:3]-d[:,3:]*v+np.cross(v,d[:,:3])); f=lambda P:P+2*np.cross(v,np.cross(v,P)+c*P); return (f(X)+t) if N is None else (f(X)+t,f(N))
def draw(X,N,F,uv,T,c,yaw,pitch,h,S=420):
    from geo77 import raster,nrm
    a,b=np.radians(yaw),np.radians(pitch); M=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]])@np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); Q=(X-c)@M.T; sc=S/h; P=np.column_stack([Q[:,0]*sc+S/2,S/2-Q[:,1]*sc,Q[:,2]*sc]); f=F[(np.abs(Q[F]).max((1,2))<h*1.6)]; z,i=raster(P,f,S); m=i>=0; g=f[i[m]]; yy,xx=np.where(m); A,B,C=[P[g[:,k]] for k in range(3)]; ar=(B[:,0]-A[:,0])*(C[:,1]-A[:,1])-(B[:,1]-A[:,1])*(C[:,0]-A[:,0]); ar=np.where(np.abs(ar)<1e-9,1e-9,ar); px,py=xx+.5,yy+.5; w1=((px-A[:,0])*(C[:,1]-A[:,1])-(py-A[:,1])*(C[:,0]-A[:,0]))/ar; w2=((B[:,0]-A[:,0])*(py-A[:,1])-(B[:,1]-A[:,1])*(px-A[:,0]))/ar; I=lambda V:V[g[:,0]]*(1-w1-w2)[:,None]+V[g[:,1]]*w1[:,None]+V[g[:,2]]*w2[:,None]; n=nrm(I(N@M.T)); back=ar<0; u=I(uv); col=T[(u[:,1]*T.shape[0]).astype(int).clip(0,T.shape[0]-1),(u[:,0]*T.shape[1]).astype(int).clip(0,T.shape[1]-1)][:,::-1].astype(float); s=.45+.75*np.clip(n@nrm(np.array([-.4,.5,.7])),0,1)+.25*np.clip(n@nrm(np.array([.8,.2,.3])),0,1); o=np.full((S,S,3),70,np.uint8); o[m]=np.clip(col*s[:,None]*1.35,0,255); return o
def test(id_,npz,n=360,out=None,pics=6,far=.055,S=420):
    h,(b,hd),T=load(id_); d=np.load(npz); ids=list(d['ids']); D=d['dq'][d['who']==ids.index(id_)]; D=D[np.linspace(0,len(D)-1,min(n,len(D))).astype(int)]; X,F=b['X'],b['F']; e=np.unique(np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); l0=np.linalg.norm(X[e[:,0]]-X[e[:,1]],axis=1); best=np.zeros(len(e)); at=np.zeros(len(e),int); sm=0
    for i,q in enumerate(D): Y=bend(X,b['j'],b['w'],q); l=np.linalg.norm(Y[e[:,0]]-Y[e[:,1]],axis=1)-1.9*l0; k=l>best; best[k]=l[k]; at[k]=i; sm+=(l>far)
    bad=np.where(best>far*.6)[0]; print(id_,'poses',len(D),'edges pulled',int((best>far).sum()),'(%d a little)'%len(bad),'worst',round(float(best.max()),3)); r=[]; left=bad[np.argsort(-best[bad])]; mid=X[e].mean(1)
    while len(left) and len(r)<pics: c=left[0]; near=np.linalg.norm(mid[left]-mid[c],axis=1)<.09; r.append((c,int(near.sum()),float(best[c]),int((sm[left[near]]).max()))); left=left[~near]
    row=[]
    for c,m,v,t in r:
        q=D[at[c]]; Y,N=bend(X,b['j'],b['w'],q,b['N']); p=Y[e[c]].mean(0); print('   at',mid[c].round(3),'edges',m,'pulled',round(v,3),'in',t,'of',len(D),'poses'); nn=N[e[c]].mean(0); y=-np.degrees(np.arctan2(nn[0],nn[2])); row.append(np.vstack([draw(Y,N,F,b['uv'],T[0],p,y,8,.62,S),draw(Y,N,F,b['uv'],T[0],p,y+55,5,.62,S)]))
    if out and row: cv2.imwrite(out,np.hstack(row))
    return best
if __name__=='__main__': test(sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 360,f'/tmp/m76/pd_{sys.argv[1]}.jpg')
