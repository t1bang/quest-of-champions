import sys; from warp import *; sys.path[:0]=['/home/claude/x100/py']; from cast100 import CAST; from PIL import ImageDraw
L=[]
for n in sys.argv[2:]:
    o,q,nr,p=warp(n,'female' if CAST[n]['make']['sex']=='female' else 'male'); o=np.rot90(o,-1); im=Image.fromarray((o*255).astype(np.uint8)); H=im.height; W_=im.width; im=im.crop((0,0,W_//2+40,int(H*.62))); k=1.05; im=im.resize((int(im.width*k),int(im.height*k))); d=ImageDraw.Draw(im)
    for i in range(0,11): x=i*.05*W_*k; d.line([(x,0),(x,im.height)],fill=(0,255,255),width=1); d.text((x+2,2),f'{i*.05:.2f}',fill='white')
    for j in range(0,13): y=j*.05*H*k; d.line([(0,y),(im.width,y)],fill=(0,255,255),width=1); d.text((2,y+1),f'{j*.05:.2f}',fill='white')
    L.append(im)
T=Image.new('RGB',(sum(i.width for i in L),L[0].height)); x=0
for im in L: T.paste(im,(x,0)); x+=im.width
T.save(sys.argv[1],quality=90); print(T.size)
