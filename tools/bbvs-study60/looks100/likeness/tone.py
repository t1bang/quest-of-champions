# tone.py : how far is the skin in the game from the skin in the drawing? reads both with the same points
import sys,pickle; from lm import *; sys.path[:0]=['/home/claude/x100/py']
L=lander(.1); lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); K=[50,205,101,118,117,123,187,36,142,280,425,330,347,346,352,411,266,371,151,9,108,337]
def cheek(im,p):
    V=[]
    for k in K:
        x,y=p[k,:2]; r=max(2,int(np.ptp(p[:,0])*.022)); a=im[max(0,int(y)-r):int(y)+r+1,max(0,int(x)-r):int(x)+r+1].reshape(-1,3)
        if len(a): V.append(np.median(a,0)/255)
    V=np.array(V); l=V.mean(1); return np.median(V[l>=np.quantile(l,.4)],0)
if __name__=='__main__':
    f=sys.argv[1]; names=sys.argv[2:]; I=np.array(Image.open(f).convert('RGB')); c=2; w=I.shape[1]//c; h=w//3; PO=pickle.load(open('portraits.pkl','rb'))
    for i,n in enumerate(names):
        y,x=i//c*h,i%c*w; d=I[y:y+h,x:x+h]; g=[I[y:y+h,x+h*(k+1):x+h*(k+2)] for k in(0,1)]; q=find(L,np.ascontiguousarray(d)); a=cheek(d,q[0]) if q else None; b=[cheek(k_,r_[0]) for k_ in g for r_ in[find(L,np.ascontiguousarray(k_))] if r_]; print(n,None if a is None else np.round(a*255),[np.round(v*255) for v in b])
