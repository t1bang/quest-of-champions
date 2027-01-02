# solve.py : fits broad face shape + expression + camera to the points read in each drawing. The part that all drawings share (style of the
# artist, habits of the point reader) is found as the mean of the cast and taken off, so what stays is what makes each face its own.
import json,pickle,numpy as np
from scipy.spatial.transform import Rotation as Ro
PO=pickle.load(open('portraits.pkl','rb')); L2=pickle.load(open('lm2.pkl','rb')); USE_OLD={'malachi','uncridikolous','tevin','klazik','ember'}
import sys; sys.path[:0]=['/home/claude/x100/py']
from cast100 import CAST
BS={s:json.load(open(f'basis_{s}.json')) for s in('male','female')}
MOOD=['jawOpen','mouthSmileLeft','mouthSmileRight','mouthPucker','mouthFunnel','mouthFrownLeft','mouthFrownRight','mouthStretchLeft','mouthStretchRight','mouthRollLower','mouthRollUpper','mouthUpperUpLeft','mouthUpperUpRight','mouthLowerDownLeft','mouthLowerDownRight','browInnerUp','browOuterUpLeft','browOuterUpRight','browDownLeft','browDownRight','eyeBlinkLeft','eyeBlinkRight','eyeWideLeft','eyeWideRight','eyeSquintLeft','eyeSquintRight','noseSneerLeft','noseSneerRight','cheekSquintLeft','cheekSquintRight','mouthLeft','mouthRight','jawLeft','jawRight']
SL=['Head_Width','Head_Round','Head_Square','Head_Triangle','Head_Diamond','Head_Rectangle','Face_Fat','Forehead_Height','Forehead_Slope','Brow_Height','Brow_Angle','Brow_Ridge','Eyes_Size','Eyes_Spacing','Eyes_Height','Eyes_Tilt','Nose_Length','Nose_Width','Nose_Projection','Nose_Bridge','Nose_Tip','Nose_Nostrils','Cheek_Bones','Cheek_Volume','Mouth_Width','Mouth_Height','Mouth_Corners','Lips_Upper','Lips_Lower','Jaw_Width','Jaw_Drop','Chin_Height','Chin_Width','Chin_Projection']
SOFT={k:.35 for k in SL}; SOFT.update(Head_Width=.25,Head_Round=.2,Head_Square=.25,Head_Triangle=.2,Head_Diamond=.2,Head_Rectangle=.2,Forehead_Height=.15,Forehead_Slope=.15,Eyes_Height=.15,Nose_Projection=.25,Brow_Ridge=.25,Mouth_Corners=.2,Chin_Projection=.25)
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]; HAIRY={10,338,297,332,284,251,389,356,109,67,103,54,21,162,127,104,333,69,299,68,298}
LIPS=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]; EYE=[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7,263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]; BROW=[70,63,105,66,107,55,65,52,53,46,300,293,334,296,336,285,295,282,283,276]; NOSE=[98,97,2,326,327,129,358,1,4,5,64,294,48,278,168,6,197,195]
class Base:
    def __init__(s,sex):
        b=BS[sex]; g=lambda a:np.array(a,float).reshape(-1,3)[:468]; s.X0=g(b['X0']); s.S={k:g(v) for k,v in b['S'].items()}; s.M=np.array([g(b['M'][m]) for m in MOOD]); s.sd=np.array(b['sd'][:468]); rd=b['rd']; s.b=np.array(b['b'],float)*1e-5; s.yaw,s.pitch,s.side=[np.array(rd[k],float)*1e-5 for k in('yaw','pitch','side')]; s.ways=np.array(rd['ways'],float)*1e-5
        Z=np.zeros((468,3)); s.P=np.array([s.S.get(k+'_Plus',Z) for k in SL]); s.N=np.array([-s.S[k+'_Minus'] if k+'_Minus' in s.S else Z for k in SL]); s.lo=np.array([-1. if k+'_Minus' in s.S else 0. for k in SL])
        c=s.X0.mean(0)*[0,1,1]+[0,0,-.03]; n=(s.X0-c)/[.07,.11,.085]; s.n=n/np.linalg.norm(n,axis=1,keepdims=True); s.n/=1
        s.ok=s.sd<900
