"""Build the faceted Earth asset using the project's Natural Earth coastlines."""
import bpy
import json
import math
import random
import numpy as np
from pathlib import Path
from mathutils import Vector, noise
from math import sin, cos, exp, degrees, radians, atan2, asin

root = Path(__file__).resolve().parents[3]
output = root / 'out/horizon'
output.mkdir(exist_ok=True, parents=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.context.preferences.filepaths.save_version = 0

# Fill equirectangular scanlines, retaining polygon holes and neighbouring coasts.
scale = 4
mask = np.zeros((180*scale,360*scale), dtype=bool)
for country in json.loads((root/'src/assets/data/world-land.json').read_text(encoding='utf8')):
    for polygon in country['polygons']:
        for index, ring in enumerate(polygon):
            rows = {}
            for (x,y),(xx,yy) in zip(ring, ring[1:]+ring[:1]):
                if yy == y:
                    continue
                for row in range(max(0, math.ceil((min(y,yy)+90)*scale-.5)), min(180*scale, math.ceil((max(y,yy)+90)*scale-.5))):
                    lat = (row+.5)/scale-90
                    rows.setdefault(row,[]).append(x+(lat-y)*(xx-x)/(yy-y))
            for row, cuts in rows.items():
                cuts.sort()
                for a,b in zip(cuts[::2],cuts[1::2]):
                    mask[row,max(0,math.ceil((a+180)*scale-.5)):min(360*scale,math.ceil((b+180)*scale-.5))]=index == 0

tilt = radians(16)
def geography(v):
    x,y,z = v
    ny = y*cos(tilt)+z*sin(tilt)
    nz = -y*sin(tilt)+z*cos(tilt)
    return (degrees(atan2(x,-ny))+14+180)%360-180, degrees(asin(max(-1,min(1,nz))))

def terrestrial(lon,lat):
    return mask[min(719,int((lat+90)*scale)),int((lon+180)*scale)%1440]

def ridge(lon,lat,x,y,length,width,bearing):
    a,b = (lon-x)*cos(radians(y)), lat-y
    t = radians(bearing)
    return exp(-((a*cos(t)+b*sin(t))/length)**2-((-a*sin(t)+b*cos(t))/width)**2)

ranges = [(8,46,7,1.3,12),(84,29,17,2,-13),(-72,-18,33,2.4,83),(-112,44,21,3.8,-53),(-4,32,8,1.7,30),(38,8,12,2.8,78),(42,43,5,1.5,-8),(145,-6,9,1.7,-10),(172,-43,6,1.5,50),(99,32,13,5,-36)]
def relief(lon,lat):
    return min(1,sum(ridge(lon,lat,*r) for r in ranges))

def linear(s):
    v=np.array(tuple(bytes.fromhex(s)),dtype=float)/255
    return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def blend(a,b,t):
    t=min(1,max(0,t))
    return a*(1-t)+b*t
deep,blue,shelf = map(linear,['155891','147db2','3ca3bd'])
forest,grass,dry,sand,stone,ice = map(linear,['39795c','78a268','b6ae70','e8bc78','aa9b83','ecf3f1'])
def node_material(name,roughness):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    nodes.clear()
    shader=nodes.new('ShaderNodeBsdfPrincipled')
    output_node=nodes.new('ShaderNodeOutputMaterial')
    mat.node_tree.links.new(shader.outputs[0],output_node.inputs[0])
    shader.inputs['Roughness'].default_value=roughness
    attr=mat.node_tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Pigment'
    mat.node_tree.links.new(attr.outputs['Color'],shader.inputs['Base Color'])
    return mat

def colorize(obj,colors,material):
    mesh=obj.data
    attr=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
    rgba=np.ones((len(colors),4),dtype=np.float32)
    rgba[:,:3]=np.clip(colors,0,1)
    attr.data.foreach_set('color',np.repeat(rgba,3,axis=0).ravel())
    mesh.materials.append(material)

bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7,radius=1)
earth=bpy.context.object
earth.name='Earth'
mesh=earth.data
directions=[v.co.normalized() for v in mesh.vertices]
for v,p in zip(mesh.vertices,directions):
    lon,lat=geography(p)
    if terrestrial(lon,lat):
        h=relief(lon,lat)*(.016+.009*noise.noise(p*95))
        v.co=p*(1.002+h)
