# transparent 4-view sheet -> four squares, same scale: cutalpha.py sheet out_prefix [fill]
import sys,cv2,numpy as np
im=cv2.imread(sys.argv[1],-1); out=sys.argv[2]; fill=float(sys.argv[3]) if len(sys.argv)>3 else 1.08; H,W=im.shape[:2]
a=(im[...,3]>40).astype(np.uint8); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); n,l,s,c=cv2.connectedComponentsWithStats(a); big=sorted(sorted(range(1,n),key=lambda i:-s[i,4])[:4],key=lambda i:c[i][0])
S=int(max(max(s[i][2],s[i][3]) for i in big)*fill)
for i,nm in zip(big,['front','left','back','right']):
    x,y,w,h=s[i][:4]; x0=x+w//2-S//2; y0=y+h//2-S//2; M=cv2.dilate((l==i).astype(np.uint8),np.ones((5,5),np.uint8)); C=np.zeros((S,S,4),np.uint8); ys,xs=max(0,y0),max(0,x0); ye,xe=min(H,y0+S),min(W,x0+S)
    C[ys-y0:ye-y0,xs-x0:xe-x0]=im[ys:ye,xs:xe]*M[ys:ye,xs:xe,None]; cv2.imwrite(f'{out}_{nm}.png',C); print(nm,[int(v) for v in s[i][:4]],end=' ')
print('square',S)
