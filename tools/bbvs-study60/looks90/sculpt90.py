# sculpt90.py : the closed fist. fingers get flesh, press against each other and the palm, the thumb locks across them
from fist90 import *
from scipy.optimize import minimize
from scipy.spatial import cKDTree
FI=lambda f,j:1+3*FING.index(f)+j
FC=lambda f,j:3+3*FING.index(f)+j            # column in the hand's weights: two forearm slots and the hand come first
def tips(h):
    """end of every finger on its bone line"""
    o={}
    for f in FING: i=FI(f,2); d=-h['R'][i][:,1]; m=h['W3'][:,FC(f,2)]>.6; o[f]=h['P'][i]+d*(((h['X3'][m]-h['P'][i])@d).max()-.004)
    return o
def seg(X,A,B):
    d=B-A; t=np.clip(((X-A)@d)/(d@d),0,1); return t,A+t[:,None]*d
def line(h,X,f,T):
    """nearest place on the bone line of a finger, and how far along it is (0..3)"""
    J=[h['P'][FI(f,j)] for j in range(3)]+[T[f]]; bd=np.full(len(X),9.); bt=np.zeros(len(X)); bp=np.zeros_like(X); bx=np.zeros_like(X)
    for j in range(3): t,p=seg(X,J[j],J[j+1]); d=np.linalg.norm(X-p,axis=1); m=d<bd; bd[m]=d[m]; bt[m]=j+t[m]; bp[m]=p[m]; bx[m]=nz(J[j+1]-J[j])
    return bt,bp,bd,bx
def flesh(h,k=1.2,thumb=1.12,box=2.6,X='X3',W='W3'):
    T=tips(h); Y=h[X].copy()
    for f in FING:
        w=h[W][:,[FC(f,j) for j in range(3)]].sum(1); m=w>.01; t,p,d,ax=line(h,Y[m],f,T); kk=thumb if f=='Thumb' else k; e=ss(.0,.35,t) if f!='Thumb' else ss(.7,1.3,t); g=ss(.15,.9,w[m])*e; s=1+(kk-1)*g*(1-.35*ss(2.55,3.,t)); v=Y[m]-p; dors=np.array([-1.,0,0]) if f!='Thumb' else nz(np.array([.25,.30,.92])); u=nz(dors-(ax@dors)[:,None]*ax); z=np.cross(ax,u); a,b=(v*u).sum(1),(v*z).sum(1); r=np.maximum(1e-9,np.hypot(a,b)); q=(np.abs(a/r)**box+np.abs(b/r)**box)**(-1/box); s=s*(1+(q-1)*g*(1-ss(2.45,2.9,t))); Y[m]=p+v*s[:,None]
    return Y
def shorter(h,k=.92):
    """the palm between wrist and knuckles, a little more compact. joints go along"""
    y0,y1=-.03,-.150
    def f(X): X=X.copy(); y=X[:,1]; L=(y1-y0)*(k-1); X[:,1]=np.where(y>y0,y,np.where(y<y1,y+L,y0+(y-y0)*k)); return X
    o=dict(h); o['X'],o['X3'],o['P']=f(h['X']),f(h['X3']),f(h['P']); return o
def thumbfit(h,L,T,log=True,near=.0215,over=(.000,.004)):
    """turns of the three thumb joints that lay it across the first two fingers"""
    sp,sq=posed(h,L); P,Q=frames(h); R0=rel(h)['Thumb']; mid=lambda f:(sp[FI(f,1)]+sp[FI(f,2)])/2; out=np.array([1.,0,0])
    ti,tm=mid('Index'),mid('Middle'); tipT=tm+out*near+np.array([0,.004+over[0],.000-over[1]]); ipT=ti+out*(near+.001)+np.array([0,.013,.004]); L3=T['Thumb']; i3=FI('Thumb',2); tl=qrot(qinv(Q[i3]),L3-P[i3]); dn=qrot(qinv(Q[i3]),nz(np.array([.25,.30,.92])))     # the nail looks this way at rest
    def go(v):
        loc=[qmul(R0[j],axq(v[3*j:3*j+3]+1e-9,np.degrees(np.linalg.norm(v[3*j:3*j+3])))) for j in range(3)]; p1=P[FI('Thumb',0)]; q1=loc[0]; o1=qrot(qinv(Q[FI('Thumb',0)]),P[FI('Thumb',1)]-P[FI('Thumb',0)]); p2=p1+qrot(q1,o1); q2=qmul(q1,loc[1]); o2=qrot(qinv(Q[FI('Thumb',1)]),P[i3]-P[FI('Thumb',1)]); p3=p2+qrot(q2,o2); q3=qmul(q2,loc[2]); return loc,p1,p2,p3,p3+qrot(q3,tl),qrot(q3,dn)
    def cost(v):
        loc,p1,p2,p3,t,n=go(v); c=60*((t-tipT)@(t-tipT))/1e-4*.01+40*((p3-ipT)@(p3-ipT))/1e-4*.01+1.2*(1-n@nz(np.array([.93,-.30,.05])))
        c+=.10*(v[:3]@v[:3])+.25*(v[3:6]@v[3:6])+.12*(v[6:]@v[6:])+.6*(v[4]**2+v[7]**2)      # no twisting of the outer joints
        return c
    best=None
    for s in range(14):
        rng=np.random.default_rng(s); r=minimize(cost,rng.normal(0,.35,9),method='BFGS',options=dict(maxiter=400)); best=r if best is None or r.fun<best.fun else best
    loc,p1,p2,p3,t,n=go(best.x); 
    if log: print('thumb cost',round(best.fun,3),'tip off',np.round((t-tipT)*1000,1),'mm joint off',np.round((p3-ipT)*1000,1),'nail',n.round(2),'turns',np.degrees([np.linalg.norm(best.x[3*j:3*j+3]) for j in range(3)]).round())
    return loc
