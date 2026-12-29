from pathlib import Path
import sys,json
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from model import *
out=here.parents[2]/'out/blender'
bpy.ops.wm.open_mainfile(filepath=str(out/'whatif-ville/Villes.blend'),load_ui=False,use_scripts=False)
bpy.context.preferences.filepaths.save_version=0
first=bpy.context.scene
studio=bpy.data.scenes.new('Atelier')
bpy.context.window.scene=studio
pairs=[attach('Passant %d'%i,studio.collection,i,lite=True) for i in range(1,8)]
r=pairs[0][0]
acts=[action(r,'Passants • '+kind,kind) for kind in ['Repos','Marche']]
for scene in list(bpy.data.scenes):
    if scene==studio:continue
    people=[ob for ob in scene.objects if ob.get('city_type')=='person']
    for old in people:
        p=json.loads(old['city_props']);i=int(p['preset'])
        rr,oo=pairs[i]
        rig=rr.copy();rig.data=rr.data.copy();rig.animation_data_clear()
        col=old.users_collection[0]
        col.objects.link(rig)
        rig.location=old.location;rig.rotation_euler.z=old.rotation_euler.z+pi
        for key in ['city_id','city_type','city_props']:rig[key]=old[key]
        ob=oo.copy();col.objects.link(ob);ob.parent=rig;ob.modifiers[0].object=rig
        name=old.name;bpy.data.objects.remove(old,do_unlink=True)
        rig.name=name;ob.name=name+' • Peau'
        track=rig.animation_data_create().nla_tracks.new()
        shift=round(p.get('phase',0)*30/(2*pi))
        strip=track.strips.new('Cycle',1-shift,acts[int(p['pose']=='marche')]);strip.repeat=12
    scene.frame_start=1;scene.frame_end=300;scene.render.fps=30
    print(scene.name,len(people),flush=True)
bpy.context.window.scene=first
for pair in pairs:
    for ob in reversed(pair):bpy.data.objects.remove(ob,do_unlink=True)
bpy.data.scenes.remove(studio)
bpy.data.texts.new('Animations').write('Chaque passant a son propre squelette. Les actions Repos et Marche sont répétées sur place dans le NLA avec le déphasage du plan original. Couper la piste pour poser manuellement. Alt Z affiche les os dans le corps.')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'acteurs/Villes-articulees.blend'),compress=True)
