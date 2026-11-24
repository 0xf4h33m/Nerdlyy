"""
Nerdlyy - Category I : Lightweight 3D Asset Library (75 assets)
==============================================================

Generator for the Nerdlyy "I. Lightweight 3D Asset Library" category.

Every asset is modelled procedurally from primitives (no external meshes, no
image textures) and exported as a genuine binary glTF (.glb) file into
``assets/models3d/glb/nerdlyy-3d-<slug>.glb``.

Brand discipline
----------------
Colours come exclusively from :mod:`brand` (the shared Nerdlyy toolkit) so the
3D library reads as one system with the icons / illustrations / backgrounds.
One accent (orange) + one secondary (blue) + navy structure. Never neon.

Usage
-----
    blender --background --python gen_models3d.py

or, from inside a running Blender with the MCP addon:

    exec(open(".../gen_models3d.py").read())   # then call main()

Author : Nerdlyy Creative Asset Team
"""

from __future__ import annotations

import json
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

# --------------------------------------------------------------------------
# Brand toolkit - single source of truth for colour (never re-declare here)
# --------------------------------------------------------------------------
try:
    _HERE = os.path.dirname(os.path.abspath(__file__))
except NameError:  # pragma: no cover - exec() without __file__
    _HERE = os.path.abspath(
        os.path.dirname(sys.argv[0]) if sys.argv else
        os.path.join(os.getcwd(), "assets", "source", "generators")
    )
# brand.py lives in assets/source/generators - also support running this file
# from its copy in assets/models3d/source/.
for _cand in (_HERE,
              os.path.abspath(os.path.join(_HERE, "..", "..", "source", "generators")),
              os.path.abspath(os.path.join(_HERE, "..", "..", "..", "assets",
                                          "source", "generators"))):
    if os.path.exists(os.path.join(_cand, "brand.py")) and _cand not in sys.path:
        sys.path.insert(0, _cand)

import brand  # noqa: E402  (path set above)

# Brand palette used by the 3D library (all tokens come from brand.py).
PAL = {
    "navy": brand.NAVY,            # #001E4E  structure / dark surfaces
    "navy_deep": brand.NAVY_DEEP,  # #001647  shadow navy
    "orange": brand.ORANGE,        # #FF6B50  single accent
    "blue": brand.BLUE,            # #8DB5F4  secondary accent
    "blue_deep": brand.BLUE_DEEP,  # #4F86E0  gradient stop
    "blue_pale": brand.BLUE_PALE,  # #DDE9FC  panel fill / glass
    "paper": brand.PAPER,          # #F7F5F0  warm off-white
    "white": brand.WHITE,          # #FFFFFF  cards / reversed type
    "neutral": brand.NEUTRAL,      # #8A93A6  inactive strokes
}

CATEGORY = "models3d"
GLB_DIR = os.path.join(brand.ASSETS_ROOT, "models3d", "glb")
LICENSE = "Nerdlyy Original Asset License (NOA-1.0)"
SOURCE_STR = ("Original - modelled with Blender 5.2.3 via "
               "assets/source/generators/gen_models3d.py")
AUTHOR = "Nerdlyy Creative Asset Team"
VERSION = "1.0.0"

COLL_NAME = "NerdlyyModels3D"


# ==========================================================================
# Colour + material helpers
# ==========================================================================
def _srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgba(hex_col: str, alpha: float = 1.0):
    """Hex string -> linear RGBA tuple (Blender base colours are linear)."""
    h = hex_col.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    return (_srgb_to_linear(r), _srgb_to_linear(g), _srgb_to_linear(b), alpha)


def hex_srgb(hex_col: str):
    """Hex string -> plain 0..1 sRGB triple (for vertex colours)."""
    h = hex_col.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


_MAT_CACHE = {}


def material(key: str):
    """Return (and cache) a flat principled material for a palette token."""
    if key in _MAT_CACHE:
        return _MAT_CACHE[key]
    hex_col = PAL[key]
    mat = bpy.data.materials.get("nerdlyy_" + key)
    if mat is None:
        mat = bpy.data.materials.new("nerdlyy_" + key)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        if out is None:
            out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(bsdf.outputs[0], out.inputs[0])
    bsdf.inputs["Base Color"].default_value = hex_rgba(hex_col)
    bsdf.inputs["Roughness"].default_value = 0.52
    bsdf.inputs["Metallic"].default_value = 0.0
    mat.diffuse_color = hex_rgba(hex_col)
    _MAT_CACHE[key] = mat
    return mat


def gradient_material():
    """Dedicated material for vertex-colour gradients (colour attribute)."""
    key = "__gradient__"
    if key in _MAT_CACHE:
        return _MAT_CACHE[key]
    mat = bpy.data.materials.get("nerdlyy_gradient")
    if mat is None:
        mat = bpy.data.materials.new("nerdlyy_gradient")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        if out is None:
            out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(bsdf.outputs[0], out.inputs[0])
    attr = next((n for n in nt.nodes if n.type == "VERTEX_COLOR"), None)
    if attr is None:
        attr = nt.nodes.new("ShaderNodeVertexColor")
        attr.layer_name = "Color"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.35
    mat.diffuse_color = (0.2, 0.4, 0.9, 1.0)
    _MAT_CACHE[key] = mat
    return mat


