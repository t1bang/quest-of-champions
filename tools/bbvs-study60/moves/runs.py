import numpy as np,sys
from bake76 import load
for n in 'og_standard_run og_fast_run og_sprint og_slow_run og_run_backward og_walk_backward og_strut_walk og_swagger_walk og_brutal_walk og_orc_idle og_dwarf_idle og_ninja_idle og_fight_idle og_getting_up og_falling_back_death og_knocked_down og_knocked_out og_jump og_dive_roll og_running_slide og_hard_landing og_taunt og_flexing_muscles og_roar og_victory og_blocking og_hurricane_kick og_elbow_punch og_flying_kick og_jump_attack og_drop_kick'.split():
    I,P,W,P0,W0=load(n); h=(P[:,I['LeftUpLeg']]+P[:,I['RightUpLeg']])/2; T=len(P); d=h[-1]-h[0]; path=np.hypot(*np.diff(h[:,[0,2]],axis=0).T).sum()
    f=P[:,I['LeftFoot'],1]; f=f-f.mean(); 
    # cycle: the shift after which the pose repeats
    X=np.concatenate([P[:,I[k]]-h for k in ('LeftFoot','RightFoot','LeftHand','RightHand','Head')],1); best=None
    for s in range(20,min(T-4,140)): e=np.abs(X[s:]-X[:-s]).mean(); best=min(best or (9,0),(e,s))
    z=W[0,I['Hips']]@W0[I['Hips']].T@np.array([0,0,1.]); print(f"{n:24s} {T:4d} frames  hips move {np.round(d,2)}  speed {path/T*60:.2f} m/s  repeats every {best[1]} (err {best[0]*100:.1f} cm)  faces {np.round(np.degrees(np.arctan2(z[0],z[2])))}  hip height {h[:,1].min()-P[:,:,1].min():.2f}-{h[:,1].max()-P[:,:,1].min():.2f}")