def vn_(X,F): f=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]); N=np.stack([np.bincount(F.ravel(),np.repeat(f[:,j],3),minlength=len(X)) for j in range(3)],1); return nz(N)
def weld(X,F):
    _,i,v=np.unique(np.round(X,6),axis=0,return_index=True,return_inverse=True); return i,v.ravel()
def knuckles(h,Y,sp,sq,W,N,amp=.0042,pip=.0020,valley=.0022):
    """the heads of the hand bones stand out when the fist closes, with hollows between them"""
    dors=lambda i:qrot(sq[i],np.array([-1.,0,0])); D=np.zeros_like(Y); C=[]
    for f in FING[1:]:
        i=FI(f,0); a=nz(dors(0)+1.15*dors(i)); r=Y-sp[i]; hgt=(r@a); q=np.linalg.norm(r-hgt[:,None]*a,axis=1); top=hgt[(q<.006)&(hgt>0)].max(); c=sp[i]+a*top; C.append((c,a)); k=.80 if f=='Pinky' else 1.; D+=a*(amp*k*np.exp(-(np.linalg.norm(Y-c,axis=1)/.0105)**2))[:,None]
        j=FI(f,1); b=nz(dors(i)+dors(j)); r=Y-sp[j]; hgt=r@b; q=np.linalg.norm(r-hgt[:,None]*b,axis=1); m=W[:,[FC(f,0),FC(f,1)]].sum(1)>.5; top=hgt[(q<.006)&(hgt>0)&m].max(); c2=sp[j]+b*top; D+=b*(pip*np.exp(-(np.linalg.norm(Y-c2,axis=1)/.0085)**2)*m)[:,None]
    for (c0,a0),(c1,a1) in zip(C[:-1],C[1:]): c=(c0+c1)/2; a=nz(a0+a1); D-=a*(valley*np.exp(-(np.linalg.norm(Y-c+a*.003,axis=1)/.0075)**2)*np.clip((N@a)*2,0,1))[:,None]
    return Y+D
def master(who='ike',k=1.24,thumb=1.16,short=.92,near=.0215,tag='',ang=((86,105,66,-4.),(87,104,68,-1.5),(88,103,68,2.),(90,102,64,6.5)),amp=.0042,close=(-.0036,0,.0010,.0030),log=True):
    h=raw(who); PI_=.16175      # every hand is worked on in the same size
    u=PI_/float(np.linalg.norm(h['P'][FI('Middle',0)])); h['X'],h['X3'],h['P']=h['X']*u,h['X3']*u,h['P']*u; h['unit']=u; h=shorter(h,short); A=flesh(h,k,thumb); h['X3']=A; L=oldfist(h)
    for f,a in zip(FING[1:],ang): L[f]=[qmul(axq([1.,0,0],a[3]),axq([0,0,1],a[0])),axq([0,0,1],a[1]),axq([0,0,1],a[2])]
    T=tips(h); L['Thumb']=thumbfit(h,L,T,log,near=near); sp,sq=posed(h,L); d=dqs(h,sp,sq); b=blend(h['W3'],d); Y=fwd(h['X3'],b)
    for f,z in zip(FING[1:],close): Y[:,2]+=z*ss(.1,.9,h['W3'][:,[FC(f,j) for j in range(3)]].sum(1))      # neighbours touch
    N=vn_(Y,h['F3']); Y=knuckles(h,Y,sp,sq,h['W3'],N,amp); h.update(Y3=Y,X3=inv(Y,b),B3=b,L=L,sp=sp,sq=sq,tips=T,N3=vn_(Y,h['F3'])); return h
FEM=dict(who='tib',k=1.10,thumb=1.06,short=.93,near=.0192,ang=((86,106,66,-4.),(87,105,68,-1.5),(88,104,68,2.),(90,103,64,6.5)),amp=.0026,close=(-.0062,-.0008,.0022,.0056))
if __name__=='__main__':
    fem=len(sys.argv)>1; h=master(**(FEM if fem else {})); im=[ortho(h['Y3'],h['F3'],VF[v],S=640,span=.17,c=(.035,-.12,0)) for v in('front','palm','thumb','q2')]+[ortho(h['Y3'],h['F3'],VF[v],S=640,span=.24,c=(.02,-.10,0)) for v in('back','q','pinky')]+[ortho(h['X3'],h['F3'],VW['back'],S=640,span=.36,c=(.02,-.12,0))]; cv2.imwrite('/tmp/m90/f.jpg',np.vstack([np.hstack(im[:4]),np.hstack(im[4:])])); h.pop('r'); pickle.dump(h,open('/home/claude/n4/o/master%s.pkl'%('F' if fem else ''),'wb'))
