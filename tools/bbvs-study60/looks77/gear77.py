# gear77.py : cap, ear defenders, shooting glasses, earrings. drawn by rule, made to the head they sit on
import sys; sys.path[:0]=['/home/claude/n3/m4']
from ext77 import *
NA=5
def hp(name,V,K,fn,uvw=None,dens=1.,N=None,D=None): V,K=np.asarray(V,float),np.asarray(K,int); return dict(name=name,X=V,F=K,N=vnorm(V,K) if N is None else N,D=np.zeros((len(V),NA,3)) if D is None else D,kind='fn',fn=fn,uvw=uvw,dens=dens,allow=None,cls=None,col=None)
def mat(col,ro,met=0.,cm=.04,n=.06,grain=0.):
    """plain material on a head piece. cm: size of a centimetre there"""
    col=np.asarray(col,float); w=lambda P,s,o=0:vn(P/(cm*s)+o)-.5
    def f(P,N,U):
        N2=N
        if grain: e=.002*cm; h=lambda Q:grain*.010*cm*(w(Q,.10)+.6*w(Q,.05,3.)); g=np.stack([(h(P+np.eye(3)[q]*e)-h(P))/e for q in range(3)],1); g-=(g*N).sum(1,keepdims=True)*N; N2=nrm(N-g)
        return col[None]*(1+2*n*w(P,.5))[:,None],N2,np.clip(ro+n*w(P,.8,5.),.04,1),np.full(len(P),met),np.zeros(len(P))
    return f
def oval(a,b,n,p=2.6): t=np.linspace(0,2*np.pi,n); c,s=np.cos(t),np.sin(t); return np.stack([np.sign(c)*np.abs(c)**(2/p)*a,np.sign(s)*np.abs(s)**(2/p)*b],1)
def tube3(C,r,n=8,flat=1.,ref=(0,1.,0)):
    """a round rod along a line of points"""
    C=np.asarray(C,float); T=nrm(np.gradient(C,axis=0)); ref=np.asarray(ref,float); A=nrm(ref-(T@ref)[:,None]*T); B=np.cross(T,A); a=np.linspace(0,2*np.pi,n+1); r=np.broadcast_to(r,(len(C),)); R=[C[[i]*(n+1)]+np.outer(np.cos(a),A[i])*r[i]+np.outer(np.sin(a),B[i])*r[i]*flat for i in range(len(C))]; V,K=rings(R); i0=len(V); V=np.vstack([V,C[:1],C[-1:]]); m=n+1; K=np.vstack([K,[[i0,j+1,j] for j in range(n)],[[i0+1,(len(C)-1)*m+j,(len(C)-1)*m+j+1] for j in range(n)]]); q=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); vol=(q*(V[K[:,0]]-C.mean(0))).sum(); return V,(K if vol>0 else K[:,::-1])
def join(L): V=[];K=[];o=0; 
def merge(L):
    o=0;V=[];K=[]
    for v,k in L: V.append(v);K.append(np.asarray(k)+o);o+=len(v)
    return np.vstack(V),np.vstack(K)
def flatshade(V,K,lim=.80): x=V[K].reshape(-1,3); f=np.arange(len(x)).reshape(-1,3); fn=np.repeat(nrm(np.cross(x[1::3]-x[0::3],x[2::3]-x[0::3])),3,0); s=vnorm(V,K)[K].reshape(-1,3); return x,f,np.where(((fn*s).sum(1)>lim)[:,None],s,fn)
def lathe(c,ax,up,prof,a,b,n=40,p=2.6):
    """stacked ovals along ax. prof: (distance along ax, size)"""
    ax=nrm(np.asarray(ax,float)); up=nrm(np.asarray(up,float)-ax*(np.asarray(up,float)@ax)); s=np.cross(up,ax); O=oval(a,b,n,p); R=[np.asarray(c)+ax*d+np.outer(O[:,0]*k,s)+np.outer(O[:,1]*k,up) for d,k in prof]; V,K=rings(R); return V,outward(V,K,np.asarray(c)+ax*np.mean([d for d,_ in prof]))
