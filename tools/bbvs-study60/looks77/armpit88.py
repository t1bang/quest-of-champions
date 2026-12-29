# armpit88.py : the hollow under the arm is torn and folded in the sculpt, because no picture shows it. it is made smooth with the arm raised, then lowered again
from geo77 import *
from bod77 import SI,SLOTS,ARM,grow
AB=('Arm0','Arm1','Fore0','Fore1','Hand')
def raised(W,A,up,fwd):
    n=len(W); M=np.zeros((n,3,3)); t=np.zeros((n,3)); rest=np.ones(n)
    for s,sg in(('L',1),('R',-1)): w=W[:,[SI[a+s] for a in AB]].sum(1); a=np.radians(-fwd); b=np.radians(up)*sg; o=A['Shoulder'+s]; Rx=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); Rz=np.array([[np.cos(b),-np.sin(b),0],[np.sin(b),np.cos(b),0],[0,0,1]]); R=Rz@Rx; M+=w[:,None,None]*R; t+=w[:,None]*(o-R@o); rest-=w
    return M+rest[:,None,None]*np.eye(3),t
def pose(X,W,A,up,fwd): M,t=raised(W,A,up,fwd); return np.einsum('nij,nj->ni',M,X)+t
def smooth(X,F,W,arms,A,up=48,fwd=38,near=(.050,.040),log=True,new=None,mix=1.):
    import os
    if os.environ.get('PIT'): up,fwd,mix=[float(q) for q in os.environ['PIT'].split(',')]
    N=vnorm(X,F); e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); c=e[arms[e[:,0]]!=arms[e[:,1]]]; y1=A['ShoulderL'][1]
    if not len(c): return X,W,np.zeros(len(X),bool)
    Q=X[c].mean(1); d,j=cKDTree(Q).query(X); sx=np.sign(X[:,0]); dn=X[:,1]<Q[j][:,1]+.004; lim=np.where(arms,near[0],near[1]); inn=np.where(arms,N[:,0]*sx<.45,N[:,0]*sx>-.35); m=(d<lim)&dn&inn; m|=d<.010
    if new is not None: q=new&(d<.16)&(X[:,1]<y1); m|=grow(F,len(X),q,3)&(X[:,1]<y1-.02)      # the pieces that closed the cut
    m=grow(F,len(X),m,1); _,L,_=lap(F,len(X)); W=W.copy()
    for _ in range(12): Z=.5*W+.5*(L@W); W[m]=Z[m]
    W/=W.sum(1,keepdims=True); M,t=raised(W,A,up,fwd); Y=np.einsum('nij,nj->ni',M,X)+t; Yn=fair(Y,F,m,even=True); X2=X.copy(); X2[m]=X[m]+mix*(np.linalg.solve(M[m],(Yn[m]-t[m])[...,None])[...,0]-X[m]); log and print('   under the arms: corners made smooth',int(m.sum()),'moved by up to',round(float(np.linalg.norm(X2-X,axis=1).max())*1000,1),'mm'); return X2,W,m
def share(X,F,W,arms,A,R=.042,log=True,new=None):
    """bare arms: from the line where arm and ribs meet, the arm's share falls evenly to both sides"""
    W=W.copy(); e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); c=e[arms[e[:,0]]!=arms[e[:,1]]]; y1=A['ShoulderL'][1]
    if not len(c): return W
    if new is not None and new.any(): dn_,_=cKDTree(X[new]).query(X[c].mean(1)); c=c[dn_<.030]      # not where the arm's outside begins
    if not len(c): return W
    d,jn=cKDTree(X[c].mean(1)).query(X); below=np.clip((X[c].mean(1)[jn,1]+.006-X[:,1])/.012,0,1); u=np.clip(d/R,0,1); f=.5*(1-u*u*(3-2*u)); a=W[:,ARM].sum(1); low=np.clip((y1-.012-X[:,1])/.03,0,1); trunk=~arms&((a<.5)|(new if new is not None else False)); want=np.where(arms,np.maximum(a,1-f),np.where(trunk,np.minimum(a,f),a)); N=vnorm(X,F); sx=np.sign(X[:,0]); inn=np.where(arms,np.clip((.50-N[:,0]*sx)/.35,0,1),np.clip((N[:,0]*sx+.45)/.35,0,1)); g=np.clip((1.45*R-d)/(.75*R),0,1); g=g*g*(3-2*g)*inn*below; _,L_,_=lap(F,len(X))
    for _ in range(6): g=.5*g+.5*(L_@g)
    want=a+(want-a)*low*g; mm=grow(F,len(X),np.abs(want-a)>.02,4)
    for _ in range(10): want=np.where(mm,.5*want+.5*(L_@want),want)
    tr=[SI[n] for n in('Chest','Thorax','Lumbar','ClavicleL','ClavicleR')]; ta=W[:,tr]; base=np.zeros(len(SLOTS)); base[SI['Chest']]=.6; base[SI['Thorax']]=.4
    m=np.abs(want-a)>1e-4; ao=W[:,ARM]; z=np.zeros_like(W); z[:,ARM]=np.where(a[:,None]>1e-3,ao/np.maximum(1e-3,a)[:,None],0); lone=a<=1e-3
    for s,sg in(('L',1),('R',-1)): q=lone&(X[:,0]*sg>0); z[q,SI['Arm1'+s]]=1
    r=W.copy(); r[:,ARM]=0; rs=r.sum(1); r=np.where(rs[:,None]>.03,r/np.maximum(1e-6,rs)[:,None],base); W[m]=(z*want[:,None]+r*(1-want)[:,None])[m]; W/=W.sum(1,keepdims=True); log and print('   the share of the arm spread evenly round the armpit: corners',int(m.sum())); return W
if __name__=='__main__':
    import sys,face,cv2,io,contextlib; from bod77 import fighter,unfold
    out=[]
    for k in sys.argv[1:]:
        d=np.load(f'{O}{k}_t1.npz'); X,W,F=d['X'],d['W'],d['F'].astype(int); r=fighter(k); A=r['A']; e_=np.column_stack([d[q].astype(float) if q in d.files else np.zeros(len(X)) for q in('armside','hidden')])
        with contextlib.redirect_stdout(io.StringIO()): X,F,W,e_=unfold(X,F,W,r,e_)
        X2,W2,_=smooth(X,F,W,e_[:,0]>.5,A,new=e_[:,1]>.5); print('   closing pieces',int((e_[:,1]>.5).sum()),(X[e_[:,1]>.5].min(0).round(3),X[e_[:,1]>.5].max(0).round(3)) if (e_[:,1]>.5).any() else ''); col=np.tile([170.,150,90],(len(X),1)); q=[]
        for Z,V in((X,W),(X2,W2)):
            P=pose(Z,V,A,42,55); c=np.array([.135,A['ShoulderL'][1]-.06,.0]); q+=[face.close(P-c,F,y,p,(0,0,.17),330,col=col) for y,p in((30,-25),(100,-10),(150,-15))]; q+=[face.close(Z-np.array([.115,A['ShoulderL'][1]-.06,.0]),F,20,0,(0,0,.17),330,col=col)]
        out.append(np.hstack(q))
    cv2.imwrite('/tmp/m76/z.jpg',np.vstack(out))
