# rows77.py id : where every material starts and ends in the three body pictures
import sys,cv2,numpy as np
import bcut77
from bcut77 import *
q=sys.argv[1]; Q=f'/home/claude/n2/pic/{q}_v'; NM=['skin','top','vest/glove','pants','x','hair','shoes','belt']
for n in'fsb':
    im=cv2.imread(f'{Q}{n}.png'); I=cv2.imread(f'{Q}{n}id.png'); a,M,I2,l,box=split(im,I,1); c=classes(I2,M,None); i,x,y,w,h=box[0]; print(n,'box',x,y,w,h); s=a>.5; cx=int(x+w/2)
    for cl in np.unique(c):
        if cl<0: continue
        r=np.where((c==cl).sum(1)>6)[0]
        if len(r): z=np.where(c==cl)[1]; print('   ',cl,NM[cl],'rows',r.min(),r.max(),'cols',z.min(),z.max(),'n',(c==cl).sum())