rng=random.Random(67)
colors=[]
cloud_verts=[]
cloud_faces=[]
cloud_colors=[]
white=linear('f7f8ef')
mist=linear('cbdee5')
for f in mesh.polygons:
    i,j,k=f.vertices
    p=(directions[i]+directions[j]+directions[k]).normalized()
    lon,lat=geography(p)
    n=noise.noise(p*6)+.28*noise.noise(p*21)
    if terrestrial(lon,lat):
        arid=max(ridge(lon,lat,14,24,30,9,2),ridge(lon,lat,45,24,15,10,5),ridge(lon,lat,134,-25,19,10,9),ridge(lon,lat,22,-24,8,8,0),ridge(lon,lat,93,42,18,6,0))
        c=blend(forest,grass,.3+abs(lat)/130+n*.4)
        c=blend(c,dry,arid*1.5)
        c=blend(c,sand,arid*1.45-.18+n*.13)
        r=relief(lon,lat)
        c=blend(c,stone,r*.88)
        c=blend(c,ice,max((r-.7)*2, (lat-67)/10 if -68<lon<-18 else (abs(lat)-70)/13,1 if lat < -60 else 0))
    else:
        c=blend(deep,blue,.58+.48*n)
        if any(terrestrial(lon+dx,lat+dy) for dx,dy in [(1.4,0),(-1.4,0),(0,1),(0,-1)]):
            c=blend(c,shelf,.62)
    colors.append(c*(.975+rng.random()*.05))
    # Advected broken bands with a North Atlantic spiral front.
    x,y=radians(lon),radians(lat)
    field=noise.noise(Vector((cos(x)*3.3,sin(x)*3.3,y*10+1.6*sin(2*x+2*y)+.55*sin(x*5))))
    field+=.28*noise.noise(p*26)+.11*noise.noise(p*55)
    if field > .47 and abs(lat)<77:
        start=len(cloud_verts)
        h=1.008+max(0,field-.47)*.009
        cloud_verts.extend([directions[idx]*h for idx in (i,j,k)])
        cloud_faces.append((start,start+1,start+2))
        cloud_colors.append(blend(mist,white,.58+.45*field))
colorize(earth,colors,node_material('Terrestrial pigments',.86))
cloud_mesh=bpy.data.meshes.new('Cloud fragments')
cloud_mesh.from_pydata(cloud_verts,[],cloud_faces)
cloud_mesh.update()
clouds=bpy.data.objects.new('Clouds',cloud_mesh)
bpy.context.collection.objects.link(clouds)
colorize(clouds,cloud_colors,node_material('Cloud ice',.95))
scene=bpy.context.scene
scene.display.shading.color_type='VERTEX'
scene.world.color=(.003,.006,.02)
bpy.ops.object.camera_add(location=(0,-4.1,0), rotation=(math.pi/2,0,0))
scene.camera=bpy.context.object
scene.camera.data.sensor_fit='VERTICAL'
scene.camera.data.angle=radians(58)
scene.render.resolution_x=1080
scene.render.resolution_y=1920
bpy.ops.object.light_add(type='SUN',location=(4,-2,3))
sun=bpy.context.object
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
sun.data.energy=3.8
bpy.ops.wm.save_as_mainfile(filepath=str(output/'terre.blend'))
bpy.ops.export_scene.gltf(filepath=str(output/'terre.glb'),export_yup=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
print('Earth triangles',len(mesh.polygons),'cloud triangles',len(cloud_faces))

