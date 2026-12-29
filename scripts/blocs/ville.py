"""Exporte « Ma ville » et l'appartement de Marc en GLB légers pour le style blocs.

blender -b --factory-startup --disable-autoexec out/blender/whatif-ville/Villes.blend -P scripts/blocs/ville.py -- public/blocs

Les objets sont fusionnés par usage : les couleurs unies passent en couleurs de sommets, et seuls restent
séparés les vitres (éteintes / allumées), les lampes, l'eau, les verres transparents et les textures.
"""
import sys
import zlib
from pathlib import Path

import bpy
import numpy as np

SORTIE = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
SORTIE.mkdir(parents=True, exist_ok=True)
EXCLUS = {'MV • Personnages', 'MV • Horizon', 'MV • Sol'}
ILE = (-172.0, 126.0)  # la rivière mesure 578 m : on l'arrête au bord de la ville
CASE = 70.0  # taille des morceaux, pour que Three.js ne dessine que ce qui est à l'écran
VITRINES = ('6A7B8B', '7E92A3', 'CEE2F0', '9BC2E5')


def decrire(m):
    """(couleur linéaire, alpha, émission, texture ?) d'un matériau Principled."""
    if m is None or not m.node_tree:
        return (.6, .6, .6), 1, 0, False
    p = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if p is None:
        return tuple(m.diffuse_color[:3]), 1, 0, False
    base = p.inputs['Base Color']
    return tuple(base.default_value[:3]), p.inputs['Alpha'].default_value, p.inputs['Emission Strength'].default_value, any(n.type == 'TEX_IMAGE' for n in m.node_tree.nodes)


def groupe(m, type_):
    couleur, alpha, emission, texture = decrire(m)
    nom = m.name if m else ''
    if texture:
        return 'Texture ' + nom, couleur
    if type_ == 'water':
        return 'Eau', couleur
    if type_ == 'haussmann' and '2F3946' in nom:
        return 'Vitre', couleur
    if any(v in nom for v in VITRINES):
        return 'Vitrine', couleur
    if type_ in ('street-lamp', 'maison') and ('F6D78F' in nom or 'FFF1C7' in nom):
        return 'Lampe', couleur
    if alpha < .95:
        return 'Verre', couleur
    return 'Solide', couleur


def ilots(faces):
    parent = {}

    def racine(a):
        while parent.setdefault(a, a) != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    for f in faces:
        for v in f[1:]:
            parent[racine(v)] = racine(f[0])
    return [racine(f[0]) for f in faces]


def fusionner(objets, cases):
    """{(groupe, case): [sommets, triangles, couleurs, uv]}"""
    paquets = {}
    for o in objets:
        me = o.data
        me.calc_loop_triangles()
        type_ = o.get('city_type') or ('maison' if o.name == 'Chez Marc' else '')
        co = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', co)
        M = np.array(o.matrix_world)
        co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        if type_ == 'water':
            co[:, 0] = np.clip(co[:, 0], *ILE)
        tri = np.empty(len(me.loop_triangles) * 3, np.int32)
        me.loop_triangles.foreach_get('vertices', tri)
        boucles = np.empty(len(me.loop_triangles) * 3, np.int32)
        me.loop_triangles.foreach_get('loops', boucles)
        poly = np.empty(len(me.loop_triangles), np.int32)
        me.loop_triangles.foreach_get('polygon_index', poly)
        mat = np.empty(len(me.polygons), np.int32)
        me.polygons.foreach_get('material_index', mat)
        tri, boucles, mat = tri.reshape(-1, 3), boucles.reshape(-1, 3), mat[poly]
        if np.linalg.det(M[:3, :3]) < 0:
            tri, boucles = tri[:, ::-1], boucles[:, ::-1]
        uv = None
        if me.uv_layers:
            uv = np.empty(len(me.loops) * 2, np.float32)
            me.uv_layers.active.data.foreach_get('uv', uv)
            uv = uv.reshape(-1, 2)
        case = tuple(np.floor(co.mean(0)[:2] / CASE).astype(int)) if cases else (0, 0)
        for i in np.unique(mat):
            m = o.material_slots[i].material if i < len(o.material_slots) else None
            nom, couleur = groupe(m, type_)
            choix = mat == i
            t, b = tri[choix], boucles[choix]
            parts = [(nom, np.ones(len(t), bool))]
            if nom == 'Vitre':
                r = ilots(t.tolist())
                allume = np.array([zlib.crc32(f'{o.name}{x}'.encode()) % 100 < 34 for x in r])
                parts = [('Vitre', ~allume), ('Vitre allumée', allume)]
            for n, k in parts:
                if not k.any():
                    continue
                texture = n.startswith('Texture')
                cle = (n, case if n == 'Solide' else (0, 0), m if texture else None)
                p = paquets.setdefault(cle, [[], [], [], [], 0])
                if texture:
                    s = co[t[k].ravel()]
                    p[1].append(np.arange(len(s)).reshape(-1, 3) + p[4])
                    p[3].append(uv[b[k].ravel()] if uv is not None else np.zeros((len(s), 2), np.float32))
                else:
                    u, inv = np.unique(t[k].ravel(), return_inverse=True)
                    s = co[u]
                    p[1].append(inv.reshape(-1, 3) + p[4])
                p[0].append(s)
                p[2].append(np.repeat([[*couleur, 1]], len(s), 0).astype(np.float32))
                p[4] += len(s)
    return paquets


def exporter(objets, fichier, cases):
    sc = bpy.data.scenes.new('Export ' + fichier)
    bpy.context.window.scene = sc
    total = 0
    materiaux = {}
    for (nom, case, m), (s, t, c, uv, _) in fusionner(objets, cases).items():
        s, t, c = np.concatenate(s), np.concatenate(t), np.concatenate(c)
        me = bpy.data.meshes.new(nom)
        me.from_pydata(s.tolist(), [], t.tolist())
        if uv:
            couche = me.uv_layers.new(name='UV')
            u = np.concatenate(uv)
            idx = np.empty(len(me.loops), np.int32)
            me.loops.foreach_get('vertex_index', idx)
            couche.data.foreach_set('uv', u[idx].ravel())
        if m is None:
            a = me.color_attributes.new('Couleur', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', c.ravel())
            me.color_attributes.active_color = a
            m = materiaux.get(nom)
            if m is None:
                m = materiaux[nom] = bpy.data.materials.new('B • ' + nom)
        me.materials.append(m)
        o = bpy.data.objects.new(f'{nom} {case[0]} {case[1]}' if cases else nom, me)
        o['groupe'] = nom
        sc.collection.objects.link(o)
        total += len(t)
    bpy.ops.export_scene.gltf(filepath=str(SORTIE / fichier), export_format='GLB', use_active_scene=True, export_normals=False,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_extras=True, export_animations=False, export_image_format='AUTO')
    print('EXPORT', fichier, total, 'triangles', len(sc.objects), 'objets', round((SORTIE / fichier).stat().st_size / 1e6, 1), 'Mo', sorted({o['groupe'] for o in sc.objects}))


ville = bpy.data.scenes['01 • Ma ville']
objets = [o for c in ville.collection.children if c.name not in EXCLUS for o in c.all_objects if o.type == 'MESH']
exporter(objets, 'ville.glb', True)
exporter([bpy.data.objects['Chez Marc']], 'chez-marc.glb', False)
sol = bpy.data.objects.get('Sol')
print('SOL', sol and [decrire(s.material)[0] for s in sol.material_slots], sol and list(sol.dimensions))
