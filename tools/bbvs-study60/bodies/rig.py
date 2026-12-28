# rig.py : drive the skinning slots from the game's bone matrices, with twist spread along limbs
import numpy as np
from base import SLOTS,SI,FING,nrm,frames
def rot(ax,a):
    x,y,z=ax; c,s=np.cos(a),np.sin(a); C=1-c; return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def arc(a,b):
    v=np.cross(a,b); c=a@b; s=np.linalg.norm(v)
    return np.eye(3) if s<1e-8 else rot(v/s,np.arctan2(s,c))
def twist(Q,ax):
    """signed twist angle of rotation Q about unit axis ax (Q = Twist*Swing)"""
    w=np.sqrt(max(0,1+Q[0,0]+Q[1,1]+Q[2,2]))/2
    v=np.array([Q[2,1]-Q[1,2],Q[0,2]-Q[2,0],Q[1,0]-Q[0,1]])
    if w>1e-3: d=(v@ax)/(4*w); return 2*np.arctan2(d,w)
    return np.pi
def world(p):
    """4x4 per game bone from a dump"""
    return {n:np.array(v[0],float).reshape(4,4).T for n,v in p.items()}
THUMB_FIST=[(-.395,-.169,.685),(-.032,0,-.268),(-1.014,0,.2)]
def slots(G,b,q=None,k_arm=(.12,1.),k_fore=(.22,.68),k_leg=(.25,1.)):
    """G: game bone world matrices. b: Body. returns slot world matrices (n,4,4) in the same space"""
    out=np.zeros((len(SLOTS),4,4)); out[:,3,3]=1
    def put(n,R,p): out[SI[n],:3,:3]=R; out[SI[n],:3,3]=p
    for n in('Pelvis','Lumbar','Thorax','Chest','Neck','Head'): put(n,G[n][:3,:3],G[n][:3,3])
    for s in 'RL':
        C,S,F,H=[G[k+s] for k in('Clavicle','Shoulder','Forearm','Hand')]; put('Clavicle'+s,C[:3,:3],C[:3,3])
        A0=C[:3,:3]@b.bind['Arm'+s][1]; d0,d1=-A0[:,1],-S[:3,1]; sw=arc(d0,d1)@A0; t=twist(S[:3,:3]@sw.T,d1)
        put('Arm0'+s,rot(d1,t*k_arm[0])@sw,S[:3,3]); put('Arm1'+s,rot(d1,t*k_arm[1])@sw,S[:3,3])
        # pronation: hand against the hand carried by the forearm
        Hc=F[:3,:3]@b.bind['Fore'+s][1].T@b.bind['Hand'+s][1]; ax=-F[:3,1]; tw=twist(H[:3,:3]@Hc.T,ax)
        for k,n in zip(k_fore,('Fore0','Fore1')): put(n+s,rot(ax,tw*k)@F[:3,:3],F[:3,3])
        put('Hand'+s,H[:3,:3],F[:3,3]+ax*np.linalg.norm(H[:3,3]-F[:3,3]))
        P,L,K,T=[G[k+s] for k in('Thigh','Shin','Ankle','Toe')]; A0=G['Pelvis'][:3,:3]@b.bind['Leg'+s][1]; d0,d1=-A0[:,1],-P[:3,1]; sw=arc(d0,d1)@A0; t=twist(P[:3,:3]@sw.T,d1)
        put('Leg0'+s,rot(d1,t*k_leg[0])@sw,P[:3,3]); put('Leg1'+s,rot(d1,t*k_leg[1])@sw,P[:3,3]); put('Shin'+s,L[:3,:3],L[:3,3]); put('Ankle'+s,K[:3,:3],K[:3,3])
        # fingers: game rotations on this hand's own joints
        BH=b.bind['Hand'+s]; HR,hp=H[:3,:3],out[SI['Hand'+s],:3,3]; sg=1 if s=='R' else -1
        loc=lambda n:G[n+'_q'] if n+'_q' in G else None
        curl=0
        for f in FING[1:]:
            R,p,pb=HR,hp,BH
            for j in('','PIP','DIP'):
                n=f+s+j; bp,bR=b.bind[n]; p=p+R@(pb[1].T@(bp-pb[0])); R=R@Q(G,n); put(n,R,p); pb=(bp,bR)
                if j=='' and f in('Index','Middle'): curl+=ang(Q(G,n))/2
        c=np.clip(np.degrees(curl)/75,0,1); R,p,pb=HR,hp,BH
        for i,j in enumerate(('','PIP','DIP')):
            n='Thumb'+s+j; bp,bR=b.bind[n]; p=p+R@(pb[1].T@(bp-pb[0])); rel=pb[1].T@bR; e=np.array(THUMB_FIST[i])*c; e=e*[sg,sg,1]; an=np.linalg.norm(e); R=R@rel@(rot(e/an,an) if an>1e-6 else np.eye(3)); put(n,R,p); pb=(bp,bR)
        toe=b.bind['Toe'+s]; an=b.bind['Ankle'+s]; put('Toe'+s,T[:3,:3],K[:3,3]+K[:3,:3]@(an[1].T@(toe[0]-an[0])))
    return out