def defenders(E,top,cm,back=.6,tilt=4.):
    """ear defenders. E: middle of the ear on his left (x>0), top: height of the skull, cm: a centimetre"""
    olive,black,pad=(.066,.074,.034),(.012,.012,.013),(.014,.013,.013); P={'shell':[],'black':[],'pad':[],'steel':[]}
    for sg in(1,-1):
        c=np.array([sg*E[0],E[1],E[2]]); ax=np.array([sg,.06,-.05]); up=np.array([0,1.,-.06]); 
        P['pad'].append(lathe(c,ax,up,[(-.9*cm,.70),(-.8*cm,.86),(-.35*cm,.99),(.15*cm,1.03),(.65*cm,1.0),(1.0*cm,.93)],3.75*cm,4.75*cm))
        P['shell'].append(lathe(c,ax,up,[(.85*cm,.90),(.95*cm,1.0),(1.35*cm,1.035),(2.2*cm,1.02),(3.0*cm,.955),(3.55*cm,.84),(3.70*cm,.76)],3.75*cm,4.75*cm))
        P['shell'].append(lathe(c,ax,up,[(3.70*cm,.76),(3.62*cm,.72),(3.60*cm,.66)],3.75*cm,4.75*cm)); P['black'].append(lathe(c,ax,up,[(3.50*cm,.735),(3.66*cm,.70),(3.78*cm,.64),(3.85*cm,.55),(3.87*cm,.28),(3.87*cm,.001)],3.75*cm,4.75*cm))
        P['black'].append(lathe(c+up*(-3.6*cm)+np.array([0,0,1.6*cm]),ax*.55+np.array([0,-.2,.6]),up,[(1.2*cm,.8),(2.6*cm,.9),(3.1*cm,.8),(3.15*cm,.001)],.75*cm,.75*cm,20,2.)); P['black'].append(lathe(c+up*(3.1*cm)+np.array([0,0,-1.8*cm]),ax,up,[(2.6*cm,1.),(3.9*cm,1.),(4.05*cm,.85),(4.06*cm,.001)],.62*cm,.62*cm,20,2.))
        for dz in(-1.3,1.3): a=c+ax*1.9*cm+np.array([0,2.2*cm,dz*cm]); P['steel'].append(tube3([a,a+np.array([sg*.35*cm,1.8*cm,0]),a+np.array([sg*.15*cm,4.2*cm,-dz*.45*cm]),a+np.array([-sg*.35*cm,6.0*cm,-dz*.6*cm])],.17*cm,8,ref=(0,0,1.)))
    # band over the skull
    th=np.linspace(-1.12,1.12,46); xb=E[0]+1.90*cm; y0=E[1]+3.2*cm; H=top+1.0*cm-y0; C=np.stack([np.sin(th/1.12*np.pi/2)*xb,y0+H*np.cos(th/1.12*np.pi/2)**.80,np.full(len(th),E[2]+.3*cm)],1); T=nrm(np.gradient(C,axis=0)); Z=np.array([0,0,1.]); Nn=np.cross(T,Z); Nn=np.where((Nn[:,1]<0)[:,None]&(np.abs(Nn[:,1])>.2)[:,None],-Nn,Nn); Nn=nrm(np.where(((Nn*(C-[0,y0,E[2]])).sum(1)<0)[:,None],-Nn,Nn)); O=oval(1.65*cm,.55*cm,22,4.); w=1+.10*np.cos(th/1.12*np.pi/2); R=[C[i]+np.outer(O[:,0]*w[i],Z)+np.outer(O[:,1],Nn[i]) for i in range(len(C))]; V,K=rings(R); q=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); cen=np.repeat(C,22,0)[K[:,0]]; K=K if (q*(V[K].mean(1)-cen)).sum()>0 else K[:,::-1]; U=np.column_stack([np.repeat(np.linspace(0,1,len(C)),22),np.tile(np.linspace(0,1,22),len(C)),np.zeros(len(V))])
    base=mat(pad,.55,cm=cm,grain=1.)
    def band(P_,N,Q): c,n2,ro,me,sk=base(P_,N,Q); g=np.exp(-((np.abs(((Q[:,0]*18)%1)-.5)-.5)/.05)**2); return c*(1-.35*g)[:,None],n2,ro,me,sk
    out=[]; v,k=merge(P['shell']); out.append(hp('cups',v,k,mat(olive,.50,cm=cm,grain=.6),dens=.95)); v,k=merge(P['black']); out.append(hp('cupsb',v,k,mat(black,.42,cm=cm),dens=.8)); v,k=merge(P['pad']); out.append(hp('pads',v,k,mat(pad,.58,cm=cm,grain=1.3),dens=.7)); v,k=merge(P['steel']); out.append(hp('rods',v,k,mat((.060,.060,.062),.34,1.,cm=cm),dens=.5)); out.append(hp('headband',V,K,band,U,dens=.8)); return out
