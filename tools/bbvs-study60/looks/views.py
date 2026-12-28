# cut a 4-view sheet into square pictures with the background removed: views.py sheet out_prefix
import sys,numpy as np,cv2
im=cv2.imread(sys.argv[1]); H,W=im.shape[:2]; out=sys.argv[2]
lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32)
# background model: smooth low order fit of border colours
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=np.stack([np.ones_like(xx),xx/W,yy/H,(xx/W)**2,(yy/H)**2,(xx/W)*(yy/H)],-1)
m=np.zeros((H,W),bool); b=int(H*.03); m[:b]=m[-b:]=True; m[:,:b]=m[:,-b:]=True
for it in range(4):
    A=X[m][::7]; c,_r,_k,_s=np.linalg.lstsq(A,lab[m][::7],rcond=None); bg=X@c; d=np.abs(lab-bg)@np.array([.6,1.2,1.2]); m=d<7
fg=(d>9).astype(np.uint8); fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
n,l,s,c=cv2.connectedComponentsWithStats(fg); big=sorted([i for i in range(1,n) if s[i,4]>H*W*.004],key=lambda i:c[i][0]); print([tuple(s[i]) for i in big])
import os
# soft cut-out: matte from colour distance, only the largest bodies kept; written as RGBA squares, same scale in every view
S=int(max(max(s[i][2],s[i][3]) for i in big[:4])*1.08); names=['front','left','back','right']
bgr=cv2.cvtColor(np.clip(bg,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
for i,nm in zip(big[:4],names):
    x,y,w,h=s[i][:4]; cx=x+w//2; base=y+h+int((S-h)/2); x0=cx-S//2; y0=base-S
    M=(l==i).astype(np.uint8); M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    # close small bites at the edge (white soles on grey), then fill every enclosed hole
    M=cv2.copyMakeBorder(M,40,40,40,40,cv2.BORDER_CONSTANT); M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))[40:-40,40:-40]
    ct,_=cv2.findContours(M,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); F=np.zeros_like(M); cv2.drawContours(F,ct,-1,1,-1)
    # keep real see-through gaps: enclosed areas larger than a hand that match the background closely
    gap=(F>0)&(M==0); ng,lg,sg,_c=cv2.connectedComponentsWithStats(gap.astype(np.uint8))
    for q in range(1,ng):
        if (sg[q,4]>H*W*.0009 and np.median(d[lg==q])<5) or (sg[q,4]>40 and np.median(d[lg==q])<3.2): F[lg==q]=0
    M=F
    a=np.clip((d-6)/7,0,1)*cv2.dilate(M,np.ones((3,3),np.uint8)); inner=cv2.erode(M,np.ones((5,5),np.uint8)); a=np.where(inner>0,1,a); a=np.where((F==0)|((cv2.erode(F,np.ones((3,3),np.uint8))==0)&(d<4)),0,a)
    rgba=np.dstack([im,(a*255).astype(np.uint8)]); C=np.zeros((S,S,4),np.uint8)
    ys,xs=max(0,y0),max(0,x0); ye,xe=min(H,y0+S),min(W,x0+S); C[ys-y0:ye-y0,xs-x0:xe-x0]=rgba[ys:ye,xs:xe]
    C[...,3]*=(C[...,3]>0)
    cv2.imwrite(f'{out}_{nm}.png',C)
print('square',S)