def ang(R): return np.arccos(np.clip((np.trace(R)-1)/2,-1,1))
def Q(G,n):
    par=G['_p'][n]; return G[par][:3,:3].T@G[n][:3,:3]
def load(p):
    G=world(p); G['_p']={n:v[3] for n,v in p.items()}; return G
def skin(V,W,b,M,N=None,mode='dq'):
    B=frames(b.bind); K=np.einsum('nij,njk->nik',M,np.linalg.inv(B))
    if mode=='lbs':
        A=np.einsum('vn,nij->vij',W,K); X=np.einsum('vij,vj->vi',A[:,:3,:3],V)+A[:,:3,3]
        return X if N is None else (X,nrm(np.einsum('vij,vj->vi',A[:,:3,:3],N)))
    from scipy.spatial.transform import Rotation as Ro
    q=Ro.from_matrix(K[:,:3,:3]).as_quat(); t=K[:,:3,3]; d=np.zeros_like(q); d[:,3]=-.5*(q[:,:3]*t).sum(1); d[:,:3]=.5*(q[:,3:]*t+np.cross(t,q[:,:3]))
    m=W.argmax(1); sg=np.sign(np.einsum('vc,nc->vn',q[m],q)); sg[sg==0]=1; Ws=W*sg; r=Ws@q; e=Ws@d; l=np.linalg.norm(r,axis=1,keepdims=True); r/=l; e/=l
    rv,rw=r[:,:3],r[:,3:]; X=V+2*np.cross(rv,np.cross(rv,V)+rw*V); tr=2*(rw*e[:,:3]-e[:,3:]*rv+np.cross(rv,e[:,:3])); X=X+tr
    if N is None: return X
    return X,nrm(N+2*np.cross(rv,np.cross(rv,N)+rw*N))
def prune(W,k=4):
    W=W.copy(); i=np.argsort(-W,1)[:,k:]; np.put_along_axis(W,i,0,1); return W/W.sum(1,keepdims=True)
def quat_m(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def fk(p,J=None,center=True,mod=None):
    """rebuild world matrices from local rotations, with this fighter's own shoulder and hip widths"""
    G={}; par={n:v[3] for n,v in p.items()}
    def go(n):
        if n in G: return G[n]
        v=p[n]; pos=np.array(v[2],float); q=np.array(v[1],float); R=quat_m(q/np.linalg.norm(q)); pn=par[n]
        if J is not None and pn in J and n in J and (n[:-1] in('Clavicle','Shoulder','Thigh')): pos=J[n]-J[pn]
        if mod and n in mod: R=R@mod[n]
        M=np.eye(4); M[:3,:3]=R; M[:3,3]=pos
        if pn in p: M=go(pn)@M
        elif center: M[0,3]=M[2,3]=0
        G[n]=M; return M
    for n in p: go(n)
    G['_p']=par; return G
def dqblend(W,b,M):
    from scipy.spatial.transform import Rotation as Ro
    K=np.einsum('nij,njk->nik',M,np.linalg.inv(frames(b.bind))); q=Ro.from_matrix(K[:,:3,:3]).as_quat(); t=K[:,:3,3]; d=np.zeros_like(q); d[:,3]=-.5*(q[:,:3]*t).sum(1); d[:,:3]=.5*(q[:,3:]*t+np.cross(t,q[:,:3])); m=W.argmax(1); sg=np.sign(np.einsum('vc,nc->vn',q[m],q)); sg[sg==0]=1; Ws=W*sg; r=Ws@q; e=Ws@d; l=np.linalg.norm(r,axis=1,keepdims=True); r/=l; e/=l
    tr=2*(r[:,3:]*e[:,:3]-e[:,3:]*r[:,:3]+np.cross(r[:,:3],e[:,:3])); return r,tr
def dqdo(T,V): r,t=T; return V+2*np.cross(r[:,:3],np.cross(r[:,:3],V)+r[:,3:]*V)+t
def dqun(T,X): r,t=T; Y=X-t; c=-r[:,:3]; return Y+2*np.cross(c,np.cross(c,Y)+r[:,3:]*Y)
def dqturn(T,N): r,_=T; return N+2*np.cross(r[:,:3],np.cross(r[:,:3],N)+r[:,3:]*N)
