# beard88.py : a beard that hangs below the chin as its own piece, from the bare head's own pictures. beard88.py h : try it
import sys; sys.path[:0]=['/home/claude/n3/m4']
from hfin77 import *
import json,os,hconf,hb77
from cut77 import paintid
from gp77 import big1
V4=('front','left','back','right')
def bset(h):
    """the head pictures once more: only the beard counts as hair"""
    from flat88 import cls
    for v in V4:
        c=cls(cv2.imread(f'{RF}{h}wI_{v}.png',-1)); s=cls(cv2.imread(f'{RF}{h}gI_{v}.png',-1)); c=np.where((c==5)&(s!=5),5,np.where(c<0,-1,0)); r=np.arange(len(c))[:,None]; c=np.where((c==5)&(r<hconf.H[h]['rows'][1][1]-10),0,c); cv2.imwrite(f'{RF}{h}bI_{v}.png',paintid(c))
        for p in('','N','A'): cv2.imwrite(f'{RF}{h}b{p}_{v}.png',cv2.imread(f'{RF}{h}w{p}_{v}.png',-1))
    json.dump(dict(S=1056,by=1056),open(f'{O}{h}b.json','w'))
# where the piece begins: rows in the middle and at the jaw, half width in the front picture, depths it runs back to
B={'louh':dict(y0=574,y1=640,hw=205,z=(.30,.09),blur=5.,p=2.1,back=.045),'jayh':dict(y0=676,y1=700,hw=150,z=(.33,.16),blur=5.,p=2.1,back=.10)}
def masks(h,gv):
    b=B[h]; S=gv.S; r=np.arange(S)[:,None]; x=np.arange(S)[None]-S/2; q=np.clip(np.abs(x-b.get('cx',0))/b['hw'],0,1.2); f=big1((gv.cl['front']==5)&(r>b['y0']+(b['y1']-b['y0'])*q**2)&(np.abs(x)<b['hw']+30)); o={'front':f,'back':np.zeros((S,S),bool)}
    for v in('left','right'): z=x/U*(1 if v=='left' else -1); q=np.clip((b['z'][0]-z)/(b['z'][0]-b['z'][1]),0,1.3); o[v]=big1((gv.cl[v]==5)&(r>b['y0']+(b['y1']-b['y0'])*q)&(z>b['back']))
    K=np.ones((5,5),np.uint8); return {v:(cv2.morphologyEx(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((11,11),np.uint8)),cv2.MORPH_OPEN,K)>0)&(gv.im[v][...,3]>128) for v,m in o.items()}
