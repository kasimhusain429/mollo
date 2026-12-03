"""Mollo — ingredient props (chocolate shards, blueberries, pistachios, mango cubes).

Depends on mollo_scoop.py being exec'd first (uses lin, _node, clear_scene, setup_studio).
"""
import bpy
import bmesh
import math
import random
from mathutils import Vector, Matrix, Euler, noise


def _finish(bm, name, mat):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def _mat(name, color, rough, sss=0.0, sss_radius=(1, 0.4, 0.2), sss_scale=0.05, coat=0.0,
         bump_scale=40.0, bump_strength=0.15, stretch=None, mottle=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    vec = tc.outputs["Object"]
    if stretch:
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = stretch
        nt.links.new(vec, mp.inputs["Vector"])
        vec = mp.outputs["Vector"]
    if mottle:
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = mottle[2]
        nz.inputs["Detail"].default_value = 4.0
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        rp = nt.nodes.new("ShaderNodeValToRGB")
        rp.color_ramp.elements[0].position = mottle[3]
        rp.color_ramp.elements[0].color = (*lin(color), 1)
        rp.color_ramp.elements[1].position = mottle[3] + 0.12
        rp.color_ramp.elements[1].color = (*lin(mottle[0]), 1)
        nt.links.new(nz.outputs["Fac"], rp.inputs["Fac"])
        nt.links.new(rp.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*lin(color), 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Subsurface Weight"].default_value = sss
    bsdf.inputs["Subsurface Radius"].default_value = sss_radius
    bsdf.inputs["Subsurface Scale"].default_value = sss_scale
    bsdf.inputs["Coat Weight"].default_value = coat
    bz = nt.nodes.new("ShaderNodeTexNoise")
    bz.inputs["Scale"].default_value = bump_scale
    bz.inputs["Detail"].default_value = 4.0
    nt.links.new(vec, bz.inputs["Vector"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump_strength
    nt.links.new(bz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def chocolate_shards(seed=4):
    rnd = random.Random(seed)
    mat = _mat("dark_chocolate", (0.24, 0.12, 0.07), 0.58, bump_scale=14.0, bump_strength=0.12)
    # tempered chocolate has a soft sheen, not a mirror: tame the specular so big facets don't flash white
    _bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    _bsdf.inputs["Specular IOR Level"].default_value = 0.22
    placements = [((-0.55, 0, 0.25), (0.5, 0.3, 0.4), 1.0), ((0.6, 0.15, -0.2), (-0.3, 0.9, 1.6), 0.8), ((0.05, -0.1, -0.55), (1.2, -0.2, 2.6), 0.65)]
    for i, (loc, rot, s) in enumerate(placements):
        bm = bmesh.new()
        n = 11
        pts = []
        for k in range(n):
            a = k / n * math.tau + rnd.uniform(-0.15, 0.15)
            r = rnd.uniform(0.55, 1.0)
            pts.append(bm.verts.new((math.cos(a) * r * 1.2, math.sin(a) * r * 0.75, 0)))
        face = bm.faces.new(pts)
        ext = bmesh.ops.extrude_face_region(bm, geom=[face])
        top = [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]
        for v in top:
            v.co.z += 0.12
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.025, segments=2, affect="EDGES")
        bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=2, use_grid_fill=True)
        ob = _finish(bm, f"choc_{i}", mat)
        for poly in ob.data.polygons:
            poly.use_smooth = False
        ob.location, ob.rotation_euler, ob.scale = loc, rot, (s, s, s)


def blueberries(seed=6):
    rnd = random.Random(seed)
    mat = _mat("blueberry", (0.13, 0.14, 0.30), 0.62, sss=0.15, sss_radius=(0.3, 0.2, 0.6),
               bump_scale=30.0, bump_strength=0.05, mottle=((0.30, 0.33, 0.48), None, 2.5, 0.56))
    spots = [((-0.45, 0.0, 0.0), 0.62), ((0.55, 0.25, 0.15), 0.55), ((0.1, -0.35, -0.55), 0.5)]
    for i, (loc, s) in enumerate(spots):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1.0)
        off = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), 0))
        for v in bm.verts:
            d = v.co.normalized()
            r = 1.0 + noise.noise(d * 1.5 + off) * 0.04
            # the five-pointed crown at the calyx end
            if d.z > 0.78:
                ang = math.atan2(d.y, d.x)
                star = 0.5 + 0.5 * math.cos(ang * 5)
                depth = (d.z - 0.78) / 0.22
                r -= depth * (0.16 + 0.1 * star)
            v.co = Vector((d.x, d.y, d.z * 0.86)) * r
        ob = _finish(bm, f"berry_{i}", mat)
        ob.location = loc
        ob.scale = (s, s, s)
        ob.rotation_euler = (rnd.uniform(-0.9, 0.2), rnd.uniform(-0.6, 0.6), rnd.uniform(0, 6))


