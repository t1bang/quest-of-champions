# bake100.py : Study 100 fight clips. Real martial artists, retargeted to this skeleton with the same limb solver as before
import sys,json,base64,gzip,os,numpy as np; sys.path[:0]=['/home/claude/m100','/home/claude/m76']
from cat import *
import bake76 as B
from scipy.ndimage import gaussian_filter1d
OLD='/home/claude/mocap/npz/'; NEW='/home/claude/x100/npz/'; _load=B.load
def load(c): B.D=NEW if c[:3] in('ac_','ky_','hd_') else OLD; return _load(c)
B.load=load; ss=B.ss; nz=B.nz
def hips(c): I,P,W,P0,W0=load(c); return I,P,W,W0,(P[:,I['LeftUpLeg']]+P[:,I['RightUpLeg']])/2
def head_dir(c,a,b): I,P,W,W0,h=hips(c); z=np.einsum('tij,j->i',W[a:b,I['Head']]@W0[I['Head']].T,np.array([0,0,1.])); return np.arctan2(z[0],z[2])
def opp_dir(c,t):   # from this fighter to the other one in the same take
    I,P,W,W0,h=hips(c); o=c[:-1]+('b' if c[-1]=='a' else 'a'); d=np.load(NEW+c+'.npz'); e=np.load(NEW+o+'.npz'); J=[str(x) for x in d['n']].index('Hips'); v=e['P'][1:][t,J]-d['P'][1:][t,J]; return np.arctan2(v[0],v[2])
def lead(c,t,hd): I,P,W,W0,h=hips(c); v=P[max(0,t),I['LeftFoot']]-P[max(0,t),I['RightFoot']]; return v@np.array([np.sin(hd),0,np.cos(hd)])
def calm(Q,pos,sg=.6):
    for t in range(1,len(Q)): f=(Q[t]*Q[t-1]).sum(-1)<0; Q[t][f]*=-1
    return nz(gaussian_filter1d(Q,sg,axis=0,mode='nearest')),gaussian_filter1d(pos,sg,axis=0,mode='nearest')
