"""Blender 5.2, à lancer avec build.ps1. Les fichiers d'origine restent intacts."""
import json
import math
import runpy
import sys
import uuid
from pathlib import Path
from functools import lru_cache

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
CACHE = ROOT / '.cache/ville-blender'
OUT = ROOT / 'out/blender/whatif-ville'
LIB = OUT / 'Bibliotheque'
LIB.mkdir(parents=True, exist_ok=True)
data = json.loads((CACHE / 'city.json').read_text('utf8'))
models = data['models']
layouts = {l['file']: l for l in data['layouts']}
legacy = runpy.run_path(str(ROOT / 'scripts/blender/ville-reference.py'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0


@lru_cache(None)
def material(index):
    d = data['materials'][index]
    rgb = d['color']
    mat = bpy.data.materials.new('W • ' + ''.join('%02X' % min(255,round(c**(1/2.2)*255)) for c in rgb))
    if not mat.node_tree:
        mat.use_nodes = True
    nt = mat.node_tree
    bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    for key, value in [('Base Color', (*rgb,1)), ('Roughness',d['rough']), ('Metallic',d['metal']),
                       ('Alpha',d['alpha']), ('Emission Color', (*d['glow'],1)), ('Emission Strength',d['strength'])]:
        bs.inputs[key].default_value = value
    if d['texture']:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.location = (-400, 200)
        im = bpy.data.images.load(str(CACHE/d['texture']),check_existing=True)
        if not im.packed_file:
            im.pack()
        tex.image = im
        nt.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
        nt.links.new(tex.outputs['Color'],bs.inputs['Emission Color'])
        rgb = im.pixels[:3]
        mat.name = 'Enseigne • '+d['texture'][:7]
    mat.diffuse_color = (*rgb,d['alpha'])
    mat.roughness,mat.metallic = d['rough'],d['metal']
    return mat


@lru_cache(None)
def mesh(mid):
    """Regrouper les pièces d'un objet. Conserver les îlots, les UV des enseignes et les matériaux."""
    model = models[mid]
    parts = np.array(model['parts'],dtype=np.float64)
    vs, loops, counts, slots, coords = [], [], [], [], []
    offset = 0
    mids, local = np.unique(parts[:,1].astype(int),return_inverse=True)
    local = local.ravel()
    has_uv = any(data['materials'][i]['texture'] for i in mids)
    for sid in np.unique(parts[:,0].astype(int)):
        shape = data['shapes'][sid]
        pick = parts[:,0] == sid
        transform = parts[pick,2:].reshape(-1,4,4)
        verts = np.array(shape['verts'])
        faces = np.array(shape['faces'],dtype=np.int32)
        # Reconstituer les quads des plans et pavés de Three.
        if len(verts) in (4,8) and len(faces) in (2,12):
            a, b = faces[::2], faces[1::2]
            if np.array_equal(a[:,1:],b[:,[0,2]]):
                faces = np.column_stack((a[:,0],a[:,1],b[:,1],a[:,2]))
        xyz = verts @ transform[:,:3,:3] + transform[:,3:4,:3]
        xyz = xyz[:,:,[0,2,1]]
        xyz[:,:,1] *= -1
        vs.append(xyz.reshape(-1,3))
        ix = faces[None,:,:] + (offset+len(verts)*np.arange(len(transform),dtype=np.int32))[:,None,None]
        mirrored = np.linalg.det(transform[:,:3,:3]) < 0
        ix[mirrored] = ix[mirrored,:,::-1]
        loops.append(ix.ravel())
        counts.append(np.full(len(faces)*len(transform),faces.shape[1],dtype=np.int32))
        slots.append(np.repeat(local[pick],len(faces)))
        if has_uv:
            coords.append(np.tile(shape['coords'] or [[0,0]]*len(verts),(len(transform),1)))
        offset += len(verts)*len(transform)
    me = bpy.data.meshes.new(model['label']+' • '+str(mid))
    verts = np.concatenate(vs).astype('f')
    assert np.isfinite(verts).all() and len(verts)
    indices = np.concatenate(loops).astype('i')
    sizes = np.concatenate(counts)
    me.vertices.add(len(verts))
    me.vertices.foreach_set('co',verts.ravel())
    me.loops.add(len(indices))
    me.loops.foreach_set('vertex_index',indices)
    me.polygons.add(len(sizes))
    me.polygons.foreach_set('loop_start',np.cumsum(sizes,dtype='i')-sizes)
    for i in mids:
        me.materials.append(material(int(i)))
    me.polygons.foreach_set('material_index',np.concatenate(slots).astype('i'))
    me.update(calc_edges=True)
    if has_uv:
        uv = me.uv_layers.new(name='Enseignes')
        uv.data.foreach_set('uv',np.concatenate(coords)[indices].astype('f').ravel())
    return me


def group(parent,name):
    col = bpy.data.collections.new(name)
    parent.children.link(col)
    return col


def obj(col,name,geom):
    ob = bpy.data.objects.new(name,geom)
    col.objects.link(ob)
    return ob


def setup(scene,name):
    bpy.context.window.scene = scene
    scene.name = name
    scene.unit_settings.system = 'METRIC'
    scene.view_settings.view_transform = 'Standard'
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.display.render_aa = '8'
    scene.display.light_direction = (0.45,0.6,0.82)
    scene.display.shadow_shift = 0.1
    scene.display.shadow_focus = 0.5
    scene.world = bpy.data.worlds.new('Ciel')
    scene.world.color = (0.59,0.73,0.83)
    for s in [scene.display.shading]+[a.spaces.active.shading for a in bpy.context.screen.areas if a.type=='VIEW_3D']:
        s.light = 'STUDIO'
        s.color_type = 'MATERIAL'
        s.studio_light = 'paint.sl'
        s.show_specular_highlight = False
        s.show_cavity = True
        s.cavity_type = 'BOTH'
        s.cavity_ridge_factor = 1.0
        s.cavity_valley_factor = 1.3
        s.curvature_ridge_factor = 0.48
        s.curvature_valley_factor = 0.85
    scene.display.shading.show_shadows = True
    scene.display.shading.shadow_intensity = 0.43
    scene.display.matcap_ssao_distance = 1.5


def camera(col,name,pos,aim,width=None,fov=50):
    cam = obj(col,name,bpy.data.cameras.new(name))
    cam.location = pos
    cam.rotation_euler = (Vector(aim)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    cam.data.clip_end = 9000
    if width:
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = width
    else:
        cam.data.sensor_fit = 'VERTICAL'
        cam.data.lens = cam.data.sensor_height / (2*math.tan(math.radians(fov)/2))
    return cam


def view(cam,center,distance):
    for area in bpy.context.screen.areas:
        if area.type != 'VIEW_3D':
            continue
        space = area.spaces.active
        space.clip_end = 9000
        space.overlay.show_extras = False
        space.overlay.show_floor = False
        space.overlay.show_axis_x = space.overlay.show_axis_y = False
        region = space.region_3d
        region.view_perspective = 'ORTHO'
        region.view_location = center
        region.view_rotation = cam.rotation_euler.to_quaternion()
        region.view_distance = distance


def render(scene,filename,w,h):
    scene.render.resolution_x,scene.render.resolution_y = w,h
    scene.render.filepath = str(filename)
    bpy.ops.render.render(write_still=True,scene=scene.name)
    scene.render.filepath = '//rendus/'


def save(path):
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)


def info(message):
    bpy.data.texts.new('LIRE MOI').write(message)


def thumbnails(scene,assets,targets=None):
    # Une seule passe orthographique. Les pixels de Blender commencent en bas à gauche.
    n, size = math.ceil(math.sqrt(len(assets))), 128 if targets else 192
    cam = camera(scene.collection,'Vignettes',(5,9,5),(0,0,0),n)
    scene.camera = cam
    rot = cam.rotation_euler.to_quaternion()
    cam.location = rot @ Vector((0,0,20))
    scene.render.film_transparent = True
    scene.display.shading.show_shadows = False
    bpy.context.view_layer.update()
    for i,ob in enumerate(assets):
        corners = [rot.inverted() @ Vector(v) for v in ob.bound_box]
        lo = Vector(map_min(corners))
        hi = Vector(map_max(corners))
        scale = .90/max((hi-lo)[:2])
        ob.scale = (scale,)*3
        ob.location = rot @ (Vector((i%n+.5-n/2,n/2-.5-i//n,0))-(lo+hi)*(scale/2))
    path = CACHE/'variants.png' if targets else OUT/'Catalogue.png'
    render(scene,path,n*size,n*size)
    atlas = bpy.data.images.load(str(path))
    pixels = np.empty(n*size*n*size*4,dtype='f')
    atlas.pixels.foreach_get(pixels)
    pixels = pixels.reshape(n*size,n*size,4)
    for i,ob in enumerate(assets):
        y,x = (n-1-i//n)*size,i%n*size
        tile = pixels[y:y+size,x:x+size].copy()
        assert np.any(tile[:,:,3]>.3),ob.name
        ob.scale = (1,1,1)
        if targets:
            ob = targets[i]
        ob.preview_ensure()
        ob.preview.image_size = (size,size)
        ob.preview.image_pixels_float = tile.ravel()
    bpy.data.images.remove(atlas)
    bpy.data.objects.remove(cam,do_unlink=True)
    scene.render.film_transparent = False
    scene.display.shading.show_shadows = True
    bpy.context.view_layer.update()


def map_min(points):
    return tuple(map(min,zip(*points)))


def map_max(points):
    return tuple(map(max,zip(*points)))

def library():
    scene = bpy.context.scene
    setup(scene,'WhatIf • Collection')
    assets, cats, rows = [], {}, []
    catalogs = ['VERSION 1','']
    for i,category in enumerate(data['categories'],1):
        col = group(scene.collection,f'{i:02} • {category}')
        catalog = str(uuid.uuid5(uuid.NAMESPACE_URL,'whatif/city/'+category))
        cats[category] = (col,catalog)
        catalogs.append(f'{catalog}:{category}:{category}')
    (LIB/'blender_assets.cats.txt').write_text('\n'.join(catalogs)+'\n',encoding='utf8')

    def add(model,geo):
        category,suffix = model['category'], model['suffix']
        label = model['label']+(' • '+suffix if suffix else '')
        col,catalog = cats[category]
        ob = obj(col,label,geo)
        ob['city_type'] = model['type']
        ob['city_props'] = json.dumps(model['props'],ensure_ascii=False)
        ob.asset_mark()
        meta = ob.asset_data
        meta.catalog_id = catalog
        meta.author = 'WhatIf'
        meta.description = label+' • '+category+' • 1 unité = 1 m'
        for tag in ('WhatIf',category,model['type']):
            meta.tags.new(tag)
        assets.append(ob)
        rows.append(dict(nom=ob.name,categorie=category,type=model['type'],parametres=model['props']))
    for mid in data['library']:
        add(models[mid],mesh(mid))
    for fn,label in [('arc_de_triomphe','Arc de triomphe'),('ecole_militaire','École militaire')]:
        g = legacy['Geo']()
        legacy[fn](g)
        add(dict(category='Monuments',type=fn,suffix='',label=label,props={}),g.to_mesh(label))
    (OUT/'Inventaire.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf8')
    thumbnails(scene,assets)

    # La galerie conserve la taille physique, des petits objets devant aux monuments au fond.
    y = 0
    widest = 0
    by_size = sorted(assets,key=lambda o:max(o.dimensions))
    for i in range(0,len(assets),12):
        line = by_size[i:i+12]
        gap = max(.45,max(max(o.dimensions) for o in line)*.07)
        x = sum(o.dimensions.x+gap for o in line)/2
        widest = max(widest,x*2)
        depth = max(o.dimensions.y for o in line)
        for ob in line:
            lo,hi = Vector(map_min(ob.bound_box)),Vector(map_max(ob.bound_box))
            ob.location = (x-hi.x,y-hi.y,-lo.z)
            x -= ob.dimensions.x+gap
        y -= depth+gap
    aim = (0,y*.5,12)
    scene.camera = camera(scene.collection,'Galerie',(0,500,450),aim,max(widest,-y)*1.25)
    scene.render.resolution_x,scene.render.resolution_y = 1800,1200
    view(scene.camera,aim,max(widest,-y)*.73)
    info('WhatIf • Objets à taille réelle. Ouvrir le navigateur d’assets puis Fichier actuel.\n'
         'Pour utiliser ces modèles ailleurs, ajouter le dossier Bibliotheque dans Préférences > Chemins de fichiers > Bibliothèques d’assets.\n'
         'En mode Édition, L sélectionne une pièce sous le pointeur. P permet de la séparer.')
    save(LIB/'WhatIf.blend')

def variants():
    # Un seul représentant de chaque configuration supplémentaire, sur son emplacement réel.
    active = bpy.context.scene
    targets, proxies, cats, rows = [], [], {}, []
    stage = bpy.data.scenes.new('Studio temporaire')
    setup(stage,stage.name)
    for mid,ob in sorted(placed.items()):
        if mid in data['library']:
            continue
        model = models[mid]
        kind = model['type']
        if kind not in cats:
            cats[kind] = str(uuid.uuid5(uuid.NAMESPACE_URL,'whatif/variants/'+kind))
        ob.asset_mark()
        meta = ob.asset_data
        meta.catalog_id = cats[kind]
        meta.description = model['label']+' • '+ob.name
        meta.author = 'WhatIf'
        for tag in ('WhatIf',kind,model['category'],model['label']):
            meta.tags.new(tag)
        targets.append(ob)
        proxies.append(obj(stage.collection,'Modèle',ob.data))
        rows.append(dict(nom=ob.name,categorie=model['category'],type=kind,parametres=model['props']))
    entries = ['VERSION 1','']
    for kind,cid in sorted(cats.items()):
        label = next(m['label'] for m in models if m['type']==kind).replace('/','-')
        entries.append(f'{cid}:Variantes/{label}:{label}')
    (OUT/'blender_assets.cats.txt').write_text('\n'.join(entries)+'\n',encoding='utf8')
    (OUT/'Variantes.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf8')
    print(len(targets),'variantes',flush=True)
    thumbnails(stage,proxies,targets)
    bpy.context.window.scene = active
    for ob in proxies:
        bpy.data.objects.remove(ob,do_unlink=True)
    bpy.data.scenes.remove(stage)
    bpy.context.view_layer.update()


placed = {}
def fit_city(scene,cam):
    # Le cours d'eau traverse le cadre. Tous les autres objets restent dans le champ.
    q = cam.rotation_euler.to_quaternion()
    bpy.context.view_layer.update()
    bounds = [q.inverted() @ (ob.matrix_world @ Vector(c)) for ob in scene.objects
              if ob.get('city_id') and ob['city_type']!='water' for c in ob.bound_box]
    lo,hi = Vector(map_min(bounds)),Vector(map_max(bounds))
    center = q @ ((lo+hi)/2)
    cam.location = center + q @ Vector((0,0,800))
    cam.data.ortho_scale = max(hi.x-lo.x,(hi.y-lo.y)*1.25)*1.12
    return center

def xyz(coord):
    x,y,z = coord
    return (x,-z,y)


def city(file,title,prefix,focus,span):
    layout = layouts[file]
    scene = bpy.context.scene if file=='ma-ville' else bpy.data.scenes.new(title)
    setup(scene,title)
    root = scene.collection
    collections = {}
    def category(key):
        if key not in collections:
            collections[key] = group(root,prefix+' • '+key)
        return collections[key]

    for it in layout['items']:
        m = models[it['model']]
        ob = obj(category(m['category']),prefix+' • '+it['id'],mesh(it['model']))
        placed.setdefault(it['model'],ob)
        ob.location = xyz([it['x'],it['y'],it['z']])
        ob.rotation_euler.z = it['ry']
        ob['city_id'],ob['city_type'] = it['id'],it['type']
        ob['city_props'] = json.dumps(it['props'],ensure_ascii=False)
        if file=='ville-reference' and it['id']==data['flat']['building']:
            inside = category('Appartement de Marc')
            apartment = obj(inside,'Chez Marc',mesh(next(i for i,m in enumerate(models) if m['type']=='appartement-marc')))
            apartment.location = xyz([it['x'],data['flat']['floorY'],it['z']])
            apartment.rotation_euler.z = it['ry']
            apartment['city_type'] = 'appartement-marc'
            inside.hide_viewport = inside.hide_render = True

    sky = layout.get('sky','jour')
    legacy['add_ground'](category('Sol'),layout['items'],legacy['SKY'][sky]['ground'])
    skycol = category('Horizon')
    obj(skycol,prefix+' • Quartiers lointains',mesh(layout['backdrop']))
    skycol.hide_viewport = skycol.hide_render = True
    sun = obj(category('Éclairage'),prefix+' • Soleil',bpy.data.lights.new('Soleil','SUN'))
    sun.data.energy = 3.2
    sun.data.angle = math.radians(4)
    sun.rotation_euler = Vector((60,-40,80)).to_track_quat('Z','Y').to_euler()
    main = camera(category('Caméras'),prefix+' • Vue aérienne',Vector(focus)+Vector((215,-445,415)),focus,span)
    scene.camera = main
    center = fit_city(scene,main)
    scene['focus'] = list(center)
    for name in (['ma-ville','demo-realisateur'] if file=='ma-ville' else [file]):
        source = layouts[name]
        assert source['items']==layout['items']
        for index,shot in enumerate(source.get('camera',{}).get('shots',[]),1):
            for field,suffix in [('from','A'),('to','B')]:
                c = shot[field]
                cam = camera(category('Plans • '+name),f'{name[:3]} {index:02} {suffix} • '+shot['name'],xyz(c['pos']),xyz(c['target']),fov=c['fov'])
                cam['plan'] = json.dumps(shot,ensure_ascii=False)
                cam['extremite'] = field
                cam.data.display_size = .7
    view(main,focus,span*.63)
    scene.display.matcap_ssao_distance = 1.75
    render(scene,OUT/(file+'.png'),1920,1536)
    scene.render.engine = 'CYCLES'
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = .65
    scene.world.color = (.78,.89,1.)
    sun.rotation_euler = Vector((-65,-25,98)).to_track_quat('Z','Y').to_euler()
    sun.data.energy = 3
    sun.data.color = (1,.87,.72)
    if file=='ma-ville':
        detail = camera(category('Caméras'),'MV • Boulangerie',(-40,-39,12),(-19,-20,4))
        detail.data.sensor_fit = 'AUTO'
        detail.data.lens = 34
        scene.camera = detail
        scene.cycles.samples = 12
        scene.cycles.max_bounces = 4
        render(scene,OUT/'Quartier.png',1600,1000)
        scene.camera = main
        scene.render.resolution_x,scene.render.resolution_y = 1920,1536
    scene.cycles.samples = 32
    return scene,main


def cities():
    first = (0,89,13)
    a,cam = city('ma-ville','01 • Ma ville','MV',first,412)
    city('ville-reference','02 • Ville de référence','VR',(-4,115,15),534)
    bpy.context.window.scene = a
    variants()
    view(cam,a['focus'],cam.data.ortho_scale*.69)
    info('Le navigateur d’assets du fichier actuel présente un exemplaire de chaque variante supplémentaire.\n'
         'Les deux villes sont dans le sélecteur de scènes. Les plans de Démo réalisateur partagent la géométrie de Ma ville.\n'
         'A et B indiquent les cadrages fixes de début et de fin. Les données du plan sont conservées dans les propriétés personnalisées.\n'
         'Horizon est désactivé pour faciliter le montage. Réactiver les icônes écran et caméra pour le rendre visible.\n'
         'Dans la ville de référence, masquer VR • haussmann-894 puis activer VR • Appartement de Marc pour entrer dans le logement.')
    save(OUT/'Villes.blend')


if __name__ == '__main__':
    mode = sys.argv[-1]
    if mode=='library':
        library()
    elif mode=='cities':
        cities()
    else:
        raise ValueError(mode)

