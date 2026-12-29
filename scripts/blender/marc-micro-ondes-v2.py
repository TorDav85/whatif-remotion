"""Blender 5.2. Modèle en mètres. Repère de travail glTF, façade vers +Z."""
import bpy
import math
from mathutils import Vector
from pathlib import Path
from collections import defaultdict

root=Path(__file__).resolve().parents[2]
slug='marc-micro-ondes-v2'
out=root/'out'/slug
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
pi=math.pi
batches=defaultdict(lambda:([],[]))
part='Corps'
teal='14777B'
pale='60C6BB'
cream='FFF1CE'
rim='B7D6CB'
dark='102439'
rubber='08162B'
brass='F5B250'
orange='EE532B'
liner='596E87'
def local(x,y,z):
    return (x,-z,y)
def layer(c,sections,caps=True,closed=False):
    vs,fs=batches[part,c]
    first=len(vs)
    n=len(sections[0])
    for ring in sections:
        vs.extend(local(*p) for p in ring)
    for k in range(len(sections)-1+int(closed)):
        a=first+n*k
        b=first+n*((k+1)%len(sections))
        for i in range(n):
            j=(i+1)%n
            fs.append((a+i,a+j,b+j,b+i))
    if caps:
        fs.extend([tuple(reversed(range(first,first+n))),tuple(range(len(vs)-n,len(vs)))])
