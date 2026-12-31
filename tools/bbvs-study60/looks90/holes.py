# holes.py folder names.. : where can one look into a fighter? pixels that show the back of a face, by body part, in many poses and from many sides
from pits import *
def views(h,o,name,label,S=420,ring=8,ups=(-.25,.15,.6),dist=2.6,fov=40):
    """returns for every view: (ids of faces shown, back or not, camera)"""
    dq,p=posedq(name,label,h); M=np.array(p['m'],float).reshape(4,4).T; R=M[:3,:3]; X=[];F=[];n=0;part=[]
    for k,s in enumerate(o): x,_=bend(s['X'],s['j'],s['w'],dq); X.append(x@R.T+M[:3,3]); F.append(s['F']+n); n+=len(x); part.append(np.full(len(s['F']),k))
    X=np.vstack(X); F=np.vstack(F); j=np.vstack([s['j'] for s in o]); w=np.vstack([s['w'] for s in o]); sl=j[np.arange(len(j)),w.argmax(1)][F[:,0]]; fn=nz(np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]])); c=(X.min(0)+X.max(0))/2; out=[]
    for u in ups:
        for a in range(ring):
            y=2*np.pi*a/ring; d=nz(np.array([np.sin(y),u,np.cos(y)])); eye=c+d*dist; z=d; x=nz(np.cross([0,1.,0],z)); yv=np.cross(z,x); f=S/2/np.tan(np.radians(fov)/2); E=X-eye; dp=-(E@z); P=np.column_stack([S/2+f*(E@x)/dp,S/2-f*(E@yv)/dp,1/dp]); zz,ii=raster(P,F,S,S); back=np.zeros((S,S),bool); k=ii>=0; back[k]=((eye-X[F[ii[k],0]])*fn[ii[k]]).sum(1)<0; out.append((ii,back,eye,c))
    return out,sl,X,F,fn,dq,p
LB=['body 0','guard 14','fly 16','j 6','signature 24','down 70']
if __name__=='__main__':
    f=sys.argv[1]
    for n in sys.argv[2:]:
        h,o=load(f,n); tot={}; 
        for lb in LB:
            v,sl,X,F,fn,dq,p=views(h,o,n,lb)
            for ii,b,_,_ in v:
                g=ii[b]; q=np.bincount(sl[g],minlength=len(SLOT))
                for a in np.flatnonzero(q): tot[SLOT[a]]=tot.get(SLOT[a],0)+int(q[a])
        s=sorted(tot.items(),key=lambda t:-t[1]); print(n,sum(tot.values()),' '.join(f'{a}:{b}' for a,b in s[:14]),flush=True)
