from hshow import *
def axq(ax,deg): a=np.radians(deg)/2; ax=nz(np.array(ax,float)); return np.r_[ax*np.sin(a),np.cos(a)]
def eul(x,y,z): return qmul(axq([0,0,1],z),qmul(axq([0,1,0],y),axq([1,0,0],x)))
def frames(h): return h['P'],np.array([qmat(R) for R in h['R']])
def posed(h,loc,thumb=None):
    """loc: finger -> three local turns (quaternions) from the parent's frame. returns slot turns and places for the 16 hand slots"""
    P,Q=frames(h); sp,sq=P.copy(),Q.copy(); sp[0]=0; sq[0]=[0,0,0,1]
    for a,f in enumerate(FING):
        p=0
        for j in range(3): i=1+3*a+j; sp[i]=sp[p]+qrot(sq[p],qrot(qinv(Q[p]),P[i]-P[p])); sq[i]=qmul(sq[p],loc[f][j]); p=i
    return sp,sq
def dqs(h,sp,sq):
    P,Q=frames(h); d=todq(sp,sq,P,Q); I=np.zeros((2,8)); I[:,3]=1; return np.vstack([I,d])      # the forearm slots stand still
def blend(W,d,k=4):
    j=np.argsort(-W,1)[:,:k]; w=np.take_along_axis(W,j,1); w=w/w.sum(1,keepdims=True); q=d[j]; s=np.sign((q[...,:4]*q[:,:1,:4]).sum(-1)); s[s==0]=1; b=(q*(w*s)[...,None]).sum(1); l=np.linalg.norm(b[:,:4],axis=1,keepdims=True); return b/l
def fwd(X,b): r,d=b[:,:4],b[:,4:]; return qrot(r,X)+2*(r[:,3:]*d[:,:3]-d[:,3:]*r[:,:3]+np.cross(r[:,:3],d[:,:3]))
def inv(Y,b): r,d=b[:,:4],b[:,4:]; return qrot(qinv(r),Y-2*(r[:,3:]*d[:,:3]-d[:,3:]*r[:,:3]+np.cross(r[:,:3],d[:,:3])))
def rel(h):
    P,Q=frames(h); o={}
    for a,f in enumerate(FING):
        p=0;o[f]=[]
        for j in range(3): i=1+3*a+j; o[f].append(qmul(qinv(Q[p]),Q[i])); p=i
    return o
OLD={'Index':(71,95,62),'Middle':(73,96,64),'Ring':(74,98,67),'Pinky':(76,99,70)}
def oldfist(h):
    T=[[-.395,-.169,.685],[-.032,0,-.268],[-1.014,0,.2]]; L=rel(h); return {**{f:[axq([0,0,1],v) for v in OLD[f]] for f in OLD},'Thumb':[qmul(L['Thumb'][j],axq(T[j],np.degrees(np.linalg.norm(T[j])))) for j in range(3)]}
VF={'front':((0,0,-1),(-1,0,0),(0,-1,0)),'back':((0,0,1),(0,-1,0),(-1,0,0)),'palm':((0,0,-1),(0,-1,0),(1,0,0)),'thumb':((1,0,0),(0,-1,0),(0,0,1)),'pinky':((-1,0,0),(0,-1,0),(0,0,-1)),'q':None}
_q=nz(np.array([-.55,-.62,.56])); _u=nz(np.cross(_q,[0,0,1.])); VF['q']=(np.cross(_u,_q)*0+nz(np.cross([-1.,0,0],_q)),np.cross(_q,nz(np.cross([-1.,0,0],_q))),_q)
_q2=nz(np.array([.62,-.45,.64])); VF['q2']=(nz(np.cross([0,-1.,0],_q2)),np.cross(_q2,nz(np.cross([0,-1.,0],_q2))),_q2)
def sheet(h,loc,out,S=430,span=.24,c=(.02,-.13,0),names=('front','back','palm','thumb','pinky','q','q2'),X=None,N=None,col=None):
    sp,sq=posed(h,loc); d=dqs(h,sp,sq); Y=fwd(h['X3'] if X is None else X,blend(h['W3'],d)); im=[ortho(Y,h['F3'],VF[v],S=S,span=span,c=c,N=N,col=col) for v in names]; cv2.imwrite(out,np.hstack(im)); return Y
if __name__=='__main__':
    h=raw('ike'); a=sheet(h,oldfist(h),'/tmp/m90/f0.jpg'); L=oldfist(h)
    for f in FING[1:]: L[f]=[axq([0,0,1],v) for v in (88,103,74)]
    sheet(h,L,'/tmp/m90/f1.jpg'); cv2.imwrite('/tmp/m90/f.jpg',np.vstack([cv2.imread('/tmp/m90/f0.jpg'),cv2.imread('/tmp/m90/f1.jpg')]))