def pistachios(seed=8):
    rnd = random.Random(seed)
    mat = _mat("pistachio_kernel", (0.55, 0.66, 0.25), 0.5, sss=0.2, sss_radius=(0.6, 1.0, 0.3),
               bump_scale=25.0, bump_strength=0.2, mottle=((0.42, 0.24, 0.26), None, 4.0, 0.5))
    spots = [((-0.55, 0.0, 0.1), (0.3, 0.2, 0.6)), ((0.5, 0.2, 0.3), (-0.4, 0.6, 2.2)), ((0.05, -0.2, -0.45), (0.9, -0.3, 3.4))]
    for i, (loc, rot) in enumerate(spots):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.0)
        off = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), 0))
        for v in bm.verts:
            d = v.co.normalized()
            r = 1.0 + noise.noise(d * 2.0 + off) * 0.06
            x, y, z = d.x * 1.0, d.y * 0.52, d.z * 0.44
            # gentle banana curve and a tapered tip
            z += 0.18 * (x * x)
            y *= 1.0 - 0.25 * max(0.0, x)
            v.co = Vector((x, y, z)) * r * 0.6
        ob = _finish(bm, f"pistachio_{i}", mat)
        ob.location, ob.rotation_euler = loc, rot


def mango_cubes(seed=10):
    rnd = random.Random(seed)
    mat = _mat("mango_flesh", (0.98, 0.56, 0.02), 0.34, sss=0.12, sss_radius=(1.0, 0.45, 0.05), sss_scale=0.08,
               coat=0.12, bump_scale=6.0, bump_strength=0.12, stretch=(1.0, 1.0, 14.0))
    spots = [((-0.5, 0.0, 0.05), 0.55), ((0.55, 0.2, 0.25), 0.48), ((0.05, -0.25, -0.5), 0.42)]
    for i, (loc, s) in enumerate(spots):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.1, segments=3, affect="EDGES")
        off = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), 0))
        for v in bm.verts:
            v.co += v.co.normalized() * noise.noise(v.co * 2.0 + off) * 0.035
        ob = _finish(bm, f"mango_{i}", mat)
        sub = ob.modifiers.new("sub", "SUBSURF")
        sub.levels = 2
        sub.render_levels = 3
        ob.location = loc
        ob.scale = (s, s, s)
        ob.rotation_euler = (rnd.uniform(0, 1), rnd.uniform(0, 1), rnd.uniform(0, 6))


INGREDIENTS = {
    "chocolate-shards": (chocolate_shards, (0.55, 0.36, 0.28)),
    "blueberries": (blueberries, (0.8, 0.72, 0.95)),
    "pistachios": (pistachios, (0.78, 0.88, 0.6)),
    "mango": (mango_cubes, (1.0, 0.8, 0.4)),
}


def build_ingredient(key, res=600, samples=48):
    fn, env = INGREDIENTS[key]
    clear_scene()
    fn()
    setup_studio(env=env, res=res, samples=samples)
    cam = bpy.context.scene.camera
    cam.location = (0, -7.0, 2.4)
    cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
