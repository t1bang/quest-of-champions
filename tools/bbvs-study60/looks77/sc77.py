# template in his or her own pose, then pulled onto the pictures
import sys; sys.path[:0]=['/home/claude/n3/m4']
import cfg77
from cfg77 import *
from sculpt75 import *
import trimesh
def tmpl(k):
    ims=masks(k); A=raw_joints(k,ims); rad,nk=RAD[k]; X,W,F,_=template(A,t_tmpl.P[k],rad=rad,neck=nk); S=ims['front'].shape[0]; print(k,X.min(0).round(3),X.max(0).round(3),{n:A[n].round(3).tolist() for n in('ShoulderL','ElbowL','WristL','HipL','KneeL','AnkleL','ToeL','Ear')}); r=[]
    for v in VIEW: by=np.where(ims[v][...,3].max(1)>128)[0].max(); m=fillmask(X,F,v,S,by); a=ims[v][...,3]; r.append(cv2.resize(np.dstack([a//2,m//2+a//4,m]),(480,480),interpolation=cv2.INTER_AREA))
    np.savez(f'{O}{k}_t0.npz',X=X,W=W,F=F); cv2.imwrite(f'/tmp/m76/t0_{k}.jpg',np.hstack(r))
def sculpt(k,log=False):
    d=np.load(f'{O}{k}_t0.npz'); X0,W0,F0=d['X'],d['W'],d['F']; V=Views(k,k+'N'); S=V.S; hand=[SI[n] for n in SLOTS if n.startswith('Hand') or any(n.startswith(f) for f in FING)]; hx=drop(X0,F0,W0,W0[:,hand].sum(1)>.5); occ=cover(hx[0],hx[1],V); X,F=body0(X0,F0,V); W=carry(X0,F0,W0,X); keep=(W[:,hand].sum(1)<.55)&(W[:,SI['Head']]<cfg77.NECKKEEP.get(k,.82)); X,F,W=drop(X,F,W,keep); c=trimesh.graph.connected_component_labels(trimesh.Trimesh(X,F,process=False).edges_unique,node_count=len(X)); b=np.bincount(c).argmax(); X,F,W=drop(X,F,W,c==b)
    for L,it in((.014,9),(.009,8),(.0058,7)):
        X1,F1=remesh(X,F,L); W=carry(X,F,W,X1); X,F=X1,F1; hw=W[:,hand].sum(1); free=1-np.clip((hw-.2)/.3,0,1); sole=np.where((X[:,1]<.004)&(vnorm(X,F)[:,1]<-.6))[0]; X[sole,1]=0; X=fit(X,F,V,free,it=it,log=log,smooth=.06 if L>.008 else .03,w_s={.014:6.,.009:2.5}.get(L,.8),occ=occ,flat=sole,sym={.014:1.,.009:.8}.get(L,0))
    np.savez(f'{O}{k}_t1.npz',X=X,W=W,F=F); print(k,len(X),len(F)); r=[cv2.resize(shade(X,F,v,S,V.by[v]),(700,700),interpolation=cv2.INTER_AREA) for v in VIEW]; cv2.imwrite(f'/tmp/m76/t1_{k}.jpg',np.vstack([np.hstack(r[:2]),np.hstack(r[2:])]))
if __name__=='__main__':
    for k in sys.argv[2:]:
        if 't' in sys.argv[1]: tmpl(k)
        if 's' in sys.argv[1]: sculpt(k,True)
