# belt91.py : the artwork of Tone's title belt, drawn by rule: height, colour, metal and roughness of the big plate and of the side plates
import numpy as np,cv2,os
from PIL import Image,ImageDraw,ImageFont
G='/usr/share/fonts/truetype/google-fonts/ofl/'; ARCH=G+'archivoblack/ArchivoBlack-Regular.ttf'; ANT=G+'anton/Anton-Regular.ttf'
GOLD=(1.,.61,.17); DEEP=(.21,.108,.022); INK=(.010,.0095,.0105); RED=(.50,.006,.010); GEM=(.36,.002,.008)
class Art:
    def __init__(s,w,h,k=1.5): s.k=k; s.w,s.h=int(w*k),int(h*k); s.H=np.zeros((s.h,s.w),np.float32); s.C=np.tile(np.array(GOLD,np.float32),(s.h,s.w,1)); s.M=np.ones((s.h,s.w),np.float32); s.R=np.full((s.h,s.w),.24,np.float32)
    def poly(s,*P):
        im=Image.new('L',(s.w*2,s.h*2)); d=ImageDraw.Draw(im)
        for p in P: d.polygon([(x*s.k*2,y*s.k*2) for x,y in p],fill=255)
        return np.asarray(im.resize((s.w,s.h),Image.BOX),np.float32)/255.
    def ell(s,cx,cy,a,b,n=90): t=np.linspace(0,2*np.pi,n,endpoint=False); return s.poly([(cx+a*np.cos(q),cy+b*np.sin(q)) for q in t])
    def lines(s,L,w):
        im=Image.new('L',(s.w*2,s.h*2)); d=ImageDraw.Draw(im)
        for p in L: d.line([(x*s.k*2,y*s.k*2) for x,y in p],fill=255,width=int(w*s.k*2),joint='curve')
        return np.asarray(im.resize((s.w,s.h),Image.BOX),np.float32)/255.
    def up(s,m,amp,edge,base=None,round_=1.):
        """raise what is inside the mask, with a bevelled rim. base: first flatten the ground there to this height"""
        d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5)/(edge*s.k); b=np.clip(d,0,1); b=np.sqrt(np.clip(1-(1-b)**2,0,1))**round_; g=s.H if base is None else s.H*(1-m)+base*m; s.H=(g+amp*b*np.minimum(1,m*2)).astype(np.float32)
    def paint(s,m,col=None,metal=None,ro=None):
        m3=m[...,None]
        if col is not None: s.C=s.C*(1-m3)+np.array(col,np.float32)*m3
        if metal is not None: s.M=s.M*(1-m)+metal*m
        if ro is not None: s.R=s.R*(1-m)+ro*m
    def text(s,t,font,size,cx,cy,w=None,bend=0.,sp=0.):
        """letters in a line, centred. w: squeezed or stretched to this width. bend: how much the middle rises above the ends"""
        q=4; f=ImageFont.truetype(font,int(size*s.k*q)); adv=[f.getlength(c)+sp*s.k*q for c in t]; W=int(sum(adv))+8; b=f.getbbox('H'); im=Image.new('L',(W,int(size*s.k*q*1.5))); d=ImageDraw.Draw(im); x=4
        for c,a in zip(t,adv): d.text((x,0),c,font=f,fill=255); x+=a
        A=np.asarray(im,np.float32)/255.; mid=(b[1]+b[3])/2; sx=(w*s.k/(W-8)) if w else 1./q; sy=1./q; yy,xx=np.mgrid[:s.h,:s.w].astype(np.float32); u=(xx-cx*s.k); lift=bend*s.k*(1-(u/((w or W/q/s.k)*s.k/2))**2); return np.clip(cv2.remap(cv2.GaussianBlur(A,(0,0),1.2),(u/sx+W/2).astype(np.float32),((yy-cy*s.k+lift)/sy+mid).astype(np.float32),cv2.INTER_LINEAR,borderValue=0),0,1)
def scrolls(a,area,n,seed,r=(13,26),w=5.):
    """small curled leaves over an area"""
    rng=np.random.default_rng(seed); ys,xs=np.where(area>.5); L=[]; P=[]
    for _ in range(n*30):
        i=rng.integers(len(ys)); x,y=xs[i]/a.k,ys[i]/a.k; R=rng.uniform(*r)
        if all((x-p)**2+(y-q)**2>(.80*(R+o))**2 for p,q,o in P): P.append((x,y,R))
        if len(P)>=n: break
    for x,y,R in P:
        t=np.linspace(0,rng.uniform(3.2,4.6)*np.pi/1.6,40); s_=rng.choice([-1,1]); o=rng.uniform(0,6.28); q=R*(1-t/t[-1]*.86); L.append([(x+np.cos(o+s_*u)*v,y+np.sin(o+s_*u)*v) for u,v in zip(t,q)])
    return a.lines(L,w)*area
