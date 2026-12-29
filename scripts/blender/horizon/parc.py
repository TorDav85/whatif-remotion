"""Run blender -b --factory-startup --python scripts/blender/horizon/parc.py"""
import bpy
import bmesh
import random as rng
from math import sin, cos, tau, radians
from mathutils import Vector as V
from pathlib import Path
from collections import defaultdict

out = Path(__file__).resolve().parents[3] / 'out' / 'horizon'
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng.seed(1889)
u, pick = rng.uniform, rng.choice
batches = defaultdict(lambda: ([], []))


def geo(color, vertices, faces):
    verts, polys = batches[color]
    start = len(verts)
    verts.extend(vertices)
    polys.extend(tuple(start + i for i in f) for f in faces)


def ring(color, a, b, r, s, n=7, phase=0):
    a,b=V(a),V(b)
    d=(b-a).normalized()
    x=d.cross(V((0,0,1)) if abs(d.z)<.95 else V((0,1,0))).normalized()
    y=d.cross(x)
    dirs=[x*cos(i*tau/n+phase)+y*sin(i*tau/n+phase) for i in range(n)]
    vs=[a+r*v for v in dirs]
    if s:
        vs.extend(b+s*v for v in dirs)
        faces=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)] + [range(n,n*2)]
    else:
        vs.append(b)
        faces=[(i,(i+1)%n,n) for i in range(n)]
    geo(color,vs,faces+[range(n-1,-1,-1)])


def box(c,x,y,z,w,l,h,top=1):
    geo(c,[(x+i*w*t*.5,y+j*l*t*.5,z+k*h*.5)
           for k,t in [(-1,1),(1,top)] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],
        [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])


def ico(level):
    m=bmesh.new()
    bmesh.ops.create_icosphere(m,subdivisions=level,radius=1)
    m.verts.index_update()
    data=[tuple(v.co) for v in m.verts], [tuple(v.index for v in f.verts) for f in m.faces]
    m.free()
    return data


bases=[ico(1),ico(2)]
def crown(c,x,y,z,w,l,h,level=0,jitter=.14):
    base,fs=bases[level]
    angle=u(0,tau)
    a,b=cos(angle),sin(angle)
    pts=[]
    for i,j,k in base:
        f=u(1-jitter,1+jitter)
        pts.append((x+w*(a*i+b*j)*f,y+l*(a*j-b*i)*f,z+h*k*f))
    geo(c,pts,fs)


iron='263939'
brass='bd8c47'
cream='f5e1bc'
paving='ddc69b'
grass='829344'
bark=['5a3826','66412b','775039']
palettes=[
    ['38582c','59752d','789033','a6b63f','c4c947'],
    ['604f20','91701d','c3891e','e6ac2e','ffc845'],
    ['294930','426933','548538','7d9e36','99b447'],
    ['625424','92601c','ba651e','db8123','f8ac38'],
]


def tree(x,y,h,r,colors):
    wood=pick(bark)
    pivot=V((x+u(-.35,.35),y+u(-.3,.3),h*.39))
    ring(wood,(x,y,0),(x,y,.6),r*.145,r*.091,8)
    ring(wood,(x,y,.59),pivot,r*.092,r*.065,8)
    for i in range(5):
        a=i*tau/5+u(-.24,.24)
        radial=V((cos(a),sin(a),0))
        elbow=pivot+radial*r*u(.22,.41)+V((0,0,h*u(.09,.24)))
        end=elbow+radial*r*.31+V((0,0,h*.14))
        ring(wood,pivot-V((0,0,.24)),elbow,r*.063,r*.04,6)
        ring(wood,elbow,end,r*.043,r*.018,5)
        tip=elbow+radial*r*.1+V((-sin(a)*.8,cos(a)*.8,h*.14))
        ring(wood,elbow,tip,r*.03,.027,5)
        crown(colors[pick([0,1,1,2])],*end,r*.56,r*.56,r*.52)
        crown(colors[pick([1,2,2,3])],*tip,r*.62,r*.64,r*.54)
        fringe=end+radial*r*.4
        crown(colors[pick([1,2,3,3])],*fringe,r*.32,r*.39,r*.32)
    crown(colors[2],x,y,h*.8,r,r*.91,r*.81,1)
    for i in range(4):
        a=i*tau/4+.2
        crown(colors[pick([2,3,3,4])],x+cos(a)*r*.48,y+sin(a)*r*.48,h*u(.83,.94),r*.59,r*.62,r*.58)


