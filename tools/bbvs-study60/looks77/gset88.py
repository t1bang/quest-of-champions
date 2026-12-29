# gset88.py h.. : the head pictures once more, as the hair pieces read them: only the hair on the skull counts as hair
import sys; sys.path[:0]=['/home/claude/n3/m4','/home/claude/n2/look','/home/claude/n2/py']
from cfg77 import *
import cv2,json,hconf
from flat88 import cls
from cut77 import paintid
V4=('front','left','back','right')
def hairtop(h,v,c):
    S=c.shape[0]; H=hconf.H[h]; b0,b1,t0,t1=H['ear']; r,x=np.arange(S)[:,None],np.arange(S)[None]; x=x if v!='right' else S-1-x; m=c==5
    if h in('ikeh','louh'):
        if v in('left','right'): m=m&~((x>b1-26)&(r>t0+34))
        elif v=='front': m=m&(r<t0+30)
        else: m=m&(np.abs(x-S/2)<.40*S)&(r<t1+110)
    q=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); n,l,s,_=cv2.connectedComponentsWithStats(q); m=m&(cv2.dilate((l==1+s[1:,4].argmax()).astype(np.uint8),np.ones((9,9),np.uint8))>0)
    if h!='jorh':      # one closed shape: no scalp holes
        m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))>0; m&=c>=0
    return m
def run(h):
    for v in V4:
        c=cls(cv2.imread(f'{RF}{h}wI_{v}.png',-1)); m=hairtop(h,v,c); c=np.where(m,5,np.where((c==5)|(c==6),0,c)); cv2.imwrite(f'{RF}{h}gI_{v}.png',paintid(c)); n=[]
        for p in('','N','A'): cv2.imwrite(f'{RF}{h}g{p}_{v}.png',cv2.imread(f'{RF}{h}w{p}_{v}.png',-1))
        r=np.where(m.any(1))[0]; print(h,v,'hair rows',r.min(),r.max(),int(m.sum()))
    json.dump(dict(S=1056,by=1056),open(f'{O}{h}g.json','w'))
if __name__=='__main__': [run(h) for h in sys.argv[1:]]
