# bring the four head pictures into one common frame: x from the middle of the head, y rows as in the front picture
import cv2,numpy as np,json,sys
R='/home/claude/n1/ref/'; O='/home/claude/n1/out/'
VM={'toneh':{'left':[(754,769),(932,946),(1014,1034),(1265,1281)],'right':[(743,769),(918,946),(999,1034),(1252,1281)]},
    'dachamanh':{'left':[(625,659),(777,812),(856,890),(1088,1121)],'right':[(622,659),(779,812),(857,890),(1088,1121)]},
    'tonyth':{'left':[(506,509),(669,679),(765,781),(1058,1081)],'right':[(506,509),(667,679),(761,781),(1058,1081)]},
    'oxh':{'left':[(484,518),(667,699),(773,790),(1755,1779)],'right':[(484,518),(667,699),(773,790),(1755,1779)]}}
def load(k,p,v): return cv2.imread(f'{R}{k}{p}_{v}.png',-1)
def biggest(a):
    n,l,s,c=cv2.connectedComponentsWithStats(a.astype(np.uint8)); return l==(1+s[1:,4].argmax())
def warp(im,f,dx,near=False,flip=False):
    """f: output row -> source row; dx: output col = source col + dx"""
    S=im.shape[0]; r=np.arange(S,dtype=np.float32); my=np.repeat(f(r).astype(np.float32)[:,None],S,1); mx=np.repeat((r-dx)[None],S,0).astype(np.float32); return cv2.remap(im,mx,my,cv2.INTER_NEAREST if near else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0))
def iou(a,b): return (a&b).sum()/max(1,(a|b).sum())
def run(k):
    P={p:{v:load(k,p,v) for v in('front','left','back','right')} for p in('','N','A','I')}; S=P[''][ 'front'].shape[0]; M={v:biggest(cv2.morphologyEx((P[''][v][...,3]>128).astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))) for v in P['']}
    out={}; top=lambda m:np.where(m.any(1))[0].min()
    # middle of the front picture: the mirror axis of everything below the brows
    lm=np.load(f'{O}{k}_lm.npy'); y0=int(lm[[33,263],1].mean()); m=M['front'].copy(); 
    if k=='oxh': y0=0; m=(P['I']['front'][...,2]>200)&(P['I']['front'][...,0]<80)&M['front']; m[int(lm[2,1]):]=False
    else: m[:y0]=False
    b=max((iou(m,np.roll(m[:,::-1],d,1)),d) for d in range(-120,121)); dx=-b[1]/2; print(k,'front axis',S/2-dx,'match',round(b[0],3)); idf=lambda r:r; tf={'front':(idf,dx)}
    F=warp((M['front']*255).astype(np.uint8),idf,dx)>128
    # back: mirror it onto the front
    B=M['back']; best=(-1,)
    for sc in(.97,.985,1.,1.015,1.03):
        for dy in range(-40,41,4):
            q=cv2.warpAffine((B[:,::-1]*255).astype(np.uint8),np.float32([[sc,0,S/2*(1-sc)],[0,sc,dy+S/2*(1-sc)]]),(S,S))>128
            for d in range(-60,61,6):
                r=np.roll(q,d,1); h=int(S*.93); best=max(best,(iou(r[:h],F[:h]),sc,dy,d))
    sc,dy,d=best[1:]; print('  back',np.round(best,3)); tf['back']=((lambda r,sc=sc,dy=dy:(r-dy-S/2*(1-sc))/sc),-d)      # mirrored shift flips sign
    # sides
    fr=lambda pts,t0,t1:(np.array([0,t0]+[p[0] for p in pts]+[S+pts[-1][0]-pts[-1][1]],float),np.array([0-t0+t1,t1]+[p[1] for p in pts]+[S],float))
    tF=top(M['front'])
    for v in('left','right'):
        s,t=fr(VM[k][v],top(M[v]),tF); tf[v]=((lambda r,s=s,t=t:np.interp(r,t,s)),0.)
    L=warp((M['left']*255).astype(np.uint8),*tf['left'])>128; Rr=(warp((M['right']*255).astype(np.uint8),*tf['right'])>128)[:,::-1]; a,b_=int(lm[[105,334],1].mean()),int(lm[152,1])
    b=max((iou(L[a:b_],np.roll(Rr[a:b_],d,1)),d) for d in range(-120,121)); print('  sides match',round(b[0],3),b[1]); 
    # put the ear-to-nose middle where it is; both sides share it
    tf['left']=(tf['left'][0],0.); tf['right']=(tf['right'][0],-float(b[1]))
    o={}
    for v,(f,d) in tf.items():
        for p in P:
            im=P[p][v].copy(); im[~cv2.dilate(M[v].astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)]=0; q=warp(im,f,d,p=='I'); 
            if p in('','A'): e=q[...,3]>0
            cv2.imwrite(f'{R}{k}w{p}_{v}.png',q)
    for v,(f,d) in tf.items():
        for p in('X','XA','XN','XI'):
            im=load(k,p,v)
            if im is None: continue
            q2=im.copy(); q2[~(cv2.resize(cv2.dilate(M[v].astype(np.uint8),np.ones((9,9),np.uint8)),(2*S,2*S),interpolation=cv2.INTER_NEAREST)>0)]=0; r=np.arange(2*S,dtype=np.float32); my=np.repeat((2*(f((r+.5)/2-.5)+.5)-.5).astype(np.float32)[:,None],2*S,1); mx=np.repeat((r-2*d)[None],2*S,0).astype(np.float32); cv2.imwrite(f'{R}{k}w{p}_{v}.png',cv2.remap(q2,mx,my,cv2.INTER_NEAREST if p=='XI' else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0)))
    lm2=lm.copy(); lm2[:,0]+=dx; np.save(f'{O}{k}w_lm.npy',lm2); json.dump(dict(S=S,dx=dx,tf={v:d for v,(f,d) in tf.items()}),open(f'{O}{k}w.json','w'))
    # yaw of the face in the front picture from mirror pairs
    PR=[(33,263),(133,362),(61,291),(105,334),(70,300),(234,454),(132,361),(172,397),(50,280),(205,425),(129,358),(98,327),(107,336),(159,386),(145,374),(93,323),(58,288),(136,365),(150,379),(149,378)]; mid=[4,1,2,164,0,13,14,17,18,200,199,175,152,10,151,9,8,168,6,197,195,5]
    X=np.array([(lm2[a]+lm2[b])/2 for a,b in PR]+[lm2[i] for i in mid]); z=-X[:,2]; A=np.column_stack([z,np.ones(len(z))]); w=np.r_[np.ones(len(PR)),np.full(len(mid),.7)]; sol=np.linalg.lstsq(A*w[:,None],X[:,0]*w,rcond=None)[0]; print('  yaw',round(np.degrees(np.arctan(sol[0])),1),'axis at depth 0',round(sol[1]-S/2,1))
    return o
if __name__=='__main__':
    for k in sys.argv[1:]: run(k)
