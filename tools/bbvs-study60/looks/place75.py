# where each head sits on its body picture: scale and offsets, head raw units -> body raw units
import sys; sys.path.insert(0,'/home/claude/n1/py')
from tmpl75 import *
PAIR={'toneb':'toneh','dachaman':'dachamanh','tonyt':'tonyth','oxb':'oxh'}
O='/home/claude/n1/out/'
def grey(im,bg=128):
    a=im[...,3:]/255.; return cv2.cvtColor((im[...,:3]*a+bg*(1-a)).astype(np.uint8),cv2.COLOR_BGR2GRAY)
def run(b):
    h=PAIR[b]; lm=np.load(O+h+'w_lm.npy'); B={v:cv2.imread(f'{R}ref/{b}_{v}.png',-1) for v in VIEW}; H={v:cv2.imread(f'{R}ref/{h}w_{v}.png',-1) for v in VIEW}; Sb=B['front'].shape[0]; Sh=H['front'].shape[0]; top=lambda im:np.where((im[...,3]>128).any(1))[0].min()
    end=int(lm[152,1]) if b!='oxb' else int(lm[2,1]); out={}; res={}
    for v in('front','left','right'):
        t=top(H[v]); c=H[v][t:end]; cols=np.where((c[...,3]>128).any(0))[0]; c=c[:,cols.min():cols.max()+1]; g=grey(B[v])[:int(Sb*.32)]; best=(-1,)
        scs=np.arange(.095,.20,.0025) if v=='front' else [res['front'][1]*k for k in(.97,.98,.99,1.,1.01,1.02,1.03)]
        for s in scs:
            q=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); 
            if q.shape[0]>=g.shape[0] or q.shape[1]>=g.shape[1]: continue
            r=cv2.matchTemplate(g,grey(q),cv2.TM_CCOEFF_NORMED); _,m,_,p=cv2.minMaxLoc(r); best=max(best,(m,s,p[0],p[1]))
        m,s,px,py=best; res[v]=(m,s); out[v]=(s,px-(cols.min())*s,py-t*s); print(b,v,'match',round(m,3),'scale',round(s,4))        # body px = s*head px + off
    s=out['front'][0]; by={v:np.where(B[v][...,3].max(1)>128)[0].max() for v in VIEW}
    # head raw (x,y,z) -> body raw : X = s*x + t
    tx=(out['front'][1]+s*Sh/2-Sb/2)/U; ty=(by['front']-(out['front'][2]+s*Sh))/U; tz=[]; ty2=[]
    for v,sg in(('left',1),('right',-1)):
        q,ox,oy=out[v]; tz.append(sg*(ox+q*Sh/2-Sb/2)/U); ty2.append((by[v]-(oy+q*Sh))/U)
    print('  t',round(tx,4),round(ty,4),np.round(ty2,4),np.round(tz,4)); return dict(s=float(s),t=[float(tx),float(np.mean([ty]+ty2)),float(np.mean(tz))])
if __name__=='__main__':
    P={b:run(b) for b in PAIR}; json.dump(P,open(O+'place.json','w')); print(P)
