from parts import *; import cv2
from bake75 import texels
def biggest(have,ar=None,st=8):
    """largest free rectangle in the sheet"""
    q=cv2.dilate(have.astype(np.uint8),np.ones((9,9),np.uint8)); h=np.zeros(q.shape[1],int); best=(0,0,0,0,0)
    for y in range(q.shape[0]):
        h=np.where(q[y]>0,0,h+1)
        if y%st: continue
        stack=[]
        for x in range(0,q.shape[1]+1,4):
            c=h[x:x+4].min() if x<q.shape[1] else 0; s=x
            while stack and stack[-1][1]>=c:
                sx,sh=stack.pop(); w=x-sx; a=sh*w
                if a>best[0] and min(sh,w)>200: best=(a,y-sh+1,sx,sh,w)
                s=sx
            stack.append((s,c))
    return best
if __name__=='__main__':
    for n,(k,o) in B.items():
        d=pickle.load(open(o+k+'_fin.pkl','rb')); T=2048; have=np.zeros((T,T),bool); hh=np.zeros((T,T),bool); ar=0
        for p in d['parts']:
            yy,xx,t,w=texels(p['uv'],p['F'],T); (hh if p['name'].startswith('hand') else have)[yy,xx]=True
            if p['name'].startswith('hand'): G=p['G'][p['F']]; ar+=np.linalg.norm(np.cross(G[:,1]-G[:,0],G[:,2]-G[:,0]),axis=1).sum()/2
        r=[]; m=have.copy()
        for _ in range(4): b=biggest(m); r.append(b[3:]); m[b[1]:b[1]+b[3],b[2]:b[2]+b[4]]=True
        print(n.ljust(9),'hands',round(hh.mean()*100,1),'% of the sheet,',round(float(np.sqrt(hh.sum()/ar)/1000),2),'texels a mm. free rooms',r)
