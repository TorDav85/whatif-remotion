"""Version studio du Permis de pain. Conserver la cadence de la scène d'origine."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from studio import *
out=ROOT/'out/blender/brainrot'
s=original(720,6)
s.render.fps=15
s.camera.data.dof.aperture_fstop=4.5
s.world.color=(.31,.41,.6)
# Régler la netteté sur le sujet des plans très rapprochés.
for f in range(1,901):
    s.frame_set(f)
    t=(f-1)/15
    p=s.camera.location
    is_space=38<=t<47
    z=21.1 if is_space else 1.27
    if 4.6<=t<7 or 18.5<=t<21:z=.23
    if 14.5<=t<18.5:z=1.28
    if t<2 or 9.5<=t<12 or 21<=t<23.5 or 47<=t<50:z=1.43
    if 23.5<=t<25.5:z=1.61
    if 28<=t<32 or 35<=t<38:z=1.17
    if t>=57.6:z=.91
    offset=.09
    if 50<=t<53:offset=.367
    if 55.5<=t<57.6:offset=.69
    if t>=57.6:offset=.9
    if is_space and t>46:offset=.48
    distance=(p.y**2+(p.z-z)**2)**.5
    s.camera.data.dof.focus_distance=max(.40,distance-offset)
    s.camera.data.dof.keyframe_insert(data_path='focus_distance',frame=f)
    s.view_settings.exposure=-.08 if not is_space else -.39
    s.view_settings.keyframe_insert(data_path='exposure',frame=f)
for o in s.objects:
    if o.type=='MESH' and o.name=='Espace':
        for m in o.data.materials:
            bs=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
            if bs:
                bs.inputs['Emission Color'].default_value=m.diffuse_color
                bs.inputs['Emission Strength'].default_value=1.2
s.frame_set(111)
s.render.filepath='//rendu-pain/'
bpy.data.texts.new('Studio').write('Le permis de pain • 15 i/s • images 1 à 900. Éclairage studio, matériaux, ombres physiques, profondeur de champ. Monter ensuite les dialogues de la V1 et son Mix.wav sur le rendu.')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Permis-de-pain-Studio.blend'),compress=True)
for f in [51,110,438,597,788]:
    s.frame_set(f)
    render(s,ROOT/f'.cache/pain2/tests/pain{f}.png')