IOWA=[(-.98,-.86),(.62,-.86),(.70,-.62),(.80,-.40),(.98,-.18),(.96,.06),(.80,.22),(.84,.40),(.70,.62),(.66,.92),(.52,.72),(-.74,.70),(-.78,.40),(-.88,.10),(-.92,-.24),(-1.0,-.55)]
def main():
    a=Art(880,970); c=440.
    half=[(0,8),(26,30),(180,98),(300,168),(342,166),(362,200),(417,250),(417,322),(439,372),(439,580),(417,630),(417,736),(352,826),(322,842),(180,920),(0,966)]; P=[(c+x,y) for x,y in half]+[(c-x,y) for x,y in half[::-1]]; body=a.poly(P); a.mask=body
    d=cv2.distanceTransform((body>.5).astype(np.uint8),cv2.DIST_L2,5)/a.k; rim=np.exp(-((d-9)/6.5)**2); a.H+=(8*np.clip(d/10,0,1)+7*rim*(d<30)).astype(np.float32); field=((d>21)&(d<400)).astype(np.float32); a.H-=5*np.clip((d-19)/3,0,1)*field; a.paint(field,DEEP,1.,.42)
    # beads along the rim
    cn,_=cv2.findContours(((d>29)&(body>.5)).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); q=cn[0][:,0]/a.k; s=np.r_[0,np.cumsum(np.hypot(*np.diff(np.vstack([q,q[:1]]),axis=0).T))]; n=int(s[-1]/17); g=np.linspace(0,s[-1],n,endpoint=False); bx,by=np.interp(g,s[:-1],q[:,0]),np.interp(g,s[:-1],q[:,1]); m=np.zeros_like(a.H); yy,xx=np.mgrid[:a.h,:a.w]/a.k
    im=Image.new('L',(a.w*2,a.h*2)); dr=ImageDraw.Draw(im); r=6.4*a.k*2
    for x,y in zip(bx,by): dr.ellipse([x*a.k*2-r,y*a.k*2-r,x*a.k*2+r,y*a.k*2+r],fill=255)
    m=np.asarray(im.resize((a.w,a.h),Image.BOX),np.float32)/255.; a.up(m,9,6.); a.paint(m,GOLD,1.,.18)
    # curled leaves in the field, laurel branches at both sides
    zone=((d>40)&(body>.5)).astype(np.float32); m=scrolls(a,zone*((yy<250)|(yy>700))*(1-((yy>690)&(yy<856)&(np.abs(xx-c)<296))),110,3); a.up(m,8,3.4); a.paint(m,GOLD,1.,.20)
    for sg in(1,-1):
        for i in range(13):
            t=i/12.; y=690-t*400; x=c+sg*(338+26*np.sin(t*np.pi)-6); 
            for o in(-1,1): e=np.array([[0,0],[16,-10],[40,-13],[62,0],[40,10],[16,8]])*np.array([.82,.95]); an=np.radians(-90+o*34+sg*0); R=np.array([[np.cos(an),-np.sin(an)],[np.sin(an),np.cos(an)]]); m=a.poly([tuple(p) for p in (e*[1,o])@R.T+[x,y]]); a.up(m,9,7.,round_=1.3); a.paint(m,GOLD,1.,.20)
    # the oval in the middle: brushed, a little darker
    m=a.ell(c,488,318,196); a.H=a.H*(1-m)+3*m; rays=.5+.5*np.sin(np.arctan2(yy-488,xx-c)*90); a.paint(m,(.60,.36,.10),1.,.34); a.H+=.35*rays*m; r_=np.abs(np.hypot((xx-c)/318,(yy-488)/196)-1); m=np.clip(1-r_/.034,0,1); a.H=np.maximum(a.H,11*np.sqrt(m)); a.paint((m>.05)*1.,GOLD,1.,.18)
    # crown
    cx,cy=c+6,142; dome=a.poly([(cx-118,cy+48),(cx-134,cy-6),(cx-118,cy-44),(cx-74,cy-62),(cx,cy-52),(cx+74,cy-62),(cx+118,cy-44),(cx+134,cy-6),(cx+118,cy+48)]); a.up(dome,16,30.,base=8.); a.paint(dome,RED,0.,.42)
    arch=a.lines([[(cx+x*(1+.22*np.sin(np.pi*min(1,t*1.15)))*(1-t**2.4),cy+48-108*np.sin(t*np.pi/2)**.85) for t in np.linspace(0,1,26)] for x in(-112,-58,58,112)]+[[(cx,cy+48),(cx,cy-60)]],13.); a.up(arch,8,6.); a.paint(arch,GOLD,1.,.18)
    for x,y in((0,-76),):
        m=np.maximum(a.ell(cx+x,cy+y+14,12,12),a.poly([(cx-5,cy-128),(cx+5,cy-128),(cx+5,cy-62),(cx-5,cy-62)],[(cx-17,cy-108),(cx+17,cy-108),(cx+17,cy-98),(cx-17,cy-98)])); a.up(m,9,4.); a.paint(m,GOLD,1.,.16)
    band=a.poly([(cx-122,cy+44),(cx+122,cy+44),(cx+116,cy+92),(cx-116,cy+92)]); a.up(band,16,8.,base=9.); a.paint(band,GOLD,1.,.18)
    for i in range(7): m=a.ell(cx-96+i*32,cy+68,9,9); a.up(m,6,8.); a.paint(m,GEM if i%2==0 else (.03,.03,.034),0.,.08)
    for i in range(5): x=cx-108+i*54; m=a.poly([(x-15,cy+46),(x,cy+14),(x+15,cy+46)]); a.up(m,8,5.); a.paint(m,GOLD,1.,.18)
    # two banners with writing
    def banner(y,hh,wd,bend,t,size,tw):
        n=40; u=np.linspace(-1,1,n); top=[(c+wd*v,y-hh/2-bend*(1-v*v)) for v in u]; bot=[(c+wd*v,y+hh/2-bend*(1-v*v)) for v in u[::-1]]
        for sg in(1,-1): m=a.poly([(c+sg*(wd-26),y-hh/2+16),(c+sg*(wd+40),y-hh/2+26),(c+sg*(wd+24),y+4),(c+sg*(wd+44),y+hh/2+20),(c+sg*(wd-26),y+hh/2+12)]); a.up(m,7,5.,base=5.); a.paint(m,(.62,.36,.09),1.,.26)
        m=a.poly(top+bot); a.up(m,9,5.,base=11.); a.paint(m,GOLD,1.,.22); w=a.text(t,ARCH,size,c,y,tw,bend*.92,4); a.H-=2.6*w; a.paint(w,INK,0.,.38)
    banner(318,74,286,40,'TONE DA BOSS',50,470); banner(648,60,280,-26,'VOICE OF CHAMPIONS',36,492)
    # his name in the middle
    def gold(m,amp=14,col=GOLD): sh=np.clip(cv2.GaussianBlur(np.roll(np.roll(m,int(5*a.k),0),int(3*a.k),1),(0,0),2.),0,1); a.paint(sh*.9,(.045,.022,.004),.6,.6); a.up(m,amp,4.2,base=6.); a.paint(m,col,1. if col==GOLD else 0.,.15 if col==GOLD else .22)
    gold(a.text('TONE',ARCH,112,c-4,418,500)); gold(a.text('BO$$',ARCH,104,c-2,526,508)); m=a.text('1',ARCH,146,c+92,404,74); a.paint(np.clip(cv2.dilate(m,np.ones((9,9),np.uint8)),0,1),INK,0.,.4); a.up(m,19,4.,base=9.); a.paint(m,RED,0.,.20)
    w=a.text('DA',ARCH,40,c-66,414,74); k=cv2.dilate(w,np.ones((13,13),np.uint8)); a.paint(k,GOLD,1.,.2); a.H=np.maximum(a.H,21*k); a.paint(w,INK,0.,.35)
    bx,by=c-68,582; m=a.poly([(bx-62,by-32),(bx-10,by-9),(bx-10,by+9),(bx-62,by+32)],[(bx+62,by-32),(bx+10,by-9),(bx+10,by+9),(bx+62,by+32)]); a.up(m,17,12.,base=9.); a.paint(m,RED,0.,.36); m=a.ell(bx,by,15,17); a.up(m,24,10.,base=9.); a.paint(m,(.60,.010,.014),0.,.32)
    # the state and its king
    gold(a.text('KING OF',ANT,44,c,726,212),9); gold(a.text('IOWA',ANT,96,c,800,268),13)
    for sg in(1,-1): m=a.poly([(c+sg*222+58*x*1.,752+48*y) for x,y in IOWA]); gold(m,11)
    for x,y,r in((c-346,716,25),(c+346,716,25),(c-6,886,25),(c-372,262,13),(c+372,262,13),(c-300,214,12),(c+300,214,12),(c-352,792,12),(c+352,792,12)): m=a.ell(x,y,r*1.45,r*1.45); a.up(m,9,6.,base=8.); a.paint(m,GOLD,1.,.18); m=a.ell(x,y,r,r); a.up(m,12,r,base=12.); a.paint(m,GEM,0.,.06)
    return a
