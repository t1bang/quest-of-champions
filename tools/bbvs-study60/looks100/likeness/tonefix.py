import json,sys; from tone import *; from cast100 import CAST
I=np.array(Image.open(sys.argv[1]).convert('RGB')); names=sys.argv[2:] or list(CAST); w=I.shape[1]//2; h=w//3; T=json.load(open('tone.json')); Y_=np.array([.2126,.7152,.0722])
for i,n in enumerate(names):
    y,x=i//2*h,i%2*w; b=[cheek(k_,r_[0]) for k in(0,1) for k_ in[np.ascontiguousarray(I[y:y+h,x+h*(k+1):x+h*(k+2)])] for r_ in[find(L,k_)] if r_]
    if not b: print(n,'no reading'); continue
    p=lin(np.array(T[n]['pic'])/255); Y=p@Y_; q=(Y+(p-Y)*.78)*.78; g=np.mean([lin(v) for v in b],0); f=(q/np.maximum(g,.003))**.75; f=np.clip(f,.62,1.55); f[2]=np.clip(f[2],f[1]*.75,f[1]*1.25); f[0]=np.clip(f[0],f[1]*.78,f[1]*1.3); old=np.array(T[n].get('fix',[1,1,1])); T[n]['fix']=np.round(old*f,3).tolist(); print(f"{n:14s} drawn {T[n]['pic']} now {[np.round(v*255).tolist() for v in b]} -> x{np.round(f,2).tolist()}")
json.dump(T,open('tone2.json','w'))
