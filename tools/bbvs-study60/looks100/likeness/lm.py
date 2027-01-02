import os,sys,glob,warnings; os.environ['GLOG_minloglevel']='3'; sys.path.insert(0,'/home/claude/fm/lib')
import numpy as np, mediapipe as mp, cv2
from PIL import Image
from mediapipe.tasks.python import vision
from mediapipe.tasks import python as tp
def lander(conf=.1):
    o=vision.FaceLandmarkerOptions(base_options=tp.BaseOptions(model_asset_path='/home/claude/fm/face_landmarker.task'),output_face_blendshapes=True,output_facial_transformation_matrixes=True,num_faces=1,min_face_detection_confidence=conf,min_face_presence_confidence=conf); return vision.FaceLandmarker.create_from_options(o)
def find(L,im,tries=((1,0),(1.5,0),(.7,0))):
    """landmarks in pixels (x right, y down, z towards the viewer negative), head matrix, expression. tries several crops when the face is not seen at once"""
    H,W=im.shape[:2]
    for s,_ in tries:
        g=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC) if s!=1 else im
        r=L.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(g)))
        if r.face_landmarks:
            p=np.array([[q.x*W,q.y*H,q.z*W] for q in r.face_landmarks[0]]); return p,np.array(r.facial_transformation_matrixes[0]),{c.category_name:c.score for c in r.face_blendshapes[0]}
    return None