def bench(side,y):
    x=side*3.65
    for i in range(5):
        box('b36a32',x+side*(i-2)*.113,y,.47,.099,2.24,.063)
    for i in range(3):
        box('995023',x+side*(.28+.025*i),y,.64+.137*i,.065,2.24,.115)
    for j in [-.83,.83]:
        for i in [-1,1]:
            ring(iron,(x+side*i*.26,y+j,0),(x+side*i*.17,y+j,.43),.044,.034,6)
        box(iron,x,y+j,.41,.62,.072,.077)
        ring(iron,(x+side*.293,y+j,.405),(x+side*.397,y+j,1),.039,.028)
        ring(iron,(x-side*.19,y+j,.44),(x-side*.19,y+j,.714),.025,.025)
        box(iron,x+side*.056,y+j,.718,.534,.055,.05)
        for k in range(3):
            ring(brass,(x+side*(.24+.025*k),y+j,.64+.137*k),(x+side*(.22+.025*k),y+j,.64+.137*k),.014,.014,5)


def lamp(x,y):
    profile=[(0,.204),(.14,.204),(.18,.156),(.7,.117),(.77,.15),(.84,.079),
             (3.15,.048),(3.22,.095),(3.29,.081),(3.44,.197),(3.49,.20),
             (4.08,.32),(4.13,.37),(4.32,.091),(4.39,.058),(4.55,0)]
    for i,((a,r),(b,s)) in enumerate(zip(profile,profile[1:])):
        ring('ffebaf' if i==10 else brass if i in (4,8,13) else iron,(x,y,a),(x,y,b),r,s,6)
    for j in range(6):
        a=j*tau/6
        ring(iron,(x+cos(a)*.2,y+sin(a)*.2,3.47),(x+cos(a)*.322,y+sin(a)*.322,4.1),.018,.021,4)


box(grass,0,0,-.12,180,180,.21)
box(paving,0,-8,-.036,6,130,.072)
for side in [-1,1]:
    box('bfac8b',side*2.941,-8,.002,.118,130,.003)
    for i in range(-65,55):
        box('ebdabc',side*3.068,i,.031,.147,.984,.115)
    for i in range(15):
        y=-58+7.6*i+(.6 if side==1 else 0)
        tree(side*u(5.2,5.9),y,u(7.7,10.5),u(2.85,3.4),palettes[pick([0,0,1,2,2,3])])
        if i%2==0:
            lamp(side*3.32,y+(3.1 if i==8 else 2.03))
        if i%2==1 or i==8:
            bench(side,y+(4.91 if i==8 else 4.3))
    for i in range(24):
        tree(side*u(10,27),u(-53,51),u(7,15),u(3,5),pick(palettes))
    for j in range(146):
        r=u(.34,1.05)
        crown(pick(['45642e','5a7633','678831']),side*u(5.1,7.2),u(-55,47),r*.47,r,r*1.35,r*.77)
    for j in range(420):
        x,y,h=side*u(3.2,4.5),u(-52,33),u(.11,.35)
        geo('5a7633',[(x-.065,y,0),(x+.065,y,0),(x+u(-.12,.12),y,h),
                      (x,y-.05,0),(x,y+.05,0),(x,y,h*.87)],[(0,1,2),(3,4,5)])
        if j%2:
            crown(pick(['e87531','ffbf37','f0e2c7','c74236']),x,y,h*.85,.066,.055,.05)
for i in range(6800):
    x,y,r=u(-2.95,2.95),u(-56,26),u(.009,.051)
    geo(pick(['c0a67e','cfb386','ebdabc','d6bb92']),[(x-r,y,.004),(x+r,y+r*.25,.004),(x+.31*r,y+r,.004)],[(0,1,2)])