def beard(h,inf,hX,hF,target=5200,log=False):
    b=B[h]; bset(h); gv=GV(h,'b'); M=masks(h,gv); G=gv.only(M,own=True,blur=b['blur']); rows=spanrows(gv,M,front=('front',),side=('left','right')); ok=rows[0]; r=np.where(ok)[0]; print('   beard rows',r.min(),r.max(),'width',round(float(np.nanmax(rows[1][:,1]-rows[1][:,0])),3),'depth',round(float(np.nanmin(rows[2][:,0])),3),round(float(np.nanmax(rows[2][:,1])),3)); c=carver(gv,M,hX,hF,deep={'front':.035,'left':.03,'right':.03}); V,F=solidform(gv,rows,p=b['p'],carve=c); V,F=wholes(V,F,.2); V,F=shape(G,V,F,log=log); V,F=wholes(V,F,.2); _,A0,_=lap(F,len(V))
    for i in range(b.get('sm',14)): V=V+(.45 if i%2==0 else -.465)*(A0@V-V)
    # the upper rim grows out of the skin: flush there, free further down
    hn=vnorm(hX,hF); t_=cKDTree(hX); q_=np.clip(np.abs(V[:,0])*U/b['hw'],0,1.2); yr=(gv.S-(b['y0']+(b['y1']-b['y0'])*np.maximum(q_**2,np.clip((b['z'][0]-V[:,2])/(b['z'][0]-b['z'][1]),0,1.3))))/U
    for _ in range(3):
        d,j=t_.query(V,k=5); w=1/(d+1e-3); w/=w.sum(1,keepdims=True); sx=(hX[j]*w[...,None]).sum(1); sn=nrm((hn[j]*w[...,None]).sum(1)); hh=((V-sx)*sn).sum(1); t=np.clip((yr-V[:,1])/.050,0,1); room=-.006+.075*t**1.5; go=np.maximum(0,hh-room)*(d[:,0]<.10)*(t<1)
        for _ in range(4): go=np.maximum(.5*go+.5*(A0@go),go*.9)
        V=V-sn*go[:,None]
    print('   rim of the beard let into the skin: corners',int((go>.002).sum()))
    n0=vnorm(V,F); X,D=inf['X'],inf['D']; sk=(inf['cav']<.4) if 'cav' in inf else np.ones(len(X),bool); t=cKDTree(X[sk]); d,j=t.query(V,k=12); w=1/(d+.01)**2; w/=w.sum(1,keepdims=True); DV=(D[sk][j].reshape(len(V),12,-1)*w[...,None]).sum(1); _,A,_=lap(F,len(V)); yc=float(inf['X'][inf['LP'][2] if len(inf['LP'])>2 else inf['LP'][0]][:,1].mean()); chin=(gv.S-np.load(O+h+'w_lm.npy')[152,1])/U
    # everything below the chin goes with the chin
    k=(np.abs(X[:,0])<.03)&(np.abs(X[:,1]-chin-.02)<.02)&(X[:,2]>.15)&sk; dc=D[k].mean(0).reshape(-1); q=np.clip((chin+.02-V[:,1])/.05,0,1)[:,None]; DV=DV*(1-q)+dc[None]*q
    for _ in range(40): DV=.5*DV+.5*(A@DV)
    x,f=light(V,F,target); n=nrm(nearcarry(V,n0,n0,x,vnorm(x,f))); dd=nearcarry(V,n0,DV,x,vnorm(x,f)).reshape(len(x),NA,3); print('   beard',len(F),'->',len(f),'moves by up to',np.linalg.norm(dd,axis=2).max(0).round(3).tolist())
    return dict(name='beard',X=x,F=f,N=n,D=dd,kind='pic',allow=[5],dens=.85,cls=5,col=None,uvw=None,hi=(V,F,n0),gv=gv,look=dict(sig=20.,deep=.85,fine=14.,amp=1.25,ro=.70,rim=5.,views=('front','left','right'),fn=darkends))
def darkends(P,N,N2,col,ro):
    """light skin between the strands at the rim is hair on the model"""
    from gear77 import vn
    l=col@np.array([.3,.6,.1]); md=np.median(col,0); m=np.median(l); rg=col[:,0]/np.maximum(1e-4,col[:,1]); r0=np.median(rg); w=np.maximum(np.clip((l/m-2.2)/1.2,0,1),np.clip((l/m-1.3)/.6,0,1)*np.clip((rg/r0-1.12)/.12,0,1)); return col*(1-w)[:,None]+md*(.60+.75*vn(P*np.array([1.,.35,1.])/.0045))[:,None]*w[:,None],N2,ro
if __name__=='__main__':
    import face
    h=sys.argv[1]; d=np.load(O+h+'_h1.npz'); X,F=d['X'],d['F']; head75.turncam(head75.CH[h]['yaw']); s=float(d['s']); inf=dict(X=X,D=d['acts'].astype(float).reshape(len(X),5,3)*s,cav=d['cav'],LP=[d['eye0'],d['eye1'],d['mouth']]); p=beard(h,inf,X,F,log=False); V,K=p['hi'][0],p['hi'][1]; Y=np.vstack([X,V]); G=np.vstack([F,K+len(X)]); col=np.vstack([np.tile([200.,205,210],(len(X),1)),np.tile([90.,120,200],(len(V),1))]); lm=np.load(O+h+'w_lm.npy'); cy=(1056-lm[13,1]-60)/U; o=[face.close(Y,G,y,pp,(0,cy,.62),620,col=col) for y,pp in((0,0),(-40,0),(-90,0),(0,-35))]; cv2.imwrite(f'/tmp/m76/bd_{h}.jpg',np.hstack(o))
