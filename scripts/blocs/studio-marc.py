"""blender -b -t 10 --factory-startup -P scripts/blocs/studio-marc.py -- Marc 0 960 8 face"""
import bpy
import sys
import math
from mathutils import Vector
from pathlib import Path

dossier = Path.cwd() / 'out' / 'marc-vinyle'
modele, angle, taille, passes, nom = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = int(passes)
sc.cycles.max_bounces = 4
sc.cycles.diffuse_bounces = 2
sc.cycles.use_denoising = True
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = .05
sc.render.resolution_x = int(taille) * 4 // 5
sc.render.resolution_y = int(taille)
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
sc.view_settings.view_transform = 'Standard'
sc.world = bpy.data.worlds.new('Studio')
sc.world.use_nodes = True
sc.world.node_tree.nodes.get('Background').inputs['Strength'].default_value = .27
sc.world.node_tree.nodes.get('Background').inputs['Color'].default_value = (1, 1, 1, 1)
world = sc.world.node_tree
world_mix = world.nodes.new('ShaderNodeMixShader')
world.links.new(world.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'], world_mix.inputs[0])
world.links.new(world.nodes.get('Background').outputs[0], world_mix.inputs[1])
fond = world.nodes.new('ShaderNodeBackground')
fond.inputs[0].default_value = (1, 1, 1, 1)
world.links.new(fond.outputs[0], world_mix.inputs[2])
world.links.new(world_mix.outputs[0], world.nodes.get('World Output').inputs[0])
bpy.ops.import_scene.gltf(filepath=str(dossier / (modele + '.glb')), import_pack_images=True)
racine = bpy.data.objects['Marc']
racine.rotation_mode = 'XYZ'
racine.rotation_euler.z = math.radians(float(angle))
if 'basket' in modele:
    racine.location.x = .25
for mat in bpy.data.materials:
    if not mat.node_tree:
        continue
    bs = next((node for node in mat.node_tree.nodes if node.type == 'BSDF_PRINCIPLED'), None)
    if not bs:
        continue
    # Grain du vinyle moulé et picots plus marqués du ballon.
    ballon = abs(bs.inputs['Roughness'].default_value - .64) < .001
    nodes = mat.node_tree.nodes
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 102 if ballon else 172
    noise.inputs['Detail'].default_value = 2
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .45 if ballon else .105
    bump.inputs['Distance'].default_value = .009 if ballon else .002
    coord = nodes.new('ShaderNodeTexCoord')
    links = mat.node_tree.links
    links.new(coord.outputs['Object'], noise.inputs['Vector'])
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bs.inputs['Normal'])

def viser(obj, vers):
    obj.rotation_euler = (Vector(vers) - obj.location).to_track_quat('-Z', 'Y').to_euler()

def boite(nom, position, puissance, taille, hauteur):
    source = bpy.data.lights.new(nom, 'AREA')
    source.shape = 'RECTANGLE'
    source.size, source.size_y, source.energy = taille, hauteur, puissance
    lampe = bpy.data.objects.new(nom, source)
    sc.collection.objects.link(lampe)
    lampe.location = position
    viser(lampe, (0, 0, 2.8))

boite('Softbox', (-4.6, -6.3, 8.6), 495, 4.3, 5)
boite('Réflecteur', (5, -4.5, 5.2), 210, 3.8, 5)
boite('Contour', (3.4, 3.1, 7.7), 445, 3.8, 4)
bpy.ops.object.camera_add(location=(0, -22, 5.46))
sc.camera = bpy.context.object
sc.camera.data.lens = 126
viser(sc.camera, (0, 0, 2.72))
# Cyclorama blanc sans horizon. Les rayons indirects voient un sol diffus.
bpy.ops.mesh.primitive_plane_add(size=1200)
sol = bpy.context.object
mat = bpy.data.materials.new('Cyclorama')
sol.data.materials.append(mat)
mat.use_nodes = True
nodes, liens = mat.node_tree.nodes, mat.node_tree.links
bs = nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value = (.78, .78, .78, 1)
ao = nodes.new('ShaderNodeAmbientOcclusion')
ao.samples = 8
ao.inputs['Distance'].default_value = 1.65
rampe = nodes.new('ShaderNodeValToRGB')
rampe.color_ramp.elements[0].color = (.12, .105, .11, 1)
rampe.color_ramp.elements[1].color = (1, 1, 1, 1)
rampe.color_ramp.elements[1].position = .985
liens.new(ao.outputs['AO'], rampe.inputs[0])
emission = nodes.new('ShaderNodeEmission')
liens.new(rampe.outputs[0], emission.inputs[0])
mix = nodes.new('ShaderNodeMixShader')
liens.new(nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'], mix.inputs[0])
liens.new(bs.outputs[0], mix.inputs[1])
liens.new(emission.outputs[0], mix.inputs[2])
liens.new(mix.outputs[0], nodes.get('Material Output').inputs[0])
sc.render.filepath = str(dossier / (nom + '.png'))
if int(taille) >= 3840:
    bpy.ops.wm.save_as_mainfile(filepath=str(dossier / (modele + '.blend')))
bpy.ops.render.render(write_still=True)
