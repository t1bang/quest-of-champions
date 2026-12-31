from pit92 import *
import pickle
def stray(h,log=True):
    """loose hairs that grow where there is no beard under them"""
    n=[p['name'] for p in h['parts']]; s=h['parts'][n.index('strands')]; k=h['parts'][n.index('skin')]; T=h['tex']['base'].shape[0]; X=k['X']; F=k['F']; yy,xx,t,bw=texels(k['uv'],F,T); q=np.arange(0,len(yy),7); f=F[t[q]]; P=(X[f]*bw[q][...,None]).sum(1); lum=h['tex']['base'][yy[q],xx[q]].astype(np.float32)@np.array([.3,.55,.15],np.float32); tr=cKDTree(P); l=atlas90.comps(s['F'],len(s['X'])); fl=l[s['F'][:,0]]; md=np.median(lum); keep=np.ones(len(s['F']),bool); out=[]
    for c in np.unique(fl):
        v=np.flatnonzero(l==c); d,i=tr.query(s['X'][v],k=1); r=v[np.argsort(d)[:max(2,len(v)//4)]]; j=tr.query_ball_point(s['X'][r].mean(0),.0042); dark=(lum[j]<.45*md).mean() if len(j) else 0
        out.append((dark,s['X'][v].mean(0)))
        if dark<.25: keep[fl==c]=False
    log and print('   loose hairs',len(out),'taken away',int(sum(o[0]<.25 for o in out)),'y of those',np.round([o[1][1] for o in out if o[0]<.25][:12],3)); s=dict(s,F=s['F'][keep]); h['parts'][n.index('strands')]=s; return h
if __name__=='__main__':
    for f in sys.argv[1:]: h=pickle.load(open(f'/home/claude/n2/old/{f}_fin.pkl','rb')); stray(h)