def visor(eye,zf,half,cm,ear,nose=.0):
    """wrap-round shooting glasses. eye: height of the eyes, zf: how far forward, half: half width of the face at the temples, ear: (height, depth) where the arms end"""
    nu,nv=61,11; u=np.linspace(-1,1,nu); ph=u*1.36; rx=half+.45*cm; x=np.sin(ph)*rx/np.sin(1.36); rz=(zf-ear[1])*.62; z=zf-(1-np.cos(ph))/(1-np.cos(1.36))*rz; t=np.abs(u); topy=eye+(1.95-.55*t**2.5)*cm; notch=np.exp(-(x/(1.25*cm))**2); bot=eye-(2.55-1.75*np.clip((t-.45)/.55,0,1)**1.4)*cm+notch*(1.75*cm); G=[]
    for j in range(nv): q=j/(nv-1); y=bot*(1-q)+topy*q; bulge=(1-(2*q-1)**2)*.28*cm; G.append(np.stack([x*(1+.0*q),y,z+bulge*np.cos(ph)-.25*cm*(1-q)],1))
    V=np.vstack(G); i=np.arange(nu-1); K=np.vstack([np.vstack([np.stack([j*nu+i,j*nu+i+1,(j+1)*nu+i+1],1),np.stack([j*nu+i,(j+1)*nu+i+1,(j+1)*nu+i],1)]) for j in range(nv-1)]); n=vnorm(V,K); 
    if n[(nv//2)*nu+nu//2,2]<0: K=K[:,::-1]; n=-n
    n0=len(V); Vb=V-n*.22*cm; edge=np.r_[np.arange(nu),nu-1+nu*np.arange(1,nv),n0-1-np.arange(1,nu),nu*np.arange(nv-2,0,-1)]; Q=[]
    for a,b in zip(edge,np.roll(edge,-1)): Q+=[[b,a,a+n0],[b,a+n0,b+n0]]
    V2=np.vstack([V,Vb]); K2=np.vstack([K,K[:,::-1]+n0]); rimK=np.array(Q); mid=V.mean(0); r=np.cross(V2[rimK[:,1]]-V2[rimK[:,0]],V2[rimK[:,2]]-V2[rimK[:,0]]); rimK=rimK if (r*(V2[rimK].mean(1)-mid)).sum()>0 else rimK[:,::-1]; x_,f_,nn=flatshade(V2,np.vstack([K2,rimK]),.6); U=np.column_stack([(x_[:,0]/rx+1)/2,(x_[:,1]-eye)/(4*cm)+.6,np.zeros(len(x_))])
    def lens(P,N,Q): g=np.clip(Q[:,1],0,1)[:,None]; s=np.exp(-((Q[:,0]-.30-.25*Q[:,1])/.05)**2)[:,None]; g=g**1.4; return np.array([.010,.075,.200])*(1-g)+np.array([.0045,.012,.034])*g+s*np.array([.05,.09,.13]),N,np.full(len(P),.075),np.ones(len(P)),np.zeros(len(P))
    tb=np.stack([x,topy+.10*cm,z+.02*cm],1); L=[tube3(tb,.30*cm,10,flat=.8,ref=(0,0,1.))]; lo=np.stack([x,bot,z-.27*cm],1); L.append(tube3(lo,.12*cm,6,ref=(0,0,1.)))
    for sg in(1,-1): e=tb[-1] if sg>0 else tb[0]; a=np.array([sg*(half+.35*cm),ear[0]+.6*cm,ear[1]+1.2*cm]); L.append(tube3([e+[0,.05*cm,.1*cm],e*.6+a*.4+[sg*.15*cm,.0,0],a,a+np.array([-sg*.1*cm,-.4*cm,-1.4*cm])],np.array([.42,.40,.36,.30])*cm,10,flat=.45,ref=(0,1.,0)))
    v,k=merge(L); return [hp('lens',x_,f_,lens,U,dens=.9,N=nn),hp('frame',v,k,mat((.010,.010,.011),.34,cm=cm),dens=.7)]
def cap(prof,yb,cm,red,black,top,tilt=.0,brim=7.0,droop=2.0,n=96):
    """a baseball cap. prof(th): half axes of the head at the band (x, z forward, z back) and its middle. yb: height of the band, top: height of the crown"""
    ax_,zf,zb,zc=prof; th=np.linspace(0,2*np.pi,n+1); H=top-yb; b=np.where(np.cos(th)>0,zf,zb); band=np.stack([np.sin(th)*ax_,np.full(n+1,yb)+tilt*np.cos(th)*cm,zc+np.cos(th)*b],1); R=[];U=[]; 
    for v in np.r_[-.05,0,.02,np.linspace(.06,1,26)]:
        q=max(0,v); k=np.maximum(0,1-q**2.35)**(1/2.0); up=np.sin(q*np.pi/2)**.95; f=np.clip(np.cos(th),0,1)**1.5; kk=k*(1-.0*f)+.055*f*np.sin(np.pi*q)*(q<1); P=np.stack([band[:,0]*kk,band[:,1]+H*up+(.35*cm*f*np.sin(np.pi*q)),zc-.4*cm*q+(band[:,2]-zc)*kk],1)
        if v<0: P=np.stack([band[:,0]*.965,band[:,1]+.2*cm,zc+(band[:,2]-zc)*.965],1)
        R.append(P); U.append(np.column_stack([th/(2*np.pi),np.full(n+1,q),np.zeros(n+1)]))
    V,K=rings(R); K=outward(V,K,np.array([0,yb+H*.3,zc])); U=np.vstack(U); red=np.asarray(red,float); w=lambda P,s,o=0:vn(P/(cm*s)+o)-.5
    def cloth(P,N,Q):
        a=Q[:,0]*6+.5; d=np.abs(a-np.round(a))*2*np.pi/6; r=np.hypot(P[:,0],P[:,2]-zc); arc_=d*r/cm; s=np.exp(-(arc_/.07)**2); st=np.maximum(np.exp(-((arc_-.32)/.035)**2),0)*np.clip(np.sin(P[:,1]/cm*2*np.pi/.30)*3+1,0,1); hem=np.exp(-((P[:,1]-yb-1.35*cm)/(.05*cm))**2); st=np.maximum(st,np.exp(-((P[:,1]-yb-1.15*cm)/(.035*cm))**2)*np.clip(np.sin(Q[:,0]*400)*3+1,0,1)*.8); tw=np.sin((P[:,1]*1.+P[:,0]*.8+P[:,2]*.8)/cm*2*np.pi/.09); eye=np.exp(-((np.hypot((np.abs(a-np.floor(a)-.5))*2*np.pi/6*r/cm,(Q[:,1]-.60)*H/cm))/.30)**6); c=red[None]*(1+.16*w(P,.4)+.05*tw)[:,None]*(1-.55*s)[:,None]*(1-.35*hem)[:,None]; c=c*(1-.6*st)[:,None]+red*1.5*(.6*st)[:,None]; c=c*(1-.7*eye)[:,None]; g=np.cross(N,[0,1.,0]); N2=nrm(N+nrm(g+1e-9)*(np.sign(a-np.round(a))*s*.45)[:,None]+N*0+np.array([0,1.,0])*(.02*tw)[:,None]); return c,N2,np.clip(.90+.1*w(P,.5,3.),0,1),np.zeros(len(P)),np.zeros(len(P))
    out=[hp('capcrown',V,K,cloth,U,dens=.80)]; v,k=lathe(np.array([0,top+.02*cm,zc-.4*cm]),[0,1.,0],[0,0,1.],[(-.1*cm,1.),(.15*cm,1.),(.35*cm,.75),(.42*cm,.3),(.43*cm,.001)],.75*cm,.75*cm,20,2.); out.append(hp('capbutton',v,k,mat(black,.8,cm=cm),dens=.6))
    # brim
    nu,nv=49,12; a=np.linspace(-1.12,1.12,nu); inn=np.stack([np.sin(a)*ax_*1.005,np.full(nu,yb+.25*cm),zc+np.cos(a)*zf*1.005],1); dep=brim*cm*np.clip(np.cos(a*1.30),0,1)**.55; G=[]
    for j in range(nv): q=j/(nv-1); x=inn[:,0]*(1+.02*q); z=inn[:,2]+dep*q; y=inn[:,1]-(droop*cm)*(inn[:,0]/ax_)**2*(.35+.65*q)*1.0-.55*cm*q-.5*cm*q*q; G.append(np.stack([x,y,z],1))
    T=np.vstack(G); i=np.arange(nu-1); K=np.vstack([np.vstack([np.stack([j*nu+i,j*nu+i+1,(j+1)*nu+i+1],1),np.stack([j*nu+i,(j+1)*nu+i+1,(j+1)*nu+i],1)]) for j in range(nv-1)]); nn=vnorm(T,K); 
    if nn[(nv//2)*nu+nu//2,1]<0: K=K[:,::-1]; nn=-nn
    n0=len(T); B=T-nn*.34*cm; e=np.r_[(nv-1)*nu+np.arange(nu)]; e=np.r_[np.arange(nv)*nu,(nv-1)*nu+np.arange(1,nu),(np.arange(nv-2,-1,-1))*nu+nu-1]; Q=[]
    for p,q in zip(e[:-1],e[1:]): Q+=[[q,p,p+n0],[q,p+n0,q+n0]]
    V2=np.vstack([T,B]); rk=np.array(Q); m=T.mean(0); r=np.cross(V2[rk[:,1]]-V2[rk[:,0]],V2[rk[:,2]]-V2[rk[:,0]]); rk=rk if (r*(V2[rk].mean(1)-m)).sum()>0 else rk[:,::-1]; x_,f_,n_=flatshade(V2,np.vstack([K,K[:,::-1]+n0,rk]),.5); UU=np.column_stack([np.tile(np.linspace(0,1,nu),nv),np.repeat(np.linspace(0,1,nv),nu),np.zeros(n0)]); U3=np.vstack([UU,UU])[np.vstack([K,K[:,::-1]+n0,rk])].reshape(-1,3); bk=np.asarray(black,float)
    def bill(P,N,Q): s=Q[:,1]*brim; r=np.abs(((s+.25)%.62)-.31)/.31; st=np.exp(-((1-r)/.10)**2)*np.clip(np.sin(P[:,0]/cm*2*np.pi/.26)*3+1.2,0,1); tw=np.sin((P[:,2]+P[:,0])/cm*2*np.pi/.09); c=bk[None]*(1+.25*w(P,.4)+.10*tw)[:,None]; c=c*(1-.6*st)[:,None]+(bk*2.6+.012)*(.6*st)[:,None]; return c,N,np.full(len(P),.88),np.zeros(len(P)),np.zeros(len(P))
    out.append(hp('capbrim',x_,f_,bill,U3,dens=.75,N=n_)); return out
def hoops(L,cm,r=1.9,t=.13,gold=(1.,.60,.17)):
    """round earrings under each ear lobe. L: lobe on his left"""
    from fin_head import torus
    v=[]
    for sg in(1,-1): c=np.array([sg*(L[0]+.10*cm),L[1]-r*cm*.92,L[2]]); v.append(torus(c,r*cm,t*cm,[1,.0,.35*sg],nu=40,nv=9))
    x,k=merge(v); return [hp('hoops',x,k,mat(gold,.20,1.,cm=cm,n=.02),dens=.55)]
