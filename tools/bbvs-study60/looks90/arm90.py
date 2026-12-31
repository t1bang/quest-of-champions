from wear90 import *
from parts import B as FK
import cfg77,rig75
from bod77 import fighter as f77
def fig(k): return f77(k) if k in cfg77.WHO else rig75.fighter(k)
def body(name): k,o=FK[name]; return k,pickle.load(open(o+k+'_fin.pkl','rb')),fig(k)
def axis(r,s):
    w=np.array(r['bind']['Hand'+s][0],float); e=np.array(r['bind']['Fore'+s][0],float); a=nz(w-e); return w,e,a
def prof(X,w,a,t,wd=.004,q=(10,50,90)):
    v=X-w; h=v@a; R=np.linalg.norm(v-h[:,None]*a,axis=1); m=np.abs(h-t)<wd; return np.percentile(R[m],q) if m.sum()>5 else [np.nan]*len(q)
if __name__=='__main__':
    h,o,B=master(); np.set_printoptions(precision=1,suppress=True,linewidth=200); TT=np.arange(-.18,.05,.02); print('t cm',(TT*100).round())
    for n in FK:
        k,d,r=body(n); P={p['name']:p for p in d['parts']}
        for s in 'R':
            w,e,a=axis(r,s); print(n,s,'fore length',round(np.linalg.norm(w-e)*100,1),'palm',round(float(np.linalg.norm(np.array(r['bind']['Middle'+s][0])-w))*100,1),'height',round(float(max(p['G'][:,1].max() for p in d['parts'])),2))
            arm=[P[q] for q in('body','skin','vest','top') if q in P]; X=np.vstack([p['G'][(p['W'][:,[IX['Fore0'+s],IX['Fore1'+s],IX['Hand'+s]]].sum(1)>.4)] for p in arm]); print('   arm ',np.array([prof(X,w,a,t)[1]*100 for t in TT]),' lo',np.array([prof(X,w,a,t)[0]*100 for t in TT]))
            H=P['hand'+s]['G']; print('   hand',np.array([prof(H,w,a,t)[1]*100 for t in TT]))
            for q in P.values():
                if q['name'][-1]==s and not q['name'].startswith(('hand','hem')): v=q['G']-w; t=v@a; R=np.linalg.norm(v-t[:,None]*a,axis=1); print('     ',q['name'],'t %.1f..%.1f r %.1f..%.1f'%(t.min()*100,t.max()*100,R.min()*100,R.max()*100))
