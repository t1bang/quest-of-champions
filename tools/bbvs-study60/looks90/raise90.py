# raise90.py : the arms lifted, so the hollow under them lies open and can be worked on
from wrist90 import *
def raised(r,ab=95.,fwd=18.,twist=0.,clav=16.,P=None,Q=None):
    """dual quaternions of a body standing with both arms lifted to the side"""
    h=dict(bind={n:[list(np.asarray(p,float)),list(np.asarray(R,float).ravel())] for n,(p,R) in r['bind'].items()}); P,Q=bones(h); sp,sq=P.copy(),Q.copy()
    for s,sg in(('L',1.),('R',-1.)):
        c=IX['Clavicle'+s]; qc=axq([0,0,1],sg*clav); sq[c]=qmul(qc,Q[c]); sh=IX['Arm0'+s]; d=qrot(qc,P[sh]-P[c]); p1=P[c]+d
        ax=nz(P[IX['Fore0'+s]]-P[sh]); q=qmul(axq([0,1,0],-sg*fwd),axq([0,0,1],sg*ab)); q=qmul(q,axq(ax,sg*twist)) if twist else q
        for n in('Arm0','Arm1'): i=IX[n+s]; sp[i]=p1; sq[i]=qmul(q,Q[i])
        for n in['Fore0'+s,'Fore1'+s,'Hand'+s]+[f+s+j for f in FING for j in('','PIP','DIP')]: i=IX[n]; sp[i]=p1+qrot(q,P[i]-P[sh]); sq[i]=qmul(q,Q[i])
    return todq(sp,sq,P,Q),(P,Q,sp,sq)
def go(G,W,dq): 
    b=blendn(W,dq); return fwd(G,b),b
def blendn(W,d,k=4):
    j=np.argsort(-W,1)[:,:k]; w=np.take_along_axis(W,j,1); w=w/np.maximum(1e-9,w.sum(1,keepdims=True)); q=d[j]; s=np.sign((q[...,:4]*q[:,:1,:4]).sum(-1)); s[s==0]=1; b=(q*(w*s)[...,None]).sum(1); return b/np.linalg.norm(b[:,:4],axis=1,keepdims=True)
if __name__=='__main__':
    im=[]
    for n in sys.argv[1:]:
        k,d,r=body(n); dq,_=raised(r); G0=r['togame'](r['X0'],r['W0']); Y,_=go(G0,r['W0'],dq); c=(0,1.32,0); a=[ortho(Y,r['F0'],v,S=560,span=1.0,c=c) for v in(((1,0,0),(0,1,0),(0,0,1)),((-1,0,0),(0,1,0),(0,0,-1)))]
        X=[];F=[];o=0
        for p in d['parts']:
            if p['name'] in('body','skin','top','vest'): y,_=go(p['G'],p['W'],dq); X.append(y); F.append(p['F']+o); o+=len(y)
        a+=[ortho(np.vstack(X),np.vstack(F),v,S=560,span=1.0,c=c) for v in(((1,0,0),(0,1,0),(0,0,1)),((-1,0,0),(0,1,0),(0,0,-1)))]; im.append(np.hstack(a))
    cv2.imwrite('/tmp/m90/f.jpg',np.vstack(im))
