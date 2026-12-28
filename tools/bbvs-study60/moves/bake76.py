# Study 76. Fight clips for the new bodies, from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, free for all uses; BVH conversion by B. Hahne).
# Limbs are rebuilt from joint positions, so elbows and knees fold on this skeleton's own hinge and fists point where the forearm points.
import numpy as np,json,base64,gzip,sys
from scipy.spatial.transform import Rotation as Rot
sys.path.insert(0,'/home/claude/m76'); from clips import C,L
D='/home/claude/mocap/npz/'; NAMES=['Pelvis','Lumbar','Thorax','Chest','Neck','Head','ClavicleL','ShoulderL','ForearmL','ClavicleR','ShoulderR','ForearmR','ThighL','ShinL','AnkleL','ThighR','ShinR','AnkleR']
PAR=[-1,0,1,2,3,4,3,6,7,3,9,10,0,12,13,0,15,16]; SWAP=[0,1,2,3,4,5,9,10,11,6,7,8,15,16,17,12,13,14]
def nz(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def load(c):
    d=np.load(D+c+'.npz'); n=[str(x) for x in d['n']]; I={x:i for i,x in reversed(list(enumerate(n)))}; I.setdefault('Neck1',I.get('Neck')); P0=d['P'][0].astype(float); W0=d['W'][0].astype(float); P=d['P'][1:].astype(float); W=d['W'][1:].astype(float)
    leg=np.linalg.norm(P0[I['LeftUpLeg']]-P0[I['LeftLeg']])+np.linalg.norm(P0[I['LeftLeg']]-P0[I['LeftFoot']]); return I,P*.968/leg,W,P0*.968/leg,W0
def frame(d,flex):
    """bone frame: -Y runs along the bone, the next bone folds towards -Z"""
    y=-d; z=-nz(flex-(flex*d).sum(-1,keepdims=True)*d); x=np.cross(y,z); return np.stack([x,y,z],-1)
def limb(a,b,c,prior):
    u=nz(b-a); f=nz(c-b); perp=f-(f*u).sum(-1,keepdims=True)*u; s=np.linalg.norm(perp,axis=-1,keepdims=True); ang=np.degrees(np.arctan2(s,(f*u).sum(-1,keepdims=True))); w=ss(8,28,ang)
    pp=nz(prior-(prior*u).sum(-1,keepdims=True)*u); fl=nz(pp*(1-w)+perp/(s+1e-9)*w); G=frame(u,fl); fl2=np.cross(np.cross(u,fl),f)*1.0; G2=frame(f,np.where(ang<1,fl,fl-(fl*f).sum(-1,keepdims=True)*f)); 
    # forearm: same hinge axis as the upper arm
    x=G[...,0]; y=-f; x=nz(x-(x*y).sum(-1,keepdims=True)*y); z=np.cross(x,y); return G,np.stack([x,y,z],-1),ang[...,0]
def bake(cap,a,b,head,mir=0):
    I,P,W,P0,W0=load(cap); F=np.arange(a,b+1); p=P[F]; w=W[F]; Y=Rot.from_euler('y',-head).as_matrix()
    p=np.einsum('ij,...j->...i',Y,p); rel=lambda j:np.einsum('ij,tjk,lk->til',Y,w[:,I[j]],W0[I[j]])   # Y * W * W0^T
    G=[None]*18
    for i,j in ((0,'Hips'),(1,'LowerBack'),(2,'Spine'),(3,'Spine1'),(4,'Neck1'),(5,'Head'),(6,'LeftShoulder'),(9,'RightShoulder')): G[i]=rel(j)
    ank={}
    for i,S in ((7,'Left'),(10,'Right')):
        pr=np.einsum('tij,j->ti',rel(S+'Arm'),np.array([0,0,1.])); G[i],G[i+1],_=limb(p[:,I[S+'Arm']],p[:,I[S+'ForeArm']],p[:,I[S+'Hand']],pr)
    for i,S in ((12,'Left'),(15,'Right')):
        pr=np.einsum('tij,j->ti',rel(S+'UpLeg'),np.array([0,0,-1.])); G[i],G[i+1],_=limb(p[:,I[S+'UpLeg']],p[:,I[S+'Leg']],p[:,I[S+'Foot']],pr); G[i+2]=rel(S+'Foot')
    Q=np.zeros((len(F),18,4))
    for i in range(18):
        l=G[i] if PAR[i]<0 else np.einsum('tji,tjk->tik',G[PAR[i]],G[i]); q=Rot.from_matrix(l).as_quat()
        for t in range(1,len(q)):
            if np.dot(q[t],q[t-1])<0: q[t]*=-1
        Q[:,i]=q
    ankm=np.percentile(np.minimum(P[:,I['LeftFoot'],1],P[:,I['RightFoot'],1]),6); hip=(p[:,I['LeftUpLeg']]+p[:,I['RightUpLeg']])/2; pos=np.stack([hip[:,0],hip[:,1]-ankm+.118,hip[:,2]],1)
    # which foot carries weight
    fl=np.percentile(P[:,:,1].min(1),3); fc=np.zeros((len(F),2),int)
    for k,S in enumerate(('Left','Right')):
        T=P[:,I[S+'ToeBase']]; v=np.linalg.norm(np.gradient(T,axis=0)[:,[0,2]],axis=1)*60; h=T[:,1]-fl; g=(h<np.percentile(h,20)+.035)&(v<1.0); fc[:,k]=g[F]
    if mir:
        Q=Q[:,SWAP]*np.array([1,-1,-1,1]); pos=pos*[-1,1,1]; fc=fc[:,::-1]
    return Q,pos,fc
def heading(cap,a,c,limb_,kind,off):
    I,P,W,P0,W0=load(cap); S={'L':'Left','R':'Right','H':''}[limb_]; kick=kind in('push','round','side','front','low','spin'); q=P[c,I['Head' if limb_=='H' else S+('Foot' if kick else 'Hand')]]-(P[c,I['LeftUpLeg']]+P[c,I['RightUpLeg']])/2; r=np.hypot(q[0],q[2]); return np.arctan2(q[0],q[2])-np.arcsin(np.clip(off/r,-.9,.9))
def chest_dir(cap,a,b):
    I,P,W,P0,W0=load(cap); v=0
    for t in range(a,b): 
        z=W[t,I['Head']]@W0[I['Head']].T@np.array([0,0,1.]); v=v+nz(np.array([z[0],0,z[2]]))
    return np.arctan2(v[0],v[2])
def slerp(a,b,u):
    s=np.sign((a*b).sum(-1,keepdims=True)); s[s==0]=1; return nz(a*(1-u)+b*s*u)
blob=[]; meta={}; off=0
def put(n,Q,pos,fc,c,st=1,**k):
    global off
    Q=nz(Q)
    for t in range(1,len(Q)): f=(Q[t]*Q[t-1]).sum(-1)<0; Q[t][f]*=-1
    blob.append(np.hstack([np.round(Q.reshape(len(Q),-1)*8191),np.round(pos*4096),(fc[:,:1]+2*fc[:,1:])]).astype('<i2')); meta[n]=[off,len(Q),c,st,*( [k['kind'],k['limb']] if 'kind' in k else [])]; off+=len(Q)
def grid(a,c,b,st): return np.array(sorted(set(range(c,a-1,-st))|set(range(c,b+1,st))))
if __name__=='__main__':
    from clips import R
    for n,v in C.items():
        cap,a,c,b,li,kind,of,mir,st=v; h=heading(cap,a,c,li,kind,of); G=grid(a,c,b,st); a0=G[0]; Q,pos,fc=bake(cap,a0,G[-1],h,mir); Q=Q[G-a0]; pos=pos[G-a0]; fc=fc[G-a0]; ci=int(np.where(G==c)[0][0]); u=ss(c,G[-1],G)[:,None]
        
        if n in('quick','low'):   # a recorded ankle that spins faster than an ankle can: ease it over a few frames
            from scipy.ndimage import gaussian_filter1d
            for k in(14,17):
                for t in range(1,len(Q)):
                    if (Q[t,k]*Q[t-1,k]).sum()<0: Q[t,k]*=-1
                Q[:,k]=nz(gaussian_filter1d(Q[:,k],4.5 if n=='quick' else 2.4,axis=0))
        base=pos[:1]*[1,0,1]*(1-u)+pos[-1:]*[1,0,1]*u; pos=pos-base; li=li if not mir else 'LR'[li=='L']; put(n,Q,pos,fc,ci,kind=kind,limb=li,st=st)
        print(f'{n:8s}{len(Q):3d} frames x{st}, contact {ci}, hits with {li}, hips at contact',np.round(pos[ci],2))
    for n,v in R.items():
        cap,a,b,st,mir=v; G=np.arange(a,b+1,st); Q,pos,fc=bake(cap,a,b,chest_dir(cap,a,min(b,a+12)),mir); Q=Q[G-a]; pos=pos[G-a]; fc=fc[G-a]; pos=pos-pos[:1]*[1,0,1]; put(n,Q,pos,fc,0,st=st); print(f'{n:8s}{len(Q):3d} frames x{st}, hips lowest',np.round(pos[:,1].min(),2),'moves',np.round(np.ptp(pos,0),2))
    for n,v in L.items():
        cap,a,N,st,mir=v; K=14; own=cap.startswith('og_'); Q,pos,fc=bake(cap,a if own else a-K,a+N,chest_dir(cap,a,a+N),mir)
        if not own:
            A=Q[K:K+N].copy(); B=pos[K:K+N].copy()
            for i in range(K): w=ss(0,1,(i+1)/(K+1)); A[N-K+i]=slerp(A[N-K+i],Q[i],w); B[N-K+i]=B[N-K+i]*(1-w)+pos[i]*w
            Q=A; pos=B; fc=fc[K:K+N]
        G=np.arange(0,N,st); Q=Q[G]; pos=pos[G]; fc=fc[G]; pos=pos-pos.mean(0)*[1,0,1]; put(n,Q,pos,fc,0,st=st); print(f'{n:8s}{len(Q):3d} frames x{st} loop, hips',np.round(pos.mean(0),2),'wrap',np.round(np.degrees(2*np.arccos(np.clip(np.abs((nz(Q[0])*nz(Q[-1])).sum(-1)),0,1))).max(),1),'deg')
    from clips import M
    for n,(cap,N,st) in M.items():
        Q,pos,fc=bake(cap,0,N-1,0.,0); I,P,W,P0,W0=load(cap); fl=min(P[:,I['LeftToeBase'],1].min(),P[:,I['RightToeBase'],1].min()); fc=np.stack([P[:N,I[k+'ToeBase'],1]<fl+.035 for k in('Left','Right')],1).astype(int); X=np.vstack([fc]*3); X=np.stack([(np.convolve(X[:,k],np.ones(9),'same')>4.5).astype(int) for k in(0,1)],1); fc=X[N:2*N]; G=np.arange(0,N,st); put(n,Q[G],(pos-pos.mean(0)*[1,0,1])[G],fc[G],0,st=st); print(f'{n:8s}{len(G):3d} frames x{st} run, hips',np.round(pos.mean(0),2),'contact',fc[G].T.tolist())
    raw=np.vstack(blob); dl=np.vstack([raw[:1],np.diff(raw.astype(int),axis=0)]).astype('<i2'); by=np.frombuffer(dl.T.tobytes(),'u1').reshape(-1,2); by=by.T.tobytes(); z=gzip.compress(by,9,mtime=0); s=base64.b64encode(z).decode(); print('frames',off,'raw',raw.nbytes,'packed',len(z),'text',len(s),'channels',raw.shape[1])
    open('/home/claude/s75/src/motion76.js','w').write('// Study 76 fight clips for this skeleton. From the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, free for all uses; BVH conversion by B. Hahne) and the OpenGame Game Character Database (opengame.io/gcd, licensed for use inside our own game). Built by tools/bbvs-study60/bake76.py\nvar motion76='+json.dumps({'m':meta,'n':off,'c':raw.shape[1],'d':s},separators=(',',':'))+';\n')
    np.savez('/home/claude/m76/clips.npz',raw=raw,meta=json.dumps(meta))