def side():
    a=Art(250,390); c=125.; cy=195.; half=[(0,8),(34,20),(60,26),(104,26),(112,40),(110,96),(98,128),(110,160),(122,195),(110,230),(98,262),(110,294),(112,350),(104,364),(60,364),(34,370),(0,382)]; body=a.poly([(c+x,y) for x,y in half]+[(c-x,y) for x,y in half[::-1]]); a.mask=body; d=cv2.distanceTransform((body>.5).astype(np.uint8),cv2.DIST_L2,5)/a.k; a.H+=(9*np.clip(d/9,0,1)+6*np.exp(-((d-7)/5)**2)).astype(np.float32); f=((d>15)).astype(np.float32); a.H-=5*np.clip((d-14)/3,0,1)*f; a.paint(f,DEEP,1.,.42); m=scrolls(a,((d>20)&(body>.5)).astype(np.float32),46,5,(9,17),4.4); a.up(m,7,3.); a.paint(m,GOLD,1.,.2)
    yy,xx=np.mgrid[:a.h,:a.w]/a.k; m=a.ell(c,cy,82,132); a.H=a.H*(1-m)+3*m; a.paint(m,(.60,.36,.10),1.,.34); r_=np.abs(np.hypot((xx-c)/82,(yy-cy)/132)-1); m=np.clip(1-r_/.07,0,1); a.H=np.maximum(a.H,12*np.sqrt(m)); a.paint((m>.05)*1.,GOLD,1.,.18)
    m=a.text('T',ARCH,128,c-16,cy-8,88); a.up(m,12,4.,base=6.); a.paint(m,INK,0.,.25); m=a.text('1',ARCH,120,c+24,cy+22,52); a.paint(cv2.dilate(m,np.ones((7,7),np.uint8)),GOLD,1.,.2); a.up(m,18,4.,base=8.); a.paint(m,RED,0.,.2)
    for x,y in((c,34),(c,356),(c-90,56),(c+90,56),(c-90,334),(c+90,334)): m=a.ell(x,y,10,10); a.up(m,11,9.,base=9.); a.paint(m,GEM,0.,.06)
    return a