# Stone facades and mansard roofs
slate='485666'
for i in range(-4,5):
    x,y=i*11,60+u(-.35,.35)
    floors=pick([4,5,5,6]) if abs(i)>1 else pick([3,3,4])
    h=floors*2.7
    wall=pick(['e8cfac','dabc91','e5c290','f4ddb5'])
    box(wall,x,y+5,h/2,11,10,h)
    box(slate,x,y+5,h+1.6,11,10,3.2,.69)
    for j in range(3):
        box(wall,x-4+j*3.2,y+3,h+3.3,.96,.85,u(1,2.4))
        box('924f31',x-4+j*3.2,y+3,h+4.4,.51,.51,.58)
    for k in range(floors+1):
        z=k*2.7
        box(cream,x,y-.14,z,11,.59,.185)
        if k in [1,floors-1]:
            box(cream,x,y-.42,z,11,.9,.27)
            for a in [.21,.92]:
                box(iron,x,y-.85,z+a,11,.06,.073)
            for a in range(47):
                box(iron,x-5.45+a*.236,y-.85,z+.55,.043,.05,.713)
        for j in range(-2,3):
            wx=x+j*2.12
            if k==floors:
                box(cream,wx,y+.28,z+.88,1.34,1.1,1.78)
                box(slate,wx,y+.25,z+1.82,1.56,1.24,.32,.6)
            box(pick(['485666','53606c','745f4c']),wx,y-.29,z+1.27 if k<floors else z+.86,1.02,.08,1.94 if k<floors else 1.24)
            box(cream,wx,y-.346,z+1.27 if k<floors else z+.86,.052,.044,1.94 if k<floors else 1.24)
            if k<floors:
                box(cream,wx,y-.358,z+1.78,1.02,.06,.062)
                box(cream,wx,y-.21,z+2.36,1.26,.48,.12)
for i in range(16):
    tree(pick([-1,1])*u(5,35),u(44,55),u(6,11),u(3,4),pick(palettes))

tower='57464a'
def beam(a,b,r):
    ring(tower,a,b,r,r,4)
for sx in [-1,1]:
    for sy in [-1,1]:
        levels=[(0,7.6,1.48),(8,4.7,1.04),(15.5,2.42,.64),(25,1.34,.5),(38,.67,.29)]
        for (z,x,w),(nz,nx,nw) in zip(levels,levels[1:]):
            def pt(f,s=0):
                return (-3.8+sx*(x+f*(nx-x))+s*(w+f*(nw-w)),98+sy*(x+f*(nx-x)),z+f*(nz-z))
            for s in [-1,1]:
                beam(pt(0,s),pt(1,s),w*.17)
            for j in range(7):
                s=(-1)**j
                beam(pt(j/7,s),pt((j+1)/7,-s),w*.123)
        for i in range(6):
            def arc(j):
                return (-3.8+sx*6*cos(j*tau/24),98+sy*5.6,2+5.9*sin(j*tau/24))
            beam(arc(i),arc(i+1),.31)
for z,w,h in [(8,12,.84),(15.5,6.6,.68),(38,2.54,.7),(39,1.36,1.7)]:
    box(tower,-3.8,98,z,w,w,h)
ring(tower,(-3.8,98,39),(-3.8,98,43),.26,.06)

def linear(x):
    return (x/255/12.92 if x<=10 else ((x/255+.055)/1.055)**2.4)
scene=bpy.context.scene
ntri=0
for color,(vs,fs) in batches.items():
    mesh=bpy.data.meshes.new(color)
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    ntri+=sum(len(f)-2 for f in fs)
    ob=bpy.data.objects.new('Parc_'+color,mesh)
    scene.collection.objects.link(ob)
    mat=bpy.data.materials.new('Paris_'+color)
    mat.diffuse_color=tuple(map(linear,bytes.fromhex(color)))+(1,)
    mat.roughness=.85
    mat.use_nodes=True
    p=mat.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=mat.diffuse_color
    p.inputs['Roughness'].default_value=.85
    mesh.materials.append(mat)
print('Parc:',ntri,'triangles',len(batches),'materials')
bpy.ops.export_scene.gltf(filepath=str(out/'parc.glb'),export_format='GLB',export_yup=True)
scene.world=bpy.data.worlds.new('Ciel')
scene.world.use_nodes=True
sky=scene.world.node_tree.nodes['Background']
sky.inputs[0].default_value=(.51,.7,.98,1)
sky.inputs[1].default_value=1.1
bpy.ops.object.light_add(type='SUN',location=(-8,6,16))
light=bpy.context.object
light.rotation_euler=V((.88,-.41,-.52)).to_track_quat('-Z','Y').to_euler()
light.data.color=(1,.76,.48)
light.data.energy=4
light.data.angle=.08
for y,z in [(-50,1.7),(-6,1.5)]:
    bpy.ops.object.camera_add(location=(0,y,z))
    cam=bpy.context.object
    cam.data.sensor_fit='VERTICAL'
    cam.data.angle=radians(58)
    cam.data.clip_end=250
    cam.rotation_euler=(V((0,0,1.6))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=cam
scene.render.resolution_x=1080
scene.render.resolution_y=1920
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'parc.blend'))


