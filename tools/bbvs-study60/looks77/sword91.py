# sword91.py : Tony T's own blade, an original design: a straight two-edged greatsword of dark steel with a cross hilt like the cross on his chain. he wears it on his back
# one picture unit is about 1.9 m
import sys; sys.path[:0]=['/home/claude/n3/m4']
from worn90 import *
SW=dict(ang=41.,mid=(-.004,.775),guard=.150,blade=.515,w=.0660,t=.0088,gw=.1980,grip=.1220,gap=.0045)
def frame3(d,n): d=nrm(np.asarray(d,float)); n=np.asarray(n,float); n=nrm(n-(n@d)*d); return d,np.cross(d,n),n
def steelwork(L,cross_at=.075):
    """dark fuller, bright ground edges with a few nicks, a cross let into the blade below the guard"""
    def f(P,N,U):
        x=np.abs(U[:,0]); y=U[:,1]; g=noise(P,.030,3.); g2=noise(P,.006,7.); ed=np.clip((x-.60)/.05,0,1); fu=np.clip((.30-x)/.05,0,1)*np.clip((L*.80-y)/.02,0,1); st=.5+.5*np.sin(U[:,1]*5200+g*9); c=np.array([.060,.063,.070])[None]*(1+.55*g+.25*g2+.10*st)[:,None]; c=c*(1-ed)[:,None]+np.array([.60,.61,.63])[None]*(ed*(.86+.25*g+.10*st))[:,None]; c=c*(1-.45*fu)[:,None]; r=np.clip(.36+.16*g+.08*g2-.16*ed+.10*fu,.10,1)
        a=U[:,0]*.5*SW['w']; b=y-cross_at; k=np.maximum((np.abs(a)<.0036)&(b>-.030)&(b<.022),(np.abs(a)<.0130)&(np.abs(b-.006)<.0036)); q=np.maximum((np.abs(a)<.0046)&(b>-.031)&(b<.023),(np.abs(a)<.0140)&(np.abs(b-.006)<.0046)); c=np.where(q[:,None],np.array([.66,.66,.67]),c); r=np.where(q,.20,r); c=np.where(k[:,None],np.array([.020,.0195,.021]),c); r=np.where(k,.5,r); return c,N,r,np.where(k,.2,1.),np.zeros(len(P))
    return f
def wrapped(col=(.150,.010,.014)):
    def f(P,N,U):
        s=U[:,1]*150+U[:,0]/(2*np.pi)*2; w=np.abs((s%1)-.5)*2; e=np.clip((w-.80)/.2,0,1); g=noise(P,.010,5.); return np.array(col)[None]*(1+.35*g-.75*e)[:,None],N,np.clip(.55+.2*g+.2*e,0,1),np.zeros(len(P)),np.zeros(len(P))
    return f
def blade(o,d,s,n,L,w,t):
    """o: where it leaves the guard, d: towards the tip, s: across, n: flat side"""
    m=40; v=np.r_[np.linspace(0,.80,24),np.linspace(.82,1.,m-24)]; hw=w/2*np.where(v<.80,1.-.10*v/.80,.90*np.sqrt(np.clip(1-((v-.80)/.2)**1.6,0,1))); hw[-1]=.0002; xs=np.array([-1.,-.93,-.62,-.32,-.22,0,.22,.32,.62,.93,1.]); zz=np.array([0.,.22,.80,1.,.72,.62,.72,1.,.80,.22,0.])
    V=[];U=[]
    for sg in(1,-1):
        for q,h in zip(v,hw): k=np.minimum(1,h/(w*.18)); V.append(o+d*(q*L)+np.outer(xs*h,s)+np.outer(zz*t/2*sg*k,n)); U.append(np.column_stack([xs,np.full(11,q*L),np.full(11,sg)]))
    V,U=np.vstack(V),np.vstack(U); i,j=np.meshgrid(np.arange(m-1),np.arange(10),indexing='ij'); a=(i*11+j).ravel(); K=np.vstack([np.stack([a,a+1,a+12],1),np.stack([a,a+12,a+11],1)]); q=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); K=K if (q@n).sum()>0 else K[:,::-1]; return V,np.vstack([K,K[:,::-1]+m*11]),U
def bar(o,ax,up,n,L,prof):
    """a bar whose width and thickness change along it. prof: (place 0..1, half height, half depth)"""
    p=np.array(prof,float); g=np.linspace(0,1,25); hh,dd=np.interp(g,p[:,0],p[:,1]),np.interp(g,p[:,0],p[:,2]); th=np.linspace(0,2*np.pi,17); c,s_=np.cos(th),np.sin(th); e=2/3.2; R=[o+ax*((q-.5)*L)+np.outer(np.sign(c)*np.abs(c)**e*h,up)+np.outer(np.sign(s_)*np.abs(s_)**e*k,n) for q,h,k in zip(g,hh,dd)]; V,K=rings(R); i0=len(V); V=np.vstack([V,R[0].mean(0)[None],R[-1].mean(0)[None]]); m=17; K=np.vstack([K,[[i0,j+1,j] for j in range(16)],[[i0+1,24*m+j,24*m+j+1] for j in range(16)]]); q=np.cross(V[K[:,1]]-V[K[:,0]],V[K[:,2]]-V[K[:,0]]); vol=(q*(V[K[:,0]]-o)).sum(); return V,(K if vol>0 else K[:,::-1])
