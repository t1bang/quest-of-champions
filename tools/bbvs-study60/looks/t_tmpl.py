import sys; sys.path.insert(0,'/home/claude/n1/py')
from tmpl75 import *
P={'toneb':dict(gender=0.,age=.66,muscle=1.,weight=1.,height=.6,proportions=.9),'oxb':dict(gender=0.,age=.7,muscle=1.,weight=1.35,height=.6,proportions=.6),'dachaman':dict(gender=0.,age=.66,muscle=1.,weight=1.,height=.6,proportions=.9),'tonyt':dict(gender=0.,age=.75,muscle=1.,weight=1.3,height=.6,proportions=.6)}
rows=[]
for k in (sys.argv[1:] if __name__=="__main__" else []):
    ims=masks(k); A=raw_joints(k,ims); X,W,F,_=template(A,P[k],rad=(1.25,1.2,1.12,1.12),neck=1.25); S=ims['front'].shape[0]; print(k,X.min(0).round(3),X.max(0).round(3),{n:A[n].round(3).tolist() for n in('ShoulderL','ElbowL','WristL','HipL','KneeL','AnkleL','ToeL','Ear')})
    r=[]
    for v in VIEW:
        by=np.where(ims[v][...,3].max(1)>128)[0].max(); m=fillmask(X,F,v,S,by); a=ims[v][...,3]; c=np.dstack([a//2,m//2+a//4,m]); r.append(cv2.resize(c,(480,480),interpolation=cv2.INTER_AREA))
    rows.append(np.hstack(r)); np.savez(f'/home/claude/n1/out/{k}_t0.npz',X=X,W=W,F=F)
if __name__=="__main__": cv2.imwrite('/tmp/a.jpg',np.vstack(rows))
