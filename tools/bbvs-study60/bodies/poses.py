# poses.py : key poses for cloth, built on a fighter's own stance
import numpy as np
from rig import fk,rot
from base import nrm
def frame(d,f):
    y=-nrm(d); f=f-(f@d)*d/(d@d); z=-nrm(f); return np.stack([np.cross(y,z),y,z],1)
def rx(a): return rot(np.array([1.,0,0]),np.radians(a))
def ry(a): return rot(np.array([0,1.,0]),np.radians(a))
def rz(a): return rot(np.array([0,0,1.]),np.radians(a))
# x is the outward direction for that side, y up, z forward (chest frame); (upper arm dir, elbow degrees, bend direction)
ARM=[((-.10,-.04,.99),14,(-.35,.9,0)),((.18,.95,.22),28,(-.55,-.1,.55)),((.17,-.97,.06),26,(-.15,0,1)),((.93,-.10,-.30),78,(-.1,.25,1)),((-.52,-.02,.85),78,(-1,.35,-.2)),((.78,.45,.30),105,(-.5,.85,.2))]
# (thigh dir, knee degrees) in the pelvis frame, x outward
LEG=[((.07,-1,.01),4),((.14,-.12,.97),100),((.08,.14,.98),8),((.86,-.06,.48),28),((.14,-.90,-.42),38),((.46,-.28,.84),125)]
SPINE=[('twist',38),('twist',-38),('bend',42),('bend',-26),('side',24),('side',-24)]
def key(p,J,k,b):
    """stance p with arms, legs and spine moved to key k (0 based)"""
    G=fk(p,J); C0=G['Pelvis'][:3,:3].copy()
    kind,a=SPINE[k]; ax={'twist':ry,'bend':rx,'side':rz}[kind]; par=G['_p']; Q={n:np.linalg.inv(G[par[n]][:3,:3])@G[n][:3,:3] if par[n] in G else G[n][:3,:3] for n in G if n!='_p'}
    for n,w in(('Lumbar',.30),('Thorax',.35),('Chest',.35)): Q[n]=ax(a*w)
    Q['Neck']=ax(-a*.3); Q['Head']=ax(-a*.4)
    for s,x in(('R',-1.),('L',1.)):
        m=np.array([x,1,1]); d,th,f=ARM[k]; d=nrm(np.array(d)*m); f=np.array(f)*m; Q['Clavicle'+s]=rz(x*np.clip(d[1]*14,-4,14))@ry(-x*np.clip(d[2]*12,-6,12)); S=frame(d,f); Q['Shoulder'+s]=Q['Clavicle'+s].T@S; Q['Forearm'+s]=rx(th); F=S@rx(th); Hc=F@b.bind['Fore'+s][1].T@b.bind['Hand'+s][1]; Q['Hand'+s]=F.T@Hc
        if 'Twist'+s in Q: Q['Twist'+s]=np.eye(3)
        d,kn=LEG[k]; d=nrm(np.array(d)*m); fw=np.array([.25*x,.0,1.]) if abs(d[2])<.9 else np.array([.1*x,1.,0]); fw=nrm(fw-(fw@d)*d); y=-d; z=fw; T=np.stack([np.cross(y,z),y,z],1); Q['Thigh'+s]=T; Q['Shin'+s]=rx(kn); Q['Ankle'+s]=rx(-8); Q['Toe'+s]=np.eye(3)
    out={}
    def go(n):
        if n in out: return out[n]
        pn=par[n]; pos=(np.linalg.inv(G[pn])@G[n])[:3,3] if pn in G and pn!='_p' else np.array([0,1.02,0]); M=np.eye(4); M[:3,:3]=Q[n] if n!='Pelvis' else np.eye(3); M[:3,3]=pos
        if pn in G: M=go(pn)@M
        out[n]=M; return M
    for n in Q: go(n)
    out['_p']=par; return out
def features(G,b):
    """arm: direction in chest frame + elbow; leg: direction in pelvis frame + knee; spine: twist, bend, side"""
    o={}; C=G['Chest'][:3,:3]; P=G['Pelvis'][:3,:3]
    for s in 'RL':
        S,F=G['Shoulder'+s],G['Forearm'+s]; T,K=G['Thigh'+s],G['Shin'+s]; a=lambda A,B:np.degrees(np.arccos(np.clip(A[:3,1]@B[:3,1],-1,1)))
        o['arm'+s]=[*(-C.T@S[:3,1]),a(S,F)]; o['leg'+s]=[*(-P.T@T[:3,1]),a(T,K)]
    return o