def put(n,Q,pos,fc,c,st,extra): B.put(n,Q,pos,fc,c,st); B.meta[n]=[*B.meta[n][:4],*extra]
def main(out,keep=KEEP):
    print('strikes')
    for n,(c,a,t,b,li,kind,of) in STRIKE.items():
        pair=c.endswith('_b') or c.endswith('_a'); hd=B.heading(c,a,t,li,'side' if kind in('side','front','push','round','low','mid','cres','spin','axe') else 'straight',of) if not pair else opp_dir(c,t); I,P,W,W0,h=hips(c)
        hs=head_dir(c,max(0,a-25),a+3); ld=lead(c,a,hs); mir=int(ld<0); Q,pos,fc=B.bake(c,a,b,hd,mir); u=ss(t,b,np.arange(a,b+1))[:,None]; base=pos[:1]*[1,0,1]*(1-u)+pos[-1:]*[1,0,1]*u
        if kind=='spin' or n in('aSpinBack','aBackK','aFly','aCapo'): base=pos[t-a]*[1,0,1]*.55+base*.45
        pos=pos-base; Q,pos=calm(Q,pos,.55); L=li if not mir else 'LR'[li=='L']
        # the way the fist or foot is travelling just before it lands, in the fighter's own frame (x left, y up, z forward)
        j=I[{'L':'Left','R':'Right'}[li]+('Hand' if kind in('straight','over','hook','upper','body','bhook','backfist','chop') else 'Foot')]; q=P[:,j]-h*.0; k0=max(a+1,t-4); v=(q[t-1]-q[k0-1])/max(1,t-k0)*60; Y=B.Rot.from_euler('y',-hd).as_matrix(); v=Y@v; v[0]*=-1 if mir else 1; sp=float(np.linalg.norm(v)); v=v/(sp+1e-9); tip=Y@(P[t,j]-h[t]); tip[0]*=-1 if mir else 1
        put(n,Q,pos,fc,t-a,1,[kind,L,[round(float(x),2) for x in v]]); print(f'  {n:10s}{b-a+1:3d} frames, contact {t-a:2d}, lead foot {"R->mirrored" if mir else "L"}, {L} {kind:8s} tip {np.round(tip,2)} high {P[t,j,1]:.2f} going {np.round(v,2)} at {sp:.1f} m/s, turned off line {np.degrees(np.arctan2(np.sin(hs-hd),np.cos(hs-hd))):.0f}')
    print('guards')
    for n,(c,a,N,st) in STANCE.items():
        hd=head_dir(c,a,a+N); mir=int(lead(c,a,hd)<0); K=12; Q,pos,fc=B.bake(c,a-K,a+N,hd,mir); A=Q[K:K+N].copy(); R=pos[K:K+N].copy()
        for i in range(K): w=ss(0,1,(i+1)/(K+1)); A[N-K+i]=B.slerp(A[N-K+i],Q[i],w); R[N-K+i]=R[N-K+i]*(1-w)+pos[i]*w
        dr=np.linspace(0,1,N)[:,None]*(R[-1]-R[0])*[1,0,1]; R=R-dr; G=np.arange(0,N,st); A=A[G]; R=R[G]; f=fc[K:K+N][G]; R=R-R.mean(0)*[1,0,1]; put(n,A,R,f,0,st,[]); print(f'  {n:10s}{len(A):3d} frames x{st}, hips {R[:,1].mean():.2f}, mirrored {mir}')
    print('steps'); M={}
    for n,(c,a,N,st,mir,how) in FOOT.items():
        I,P,W,W0,h=hips(c); d=(h[a+N]-h[a])*[1,0,1]; D=float(np.linalg.norm(d)); tr=np.arctan2(d[0],d[2]); 
        if how=='c': z=np.einsum('tij,j->i',W[a:a+N,I['Spine1']]@W0[I['Spine1']].T,np.array([0,0,1.])); hd=np.arctan2(z[0],z[2])
        else: hd=tr if how=='t' else tr+np.pi
        if how!='c': mir=int(lead(c,a,hd)<0)
        Q,pos,fc=B.bake(c,a,a+N,hd,mir); u=np.linspace(0,1,N+1)[:,None]; pos=pos-(pos[:1]+(pos[-1:]-pos[:1])*u)*[1,0,1]
        for t in range(1,len(Q)): f=(Q[t]*Q[t-1]).sum(-1)<0; Q[t][f]*=-1
        K=5
        for i in range(K+1): w=.5*(1-ss(0,1,i/K)); A=Q[i].copy(); Z=Q[N-i].copy(); Q[i]=B.slerp(A[None],Z[None],w)[0]; Q[N-i]=B.slerp(Z[None],A[None],w)[0]; p,z=pos[i].copy(),pos[N-i].copy(); pos[i]=p*(1-w)+z*w; pos[N-i]=z*(1-w)+p*w
        G=np.arange(0,N,st); Q=Q[G]; pos=pos[G]; pos=pos-pos.mean(0)*[1,0,1]; put(n,Q,pos,fc[G],0,st,[]); M[n]=[round(D/N*60,2),round(D,2)]; print(f'  {n:6s}{len(Q):3d} frames x{st}, {D/N*60:.2f} m/s, {D:.2f} m a cycle, mirrored {mir}, head {np.degrees(np.arctan2(np.sin(head_dir(c,a,a+N)-hd),np.cos(head_dir(c,a,a+N)-hd))):.0f} deg off')
    print('answers')
    for n,(c,a,t,b,st,how) in BLOCK.items():
        hd=opp_dir(c,t) if how=='o' else head_dir(c,max(0,a-20),a+3); mir=int(lead(c,a,hd)<0); Q,pos,fc=B.bake(c,a,b,hd,mir); u=ss(0,1,np.linspace(0,1,b-a+1))[:,None]; pos=pos-(pos[:1]*(1-u)+pos[-1:]*u)*[1,0,1]; Q,pos=calm(Q,pos); G=B.grid(a,t,b,st)-a; put(n,Q[G],pos[G],fc[G],int(np.where(G==t-a)[0][0]),st,['answer','L' if not mir else 'R']); print(f'  {n:9s}{len(G):3d} frames x{st}, contact {B.meta[n][2]}, mirrored {mir}')
    print('powers')
    for n,(c,a,t,b,st,how,h0,h1,tr) in POWER.items():
        I,P,W,W0,h=hips(c)
        if not isinstance(how,str): hd=np.radians(how)
        elif how=='h': hd=head_dir(c,t-2,t+3)
        else: q=(P[t,I['RightHand']] if how=='hand1' else (P[t+6,I['LeftHand']]+P[t+6,I['RightHand']])/2)-h[t]; hd=np.arctan2(q[0],q[2])
        mir=int(lead(c,t,hd)<0); Q,pos,fc=B.bake(c,a,b,hd,mir); F=np.arange(a,b+1)
        if tr=='0': s_=np.stack([gaussian_filter1d(pos[:,k],7,mode='nearest') for k in(0,2)],1); pos[:,0]-=s_[:,0]; pos[:,2]-=s_[:,1]
        else: u=ss(0,1,(F-a)/(b-a))[:,None]; pos=pos-(pos[:1]*(1-u)+pos[-1:]*u)*[1,0,1]
        Q,pos=calm(Q,pos,.7); G=B.grid(a,t,b,st)-a; ci=int(np.where(G==t-a)[0][0]); put(n,Q[G],pos[G],fc[G],ci,st,['power','B',int(round((h0-a-G[0])/st)) if h0 else -1,int(round((h1-a-G[0])/st)) if h1 else -1]); print(f'  {n:8s}{len(G):3d} frames x{st}, release {ci}, hold {B.meta[n][6:]}, mirrored {mir}, hips {pos[:,1].min():.2f} to {pos[:,1].max():.2f}')
    print('off the floor')
    for n,(c,a,b,st,lie,sec,who) in RISE.items():
        I,P,W,W0,h=hips(c); hd=head_dir(c,b-6,min(b+1,len(P)))
        # where the chest ends up looking, not the eyes
        l=sum((P[b-4:b+1,I['Left'+k]]-P[b-4:b+1,I['Right'+k]]).mean(0)/np.linalg.norm((P[b-4:b+1,I['Left'+k]]-P[b-4:b+1,I['Right'+k]]).mean(0)) for k in('UpLeg','Arm')); hd=np.arctan2(-l[2],l[0]); Q,pos,fc=B.bake(c,a,b,hd,0); Y=B.Rot.from_euler('y',-hd).as_matrix()
        fl=np.percentile(P[:,:,1].min(1),3); H=np.zeros((b-a+1,2),int)
        for k,S in enumerate(('LeftHand','RightHand')):
            T=P[a:b+1,I[S]]; v=np.linalg.norm(np.gradient(T,axis=0),axis=1)*60; H[:,k]=(T[:,1]-fl<.16)&(v<.9)
        up=Y@(W[a,I['Spine1']]@W0[I['Spine1']].T@np.array([0,1.,0])); fr=Y@(W[a,I['Spine1']]@W0[I['Spine1']].T@np.array([0,0,1.])); pos=pos-pos[-1:]*[1,0,1]; Q,pos=calm(Q,pos,.7)
        fc2=np.stack([fc[:,0]+4*H[:,0]+8*H[:,1],fc[:,1]],1); G=np.arange(0,b-a+1,st); put(n,Q[G],pos[G],fc2[G],0,st,['rise',lie,sec,who,round(float(np.arctan2(up[0],up[2])),3),round(float(fr[1]),2)])
        print(f'  {n:7s}{len(G):3d} frames x{st}, starts {lie}: front up {fr[1]:.2f}, body level {up[1]:.2f}, head towards {np.degrees(np.arctan2(up[0],up[2])):.0f} deg, hips from {np.round(pos[0],2)}, hands down {H.sum(0).tolist()}, feet {fc.sum(0).tolist()}, plays at {(b-a)/60/sec:.1f}x')
    for n,(c,a,b,st) in ROLL.items():
        I,P,W,W0,h=hips(c); d=h[b]-h[a+10]; hd=np.arctan2(d[0],d[2]); Q,pos,fc=B.bake(c,a,b,hd,0); pos=pos-pos[-1:]*[1,0,1]; Q,pos=calm(Q,pos,.7); G=np.arange(0,b-a+1,st); z=head_dir(c,b-4,b+1); put(n,Q[G],pos[G],fc[G],0,st,['roll',round(float(np.arctan2(np.sin(z-hd),np.cos(z-hd))),3)]); print(f'  {n:7s}{len(G):3d} frames x{st}, goes {np.round(pos[0],2)} to the end, faces {np.degrees(np.arctan2(np.sin(z-hd),np.cos(z-hd))):.0f} deg off the path')
    # earlier clips stay as they are
    z=np.load('/home/claude/m76/clips.npz',allow_pickle=True); raw,meta=z['raw'],json.loads(str(z['meta']))
    for n in keep:
        o,l,*r=meta[n]; B.blob.append(raw[o:o+l].astype('<i2')); B.meta[n]=[B.off,l,*r]; B.off+=l
    raw=np.vstack(B.blob); dl=np.vstack([raw[:1],np.diff(raw.astype(int),axis=0)]).astype('<i2'); by=np.frombuffer(dl.T.tobytes(),'u1').reshape(-1,2).T.tobytes(); g=gzip.compress(by,9,mtime=0); s=base64.b64encode(g).decode(); print('frames',B.off,'packed',len(g)//1024,'KB, text',len(s)//1024,'KB',len(B.meta),'clips')
    open(out,'w').write('// Study 100 fight clips for this skeleton. Sources: Open Motion Project by ACCAD, The Ohio State University (CC BY 3.0); Multimodal dataset of 37 Kyokushin karate athletes, Szczesna, Blaszczyszyn and Pawlyta (CC0); HOLD, RAI Institute and Boston Dynamics (CC BY 4.0); CMU Graphics Lab Motion Capture Database (free for all uses); OpenGame Game Character Database (licensed for use inside our own game). Built by tools/bbvs-study60/moves/bake100.py\nvar motion76='+json.dumps(dict(m=B.meta,w=M,n=B.off,c=int(raw.shape[1]),d=s),separators=(',',':'))+';\n'); np.savez_compressed('/home/claude/m100/clips.npz',raw=raw,meta=json.dumps(B.meta))
if __name__=='__main__': main('/home/claude/s100/src/motion76.js')