# ==========================================================================
# Primitive generators -> (verts, faces)
# ==========================================================================
def p_cube(sx=1.0, sy=1.0, sz=1.0):
    hx, hy, hz = sx / 2.0, sy / 2.0, sz / 2.0
    v = [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
         (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
         (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def p_cone(r1, r2, h, seg=16, cap_bottom=True, cap_top=True):
    """Cone / frustum centred on the origin, axis +Z."""
    z0, z1 = -h / 2.0, h / 2.0
    v, f = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v.append((r1 * math.cos(a), r1 * math.sin(a), z0))
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v.append((r2 * math.cos(a), r2 * math.sin(a), z1))
    for i in range(seg):
        j = (i + 1) % seg
        f.append((i, j, seg + j, seg + i))
    if cap_bottom and r1 > 1e-9:
        f.append(tuple(range(seg - 1, -1, -1)))
    if cap_top and r2 > 1e-9:
        f.append(tuple(range(seg, 2 * seg)))
    return v, f


def p_cylinder(r, h, seg=16, caps=True):
    return p_cone(r, r, h, seg, caps, caps)


def p_tube(r_out, r_in, h, seg=16, cap_bottom=True, cap_top=False):
    """Hollow cylinder (wall + optional floor), open at the top by default."""
    z0, z1 = -h / 2.0, h / 2.0
    v, f = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v.append((r_out * math.cos(a), r_out * math.sin(a), z0))
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v.append((r_out * math.cos(a), r_out * math.sin(a), z1))
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v.append((r_in * math.cos(a), r_in * math.sin(a), z0))
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v.append((r_in * math.cos(a), r_in * math.sin(a), z1))
    OB, OT, IB, IT = 0, seg, 2 * seg, 3 * seg
    for i in range(seg):
        j = (i + 1) % seg
        f.append((OB + i, OB + j, OT + j, OT + i))      # outer wall
        f.append((IB + j, IB + i, IT + i, IT + j))      # inner wall
        if cap_top:
            f.append((OT + i, OT + j, IT + j, IT + i))  # top rim
        if cap_bottom:
            f.append((OB + i, IB + i, IB + j, OB + j))  # bottom rim
    if cap_bottom:
        f.append(tuple(range(OB + seg - 1, OB - 1, -1)))          # outer floor
        f.append(tuple(range(IB, IB + seg)))                     # inner floor
    return v, f


def p_shell(r1, r2, t, h, seg=20, cap_bottom=False, cap_top=True):
    """Tapered hollow shell (lamp shade / beaker shell), axis +Z."""
    z0, z1 = -h / 2.0, h / 2.0
    v, f = [], []
    rings = [(r1, z0), (r2, z1), (max(r1 - t, 0.0), z0), (max(r2 - t, 0.0), z1)]
    for (r, z) in rings:
        for i in range(seg):
            a = 2 * math.pi * i / seg
            v.append((r * math.cos(a), r * math.sin(a), z))
    OB, OT, IB, IT = 0, seg, 2 * seg, 3 * seg
    for i in range(seg):
        j = (i + 1) % seg
        f.append((OB + i, OB + j, OT + j, OT + i))       # outer wall
        f.append((IB + j, IB + i, IT + i, IT + j))       # inner wall
        if cap_top:
            f.append((OT + i, OT + j, IT + j, IT + i))
        if cap_bottom:
            f.append((OB + i, IB + i, IB + j, OB + j))
    if cap_bottom:
        f.append(tuple(range(OB + seg - 1, OB - 1, -1)))
        f.append(tuple(range(IB, IB + seg)))
    return v, f


def p_uvsphere(r=1.0, useg=16, vseg=8):
    """UV sphere; vseg = number of latitude divisions."""
    v, f = [], []
    v.append((0.0, 0.0, r))
    for i in range(1, vseg):
        phi = math.pi * i / vseg
        z = r * math.cos(phi)
        rr = r * math.sin(phi)
        for j in range(useg):
            a = 2 * math.pi * j / useg
            v.append((rr * math.cos(a), rr * math.sin(a), z))
    v.append((0.0, 0.0, -r))
    bottom = len(v) - 1
    for j in range(useg):
        nj = (j + 1) % useg
        f.append((0, 1 + j, 1 + nj))
    for i in range(vseg - 2):
        b0 = 1 + i * useg
        b1 = b0 + useg
        for j in range(useg):
            nj = (j + 1) % useg
            f.append((b0 + j, b1 + j, b1 + nj, b0 + nj))
    last = 1 + (vseg - 2) * useg
    for j in range(useg):
        nj = (j + 1) % useg
        f.append((bottom, last + nj, last + j))
    return v, f


def p_hemisphere(r=1.0, useg=16, vseg=5):
    """Dome with a flat bottom disc."""
    v, f = [], []
    v.append((0.0, 0.0, r))
    for i in range(1, vseg):
        phi = (math.pi / 2.0) * i / vseg
        z = r * math.cos(phi)
        rr = r * math.sin(phi)
        for j in range(useg):
            a = 2 * math.pi * j / useg
            v.append((rr * math.cos(a), rr * math.sin(a), z))
    for j in range(useg):
        nj = (j + 1) % useg
        f.append((0, 1 + j, 1 + nj))
    for i in range(vseg - 2):
        b0 = 1 + i * useg
        b1 = b0 + useg
        for j in range(useg):
            nj = (j + 1) % useg
            f.append((b0 + j, b1 + j, b1 + nj, b0 + nj))
    # bottom disc
    base = 1 + (vseg - 2) * useg
    f.append(tuple(range(base + useg - 1, base - 1, -1)))
    return v, f


def p_torus(R=0.6, r=0.25, mseg=28, nseg=12, arc=2 * math.pi):
    """Torus (optionally an open arc) centred on the origin."""
    closed = abs(arc - 2 * math.pi) < 1e-6
    v, f = [], []
    for i in range(mseg):
        u = arc * (i / (mseg if closed else (mseg - 1)))
        cu, su = math.cos(u), math.sin(u)
        for j in range(nseg):
            vv = 2 * math.pi * j / nseg
            rr = R + r * math.cos(vv)
            v.append((rr * cu, rr * su, r * math.sin(vv)))
    last = mseg if closed else mseg - 1
    for i in range(last):
        a = i * nseg
        b = ((i + 1) % mseg) * nseg
        for j in range(nseg):
            k = (j + 1) % nseg
            f.append((a + j, a + k, b + k, b + j))
    if not closed:
        f.append(tuple(range(nseg - 1, -1, -1)))
        off = (mseg - 1) * nseg
        f.append(tuple(range(off, off + nseg)))
    return v, f


def p_prism(poly, h, cap_bottom=True, cap_top=True):
    """Extrude a 2D polygon (list of (x, y)) along Z, centred on the origin."""
    n = len(poly)
    v = [(x, y, -h / 2.0) for (x, y) in poly] + [(x, y, h / 2.0) for (x, y) in poly]
    f = []
    for i in range(n):
        j = (i + 1) % n
        f.append((i, j, n + j, n + i))
    if cap_bottom:
        f.append(tuple(range(n - 1, -1, -1)))
    if cap_top:
        f.append(tuple(range(n, 2 * n)))
    return v, f


def p_annulus(outer, inner, h):
    """Solid ring between two 2D polygons with identical vertex counts."""
    n = len(outer)
    v = ([(x, y, -h / 2.0) for (x, y) in outer] +
         [(x, y, h / 2.0) for (x, y) in outer] +
         [(x, y, -h / 2.0) for (x, y) in inner] +
         [(x, y, h / 2.0) for (x, y) in inner])
    f = []
    for i in range(n):
        j = (i + 1) % n
        f.append((i, j, n + j, n + i))                       # outer wall
        f.append((2 * n + j, 2 * n + i, 3 * n + i, 3 * n + j))  # inner wall
        f.append((n + i, n + j, 3 * n + j, 3 * n + i))       # top ring
        f.append((i, 2 * n + i, 2 * n + j, j))               # bottom ring
    return v, f


def p_lathe(profile, seg=20):
    """Revolve a 2D profile [(r, z), ...] (bottom -> top) around the Z axis."""
    v, f, rings = [], [], []
    for (r, z) in profile:
        if r <= 1e-9:
            rings.append(("pole", len(v)))
            v.append((0.0, 0.0, z))
        else:
            rings.append(("ring", len(v)))
            for j in range(seg):
                a = 2 * math.pi * j / seg
                v.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(len(profile) - 1):
        t0, s0 = rings[i]
        t1, s1 = rings[i + 1]
        if t0 == "pole" and t1 == "ring":
            for j in range(seg):
                k = (j + 1) % seg
                f.append((s0, s1 + k, s1 + j))
        elif t0 == "ring" and t1 == "pole":
            for j in range(seg):
                k = (j + 1) % seg
                f.append((s1, s0 + j, s0 + k))
        elif t0 == "ring" and t1 == "ring":
            for j in range(seg):
                k = (j + 1) % seg
                f.append((s0 + j, s0 + k, s1 + k, s1 + j))
    return v, f


def p_loft(rings, cap_bottom=True, cap_top=True):
    """Bridge a stack of equal-length vertex rings into a solid."""
    n = len(rings[0])
    v, f = [], []
    for r in rings:
        v.extend([tuple(p) for p in r])
    for i in range(len(rings) - 1):
        a = i * n
        b = (i + 1) * n
        for j in range(n):
            k = (j + 1) % n
            f.append((a + j, a + k, b + k, b + j))
    if cap_bottom:
        f.append(tuple(range(n - 1, -1, -1)))
    if cap_top:
        off = (len(rings) - 1) * n
        f.append(tuple(range(off, off + n)))
    return v, f


def p_convex_hull(points):
    """Convex hull of a point cloud (triangulated)."""
    bm = bmesh.new()
    for p in points:
        bm.verts.new(Vector(p))
    bm.verts.ensure_lookup_table()
    bmesh.ops.convex_hull(bm, input=list(bm.verts), use_existing_faces=False)
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    bm.faces.ensure_lookup_table()
    v = [tuple(vert.co) for vert in bm.verts]
    f = [tuple(vert.index for vert in face.verts) for face in bm.faces]
    bm.free()
    return v, f


def _ortho_basis(t, ref):
    """Orthonormal (side, up) pair perpendicular to tangent t."""
    t = Vector(t).normalized()
    r = Vector(ref).normalized()
    if abs(t.dot(r)) > 0.995:
        r = Vector((1.0, 0.0, 0.0)) if abs(t.x) < 0.9 else Vector((0.0, 1.0, 0.0))
        if abs(t.dot(r)) > 0.995:
            r = Vector((0.0, 1.0, 0.0))
    s = t.cross(r).normalized()
    u = t.cross(s).normalized()
    return s, u


def p_sweep(path, profile, hints=None, caps=True, up=(0.0, 0.0, 1.0),
            closed=False):
    """Sweep a 2D profile [(a, b), ...] along a 3D polyline.

    ``profile`` may also be a list of per-point profiles (same point count as
    ``path``), which allows the tube radius to vary along the sweep.
    """
    n = len(path)
    per_point = bool(profile) and isinstance(profile[0][0], (list, tuple))
    m = len(profile[0]) if per_point else len(profile)
    v, f = [], []
    for i in range(n):
        prof = profile[i] if per_point else profile
        p = Vector(path[i])
        if closed:
            t = Vector(path[(i + 1) % n]) - Vector(path[(i - 1) % n])
        elif i == 0:
            t = Vector(path[1]) - Vector(path[0])
        elif i == n - 1:
            t = Vector(path[-1]) - Vector(path[-2])
        else:
            t = Vector(path[i + 1]) - Vector(path[i - 1])
        if t.length < 1e-9:
            t = Vector((0.0, 0.0, 1.0))
        t.normalize()
        if hints is not None:
            s = Vector(hints[i])
            s = s - t * s.dot(t)
            if s.length < 1e-6:
                s, u = _ortho_basis(t, up)
            else:
                s.normalize()
                u = t.cross(s).normalized()
        else:
            s, u = _ortho_basis(t, up)
        for (a, b) in prof:
            v.append(tuple(p + s * a + u * b))
    span = range(n) if closed else range(n - 1)
    for i in span:
        a = i * m
        b = ((i + 1) % n) * m
        for j in range(m):
            k = (j + 1) % m
            f.append((a + j, a + k, b + k, b + j))
    if caps and not closed:
        f.append(tuple(range(m - 1, -1, -1)))
        off = (n - 1) * m
        f.append(tuple(range(off, off + m)))
    return v, f


def circ_profile(radius, seg=8):
    """Circular sweep profile."""
    return [(radius * math.cos(2 * math.pi * j / seg),
             radius * math.sin(2 * math.pi * j / seg)) for j in range(seg)]


def rect_profile(w, t, seg=1):
    """Rectangular sweep profile (width across, thickness up)."""
    hw, ht = w / 2.0, t / 2.0
    return [(hw, -ht), (hw, ht), (-hw, ht), (-hw, -ht)]


def circle_poly(r, seg=24, a0=0.0, a1=2 * math.pi):
    return [(r * math.cos(a0 + (a1 - a0) * j / seg),
             r * math.sin(a0 + (a1 - a0) * j / seg)) for j in range(seg)]


def ellipse_poly(rx, ry, seg=24, a0=0.0, a1=2 * math.pi):
    return [(rx * math.cos(a0 + (a1 - a0) * j / seg),
             ry * math.sin(a0 + (a1 - a0) * j / seg)) for j in range(seg)]


def sector_poly(r1, r2, a0, a1, steps=8):
    """Annular sector outline (outer arc forward, inner arc back)."""
    pts = []
    for j in range(steps + 1):
        a = a0 + (a1 - a0) * j / steps
        pts.append((r2 * math.cos(a), r2 * math.sin(a)))
    for j in range(steps, -1, -1):
        a = a0 + (a1 - a0) * j / steps
        pts.append((r1 * math.cos(a), r1 * math.sin(a)))
    return pts


def stroke_outline(points, width):
    """Outline polygon of a stroked open polyline (mitre joints)."""
    pts = [Vector(p) for p in points]
    n = len(pts)
    normals = []
    for i in range(n - 1):
        d = (pts[i + 1] - pts[i]).normalized()
        normals.append(Vector((-d.y, d.x)))
    left = []
    right = []
    for i in range(n):
        if i == 0:
            nm = normals[0]
        elif i == n - 1:
            nm = normals[-1]
        else:
            nm = (normals[i - 1] + normals[i])
            nm = nm.normalized() if nm.length > 1e-6 else normals[i]
        left.append(tuple(pts[i] + nm * (width / 2.0)))
        right.append(tuple(pts[i] - nm * (width / 2.0)))
    return left + right[::-1]


# ==========================================================================
# Mesh builder
# ==========================================================================
class Builder:
    """Accumulates primitives into a single multi-material mesh."""

    def __init__(self):
        self.verts = []
        self.faces = []
        self.fmat = []
        self.fsmooth = []
        self.vcols = []
        self._mats = []
        self._midx = {}

    # -- internals --------------------------------------------------------
    def mat_index(self, key):
        if key not in self._midx:
            self._midx[key] = len(self._mats)
            self._mats.append(key)
        return self._midx[key]

    @staticmethod
    def _mx(center=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
        m = Matrix.Translation(Vector(center)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
        if tuple(scale) != (1, 1, 1):
            m = m @ Matrix.Diagonal(Vector(scale)).to_4x4()
        return m

    def add(self, verts, faces, mat="navy", matrix=None, colors=None,
            smooth=False):
        off = len(self.verts)
        mi = self.mat_index(mat)
        if matrix is not None:
            verts = [matrix @ Vector(v) for v in verts]
        self.verts.extend(tuple(v) for v in verts)
        for f in faces:
            self.faces.append(tuple(i + off for i in f))
            self.fmat.append(mi)
            self.fsmooth.append(smooth)
        if colors is None:
            self.vcols.extend([None] * len(verts))
        else:
            self.vcols.extend(colors)
        return self

    # -- convenience primitives -------------------------------------------
    def box(self, center, size, mat="navy", rot=(0, 0, 0), **kw):
        v, f = p_cube(*size)
        return self.add(v, f, mat, self._mx(center, rot), **kw)

    def cyl(self, center, r, h, mat="navy", seg=16, rot=(0, 0, 0), caps=True,
            **kw):
        v, f = p_cylinder(r, h, seg, caps)
        return self.add(v, f, mat, self._mx(center, rot), **kw)

    def cone(self, center, r1, r2, h, mat="navy", seg=16, rot=(0, 0, 0),
             **kw):
        v, f = p_cone(r1, r2, h, seg)
        return self.add(v, f, mat, self._mx(center, rot), **kw)

    def ball(self, center, r, mat="navy", useg=16, vseg=8, rot=(0, 0, 0),
             scale=(1, 1, 1), smooth=True, **kw):
        v, f = p_uvsphere(r, useg, vseg)
        return self.add(v, f, mat, self._mx(center, rot, scale), smooth=smooth, **kw)

    def torus(self, center, R, r, mat="navy", mseg=24, nseg=10, rot=(0, 0, 0),
              arc=2 * math.pi, smooth=True, **kw):
        v, f = p_torus(R, r, mseg, nseg, arc)
        return self.add(v, f, mat, self._mx(center, rot), smooth=smooth, **kw)

    def prism(self, center, poly, h, mat="navy", rot=(0, 0, 0), **kw):
        v, f = p_prism(poly, h)
        return self.add(v, f, mat, self._mx(center, rot), **kw)

    def ring(self, center, outer, inner, h, mat="navy", rot=(0, 0, 0), **kw):
        v, f = p_annulus(outer, inner, h)
        return self.add(v, f, mat, self._mx(center, rot), **kw)

    def tube(self, center, r_out, r_in, h, mat="navy", seg=16, rot=(0, 0, 0),
             cap_bottom=True, cap_top=False, **kw):
        v, f = p_tube(r_out, r_in, h, seg, cap_bottom, cap_top)
        return self.add(v, f, mat, self._mx(center, rot), **kw)

    def shell(self, center, r1, r2, t, h, mat="navy", seg=20, rot=(0, 0, 0),
              cap_bottom=False, cap_top=True, **kw):
        v, f = p_shell(r1, r2, t, h, seg, cap_bottom, cap_top)
        return self.add(v, f, mat, self._mx(center, rot), **kw)

    def lathe(self, center, profile, mat="navy", seg=20, rot=(0, 0, 0), **kw):
        v, f = p_lathe(profile, seg)
        return self.add(v, f, mat, self._mx(center, rot), **kw)

    def loft(self, rings, mat="navy", center=(0, 0, 0), rot=(0, 0, 0),
             cap_bottom=True, cap_top=True, **kw):
        v, f = p_loft(rings, cap_bottom, cap_top)
        return self.add(v, f, mat, self._mx(center, rot), **kw)

    def sweep(self, path, profile, mat="navy", hints=None, caps=True,
              up=(0, 0, 1), closed=False, center=(0, 0, 0), rot=(0, 0, 0),
              smooth=True, **kw):
        v, f = p_sweep(path, profile, hints, caps, up, closed)
        return self.add(v, f, mat, self._mx(center, rot), smooth=smooth, **kw)

    # -- output -----------------------------------------------------------
    def to_object(self, name, collection, gradient=False):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update(calc_edges=True)
        for i, poly in enumerate(mesh.polygons):
            poly.material_index = self.fmat[i]
            poly.use_smooth = self.fsmooth[i]
        if gradient:
            mesh.materials.append(gradient_material())
        else:
            for key in self._mats:
                mesh.materials.append(material(key))
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        # NB: the colour attribute must be written *after* the bmesh pass -
        # a bmesh round trip does not preserve colour attributes.
        if any(c is not None for c in self.vcols) and \
                len(self.vcols) == len(mesh.vertices):
            attr = mesh.color_attributes.new(name="Color", type="FLOAT_COLOR",
                                             domain="POINT")
            for i, c in enumerate(self.vcols):
                attr.data[i].color = c if c is not None else (1.0, 1.0, 1.0, 1.0)
        obj = bpy.data.objects.new(name, mesh)
        collection.objects.link(obj)
        return obj


# ==========================================================================
# Scene helpers
# ==========================================================================
def clear_scene():
    """Wipe every object / mesh / collection from the current file."""
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh)
    for coll in list(bpy.data.collections):
        bpy.data.collections.remove(coll)
    for cam in list(bpy.data.cameras):
        bpy.data.cameras.remove(cam)
    for light in list(bpy.data.lights):
        bpy.data.lights.remove(light)


def get_collection():
    coll = bpy.data.collections.get(COLL_NAME)
    if coll is None:
        coll = bpy.data.collections.new(COLL_NAME)
        bpy.context.scene.collection.children.link(coll)
    return coll


def count_tris(obj):
    """Triangle count of the evaluated (modifier applied) mesh."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    tris = 0
    for poly in me.polygons:
        tris += max(0, len(poly.vertices) - 2)
    ev.to_mesh_clear()
    return tris


def normalise(obj, max_dim=2.4, min_dim=0.30):
    """Centre the asset in XY, sit it on Z=0, and normalise its overall size."""
    me = obj.data
    co = [v.co for v in me.vertices]
    minx = min(c.x for c in co)
    maxx = max(c.x for c in co)
    miny = min(c.y for c in co)
    maxy = max(c.y for c in co)
    minz = min(c.z for c in co)
    maxz = max(c.z for c in co)
    cx, cy = (minx + maxx) / 2.0, (miny + maxy) / 2.0
    dim = max(maxx - minx, maxy - miny, maxz - minz)
    scale = 1.0
    if dim > max_dim:
        scale = max_dim / dim
    elif dim < min_dim:
        scale = min_dim / dim
    off = Vector((cx, cy, minz))
    for v in me.vertices:
        v.co = (v.co - off) * scale
    me.update()
    obj.location = (0.0, 0.0, 0.0)
    obj.scale = (1.0, 1.0, 1.0)
    obj.rotation_euler = (0.0, 0.0, 0.0)
    return obj


def add_bevel(obj, width=0.05, segments=3, angle=35.0):
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(angle)
    mod.miter_outer = "MITER_ARC"
    return mod


def link_cyl(b, p0, p1, r, mat="navy", seg=8, **kw):
    """Cylinder spanning two points (rods, wires, spokes, rays)."""
    p0 = Vector(p0)
    p1 = Vector(p1)
    d = p1 - p0
    h = d.length
    if h < 1e-6:
        return None
    rot = d.to_track_quat("Z", "Y").to_euler()
    return b.cyl((p0 + p1) / 2.0, r, h, mat, seg=seg, rot=rot, **kw)


def xform(center, rot, point):
    """Local point -> world point for a centre + XYZ euler rotation."""
    return Vector(center) + Euler(rot, "XYZ").to_matrix() @ Vector(point)


def export_glb(obj, path, slug):
    """Export a single object as a binary glTF file."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    obj["nerdlyy_slug"] = slug
    obj["nerdlyy_category"] = CATEGORY
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        use_selection=True,
        check_existing=False,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_extras=True,
        export_vertex_color="MATERIAL",
    )
    return path


# ==========================================================================
# EDUCATIONAL OBJECTS  (16)
# ==========================================================================
def build_abacus(b):
    """Counting frame: navy frame, five rods, alternating beads."""
    b.box((0, 0, 0.04), (1.16, 0.30, 0.08), "navy")
    b.box((0, 0, 0.66), (1.16, 0.30, 0.08), "navy")
    for sx in (-1, 1):
        b.box((sx * 0.54, 0, 0.35), (0.08, 0.30, 0.62), "navy")
    for i in range(5):
        z = 0.14 + i * 0.12
        b.cyl((0, 0, z), 0.013, 1.02, "neutral", seg=8, rot=(0, math.pi / 2, 0))
        for k in range(8):
            x = -0.42 + k * 0.105
            mat = "orange" if (i + k) % 2 == 0 else "blue"
            b.cyl((x, 0, z), 0.052, 0.030, mat, seg=12,
                  rot=(0, math.pi / 2, 0), smooth=True)


def build_balance_scale(b):
    """Two-pan balance on a navy column."""
    b.cyl((0, 0, 0.03), 0.34, 0.06, "navy", seg=24)
    b.cone((0, 0, 0.11), 0.17, 0.07, 0.10, "navy", seg=16)
    b.cyl((0, 0, 0.44), 0.045, 0.56, "navy", seg=12)
    b.cyl((0, 0, 0.74), 0.07, 0.10, "orange", seg=12)
    b.box((0, 0, 0.82), (1.06, 0.05, 0.045), "orange")
    for sx, load in ((-1, True), (1, False)):
        px = sx * 0.48
        b.cyl((px, 0, 0.35), 0.20, 0.025, "paper", seg=20)
        b.cyl((px, 0, 0.31), 0.19, 0.06, "blue_pale", seg=20)
        for a in (math.pi / 2, math.pi / 2 + 2.1, math.pi / 2 - 2.1):
            p0 = (px + 0.17 * math.cos(a), 0.17 * math.sin(a), 0.37)
            p1 = (sx * 0.52, 0, 0.80)
            link_cyl(b, p0, p1, 0.009, "neutral", seg=6)
        if load:
            b.ball((px, 0, 0.44), 0.08, "orange", useg=14, vseg=8)


def build_beaker(b):
    """Laboratory beaker with graduations and liquid."""
    b.tube((0, 0, 0.50), 0.48, 0.44, 1.0, "blue_pale", seg=24)
    b.torus((0, 0, 1.00), 0.46, 0.028, "blue_pale", mseg=24, nseg=8)
    b.cyl((0, 0, 0.27), 0.43, 0.46, "blue", seg=24)
    for i in range(4):
        z = 0.24 + i * 0.17
        b.box((0.478, 0.0, z), (0.03, 0.14, 0.014), "navy")


def build_conical_flask(b):
    """Erlenmeyer flask: wide base, tapered shoulder, narrow neck."""
    prof = [(0.0, 0.0), (0.55, 0.0), (0.58, 0.06), (0.17, 0.82),
            (0.16, 1.08), (0.0, 1.08)]
    b.lathe((0, 0, 0), prof, "blue_pale", seg=24)
    b.torus((0, 0, 1.08), 0.16, 0.022, "blue_pale", mseg=20, nseg=8)
    liq = [(0.0, 0.02), (0.42, 0.02), (0.13, 0.46), (0.0, 0.46)]
    b.lathe((0, 0, 0), liq, "blue", seg=20)


def build_graduated_cylinder(b):
    """Tall measuring cylinder on a footed base."""
    b.cyl((0, 0, 0.04), 0.42, 0.08, "navy", seg=20)
    b.cyl((0, 0, 0.72), 0.20, 1.28, "blue_pale", seg=20)
    b.torus((0, 0, 1.36), 0.20, 0.024, "blue_pale", mseg=20, nseg=8)
    b.cyl((0, 0, 0.44), 0.185, 0.70, "blue", seg=20)
    for i in range(9):
        z = 0.22 + i * 0.12
        b.box((0.202, 0.0, z), (0.03, 0.11 if i % 2 else 0.17, 0.012), "navy")


def build_microscope_slide(b):
    """Glass slide with a frosted end, a label and a specimen."""
    b.box((0, 0, 0.008), (0.76, 0.25, 0.016), "blue_pale")
    b.box((-0.25, 0, 0.017), (0.20, 0.24, 0.005), "paper")
    b.box((0.21, 0, 0.018), (0.26, 0.15, 0.005), "orange")
    b.box((0.02, 0, 0.020), (0.11, 0.11, 0.006), "white")


def build_compass(b):
    """Drawing compass: hinged legs, arc handle, steel point."""
    b.torus((0, 0, 0.88), 0.17, 0.022, "navy", mseg=22, nseg=8,
            arc=math.pi * 1.25)
    b.cyl((0, 0, 0.80), 0.048, 0.11, "orange", seg=12, rot=(math.pi / 2, 0, 0))
    b.cone((-0.10, 0, 0.40), 0.009, 0.030, 0.80, "navy", seg=8,
           rot=(0, 0.13, 0))
    b.cone((0.10, 0, 0.40), 0.009, 0.030, 0.80, "navy", seg=8,
           rot=(0, -0.13, 0))
    b.cone((0, 0, 0.02), 0.0, 0.010, 0.07, "orange", seg=6)


def build_protractor(b):
    """Half-disc protractor with radial tick marks."""
    poly = circle_poly(0.56, 30, 0.0, math.pi)
    b.prism((0, 0, 0.03), poly, 0.05, "blue_pale")
    for i in range(13):
        a = math.pi * i / 12
        r0 = 0.40 if i % 3 == 0 else 0.45
        link_cyl(b, (r0 * math.cos(a), r0 * math.sin(a), 0.062),
                 (0.53 * math.cos(a), 0.53 * math.sin(a), 0.062),
                 0.008, "navy", seg=4)
    b.cyl((0, 0, 0.065), 0.055, 0.02, "orange", seg=12)


def build_ruler(b):
    """Ruler with engraved metric ticks and a brand edge stripe."""
    b.box((0, 0, 0.015), (2.00, 0.24, 0.03), "paper")
    for i in range(21):
        x = -0.95 + i * 0.095
        ln = 0.13 if i % 5 == 0 else 0.07
        b.box((x, 0.12 - ln / 2, 0.033), (0.014, ln, 0.006), "navy")
    b.box((0, -0.108, 0.033), (1.94, 0.016, 0.006), "blue")


def build_set_square(b):
    """Triangular set square with an open centre."""
    outer = [(0.0, 0.56), (-0.48, -0.28), (0.48, -0.28)]
    inner = [(0.0, 0.33), (-0.28, -0.17), (0.28, -0.17)]
    b.ring((0, 0, 0.035), outer, inner, 0.07, "blue_pale")


def build_atom_model(b):
    """Bohr-style atom: clustered nucleus, three orbits, electrons."""
    b.ball((0.0, 0.0, 0.62), 0.14, "orange", useg=16, vseg=10)
    b.ball((0.13, 0.06, 0.55), 0.11, "orange", useg=16, vseg=10)
    b.ball((-0.09, 0.11, 0.70), 0.10, "orange", useg=16, vseg=10)
    planes = ((0.0, 0.55), (math.pi / 3, 2.30), (2 * math.pi / 3, 4.10))
    for (tilt, ang) in planes:
        rot = (math.pi / 2, tilt, 0.0)
        b.torus((0, 0, 0.62), 0.55, 0.016, "blue", mseg=40, nseg=6, rot=rot)
        p = xform((0, 0, 0.62), rot, (0.55 * math.cos(ang), 0.55 * math.sin(ang), 0))
        b.ball(p, 0.075, "blue_deep", useg=14, vseg=8)


def build_dna_helix(b):
    """Double helix: two helical strands joined by base-pair rungs."""
    turns, height, radius, n = 2.5, 1.60, 0.32, 96
    s1, s2 = [], []
    for i in range(n + 1):
        t = i / n
        a = 2 * math.pi * turns * t
        z = height * t
        s1.append((radius * math.cos(a), radius * math.sin(a), z))
        s2.append((radius * math.cos(a + math.pi), radius * math.sin(a + math.pi), z))
    b.sweep(s1, circ_profile(0.034, 8), mat="blue")
    b.sweep(s2, circ_profile(0.034, 8), mat="orange")
    for i in range(15):
        t = (i + 0.5) / 15
        a = 2 * math.pi * turns * t
        z = height * t
        p0 = (radius * math.cos(a), radius * math.sin(a), z)
        p1 = (-p0[0], -p0[1], z)
        link_cyl(b, p0, p1, 0.022, "neutral", seg=6)


def build_molecule(b):
    """Ball-and-stick molecule: ring of atoms, bonds and a substituent."""
    radius, z = 0.46, 0.62
    ring = []
    for i in range(6):
        a = 2 * math.pi * i / 6
        ring.append((radius * math.cos(a), radius * math.sin(a), z))
    for i, p in enumerate(ring):
        link_cyl(b, p, ring[(i + 1) % 6], 0.034, "neutral", seg=6)
        link_cyl(b, p, (0.0, 0.0, z), 0.034, "neutral", seg=6)
        b.ball(p, 0.10, "blue" if i % 2 == 0 else "orange", useg=14, vseg=8)
    b.ball((0, 0, z), 0.125, "white", useg=14, vseg=8)
    p2 = (ring[0][0] * 1.5, ring[0][1] * 1.5, z)
    link_cyl(b, ring[0], p2, 0.034, "neutral", seg=6)
    b.ball(p2, 0.11, "paper", useg=14, vseg=8)


def build_solar_system(b):
    """Orbital model: sun, four planetary rings, pedestal."""
    b.cyl((0, 0, 0.04), 0.50, 0.08, "navy", seg=24)
    b.cyl((0, 0, 0.20), 0.045, 0.24, "navy", seg=10)
    z = 0.36
    b.ball((0, 0, z), 0.16, "orange", useg=18, vseg=10)
    planets = ((0.44, "blue", 0.075, 0.4), (0.64, "blue_pale", 0.060, 2.5),
               (0.84, "orange", 0.050, 4.4), (1.04, "neutral", 0.042, 5.7))
    for (r, mat, pr, ang) in planets:
        b.torus((0, 0, z), r, 0.013, "navy", mseg=44, nseg=6)
        b.ball((r * math.cos(ang), r * math.sin(ang), z), pr, mat, useg=14, vseg=8)


def build_pencil(b):
    """Hexagonal pencil: wood cone, graphite, painted barrel, ferrule, eraser."""
    hexa = circle_poly(0.085, 6, math.pi / 6)
    b.prism((0, 0, 0.95), hexa, 1.30, "orange")
    b.cone((0, 0, 0.15), 0.0, 0.086, 0.30, "paper", seg=12)
    b.cone((0, 0, 0.04), 0.0, 0.030, 0.08, "navy", seg=8)
    b.cyl((0, 0, 1.67), 0.088, 0.14, "blue", seg=12)
    b.cyl((0, 0, 1.82), 0.082, 0.16, "paper", seg=12)


def build_eraser(b):
    """Rounded eraser with a brand sleeve band."""
    b.box((0, 0, 0.09), (0.36, 0.20, 0.18), "paper")
    b.box((0, 0, 0.09), (0.15, 0.205, 0.185), "blue")


# ==========================================================================
# SCIENTIFIC OBJECTS  (12)
# ==========================================================================
def build_horseshoe_magnet(b):
    """U-shaped horseshoe magnet with orange pole caps."""
    R = 0.45
    path = [(R, 0, 0.0), (R, 0, R)]
    for i in range(1, 21):
        a = math.pi * i / 20
        path.append((R * math.cos(a), 0.0, R + R * math.sin(a)))
    path.append((-R, 0, 0.0))
    b.sweep(path, rect_profile(0.19, 0.17), mat="navy", up=(0, 1, 0))
    for sx in (-1, 1):
        b.box((sx * R, 0, 0.06), (0.19, 0.17, 0.13), "orange")


def build_bar_magnet(b):
    """Two-tone bar magnet with softened edges."""
    b.box((-0.25, 0, 0.11), (0.48, 0.22, 0.22), "orange")
    b.box((0.25, 0, 0.11), (0.48, 0.22, 0.22), "navy")


def build_iron_filings(b):
    """Bar magnet surrounded by aligned iron filings following field lines."""
    b.box((-0.17, 0, 0.10), (0.30, 0.18, 0.20), "orange")
    b.box((0.17, 0, 0.10), (0.30, 0.18, 0.20), "navy")
    rng = random.Random(7)
    for sgn in (1, -1):
        for i in range(7):
            R = 0.32 + i * 0.09
            steps = 11
            for k in range(steps):
                a = math.pi * (k + 0.5) / steps
                p = (R * math.cos(a), 0.0, 0.10 + sgn * R * math.sin(a))
                tang = (-math.sin(a), 0.0, sgn * math.cos(a))
                ln = 0.085 + rng.random() * 0.05
                d = Vector(tang).normalized() * (ln / 2.0)
                link_cyl(b, Vector(p) - d, Vector(p) + d, 0.009, "neutral", seg=4)
    for sx in (-1, 1):
        for k in range(10):
            a = rng.uniform(0, math.pi * 2)
            rr = rng.uniform(0.16, 0.26)
            p = (sx * 0.36 + rr * math.cos(a) * 0.35, rr * math.sin(a) * 0.5,
                 0.10 + rr * 0.3)
            b.ball(p, 0.014, "neutral", useg=6, vseg=4)


def build_gyroscope(b):
    """Precessing gyroscope: gimbal ring, rotor disc, axle and yoke."""
    b.cyl((0, 0, 0.05), 0.42, 0.10, "navy", seg=24)
    b.box((0, 0.17, 0.30), (0.13, 0.09, 0.46), "navy")
    b.box((0, -0.17, 0.30), (0.13, 0.09, 0.46), "navy")
    b.torus((0, 0, 0.54), 0.48, 0.036, "navy", mseg=30, nseg=8,
            rot=(0, math.pi / 2, 0))
    b.cyl((0, 0, 0.54), 0.40, 0.07, "orange", seg=24, rot=(0, math.pi / 2, 0))
    b.cyl((0, 0, 0.54), 0.05, 1.20, "neutral", seg=10, rot=(0, math.pi / 2, 0))


def build_prism(b):
    """Optical prism with an incident and a refracted ray."""
    tri = [(0.0, 0.50), (-0.42, -0.28), (0.42, -0.28)]
    b.prism((0, 0, 0.45), tri, 0.90, "blue_pale")
    link_cyl(b, (-1.05, 0.22, 0.45), (-0.16, 0.22, 0.45), 0.022, "orange", seg=8)
    link_cyl(b, (0.10, 0.10, 0.45), (0.95, -0.45, 0.45), 0.022, "orange", seg=8)
    link_cyl(b, (-1.05, 0.22, 0.45), (-1.35, 0.22, 0.45), 0.012, "blue", seg=6)


def build_magnet_field_lines(b):
    """Bar magnet wrapped by labelled magnetic field arcs."""
    b.box((-0.30, 0, 0.12), (0.56, 0.20, 0.24), "orange")
    b.box((0.30, 0, 0.12), (0.56, 0.20, 0.24), "navy")
    for sgn in (1, -1):
        for i in range(5):
            R = 0.42 + i * 0.17
            pts = []
            for k in range(15):
                a = math.pi * k / 14
                x = -0.58 + 1.16 * k / 14
                pts.append((x, 0.0, 0.12 + sgn * R * math.sin(a)))
            b.sweep(pts, circ_profile(0.014, 6), mat="blue")


def build_pendulum(b):
    """Swinging pendulum on a stand."""
    b.cyl((0, 0, 0.04), 0.30, 0.08, "navy", seg=20)
    b.cyl((0, 0, 0.62), 0.035, 1.10, "navy", seg=12)
    b.box((0.07, 0, 1.19), (0.28, 0.10, 0.06), "orange")
    ang = math.radians(32)
    top = Vector((0.16, 0.0, 1.16))
    bot = top + Vector((math.sin(ang) * 0.85, 0.0, -math.cos(ang) * 0.85))
    link_cyl(b, top, bot, 0.009, "neutral", seg=6)
    b.ball(bot, 0.115, "orange", useg=16, vseg=10)


def build_spring(b):
    """Coil spring."""
    turns, height, radius, n = 7.0, 1.05, 0.27, 150
    path = []
    for i in range(n + 1):
        t = i / n
        a = 2 * math.pi * turns * t
        path.append((radius * math.cos(a), radius * math.sin(a), height * t))
    b.sweep(path, circ_profile(0.040, 8), mat="blue")


def build_heat_lamp(b):
    """Laboratory heat lamp: base, stem, shade and bulb."""
    b.cyl((0, 0, 0.05), 0.34, 0.10, "navy", seg=20)
    b.cyl((0, 0, 0.45), 0.035, 0.72, "navy", seg=10)
    b.box((0.16, 0, 0.80), (0.36, 0.06, 0.06), "navy")
    b.shell((0.36, 0, 0.94), 0.34, 0.14, 0.035, 0.36, "orange", seg=20,
            cap_bottom=False, cap_top=True)
    b.cyl((0.36, 0, 1.15), 0.09, 0.08, "navy", seg=12)
    b.ball((0.36, 0, 0.98), 0.095, "paper", useg=16, vseg=10)


def build_lens(b):
    """Biconvex lens with a thin retaining ring."""
    prof = []
    for i in range(-8, 9):
        t = math.pi * i / 16.0
        prof.append((0.56 * math.sin(t), 0.15 * math.cos(t)))
    b.lathe((0, 0, 0.62), prof, "blue", seg=26, rot=(math.pi / 2, 0, 0))
    b.torus((0, 0, 0.62), 0.56, 0.022, "navy", mseg=28, nseg=8,
            rot=(math.pi / 2, 0, 0))


def build_mirror(b):
    """Oval hand mirror with a tinted face and a handle."""
    outer = ellipse_poly(0.46, 0.60, 24)
    inner = ellipse_poly(0.39, 0.53, 24)
    b.ring((0, 0, 0.88), outer, inner, 0.08, "navy")
    b.prism((0, 0, 0.875), inner, 0.02, "blue_pale")
    link_cyl(b, (0, -0.58, 0.80), (0, -1.02, 0.42), 0.045, "navy", seg=12)
    b.ball((0, -1.02, 0.40), 0.055, "orange", useg=12, vseg=8)


def build_pulley(b):
    """Pulley wheel in a bracket with a rope over the sheave."""
    b.box((-0.36, 0, 0.32), (0.10, 0.36, 0.64), "navy")
    b.box((0.36, 0, 0.32), (0.10, 0.36, 0.64), "navy")
    b.cyl((0, 0, 0.64), 0.055, 0.42, "neutral", seg=10, rot=(math.pi / 2, 0, 0))
    b.cyl((0, 0, 0.64), 0.28, 0.09, "blue", seg=24, rot=(math.pi / 2, 0, 0))
    b.torus((0, 0, 0.64), 0.285, 0.028, "blue", mseg=24, nseg=8,
            rot=(math.pi / 2, 0, 0))
    for i in range(6):
        a = 2 * math.pi * i / 6
        b.box((0.15 * math.cos(a), 0, 0.64 + 0.15 * math.sin(a)),
              (0.26, 0.05, 0.05), "blue", rot=(0, -a, 0))
    R = 0.32
    path = [(-R, 0, 0.12)]
    for k in range(15):
        a = math.pi - math.pi * k / 14
        path.append((R * math.cos(a), 0, 0.64 + R * math.sin(a)))
    path.append((R, 0, 0.12))
    b.sweep(path, circ_profile(0.024, 6), mat="orange")
    b.box((-R, 0, 0.07), (0.14, 0.11, 0.14), "orange")
    b.box((R, 0, 0.07), (0.10, 0.09, 0.10), "neutral")


# ==========================================================================
# GEOMETRIC MODELS  (18)
# ==========================================================================
def build_cube(b):
    b.box((0, 0, 0.5), (1.0, 1.0, 1.0), "navy")


def build_rounded_cube(b):
    b.box((0, 0, 0.5), (1.0, 1.0, 1.0), "navy")


def build_sphere(b):
    b.ball((0, 0, 0.6), 0.6, "blue", useg=22, vseg=14)


def build_hemisphere(b):
    v, f = p_hemisphere(0.62, 22, 6)
    b.add(v, f, "orange", smooth=True)


def build_cylinder(b):
    b.cyl((0, 0, 0.55), 0.55, 1.10, "blue", seg=26)


def build_cone(b):
    b.cone((0, 0, 0.60), 0.66, 0.0, 1.20, "orange", seg=26)


def build_truncated_cone(b):
    b.cone((0, 0, 0.52), 0.64, 0.30, 1.04, "navy", seg=26)


def build_torus(b):
    b.torus((0, 0, 0.62), 0.62, 0.26, "blue", mseg=34, nseg=14,
            rot=(math.pi / 2, 0, 0))


def build_octahedron(b):
    r = 0.62
    pts = [(r, 0, 0), (-r, 0, 0), (0, r, 0), (0, -r, 0), (0, 0, r), (0, 0, -r)]
    v, f = p_convex_hull(pts)
    b.add(v, f, "orange")


def build_dodecahedron(b):
    phi = (1 + 5 ** 0.5) / 2.0
    pts = []
    for a in (-1, 1):
        for bq in (-1, 1):
            for c in (-1, 1):
                pts.append((a, bq, c))                 # (+-1, +-1, +-1)
    for s1 in (-1, 1):
        for s2 in (-1, 1):
            pts.append((0.0, s1 / phi, s2 * phi))     # (0, +-1/phi, +-phi)
            pts.append((s1 / phi, s2 * phi, 0.0))     # (+-1/phi, +-phi, 0)
            pts.append((s1 * phi, 0.0, s2 / phi))     # (+-phi, 0, +-1/phi)
    v, f = p_convex_hull(pts)
    b.add(v, f, "blue")


def build_icosahedron(b):
    phi = (1 + 5 ** 0.5) / 2.0
    pts = []
    for s1 in (-1, 1):
        for s2 in (-1, 1):
            pts.append((0, s1 * 1, s2 * phi))
            pts.append((s1 * 1, s2 * phi, 0))
            pts.append((s1 * phi, 0, s2 * 1))
    v, f = p_convex_hull(pts)
    b.add(v, f, "navy")


def build_triangular_prism(b):
    poly = [(0.0, 0.52), (-0.45, -0.26), (0.45, -0.26)]
    b.prism((0, 0, 0.58), poly, 1.16, "blue")


def build_hexagonal_prism(b):
    poly = circle_poly(0.52, 6, math.pi / 6)
    b.prism((0, 0, 0.58), poly, 1.16, "orange")


def build_pyramid(b):
    s, h = 0.46, 1.05
    v = [(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0), (0, 0, h)]
    f = [(0, 3, 2, 1), (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]
    b.add(v, f, "orange")


def build_frustum_pyramid(b):
    s0, s1, h = 0.48, 0.21, 0.92
    v = [(-s0, -s0, 0), (s0, -s0, 0), (s0, s0, 0), (-s0, s0, 0),
         (-s1, -s1, h), (s1, -s1, h), (s1, s1, h), (-s1, s1, h)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
         (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    b.add(v, f, "blue")


def build_torus_knot(b):
    p, q, R, r = 2, 3, 0.60, 0.19
    n = 170
    path = []
    for i in range(n):
        t = 2 * math.pi * i / n
        rr = R + r * math.cos(q * t)
        path.append((rr * math.cos(p * t), rr * math.sin(p * t),
                     r * math.sin(q * t)))
    b.sweep(path, circ_profile(0.095, 8), mat="orange", closed=True)


def build_twisted_prism(b):
    levels = 7
    rings = []
    for i in range(levels + 1):
        t = i / levels
        a = math.radians(90.0) * t
        r = 0.44
        ring = []
        for (sx, sy) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            x = sx * r * math.cos(a) - sy * r * math.sin(a)
            y = sx * r * math.sin(a) + sy * r * math.cos(a)
            ring.append((x, y, 1.20 * t))
        rings.append(ring)
    b.loft(rings, "navy")


def build_capsule(b):
    radius, straight = 0.42, 0.52
    prof = []
    for i in range(9):
        a = -math.pi / 2 + (math.pi / 2) * i / 8
        prof.append((radius * math.cos(a), -straight / 2 + radius * math.sin(a)))
    for i in range(9):
        a = (math.pi / 2) * i / 8
        prof.append((radius * math.cos(a), straight / 2 + radius * math.sin(a)))
    b.lathe((0, 0, straight / 2 + radius), prof, "blue", seg=26)


# ==========================================================================
# ABSTRACT 3D ELEMENTS  (10)
# ==========================================================================
def build_gradient_orb(b):
    """Sphere carrying a navy -> blue vertex colour gradient."""
    r = 0.62
    v, f = p_uvsphere(r, 26, 18)
    navy = hex_rgba(PAL["navy"])[:3]
    blue = hex_rgba(PAL["blue_deep"])[:3]
    cols = []
    for vv in v:
        t = (vv[2] / r + 1.0) / 2.0
        cols.append((navy[0] + (blue[0] - navy[0]) * t,
                     navy[1] + (blue[1] - navy[1]) * t,
                     navy[2] + (blue[2] - navy[2]) * t, 1.0))
    b.add(v, f, "__gradient__", colors=cols, smooth=True)


def build_ribbon_spiral(b):
    """Flat band spiralling upwards in a cone."""
    turns, height, n = 2.6, 1.55, 130
    path, hints = [], []
    for i in range(n + 1):
        t = i / n
        a = 2 * math.pi * turns * t
        r = 0.58 * (1.0 - 0.45 * t)
        path.append((r * math.cos(a), r * math.sin(a), height * t))
        hints.append((math.cos(a), math.sin(a), 0.0))
    b.sweep(path, rect_profile(0.32, 0.05), mat="blue", hints=hints)


def build_stacked_rings(b):
    radii = (0.64, 0.52, 0.40, 0.52, 0.64)
    mats = ("navy", "blue", "orange", "blue", "navy")
    for i, (r, m) in enumerate(zip(radii, mats)):
        b.torus((0, 0, 0.12 + i * 0.26), r, 0.075, m, mseg=34, nseg=10)


def build_crystal_shard(b):
    """Faceted crystal shard: jittered icosphere stretched into a shard."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.52)
    rng = random.Random(11)
    for vert in bm.verts:
        vert.co *= 1.0 + rng.uniform(-0.30, 0.30)
        vert.co.x *= 0.72
        vert.co.y *= 0.72
        vert.co.z *= 1.55
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    bm.faces.ensure_lookup_table()
    verts = [tuple(vert.co) for vert in bm.verts]
    faces = [tuple(vert.index for vert in face.verts) for face in bm.faces]
    bm.free()
    b.add(verts, faces, "blue")


def build_blob_column(b):
    """Organic blob column: lofted rings with a rippling radius."""
    levels, n = 12, 18
    rings = []
    for i in range(levels + 1):
        t = i / levels
        z = 1.60 * t
        base = 0.32 + 0.13 * math.sin(t * math.pi * 2.2)
        ring = []
        for j in range(n):
            a = 2 * math.pi * j / n
            r = base * (1.0 + 0.17 * math.sin(3 * a + t * 4.0))
            ring.append((r * math.cos(a), r * math.sin(a), z))
        rings.append(ring)
    b.loft(rings, "navy")


def build_wave_surface(b):
    """Sine wave surface slab."""
    n, size = 18, 1.8
    top, bot = [], []
    for i in range(n + 1):
        for j in range(n + 1):
            x = -size / 2 + size * i / n
            y = -size / 2 + size * j / n
            z = 0.16 * math.sin(x * 3.0) + 0.10 * math.cos(y * 2.6)
            top.append((x, y, z))
            bot.append((x, y, z - 0.08))
    verts = top + bot
    off = len(top)

    def idx(i, j):
        return i * (n + 1) + j

    faces = []
    for i in range(n):
        for j in range(n):
            a, bq = idx(i, j), idx(i, j + 1)
            c, d = idx(i + 1, j + 1), idx(i + 1, j)
            faces.append((a, bq, c, d))
            faces.append((off + a, off + d, off + c, off + bq))
    for i in range(n):
        faces.append((idx(i, 0), idx(i + 1, 0), off + idx(i + 1, 0), off + idx(i, 0)))
        faces.append((idx(i + 1, n), idx(i, n), off + idx(i, n), off + idx(i + 1, n)))
    for j in range(n):
        faces.append((idx(0, j + 1), idx(0, j), off + idx(0, j), off + idx(0, j + 1)))
        faces.append((idx(n, j), idx(n, j + 1), off + idx(n, j + 1), off + idx(n, j)))
    b.add(verts, faces, "blue")


def build_spiral_tower(b):
    """Column wrapped by a helical ramp."""
    turns, height, n = 2.2, 1.70, 130
    b.cyl((0, 0, 0.90), 0.34, 1.80, "navy", seg=22)
    path, hints = [], []
    for i in range(n + 1):
        t = i / n
        a = 2 * math.pi * turns * t
        path.append((0.44 * math.cos(a), 0.44 * math.sin(a), height * t))
        hints.append((math.cos(a), math.sin(a), 0.0))
    b.sweep(path, rect_profile(0.30, 0.07), mat="orange", hints=hints)


def build_knot_sculpture(b):
    """Tapered trefoil knot sculpture on a plinth."""
    b.cyl((0, 0, 0.05), 0.58, 0.10, "navy", seg=26)
    b.cyl((0, 0, 0.48), 0.05, 0.80, "navy", seg=10)
    n = 150
    path, profs = [], []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = math.sin(t) + 2 * math.sin(2 * t)
        y = math.cos(t) - 2 * math.cos(2 * t)
        z = -math.sin(3 * t)
        path.append((x * 0.17, y * 0.17, z * 0.17 + 1.05))
        profs.append(circ_profile(0.145 * (0.78 + 0.30 * math.sin(t)), 8))
    b.sweep(path, profs, mat="orange", closed=True)


def build_cluster(b):
    """Cluster of packed spheres."""
    specs = [((0.0, 0.0, 0.40), 0.40, "blue"),
             ((0.44, 0.14, 0.30), 0.28, "navy"),
             ((-0.40, 0.22, 0.26), 0.24, "orange"),
             ((0.12, -0.40, 0.24), 0.26, "blue_pale"),
             ((-0.14, 0.44, 0.54), 0.22, "white"),
             ((0.20, 0.32, 0.74), 0.19, "navy"),
             ((-0.32, -0.24, 0.50), 0.23, "orange")]
    for (p, r, m) in specs:
        b.ball(p, r, m, useg=16, vseg=10)


def build_spiral_staircase(b):
    """Wedge steps winding around a central column."""
    b.cyl((0, 0, 0.86), 0.09, 1.72, "navy", seg=12)
    steps = 13
    for i in range(steps):
        a = 2 * math.pi * i / steps
        z = 0.10 + i * 0.13
        poly = sector_poly(0.12, 0.54, a, a + 0.98, 6)
        b.prism((0, 0, z), poly, 0.10, "paper" if i % 2 else "blue_pale")


# ==========================================================================
# UI RELATED 3D OBJECTS  (10)
# ==========================================================================
def build_card_slab(b):
    """Rounded UI card slab with an accent bar and a rule line."""
    b.box((0, 0, 0.06), (1.60, 1.00, 0.12), "navy")
    b.box((-0.52, 0.30, 0.135), (0.36, 0.10, 0.03), "orange")
    b.box((0.16, 0.30, 0.133), (0.86, 0.06, 0.02), "blue")
    b.box((0.0, -0.16, 0.130), (1.20, 0.10, 0.02), "blue_pale")


def build_button_block(b):
    """Raised button sitting on a base plate."""
    b.box((0, 0, 0.03), (1.10, 0.62, 0.06), "paper")
    b.box((0, 0.08, 0.11), (0.76, 0.34, 0.10), "orange")
    b.box((0, -0.20, 0.075), (0.76, 0.10, 0.03), "blue")


def build_toggle_switch(b):
    """Toggle switch track with a knob on the right."""
    b.box((0, 0, 0.08), (0.90, 0.34, 0.16), "navy")
    b.box((0.25, 0, 0.17), (0.30, 0.28, 0.18), "orange")


def build_slider_knob(b):
    """Slider rail with a draggable knob."""
    b.box((0, 0, 0.03), (1.40, 0.30, 0.06), "blue_pale")
    b.box((0, 0.08, 0.055), (1.36, 0.05, 0.05), "navy")
    b.box((0, -0.08, 0.055), (1.36, 0.05, 0.05), "navy")
    b.cyl((0.22, 0, 0.17), 0.16, 0.22, "blue", seg=20)
    b.box((0.22, 0, 0.285), (0.025, 0.16, 0.02), "white")


def build_check_badge(b):
    """Round badge carrying an extruded check mark."""
    b.cyl((0, 0, 0.05), 0.46, 0.10, "navy", seg=28)
    b.torus((0, 0, 0.10), 0.46, 0.030, "blue", mseg=28, nseg=8)
    outline = stroke_outline([(-0.20, 0.02), (-0.06, -0.15), (0.22, 0.17)], 0.09)
    b.prism((0, 0, 0.115), outline, 0.05, "orange")


def build_gear(b):
    """Toothed gear with a hub bore."""
    teeth = 10
    root, tip = 0.33, 0.46
    pts = []
    for i in range(teeth):
        a0 = 2 * math.pi * i / teeth
        d = (2 * math.pi / teeth) * 0.25
        for (da, rr) in ((-d, root), (-d * 0.55, root), (-d * 0.35, tip),
                         (d * 0.35, tip), (d * 0.55, root), (d, root)):
            a = a0 + da
            pts.append((rr * math.cos(a), rr * math.sin(a)))
    bore = circle_poly(0.16, len(pts))
    b.ring((0, 0, 0.07), pts, bore, 0.14, "blue")
    b.cyl((0, 0, 0.07), 0.16, 0.145, "navy", seg=20)


def build_cursor_arrow(b):
    """Mouse-pointer arrow resting on a slab."""
    b.box((0, 0, 0.025), (0.92, 0.72, 0.05), "blue_pale")
    arrow = [(0.00, 0.00), (0.00, 0.74), (0.19, 0.57), (0.30, 0.80),
             (0.45, 0.74), (0.34, 0.51), (0.55, 0.48)]
    b.prism((0, 0, 0.10), arrow, 0.10, "navy")
    b.prism((-0.02, 0.02, 0.155), arrow, 0.02, "orange")


def build_bell(b):
    """Notification bell with clapper and hanging loop."""
    prof = [(0.34, 0.10), (0.34, 0.16), (0.28, 0.20), (0.24, 0.40),
            (0.14, 0.56), (0.05, 0.62), (0.0, 0.63)]
    b.lathe((0, 0, 0), prof, "orange", seg=24)
    inner = [(0.0, 0.14), (0.26, 0.14), (0.22, 0.24), (0.0, 0.26)]
    b.lathe((0, 0, 0), inner, "navy", seg=20)
    b.ball((0, 0, 0.06), 0.075, "navy", useg=14, vseg=8)
    b.torus((0, 0, 0.68), 0.055, 0.018, "navy", mseg=16, nseg=6)


def build_tab_bar(b):
    """Tab bar with four tabs, the second one active."""
    b.box((0, 0, 0.05), (1.80, 0.46, 0.10), "navy")
    for i in range(4):
        x = -0.66 + i * 0.44
        b.box((x, 0.26, 0.21), (0.34, 0.16, 0.24), "orange" if i == 1 else "blue")


def build_progress_bar(b):
    """Progress bar channel with a partially filled track."""
    outer = [(-0.82, -0.18), (0.82, -0.18), (0.82, 0.18), (-0.82, 0.18)]
    inner = [(-0.72, -0.08), (0.72, -0.08), (0.72, 0.08), (-0.72, 0.08)]
    b.ring((0, 0, 0.08), outer, inner, 0.16, "navy")
    b.box((0, 0, 0.025), (1.44, 0.16, 0.05), "blue_pale")
    b.box((-0.30, 0, 0.07), (0.78, 0.15, 0.09), "orange")


# ==========================================================================
# ENVIRONMENT / PROP OBJECTS  (9)
# ==========================================================================
def build_desk_tile(b):
    """Desk surface tile: slim plank with a navy edge band."""
    b.box((0, 0, 0.03), (1.30, 0.85, 0.06), "paper")
    b.box((0, -0.40, 0.032), (1.30, 0.06, 0.064), "navy")
    b.box((0, 0.16, 0.033), (0.90, 0.02, 0.006), "blue")


def build_table(b):
    """Simple table: top, apron and four legs."""
    b.box((0, 0, 0.72), (1.60, 0.90, 0.08), "paper")
    b.box((0, 0, 0.65), (1.42, 0.74, 0.06), "navy")
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box((sx * 0.70, sy * 0.36, 0.32), (0.10, 0.10, 0.64), "navy")


def build_bookshelf(b):
    """Bookshelf with three bays of books."""
    for sx in (-1, 1):
        b.box((sx * 0.62, 0, 0.72), (0.08, 0.32, 1.44), "navy")
    b.box((0, 0, 0.06), (1.32, 0.32, 0.12), "navy")
    b.box((0, 0, 1.40), (1.32, 0.32, 0.08), "navy")
    for z in (0.52, 0.96):
        b.box((0, 0, z), (1.16, 0.32, 0.06), "navy")
    rng = random.Random(5)
    mats = ("orange", "blue", "paper", "blue_pale", "navy")
    for z_base in (0.12, 0.55, 0.99):
        x = -0.54
        while x < 0.46:
            w = rng.uniform(0.05, 0.085)
            h = rng.uniform(0.24, 0.34)
            b.box((x + w / 2, 0, z_base + h / 2), (w, 0.24, h),
                  mats[rng.randrange(len(mats))])
            x += w + 0.012


def build_chair(b):
    """Block chair: seat, raked back and four legs."""
    b.box((0, 0, 0.46), (0.56, 0.54, 0.08), "paper")
    b.box((0, 0.25, 0.80), (0.56, 0.08, 0.62), "orange", rot=(-0.10, 0, 0))
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box((sx * 0.22, sy * 0.20, 0.21), (0.08, 0.08, 0.42), "navy")


def build_window_frame(b):
    """Window frame with mullions and a tinted pane."""
    b.box((0, 0.03, 0.95), (1.36, 0.03, 1.74), "blue_pale")
    for sx in (-1, 1):
        b.box((sx * 0.70, 0, 0.95), (0.12, 0.12, 1.90), "navy")
    b.box((0, 0, 1.85), (1.52, 0.12, 0.12), "navy")
    b.box((0, 0, 0.06), (1.52, 0.12, 0.12), "navy")
    b.box((0, 0, 0.95), (1.40, 0.10, 0.10), "navy")
    b.box((0, 0, 0.95), (0.10, 0.10, 1.76), "navy")


def build_plant_pot(b):
    """Pot plant: tapered pot, soil, stem and four leaves."""
    prof = [(0.0, 0.0), (0.26, 0.0), (0.28, 0.05), (0.33, 0.40),
            (0.37, 0.46), (0.37, 0.50), (0.32, 0.50), (0.29, 0.42),
            (0.24, 0.07), (0.0, 0.07)]
    b.lathe((0, 0, 0), prof, "orange", seg=24)
    b.cyl((0, 0, 0.44), 0.30, 0.05, "navy", seg=20)
    stem = [(0.0, 0.0, 0.44), (0.03, 0.01, 0.72), (0.02, 0.04, 1.00),
            (-0.04, 0.03, 1.24)]
    b.sweep(stem, circ_profile(0.022, 6), mat="navy")
    leaves = [((0.30, 0.02, 0.78), (0.0, 0.35, 0.55), "blue"),
              ((-0.28, -0.04, 0.92), (0.0, -0.30, -0.45), "blue_deep"),
              ((0.18, 0.10, 1.12), (0.25, 0.25, 0.35), "blue"),
              ((-0.12, 0.16, 1.30), (-0.20, 0.35, -0.30), "blue_deep")]
    for (p, rot, m) in leaves:
        b.ball(p, 0.24, m, useg=14, vseg=8, rot=rot, scale=(1.5, 0.16, 0.72))


def build_lamp_shade(b):
    """Lamp shade: tapered shell, rims, bulb and finial."""
    b.shell((0, 0, 0.55), 0.50, 0.26, 0.035, 0.60, "paper", seg=24,
            cap_bottom=False, cap_top=True)
    b.torus((0, 0, 0.25), 0.50, 0.026, "navy", mseg=26, nseg=8)
    b.torus((0, 0, 0.85), 0.26, 0.022, "navy", mseg=24, nseg=8)
    b.ball((0, 0, 0.78), 0.09, "orange", useg=14, vseg=8)
    b.cyl((0, 0, 0.90), 0.05, 0.07, "navy", seg=10)


def build_floor_tile(b):
    """Floor tile with a raised border and a recessed centre."""
    outer = [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)]
    inner = [(-0.41, -0.41), (0.41, -0.41), (0.41, 0.41), (-0.41, 0.41)]
    b.ring((0, 0, 0.04), outer, inner, 0.08, "paper")
    b.box((0, 0, 0.016), (0.82, 0.82, 0.032), "blue_pale")


def build_wall_panel(b):
    """Upright wall panel with a raised navy border."""
    b.box((0, 0, 0.80), (1.24, 0.05, 1.60), "paper")
    outer = [(-0.56, -0.73), (0.56, -0.73), (0.56, 0.73), (-0.56, 0.73)]
    inner = [(-0.44, -0.61), (0.44, -0.61), (0.44, 0.61), (-0.44, 0.61)]
    b.ring((0, -0.05, 0.80), outer, inner, 0.08, "navy", rot=(math.pi / 2, 0, 0))
    b.box((0, -0.01, 0.80), (0.86, 0.02, 1.20), "blue_pale")


# ==========================================================================
# ASSET TABLE
# ==========================================================================
ASSETS = [
    # ------------------------------------------------ educational (16)
    dict(slug="abacus", name="Abacus", subcategory="educational",
         build=build_abacus, tags=["maths", "counting", "classroom", "manipulative"],
         description="Counting frame with five rods and alternating orange and blue beads.",
         usage="Maths explainer, classroom illustration, e-learning 3D scene."),
    dict(slug="balance-scale", name="Balance scale", subcategory="educational",
         build=build_balance_scale, tags=["physics", "mass", "weighing", "classroom"],
         description="Two pan balance on a navy column with an orange beam and a sample weight.",
         usage="Mass and weight diagrams, comparisons page, science explainer."),
    dict(slug="beaker", name="Beaker", subcategory="educational",
         build=build_beaker, tags=["chemistry", "glassware", "liquid", "lab"],
         description="Cylindrical laboratory beaker with graduation marks and a blue liquid.",
         usage="Chemistry lessons, experiment cards, laboratory diagram panels."),
    dict(slug="conical-flask", name="Conical flask", subcategory="educational",
         build=build_conical_flask, tags=["chemistry", "glassware", "erlenmeyer", "lab"],
         description="Erlenmeyer flask with a wide base, tapered shoulder, narrow neck and liquid.",
         usage="Titration walkthroughs, chemistry kits, science course illustrations."),
    dict(slug="graduated-cylinder", name="Graduated cylinder",
         subcategory="educational", build=build_graduated_cylinder,
         tags=["chemistry", "measurement", "volume", "lab"],
         description="Footed measuring cylinder with fine graduation ticks and a blue liquid.",
         usage="Volume lessons, lab procedure cards, measurement explainers."),
    dict(slug="microscope-slide", name="Microscope slide", subcategory="educational",
         build=build_microscope_slide, tags=["biology", "microscopy", "sample", "lab"],
         description="Glass slide with a frosted end, an orange label and a specimen mount.",
         usage="Biology lessons, sample handling steps, lab kit flat lays."),
    dict(slug="compass", name="Compass", subcategory="educational",
         build=build_compass, tags=["geometry", "drawing", "tool", "studio"],
         description="Drawing compass with hinged legs, an arc handle and a steel point.",
         usage="Geometry lessons, construction kit scenes, drafting tool sets."),
    dict(slug="protractor", name="Protractor", subcategory="educational",
         build=build_protractor, tags=["geometry", "angle", "measuring", "tool"],
         description="Half disc protractor with engraved radial ticks and a centre hub.",
         usage="Angle tutorials, maths worksheets, classroom toolkit scenes."),
    dict(slug="ruler", name="Ruler", subcategory="educational",
         build=build_ruler, tags=["measuring", "maths", "tool", "stationery"],
         description="Straight metric ruler with engraved ticks and a blue brand stripe.",
         usage="Measurement diagrams, stationery kits, worksheet illustrations."),
    dict(slug="set-square", name="Set square", subcategory="educational",
         build=build_set_square, tags=["geometry", "drafting", "tool", "triangle"],
         description="Triangular set square with an open centre and pale blue body.",
         usage="Drafting tutorials, geometry tool sets, technical drawing scenes."),
    dict(slug="atom-model", name="Atom model", subcategory="educational",
         build=build_atom_model, tags=["physics", "atom", "chemistry", "model"],
         description="Bohr style atom with a clustered nucleus, three orbits and orbiting electrons.",
         usage="Atomic structure lessons, chemistry hero sections, STEM explainers."),
    dict(slug="dna-double-helix", name="DNA double helix", subcategory="educational",
         build=build_dna_helix, tags=["biology", "genetics", "dna", "model"],
         description="Two helical strands joined by base pair rungs in brand blue and orange.",
         usage="Genetics lessons, biology hero sections, lab explainer scenes."),
    dict(slug="molecule-ball-and-stick", name="Molecule ball and stick",
         subcategory="educational", build=build_molecule,
         tags=["chemistry", "molecule", "model", "atoms"],
         description="Ball and stick molecule with a six atom ring, central atom and a substituent.",
         usage="Chemistry lessons, bonding explainers, STEM hero visuals."),
    dict(slug="solar-system-orbit-model", name="Solar system orbit model",
         subcategory="educational", build=build_solar_system,
         tags=["astronomy", "solar", "planets", "model"],
         description="Pedestal model with a sun, four orbital rings and four planets.",
         usage="Space lessons, astronomy landing pages, science museum visuals."),
    dict(slug="pencil", name="Pencil", subcategory="educational",
         build=build_pencil, tags=["stationery", "writing", "school", "tool"],
         description="Hexagonal pencil with sharpened wood, graphite tip, ferrule and eraser.",
         usage="Stationery scenes, school illustrations, product cards."),
    dict(slug="eraser", name="Eraser", subcategory="educational",
         build=build_eraser, tags=["stationery", "school", "tool", "supplies"],
         description="Rounded eraser with a blue brand sleeve band.",
         usage="Stationery scenes, classroom kits, school supply lists."),
    # ------------------------------------------------ scientific (12)
    dict(slug="magnet-horseshoe", name="Horseshoe magnet",
         subcategory="scientific", build=build_horseshoe_magnet,
         tags=["magnetism", "magnet", "pole", "science"],
         description="U shaped horseshoe magnet with orange pole caps on a rectangular section.",
         usage="Magnetism lessons, science exhibits, physics hero sections."),
    dict(slug="bar-magnet", name="Bar magnet", subcategory="scientific",
         build=build_bar_magnet, tags=["magnetism", "magnet", "pole", "science"],
         description="Two tone bar magnet with softened edges, orange and navy halves.",
         usage="Field diagrams, school science sets, interactive demos."),
    dict(slug="magnetised-iron-filings", name="Magnetised iron filings",
         subcategory="scientific", build=build_iron_filings,
         tags=["magnetism", "field", "filings", "science"],
         description="Bar magnet surrounded by iron filings aligned along curved field lines.",
         usage="Field visualisation, magnetism explainers, lab demo scenes."),
    dict(slug="gyroscope", name="Gyroscope", subcategory="scientific",
         build=build_gyroscope, tags=["physics", "rotation", "precession", "mechanics"],
         description="Precessing gyroscope with a gimbal ring, orange rotor disc and axle.",
         usage="Physics lessons, mechanics explainers, motion content."),
    dict(slug="prism", name="Prism", subcategory="scientific", build=build_prism,
         tags=["optics", "light", "refraction", "science"],
         description="Optical glass prism with an incident ray and a refracted ray.",
         usage="Light and optics lessons, rainbow explainers, science diagrams."),
    dict(slug="magnet-field-lines-model", name="Magnetic field lines model",
         subcategory="scientific", build=build_magnet_field_lines,
         tags=["magnetism", "field", "model", "science"],
         description="Bar magnet wrapped by labelled magnetic field arcs in blue.",
         usage="Field diagrams, physics cards, interactive science sections."),
    dict(slug="pendulum", name="Pendulum", subcategory="scientific",
         build=build_pendulum, tags=["physics", "oscillation", "wave", "experiment"],
         description="Pendulum on a navy stand with an angled string and an orange bob.",
         usage="Wave and oscillation lessons, physics lab diagrams."),
    dict(slug="spring", name="Spring", subcategory="scientific", build=build_spring,
         tags=["physics", "elasticity", "wave", "mechanics"],
         description="Seven turn coil spring swept along a helical path.",
         usage="Hooke law lessons, mechanics explainers, motion graphics backdrops."),
    dict(slug="heat-source-lamp", name="Heat source lamp", subcategory="scientific",
         build=build_heat_lamp, tags=["chemistry", "heat", "laboratory", "equipment"],
         description="Laboratory heat lamp with a base, stem, orange shade and a bulb.",
         usage="Lab equipment panels, chemistry course scenes, equipment catalogues."),
    dict(slug="lens", name="Lens", subcategory="scientific", build=build_lens,
         tags=["optics", "glass", "light", "science"],
         description="Biconvex lens lathed from a curved profile with a navy retaining ring.",
         usage="Optics lessons, camera explainers, science diagram panels."),
    dict(slug="mirror", name="Mirror", subcategory="scientific", build=build_mirror,
         tags=["optics", "reflection", "glass", "science"],
         description="Oval hand mirror with a navy frame, tinted face and a handle.",
         usage="Optics lessons, reflection explainers, product style stills."),
    dict(slug="pulley-wheel", name="Pulley wheel", subcategory="scientific",
         build=build_pulley, tags=["mechanics", "gear", "machine", "physics"],
         description="Spoked pulley in a bracket with a rope running over the sheave.",
         usage="Simple machines lessons, mechanics diagrams, workshop scenes."),
    # ------------------------------------------------ geometric (18)
    dict(slug="cube", name="Cube", subcategory="geometric", build=build_cube,
         tags=["primitive", "solid", "box", "geometry"],
         description="Plain unit cube with sharp edges.",
         usage="Geometry primitives, block compositions, base meshes for scale studies."),
    dict(slug="rounded-cube", name="Rounded cube", subcategory="geometric",
         build=build_rounded_cube, bevel=(0.16, 4), tags=["primitive", "solid", "soft", "geometry"],
         description="Cube with heavily rounded edges and corners.",
         usage="Friendly UI blocks, soft geometry studies, playful compositions."),
    dict(slug="sphere", name="Sphere", subcategory="geometric", build=build_sphere,
         tags=["primitive", "solid", "ball", "geometry"],
         description="Smooth UV sphere with even latitude rings.",
         usage="Geometry primitives, ball compositions, physics and gravity scenes."),
    dict(slug="hemisphere", name="Hemisphere", subcategory="geometric",
         build=build_hemisphere, tags=["primitive", "solid", "dome", "geometry"],
         description="Half sphere dome with a flat circular base.",
         usage="Dome and cover compositions, geometry primitives, chart forms."),
    dict(slug="cylinder", name="Cylinder", subcategory="geometric", build=build_cylinder,
         tags=["primitive", "solid", "tube", "geometry"],
         description="Straight capped cylinder.",
         usage="Geometry primitives, column compositions, container forms."),
    dict(slug="cone", name="Cone", subcategory="geometric", build=build_cone,
         tags=["primitive", "solid", "point", "geometry"],
         description="Sharp tipped cone with a flat base.",
         usage="Geometry primitives, marker shapes, directional compositions."),
    dict(slug="truncated-cone", name="Truncated cone", subcategory="geometric",
         build=build_truncated_cone, tags=["primitive", "solid", "frustum", "geometry"],
         description="Cone with both ends cut, forming a tapered frustum.",
         usage="Geometry primitives, funnel and lamp forms, abstract compositions."),
    dict(slug="torus", name="Torus", subcategory="geometric", build=build_torus,
         tags=["primitive", "solid", "ring", "geometry"],
         description="Standing torus ring with a circular cross section.",
         usage="Ring compositions, abstract geometry, portal and loop visuals."),
    dict(slug="octahedron", name="Octahedron", subcategory="geometric",
         build=build_octahedron, tags=["primitive", "polyhedron", "solid", "geometry"],
         description="Eight faced octahedron built as a convex hull.",
         usage="Polyhedron studies, crystal and game geometry, abstract art."),
    dict(slug="dodecahedron", name="Dodecahedron", subcategory="geometric",
         build=build_dodecahedron, tags=["primitive", "polyhedron", "solid", "geometry"],
         description="Twelve faced dodecahedron built as a convex hull.",
         usage="Polyhedron studies, abstract compositions, teaching geometry."),
    dict(slug="icosahedron", name="Icosahedron", subcategory="geometric",
         build=build_icosahedron, tags=["primitive", "polyhedron", "solid", "geometry"],
         description="Twenty faced icosahedron built as a convex hull.",
         usage="Polyhedron studies, game geometry, abstract art."),
    dict(slug="triangular-prism", name="Triangular prism", subcategory="geometric",
         build=build_triangular_prism, tags=["primitive", "prism", "solid", "geometry"],
         description="Uniform triangular prism with three rectangular sides.",
         usage="Geometry primitives, prism compositions, structural studies."),
    dict(slug="hexagonal-prism", name="Hexagonal prism", subcategory="geometric",
         build=build_hexagonal_prism, tags=["primitive", "prism", "solid", "geometry"],
         description="Six sided prism with a flat top and bottom.",
         usage="Geometry primitives, nut and bolt forms, column compositions."),
    dict(slug="pyramid", name="Pyramid", subcategory="geometric", build=build_pyramid,
         tags=["primitive", "solid", "cone", "geometry"],
         description="Square based pyramid rising to a single apex.",
         usage="Geometry primitives, monument and roof forms, hierarchy visuals."),
    dict(slug="frustum-pyramid", name="Frustum pyramid", subcategory="geometric",
         build=build_frustum_pyramid, tags=["primitive", "solid", "truncated", "geometry"],
         description="Square pyramid with the tip cut off into a flat top.",
         usage="Geometry primitives, pedestal and hopper forms, architectural studies."),
    dict(slug="torus-knot", name="Torus knot", subcategory="geometric",
         build=build_torus_knot, tags=["primitive", "knot", "curve", "geometry"],
         description="Closed two three torus knot swept as a smooth orange tube.",
         usage="Abstract geometry, knot diagrams, decorative sculpture scenes."),
    dict(slug="twisted-prism", name="Twisted prism", subcategory="geometric",
         build=build_twisted_prism, tags=["primitive", "twist", "solid", "geometry"],
         description="Square prism whose cross section rotates through ninety degrees.",
         usage="Abstract geometry, twisted column studies, motion design backdrops."),
    dict(slug="capsule", name="Capsule", subcategory="geometric", build=build_capsule,
         tags=["primitive", "solid", "rounded", "geometry"],
         description="Cylinder capped by two hemispheres, lathed in one profile.",
         usage="Geometry primitives, pill and lozenge forms, soft compositions."),
    # ------------------------------------------------ abstract (10)
    dict(slug="gradient-orb", name="Gradient orb", subcategory="abstract",
         build=build_gradient_orb, gradient=True,
         tags=["gradient", "orb", "hero", "abstract"],
         description="Sphere carrying a navy to blue vertex colour gradient.",
         usage="Hero backgrounds, ambient 3D accents, loading and focus states."),
    dict(slug="ribbon-spiral", name="Ribbon spiral", subcategory="abstract",
         build=build_ribbon_spiral, tags=["ribbon", "spiral", "motion", "abstract"],
         description="Flat band spiralling upwards in a tightening cone.",
         usage="Motion backgrounds, loading art, decorative 3D accents."),
    dict(slug="stacked-rings", name="Stacked rings", subcategory="abstract",
         build=build_stacked_rings, tags=["rings", "stack", "balance", "abstract"],
         description="Five rings stacked with a tightening then widening rhythm.",
         usage="Section dividers, ambient art, layered hero compositions."),
    dict(slug="faceted-crystal-shard", name="Faceted crystal shard",
         subcategory="abstract", build=build_crystal_shard,
         tags=["crystal", "facet", "shard", "abstract"],
         description="Elongated faceted shard cut from a jittered icosahedral hull.",
         usage="Ambient hero art, product accents, abstract compositions."),
    dict(slug="blob-column", name="Blob column", subcategory="abstract",
         build=build_blob_column, tags=["organic", "column", "surface", "abstract"],
         description="Organic rippling column lofted from wavy stacked rings.",
         usage="Ambient art, character props, organic background elements."),
    dict(slug="wave-surface", name="Wave surface", subcategory="abstract",
         build=build_wave_surface, tags=["wave", "surface", "terrain", "abstract"],
         description="Sine wave surface built as a solid slab with side walls.",
         usage="Data backgrounds, ambient sections, science visuals."),
    dict(slug="spiral-tower", name="Spiral tower", subcategory="abstract",
         build=build_spiral_tower, tags=["spiral", "tower", "ramp", "abstract"],
         description="Column wrapped by a helical ramp that winds upwards.",
         usage="Architectural accents, ambient art, structural studies."),
    dict(slug="knot-sculpture", name="Knot sculpture", subcategory="abstract",
         build=build_knot_sculpture, tags=["knot", "sculpture", "taper", "abstract"],
         description="Tapered trefoil knot sculpture standing on a navy plinth.",
         usage="Gallery style hero art, abstract decor, award visuals."),
    dict(slug="cluster-of-spheres", name="Cluster of spheres", subcategory="abstract",
         build=build_cluster, tags=["cluster", "spheres", "pack", "abstract"],
         description="Seven loosely packed spheres in mixed brand colours.",
         usage="Ambient art, network visuals, playful abstract sections."),
    dict(slug="spiral-staircase-form", name="Spiral staircase form",
         subcategory="abstract", build=build_spiral_staircase,
         tags=["staircase", "spiral", "steps", "abstract"],
         description="Thirteen wedge steps winding around a central column.",
         usage="Architectural diagrams, navigation motifs, abstract compositions."),
    # ------------------------------------------------ ui (10)
    dict(slug="rounded-card-slab", name="Rounded card slab", subcategory="ui",
         build=build_card_slab, bevel=(0.035, 3),
         tags=["ui", "card", "panel", "3d"],
         description="Rounded navy card slab with an orange accent bar and a blue rule.",
         usage="3D UI mockups, card components, presentation backdrops."),
    dict(slug="button-block", name="Button block", subcategory="ui",
         build=build_button_block, bevel=(0.03, 3),
         tags=["ui", "button", "control", "3d"],
         description="Raised orange button on a pale base plate with a blue label bar.",
         usage="UI component galleries, interaction explainers, CTA visuals."),
    dict(slug="toggle-switch-body", name="Toggle switch body", subcategory="ui",
         build=build_toggle_switch, bevel=(0.07, 4),
         tags=["ui", "toggle", "switch", "3d"],
         description="Toggle switch track in navy with an orange knob on the right.",
         usage="Settings screens, form controls, component galleries."),
    dict(slug="slider-knob", name="Slider knob", subcategory="ui",
         build=build_slider_knob, tags=["ui", "slider", "control", "3d"],
         description="Slider rail with a grooved track, blue knob and a white indicator.",
         usage="Settings screens, range controls, component galleries."),
    dict(slug="checkmark-badge", name="Checkmark badge", subcategory="ui",
         build=build_check_badge, tags=["ui", "success", "badge", "3d"],
         description="Round navy badge with an extruded orange check mark.",
         usage="Success states, confirmation dialogs, feature highlights."),
    dict(slug="gear", name="Gear", subcategory="ui", build=build_gear,
         tags=["ui", "settings", "gear", "3d"],
         description="Ten toothed gear with a bored hub and a navy centre ring.",
         usage="Settings icons, configuration panels, engineering visuals."),
    dict(slug="cursor-arrow-block", name="Cursor arrow block", subcategory="ui",
         build=build_cursor_arrow, tags=["ui", "cursor", "pointer", "3d"],
         description="Mouse pointer arrow raised on a pale blue slab.",
         usage="Tutorial callouts, product walkthroughs, onboarding art."),
    dict(slug="notification-bell", name="Notification bell", subcategory="ui",
         build=build_bell, tags=["ui", "notification", "bell", "3d"],
         description="Orange bell with a dark clapper and a hanging loop.",
         usage="Notification centre art, header icons, onboarding sequences."),
    dict(slug="tab-bar-block", name="Tab bar block", subcategory="ui",
         build=build_tab_bar, tags=["ui", "tabs", "navigation", "3d"],
         description="Navigation bar with four tabs, the second one active in orange.",
         usage="Navigation prototypes, product tours, component galleries."),
    dict(slug="progress-bar-channel", name="Progress bar channel", subcategory="ui",
         build=build_progress_bar, tags=["ui", "progress", "channel", "3d"],
         description="Navy channel with a pale track and an orange partial fill.",
         usage="Onboarding progress, upload states, wizard steps."),
    # ------------------------------------------------ environment (9)
    dict(slug="desk-plane-tile", name="Desk plane tile", subcategory="environment",
         build=build_desk_tile, bevel=(0.012, 2),
         tags=["desk", "surface", "tile", "prop"],
         description="Slim desk surface tile with a navy edge band and a blue rule line.",
         usage="Workspace scenes, desk layouts, interface backdrops."),
    dict(slug="table-block", name="Table block", subcategory="environment",
         build=build_table, tags=["furniture", "table", "prop", "block"],
         description="Simple table with a paper top, navy apron and four legs.",
         usage="Room scenes, furniture layouts, illustration blocks."),
    dict(slug="bookshelf-block", name="Bookshelf block", subcategory="environment",
         build=build_bookshelf, tags=["furniture", "shelf", "books", "prop"],
         description="Shelf unit with three bays filled with books in brand colours.",
         usage="Study scenes, library layouts, education environments."),
    dict(slug="chair-block", name="Chair block", subcategory="environment",
         build=build_chair, tags=["furniture", "chair", "prop", "block"],
         description="Blocky chair with a paper seat, raked orange back and navy legs.",
         usage="Room scenes, furniture layouts, illustration blocks."),
    dict(slug="window-frame", name="Window frame", subcategory="environment",
         build=build_window_frame, tags=["architecture", "window", "frame", "prop"],
         description="Navy window frame with mullions and a pale blue glazed pane.",
         usage="Interior scenes, architectural diagrams, room backdrops."),
    dict(slug="plant-pot-with-leaf", name="Plant pot with leaf",
         subcategory="environment", build=build_plant_pot,
         tags=["plant", "pot", "decor", "prop"],
         description="Tapered orange pot with soil, a curved stem and four blue leaves.",
         usage="Interior scenes, decor accents, wellbeing page illustrations."),
    dict(slug="lamp-shade", name="Lamp shade", subcategory="environment",
         build=build_lamp_shade, tags=["lighting", "shade", "decor", "prop"],
         description="Paper tapered lamp shade with navy rims, a bulb and a finial.",
         usage="Interior scenes, lighting sections, product style stills."),
    dict(slug="floor-tile", name="Floor tile", subcategory="environment",
         build=build_floor_tile, tags=["floor", "tile", "surface", "prop"],
         description="Square floor tile with a raised border and a recessed pale centre.",
         usage="Floor plans, tiled surfaces, interior scene bases."),
    dict(slug="wall-panel", name="Wall panel", subcategory="environment",
         build=build_wall_panel, tags=["wall", "panel", "architecture", "prop"],
         description="Upright wall panel with a raised navy border and pale inset field.",
         usage="Interior backdrops, section walls, dashboard backdrops."),
]


# ==========================================================================
# DRIVER
# ==========================================================================
def meta_record(spec, tris, size):
    return {
        "id": "nerdlyy-3d-" + spec["slug"],
        "name": spec["name"],
        "category": CATEGORY,
        "subcategory": spec["subcategory"],
        "format": "glb",
        "path": "models3d/glb/nerdlyy-3d-%s.glb" % spec["slug"],
        "dimensions": None,
        "duration_ms": None,
        "description": spec["description"],
        "tags": spec["tags"],
        "license": LICENSE,
        "source": SOURCE_STR,
        "recommended_usage": spec["usage"],
        "author": AUTHOR,
        "version": VERSION,
        "tris": tris,
        "file_size_bytes": size,
    }


def build_asset(spec, coll):
    """Build, normalise and export a single asset. Returns (path, tris)."""
    b = Builder()
    spec["build"](b)
    obj = b.to_object("nerdlyy_3d_" + spec["slug"], coll,
                      gradient=spec.get("gradient", False))
    if spec.get("bevel"):
        add_bevel(obj, spec["bevel"][0], spec["bevel"][1])
    normalise(obj)
    tris = count_tris(obj)
    path = os.path.join(GLB_DIR, "nerdlyy-3d-%s.glb" % spec["slug"])
    export_glb(obj, path, spec["slug"])
    return path, tris


def finalise_scene():
    """Leave Blender with a clean neutral scene (camera + light only)."""
    clear_scene()
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("Camera")
    cam_data.lens = 50
    cam = bpy.data.objects.new("Camera", cam_data)
    cam.location = (3.4, -4.6, 2.6)
    cam.rotation_euler = (math.radians(64), 0.0, math.radians(36))
    scene.collection.objects.link(cam)
    scene.camera = cam
    light_data = bpy.data.lights.new("Light", type="AREA")
    light_data.energy = 500.0
    light_data.size = 4.0
    light = bpy.data.objects.new("Light", light_data)
    light.location = (3.0, -3.0, 5.0)
    light.rotation_euler = (math.radians(42), 0.0, math.radians(45))
    scene.collection.objects.link(light)
    sun_data = bpy.data.lights.new("Fill", type="SUN")
    sun_data.energy = 1.2
    sun = bpy.data.objects.new("Fill", sun_data)
    sun.rotation_euler = (math.radians(50), 0.0, math.radians(200))
    scene.collection.objects.link(sun)
    for mesh in list(bpy.data.meshes):
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)
    return scene


def main(slugs=None):
    """Build every asset, export the GLBs and write the metadata fragment."""
    os.makedirs(GLB_DIR, exist_ok=True)
    wanted = set(slugs) if slugs else None
    specs = [s for s in ASSETS if wanted is None or s["slug"] in wanted]
    records = []
    for spec in specs:
        clear_scene()
        coll = get_collection()
        path, tris = build_asset(spec, coll)
        size = os.path.getsize(path)
        records.append(meta_record(spec, tris, size))
        print("nerdlyy-3d-%-32s tris=%-6d bytes=%d" % (spec["slug"], tris, size))
    if wanted is None:
        brand.write_meta(CATEGORY, records)
    finalise_scene()
    return records


if __name__ == "__main__":
    main()
