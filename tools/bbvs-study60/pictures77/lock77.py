# two steps need most of the memory: they take turns
import os,time,atexit,sys
D='/tmp/m76/'
def alive(f):
    try: p=int(open(f).read()); os.kill(p,0); return p
    except Exception: return 0
def take(me,other,log=True):
    a,b=D+me+'.lock',D+other+'.lock'; t=time.time()
    while True:
        while alive(b) and alive(b)!=os.getpid(): time.sleep(1.5)
        open(a,'w').write(str(os.getpid())); time.sleep(.4)
        if not alive(b) or alive(b)==os.getpid() or me=='nrm': break
        os.remove(a); time.sleep(2)
    atexit.register(lambda:os.path.exists(a) and os.remove(a))
    if log and time.time()-t>3: print('waited',round(time.time()-t),'s for',other,flush=True)
def free(me):
    f=D+me+'.lock'
    if alive(f)==os.getpid(): os.remove(f)