if __name__=='__main__':
    import sys
    def lit(a):
        H=cv2.GaussianBlur(a.H,(0,0),.8); gy,gx=np.gradient(H*a.k); n=np.dstack([-gx,-gy,np.full_like(gx,2.2)]); n/=np.linalg.norm(n,axis=2,keepdims=True); l=np.array([-.4,-.6,.75]); l/=np.linalg.norm(l); df=np.clip((n*l).sum(2),0,1); r=2*(n*l).sum(2,keepdims=True)*n-l; sp=np.clip(r[...,2],0,1)**(2/np.maximum(.04,a.R)**1.5); e=.35+.65*np.clip(-n[...,1]*.7+n[...,2]*.5,0,1); c=a.C*(.25+.75*df)[...,None]*np.where(a.M[...,None]>.5,(.35+1.1*e[...,None]),1.)+sp[...,None]*np.where(a.M[...,None]>.5,a.C,.25)*.8; c=np.where(c<.0031308,c*12.92,1.055*np.clip(c,1e-6,1)**(1/2.4)-.055); return (np.clip(c*a.mask[...,None]+.08*(1-a.mask[...,None]),0,1)[...,::-1]*255).astype(np.uint8)
    A,B=lit(main()),lit(side()); h=A.shape[0]; o=np.full((h,A.shape[1]+B.shape[1]+20,3),20,np.uint8); o[:,:A.shape[1]]=A; o[:B.shape[0],A.shape[1]+20:]=B; cv2.imwrite('/tmp/m90/two.jpg',cv2.resize(o,None,fx=.72,fy=.72,interpolation=cv2.INTER_AREA))
