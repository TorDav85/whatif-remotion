from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
import gravity as g
import bpy
import numpy as np
s=g.s
names=['Marc','Momo','Caméra','Café','Portable','Tartine','Momo Air • Série zéro']
def state(scene):
    values=[scene.view_settings.exposure,scene.camera.data.dof.focus_distance]
    for name in names:
        o=scene.objects[name]
        values.extend(np.array(o.matrix_world).flatten())
        if o.type=='ARMATURE':
            for b in o.pose.bones:values.extend(np.array(b.matrix).flatten())
    return np.array(values)
refs={}
for f in [0,56,70,111,225,249,318,391,434,491,550,604,670,744,819,925,1034,1091,1214,1261,1304,1386,1439]:
    g.stamp(f)
    refs[f]=state(s)
bpy.ops.wm.open_mainfile(filepath=str(g.OUT/'Gravite.blend'),load_ui=False,use_scripts=False)
scene=bpy.context.scene
assert scene.frame_end==1440 and scene.render.fps==24 and not bpy.data.libraries
errors=[]
for f,v in refs.items():
    scene.frame_set(f+1)
    diff=np.abs(state(scene)-v)
    if diff.max()>.0002:errors.append((f,round(float(diff.max()),4),int(diff.argmax())))
print('Écarts',errors)
assert not errors
print(len(refs),'poses et cadrages vérifiés après réouverture')

