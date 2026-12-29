"""
Construit la ville de référence (public/city-layouts/ville-reference.json) dans Blender.

Reprend en low-poly les mêmes assets que le rendu Three.js (src/assets/city/registry.tsx) :
mêmes dimensions, mêmes couleurs, même placement. Un objet Blender par objet du monde, rangé
dans une collection par type, et une caméra par cadrage de référence (shots.ts, plans extérieurs).

Repères : Three.js est Y-haut, façades vers -z. Blender est Z-haut : (x, y, z) Three -> (x, -z, y),
ry Three -> rotation Z Blender ; les façades regardent donc +Y local.

Couche « Paris » (par défaut, --no-paris pour la ville seule) : Seine prolongée avec quais, ponts et pont d'Iéna,
Champ-de-Mars et École militaire derrière la tour Eiffel (agrandie à 160 m), place de l'Étoile et Arc de triomphe
sur l'autre rive avec ses 12 avenues, quartiers haussmanniens jusqu'à l'horizon, caméras drone (dont un survol animé).

Utilisation (sans interface) :
  blender -b -P scripts/blender/ville-reference.py -- --out out/blender/ville-reference.blend
      [--render out/blender/previews] [--only drone/seine-arc,drone/etoile] [--landscape] [--scale 50] [--no-paris]
Dans Blender (onglet Scripting) : ouvrir ce fichier et Exécuter ; la ville est construite dans la scène courante.
"""
import bmesh
import bpy
import json
import math
import os
import sys
from contextlib import contextmanager
from mathutils import Matrix, Vector, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
LAYOUT = os.path.join(ROOT, "public", "city-layouts", "ville-reference.json")

PAL = dict(
    cream="#e4d6bb", stone="#c9bb9e", stoneDark="#9c8e74", zinc="#6f7c8c", zincDark="#56616e", slate="#3d4552",
    brick="#a5674a", terracotta="#b65a3a", iron="#23272b", glass="#2b3644", glassLit="#ffcf80", frame="#efe9dc",
    tire="#1b1c1e", rim="#9aa3ab", chrome="#c9ced3", wood="#7a5a3c", hull="#1f2a30", white="#f2f0ea",
    eiffel="#6b4a35", light="#fff1c8", tail="#d8291c",
)

# Three (x, y-haut, z) -> Blender (x, -z, y)
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


# ---------------------------------------------------------------- utilitaires

def seeded(seed):
    """mulberry32, identique à `seeded` de src/assets/kit.tsx."""
    state = [seed & 0xFFFFFFFF]

    def imul(a, b):
        return (a * b) & 0xFFFFFFFF

    def rnd():
        s = (state[0] + 0x6D2B79F5) & 0xFFFFFFFF
        state[0] = s
        t = imul(s ^ (s >> 15), 1 | s)
        t = ((t + imul(t ^ (t >> 7), 61 | t)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return rnd


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(srgb_to_linear(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))


def shade(h, k):
    h = h.lstrip("#")
    r, g, b = (min(255, int(int(h[i:i + 2], 16) * k)) for i in (0, 2, 4))
    return f"#{r:02x}{g:02x}{b:02x}"


def rot(r):
    """Rotation d'Euler Three.js (ordre XYZ : Rx · Ry · Rz)."""
    if not r:
        return Matrix.Identity(4)
    return Matrix.Rotation(r[0], 4, "X") @ Matrix.Rotation(r[1], 4, "Y") @ Matrix.Rotation(r[2], 4, "Z")


def trs(p=(0, 0, 0), r=None, s=(1, 1, 1)):
    if not isinstance(s, (tuple, list)):
        s = (s, s, s)
    S = Matrix.Diagonal((s[0], s[1], s[2], 1))
    return Matrix.Translation(p) @ rot(r) @ S


_MATS = {}


def material(color, metal=False, emit=0.0, alpha=1.0):
    key = (color.lower(), bool(metal), round(emit, 2), round(alpha, 2))
    if key in _MATS:
        return _MATS[key]
    name = f"{color.lower()}{'-metal' if metal else ''}{f'-e{emit:.1f}' if emit else ''}{f'-a{alpha:.2f}' if alpha < 1 else ''}"
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    if hasattr(m, "use_nodes") and not m.node_tree:
        m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    rgb = hex_rgb(color)
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Roughness"].default_value = 0.45 if metal else 0.85
    bsdf.inputs["Metallic"].default_value = 0.4 if metal else 0.0
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*rgb, 1)
        bsdf.inputs["Emission Strength"].default_value = emit
    if alpha < 1:
        bsdf.inputs["Alpha"].default_value = alpha
        bsdf.inputs["Roughness"].default_value = 0.2
    m.diffuse_color = (*rgb, alpha)
    add_fog(m)
    _MATS[key] = m
    return m


FOG = (350.0, 2600.0, 0.85, "#dcdcd4")  # brume de distance : début, fin (m), opacité max, couleur


def add_fog(m):
    """Brume de distance dans le matériau (remplace le fog de Three.js ; la brume volumétrique d'Eevee rend noir)."""
    nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    if not out.inputs["Surface"].links:
        return
    src = out.inputs["Surface"].links[0].from_socket
    cam = nt.nodes.new("ShaderNodeCameraData")
    rng = nt.nodes.new("ShaderNodeMapRange")
    rng.clamp = True
    rng.inputs["From Min"].default_value, rng.inputs["From Max"].default_value = FOG[0], FOG[1]
    rng.inputs["To Min"].default_value, rng.inputs["To Max"].default_value = 0.0, FOG[2]
    nt.links.new(cam.outputs["View Distance"], rng.inputs["Value"])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*hex_rgb(FOG[3]), 1)
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(rng.outputs["Result"], mix.inputs[0])
    nt.links.new(src, mix.inputs[1])
    nt.links.new(em.outputs["Emission"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])


# ---------------------------------------------------------------- constructeur de maillage

class Geo:
    """Accumule des primitives (en repère Three.js) dans un seul bmesh, avec une pile de transformations."""

    def __init__(self):
        self.bm = bmesh.new()
        self.mats = []
        self.stack = [Matrix.Identity(4)]

    @contextmanager
    def at(self, p=(0, 0, 0), r=None, s=(1, 1, 1)):
        self.stack.append(self.stack[-1] @ trs(p, r, s))
        try:
            yield
        finally:
            self.stack.pop()

    def _mat(self, c, metal=False, e=0.0, o=1.0):
        m = material(c, metal, e, o)
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def _finish(self, verts, local, c, metal=False, e=0.0, o=1.0):
        bmesh.ops.transform(self.bm, matrix=self.stack[-1] @ local, verts=verts)
        idx = self._mat(c, metal, e, o)
        for f in {f for v in verts for f in v.link_faces}:
            f.material_index = idx

    def box(self, p, s, c, r=None, metal=False, e=0.0, o=1.0):
        verts = bmesh.ops.create_cube(self.bm, size=1)["verts"]
        self._finish(verts, trs(p, r, s), c, metal, e, o)

    def cyl(self, p, rad, h, c, r=None, seg=14, rad2=None, metal=False, e=0.0, caps=True):
        verts = bmesh.ops.create_cone(self.bm, cap_ends=caps, segments=seg, radius1=rad, radius2=rad if rad2 is None else rad2, depth=h)["verts"]
        # le cône Blender est le long de Z (bas = radius1) ; on le redresse le long de Y (Three)
        self._finish(verts, trs(p, r) @ Matrix.Rotation(-math.pi / 2, 4, "X"), c, metal, e)

    def cone(self, p, rad, h, c, seg=8, r=None):
        self.cyl(p, rad, h, c, r=r, seg=seg, rad2=0)

    def ball(self, p, rad, c, s=None, detail=1, e=0.0):
        verts = bmesh.ops.create_icosphere(self.bm, subdivisions=detail + 1, radius=1)["verts"]
        sc = (s[0] * rad, s[1] * rad, s[2] * rad) if s else (rad, rad, rad)
        self._finish(verts, trs(p, None, sc), c, e=e)

    def flat(self, p, sx, sz, c):
        """Plan horizontal (planeGeometry couché), centré en p."""
        x, z = sx / 2, sz / 2
        vs = [self.bm.verts.new(Vector(v)) for v in ((-x, 0, -z), (-x, 0, z), (x, 0, z), (x, 0, -z))]
        self.bm.faces.new(vs)
        self._finish(vs, Matrix.Translation(p), c)

    def poly(self, rings, c, local=Matrix.Identity(4), cap=True):
        """Prisme / tronc à partir d'anneaux de points (bas -> haut)."""
        layers = [[self.bm.verts.new(Vector(v)) for v in ring] for ring in rings]
        n = len(layers[0])
        for a, b in zip(layers, layers[1:]):
            for i in range(n):
                j = (i + 1) % n
                self.bm.faces.new((a[i], a[j], b[j], b[i]))
        if cap:
            self.bm.faces.new(list(reversed(layers[0])))
            self.bm.faces.new(layers[-1])
        verts = [v for l in layers for v in l]
        self._finish(verts, local, c)

    def prism(self, p, s, c, r=None):
        """Prisme triangulaire du kit : base 1 × 1 (x), faîte en y = 1, long de 1 selon z."""
        ring = lambda z: [(-0.5, 0, z), (0.5, 0, z), (0, 1, z)]
        layers = [[self.bm.verts.new(Vector(v)) for v in ring(z)] for z in (-0.5, 0.5)]
        a, b = layers
        for i in range(3):
            j = (i + 1) % 3
            self.bm.faces.new((a[i], b[i], b[j], a[j]))
        self.bm.faces.new(a)
        self.bm.faces.new(list(reversed(b)))
        self._finish(a + b, trs(p, r, s), c)

    def mansard(self, p, s, c):
        """Toit mansardé : pyramide tronquée à base carrée 1 × 1, haut 1."""
        t = 0.36 / math.sqrt(2)
        self.poly([[(-0.5, 0, -0.5), (0.5, 0, -0.5), (0.5, 0, 0.5), (-0.5, 0, 0.5)],
                   [(-t, 1, -t), (t, 1, -t), (t, 1, t), (-t, 1, t)]], c, trs(p, None, s))

    def beam(self, a, b, w, c, metal=False):
        a, b = Vector(a), Vector(b)
        d = b - a
        L = d.length
        if L < 1e-6:
            return
        q = Vector((0, 1, 0)).rotation_difference(d.normalized())
        verts = bmesh.ops.create_cube(self.bm, size=1)["verts"]
        local = Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((w, L, w, 1))
        self._finish(verts, local, c, metal)

    def arc(self, center, radius, tube, c, steps=10):
        """Demi-tore (arche) dans le plan YZ, ouvert vers le bas."""
        pts = [Vector((0, center[1] + math.sin(math.pi * i / steps) * radius, center[2] - math.cos(math.pi * i / steps) * radius)) for i in range(steps + 1)]
        for a, b in zip(pts, pts[1:]):
            self.beam(a, b, tube * 2, c)

    def to_mesh(self, name):
        bmesh.ops.transform(self.bm, matrix=C, verts=self.bm.verts)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        return me


# ---------------------------------------------------------------- sol et rues

ASPHALT, PAINT = "#3c3d42", "#ece6d6"