BA={k:Base(k) for k in BS}
def obs(n):
    if n in USE_OLD: p,_,b=PO[n]; return np.array(p)[:468],b
    p,b,*_=L2[n]; return np.array(p)[:468],b
def fit(n,mu=None,soft=1.,it=40,base=None):
    sex='female' if CAST[n]['make']['sex']=='female' else 'male'; B=BA[sex]; p,bl=obs(n); body=CAST[n]['make']['body'] if base is None else base
    X0=B.X0.copy()
    for h in('Heritage_African','Heritage_Asian','Heritage_Caucasian'): X0=X0+body.get(h,0)*B.S[h+'_Plus']
    mid=X0[B.ok].mean(0); X0=X0-mid; q=p[:,:2]*[1,-1]; qc=q[B.ok].mean(0); q=q-qc; z=-p[:,2]
    M0=PO[n][1][:3,:3]; U,_,V=np.linalg.svd(M0); R=U@V; s=np.sqrt((q[B.ok]**2).sum()/((X0@R.T)[B.ok,:2]**2).sum()); t=np.zeros(2); nS,nM,nW=len(SL),len(MOOD),len(B.ways); x=np.zeros(nS) if mu is None else mu.copy(); m=np.array([np.clip(bl.get(k,0)*1.1,0,1) for k in MOOD]); m0=m.copy(); w=np.zeros(nW); mu=np.zeros(nS) if mu is None else mu
    sig=np.array([SOFT[k] for k in SL])*soft; W0=np.ones(468); W0[list(HAIRY)]=.25
    for k in LIPS+EYE+NOSE: W0[k]=1.6
    for k in BROW: W0[k]=1.4
    lam=1e-2; best=None
    def res(x,m,w,R,s,t):
        D=np.where((x>=0)[:,None,None],B.P,B.N); v=X0+np.tensordot(x,D,1)+np.tensordot(m,B.M,1); r=v@R.T; f=R[:,2]; yw=np.clip(np.degrees(np.arctan2(f[0],f[2]))/20,-1.8,1.8); pt=np.clip(np.degrees(-np.arcsin(np.clip(f[1],-1,1)))/20,-1.8,1.8); bias=B.b+yw*B.yaw+pt*B.pitch+yw*yw*B.side+np.tensordot(w,B.ways,1)
        e=q/s-(r[:,:2]+t+bias); return e,D,v,r,R
    for i in range(it):
        e,D,v,r,_=res(x,m,w,R,s,t); facing=(B.n@R.T)[:,2]; vis=np.clip((facing+.25)/.5,.08,1); h=np.hypot(*e.T); md=max(np.median(h[B.ok]),.0006); rob=np.where(h>2.5*md,2.5*md/np.maximum(h,1e-9),1); sg=np.maximum(B.sd,45)*1e-5; W=(W0*vis*rob/(sg*1.6)**2)*B.ok*(60/468)
        J=np.zeros((468,2,nS+nM+nW+6)); J[:,:,:nS]=np.einsum('jki,ei->kej',D,R[:2]); J[:,:,nS:nS+nM]=np.einsum('jki,ei->kej',B.M,R[:2]); J[:,:,nS+nM:nS+nM+nW]=B.ways.transpose(1,2,0); o=nS+nM+nW
        J[:,0,o]=0; J[:,1,o]=-r[:,2]; J[:,0,o+1]=r[:,2]; J[:,1,o+1]=0; J[:,0,o+2]=-r[:,1]; J[:,1,o+2]=r[:,0]; J[:,0,o+3]=1; J[:,1,o+4]=1; J[:,:,o+5]=q/s
        A=np.einsum('kea,k,keb->ab',J,W,J); g=np.einsum('kea,k,ke->a',J,W,e); pr=np.r_[1/sig**2,np.full(nM,1/.22**2),np.full(nW,1.),np.zeros(6)]; A+=np.diag(pr); g+=pr*np.r_[mu-x,m0-m,-w,np.zeros(6)]; A[np.diag_indices_from(A)]*=1+lam; A[-1,-1]+=1e-6
        cost=(W*(e**2).sum(1)).sum()+(pr[:nS]*(x-mu)**2).sum()+(pr[nS:nS+nM]*(m-m0)**2).sum()+(w**2).sum()
        if best is None or cost<best[0]*1.02: best=(cost,x.copy(),m.copy(),w.copy(),R.copy(),s,t.copy(),float(np.sqrt((W0*vis*B.ok*h**2).sum()/(W0*vis*B.ok).sum())*1000)) if best is None or cost<best[0] else best
        d=np.linalg.solve(A,g); stp=min(1,.35/np.abs(d[:nS]).max(),.35/max(1e-9,np.linalg.norm(d[o:o+3]))); y=x+stp*d[:nS]; cross=(x*y<0); y[cross]=0; x=np.clip(y+np.where((x==0)&(np.abs(d[:nS])>1e-6),0,0),B.lo,1); m=np.clip(m+stp*d[nS:nS+nM],0,1); w=w+stp*d[nS+nM:o]; R=Ro.from_rotvec(stp*d[o:o+3]).as_matrix()@R; t=t+stp*d[o+3:o+5]; s=s*np.exp(np.clip(-0+stp*d[o+5],-.2,.2)*-1)
    c,x,m,w,R,s,t,err=best; f=R[:,2]; return dict(n=n,sex=sex,x=x,m=m,w=w,R=R,s=s,t=t,err=err,cost=c,mid=mid,qc=qc,yaw=float(np.degrees(np.arctan2(f[0],f[2]))),pitch=float(np.degrees(-np.arcsin(f[1]))))
