# glove90.py : an open-fingered leather glove, cut and padded on the hand itself while it makes a fist
from wrist90 import *
import pymeshlab as pm
def smoothfield(F,v,n,it):
    import scipy.sparse as sp
    e=np.unique(np.sort(edges(F),1),axis=0); A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); d=np.maximum(1,np.asarray(A.sum(1)).ravel()); A=sp.diags(1/d)@A
    for _ in range(it): v=.5*v+.5*(A@v)
    return v
def make(h,tris=2600,dens=1350.,log=True):
    X,F,W,Y,N,b=h['X3'],h['F3'],h['W3'],h['Y3'],h['N3'],h['B3']; n=len(X); c=coords(h,X,vn_(X,F),W); up,t,f=c['up'],c['t'],c['f']; wt=W[:,[FC('Thumb',j) for j in range(3)]].sum(1); wf=c['wf']
    # where the leather reaches: over the first finger bones, round the hand, not over the thumb
    e=np.full(n,.030); m=(f>1)&(wf>.05); e[m]=np.minimum(.030,(.62+.17*ss(-.4,.5,up[m])-t[m])*.040); P=h['P']; th=X-P[FI('Thumb',0)]; ax=nz(P[FI('Thumb',1)]-P[FI('Thumb',0)]); a=(th@ax); e=np.minimum(e,np.where(wt>.02,(.012-a)*1.0+.010*(1-ss(.2,.75,wt)),.030)); e=np.minimum(e,.026-X[:,1]); e=smoothfield(F,e,n,10)
    # how thick: a pad over the back of the hand and the knuckles, thin in the palm
    y=-X[:,1]; back=ss(.05,.55,up); pad=back*ss(.040,.062,y)*np.where(f>1,1-ss(.60,.80,t),1)*ss(.65,.25,wt); side=ss(.066,.050,np.abs(X[:,2]-.004)) ; pad*=side; d=.0021+.0068*pad; d=smoothfield(F,d,n,14); Ns=smoothfield(F,N,n,12); Ns=nz(Ns); Yg=Y+Ns*d[:,None]
    g=planecut(dict(name='glove',G=Yg,X=Y,W=W,e=e[:,None],pd=pad[:,None],F=F,N=Ns,P=X,b=b),np.ones(n,bool),-e); 
    # only the big piece
    lb=atlas90.comps(g['F'],len(g['G'])); k=np.bincount(lb[g['F'][:,0]]).argmax(); g['F']=g['F'][lb[g['F'][:,0]]==k]; u=np.unique(g['F']); rn=-np.ones(len(g['G']),int); rn[u]=np.arange(len(u)); g['F']=rn[g['F']]
    for q in('G','X','W','e','pd','N','P','b'): g[q]=g[q][u]
    R=rings(g['F']); add=[];Fr=[]; nn=len(g['G'])
    for l in R:      # the cut edge is turned in, down to the skin
        k=len(l); r1=g['G'][l]*.45+g['X'][l]*.55+g['N'][l]*.0002; r2=g['X'][l]-g['N'][l]*.0012; add.append((l,r1)); add.append((l,r2)); i=np.arange(k); j=(i+1)%k; A,B,C=l,nn+i,nn+k+i; Fr+=[np.stack([A[j],A[i],B[i]],1),np.stack([A[j],B[i],B[j]],1),np.stack([B[j],B[i],C[i]],1),np.stack([B[j],C[i],C[j]],1)]; nn+=2*k
    V=np.vstack([g['G']]+[r for _,r in add]); src=np.concatenate([np.arange(len(g['G']))]+[l for l,_ in add]); F2=np.vstack([g['F']]+Fr); V0=V; hiN=vn_(V,F2)
    ms=pm.MeshSet(); ms.add_mesh(pm.Mesh(V,F2)); ms.meshing_merge_close_vertices(threshold=pm.PercentageValue(.0001)); ms.meshing_decimation_quadric_edge_collapse(targetfacenum=int(tris),qualitythr=.4,preserveboundary=True,boundaryweight=2.,preservenormal=True,optimalplacement=True); m_=ms.current_mesh(); v,fc=m_.vertex_matrix().copy(),m_.face_matrix().copy(); tr=cKDTree(V); dd,i=tr.query(v,k=4); w=1/(dd+1e-5); w/=w.sum(1,keepdims=True); ev=lambda A:(A[src][i]*w.reshape(w.shape+(1,)*(A.ndim-1))).sum(1); Wv=ev(g['W']); Wv/=Wv.sum(1,keepdims=True); dq_=dqs(h,h['sp'],h['sq']); bb=blend(Wv,dq_); rest=inv(v,bb)
    vm,ff,uv,_=unwrap(rest,fc); 
    # paint
    x=rest[vm]; yv=v[vm]; S=int(np.sqrt(area3(x,ff).sum()/max(1e-9,(np.abs((uv[ff[:,1]]-uv[ff[:,0]])[:,0]*(uv[ff[:,2]]-uv[ff[:,0]])[:,1]-(uv[ff[:,1]]-uv[ff[:,0]])[:,1]*(uv[ff[:,2]]-uv[ff[:,0]])[:,0]).sum()/2)))*dens); yy,xx,tt,bw=texels(uv,ff,S); q=ff[tt]; Yp=(yv[q]*bw[...,None]).sum(1); lo=vn_(v,fc)[vm]; Nl=nz((lo[q]*bw[...,None]).sum(1)); d_,j=cKDTree(np.column_stack([V,hiN*.004])).query(np.column_stack([Yp,Nl*.004]),k=4,workers=2); w=1/(d_+2e-4)**2; w/=w.sum(1,keepdims=True); up_=lambda A:(A[j]*w.reshape(w.shape+(1,)*(A.ndim-1))).sum(1); nf=nz(up_(hiN)); ed=up_(g['e'][src])[:,0]; pd=up_(g['pd'][src])[:,0]; Xr=up_(g['P'][src]); bq=nz(up_(g['b'][:,:4][src]))
    def relief2(P,ed,pd):
        H=.00016*(vn(P/.0016)-.5)+.00020*(vn(P/.0034+5)-.5)+.00035*(vn(P/.011+3)-.5); s1=np.exp(-((ed-.0036)/.0007)**2); H-=.0005*np.exp(-((ed-.0058)/.0006)**2); H+=.00025*s1; s2=np.exp(-((pd-.50)/.055)**2); return H-.0011*s2,s1,s2
    H,s1,s2=relief2(Xr,ed,pd); im=np.full((S,S),np.nan,np.float32); im[yy,xx]=H; pim=np.zeros((S,S,3)); pim[yy,xx]=Xr; mk=np.zeros((S,S),bool); mk[yy,xx]=True
    def grad(A,ax):
        a0,a1=np.roll(A,1,ax),np.roll(A,-1,ax); m0,m1=np.roll(mk,1,ax),np.roll(mk,-1,ax); m0=m0&mk; m1=m1&mk; sh=(...,None) if A.ndim==3 else (...,); r=np.where((m0&m1)[sh],(a1-a0)/2,np.where(m1[sh],a1-A,np.where(m0[sh],A-a0,0))); return np.nan_to_num(r)[yy,xx]
    Hu,Hv=grad(im,1),grad(im,0); Pu,Pv=grad(pim,1),grad(pim,0); E,F_,G_=(Pu*Pu).sum(1),(Pu*Pv).sum(1),(Pv*Pv).sum(1); dt=np.maximum(1e-14,E*G_-F_*F_); gu,gv=(G_*Hu-F_*Hv)/dt,(E*Hv-F_*Hu)/dt; gr=Pu*gu[:,None]+Pv*gv[:,None]; l=np.linalg.norm(gr,axis=1,keepdims=True); gr*=np.minimum(1,.8/np.maximum(1e-6,l)); nb=nz(qrot(qinv(bq),nf)); nn_=nz(nb-(gr-(gr*nb).sum(1,keepdims=True)*nb))
    hz=np.vstack([Y,V]); hf=np.vstack([F,F2+len(Y)]); ao=occlusion(Yp,nf,hz,hf,n=64,R1=.035,res=900); st=(np.sin((Xr[:,0]*.6+Xr[:,1]+Xr[:,2]*1.1)*2*np.pi/.0042)>-.2)*np.exp(-((ed-.0036)/.00045)**2); mo=.5*vn(Xr/.006)+.5*vn(Xr/.017+4)
    G=dict(uv=uv*S,size=(S,S),yy=yy,xx=xx,n=nn_,ao=ao,st=st,s2=s2,mo=mo,x=x,F=ff,W=Wv[vm],pd=pd,ed=ed); log and print('   glove corners',len(x),'triangles',len(ff),'sheet',S,'texels',len(yy)); return G,e