def road(g, width=10, length=30, parking=True, **_):
    g.flat((0, 0.01, 0), width, length, ASPHALT)
    dashes = max(1, int(length // 6))
    for i in range(dashes):
        g.flat((0, 0.02, -length / 2 + (i + 0.5) * (length / dashes)), 0.14, 3, PAINT)
    if parking and width >= 9:
        for s in (-1, 1):
            g.flat((s * (width / 2 - 1.8), 0.02, 0), 0.1, length, "#d8d2c2")


def intersection(g, width=10, depth=10, crosswalks=True, **_):
    g.flat((0, 0.012, 0), width, depth, ASPHALT)
    if crosswalks:
        for s in (-1, 1):
            for i in range(int(width // 0.9)):
                g.flat((-width / 2 + 0.45 + i * 0.9, 0.022, s * (depth / 2 - 1.5)), 0.45, 2.4, "#f1ece0")
            for i in range(int(depth // 0.9)):
                g.flat((s * (width / 2 - 1.5), 0.022, -depth / 2 + 0.45 + i * 0.9), 2.4, 0.45, "#f1ece0")


def sidewalk(g, width=46, depth=42, color=PAL["stone"], **_):
    h = 0.15
    g.box((0, h / 2, 0), (width, h, depth), color)
    g.box((0, (h - 0.012) / 2, 0), (width + 0.25, h - 0.012, depth + 0.25), "#b9ad93")


def grass(g, width=20, depth=20, color="#6f9a52", **_):
    g.box((0, 0.17, 0), (width, 0.06, depth), color)


def plaza(g, width=20, depth=20, color="#d6c9ad", **_):
    g.box((0, 0.16, 0), (width, 0.04, depth), color)
    for i in range(int(width // 2)):
        g.flat((-width / 2 + 1 + i * 2, 0.185, 0), 0.04, depth, "#bfb194")


def water(g, width=60, depth=30, color="#2f5468", **_):
    g.flat((0, -0.6, 0), width, depth, color)
    for s in (-1, 1):
        g.box((0, -0.25, s * (depth / 2 + 0.75)), (width, 0.9, 1.5), PAL["stoneDark"])


def bridge(g, length=56, width=16, arches=3, stone="#c9bb9e", **_):
    span = length / arches
    g.box((0, -0.6, 0), (width, 1.6, length), stone)
    g.box((0, 0.19, 0), (width - 6, 0.02, length), ASPHALT)
    for s in (-1, 1):
        g.box((s * (width / 2 - 1.5), 0.2, 0), (3, 0.1, length), PAL["stone"])
        g.box((s * (width / 2 - 0.2), 0.75, 0), (0.4, 1.0, length), stone)
        for i in range(arches + 1):
            with g.at((s * (width / 2 - 0.2), 0.25, -length / 2 + i * span)):
                g.cyl((0, 0.9, 0), 0.07, 3.2, "#2f3a3a")
                g.box((0, 2.6, 0), (0.35, 0.45, 0.35), "#f6d890", e=0.3)
    for i in range(arches + 1):
        g.box((0, -3.5, -length / 2 + i * span), (width + 1, 5, 3), PAL["stoneDark"])
    for i in range(arches):
        for x in (-width / 2 + 0.9, width / 2 - 0.9):
            with g.at((x, 0, 0)):
                g.arc((0, -1.4, -length / 2 + (i + 0.5) * span), span / 2 - 1.5, 0.9, stone)


# ---------------------------------------------------------------- bâtiments

FLOOR_H, GROUND_H = 3.1, 4.2


def haussmann(g, width=14, depth=12, floors=5, stone=PAL["cream"], roof=PAL["zinc"], awning="#a8322b", seed=1, corniceOverhang=0.1, **_):
    floors = int(floors)
    cols = max(2, int(width // 2.6))
    wallH = GROUND_H + floors * FLOOR_H
    front = -depth / 2
    rnd = seeded(int(seed))
    [rnd() for _ in range(floors * cols)]
    chim = [0.15 + rnd() * 0.7 for _ in range(3)]
    colX = lambda c: -width / 2 + ((c + 0.5) * width) / cols

    g.box((0, wallH / 2, 0), (width, wallH, depth), stone)
    g.box((0, GROUND_H / 2, front - 0.06), (width, GROUND_H, 0.12), PAL["stoneDark"])
    g.box((0, GROUND_H + 0.15, front - 0.15), (width, 0.3, 0.3), stone)
    for c in range(cols):
        if c == cols // 2:
            g.box((colX(c), 1.9, front - 0.13), (1.9, 3.6, 0.06), "#3a2a22")
        else:
            g.box((colX(c), 1.85, front - 0.13), ((width / cols) * 0.78, 2.9, 0.06), "#6a7c8c")
    if awning:
        g.box((0, GROUND_H - 0.6, front - 0.9), (width - 1, 0.08, 1.8), awning, r=(-0.35, 0, 0))
        g.box((0, GROUND_H - 0.95, front - 1.72), (width - 1, 0.2, 0.08), awning)
    for f in range(floors):
        for c in range(cols):
            y = GROUND_H + f * FLOOR_H + 1.55
            with g.at((colX(c), y, front - 0.04)):
                g.box((0, 0, 0), (1.25, 2.15, 0.08), PAL["frame"])
                g.box((0, 0, -0.03), (1.0, 1.9, 0.06), PAL["glass"])
                g.box((0, 1.2, -0.07), (1.4, 0.16, 0.14), stone)
                g.box((0, 0.25, -0.095), (1.0, 0.055, 0.045), PAL["frame"])
                g.box((0, 0, -0.095), (0.055, 1.9, 0.045), PAL["frame"])
                g.box((0, -1.13, -0.14), (1.5, 0.14, 0.32), stone)
        g.box((0, GROUND_H + f * FLOOR_H, front - 0.1), (width, 0.09, 0.2), stone)
    for f in sorted({b for b in (1, floors - 1) if b > 0}):
        y = GROUND_H + f * FLOOR_H + 0.45
        g.box((0, y, front - 0.45), (width - 0.4, 0.16, 0.9), stone)
        g.box((0, y + 0.95, front - 0.88), (width - 0.4, 0.06, 0.08), PAL["iron"], metal=True)
        g.box((0, y + 0.15, front - 0.88), (width - 0.4, 0.045, 0.06), PAL["iron"], metal=True)
        n = max(2, math.ceil((width - 0.5) / 0.25))
        for i in range(n + 1):
            g.box((-width / 2 + 0.25 + i * (width - 0.5) / n, y + 0.51, front - 0.88), (0.035, 0.85, 0.04), PAL["iron"], metal=True)
        for side in (-1, 1):
            g.box((side * (width / 2 - 0.23), y + 0.95, front - 0.47), (0.05, 0.06, 0.88), PAL["iron"], metal=True)
    g.box((0, wallH - 0.6, front - 0.15), (width + corniceOverhang, 0.12, 0.3), PAL["stoneDark"])
    g.box((0, wallH - 0.25, front - 0.25), (width + 2 * corniceOverhang, 0.5, 0.5), stone)
    g.mansard((0, wallH, 0), (width, 4.2, depth), roof)
    for c in range(cols):
        with g.at((colX(c) * 0.86, wallH + 1.3, front + 1.0)):
            g.box((0, 0, 0), (1.0, 1.5, 0.9), stone)
            g.box((0, 0, -0.46), (0.7, 1.1, 0.04), PAL["glass"])
            g.prism((0, 0.75, 0), (1.2, 0.6, 1.1), roof)
    for i, k in enumerate(chim):
        with g.at((-width / 2 + k * width, wallH + 3.4, (i - 1) * depth * 0.25)):
            g.box((0, 0.6, 0), (1.6, 1.6, 0.7), PAL["brick"])
            for x in (-0.5, 0, 0.5):
                g.box((x, 1.55, 0), (0.18, 0.35, 0.18), PAL["terracotta"])


SHOP_KINDS = {
    "boulangerie": ("#7a4a2a", ("#8a2b2b", "#f1e6cf")), "pharmacie": ("#2f6a4c", ("#2f6a4c", "#e8efe8")),
    "fleuriste": ("#4f7a44", ("#4f7a44", "#f4ecd8")), "librairie": ("#253f6a", ("#253f6a", "#efe6cf")),
    "epicerie": ("#8a2f28", ("#a8322b", "#f2e8d2")), "cafe": ("#2a1f1a", ("#9b2a24", "#f2e6cf")),
    "boutique": ("#1d1d1f", ("#1d1d1f", "#d9cfb8")), "fromagerie": ("#b8913a", ("#b8913a", "#f6efda")),
}


def shop(g, kind="boulangerie", width=8, depth=9, floors=2, stone=PAL["cream"], display=True, **_):
    front_c, aw = SHOP_KINDS.get(kind, SHOP_KINDS["boulangerie"])
    floors = int(floors)
    wallH = 4.2 + floors * 3.1
    front = -depth / 2
    stripes = max(4, round(width / 0.6))
    cols = max(2, int(width // 2.4))
    g.box((0, wallH / 2, 0), (width, wallH, depth), stone)
    g.box((0, 1.8, front - 0.08), (width - 0.3, 3.6, 0.16), front_c)
    g.box((-width * 0.18, 1.55, front - 0.17), (width * 0.52, 2.5, 0.04), "#7f93a4")
    g.box((width * 0.3, 1.25, front - 0.17), (1.0, 2.3, 0.05), "#2a1f1a")
    g.box((width * 0.3, 1.3, front - 0.2), (0.7, 1.6, 0.02), "#7f93a4")
    # enseigne : bandeau + filet clair à la place des lettres
    g.box((0, 3.25, front - 0.18), (width - 0.8, 0.62, 0.06), front_c)
    g.box((0, 3.25, front - 0.215), ((width - 0.8) * 0.7, 0.16, 0.02), "#f2e6cf")
    with g.at((0, 2.85, front - 0.2), (-0.42, 0, 0)):
        sw = (width - 0.3) / stripes
        for i in range(stripes):
            g.box((-width / 2 + 0.15 + (i + 0.5) * sw, 0, -0.75), (sw, 0.05, 1.5), aw[i % 2])
        g.box((0, -0.12, -1.5), (width - 0.3, 0.22, 0.04), aw[0])
    for f in range(floors):
        for c in range(cols):
            x = -width / 2 + ((c + 0.5) * width) / cols
            with g.at((x, 4.2 + f * 3.1 + 1.5, front - 0.04)):
                g.box((0, 0, 0), (1.15, 2.0, 0.08), PAL["frame"])
                g.box((0, 0, -0.03), (0.92, 1.76, 0.05), PAL["glass"])
                g.box((0, -1.05, -0.12), (1.3, 0.1, 0.25), PAL["iron"])
    g.box((0, wallH - 0.2, front - 0.2), (width + 0.1, 0.4, 0.4), stone)
    g.mansard((0, wallH, 0), (width, 2.6, depth), PAL["zinc"])
    if display and kind == "pharmacie":
        with g.at((width / 2 - 0.4, 3.4, front - 0.6)):
            g.box((0, 0, 0.3), (0.06, 0.06, 0.6), PAL["iron"])
            g.box((0, 0, 0), (0.12, 0.62, 0.2), "#2fbf6a", e=1.5)
            g.box((0, 0, 0), (0.12, 0.2, 0.62), "#2fbf6a", e=1.5)
    if display and kind in ("fleuriste", "epicerie", "fromagerie"):
        for i in (-1, 0, 1):
            with g.at((-width * 0.18 + i * 1.1, 0, front - 0.75)):
                g.box((0, 0.35, 0), (0.9, 0.7, 0.6), PAL["wood"])
                for j in range(6):
                    if kind == "fleuriste":
                        col = ["#d9546b", "#f0c24a", "#e8e2f0", "#c04a8a"][(i + j) & 3]
                    elif kind == "fromagerie":
                        col = "#e8c46a"
                    else:
                        col = ["#d24a2a", "#e8b23a", "#7aa84a"][(i + j) % 3]
                    g.ball((-0.3 + (j % 3) * 0.3, 0.78, -0.15 + (j // 3) * 0.3), 0.13, col, detail=0)
    if display and kind == "cafe":
        for s in (-1, 1):
            with g.at((s * width * 0.28, 0, front - 1.1)):
                g.cyl((0, 0.72, 0), 0.32, 0.04, "#d7bd8e")
                g.cyl((0, 0.36, 0), 0.03, 0.72, PAL["iron"])
                for c in (-1, 1):
                    g.box((c * 0.5, 0.45, 0), (0.36, 0.05, 0.36), "#9b2a24")
    if display and kind == "boulangerie":
        g.box((-width * 0.18, 0.55, front - 0.32), (width * 0.5, 0.25, 0.2), "#d9a24a")


def tower(g, height=90, width=20, depth=20, color="#6f8aa8", style="bandes", **_):
    tiers = [(1, 0.55), (0.78, 0.3), (0.56, 0.15)] if style == "gradins" else [(1, 1)]
    base = 0
    g.box((0, 2.5, 0), (width + 2, 5, depth + 2), "#3d4552")
    g.box((0, 2.4, -depth / 2 - 1.02), (width * 0.6, 3.6, 0.04), "#9fc0d8")
    for scale, share in tiers:
        h = (height - 5) * share
        w, d = width * scale, depth * scale
        y0 = 5 + base
        base += h
        g.box((0, y0 + h / 2, 0), (w, h, d), color, metal=True)
        if style != "verre":
            for f in range(int(h // 3.8)):
                g.box((0, y0 + (f + 1) * 3.8, 0), (w + 0.25, 0.35, d + 0.25), "#d9dde2")
        for sx in (-1, 1):
            for sz in (-1, 1):
                g.box((sx * w / 2, y0 + h / 2, sz * d / 2), (0.6, h, 0.6), "#2b3340")
        if style == "verre":
            for i in range(int(w // 3)):
                g.box((-w / 2 + 1.5 + i * 3, y0 + h / 2, -d / 2 - 0.05), (0.15, h, 0.12), "#9aa6b4")
    g.box((0, height + 1.5, 0), (width * 0.4, 3, depth * 0.4), "#3d4552")
    g.cyl((0, height + 9, 0), 0.25, 12, "#c9ced3", metal=True)
    g.box((0, height + 15.2, 0), (0.5, 0.5, 0.5), PAL["tail"], e=2)


def modern_block(g, width=30, depth=12, floors=8, color="#d6cfc2", accent="#c46a3a", **_):
    floors = int(floors)
    fh = 2.9
    h = 3.5 + floors * fh
    front = -depth / 2
    n = max(2, int(width // 6))
    for i in range(n + 1):
        g.box((-width / 2 + 0.4 + i * (width - 0.8) / n, 1.75, front + 1), (0.6, 3.5, 0.6), "#9a9488")
    g.box((0, 1.75, 1), (width * 0.35, 3.5, depth - 2), "#7f93a4")
    g.box((0, 3.5 + floors * fh / 2, 0), (width, floors * fh, depth), color)
    for f in range(floors):
        y = 3.5 + f * fh
        g.box((0, y + 1.5, front - 0.02), (width - 0.6, 1.4, 0.05), "#5d6a78")
        g.box((0, y + 0.1, front - 0.7), (width, 0.18, 1.4), "#e6e0d4")
        g.box((0, y + 0.65, front - 1.38), (width, 0.9, 0.06), accent if f % 2 else "#e6e0d4")
    g.box((0, h + 0.3, 0), (width + 0.3, 0.6, depth + 0.3), "#9a9488")
    g.box((width * 0.25, h + 1.6, 1), (3, 2.2, 3), "#9a9488")


def eiffel(g, height=110, color=PAL["eiffel"], **_):
    H1, H2, H3, B0, B1, B2, B3, LEG0, LEG1 = 21, 38, 90, 31, 17, 9, 1.6, 8, 5.5
    segs = []

    def section(cx0, cz0, h0, y0, cx1, cz1, h1, y1, n, w):
        ease = lambda f: 1 - (1 - f) ** 1.35

        def at(f):
            return cx0 + (cx1 - cx0) * ease(f), cz0 + (cz1 - cz0) * ease(f), h0 + (h1 - h0) * f, y0 + (y1 - y0) * f

        def corner(cx, cz, h, y, i):
            return (cx + (1 if i & 1 else -1) * h, y, cz + (1 if i & 2 else -1) * h)

        for k in range(n):
            ax, az, ah, ay = at(k / n)
            bx, bz, bh, by = at((k + 1) / n)
            A = [corner(ax, az, ah, ay, i) for i in (0, 1, 3, 2)]
            B = [corner(bx, bz, bh, by, i) for i in (0, 1, 3, 2)]
            for i in range(4):
                j = (i + 1) % 4
                segs.extend([(A[i], B[i], w), (A[i], B[j], w * 0.45), (A[j], B[i], w * 0.45), (B[i], B[j], w * 0.6)])

    for sx in (-1, 1):
        for sz in (-1, 1):
            section(sx * B0, sz * B0, LEG0 / 2, 0, sx * B1, sz * B1, LEG1 / 2, H1, 6, 0.55)
            section(sx * B1, sz * B1, LEG1 / 2, H1, sx * B2, sz * B2, 2.6, H2, 5, 0.45)
    section(0, 0, B2 + 2.6, H2, 0, 0, B3, H3, 12, 0.5)
    r = B0 - LEG0 / 2 - 3
    for axis in "xz":
        for side in (-1, 1):
            N = 14
            for i in range(N):
                def p(a):
                    u = -math.cos(a) * r
                    y = 4 + math.sin(a) * (H1 - 7)
                    return (u, y, side * (B0 - 6)) if axis == "x" else (side * (B0 - 6), y, u)
                segs.append((p(i / N * math.pi), p((i + 1) / N * math.pi), 0.7))
    with g.at(s=height / 100):
        for a, b, w in segs:
            g.beam(a, b, w, color, metal=True)
        g.box((0, H1 + 1.1, 0), (2 * B1 + 4, 2.2, 2 * B1 + 4), color)
        g.box((0, H2 + 0.9, 0), (2 * B2 + 7, 1.8, 2 * B2 + 7), color)
        g.box((0, H3 + 1.6, 0), (4.2, 3.2, 4.2), color)
        g.box((0, H3 + 4, 0), (2.4, 1.6, 2.4), color)
        g.box((0, H3 + 7.5, 0), (0.35, 6, 0.35), PAL["chrome"], metal=True)
        g.ball((0, H3 + 10.6, 0), 0.6, "#5a1a14", detail=0)


# ---------------------------------------------------------------- véhicules et bateaux

def wheel(g, p, r):
    g.cyl(p, r, 0.22, PAL["tire"], r=(0, 0, math.pi / 2), seg=12)
    g.cyl((p[0] + (0.115 if p[0] > 0 else -0.115), p[1], p[2]), r * 0.55, 0.02, PAL["rim"], r=(0, 0, math.pi / 2), seg=10, metal=True)


def car(g, color="#b8322a", variant="berline", **_):
    small, van = variant == "citadine", variant == "utilitaire"
    L = 3.6 if small else 4.8 if van else 4.4
    W = 1.65 if small else 1.8
    body = "#1d1d1f" if variant == "taxi" else color
    r = 0.3 if small else 0.34
    top = 2.0 if van else 0.95
    cabL = 2.1 if small else 1.4 if van else 2.3
    cabZ = 0.15 if small else -L / 2 + 0.9 if van else 0.2
    wz = L / 2 - (0.65 if small else 0.8)
    g.box((0, (0.32 + top) / 2, 0.35 if van else 0), (W, top - 0.32, L - 0.7 if van else L), body)
    if van:
        g.box((0, 0.65, -L / 2 + 0.4), (W, 0.66, 0.8), body)
        g.box((0, 1.55, -L / 2 + 0.95), (W - 0.1, 0.65, 0.12), PAL["glass"])
        for s in (-1, 1):
            g.box((s * (W / 2 + 0.015), 1.54, -1.4), (0.035, 0.57, 0.95), PAL["glass"])
    else:
        g.box((0, top + 0.27, cabZ), (W - 0.14, 0.54, cabL), PAL["glass"])
        g.box((0, top + 0.57, cabZ + 0.05), (W - 0.1, 0.07, cabL - 0.25), body)
        for s in (-1, 1):
            g.box((s * (W / 2 - 0.08), top + 0.27, cabZ), (0.05, 0.54, 0.12), body)
            g.box((s * (W / 2 + 0.06), top + 0.1, cabZ - cabL / 2 + 0.15), (0.12, 0.08, 0.14), body)
    g.box((0, 0.66, -L / 2 - 0.045), (W * 0.38, 0.16, 0.045), PAL["iron"])
    for z in (-1, 1):
        g.box((0, 0.42, z * (L / 2 + 0.03)), (W - 0.1, 0.16, 0.08), PAL["chrome"], metal=True)
        g.box((0, 0.44, z * (L / 2 + 0.08)), (0.46, 0.11, 0.025), PAL["white"])
    for s in (-1, 1):
        g.box((s * (W / 2 - 0.25), 0.72, -L / 2 - 0.02), (0.32, 0.14, 0.05), PAL["light"])
        g.box((s * (W / 2 - 0.22), 0.75, L / 2 + 0.02), (0.26, 0.12, 0.05), PAL["tail"])
    if variant == "taxi":
        g.box((0, top + 0.69, cabZ), (0.55, 0.16, 0.22), PAL["white"], e=0.5)
        g.box((0, 0.66, 0), (W + 0.01, 0.06, L * 0.6), PAL["white"])
    for sx in (-1, 1):
        for sz in (-1, 1):
            wheel(g, (sx * (W / 2 - 0.05), r, sz * wz), r)


def barge(g, hull=PAL["hull"], cabin="#e8e2d2", trim="#7a2e2a", plants=True, length=26, **_):
    L, W = length, 5
    g.box((0, 0.2, 0), (W, 2.4, L), hull)
    g.prism((0, 0.2, -L / 2), (W, 2.2, 2.4), hull, r=(-math.pi / 2, 0, 0))
    g.box((0, 1.44, 0), (W + 0.04, 0.12, L), trim)
    g.box((0, 2.35, 2), (W - 1, 1.7, L * 0.55), cabin)
    g.box((0, 3.25, 2), (W - 0.8, 0.12, L * 0.55 + 0.3), trim)
    for s in (-1, 1):
        for i in range(6):
            g.box((s * (W / 2 - 0.49), 2.45, 2 - L * 0.24 + i * L * 0.095), (0.04, 0.7, 0.9), PAL["glass"])
        g.box((s * (W / 2 - 0.1), 1.85, -L / 2 + 3), (0.05, 0.5, 6), PAL["iron"])
    g.box((0, 3.3, L / 2 - 2.2), (2.6, 1.6, 2.2), cabin)
    g.box((0, 3.6, L / 2 - 3.32), (2.3, 0.6, 0.04), PAL["glass"])
    g.box((0, 4.15, L / 2 - 2.2), (2.9, 0.1, 2.5), trim)
    if plants:
        for i, k in enumerate((-0.42, -0.36, -0.3)):
            with g.at(((i - 1) * 1.2, 1.5, k * L)):
                g.box((0, 0.25, 0), (0.6, 0.5, 0.6), PAL["terracotta"])
                g.ball((0, 0.85, 0), 0.55, ["#4f7a34", "#5e8f3c", "#3f6a2c"][i], detail=0)


def tour_boat(g, hull=PAL["white"], roof=PAL["white"], **_):
    L, W = 30, 6
    g.box((0, 0.3, 0), (W, 1.8, L), hull)
    g.prism((0, 0.3, -L / 2), (W, 2.6, 1.8), hull, r=(-math.pi / 2, 0, 0))
    g.box((0, 1.15, 0), (W + 0.04, 0.12, L), "#2b3a55")
    g.box((0, 2.25, 1), (W - 0.6, 2, L - 6), "#5f86a6", o=0.45)
    for i in range(9):
        for s in (-1, 1):
            g.box((s * 1.3, 1.65, -9 + i * 2.6), (1.6, 0.5, 0.5), "#b8322a")
    for i in range(7):
        for s in (-1, 1):
            g.box((s * (W / 2 - 0.3), 2.25, -11 + i * 4), (0.1, 2, 0.1), roof)
    g.box((0, 3.3, 1), (W - 0.4, 0.14, L - 5.6), roof)
    g.box((0, 3.75, -10), (2.4, 0.8, 2.2), roof)
    g.box((0, 3.8, -11.12), (2.1, 0.45, 0.04), PAL["glass"])
    for s in (-1, 1):
        g.box((s * (W / 2 - 0.08), 1.65, L / 2 - 1.6), (0.05, 0.5, 3), PAL["iron"])
    g.box((0, 2.2, L / 2 - 0.4), (0.05, 2, 0.05), PAL["iron"])
    g.box((0, 2.95, L / 2 - 0.05), (0.02, 0.5, 0.7), "#2b3a7a")


# ---------------------------------------------------------------- nature et mobilier

def tree(g, height=4.8, foliage="#608451", trunk="#866247", seed=5, **_):
    rnd = seeded(int(seed))
    g.cyl((0, height * 0.3, 0), height * 0.035, height * 0.6, trunk, seg=7)
    for i in range(7):
        a = i * 2.4
        dist = (0.3 + rnd() * 0.3) * height * 0.25
        y = height * (0.64 + rnd() * 0.16)
        g.ball((math.cos(a) * dist, y, math.sin(a) * dist), height * (0.2 + rnd() * 0.05), foliage, s=(1, 1.15, 1))


def hedge(g, color="#577b4d", width=2.6, height=1.1, **_):
    g.box((0, 0.06, 0), (width + 0.1, 0.12, 0.8), "#8c8471")
    g.box((0, height / 2 + 0.12, 0), (width, height, 0.7), color)
    for z in (-0.38, 0.38):
        g.box((0, 0.14, z), (width + 0.12, 0.14, 0.08), "#c8b595")


def fountain(g, color="#b9ad93", flow=1, **_):
    g.cyl((0, 0.09, 0), 1.3, 0.18, color, seg=20)
    g.cyl((0, 0.2, 0), 1.13, 0.08, "#70a4b1", seg=24)
    g.cyl((0, 0.25, 0), 1.31, 0.22, color, seg=24, caps=False)
    g.cyl((0, 0.54, 0), 0.18, 0.72, color)
    g.cyl((0, 0.93, 0), 0.58, 0.12, color, seg=16)
    g.cyl((0, 1.07, 0), 0.07, 0.25, color)
    if flow:
        g.cyl((0, 1.34, 0), 0.025, 0.38, "#b1dfdd")
        for i in range(8):
            a = i * math.pi / 4
            g.cyl((math.sin(a) * 0.48, 0.58, math.cos(a) * 0.48), 0.013, 0.68, "#b1dfdd")


def bench(g, color="#8b6041", width=1.9, backrest=True, **_):
    for side in (-1, 1):
        x = side * width * 0.36
        g.box((x, 0.22, 0), (0.11, 0.44, 0.58), PAL["iron"], metal=True)
        g.box((x, 0.55, -0.04), (0.07, 0.05, 0.68), PAL["iron"])
        g.box((x, 0.07, 0), (0.26, 0.08, 0.65), PAL["iron"], metal=True)
        if backrest:
            g.box((x, 0.65, 0.23), (0.07, 0.6, 0.07), PAL["iron"])
    for z in (-0.21, -0.07, 0.07, 0.21):
        g.box((0, 0.45, z), (width, 0.06, 0.12), color)
    if backrest:
        for y in (0.67, 0.85):
            g.box((0, y, 0.26), (width, 0.14, 0.055), color)


def picnic(g, color="#a1764e", **_):
    for z in (-0.54, 0.54):
        with g.at((0, 0, z * 1.5)):
            bench(g, width=2.1, color=color, backrest=False)
    for x in (-0.7, 0.7):
        g.box((x, 0.36, 0), (0.12, 0.72, 0.75), "#354b42")
    for z in (-0.3, -0.1, 0.1, 0.3):
        g.box((0, 0.77, z), (2.2, 0.09, 0.18), color)


def street_lamp(g, color="#314844", height=4.1, **_):
    g.cyl((0, 0.09, 0), 0.22, 0.18, color)
    g.cyl((0, height * 0.42, 0), 0.06, height * 0.84, color)
    g.cyl((0, height * 0.83, 0), 0.14, 0.12, color)
    g.box((0, height - 0.38, 0), (0.33, 0.48, 0.33), "#f6d890", e=0.4)
    for x in (-1, 1):
        for z in (-1, 1):
            g.box((x * 0.17, height - 0.38, z * 0.17), (0.035, 0.52, 0.035), color)
    g.cone((0, height - 0.08, 0), 0.34, 0.23, color, seg=4, r=(0, math.pi / 4, 0))
    g.ball((0, height + 0.08, 0), 0.055, color)


def bollard(g, color="#354b48", height=0.95, **_):
    g.cyl((0, height / 2, 0), 0.065, height, color, seg=8)
    g.cyl((0, 0.05, 0), 0.13, 0.1, color, seg=8)
    g.ball((0, height, 0), 0.085, "#dfd8bc", detail=0)


def trash_bin(g, color="#406959", **_):
    g.cyl((0, 0.46, 0), 0.26, 0.83, color, seg=12)
    g.cyl((0, 0.89, 0), 0.29, 0.08, PAL["iron"], seg=12)
    g.box((0, 0.94, 0), (0.42, 0.035, 0.2), color)
    for i in range(10):
        a = i * math.pi / 5
        g.box((math.sin(a) * 0.26, 0.47, math.cos(a) * 0.26), (0.025, 0.74, 0.025), "#80a18a")
    g.box((0, 0.54, -0.268), (0.16, 0.19, 0.015), "#d4d7be")


def bus_shelter(g, color="#3b5754", **_):
    g.box((0, 0.04, 0), (3.5, 0.08, 1.65), "#a8a49a")
    for x in (-1.55, 1.55):
        g.box((x, 1.2, 0.55), (0.08, 2.4, 0.08), color, metal=True)
    g.box((0, 1.22, 0.58), (3.05, 2.05, 0.035), "#a9cfd0", o=0.32)
    g.box((-1.58, 1.22, 0), (0.035, 2.05, 1.15), "#a9cfd0", o=0.32)
    g.box((0, 2.43, 0), (3.65, 0.12, 1.8), color)
    g.box((0, 2.51, 0), (2.8, 0.04, 1.3), "#6a8c97")
    with g.at((-0.2, 0, 0.05)):
        bench(g, width=2.1, backrest=False)
    g.box((1.35, 1.25, -0.15), (0.34, 1.8, 0.14), color)
    g.box((1.35, 1.4, -0.23), (0.25, 1.2, 0.015), "#f3dab2", e=0.3)


def hydrant(g, color="#b65b47", **_):
    g.cyl((0, 0.07, 0), 0.23, 0.14, "#807d6b", seg=10)
    g.cyl((0, 0.43, 0), 0.13, 0.72, color, seg=10)
    g.ball((0, 0.79, 0), 0.14, color, s=(1, 0.6, 1))
    g.cyl((0, 0.54, 0), 0.08, 0.48, color, r=(0, 0, math.pi / 2), seg=8)
    for x in (-0.25, 0.25):
        g.cyl((x, 0.54, 0), 0.1, 0.06, "#d0bd94", r=(0, 0, math.pi / 2), seg=6)


def traffic_light(g, state="red", height=2.6, **_):
    g.cyl((0, 0.07, 0), 0.19, 0.14, "#4e5c56", seg=10)
    g.cyl((0, (height - 0.3) / 2, 0), 0.045, height - 0.3, "#4e5c56", seg=8)
    g.box((0, height - 0.35, 0), (0.31, 0.84, 0.22), "#263633")
    colors = {"red": "#ed5d4f", "amber": "#f4c04f", "green": "#6bc28d"}
    for i, name in enumerate(("red", "amber", "green")):
        on = state == name
        g.cyl((0, height - 0.1 - i * 0.25, -0.13), 0.088, 0.035, colors[name] if on else "#394540", r=(math.pi / 2, 0, 0), seg=10, e=2 if on else 0)
        g.box((0, height + 0.005 - i * 0.25, -0.21), (0.22, 0.025, 0.16), "#263633")


def cafe(g, color="#bb704f", umbrella=True, **_):
    g.cyl((0, 0.74, 0), 0.52, 0.07, "#d7bd8e")
    g.cyl((0, 0.37, 0), 0.035, 0.74, PAL["iron"], seg=8)
    g.cyl((0, 0.035, 0), 0.27, 0.07, PAL["iron"])
    for s in (-1, 1):
        with g.at((s * 0.85, 0, 0), (0, s * math.pi / 2, 0)):
            g.box((0, 0.45, 0), (0.43, 0.06, 0.43), color)
            g.box((0, 0.75, 0.21), (0.43, 0.35, 0.055), color)
            for x in (-0.16, 0.16):
                for z in (-0.16, 0.16):
                    g.box((x, 0.22, z), (0.035, 0.44, 0.035), PAL["iron"])
    if umbrella:
        g.cyl((0, 1.32, 0), 0.026, 2.64, "#ad976f", seg=6)
        g.cone((0, 2.48, 0), 1.27, 0.44, color, seg=8)
        g.cyl((0, 2.27, 0), 1.25, 0.1, color, seg=8)
        g.ball((0, 2.74, 0), 0.06, "#ad976f", detail=0)


PEOPLE = [
    dict(shirt="#b8322a", pants="#2b3a55", skin="#f1c9a5", hair="#6b4a2c", hairStyle="court"),
    dict(shirt="#e8e2d2", pants="#3a3f47", skin="#a8704a", hair="#1d1612", hairStyle="long"),
    dict(shirt="#3f6b4a", pants="#d9cfb8", skin="#e8b894", hair="#c9a46a", hairStyle="chignon", bag="#7a2e2a"),
    dict(shirt="#d9a23a", pants="#1d1d1f", skin="#6e4630", hair="#1d1612", hairStyle="court"),
    dict(shirt="#2b3a55", pants="#6a7f8c", skin="#d9a07a", hair="#8a8a8a", hairStyle="chauve", height=0.97),
    dict(shirt="#8a5a8a", pants="#2b3a55", skin="#f1c9a5", hair="#b0402a", hairStyle="long", height=0.93),
    dict(shirt="#c86a3a", pants="#3a3f47", skin="#e8b894", hair="#3a2a1e", hairStyle="court", height=0.6),
]


def person(g, preset=0, pose="debout", phase=0, **over):
    p = {**dict(shoes="#1d1d1f", height=1, bag=None), **PEOPLE[int(preset) % len(PEOPLE)]}
    p.update({k: v for k, v in over.items() if k in ("shirt", "pants") and v})
    shirt, pants, skin, hair, shoes = p["shirt"], p["pants"], p["skin"], p["hair"], p["shoes"]
    moving = pose == "marche"
    walk = math.sin(phase) * 0.46 if moving else 0
    seated, raised = pose == "assis", pose == "bras-leves"
    hip = 0.48 if seated else 0.9
    lift = abs(math.sin(phase * 2)) * 0.022 if moving else 0
    with g.at((0, lift, 0), None, p["height"]):
        for side in (-1, 1):
            knee = -math.pi / 2 if seated else -max(0, -side * math.sin(phase)) * (0.45 if moving else 0)
            with g.at((side * 0.105, hip, 0), (math.pi / 2 if seated else side * walk, 0, 0)):
                g.box((0, -0.21, 0), (0.17, 0.43, 0.2), pants)
                with g.at((0, -0.42, 0), (knee, 0, 0)):
                    g.box((0, -0.2, 0), (0.145, 0.41, 0.17), pants)
                    g.box((0, -0.425, -0.055), (0.18, 0.11, 0.29), shoes)
        with g.at((0, hip, 0)):
            g.box((0, 0.3, 0), (0.45, 0.6, 0.27), shirt)
            g.box((0, 0.035, 0), (0.42, 0.07, 0.26), pants)
            g.box((0, 0.65, 0), (0.135, 0.15, 0.13), skin)
            for side in (-1, 1):
                ar = (math.pi * 0.86 if raised else -side * walk * 0.8, 0, side * (-0.22 if raised else 0.07))
                with g.at((side * 0.26, 0.53, 0), ar):
                    g.box((0, -0.13, 0), (0.135, 0.28, 0.15), shirt)
                    with g.at((0, -0.26, 0), (0.4 if seated else 0.08, 0, 0)):
                        g.box((0, -0.125, 0), (0.105, 0.25, 0.12), shirt)
                        g.box((0, -0.28, -0.006), (0.105, 0.12, 0.13), skin)
            with g.at((0, 0.8, 0), None, 0.85):
                g.box((0, 0, 0), (0.3, 0.34, 0.29), skin)
                g.box((0, -0.1, -0.005), (0.245, 0.115, 0.26), skin)
                for side in (-1, 1):
                    g.box((side * 0.067, 0.043, -0.15), (0.05, 0.04, 0.012), "#303430")
                if p["hairStyle"] != "chauve":
                    g.box((0, 0.177, 0.018), (0.315, 0.105, 0.3), hair)
                    g.box((0, 0.055, 0.125), (0.29, 0.2, 0.07), hair)
                if p["hairStyle"] == "long":
                    g.box((0, -0.09, 0.12), (0.31, 0.4, 0.09), hair)
                if p["hairStyle"] == "chignon":
                    g.ball((0, 0.16, 0.16), 0.08, hair, detail=0)
            if p["bag"]:
                g.box((0.3, 0.05, 0.02), (0.12, 0.3, 0.3), p["bag"])
                g.box((0.245, 0.3, 0), (0.04, 0.5, 0.04), p["bag"])


BUILDERS = {
    "road": road, "intersection": intersection, "sidewalk": sidewalk, "grass": grass, "plaza": plaza, "water": water,
    "bridge": bridge, "haussmann": haussmann, "shop": shop, "tower": tower, "modern-block": modern_block, "eiffel": eiffel,
    "car": car, "barge": barge, "tour-boat": tour_boat, "tree": tree, "hedge": hedge, "fountain": fountain, "bench": bench,
    "picnic": picnic, "street-lamp": street_lamp, "bollard": bollard, "trash-bin": trash_bin, "bus-shelter": bus_shelter,
    "hydrant": hydrant, "traffic-light": traffic_light, "cafe": cafe, "person": person,
}

# valeurs par défaut du registre (registry.tsx) qui diffèrent de celles des fonctions
DEFAULTS = {
    "road": dict(width=10, length=30, parking=True), "sidewalk": dict(width=46, depth=42),
    "haussmann": dict(width=14, depth=12, floors=5, awning="#a8322b", seed=1), "shop": dict(width=8, depth=9, floors=2),
    "tower": dict(height=90, width=20, depth=20), "bridge": dict(length=56, width=16, arches=3),
    "tree": dict(height=5.4, seed=5), "barge": dict(length=26), "eiffel": dict(height=110),
}


# ---------------------------------------------------------------- scène

SHOTS = [  # cadrages extérieurs de src/assets/city/reference/shots.ts (vue de départ)
    ("appartement-marc/facade", (5, 9.5, 5), (12.364, 15, 33), 50),
    ("appartement-marc/approche", (12.364, 9, -2), (12.364, 13, 33), 50),
    ("rue-marc/ensemble", (-14, 24, -4), (8, 6, 30), 50),
    ("rue-marc/travelling", (-22, 1.8, 25.6), (10, 3, 25.6), 58),
    ("rue-marc/porte", (22, 1.65, 30.3), (12.364, 2.3, 33), 52),
    ("rue-marc/contre-plongee", (14, 0.6, 25.5), (12.364, 14.5, 33), 62),
    ("place-centrale/ensemble", (42, 42, 48), (0, 0, 0), 48),
    ("place-centrale/orbite", (25, 18, 16.5), (0, 1, 0), 52),
    ("place-centrale/plongee", (0, 75, 9), (0, 0, 0), 50),
    ("place-centrale/vers-marc", (1.5, 1.65, -9), (12.364, 9, 33), 55),
]


def b(v):
    return Vector((v[0], -v[2], v[1]))


def collection(name, parent):
    col = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if col.name not in parent.children:
        parent.children.link(col)
    return col


def build(layout_path=LAYOUT, paris=True):
    with open(layout_path, encoding="utf-8") as f:
        layout = json.load(f)
    scene = bpy.context.scene
    root = bpy.data.collections.get("Ville de référence")
    if root:  # reconstruction : on repart de zéro
        for o in list(root.all_objects):
            bpy.data.objects.remove(o, do_unlink=True)
        for c in list(root.children_recursive):
            bpy.data.collections.remove(c)
        bpy.data.collections.remove(root)
        for me in [m for m in bpy.data.meshes if m.users == 0]:
            bpy.data.meshes.remove(me)
    root = collection("Ville de référence", scene.collection)

    cache, skipped = {}, {}
    for it in layout["items"]:
        t = it["type"]
        fn = BUILDERS.get(t)
        if not fn:
            skipped[t] = skipped.get(t, 0) + 1
            continue
        props = {**DEFAULTS.get(t, {}), **it.get("props", {})}
        key = t + json.dumps(props, sort_keys=True)
        me = cache.get(key)
        if me is None:
            g = Geo()
            fn(g, **props)
            me = cache[key] = g.to_mesh(f"{t}-{len(cache)}")
        ob = bpy.data.objects.new(it["id"], me)
        ob.location = b((it["x"], it["y"], it["z"]))
        # avec Paris, la tour est remise dans l'axe du Champ-de-Mars (variante de rendu, le JSON figé ne change pas)
        ob.rotation_euler = (0, 0, 0.0 if paris and it["id"] == "eiffel-1450" else it["ry"])
        if paris and it["id"] == "eiffel-1450":  # et agrandie pour dominer la ville comme à Paris (110 m -> 160 m)
            ob.scale = (EIFFEL_SCALE,) * 3
        ob["city_type"] = t
        ob["city_props"] = json.dumps(it.get("props", {}))
        collection(t, root).objects.link(ob)

    sky = layout.get("sky", "jour")
    stats = {"objects": len(layout["items"]) - sum(skipped.values()), "meshes": len(cache), "skipped": skipped}
    extra = []
    if paris:
        stats["paris"] = add_paris(root)
        extra = [(345, GROUND_HALF, -132, -88), (-GROUND_HALF, -345, -132, -88)]
    add_ground(root, layout["items"], SKY[sky]["ground"], extra)
    setup_world(scene, sky)
    setup_cameras(scene, root)
    if paris:
        setup_drone(scene, root)
    return stats


# palettes de CityEnvironment (src/assets/city/LayoutScene.tsx)
SKY = {
    "jour": dict(top="#5b8fd1", bottom="#e9e1cf", sun="#fff1d8", sunE=4.0, hemi=1.0, ground="#8a8478"),
    "nuit": dict(top="#0b0f22", bottom="#2a2440", sun="#7a8cc8", sunE=0.4, hemi=0.25, ground="#4a463f"),
}
GROUND_HALF = 3000  # le sol de CityEnvironment est infini ; 6 km suffisent pour toutes les caméras


def add_ground(root, items, color, extra_holes=()):
    """Sol de base sous la ville (y = -0.02 comme dans Three.js), troué au droit du fleuve pour laisser voir l'eau."""
    holes = [(it["x"] - it["props"]["width"] / 2, it["x"] + it["props"]["width"] / 2,
              it["z"] - it["props"]["depth"] / 2, it["z"] + it["props"]["depth"] / 2)
             for it in items if it["type"] == "water"] + list(extra_holes)
    xs = sorted({-GROUND_HALF, GROUND_HALF, *[max(-GROUND_HALF, min(GROUND_HALF, v)) for h in holes for v in h[:2]]})
    zs = sorted({-GROUND_HALF, GROUND_HALF, *[max(-GROUND_HALF, min(GROUND_HALF, v)) for h in holes for v in h[2:]]})
    g = Geo()
    for x0, x1 in zip(xs, xs[1:]):
        for z0, z1 in zip(zs, zs[1:]):
            cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
            if any(h[0] <= cx <= h[1] and h[2] <= cz <= h[3] for h in holes):
                continue
            g.flat((cx, -0.02, cz), x1 - x0, z1 - z0, color)
    ob = bpy.data.objects.new("Sol", g.to_mesh("Sol"))
    ob["city_type"] = "ground"
    root.objects.link(ob)


def setup_world(scene, sky):
    pal = SKY.get(sky, SKY["jour"])
    world = scene.world or bpy.data.worlds.new("Monde")
    scene.world = world
    if hasattr(world, "use_nodes") and not world.node_tree:
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    # ciel en dégradé (SkyDome) : couleur « bottom » à l'horizon et en dessous, « top » au zénith
    coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    bg = nt.nodes.new("ShaderNodeBackground")
    out = nt.nodes.new("ShaderNodeOutputWorld")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*hex_rgb(pal["bottom"]), 1)
    ramp.color_ramp.elements[1].position = 0.45
    ramp.color_ramp.elements[1].color = (*hex_rgb(pal["top"]), 1)
    nt.links.new(coord.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = pal["hemi"]
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    sun = bpy.data.objects.get("Soleil")
    if not sun:
        sun = bpy.data.objects.new("Soleil", bpy.data.lights.new("Soleil", "SUN"))
        scene.collection.objects.link(sun)
    sun.data.energy = pal["sunE"]
    sun.data.color = hex_rgb(pal["sun"])
    sun.data.angle = math.radians(2)
    # directionalLight de Three en (60, 80, 40) -> lumière venant de (60, -40, 80) en Blender
    sun.rotation_euler = Vector((60, -40, 80)).to_track_quat("Z", "Y").to_euler()
    engines = {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
    scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in engines else "BLENDER_EEVEE_NEXT"
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = 1080, 1920
    scene.unit_settings.system = "METRIC"


# ---------------------------------------------------------------- Paris : monuments et quartiers autour de la ville

# Repères en coordonnées Three.js (x, z). La ville de référence n'est pas modifiée : tout ceci s'ajoute autour.
EIFFEL_ID = "eiffel-1450"          # la tour existante, en (-195, -210), sur la rive nord
EIFFEL_SCALE = 160 / 110           # vue drone : la tour domine les tours de bureaux (les épisodes gardent 110 m)
AXE_X = -195.0                     # axe pont d'Iéna – tour – Champ-de-Mars – École militaire
ETOILE = (-330.0, 70.0)            # place de l'Étoile, rive sud, à l'ouest de la ville
IENA_SUD = (AXE_X, -84.0)          # tête sud du pont d'Iéna
CDM = (-240.0, -150.0, -560.0, -168.0)   # Champ-de-Mars : x0, x1, z0, z1
SEINE_HALF = GROUND_HALF
RIVER_BAND = (-168.0, -80.0)       # fleuve, quais et quai nord : aucun îlot de fond
CITY_RECT = (-176.0, 176.0, -170.0, 84.0)
TOWERS_RECT = (-62.0, 62.0, -300.0, -220.0)
EIFFEL_RECT = (-262.0, -128.0, -620.0, -165.0)
GRID = 1500.0                      # demi-étendue des quartiers de fond
STONES = ("#e4d6bb", "#d6c6a6", "#cdbd9c", "#e8dcc4", "#d9cbb0")


def avenues():
    """Les 12 avenues de l'Étoile : (angle, largeur de chaussée, Champs-Élysées ?). La première vise le pont d'Iéna."""
    base = math.atan2(IENA_SUD[1] - ETOILE[1], IENA_SUD[0] - ETOILE[0])
    out = []
    for k in range(12):
        a = base + k * math.pi / 6
        champs = abs(math.atan2(math.sin(a), math.cos(a)) - 0.2) < 0.27  # celle qui file vers la ville (+x)
        out.append((a, 30.0 if champs else 22.0 if k == 0 else 16.0, champs))
    return out


def in_rect(x, z, r):
    return r[0] <= x <= r[1] and r[2] <= z <= r[3]


def seg_dist(px, pz, ax, az, bx, bz):
    dx, dz = bx - ax, bz - az
    t = max(0.0, min(1.0, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)))
    return math.hypot(px - (ax + t * dx), pz - (az + t * dz))


def avenue_strips():
    """Avenues coupées à l'entrée de la ville de référence, au fleuve et au bord des quartiers."""
    strips = []
    for a, w, _ in avenues():
        ca, sa = math.cos(a), math.sin(a)
        r = 80.0
        while r < 900:
            x, z = ETOILE[0] + ca * r, ETOILE[1] + sa * r
            if in_rect(x, z, CITY_RECT) or RIVER_BAND[0] <= z <= RIVER_BAND[1] or abs(x) > GRID or abs(z) > GRID:
                break
            r += 4
        strips.append((a, w, 80.0, r))
    return strips


def blocked_point(x, z, strips, etoile_r=150.0):
    if RIVER_BAND[0] <= z <= RIVER_BAND[1]:
        return True
    if in_rect(x, z, CITY_RECT) or in_rect(x, z, TOWERS_RECT) or in_rect(x, z, EIFFEL_RECT):
        return True
    if math.hypot(x - ETOILE[0], z - ETOILE[1]) < etoile_r:
        return True
    for a, w, r0, r1 in strips:
        ca, sa = math.cos(a), math.sin(a)
        if seg_dist(x, z, ETOILE[0] + ca * r0, ETOILE[1] + sa * r0, ETOILE[0] + ca * r1, ETOILE[1] + sa * r1) < w / 2 + 7:
            return True
    return False


def ccw(ring):
    area = sum(ring[i][0] * ring[(i + 1) % len(ring)][1] - ring[(i + 1) % len(ring)][0] * ring[i][1] for i in range(len(ring)))
    return ring if area > 0 else list(reversed(ring))


class Blocks:
    """Accumulateur rapide d'immeubles simplifiés (coordonnées Blender), façades à fenêtres procédurales par UV."""
    WALL, ROOF, BRICK, SLAB = range(4)

    def __init__(self):
        self.v, self.f, self.m, self.uv, self.r = [], [], [], [], []

    def face(self, pts, mat, uvs=None, rnd=0.0):
        i = len(self.v)
        self.v.extend(pts)
        self.f.append(tuple(range(i, i + len(pts))))
        self.m.append(mat)
        self.uv.extend(uvs or [(0, 0)] * len(pts))
        self.r.append(rnd)

    def prism(self, ring, h0, h1, mat, rnd=0.0, top=True, windows=False):
        """Prisme vertical sur un anneau (plan XY de Blender, sens trigonométrique) de h0 à h1."""
        n = len(ring)
        for i in range(n):
            (x0, y0), (x1, y1) = ring[i], ring[(i + 1) % n]
            L = math.hypot(x1 - x0, y1 - y0)
            k = max(1, round(L / 2.6)) if windows else L
            self.face([(x0, y0, h0), (x1, y1, h0), (x1, y1, h1), (x0, y0, h1)], mat,
                      [(0, h0), (k, h0), (k, h1), (0, h1)], rnd)
        if top:
            self.face([(x, y, h1) for x, y in ring], mat, None, rnd)

    @staticmethod
    def rect(cx, cz, ang, w, d):
        t = (math.cos(ang), math.sin(ang))
        n = (-math.sin(ang), math.cos(ang))
        return [(cx + sx * t[0] * w / 2 + sz * n[0] * d / 2, cz + sx * t[1] * w / 2 + sz * n[1] * d / 2)
                for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

    def lot(self, cx, cz, ang, w, d, floors, rnd, chimneys=True):
        """Immeuble : rectangle centré en (cx, cz) Three, côté w selon l'angle ang (plan x, z), profondeur d."""
        ring = ccw([(x, -z) for x, z in self.rect(cx, cz, ang, w, d)])
        H = 4.2 + floors * 3.1
        self.prism(ring, 0.15, H, self.WALL, rnd, top=False, windows=True)
        # toit mansardé : brisis raide puis terrasson
        bx, by = cx, -cz
        inset = []
        for x, y in ring:
            dist = max(1e-3, math.hypot(bx - x, by - y))
            k = min(0.42, 2.4 / dist)
            inset.append((x + (bx - x) * k, y + (by - y) * k))
        top = H + 3.2
        for i in range(4):
            a0, a1, b1, b0 = ring[i], ring[(i + 1) % 4], inset[(i + 1) % 4], inset[i]
            self.face([(a0[0], a0[1], H), (a1[0], a1[1], H), (b1[0], b1[1], top), (b0[0], b0[1], top)], self.ROOF, None, rnd)
        self.face([(x, y, top) for x, y in inset], self.ROOF, None, rnd)
        if chimneys:
            t = (math.cos(ang), math.sin(ang))
            for k in (0.28, 0.72):
                px, pz = cx + t[0] * w * (k - 0.5), cz + t[1] * w * (k - 0.5)
                c = ccw([(x, -z) for x, z in self.rect(px, pz, ang, 1.6, 0.7)])
                self.prism(c, top - 0.6, top + 1.3, self.BRICK, rnd)

    def slab(self, cx, cz, w, d):
        ring = ccw([(x, -z) for x, z in self.rect(cx, cz, 0.0, w, d)])
        self.prism(ring, 0.0, 0.15, self.SLAB)

    def to_object(self, name, mats, col):
        if not self.f:
            return None
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        for m in mats:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", self.m)
        uv = me.uv_layers.new(name="UVMap")
        uv.data.foreach_set("uv", [c for p in self.uv for c in p])
        attr = me.attributes.new("lot", "FLOAT", "FACE")
        attr.data.foreach_set("value", self.r)
        me.update()
        ob = bpy.data.objects.new(name, me)
        col.objects.link(ob)
        return ob


def mix_rgb(nt, fac, a, b):
    n = nt.nodes.new("ShaderNodeMix")
    n.data_type = "RGBA"
    cols = [s for s in n.inputs if s.type == "RGBA"]
    nt.links.new(fac, n.inputs[0])
    for sock, val in ((cols[0], a), (cols[1], b)):
        if isinstance(val, tuple):
            sock.default_value = val
        else:
            nt.links.new(val, sock)
    return next(s for s in n.outputs if s.type == "RGBA")


def math_node(nt, op, a, b=None):
    n = nt.nodes.new("ShaderNodeMath")
    n.operation = op
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


def node_material(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    if hasattr(m, "use_nodes") and not m.node_tree:
        m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, m.node_tree


def wall_material():
    """Façade haussmannienne procédurale : pierre variée par immeuble, fenêtres régulières, rez-de-chaussée commercial."""
    m, nt = node_material("façade-paris")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.85
    uvn = nt.nodes.new("ShaderNodeUVMap")
    uvn.uv_map = "UVMap"
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uvn.outputs["UV"], sep.inputs[0])
    U, V = sep.outputs["X"], sep.outputs["Y"]
    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "lot"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.0, (*hex_rgb(STONES[0]), 1)
    els[1].position, els[1].color = 1.0, (*hex_rgb(STONES[2]), 1)
    for pos, c in ((0.3, STONES[3]), (0.55, STONES[1]), (0.8, STONES[4])):
        els.new(pos).color = (*hex_rgb(c), 1)
    nt.links.new(attr.outputs["Fac"], ramp.inputs["Fac"])
    stone = ramp.outputs["Color"]

    a = math_node(nt, "ABSOLUTE", math_node(nt, "SUBTRACT", math_node(nt, "FRACT", U), 0.5))
    fv = math_node(nt, "FRACT", math_node(nt, "DIVIDE", math_node(nt, "SUBTRACT", V, 4.2), 3.1))
    upper = math_node(nt, "GREATER_THAN", V, 4.5)
    ground = math_node(nt, "LESS_THAN", V, 4.2)

    def band(lo, hi):
        return math_node(nt, "MULTIPLY", math_node(nt, "GREATER_THAN", fv, lo), math_node(nt, "LESS_THAN", fv, hi))

    win = math_node(nt, "MULTIPLY", math_node(nt, "MULTIPLY", math_node(nt, "LESS_THAN", a, 0.19), band(0.16, 0.78)), upper)
    frame = math_node(nt, "MULTIPLY", math_node(nt, "MULTIPLY", math_node(nt, "LESS_THAN", a, 0.24), band(0.12, 0.82)), upper)
    ledge = math_node(nt, "MULTIPLY", math_node(nt, "LESS_THAN", fv, 0.05), upper)
    shop = math_node(nt, "MULTIPLY", math_node(nt, "MULTIPLY", math_node(nt, "LESS_THAN", a, 0.38), math_node(nt, "GREATER_THAN", V, 0.5)),
                     math_node(nt, "LESS_THAN", V, 3.4))
    c = mix_rgb(nt, ground, stone, (*hex_rgb(PAL["stoneDark"]), 1))
    c = mix_rgb(nt, ledge, c, (*hex_rgb("#efe6d2"), 1))
    c = mix_rgb(nt, frame, c, (*hex_rgb(PAL["frame"]), 1))
    c = mix_rgb(nt, win, c, (*hex_rgb("#34404f"), 1))
    c = mix_rgb(nt, shop, c, (*hex_rgb("#5d6b78"), 1))
    nt.links.new(c, bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    add_fog(m)
    return m


def roof_material():
    m, nt = node_material("zinc-paris")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.6
    bsdf.inputs["Metallic"].default_value = 0.25
    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "lot"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*hex_rgb("#74828f"), 1)
    ramp.color_ramp.elements[1].color = (*hex_rgb("#5a6676"), 1)
    nt.links.new(attr.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    add_fog(m)
    return m


def fill_block(acc, cx, cz, rnd, strips, far):
    """Un îlot de 46 × 40 m bordé d'immeubles (même trame que la ville), sans empiéter sur monuments ni avenues."""
    lots = []
    for side in (-1, 1):  # façades nord et sud, sur toute la largeur
        x = cx - 23
        while x < cx + 22.9:
            w = min(cx + 23 - x, 9 + rnd() * 7)
            if cx + 23 - (x + w) < 6:
                w = cx + 23 - x
            lots.append((x + w / 2, cz + side * (20 - 6.5), 0.0, w, 13))
            x += w
    span = 40 - 26
    for side in (-1, 1):  # côtés est et ouest, entre les angles
        lots.append((cx + side * (23 - 6.5), cz, math.pi / 2, span, 13))
    kept = 0
    for x, z, ang, w, d in lots:
        pts = [(x, z)] + Blocks.rect(x, z, ang, w, d)
        if any(blocked_point(px, pz, strips) for px, pz in pts):
            continue
        r = rnd()
        floors = 5 if r < 0.55 else 6 if r < 0.85 else 4
        acc.lot(x, z, ang, w, d, floors, rnd(), chimneys=not far)
        kept += 1
    samples = [(cx + sx * 22, cz + sz * 19) for sx in (-1, 0, 1) for sz in (-1, 0, 1)]
    if kept and not any(blocked_point(px, pz, [], etoile_r=95) for px, pz in samples):
        acc.slab(cx, cz, 46, 40)
    return kept


def arc_de_triomphe(g, stone="#e9dfc6", dark="#cfc1a1"):
    """Arc de triomphe (proportions réelles, ~32 m), grande arche selon z, petites arches selon x. Origine au sol."""
    W, D = 29.0, 14.5
    aw, ah = 9.4, 19.0
    spring = ah - aw / 2
    sw, sh = 5.6, 12.0
    sspring = sh - sw / 2
    body = 24.0
    pw = (W - aw) / 2
    g.box((0, 0.5, 0), (W + 1.4, 1.0, D + 1.4), dark)
    for s in (-1, 1):
        px = s * (aw / 2 + pw / 2)
        seg = D / 2 - sw / 2
        for zs in (-1, 1):
            g.box((px, body / 2, zs * (sw / 2 + seg / 2)), (pw, body, seg), stone)
            g.box((px, sspring - 0.3, zs * (sw / 2 + seg / 2)), (pw + 0.4, 0.6, seg + 0.3), dark)
            # groupes sculptés sur les faces avant et arrière des piles
            g.box((px, 7.6, zs * (D / 2 + 0.25)), (pw * 0.66, 9.0, 0.5), dark)
            g.box((px, 17.6, zs * (D / 2 + 0.15)), (pw * 0.8, 3.4, 0.3), dark)
        n = 12
        for i in range(n):
            zc = -sw / 2 + (i + 0.5) * sw / n
            bot = sspring + math.sqrt(max(0.0, (sw / 2) ** 2 - zc ** 2))
            g.box((px, (bot + body) / 2, zc), (pw, body - bot, sw / n + 0.01), stone)
        g.box((s * (W / 2 + 0.15), 17.2, 0), (0.3, 3.4, sw + 2), dark)
    n = 20
    for i in range(n):
        xc = -aw / 2 + (i + 0.5) * aw / n
        bot = spring + math.sqrt(max(0.0, (aw / 2) ** 2 - xc ** 2))
        g.box((xc, (bot + body) / 2, 0), (aw / n + 0.01, body - bot, D), stone)
    g.box((0, 22.4, 0), (W + 0.3, 2.0, D + 0.3), dark)          # grande frise
    g.box((0, 24.6, 0), (W + 1.4, 1.2, D + 1.4), stone)         # corniche
    g.box((0, 28.0, 0), (W - 0.4, 5.6, D - 0.4), stone)         # attique
    for zs in (-1, 1):
        for i in range(13):
            g.box((-W / 2 + 1.6 + i * (W - 3.2) / 12, 27.6, zs * (D / 2 - 0.1)), (0.9, 0.9, 0.25), dark)
    for xs in (-1, 1):
        for i in range(6):
            g.box((xs * (W / 2 - 0.1), 27.6, -D / 2 + 1.6 + i * (D - 3.2) / 5), (0.25, 0.9, 0.9), dark)
    g.box((0, 31.2, 0), (W + 0.2, 0.8, D + 0.2), stone)
    g.box((0, 31.7, 0), (W - 1.0, 0.3, D - 1.0), dark)
    # grand drapeau tricolore suspendu sous la voûte
    for i, c in enumerate(("#1f3f8f", "#f2f0ea", "#c8282e")):
        g.box((-2.6 + i * 2.6, 12.6, 0), (2.6, 11.0, 0.06), c)
    g.box((0, 18.2, 0), (8.2, 0.12, 0.12), PAL["iron"])


def ecole_militaire(g, stone="#e6dcc4"):
    """École militaire : longue façade classique, pavillon central à colonnes et dôme. Façade vers -z."""
    W, D, H = 140.0, 20.0, 15.5
    g.box((0, H / 2, 0), (W, H, D), stone)
    g.mansard((0, H, 0), (W, 3.6, D), PAL["zinc"])
    for f in range(3):
        for i in range(44):
            x = -W / 2 + 2 + i * (W - 4) / 43
            if abs(x) < 17:
                continue
            g.box((x, 2.2 + f * 4.6, -D / 2 - 0.05), (1.2, 2.4, 0.1), PAL["glass"])
    for s in (-1, 1):
        g.box((s * (W / 2 - 9), H / 2, -18), (18, H, 36), stone)
        g.mansard((s * (W / 2 - 9), H, -18), (18, 3.6, 36), PAL["zinc"])
    g.box((0, 11, -2), (34, 22, 26), stone)
    for i in range(10):
        g.cyl((-13.5 + i * 3, 9, -15.6), 0.7, 14, "#efe7d4", seg=12)
    g.box((0, 16.6, -15.6), (32, 1.4, 2.2), stone)
    g.prism((0, 17.3, -15.6), (32, 3.6, 2.2), stone)
    g.box((0, 24, -2), (16, 4, 16), stone)
    g.ball((0, 26, -2), 8.5, PAL["zincDark"], s=(1, 0.75, 1))
    g.box((0, 33, -2), (1.2, 2.5, 1.2), PAL["zincDark"])


def champ_de_mars(g):
    x0, x1, z0, z1 = CDM
    cx = (x0 + x1) / 2
    gravel = "#d6c7a0"
    g.box((cx, 0.1, (z0 + z1) / 2), (x1 - x0, 0.12, z1 - z0), gravel)
    # parterres de pelouse de part et d'autre de la grande allée
    za, zb = z0 + 14, -262.0
    n, gap = 4, 9.0
    plen = ((zb - za) - (n - 1) * gap) / n
    for side in (-1, 1):
        for i in range(n):
            zc = za + plen / 2 + i * (plen + gap)
            g.box((cx + side * 19, 0.2, zc), (26.8, 0.04, plen + 0.8), "#8bb066")
            g.box((cx + side * 19, 0.21, zc), (26, 0.06, plen), "#6f9a52")
    # jardins latéraux de la tour, avec leurs bassins
    for xg in (-251.0, -139.0):
        g.box((xg, 0.12, -209), (22, 0.08, 80), "#6f9a52")
        g.cyl((xg, 0.18, -212), 9.3, 0.14, "#b9ad93", seg=24)
        g.cyl((xg, 0.2, -212), 8.5, 0.1, "#3f6f7f", seg=24)
    # avenues latérales et place Joffre
    for xr in (x0 - 9, x1 + 9):
        g.box((xr, 0.03, -392), (12, 0.04, 456), ASPHALT)
        for s in (-1, 1):
            g.box((xr + s * 7.5, 0.08, -392), (3, 0.15, 456), PAL["stone"])
    g.cyl((cx, 0.1, z0 - 4), 40, 0.12, gravel, seg=48)
    g.box((cx, 2.1, z0 - 6), (4.5, 4.0, 7), "#b9ad93")
    g.box((cx, 5.2, z0 - 6), (1.4, 2.2, 3.6), "#4a4a3c", metal=True)
    g.box((cx, 7.0, z0 - 6.4), (0.8, 1.6, 0.8), "#4a4a3c", metal=True)


def quay_strips(g):
    """Prolongement des quais et des rues de quai de la ville jusqu'au bout du fleuve."""
    for sgn in (-1, 1):
        L = SEINE_HALF - 175
        xc = sgn * (175 + L / 2)
        g.box((xc, 0.01, -145), (L, 0.02, 10), ASPHALT)
        g.box((xc, 0.075, -136), (L, 0.15, 8), PAL["stone"])
        g.box((xc, 0.075, -157.5), (L, 0.15, 15), PAL["stone"])
        g.box((xc, 0.075, -84), (L, 0.15, 8), PAL["stone"])
        g.box((xc, 0.01, -75), (L, 0.02, 10), ASPHALT)
        for i in range(int(min(L, GRID) // 8)):
            x = sgn * (175 + 4 + i * 8)
            g.flat((x, 0.03, -145), 3, 0.14, PAINT)
            g.flat((x, 0.03, -75), 3, 0.14, PAINT)


def etoile_place(g):
    """Place de l'Étoile : anneau, terre-plein central et les 12 avenues avec leurs trottoirs ; renvoie les arbres d'alignement."""
    ex, ez = ETOILE
    g.cyl((ex, 0.075, ez), 86, 0.15, PAL["stone"], seg=96)
    g.cyl((ex, 0.16, ez), 80, 0.04, ASPHALT, seg=96)
    g.cyl((ex, 0.2, ez), 31, 0.2, "#b9ad93", seg=72)
    g.cyl((ex, 0.31, ez), 30, 0.04, "#d6c9ad", seg=72)
    for i in range(48):  # marquage de l'anneau
        a = i * math.tau / 48
        g.box((ex + math.cos(a) * 56, 0.185, ez + math.sin(a) * 56), (0.16, 0.01, 3), PAINT, r=(0, -a, 0))
    trees = []
    for a, w, r0, r1 in avenue_strips():
        ca, sa = math.cos(a), math.sin(a)
        L = r1 - r0
        mid = (r0 + r1) / 2
        rot_y = (0, -a, 0)
        g.box((ex + ca * mid, 0.16, ez + sa * mid), (L, 0.04, w), ASPHALT, r=rot_y)
        for side in (-1, 1):
            off = side * (w / 2 + 3.5)
            g.box((ex + ca * mid - sa * off, 0.19, ez + sa * mid + ca * off), (L, 0.1, 7), PAL["stone"], r=rot_y)
            r = r0 + 8
            while r < r1 - 4:
                trees.append((ex + ca * r - sa * off, ez + sa * r + ca * off))
                if w >= 30:  # double alignement des Champs-Élysées
                    o2 = side * (w / 2 - 2.5)
                    trees.append((ex + ca * r - sa * o2, ez + sa * r + ca * o2))
                r += 11
        r = r0 + 6
        while r < r1 - 3:
            g.box((ex + ca * r, 0.185, ez + sa * r), (3, 0.01, 0.16), PAINT, r=rot_y)
            r += 8
    return trees


def etoile_ring(acc, strips):
    """Couronnes d'immeubles entre les avenues, façades tournées vers l'Arc."""
    ex, ez = ETOILE
    av = [(a, w) for a, w, _, _ in strips]
    rnd = seeded(1836)
    for r0, d, floors in ((86, 15, 4), (120, 15, None)):
        rc = r0 + d / 2
        for k in range(12):
            a0, w0 = av[k]
            a1, w1 = av[(k + 1) % 12]
            if a1 < a0:
                a1 += math.tau
            s0 = a0 + (w0 / 2 + 7) / r0
            s1 = a1 - (w1 / 2 + 7) / r0
            span = (s1 - s0) * r0
            if span < 8:
                continue
            n = max(1, round(span / 13))
            for i in range(n):
                a = s0 + (i + 0.5) * (s1 - s0) / n
                x, z = ex + math.cos(a) * rc, ez + math.sin(a) * rc
                if in_rect(x, z, CITY_RECT) or RIVER_BAND[0] <= z <= RIVER_BAND[1]:
                    continue
                acc.lot(x, z, a + math.pi / 2, span / n * 0.98, d, floors or (5 if rnd() < 0.6 else 6), rnd())


def quay_rows(acc):
    """Rangée d'immeubles face au fleuve sur le quai nord, prolongeant celle de la ville."""
    rnd = seeded(77)
    for sgn in (-1, 1):
        x = 178.0
        while x < GRID:
            w = 10 + rnd() * 6
            cx = sgn * (x + w / 2)
            if not (EIFFEL_RECT[0] - 6 <= cx <= EIFFEL_RECT[1]):
                acc.lot(cx, -159, 0.0, w, 12, 5 if rnd() < 0.6 else 6, rnd())
            x += w


def add_paris(root):
    """Tour Eiffel + Champ-de-Mars, Seine prolongée, Arc de triomphe et Étoile, quartiers haussmanniens jusqu'à l'horizon."""
    col = collection("Paris", root)
    strips = avenue_strips()

    def obj(name, g, loc=(0, 0, 0), ry=0.0, sub=col):
        ob = bpy.data.objects.new(name, g.to_mesh(name))
        ob.location = b(loc)
        ob.rotation_euler = (0, 0, ry)
        sub.objects.link(ob)
        return ob

    # Seine prolongée de part et d'autre, avec ses ponts et quelques bateaux
    seine = collection("Paris - Seine", col)
    for sgn in (-1, 1):
        L = SEINE_HALF - 345
        g = Geo()
        water(g, width=L, depth=44)
        obj(f"seine-{'ouest' if sgn < 0 else 'est'}", g, (sgn * (345 + L / 2), 0, -110), sub=seine)
    g = Geo()
    quay_strips(g)
    obj("quais", g, sub=seine)
    g = Geo()
    bridge(g, length=52, width=20, arches=5)
    for sx in (-1, 1):
        for sz in (-1, 1):
            with g.at((sx * 9.6, 0.2, sz * 28)):
                g.box((0, 1.5, 0), (2.4, 3.0, 4.4), "#b9ad93")
                g.box((0, 4.2, 0), (1.0, 2.4, 3.0), "#4a4a3c", metal=True)
    obj("pont-d-iena", g, (AXE_X, 0, -110), sub=seine)
    for i, x in enumerate((-620, -420, 420, 700, 1000, -900, -1250, 1300)):
        g = Geo()
        bridge(g, length=52, width=16, arches=3 if i % 2 else 4)
        obj(f"pont-{i}", g, (x, 0, -110), sub=seine)
    for i, (x, z, ry, L) in enumerate(((-480, -92, 1.571, 26), (-520, -128, -1.571, 24), (520, -92, 1.571, 28), (860, -128, -1.571, 25), (-760, -92, 1.571, 30))):
        g = Geo()
        barge(g, length=L)
        obj(f"peniche-{i}", g, (x, -0.6, z), ry, sub=seine)
    for i, (x, z, ry) in enumerate(((-300, -118, 1.571), (300, -104, -1.571))):
        g = Geo()
        tour_boat(g)
        obj(f"bateau-mouche-{i}", g, (x, -0.6, z), ry, sub=seine)

    # Champ-de-Mars et École militaire
    cdm = collection("Paris - Champ-de-Mars", col)
    g = Geo()
    champ_de_mars(g)
    obj("champ-de-mars", g, sub=cdm)
    g = Geo()
    ecole_militaire(g)
    obj("ecole-militaire", g, (AXE_X, 0, -592), math.pi, sub=cdm)

    # Étoile et Arc de triomphe, grande arche dans l'axe des Champs-Élysées
    et = collection("Paris - Étoile", col)
    g = Geo()
    trees = etoile_place(g)
    obj("place-de-l-etoile", g, sub=et)
    champs = next(a for a, _, c in avenues() if c)
    g = Geo()
    arc_de_triomphe(g)
    obj("arc-de-triomphe", g, (ETOILE[0], 0.33, ETOILE[1]), math.atan2(math.cos(champs), math.sin(champs)), sub=et)

    # Arbres : Champ-de-Mars, jardins de la tour, quais, avenues
    x0, x1, z0, z1 = CDM
    cx = (x0 + x1) / 2
    z = -264.0
    while z > z0 + 12:
        for off in (-41, -36, 36, 41):
            trees.append((cx + off, z))
        z -= 9
    for xg in (-251.0, -139.0):
        for k in range(8):
            a = k * math.tau / 8
            trees.append((xg + math.cos(a) * 15, -212 + math.sin(a) * 26))
    for sgn in (-1, 1):
        x = 182.0
        while x < GRID:
            trees.append((sgn * x, -133.5))
            trees.append((sgn * x, -86.0))
            x += 12
    tree_meshes = []
    for i, (h, s, f) in enumerate(((7.5, 11, "#55794a"), (8.2, 23, "#4f7240"), (6.8, 37, "#5f8450"), (7.9, 41, "#587c47"), (8.6, 59, "#4b6d3f"), (7.2, 71, "#628a52"))):
        g = Geo()
        tree(g, height=h, seed=s, foliage=f)
        tree_meshes.append(g.to_mesh(f"arbre-paris-{i}"))
    tcol = collection("Paris - arbres", col)
    rnd = seeded(2024)
    for i, (x, z) in enumerate(trees):
        ob = bpy.data.objects.new(f"arbre-{i:04d}", tree_meshes[int(rnd() * len(tree_meshes))])
        ob.location = b((x, 0.18, z))
        ob.rotation_euler = (0, 0, rnd() * math.tau)
        s = 0.9 + rnd() * 0.3
        ob.scale = (s, s, s)
        tcol.objects.link(ob)

    # Quartiers haussmanniens : couronnes de l'Étoile, quai nord, puis îlots jusqu'à l'horizon
    qcol = collection("Paris - quartiers", col)
    mats = [wall_material(), roof_material(), material(PAL["brick"]), material(PAL["stone"])]
    acc = Blocks()
    etoile_ring(acc, strips)
    quay_rows(acc)
    acc.to_object("quartier-etoile-et-quais", mats, qcol)
    tiles = {}
    lots = 0
    rnd = seeded(4242)
    for k in range(math.ceil((-GRID + 112) / 56), math.floor((GRID + 112) / 56) + 1):
        for j in range(math.ceil((-GRID + 50) / 50), math.floor((GRID + 50) / 50) + 1):
            bx, bz = -112 + 56 * k, -50 + 50 * j
            far = math.hypot(bx - AXE_X, bz + 100) > 900
            key = (int((bx + 2000) // 336), int((bz + 2000) // 300))
            lots += fill_block(tiles.setdefault(key, Blocks()), bx, bz, rnd, strips, far)
    for key, acc in tiles.items():
        acc.to_object(f"quartier-{key[0]:02d}-{key[1]:02d}", mats, qcol)
    return {"arbres": len(trees), "immeubles_fond": lots, "tuiles": len(tiles)}


DRONE_SHOTS = [  # (nom, position, cible, champ vertical en degrés), coordonnées Three.js
    ("drone/champ-de-mars", (-195, 270, -820), (-215, 0, -110), 36),
    ("drone/seine-arc", (240, 210, 300), (-210, 10, -90), 36),
    ("drone/etoile", (-640, 190, 330), (-240, 20, -150), 36),
    ("drone/rive-gauche", (-470, 120, -470), (-200, 30, -140), 38),
]

# survol animé : (image, position, cible), 12 s à 30 i/s
DRONE_PATH = [
    (1, (-560, 130, 300), (-330, 20, 70)),
    (90, (-380, 120, 120), (-280, 30, -40)),
    (180, (-120, 140, -40), (-195, 50, -200)),
    (270, (-60, 170, -330), (-195, 40, -260)),
    (360, (-195, 190, -760), (-195, 30, -190)),
]


def setup_drone(scene, root):
    col = collection("Caméras drone", root)
    first = None
    for name, pos, target, fov in DRONE_SHOTS:
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        cam.data.sensor_fit = "VERTICAL"
        cam.data.angle_y = math.radians(fov)
        cam.data.clip_end = 6000
        cam.location = b(pos)
        cam.rotation_euler = (b(target) - b(pos)).to_track_quat("-Z", "Y").to_euler()
        col.objects.link(cam)
        first = first or cam
    target = bpy.data.objects.new("drone/survol-cible", None)
    col.objects.link(target)
    cam = bpy.data.objects.new("drone/survol", bpy.data.cameras.new("drone/survol"))
    cam.data.sensor_fit = "VERTICAL"
    cam.data.angle_y = math.radians(38)
    cam.data.clip_end = 6000
    col.objects.link(cam)
    con = cam.constraints.new("TRACK_TO")
    con.target = target
    con.track_axis, con.up_axis = "TRACK_NEGATIVE_Z", "UP_Y"
    for frame, pos, tgt in DRONE_PATH:
        cam.location = b(pos)
        cam.keyframe_insert("location", frame=frame)
        target.location = b(tgt)
        target.keyframe_insert("location", frame=frame)
    scene.frame_start, scene.frame_end = 1, DRONE_PATH[-1][0]
    scene.render.fps = 30
    scene.camera = first


def setup_cameras(scene, root):
    col = collection("Caméras de référence", root)
    first = None
    for name, pos, target, fov in SHOTS:
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
        cam.data.sensor_fit = "VERTICAL"
        cam.data.angle_y = math.radians(fov)
        cam.data.clip_end = 2000
        cam.location = b(pos)
        cam.rotation_euler = (b(target) - b(pos)).to_track_quat("-Z", "Y").to_euler()
        col.objects.link(cam)
        first = first or cam
    vue = bpy.data.objects.new("Vue d'ensemble", bpy.data.cameras.new("Vue d'ensemble"))
    vue.data.sensor_fit = "VERTICAL"
    vue.data.angle_y = math.radians(40)
    vue.data.clip_end = 3000
    vue.location = b((150, 160, 210))
    vue.rotation_euler = (b((-20, 0, -40)) - vue.location).to_track_quat("-Z", "Y").to_euler()
    col.objects.link(vue)
    scene.camera = first


def render_previews(out_dir, names=None):
    scene = bpy.context.scene
    os.makedirs(out_dir, exist_ok=True)
    cams = [o for name in ("Caméras de référence", "Caméras drone") if name in bpy.data.collections
            for o in bpy.data.collections[name].objects if o.type == "CAMERA"]
    done = []
    for cam in cams:
        if names and cam.name not in names:
            continue
        scene.camera = cam
        scene.render.filepath = os.path.join(out_dir, cam.name.replace("/", "__") + ".png")
        bpy.ops.render.render(write_still=True)
        done.append(scene.render.filepath)
    return done


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    opt = {}
    for i, a in enumerate(argv):
        if a.startswith("--"):
            opt[a[2:]] = argv[i + 1] if i + 1 < len(argv) and not argv[i + 1].startswith("--") else True
    if bpy.app.background:
        # fichier vierge : on enlève le cube, la caméra et la lampe d'usine
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o, do_unlink=True)
    stats = build(opt.get("layout", LAYOUT), paris=not opt.get("no-paris"))
    print("[ville-reference]", json.dumps(stats, ensure_ascii=False))
    if opt.get("out"):
        out = os.path.abspath(opt["out"])
        os.makedirs(os.path.dirname(out), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=out)
        print("[ville-reference] enregistré :", out)
    if opt.get("render"):
        scale = int(opt.get("scale", 50))
        if opt.get("landscape"):
            bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = 1920, 1080
        bpy.context.scene.render.resolution_percentage = scale
        names = opt["only"].split(",") if isinstance(opt.get("only"), str) else None
        for p in render_previews(os.path.abspath(opt["render"]), names):
            print("[ville-reference] rendu :", p)


if __name__ == "__main__":
    main()
