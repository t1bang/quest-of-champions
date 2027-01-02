# hero1.py : makes a fighter in the Crayon editor and saves him at two detail levels
import os,sys,time,json; sys.path.insert(0,'/home/claude/x100/py'); from cr import *
OUT='/home/claude/x100/hero/'; os.makedirs(OUT,exist_ok=True)
ZERO=['Jaw_Width','Brow_Height','Brow_Angle','Brow_Ridge','Eyes_Open','Eyes_Tilt','Eyes_Spacing','Chin_Width','Chin_Projection','Chin_Height','Cheek_Bones','Cheek_Volume','Face_Fat','Nose_Width','Nose_Nostrils','Nose_Length','Nose_Bridge','Lips_Upper','Lips_Lower','Mouth_Width','Head_Square','Head_Round','Head_Width','Forehead_Height','Forehead_Slope','Eyes_Size','Neck_Thickness','Shape_Shoulders','Shape_Chest','Shape_Back','Arms_Muscle','Legs_Muscle','Shape_VTaper','Heritage_African','Heritage_Asian','Heritage_Caucasian','Body_Muscle','Age_Plus','Jaw_Drop']
BROW=dict(brow_thick=1,brow_dense=1,brow_tilt=.75,brow_gap=-.35,brow_up=-.35,brow_color='#0b0808',lid_line=.5,lid_line_lower=.25,under_eye=.3,contour=.45)
HERO={
 'jbooth':dict(make=dict(sex='male',wear=dict(top=dict(k='shirt',col='#64121f',fit=-45,sleeves=-8,length=-12),bottom=dict(k='jeans',col='#223961'),shoes=dict(k='hightop',col='#17171a',col2='#0c0c0e')),
   body=dict(Heritage_African=.75,Body_Muscle=1,Arms_Muscle=.6,Legs_Muscle=.9,Shape_Shoulders=.35,Shape_Chest=.5,Shape_Back=.4,Jaw_Width=.5,Chin_Width=.35,Chin_Projection=.2,Nose_Width=.25,Brow_Ridge=.15,Forehead_Height=-.55,Eyes_Size=.3,Eyes_Open=.1,Cheek_Bones=.4,Neck_Thickness=.35,Shape_VTaper=.4),beard='full',hair=dict(style='short',col='#0d0b0b',all=dict(len=10,vol=35,curl=100))),
   look=dict(tone='brown',hair='short',hairCol='black',beard='full',eye='darkbrown'),paint=dict(**BROW,hairline_up=-.75,hairline_round=-.35,hairline_soft=0,skin='#8c5433')),
}
if __name__=='__main__':
    e=Ed(1200,900); e.do('button:no-thanks')
    for n in [a for a in sys.argv[1:] if a[0]!='-']:
        h=json.loads(json.dumps(HERO[n])); h['make']['body']={**{z:0 for z in ZERO},**h['make']['body']}; r=e.js("async h=>{const a=await CrayonMake.apply({reset:true,...h.make});await builder.ready();const b=await CrayonSculpt.apply({look:h.look,paint:h.paint||{}});await builder.ready();let c=null;if(h.make.hair){c=await CrayonMake.apply({hair:h.make.hair});await builder.ready()}return JSON.stringify([a.notes,b.notes,c&&c.notes])}",h); print(n,r)
        e.do('shoes:'+h['make']['wear']['shoes']['k']); e.js("async h=>{await CrayonMake.apply({wear:h.make.wear});await builder.ready()}",h)
        e.pic(OUT+n+'_face.jpg',['face']); e.pic(OUT+n+'_body.jpg',['front','quarter','side'])
        if '--look' not in sys.argv:
            e.do('button:export'); time.sleep(.6)
            for lod in (1,2):
                e.do(f'button:detail.lod-{lod}'); time.sleep(.5)
                with e.pg.expect_download(timeout=300000) as d: e.do('button:download-whole-character')
                d.value.save_as(f'{OUT}{n}_lod{lod}.glb'); print(lod,os.path.getsize(f'{OUT}{n}_lod{lod}.glb')//1024,'KB',flush=True)
            e.do('button:back')
    print([x for x in e.log if 'ERR' in x][:3]); e.close()
