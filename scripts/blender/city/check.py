"""Vérifier les deux fichiers après réouverture dans Blender."""
import json
from pathlib import Path
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[3]
out = root/'out/blender/whatif-ville'
source = json.loads((root/'.cache/ville-blender/city.json').read_text('utf8'))
lib = out/'Bibliotheque'


def check_file(path):
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    assert not list(bpy.data.libraries)
    textures = [im for im in bpy.data.images if im.source=='FILE']
    assert textures and all(im.packed_file for im in textures)
    for me in bpy.data.meshes:
        assert len(me.vertices)>0 and len(me.polygons)>0 and len(me.materials)>0,me.name
        assert not me.validate_material_indices(),me.name
        assert not me.validate(),me.name
        if any(m.name.startswith('Enseigne') for m in me.materials):
            assert me.uv_layers.active,me.name
    print(path.name,len(textures),'textures intégrées,',len(bpy.data.meshes),'maillages valides')


check_file(lib/'WhatIf.blend')
cats = {l.split(':')[0] for l in (lib/'blender_assets.cats.txt').read_text('utf8').splitlines() if ':' in l}
assets = [o for o in bpy.data.objects if o.asset_data]
manifest = json.loads((out/'Inventaire.json').read_text('utf8'))
assert len(assets)==len(manifest)
assert {o.name for o in assets}=={m['nom'] for m in manifest}
assert set(source['types']) <= {o['city_type'] for o in assets}
for ob in assets:
    assert ob.asset_data.catalog_id in cats
    assert ob.preview and ob.preview.image_size[0]>=128,ob.name
    assert list(ob.scale)==[1,1,1]
print(len(assets),'assets illustrés,',len(cats),'catalogues,',len(source['types']),'types éditeur')

check_file(out/'Villes.blend')
variants = [o for o in bpy.data.objects if o.asset_data]
expected_ids = {it['model'] for l in source['layouts'] for it in l['items']} - set(source['library'])
catalogs = {l.split(':')[0] for l in (out/'blender_assets.cats.txt').read_text('utf8').splitlines() if ':' in l}
assert len(variants)==len(expected_ids)==len({o.data.name for o in variants})
for ob in variants:
    assert ob.preview and ob.preview.image_size[0]>=128,ob.name
    assert ob.asset_data.catalog_id in catalogs,ob.name
print(len(variants),'variantes illustrées')
for file,name in [('ma-ville','01 • Ma ville'),('ville-reference','02 • Ville de référence')]:
    scene = bpy.data.scenes[name]
    items = json.loads((root/'public/city-layouts'/(file+'.json')).read_text('utf8'))['items']
    objs = [o for o in scene.objects if 'city_id' in o]
    index = {o['city_id']:o for o in objs}
    assert len(items)==len(index)==len(objs)
    for it in items:
        ob = index[it['id']]
        assert ob['city_type']==it['type'] and json.loads(ob['city_props'])==it['props']
        assert (ob.location-Vector((it['x'],-it['z'],it['y']))).length<.00005
        assert abs(ob.rotation_euler.z-it['ry'])<.00001
        assert list(ob.scale)==[1,1,1]
    expected = sum(2*len(l.get('camera',{}).get('shots',[])) for l in source['layouts'] if l['file']==file or (file=='ma-ville' and l['file']=='demo-realisateur'))
    assert sum('plan' in o for o in scene.objects)==expected
    print(name,len(index),'placements et',expected,'cadrages vérifiés')