def rect(x,y,z,w,h,r):
    r=min(r,h*.49,w*.49)
    points=[]
    for i,(dx,dy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for j in range(7):
            a=pi*.5*(i+j/6)
            points.append((x+dx*(w*.5-r)+math.cos(a)*r,y+dy*(h*.5-r)+math.sin(a)*r,z))
    return points
def box(c,x,y,z,w,h,d,r=.015):
    b=min(r*.6,d*.38,w*.15,h*.15)
    layer(c,[rect(x,y,z+a,w-2*s,h-2*s,r-s) for a,s in [(-d/2,b),(-d/2+b,0),(d/2-b,0),(d/2,b)]])
def frame(c,x,y,z,w,h,d,r,e):
    b=min(e*.26,d*.23,.032)
    layer(c,[rect(x,y,z+a,w-2*s,h-2*s,max(.008,r-s)) for a,s in [
        (-d/2,b),(-d/2+b,0),(d/2-b,0),(d/2,b),(d/2,e-b),(d/2-b,e),(-d/2+b,e),(-d/2,e-b)]],False,True)
def disk(c,x,y,z,r,d):
    b=min(d*.21,r*.14)
    layer(c,[[(x+rad*math.cos(i*pi/20),y+rad*math.sin(i*pi/20),z+dz) for i in range(40)] for rad,dz in [(r-b,-d/2),(r,-d/2+b),(r,d/2-b),(r-b,d/2)]])
# Coque, cavité et réflecteurs
frame(teal,0,1.56,0,3.28,2.96,2.72,.34,.23)
frame(rim,0,1.56,1.363,3.15,2.83,.038,.31,.06)
frame(rubber,0,1.56,1.38,3.01,2.69,.035,.28,.10)
box(liner,0,1.56,-1.34,2.87,2.56,.19,.16)
frame('8094A9',0,1.56,-1.227,2.52,2.18,.06,.36,.065)
frame('324A66',0,1.56,-1.222,2.29,1.97,.048,.3,.04)
box('425975',0,1.56,-1.228,2.14,1.84,.063,.27)
for side in [-1,1]:
    box(liner,1.406*side,1.56,0,.03,2.48,2.64,.008)
    for i in range(3):
        box('ABBBBE',1.375*side,.56+i*.098,0,.036,.035,2.31)
    for j in range(4):
        for k in range(14):
            box('263B55',1.384*side,2.13+.078*j,-.58+k*.086,.02,.036,.04,.005)
    for j in range(6):
        box('758FA6',side*(.66+j*.093),1.55,-1.17,.038,1.14,.056)
    box('B5C9CE',side*.47,2.78,0,.15,.057,1.91)
box('8D9FAF',0,.314,0,2.81,.035,2.63)
box(liner,0,2.80,0,2.81,.035,2.63)
for i in range(9):
    for j in range(5):
        disk('152B45',(i-4)*.104,2.02+j*.084,-1.187,.023,.02)
for i in range(4):
    box('203650',0,.87+.11*i,-1.177,1.04,.042,.04)
# Tableau de commande
box(teal,1.92,1.56,0,1.04,2.96,2.72,.27)
box(dark,1.962,1.56,1.375,.84,2.74,.073,.193)
frame(pale,1.962,1.56,1.424,.79,2.69,.031,.17,.025)
box(rubber,1.96,2.36,1.43,.68,.424,.04,.075)
for i in range(3):
    disk([orange,brass,pale][i],1.813+i*.15,2.737,1.435,.036,.024)
disk(rubber,1.96,1.656,1.456,.321,.073)
disk(brass,1.96,1.656,1.505,.248,.1)
disk(cream,1.96,1.656,1.562,.207,.04)
box(dark,1.96,1.792,1.593,.028,.118,.023)
for i in range(23):
    a=pi*(i/26-.0)*2-pi*.35
    disk(cream,1.96+.283*math.cos(a),1.656+.283*math.sin(a),1.50,.009,.025)
disk(rubber,1.96,.965,1.447,.257,.063)
disk(brass,1.96,.965,1.485,.229,.05)
for j in range(4):
    box('5D7E8C',1.96,.42+j*.061,1.435,.378,.021,.024)
for x in [-1.23,1.97]:
    for z in [-1.13,1.16]:
        box(dark,x,.081,z,.37,.16,.28,.044)
# Porte articulée et poignée
part='Porte'
frame(cream,0,1.56,1.48,3.07,2.78,.16,.33,.222)
frame(teal,0,1.56,1.556,2.79,2.49,.08,.28,.091)
frame(dark,0,1.56,1.57,2.652,2.356,.075,.22,.059)
frame(brass,0,1.56,1.564,3.012,2.72,.018,.32,.022)
for y in [.81,2.31]:
    disk(teal,1.39,y,1.6,.104,.087)
    disk(brass,1.39,y,1.68,.077,.14)
box(brass,1.39,1.56,1.775,.135,1.709,.13,.066)
box('D4642C',1.39,1.56,1.78,.142,1.25,.134,.051)
for y in [.69,2.41]:
    box(rim,-1.53,y,1.444,.095,.35,.129,.036)
# Cuisine rétro
part='Cuisine'
box('EEAC71',0,2.5,-2.31,18,11,.16)
for j in range(15):
    for k in range(-10,11):
        box(['F7DFBB','F6D6AD','FFE7C6'][(j+k)%3],(.7*k+.35*(j%2)),.155+j*.338,-2.19,.686,.324,.08,.026)
for x in [-3.6,3.9]:
    box('315A60',x,1.26,-1.23,3.05,2.46,1.66,.08)
    box('A45B3D',x,2.47,-1.19,3.16,.19,1.76,.04)
    box('E9B573',x,2.57,-1.19,3.25,.074,1.83,.027)
    for j in range(3):
        box(teal,x, .46+j*.762,-.382,2.9,.699,.1,.041)
        box(brass,x, .635+j*.762,-.29,.675,.075,.1,.037)
for j in range(-8,9):
    for k in range(-3,12):
        box(['D6A579','F4D6A5'][(j+k)%2],j*.86,-.061,k*.86,.854,.122,.854,.012)
box('92543B',.28,3.808,-1.84,8.6,.125,.81,.04)
for j,x in enumerate([-3.1,-2.54,-1.94,1.72,2.38,3.04]):
    h=.44+.095*(j%3)
    box([teal,cream,orange][j%3],x,3.87+h*.5,-1.8,.458,h,.39,.084)
    box('814634',x,3.88+h,-1.8,.443,.08,.408,.043)
    box(cream,x,3.87+h*.5,-1.594,.26,.159,.027,.02)
pivot=bpy.data.objects.new('Charniere',None)
scene.collection.objects.link(pivot)
pivot.location=local(-1.53,0,1.444)
for (name,c),(vs,fs) in batches.items():
    mesh=bpy.data.meshes.new(name+c)
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    obj=bpy.data.objects.new(name+'_'+c,mesh)
    scene.collection.objects.link(obj)
    mat=bpy.data.materials.get(c) or bpy.data.materials.new(c)
    rgb=tuple((v/255/12.92 if v<=10 else ((v/255+.055)/1.055)**2.4) for v in bytes.fromhex(c))
    mat.diffuse_color=rgb+(1,)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=mat.diffuse_color
    bs.inputs['Roughness'].default_value=.41
    mesh.materials.append(mat)
    if name=='Porte':
        obj.parent=pivot
        obj.location=-pivot.location
bpy.ops.object.camera_add(location=(1.68,-10.3,2.9))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((.4,0,1.58))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.sensor_fit='VERTICAL'
scene.camera.data.angle=math.radians(49)
scene.render.resolution_x=1080
scene.render.resolution_y=1920
bpy.ops.object.light_add(type='AREA',location=(-3,-5,6))
light=bpy.context.object
light.rotation_euler=(-light.location).to_track_quat('-Z','Y').to_euler()
light.data.energy=920
light.data.shape='DISK'
light.data.size=5
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.22,.31,.4)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'micro-ondes.blend'))

