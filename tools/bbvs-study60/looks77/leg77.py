# leg77.py k : thighs that touch in the pictures come out of the sculpt welded together. open them up to the crotch and close both sides
import sys; sys.path[:0]=['/home/claude/n3/m4']
from pit77 import *
LEGC={}      # k: dict(ya=.., yb=..) where the automatic numbers are not good enough
def unleg(k,X,F,W,free,aside,log=True,M=6):
    r=fighter(k); A=r['A']; X0,W0=r['X0'],r['W0']; IL,IR=[[SI[a+s] for a in('Leg0','Leg1','Shin')] for s in'LR']; aL,aR=W[:,IL].sum(1),W[:,IR].sum(1); c=LEGC.get(k,{}); m=(np.abs(X[:,0])<.004)&(X[:,1]>.30)&(X[:,1]<.60); yb=c.get('yb',X[m,1].min()+.004); ya=c.get('ya',A['HipL'][1]-.062); q=(np.abs(X[:,1]-(yb-.012))<.006); xl=X[q&(aL>.5),0].min(); xr=X[q&(aR>.5),0].max(); p=c.get('x',(xl+xr)/2)
    if ya-yb<.010: log and print('    legs: nothing welded, crotch at',round(yb,3)); return X,F,W,free,aside
    r_=split(X,F,W,1,p,yb,ya,0.,(X[:,0]>p).astype(float),mid=True)
    if r_[3] is None: log and print('    legs: no web'); return X,F,W,free,aside
    X2,F2,W2,lA,lT,f=r_; sg=1; fr=np.zeros(len(X2),bool); fr[:len(free)]=free; as_=np.zeros(len(X2),bool); as_[:len(aside)]=aside
    for q in(lA,lT):
        if X2[q[0],2]<X2[q[-1],2]: q[:]=q[::-1].copy()
    if lA[0]!=lT[0] or lA[-1]!=lT[-1]: log and print('    legs: line ends differ',X2[lA[[0,-1]]].round(3).tolist(),X2[lT[[0,-1]]].round(3).tolist())
    a,b=X2[lT[0]],X2[lT[-1]]; t=np.linspace(0,1,15)[:,None]; cr=a*(1-t)+b*t; cr[:,1]+=(4*t*(1-t))[:,0]*c.get('dome',.006); base=len(X2); nT=len(lT); Lt=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X2[lT],axis=0),axis=1))]; g_=np.linspace(0,1,15); uT=Lt/Lt[-1]; Cc=np.stack([np.interp(uT,g_,cr[:,i]) for i in range(3)],1); newX=[Cc[1:-1]]; idC=np.r_[lT[0],base+np.arange(nT-2),lT[-1]]; cnt=base+nT-2; FF=[F2]
    for line,sign in((lT,1),(lA,-1)):
        L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X2[line],axis=0),axis=1))]; u=L_/L_[-1]; n=len(line); rows=[np.array(line)]
        for m in range(1,M): w=m/M; Q=X2[line]*(1-w)+np.stack([np.interp(u,uT,Cc[:,i]) for i in range(3)],1)*w; ids=np.r_[line[0],cnt+np.arange(n-2),line[-1]]; newX.append(Q[1:-1]); cnt+=n-2; rows.append(ids)
        K=[]
        for m in range(M-1):
            for i in range(n-1): p0,p1,q0,q1=rows[m][i],rows[m][i+1],rows[m+1][i],rows[m+1][i+1]; K+=[[p0,p1,q1],[p0,q1,q0]]
        i=j=0; last=rows[M-1]
        while i<n-1 or j<nT-1:
            if j==nT-1 or (i<n-1 and u[i+1]<=uT[j+1]): K.append([last[i],last[i+1],idC[j]]); i+=1
            else: K.append([last[i],idC[j+1],idC[j]]); j+=1
        K=np.array(K); K=K[(K[:,0]!=K[:,1])&(K[:,1]!=K[:,2])&(K[:,0]!=K[:,2])]; Xt=np.vstack([X2]+newX); nn=np.cross(Xt[K[:,1]]-Xt[K[:,0]],Xt[K[:,2]]-Xt[K[:,0]]).sum(0); K=K if nn[0]*sign>0 else K[:,::-1]; FF.append(K)
    X3=np.vstack([X2]+newX); F3=np.vstack(FF); new=np.arange(base,len(X3)); W3=np.zeros((len(X3),W.shape[1])); W3[:base]=W2; left=np.zeros(len(X3),bool); left[np.unique(FF[2])]=True; left[lA]=True; isA=np.zeros(len(X3),bool); isA[:len(f)]=f>0; isA[left]=True; isA[lT]=False; isA[idC]=False
    # single faces that still reach from leg to leg go
    ic=np.isin(np.arange(len(X3)),idC); j_=isA[F3].any(1)&(~isA[F3]&~ic[F3]).any(1)&(X3[F3][:,:,1]<ya-.004).all(1)&(np.abs(X3[F3][:,:,0]-p)<.05).all(1); log and print('    faces still joined',int(j_.sum())); F3=F3[~j_]
    near=(np.abs(X3[:,0]-p)<.05)&(X3[:,1]>yb-.05)&(X3[:,1]<ya+.012); l0,r0=W0[:,IL].sum(1),W0[:,IR].sum(1); hi=X0[:,1]<A['HipL'][1]-.02; sL=(l0>.80)&hi; sR=(r0>.80)&hi; blend=np.clip((ya+.004-X3[:,1])/.040,0,1)
    for sel,tr,tab in((near&isA,cKDTree(X0[sL]),W0[sL]),(near&~isA,cKDTree(X0[sR]),W0[sR])): d,j=tr.query(X3[sel],k=4); q=1/(d+.002); q/=q.sum(1,keepdims=True); Z=(tab[j]*q[...,None]).sum(1); b_=blend[sel][:,None]; own=W3[sel]; own=np.where(own.sum(1,keepdims=True)>.5,own,Z); W3[sel]=own*(1-b_)+Z*b_
    ci=idC[1:-1]; W3[ci]=0; W3[ci,SI['Pelvis']]=1
    _,Am,_=lap(F3,len(X3)); reg=grow(F3,len(X3),np.isin(np.arange(len(X3)),np.r_[new,lA,lT]),4)
    for _ in range(12): Z=.5*W3+.5*(Am@W3); W3[reg]=Z[reg]
    W3/=np.maximum(1e-6,W3.sum(1,keepdims=True)); Y=X3.copy(); off=c.get('apart',.0035); n_=np.array([1.,0,0]); inner=np.setdiff1d(new,idC); Y[inner]+=np.where(isA[inner],1,-1)[:,None]*n_*off; Y[lA[1:-1]]+=n_*off*.7; Y[lT[1:-1]]-=n_*off*.7
    fre=np.zeros(len(X3),bool); fre[new]=True; fre[lA]=fre[lT]=True; fre=grow(F3,len(X3),fre,c.get('rings',7)); Y=fair(Y,F3,fre,soft=np.full(len(X3),c.get('hold',.0012))); fr2=np.zeros(len(X3),bool); fr2[:len(fr)]=fr; fr2|=fre; as2=np.zeros(len(X3),bool); as2[:len(as_)]=as_; log and print('    legs opened from',round(float(yb),3),'to',round(float(ya),3),'at x',round(float(p),3),'corners',len(lA),len(lT),'new',len(new)); return Y,F3,W3,fr2,as2
def run(k):
    f=f'{O}{k}_t1.npz'; d=dict(np.load(f)); assert 'opened' in d
    if 'legs' in d: print(k,'legs already open'); return
    X,F,W,free,aside=unleg(k,d['X'],d['F'].astype(int),d['W'],d['hidden'],d['armside']); d.update(X=X,F=F,W=W,legs=np.ones(1),hidden=free,armside=aside); np.savez(f,**d); print(k,'mesh',len(X),len(F))
if __name__=='__main__': [run(k) for k in sys.argv[1:]]
