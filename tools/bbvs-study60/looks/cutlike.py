# cut passes with exactly the same windows as their colour sheet: cutlike.py refsheet prefix fill pass=sheet ...
import sys,cv2,numpy as np,json,os
R='/home/claude/n1/ref/'
def windows(f,fill):
    im=cv2.imread(R+f,-1); H,W=im.shape[:2]
    if im.shape[2]==4: a=(im[...,3]>40).astype(np.uint8); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    else:
        lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32); d=np.abs(lab-np.median(lab[:12].reshape(-1,3),0))@np.array([.6,1.2,1.2],np.float32); a=(d>9).astype(np.uint8); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    n,l,s,c=cv2.connectedComponentsWithStats(a); big=sorted(sorted(range(1,n),key=lambda i:-s[i,4])[:4],key=lambda i:c[i][0]); S=int(max(max(s[i][2],s[i][3]) for i in big)*fill); return H,W,S,[(int(s[i][0]+s[i][2]//2-S//2),int(s[i][1]+s[i][3]//2-S//2),[int(v) for v in s[i][:4]]) for i in big]
def cut(f,pre,H,W,S,win,interp=cv2.INTER_CUBIC):
    im=cv2.imread(R+f,-1)
    if im.shape[:2]!=(H,W): im=cv2.resize(im,(W,H),interpolation=interp)
    for (x0,y0,b),nm in zip(win,['front','left','back','right']):
        C=np.zeros((S,S,im.shape[2]),np.uint8); ys,xs=max(0,y0),max(0,x0); ye,xe=min(H,y0+S),min(W,x0+S); q=im[ys:ye,xs:xe].copy()
        # neighbours inside the window are cleared
        if im.shape[2]==4:
            m=np.zeros(q.shape[:2],bool); g=6; m[max(0,b[1]-g-ys):b[1]+b[3]+g-ys,max(0,b[0]-g-xs):b[0]+b[2]+g-xs]=True; q[~m]=0
        C[ys-y0:ye-y0,xs-x0:xe-x0]=q; cv2.imwrite(f'{R}{pre}_{nm}.png',C)
if __name__=='__main__':
    ref,pre,fill=sys.argv[1:4]; H,W,S,win=windows(ref,float(fill)); 
    if cv2.imread(R+ref,-1).shape[2]==4: cut(ref,pre,H,W,S,win)
    for a in sys.argv[4:]:
        n,f=a.split('='); cut(f,pre+n,H,W,S,win,cv2.INTER_NEAREST if n=='I' else cv2.INTER_CUBIC)
    print(pre,S,[w[:2] for w in win])