def sword(X,F,W,trunk):
    """X: the clothed body. trunk: corners that belong to it"""
    out=[]; G=SW; a=np.radians(G['ang']); d=np.array([-np.sin(a),np.cos(a),0.]); s0=np.array([np.cos(a),np.sin(a),0.]); c=np.array([G['mid'][0],G['mid'][1],0.]); T=X[trunk&(X[:,2]<.0)]; q=T-c; u,v=q@d,q@s0; m=(np.abs(v)<G['w']*.62)&(u<G['guard']+.01)&(u>G['guard']-G['blade']); z=np.percentile(T[m][:,2],1.); 
    # the back is not flat: the blade leans on the two highest places
    uu=u[m]; zz=T[m][:,2]; b=np.linspace(uu.min(),uu.max(),14); lo=np.array([zz[(uu>=b[i])&(uu<b[i+1])].min() if ((uu>=b[i])&(uu<b[i+1])).any() else 0 for i in range(13)]); bc=(b[1:]+b[:-1])/2; best=None
    for k in np.linspace(-.22,.22,45):
        h=(lo-k*bc).min(); r=((k*bc+h)-lo); f=np.abs(r).mean(); best=min(best or (9,0,0),(f,k,h))
    _,k,h=best; n=nrm(np.array([0,0,-1.])+d*k); D,s,n=frame3(d+np.array([0,0,k]),[0,0,-1.]); at=lambda y:c+d*y+np.array([0,0,k*y+h])+n*(G['gap']+G['t']/2); o=at(G['guard']); w=four4(noarms(carry(X,F,W,np.array([at(.03),at(.0),at(-.04)])-n*.02))).mean(0)[None]; w=four4(w); W1=lambda V:np.tile(w[0],(len(V),1)); steel=solid((.72,.72,.73),.24,1.,.03)
    V,K,U=blade(o,-D,s,n,G['blade'],G['w'],G['t']); out.append(piece('blade',V,K,W1(V),steelwork(G['blade']),U,1.15))
    V,K=bar(o+D*.006,s,D,n,G['gw'],[(0,.0085,.0060),(.06,.0125,.0070),(.13,.0085,.0060),(.40,.0095,.0070),(.47,.0150,.0098),(.53,.0150,.0098),(.60,.0095,.0070),(.87,.0085,.0060),(.94,.0125,.0070),(1,.0085,.0060)]); out.append(piece('guard',V,K,W1(V),steel,dens=1.2))
    L=G['grip']; pr=[(0,.0092),(.10,.0098),(.45,.0108),(.80,.0094),(1,.0098)]; gg=np.linspace(0,1,15); rr=np.interp(gg,[p for p,_ in pr],[r for _,r in pr]); th=np.linspace(0,2*np.pi,15); R=[o+D*(.014+q*L)+np.outer(np.cos(th)*r_,s)+np.outer(np.sin(th)*r_*.86,n) for q,r_ in zip(gg,rr)]; V,K=rings(R); K=outward(V,K,o+D*(.014+L/2)); U=np.column_stack([np.tile(th,15),np.repeat(gg*L,15),np.zeros(225)]); out.append(piece('swordgrip',V,K,W1(V),wrapped(),U,1.1))
    p=o+D*(.014+L); v,f=lathe(p,D,s,[(-.002,.55),(.000,.95),(.004,1.),(.007,.80),(.009,.95),(.014,1.30),(.022,1.38),(.028,1.10),(.032,.55),(.033,.02)],.0110,.0100,20,2.); out.append(piece('pommel',v,f,W1(v),steel,dens=1.2)); v,f=lathe(o+D*.0135,D,s,[(-.001,1.),(0,1.2),(.003,1.2),(.004,1.)],.0100,.0088,18,2.); out.append(piece('ferrule',v,f,W1(v),steel,dens=1.2))
    # two leather loops on the back hold it
    for y,hw in((G['guard']-.055,.0150),(G['guard']-.235,.0130)):
        q=at(y); a_,b_=G['w']/2+.0040,G['t']/2+.0024; th=np.linspace(0,2*np.pi,41); cc,ss=np.cos(th),np.sin(th); e=2/6.; ring=np.column_stack([np.sign(cc)*np.abs(cc)**e*a_,np.sign(ss)*np.abs(ss)**e*b_]); rows=[q+np.outer(ring[:,0]*k1,s)+np.outer(ring[:,1]*k2,n)+D*dy for dy,k1,k2 in((-hw,.96,.80),(-hw,1.,1.),(-hw*.9,1.02,1.12),(hw*.9,1.02,1.12),(hw,1.,1.),(hw,.96,.80))]; V,K=rings(rows); K=outward(V,K,q); U=np.column_stack([np.tile(th/(2*np.pi),6),np.repeat(np.linspace(0,1,6),41),np.full(len(V),.16)]); out.append(piece('loop',V,K,W1(V),hide(edge=.11),U,1.05))
        for sg in(1,-1): v,f=dome(q+s*(sg*a_*.62)+n*(b_+.0010),n,.0032); out.append(piece('rivet',v,f,W1(v),steel,dens=1.5))
    print('   sword: from',np.round(o+D*(L+.045),3),'to',np.round(o-D*G['blade'],3),'lean',round(k,3),'triangles',sum(len(p['F']) for p in out)); return out
