# surf88.py [keys] : surface maps of the new five from their fine pictures, one figure after the other
import json,subprocess,sys
RF='/home/claude/n1/ref/'; P='/home/claude/n2/pic/'; N=('front','left','back','right')
def jobs(k):
    if k.endswith('h'): return [dict(im=f'{RF}{k}X_{v}.png',out=f'{RF}{k}XN_{v}.png',long=896,plong=832,parts=[[.18,.22,.82,.80]] if v!='back' else []) for v in N]
    o=[]
    for v in N: x=(.27,.73) if v in('front','back') else (.375,.625); o.append(dict(im=f'{RF}{k}X_{v}.png',out=f'{RF}{k}XN_{v}.png',whole=False,plong=768,parts=[[x[0],a,x[1],b] for a,b in((.06,.40),(.34,.70),(.64,.98))]))
    return o
for k in sys.argv[1:]: json.dump(jobs(k),open(f'{P}n8_{k}.json','w')); subprocess.run([sys.executable,'/home/claude/n3/m4/nrmset8.py',f'{P}n8_{k}.json'],check=True); print('done',k,flush=True)
