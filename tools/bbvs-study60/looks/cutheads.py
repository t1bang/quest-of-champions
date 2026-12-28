# cut the head sheets with fixed column borders; same window for every pass; heads centred by outline top and middle
import cv2,numpy as np,sys,json
R='/home/claude/n1/ref/'
SH={'toneh':'tone','dachamanh':'dachaman','tonyth':'tonyt','oxh':'oxmccoy'}
def comp(a):
    n,l,s,c=cv2.connectedComponentsWithStats(a); return l==(1+s[1:,4].argmax())
info={}
for k,f in SH.items():
    im=cv2.imread(f'{R}{f}_head.png',-1); H,W=im.shape[:2]; A=(im[...,3]>40).astype(np.uint8); col=A.sum(0); 
    # borders: the emptiest column near each quarter
    b=[0]
    for q in(1,2,3): lo,hi=int(W*(q/4-.045)),int(W*(q/4+.045)); w=col[lo:hi]; m=w.min(); i=np.where(w==m)[0]; b.append(int(lo+np.median(i)))
    b.append(W); P={p:cv2.imread(f'{R}{f}_{p}.png',-1) for p in('halb','hnrm','hid')}
    for p in P: P[p]=cv2.resize(P[p],(W,H),interpolation=cv2.INTER_NEAREST if p=='hid' else cv2.INTER_CUBIC) if P[p].shape[:2]!=(H,W) else P[p]
    box=[]
    for i in range(4):
        m=np.zeros_like(A); m[:,b[i]:b[i+1]]=A[:,b[i]:b[i+1]]; m=comp(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))); ys,xs=np.where(m); box.append((xs.min(),xs.max(),ys.min(),ys.max(),m))
    S=int(max(max(x[1]-x[0],x[3]-x[2]) for x in box)*1.08); top=min(x[2] for x in box); 
    print(k,'borders',b,'S',S,[tuple(int(v) for v in x[:4]) for x in box])
    for i,v in enumerate(('front','left','back','right')):
        x0=(box[i][0]+box[i][1])//2-S//2; y0=box[i][2]-int(S*.035)
        for p,src in(('',im),('A',P['halb']),('N',P['hnrm']),('I',P['hid'])):
            q=src.copy(); 
            if p=='': q[...,3]=np.where(cv2.dilate(box[i][4].astype(np.uint8),np.ones((5,5),np.uint8))>0,q[...,3],0)
            else: c=np.zeros((H,W),bool); c[:,b[i]:b[i+1]]=True; q[~c]=0
            C=np.zeros((S,S,4),np.uint8); ys,xs=max(0,y0),max(0,x0); ye,xe=min(H,y0+S),min(W,x0+S); C[ys-y0:ye-y0,xs-x0:xe-x0]=q[ys:ye,xs:xe]; cv2.imwrite(f'{R}{k}{p}_{v}.png',C)
    info[k]=dict(S=S)
json.dump(info,open('/home/claude/n1/out/headcut.json','w'))
