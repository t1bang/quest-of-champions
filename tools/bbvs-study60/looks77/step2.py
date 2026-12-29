# step2.py k [head|body|shot]... : paint head and body, look at them
import sys; sys.path.insert(0,'/home/claude/n2/py'); import lock77; lock77.take('bake','nrm'); from make77 import *
k=sys.argv[1]; w=sys.argv[2:] or ['head','body','shot']; T=int(os.environ.get('T','2048')); B=None
if 'head' in w or 'body' in w: t0=time.time(); B,pl,h,d=body(k); print('body built',round(time.time()-t0,1),'s')
if 'head' in w and 'body' not in w:      # the head needs only the neck of the body
    import gc; B.Vw=B.full=B.occ=None; B.L=[]; gc.collect()
if 'head' in w: t0=time.time(); r=headbake(k,B,pl,d,T); pickle.dump(B.ring,open(f'/tmp/m76/ring_{k}.pkl','wb')); print('head painted',round(time.time()-t0,1),'s')
elif 'body' in w: B.ring=pickle.load(open(f'/tmp/m76/ring_{k}.pkl','rb'))
if 'body' in w: t0=time.time(); r2=bodybake(k,B,pl,T); print('body painted',round(time.time()-t0,1),'s')
if 'shot' in w: shot(k,f'/tmp/m76/sh_{k}.jpg'); print('look at',f'/tmp/m76/sh_{k}.jpg')

import resource; print('peak memory',resource.getrusage(resource.RUSAGE_SELF).ru_maxrss//1024,'MB')