def points(r,body=None,x=None,m=None,bias=True):
    B=BA[r['sex']]; X0=B.X0.copy(); body=CAST[r['n']]['make']['body'] if body is None else body
    for h in('Heritage_African','Heritage_Asian','Heritage_Caucasian'): X0=X0+body.get(h,0)*B.S[h+'_Plus']
    x=r['x'] if x is None else x; m=r['m'] if m is None else m; D=np.where((x>=0)[:,None,None],B.P,B.N); v=X0-r['mid']+np.tensordot(x,D,1)+np.tensordot(m,B.M,1); q=(v@r['R'].T)[:,:2]+r['t']; q=q*r['s']+r['qc']; return q*[1,-1]
if __name__=='__main__':
    R1={n:fit(n) for n in CAST}; print('first pass',np.round(np.median([r['err'] for r in R1.values()]),2),'mm'); mu={}
    for turn in range(4):
        for sex in('male','female'):
            X=np.array([r['x'] for r in R1.values() if r['sex']==sex]); k=len(X); mu[sex]=np.median(X,0)*k/(k+1.5)
        R1={n:fit(n,mu['female' if CAST[n]['make']['sex']=='female' else 'male']) for n in CAST}; print('pass',turn,np.round(np.median([r['err'] for r in R1.values()]),2),'mm')
    for sex in mu: print(sex,'shared:',{k:round(float(v),2) for k,v in zip(SL,mu[sex]) if abs(v)>.12})
    for n,r in R1.items():
        d=r['x']-mu[r['sex']]; r['id']=d; print(f"{n:14s} err {r['err']:.2f} yaw {r['yaw']:.0f} pitch {r['pitch']:.0f} |",', '.join(f'{SL[i]} {d[i]:+.2f}' for i in np.argsort(-np.abs(d))[:8]),'| mood',', '.join(f'{MOOD[i]} {r["m"][i]:.1f}' for i in np.argsort(-r['m'])[:4]))
    pickle.dump((R1,mu,SL,MOOD),open('solved.pkl','wb'))
