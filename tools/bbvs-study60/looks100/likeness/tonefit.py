# tonefit.py sheet.png : skin of the drawing against skin in the game for the whole cast; writes the correction each skin needs
import sys,json; from tone import *
I=np.array(Image.open(sys.argv[1]).convert('RGB')); from cast100 import CAST; names=sys.argv[2:] or list(CAST); w=I.shape[1]//2; h=w//3; O={}
for i,n in enumerate(names):
    y,x=i//2*h,i%2*w; T=Image.open(f'up/{n}.png').convert('RGB'); T=np.array(T.resize((T.width//2,T.height//2))); q=find(L,T); 
    import warp as W; p=(W.pts(n)-np.array(W.BOX[n][:2]))*2; a=cheek(T,np.c_[p,p[:,:1]*0])
    b=[cheek(k_,r_[0]) for k in(0,1) for k_ in[np.ascontiguousarray(I[y:y+h,x+h*(k+1):x+h*(k+2)])] for r_ in[find(L,k_)] if r_]
    O[n]=dict(pic=(a*255).round().tolist(),game=[(v*255).round().tolist() for v in b])
json.dump(O,open('tone.json','w')); 
for n,o in O.items(): print(f"{n:14s}",o['pic'],o['game'])
