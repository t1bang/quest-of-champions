# faces2.py : what the solver found, turned into slider values for the editor (style shared by all + what makes each one his own, slightly exaggerated)
import pickle,numpy as np,sys; sys.path[:0]=['/home/claude/x100/py']
R1,mu,SL,MOOD=pickle.load(open('/home/claude/fm/solved.pkl','rb'))
STYLE={'male':dict(Jaw_Width=.45,Chin_Width=.25,Chin_Projection=.15,Brow_Ridge=.12,Brow_Angle=-.25,Brow_Height=-.35,Forehead_Height=-.45,Eyes_Size=.42,Eyes_Open=.1,Cheek_Bones=.3,Face_Fat=-.2,Nose_Length=-.18,Nose_Width=.05,Nose_Tip=.12,Nose_Projection=.1,Lips_Upper=.15,Head_Width=.05,Eyes_Spacing=.1),
 'female':dict(Jaw_Width=.0,Chin_Width=-.1,Chin_Projection=.05,Brow_Ridge=-.15,Brow_Angle=-.2,Brow_Height=-.25,Forehead_Height=-.35,Eyes_Size=.65,Eyes_Open=.15,Eyes_Tilt=.25,Cheek_Bones=.3,Face_Fat=-.2,Nose_Length=-.25,Nose_Width=-.35,Nose_Bridge=.15,Nose_Tip=.15,Lips_Upper=.3,Lips_Lower=.3,Eyes_Spacing=.1)}
TRUST=dict(Head_Width=.9,Jaw_Width=0.,Nose_Projection=.6,Chin_Projection=.7,Mouth_Height=.6,Brow_Ridge=.8,Eyes_Spacing=.8,Brow_Height=.8,Brow_Angle=.9,Forehead_Height=.5,Forehead_Slope=.4,Eyes_Height=.3)
JAW=dict(zaya=.2,jilla=.15,kelz=.35,mrchampman=.3,felixjones=.2,mills=.35,royce=.15,roro=.1,amtrak=.25,jkilla=.25,ejswavv=.25,diamond=.25,uncridikolous=.2,dna=.25,arnold=.35,jlimm=.4,beezy=.35,tufflaun=.3,skinny=.45,nate=.45)
# by hand, after looking at drawing and solution side by side
OWN=dict(omenblack=dict(Face_Fat=.95,Cheek_Volume=.5,Chin_Width=.6,Jaw_Width=.75,Head_Width=.35,Jaw_Drop=.2,Mouth_Corners=-.35),heath=dict(Face_Fat=.35,Jaw_Width=.5,Chin_Width=.4,Head_Width=.3,Brow_Ridge=.35),bigd=dict(Face_Fat=.5,Jaw_Width=.65,Chin_Width=.5,Cheek_Volume=.3),klazik=dict(Face_Fat=.35,Head_Width=.1,Jaw_Width=.5,Eyes_Spacing=.1,Nose_Width=.25),otbkb=dict(Face_Fat=.4,Jaw_Width=.55),djbryan=dict(Face_Fat=.2,Jaw_Width=.55,Chin_Width=.45),djcommando=dict(Face_Fat=.35,Jaw_Width=.6,Chin_Width=.5,Head_Width=.05),capone=dict(Face_Fat=.1,Jaw_Width=.5,Chin_Width=.5),unclu=dict(Face_Fat=.35,Jaw_Width=.55,Chin_Width=.45),bfields=dict(Face_Fat=.15,Jaw_Width=.5),rich=dict(Jaw_Width=.55,Chin_Width=.4,Head_Width=0.),jbooth=dict(Jaw_Width=.5),coache=dict(Jaw_Width=.55,Head_Width=0.),neil=dict(Jaw_Width=.55,Chin_Width=.4,Nose_Width=-.1),streetguy=dict(Jaw_Width=.6,Chin_Width=.4),malachi=dict(Jaw_Width=.4),arnold=dict(Head_Width=-.2),djbryan_=None)
OWN.pop('djbryan_')
def sliders(n,gain=1.35):
    r=R1[n]; s=dict(STYLE[r['sex']])
    for k,d in zip(SL,r['id']): s[k]=s.get(k,0)+gain*TRUST.get(k,1)*float(d)
    if r['sex']=='male': s['Jaw_Width']=JAW.get(n,.45)
    s.update(OWN.get(n,{})); return {k:round(float(np.clip(v,-.95,.95)),3) for k,v in s.items() if abs(v)>.02}