def wear(G,s,pH,H,sf,col,name='glove'):
    """the glove on one side of a fighter"""
    sl=['Fore0'+s,'Fore1'+s,'Hand'+s]+[f+s+j for f in FING for j in('','PIP','DIP')]; ix=[IX[n] for n in sl]; mir=np.ones(3) if s=='R' else MIR; x=G['x']*sf*mir@H.T+pH; w=np.zeros((len(x),len(SLOT))); w[:,ix]=G['W']; i=np.argsort(-w,1)[:,4:]; np.put_along_axis(w,i,0,1); w/=w.sum(1,keepdims=True); F=G['F'] if s=='R' else G['F'][:,::-1]; S=G['size'][0]; im={q:np.zeros((S,S,3),np.float32) for q in('base','nrm','mat')}; yy,xx=G['yy'],G['xx']; c=np.array(col,float)[None]*(1+.16*(G['mo']-.5))[:,None]*(1-.35*np.clip(G['s2'],0,1))[:,None]; c=c*(1-G['st'][:,None])+np.minimum(1,np.array(col)*2.2+.05)[None]*G['st'][:,None]; im['base'][yy,xx]=np.clip(c,0,1); im['nrm'][yy,xx]=(G['n']*mir)@H.T; im['mat'][yy,xx]=np.stack([G['ao'],.40+.10*(G['mo']-.5)+.10*(1-G['pd'].clip(0,1))+.25*G['st'],np.zeros(len(yy))],1); mk=np.zeros((S,S),np.uint8); mk[yy,xx]=1; d,l=cv2.distanceTransformWithLabels((mk==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros(l.max()+1,np.int64); ii=np.flatnonzero(mk.ravel()); lut[l.ravel()[ii]]=ii; j=lut[l]
    for q in im: im[q]=im[q].reshape(-1,3)[j].reshape(S,S,3)
    return dict(name=name+s,X=x,G=x,GN=vn_(x,F),F=F,W=w,uv=G['uv']/S,own=im,T=S)
def unwrap(X,F):
    import xatlas
    a=xatlas.Atlas(); a.add_mesh(X.astype(np.float32),F.astype(np.uint32)); co=xatlas.ChartOptions(); co.max_cost=6.; co.max_iterations=5; po=xatlas.PackOptions(); po.resolution=512; po.padding=3; po.bruteForce=True; a.generate(co,po); vm,f,uv=a[0]; return vm.astype(int),f.astype(int),uv.astype(float),a
if __name__=='__main__':
    h,o,B=pickle.load(open('/home/claude/n4/o/handRF.pkl','rb')); G,e=make(h); pickle.dump((G,e),open('/home/claude/n4/o/gloveF.pkl','wb')); p=wear(G,'R',np.zeros(3),np.eye(3),1.,[.02,.055,.36]); hp,_=hand(h,B,'R',np.zeros(3),np.eye(3),1.,np.array([.66,.38,.26]),vein=.1); n=len(h['X']); 
    hp=[planecut(q,np.ones(len(q['G']),bool),e[b_['old']]-.006) for q,b_ in zip(hp,B)]
    P,Q=frames(h); d=np.vstack([np.zeros((len(SLOT),8))]); d[:,3]=1; dd=dqs(h,h['sp'],h['sq']); ix=[IX[q] for q in ['Fore0R','Fore1R','HandR']+[f+'R'+j for f in FING for j in('','PIP','DIP')]]; d[ix]=dd; ds=drawset(hp+[p]); M=np.eye(4).ravel(); r=[]
    for y in(0,60,120,180,240,300):
        a=np.radians(y); v=nz(np.array([np.cos(a),-.55,np.sin(a)])); r.append(look(ds,d,M,np.array([.02,-.10,0])+v*.42,[.02,-.10,0],30,440,440))
    cv2.imwrite('/tmp/m90/f.jpg',np.hstack(r),[cv2.IMWRITE_JPEG_QUALITY,92])
