# prints.py : back and chest prints drawn flat from the old layered pieces, later projected on the new cloth
import numpy as np, cv2
def flat(b): return [v for q in b for v in (q if isinstance(q,(list,tuple,np.ndarray)) else [q])]
def pick(parts,C):
    bk=[];fr=[]
    for i,p in enumerate(parts):
        bone,kd,tg,st,n,bb,c=p
        if bone not in('Chest','Thorax','Lumbar') or kd!='cloth' or n>=3000: continue
        b=flat(bb); x=max(abs(b[0]),abs(b[3])); dx=b[3]-b[0]; dy=b[4]-b[1]
        if st=='kit' and tg in(1,5) and b[5]<-.085 and x<.16 and dx<.30 and dy<.32: bk.append(i)
        if st=='BPtw' and tg in(1,5) and b[2]>.085 and x<.20 and dx<.24 and dy<.30: fr.append(i)
    # a print is one short run of pieces; anything longer is fabric trim
    run=[]; 
    for i in bk:
        if run and i-run[-1][-1]<=2: run[-1].append(i)
        else: run.append([i])
    run=[r for r in run if 2<=len(r)<=9]; bk=run[-1] if run else []
    if len(fr)!=1: fr=[]
    if C.get('bprint'): bk=list(C['bprint'])
    if C.get('fprint'): fr=list(C['fprint'])
    return bk,fr
def draw(o,ids,side,S=512,ss=4):
    u,F=o.sel(ids); P=o.P[u]; C=o.C[u]; pid=o.pid[u]; lo=P[:,:2].min(0); hi=P[:,:2].max(0); c=(lo+hi)/2; h=float((hi-lo).max()/2+.006); im=np.zeros((S*ss,S*ss,3),np.uint8); al=np.zeros((S*ss,S*ss),np.uint8)
    X=(P[:,0]-c[0])/h; X=-X if side<0 else X; Y=(P[:,1]-c[1])/h; uv=np.stack([(X*.5+.5)*S*ss,(.5-Y*.5)*S*ss],1); col=(np.clip(C,0,1)**(1/2.2)*255+.5).astype(int)
    for q in ids:
        f=F[pid[F[:,0]]==q]; n=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]])[:,2]*side; f=f[n>0] if side>0 else f; f=f[np.argsort(P[f].mean(1)[:,2]*side)] if side<0 else f
        for t in f: k=np.round(uv[t]*16).astype(np.int32); w=tuple(int(v) for v in col[t].mean(0)); cv2.fillConvexPoly(im,k,w,cv2.LINE_8,4); cv2.fillConvexPoly(al,k,255,cv2.LINE_8,4)
    a=cv2.resize(al,(S,S),interpolation=cv2.INTER_AREA).astype(float)/255; m=(al>0)[...,None]; pm=cv2.resize((im*m).astype(np.float32),(S,S),interpolation=cv2.INTER_AREA); rgb=pm/np.maximum(a,1e-3)[...,None]
    # colour bleeds outward under the soft edge
    hard=(a>.35).astype(np.uint8); _,lab=cv2.distanceTransformWithLabels(1-hard,cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(hard>0); idx=np.zeros(lab.max()+1,int); idx[lab[ys,xs]]=np.arange(len(ys)); n=idx[lab]; near=rgb[ys[n],xs[n]]; rgb=np.where((a>.35)[...,None],rgb,near)
    far=cv2.distanceTransform(1-hard,cv2.DIST_L2,3)>10; rgb[far]=0; out=np.dstack([np.clip(rgb,0,255),a*255]).round().astype(np.uint8); return out,[float(c[0]),float(c[1]),h,h]
