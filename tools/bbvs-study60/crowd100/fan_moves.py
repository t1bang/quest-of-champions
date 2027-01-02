# fan_moves.py : picks the crowd's moves from the library, makes loops and the "hands on the head" move. writes crowd/moves.npz (S = turn of each joint from the figure's rest pose)
import sys,numpy as np; sys.path.insert(0,'/home/claude/x100/py'); from lib22 import *
import glob
L=Lib(); B=L.bones; ix={b:i for i,b in enumerate(B)}; T={b:np.array(L.rest[b]) for b in B}; FPS=15
def norm(a): return a/np.linalg.norm(a,axis=-1,keepdims=True)
def between(a,b): a,b=norm(np.array(a,float)),norm(np.array(b,float)); q=np.array([*np.cross(a,b),1+a@b]); return q/np.linalg.norm(q)
def inv(q): return q*np.array([-1,-1,-1,1])
def slerpish(a,b,t): s=np.where((a*b).sum(-1,keepdims=True)<0,-1,1); return norm(a*(1-t)+b*s*t)
J=np.mean([np.load(f)['J'] for f in sorted(glob.glob('/home/claude/x100/crowd/low/m*.npz'))],0); R={b:np.array([0,0,0,1.]) for b in B}
for s in 'lr':
    for a,b in (('upperarm','lowerarm'),('lowerarm','hand'),('thigh','calf'),('calf','foot')): R[f'{a}_{s}']=between(J[ix[f'{b}_{s}']]-J[ix[f'{a}_{s}']],T[f'{b}_{s}']-T[f'{a}_{s}'])
    R[f'hand_{s}']=R[f'lowerarm_{s}']
RQ=np.stack([R[b] for b in B])
def cut(i,t0,t1,loop=None):
    q,p,c=L.get(i); f=(len(q)-1)/c['dur']; n=max(2,round((t1-t0)*FPS)); t=np.clip((t0+np.arange(n)/FPS)*f,0,len(q)-1.001); a=t.astype(int); w=(t-a)[:,None]; Q=slerpish(q[a],q[a+1],w[:,:,None]); P=p[a,0]*(1-w)+p[a+1,0]*w; return Q,P
def looped(i,t0,t1,lo,hi,bl=.5):
    """the stretch whose end looks most like its start, joined softly"""
    Q,P=cut(i,t0,t1); n=len(Q); k=int(bl*FPS); best=None; W=np.array([3,2,2,2,1,1,1,2,2,1,2,2,1,.3,1,2,2,1,2,2,1,.3])
    for a in range(0,n-int(lo*FPS)-k):
        for b in range(a+int(lo*FPS),min(n-k,a+int(hi*FPS))):
            d=sum(((1-np.abs((Q[a+m]*Q[b+m]).sum(1)))*W).sum()+4*((P[a+m]-P[b+m])**2).sum() for m in (0,k//2,k-1))
            if best is None or d<best[0]: best=(d,a,b)
    d,a,b=best; q=Q[a:b].copy(); p=P[a:b].copy()
    for m in range(k):   # the last half second melts into what came before the start
        t=(m+1)/(k+1); j=b-a-k+m; z=a-k+m
        if z>=0: q[j]=slerpish(q[j],Q[z],t); p[j]=p[j]*(1-t)+P[z]*t
    if a<k:
        for m in range(k): t=1-(m+1)/(k+1); q[m]=slerpish(q[m],Q[b+m],t); p[m]=p[m]*(1-t)+P[b+m]*t
    print(f'{i:34s} loop {t0+a/FPS:.1f}-{t0+b/FPS:.1f}s  gap {d:.3f}'); return q,p
C={}
def put(n,qp,loop): q,p=qp; C[n]=(qm(q,RQ[None]),p-[0,T['pelvis'][1],0],loop)
put('wait',looped('rb-m-idle-neutral-02',0,15,5,8),1); put('wait2',looped('rb-f-idle-neutral-03',0,12,4,8),1); put('fold',looped('idle-foldarms',0,5.1,3.5,5),1)
put('clap',looped('rb-m-claphands-01',.9,5.2,1.6,3.6,.27),1); put('clap2',looped('rb-f-claphands-02',2,18,2.5,5,.3),1); put('film',looped('rb-m-take-picture',2.0,4.5,1.2,1.9,.3),1)
put('talk',looped('rb-m-gestic-talk-excited-01',1.5,24,5,8),1); put('talk2',looped('rb-f-gestic-talk-excited-01',1.5,18,4,7),1)
put('fists',looped('rb-m-cheer-01',8.5,22,2.5,5,.3),1); put('up',cut('rb-m-cheer-02',8.6,13.6),0); put('pump',cut('rb-m-cheer-04',.35,4.5),0); put('lean',cut('rb-m-cheer-05',.3,5.9),0)
put('wave',cut('rb-f-cheer-04',1.2,5.2),0); put('woo',cut('rb-f-cheer-05',.5,5.3),0); put('jump',cut('victory',0,1.8),0); put('both',looped('cheer-two-arms',0,1.8,1.6,1.79,.1) if 0 else cut('cheer-two-arms',0,1.83),1)
put('laugh',cut('rb-m-gestic-laugh-extreme',1.4,6.6),0); put('shrug',cut('rb-m-gestic-listen-deny-03',.3,3.0),0)
# hands on the head: "oh no!"
q,p=looped('rb-m-idle-neutral-02',0,6,2.4,2.8); n=len(q); t=np.arange(n)/FPS; e=np.clip(np.minimum(t/.3,(n/FPS-t)/.45),0,1); e=e*e*(3-2*e); hd=.5
for k in range(n):
    lean=np.array([np.sin(-.13*e[k]),0,0,np.cos(-.13*e[k])])
    for b in ('spine_02','spine_03','neck_01','head','clavicle_l','clavicle_r'): q[k,ix[b]]=qm(lean,q[k,ix[b]])
    for s,x in (('l',1),('r',-1)):
        sh=norm(np.array([x*.90,.30,.26+.05*np.sin(t[k]*5+x)])); el=norm(np.array([-x*.80,.58,-.20])); u=between(T[f'lowerarm_{s}']-T[f'upperarm_{s}'],sh); l=between(T[f'hand_{s}']-T[f'lowerarm_{s}'],el); q[k,ix[f'upperarm_{s}']]=slerpish(q[k,ix[f'upperarm_{s}']],u,e[k]); q[k,ix[f'lowerarm_{s}']]=slerpish(q[k,ix[f'lowerarm_{s}']],l,e[k]); q[k,ix[f'hand_{s}']]=slerpish(q[k,ix[f'hand_{s}']],l,e[k])
put('ohno',(q,p),0)
S=np.concatenate([C[n][0] for n in C]); P=np.concatenate([C[n][1] for n in C]); S=norm(S); S*=np.where(S[...,3:]<0,-1,1); at=np.cumsum([0]+[len(C[n][0]) for n in C]); np.savez_compressed('/home/claude/x100/crowd/moves.npz',S=S,P=P,names=list(C),at=at,loop=[C[n][2] for n in C])
print(len(C),'moves',len(S),'frames',dict(zip(C,np.diff(at).tolist())))
