from pathlib import Path
import math,sys,time,json
import bpy
from mathutils import Vector
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path.insert(0,str(HERE.parent/'actors'))
from model import *
def light(c,name,pos,target,power,size,color):
    d=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,d);c.objects.link(o)
    d.energy=power;d.shape='DISK';d.size=size;d.color=color
    o.location=pos;o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    return o
def setup(s,w=720,samples=6):
    s.render.engine='CYCLES'
    s.cycles.samples=samples;s.cycles.max_bounces=3;s.cycles.diffuse_bounces=1;s.cycles.glossy_bounces=1
    s.cycles.use_denoising=True;s.cycles.use_adaptive_sampling=False
    s.cycles.sample_clamp_indirect=3
    s.render.use_persistent_data=True
    s.render.resolution_x=w;s.render.resolution_y=w*16//9;s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
    s.render.image_settings.compression=11
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    s.view_settings.exposure=.28
    s.render.threads_mode='FIXED';s.render.threads=10
    s.render.fps=24
    if not s.world:s.world=bpy.data.worlds.new('Azur')
    s.world.color=(.32,.42,.64)
    s.camera.data.dof.use_dof=True
    s.camera.data.dof.aperture_fstop=3.2
    s.camera.data.dof.aperture_blades=7
    bpy.context.preferences.filepaths.save_version=0
def rig(c,z=0):
    light(c,'Miel',(-3.2,-3.6,4.7+z),(0,0,1.05+z),490,3,(1,.79,.60))
    light(c,'Azur',(3.7,-2.1,2.4+z),(0,0,1.16+z),200,3.8,(.56,.81,1))
    light(c,'Liseré',(1.3,1.7,3.5+z),(0,0,1.2+z),520,1.9,(1,.64,.31))
def render(s,p):
    start=time.perf_counter()
    s.render.filepath=str(p)
    bpy.ops.render.render(write_still=True)
    print('FRAME',p.name,'%.3f'%(time.perf_counter()-start),flush=True)
def original(w,samples):
    bpy.ops.wm.open_mainfile(filepath=str(ROOT/'out/blender/acteurs/Permis-de-pain.blend'),load_ui=False,use_scripts=False)
    s=bpy.context.scene;setup(s,w,samples)
    rig(s.collection);rig(s.collection,20)
    for o in s.objects:
        if o.name.startswith('Ombre'):o.hide_render=True
    return s
if __name__=='__main__':
    s=original(720,6)
    for f in [51,54,213]:
        s.frame_set(f);s.camera.data.dof.focus_distance=-s.camera.location.y
        render(s,ROOT/f'.cache/pain2/tests/base{f}.png')

