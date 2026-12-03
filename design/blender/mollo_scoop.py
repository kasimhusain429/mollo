"""Mollo — procedural ice cream scoop generator for Blender 5.x.

Builds a scooped ball (layered folds, ragged collar where the scoop left the tub),
a flavour-specific material, optional inclusions, and a soft studio rig.

Run inside Blender:
    exec(open(r"D:/Project/plinth/design/blender/mollo_scoop.py").read())
    build_flavour("strawberry")
"""
import bpy
import bmesh
import math
import random
from mathutils import Vector, Matrix, noise

# ---------------------------------------------------------------- flavours
FLAVOURS = {
    "vanilla": dict(
        base=(0.98, 0.92, 0.78), shade=(0.90, 0.80, 0.60), sss=(1.0, 0.85, 0.6),
        rough=0.55, specks=(0.09, 0.05, 0.03), speck_density=0.55, env=(1.0, 0.92, 0.75),
    ),
    "strawberry": dict(
        base=(0.95, 0.55, 0.62), shade=(0.86, 0.38, 0.47), sss=(1.0, 0.5, 0.5),
        rough=0.55, chunks="strawberry", env=(1.0, 0.62, 0.72),
    ),
    "pistachio": dict(
        base=(0.78, 0.82, 0.54), shade=(0.62, 0.68, 0.38), sss=(0.85, 1.0, 0.6),
        rough=0.58, chunks="pistachio", env=(0.78, 0.88, 0.6),
    ),
    "chocolate": dict(
        base=(0.40, 0.23, 0.15), shade=(0.27, 0.14, 0.09), sss=(0.6, 0.3, 0.2),
        rough=0.52, chunks="salt", env=(0.55, 0.36, 0.28),
    ),
    "caramel": dict(
        base=(0.90, 0.68, 0.42), shade=(0.80, 0.55, 0.30), sss=(1.0, 0.7, 0.45),
        rough=0.52, ribbon=(0.55, 0.24, 0.05), env=(1.0, 0.8, 0.55),
    ),
    "mango": dict(
        base=(1.0, 0.74, 0.28), shade=(0.97, 0.60, 0.16), sss=(1.0, 0.65, 0.2),
        rough=0.38, icy=True, env=(1.0, 0.8, 0.4),
    ),
    "blueberry": dict(
        base=(0.80, 0.66, 0.86), shade=(0.68, 0.52, 0.76), sss=(0.9, 0.7, 1.0),
        rough=0.55, ribbon=(0.25, 0.05, 0.28), chunks="crumb", env=(0.8, 0.72, 0.95),
    ),
    "fig": dict(
        base=(0.86, 0.66, 0.72), shade=(0.72, 0.48, 0.56), sss=(1.0, 0.6, 0.7),
        rough=0.55, specks=(0.22, 0.08, 0.1), speck_density=0.6, ribbon=(0.86, 0.55, 0.16),
        chunks="fig", env=(0.92, 0.78, 0.84),
    ),
    "sesame": dict(
        base=(0.55, 0.53, 0.50), shade=(0.40, 0.38, 0.36), sss=(0.7, 0.68, 0.65),
        rough=0.55, specks=(0.03, 0.03, 0.03), speck_density=0.75, env=(0.75, 0.73, 0.7),
    ),
}


# ---------------------------------------------------------------- helpers
def lin(c):
    """sRGB (display) triple -> scene-linear, which is what shader sockets expect."""
    def ch(v):
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(ch(v) for v in c)


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def set_engine_cycles(scene):
    try:
        scene.render.engine = "CYCLES"
    except TypeError:
        pass


class ScoopShape:
    """Radial displacement field for a scooped ball. Evaluated per direction."""

    def __init__(self, seed=1, collar_t=0.70, fold_amp=0.027, lump_amp=0.03, collar_amp=0.12, icy=False):
        rnd = random.Random(seed)
        self.o1 = Vector((rnd.uniform(-50, 50), rnd.uniform(-50, 50), rnd.uniform(-50, 50)))
        self.o2 = Vector((rnd.uniform(-50, 50), rnd.uniform(-50, 50), rnd.uniform(-50, 50)))
        self.o3 = Vector((rnd.uniform(-50, 50), rnd.uniform(-50, 50), rnd.uniform(-50, 50)))
        self.tilt = Matrix.Rotation(rnd.uniform(0.2, 0.5), 3, "X") @ Matrix.Rotation(rnd.uniform(-0.6, 0.6), 3, "Z")
        self.tilt2 = Matrix.Rotation(rnd.uniform(0.9, 1.3), 3, "Y") @ Matrix.Rotation(rnd.uniform(0.6, 1.4), 3, "Z")
        self.collar_t = collar_t
        self.icy = icy
        self.fold_amp = fold_amp * (0.5 if icy else 1.0)
        self.lump_amp = lump_amp
        self.collar_amp = collar_amp
        self.freq = rnd.uniform(13.0, 16.0)
        self.frills = rnd.randint(7, 10)

    def radius(self, d):
        """d: unit Vector. Returns radius along d."""
        z = max(-1.0, min(1.0, d.z))
        t = math.acos(z) / math.pi  # 0 top .. 1 bottom
        p = d.copy()
        ct = self.collar_t

        # round ball, gentle lumps
        r = 1.0 + noise.fractal(p * 1.1 + self.o1, 1.0, 2.0, 2) * self.lump_amp

        # curled strata: thin creases between layers the scoop rolled up.
        # two fold systems at different tilts, blended regionally, so layers curl
        warp = noise.noise(p * 1.5 + self.o2) * 2.0 + noise.noise(p * 3.5 + self.o3) * 0.5
        q1 = self.tilt @ p
        q2 = self.tilt2 @ p
        s1 = abs(math.sin(q1.z * self.freq + warp))
        s2 = abs(math.sin(q2.z * self.freq * 0.85 + warp * 1.3))
        mix_m = smoothstep(-0.35, 0.35, noise.noise(p * 1.3 + self.o3 * 0.7))
        crease = (1.0 - smoothstep(0.0, 0.48, s1)) * (1.0 - mix_m) + (1.0 - smoothstep(0.0, 0.48, s2)) * mix_m
        fused = smoothstep(-0.25, 0.35, noise.noise(p * 2.2 + self.o1 * 0.5))  # some layers fuse smooth
        crumb = noise.turbulence(p * 16.0 + self.o3, 2, False) * (0.006 if self.icy else 0.012)
        upper = 1.0 - smoothstep(ct - 0.12, ct - 0.03, t)
        r += (-crease * self.fold_amp * (0.35 + 0.65 * fused) + crumb) * upper

        # ragged skirt where the scoop edge cut the ball free from the tub
        ang = math.atan2(d.y, d.x)
        wobble = noise.noise(Vector((d.x, d.y, 0.0)) * 2.4 + self.o2)
        frill = math.sin(ang * self.frills + wobble * 3.0) * 0.5 + 0.5
        edge_t = ct + wobble * 0.03 + frill * 0.012
        rise = smoothstep(edge_t - 0.13, edge_t, t)
        amp = self.collar_amp * (0.75 + 0.5 * (noise.noise(p * 3.0 + self.o1) * 0.5 + 0.5))
        r += rise * amp
        tear = noise.turbulence(p * 11.0 + self.o3, 3, False)
        r += smoothstep(edge_t - 0.03, edge_t + 0.01, t) * tear * 0.045

        # underside tucks in sharply below the lip (it sits in a cup or cone)
        under = smoothstep(edge_t + 0.005, edge_t + 0.06, t)
        r = r * (1.0 - under) + (0.70 + noise.noise(p * 5.0 + self.o2) * 0.03) * under
        return r


def build_scoop_mesh(name, shape, subdiv=6):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    for v in bm.verts:
        d = v.co.normalized()
        v.co = d * shape.radius(d)
        v.co.z *= 0.93
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


# ---------------------------------------------------------------- materials
def _node(nt, type_name, loc):
    n = nt.nodes.new(type_name)
    n.location = loc
    return n


def make_cream_material(key, f):
    name = f"cream_{key}"
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = _node(nt, "ShaderNodeOutputMaterial", (900, 0))
    bsdf = _node(nt, "ShaderNodeBsdfPrincipled", (600, 0))
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])

    tc = _node(nt, "ShaderNodeTexCoord", (-1200, 0))

    # colour variation
    n_col = _node(nt, "ShaderNodeTexNoise", (-900, 300))
    n_col.inputs["Scale"].default_value = 3.0
    n_col.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], n_col.inputs["Vector"])
    ramp = _node(nt, "ShaderNodeValToRGB", (-650, 300))
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*lin(f["shade"]), 1)
    ramp.color_ramp.elements[1].position = 0.7
    ramp.color_ramp.elements[1].color = (*lin(f["base"]), 1)
    nt.links.new(n_col.outputs["Fac"], ramp.inputs["Fac"])
    color_socket = ramp.outputs["Color"]

    rough_val = f["rough"]

    # ribbon swirl (caramel / berry ripple)
    ribbon_mask = None
    if f.get("ribbon"):
        # ribbons = contour lines of a distorted noise field: they swirl, fork and vary in width
        rib = _node(nt, "ShaderNodeTexNoise", (-900, -50))
        rib.inputs["Scale"].default_value = 1.4
        rib.inputs["Detail"].default_value = 1.5
        rib.inputs["Distortion"].default_value = 1.2
        nt.links.new(tc.outputs["Object"], rib.inputs["Vector"])
        rr = _node(nt, "ShaderNodeValToRGB", (-650, -50))
        rr.color_ramp.elements[0].position = 0.455
        rr.color_ramp.elements[0].color = (0, 0, 0, 1)
        rr.color_ramp.elements[1].position = 0.49
        rr.color_ramp.elements[1].color = (1, 1, 1, 1)
        e2 = rr.color_ramp.elements.new(0.515)
        e2.color = (1, 1, 1, 1)
        e3 = rr.color_ramp.elements.new(0.55)
        e3.color = (0, 0, 0, 1)
        nt.links.new(rib.outputs["Fac"], rr.inputs["Fac"])
        ribbon_mask = rr.outputs["Color"]
        mix = _node(nt, "ShaderNodeMix", (-350, 250))
        mix.data_type = "RGBA"
        nt.links.new(ribbon_mask, mix.inputs["Factor"])
        nt.links.new(color_socket, mix.inputs["A"])
        mix.inputs["B"].default_value = (*lin(f["ribbon"]), 1)
        color_socket = mix.outputs["Result"]

    # specks (vanilla seeds, sesame)
    if f.get("specks"):
        vor = _node(nt, "ShaderNodeTexVoronoi", (-900, 600))
        vor.inputs["Scale"].default_value = 70.0
        vor.inputs["Randomness"].default_value = 1.0
        nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])
        sr = _node(nt, "ShaderNodeValToRGB", (-650, 600))
        dens = f.get("speck_density", 0.5)
        sr.color_ramp.elements[0].position = 0.0
        sr.color_ramp.elements[0].color = (1, 1, 1, 1)
        sr.color_ramp.elements[1].position = 0.06 + 0.06 * dens
        sr.color_ramp.elements[1].color = (0, 0, 0, 1)
        nt.links.new(vor.outputs["Distance"], sr.inputs["Fac"])
        sparse = _node(nt, "ShaderNodeTexNoise", (-900, 850))
        sparse.inputs["Scale"].default_value = 18.0
        nt.links.new(tc.outputs["Object"], sparse.inputs["Vector"])
        gate = _node(nt, "ShaderNodeMath", (-450, 750))
        gate.operation = "GREATER_THAN"
        gate.inputs[1].default_value = 0.62 - 0.22 * dens
        nt.links.new(sparse.outputs["Fac"], gate.inputs[0])
        mul = _node(nt, "ShaderNodeMath", (-300, 650))
        mul.operation = "MULTIPLY"
        nt.links.new(sr.outputs["Color"], mul.inputs[0])
        nt.links.new(gate.outputs[0], mul.inputs[1])
        mix2 = _node(nt, "ShaderNodeMix", (-150, 400))
        mix2.data_type = "RGBA"
        nt.links.new(mul.outputs[0], mix2.inputs["Factor"])
        nt.links.new(color_socket, mix2.inputs["A"])
        mix2.inputs["B"].default_value = (*lin(f["specks"]), 1)
        color_socket = mix2.outputs["Result"]

    # cavity: layers shade each other inside the creases
    ao = _node(nt, "ShaderNodeAmbientOcclusion", (-150, 100))
    ao.inputs["Distance"].default_value = 0.09
    ao.samples = 8
    inv = _node(nt, "ShaderNodeMath", (50, 100))
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(ao.outputs["AO"], inv.inputs[1])
    cav = _node(nt, "ShaderNodeMix", (250, 250))
    cav.data_type = "RGBA"
    cav.blend_type = "MULTIPLY"
    nt.links.new(inv.outputs[0], cav.inputs["Factor"])
    nt.links.new(color_socket, cav.inputs["A"])
    cav.inputs["B"].default_value = (*[c * 0.45 + 0.18 for c in lin(f["shade"])], 1)
    color_socket = cav.outputs["Result"]

    nt.links.new(color_socket, bsdf.inputs["Base Color"])

    # roughness variation — slightly glossier where it has started to soften
    n_r = _node(nt, "ShaderNodeTexNoise", (-900, -400))
    n_r.inputs["Scale"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], n_r.inputs["Vector"])
    mr = _node(nt, "ShaderNodeMapRange", (-600, -400))
    mr.inputs["To Min"].default_value = rough_val - 0.16
    mr.inputs["To Max"].default_value = rough_val + 0.1
    nt.links.new(n_r.outputs["Fac"], mr.inputs["Value"])
    rough_socket = mr.outputs["Result"]
    # frozen sparkle: tiny ice crystals catch the light
    sp = _node(nt, "ShaderNodeTexVoronoi", (-900, -580))
    sp.inputs["Scale"].default_value = 180.0
    nt.links.new(tc.outputs["Object"], sp.inputs["Vector"])
    spr = _node(nt, "ShaderNodeMath", (-600, -580))
    spr.operation = "LESS_THAN"
    spr.inputs[1].default_value = 0.08
    nt.links.new(sp.outputs["Distance"], spr.inputs[0])
    spm = _node(nt, "ShaderNodeMix", (-450, -480))
    spm.data_type = "FLOAT"
    nt.links.new(spr.outputs[0], spm.inputs["Factor"])
    nt.links.new(rough_socket, spm.inputs["A"])
    spm.inputs["B"].default_value = 0.12
    rough_socket = spm.outputs["Result"]
    if ribbon_mask is not None:
        mr2 = _node(nt, "ShaderNodeMix", (-350, -400))
        mr2.data_type = "FLOAT"
        nt.links.new(ribbon_mask, mr2.inputs["Factor"])
        nt.links.new(rough_socket, mr2.inputs["A"])
        mr2.inputs["B"].default_value = 0.22
        rough_socket = mr2.outputs["Result"]
    nt.links.new(rough_socket, bsdf.inputs["Roughness"])

    # micro surface: frozen granularity + tiny pits
    n_b = _node(nt, "ShaderNodeTexNoise", (-900, -750))
    n_b.inputs["Scale"].default_value = 140.0 if not f.get("icy") else 90.0
    n_b.inputs["Detail"].default_value = 3.0
    nt.links.new(tc.outputs["Object"], n_b.inputs["Vector"])
    v_b = _node(nt, "ShaderNodeTexVoronoi", (-900, -1000))
    v_b.inputs["Scale"].default_value = 55.0
    nt.links.new(tc.outputs["Object"], v_b.inputs["Vector"])
    add = _node(nt, "ShaderNodeMath", (-600, -850))
    add.operation = "MULTIPLY_ADD"
    add.inputs[1].default_value = 0.35
    nt.links.new(v_b.outputs["Distance"], add.inputs[0])
    nt.links.new(n_b.outputs["Fac"], add.inputs[2])
    bump = _node(nt, "ShaderNodeBump", (300, -500))
    bump.inputs["Strength"].default_value = 0.15 if not f.get("icy") else 0.22
    bump.inputs["Distance"].default_value = 0.01
    nt.links.new(add.outputs[0], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # subsurface: cream is milky, light travels a little
    bsdf.inputs["Subsurface Weight"].default_value = 0.3 if not f.get("icy") else 0.5
    bsdf.inputs["Subsurface Radius"].default_value = f["sss"]
    bsdf.inputs["Subsurface Scale"].default_value = 0.06
    bsdf.inputs["Specular IOR Level"].default_value = 0.45 if not f.get("icy") else 0.6
    if f.get("icy"):
        bsdf.inputs["Coat Weight"].default_value = 0.15
        bsdf.inputs["Coat Roughness"].default_value = 0.25
    return mat


def make_simple_material(name, color, rough=0.5, sss=0.0, sss_radius=(1, 0.5, 0.3), transmission=0.0, coat=0.0, bump_scale=60.0, bump_strength=0.2):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*lin(color), 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Subsurface Weight"].default_value = sss
    bsdf.inputs["Subsurface Radius"].default_value = sss_radius
    bsdf.inputs["Subsurface Scale"].default_value = 0.05
    bsdf.inputs["Transmission Weight"].default_value = transmission
    bsdf.inputs["Coat Weight"].default_value = coat
    if not any(n.type == "BUMP" for n in nt.nodes):
        tc = nt.nodes.new("ShaderNodeTexCoord")
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = bump_scale
        nz.inputs["Detail"].default_value = 3.0
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump_strength
        nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
        nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


# ---------------------------------------------------------------- inclusions
def _chunk_bm(bm, center, size, rnd, squash=(1, 1, 1), jag=0.45, subdiv=2):
    """Irregular lump. Its local z (the squashed axis) is aligned to the surface normal,
    so flattened pieces lie flush in the cream instead of standing proud of it."""
    geom = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    verts = geom["verts"]
    off = Vector((rnd.uniform(0, 99), rnd.uniform(0, 99), rnd.uniform(0, 99)))
    normal = center.normalized()
    rot = normal.to_track_quat("Z", "Y").to_matrix() @ Matrix.Rotation(rnd.uniform(0, 6.28), 3, "Z") @ Matrix.Rotation(rnd.uniform(-0.3, 0.3), 3, "X")
    for v in verts:
        d = v.co.normalized()
        k = 1.0 + noise.noise(d * 1.7 + off) * jag
        v.co = rot @ Vector((d.x * k * squash[0], d.y * k * squash[1], d.z * k * squash[2])) * size + center
    return verts


def _rand_dir(rnd, tmax=0.66):
    while True:
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        t = math.acos(max(-1, min(1, v.z))) / math.pi
        if t < tmax:
            return v


def add_inclusions(kind, shape, seed=7, count=None):
    rnd = random.Random(seed)
    bm = bmesh.new()
    if kind == "strawberry":
        count = count or 18
        for _ in range(count):
            d = _rand_dir(rnd, tmax=0.64)
            r = shape.radius(d) * 0.978
            _chunk_bm(bm, Vector((d.x * r, d.y * r, d.z * r * 0.93)), rnd.uniform(0.06, 0.11), rnd, squash=(1.2, 1.0, 0.36), jag=0.45)
        mat = make_simple_material("inc_strawberry", (0.78, 0.12, 0.2), rough=0.3, sss=0.5, sss_radius=(1, 0.2, 0.2), coat=0.3, bump_scale=40, bump_strength=0.15)
    elif kind == "fig":
        count = count or 14
        for _ in range(count):
            d = _rand_dir(rnd, tmax=0.64)
            r = shape.radius(d) * 0.978
            _chunk_bm(bm, Vector((d.x * r, d.y * r, d.z * r * 0.93)), rnd.uniform(0.07, 0.12), rnd, squash=(1.2, 1.0, 0.36), jag=0.4)
        mat = make_simple_material("inc_fig", (0.48, 0.10, 0.22), rough=0.3, sss=0.4, sss_radius=(1, 0.3, 0.4), coat=0.3, bump_scale=60, bump_strength=0.25)
    elif kind == "pistachio":
        count = count or 34
        for _ in range(count):
            d = _rand_dir(rnd, tmax=0.67)
            r = shape.radius(d) * 0.99
            _chunk_bm(bm, Vector((d.x * r, d.y * r, d.z * r * 0.93)), rnd.uniform(0.035, 0.07), rnd, squash=(1.3, 0.8, 0.55), jag=0.5)
        mat = make_simple_material("inc_pistachio", (0.55, 0.68, 0.25), rough=0.5, sss=0.2, bump_scale=90, bump_strength=0.35)
    elif kind == "salt":
        count = count or 40
        for _ in range(count):
            d = _rand_dir(rnd, tmax=0.32)
            r = shape.radius(d) * 1.005
            _chunk_bm(bm, Vector((d.x * r, d.y * r, d.z * r * 0.93)), rnd.uniform(0.012, 0.03), rnd, squash=(1.2, 1.2, 0.35), jag=0.25, subdiv=1)
        mat = make_simple_material("inc_salt", (0.95, 0.95, 0.95), rough=0.15, transmission=0.6, bump_scale=200, bump_strength=0.1)
    elif kind == "crumb":
        count = count or 30
        for _ in range(count):
            d = _rand_dir(rnd, tmax=0.62)
            r = shape.radius(d) * 0.995
            _chunk_bm(bm, Vector((d.x * r, d.y * r, d.z * r * 0.93)), rnd.uniform(0.025, 0.055), rnd, squash=(1, 1, 0.7), jag=0.55, subdiv=1)
        mat = make_simple_material("inc_crumb", (0.78, 0.56, 0.32), rough=0.85, bump_scale=150, bump_strength=0.5)
    else:
        bm.free()
        return None
    me = bpy.data.meshes.new(f"inc_{kind}")
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(f"inc_{kind}", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


# ---------------------------------------------------------------- studio
def setup_studio(env=(1, 1, 1), res=900, samples=64):
    scene = bpy.context.scene
    set_engine_cycles(scene)
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    transforms = [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
    if "AgX" in transforms:
        scene.view_settings.view_transform = "AgX"
        looks = [i.identifier for i in scene.view_settings.bl_rna.properties["look"].enum_items]
        for wanted in ("AgX - Punchy", "AgX - Medium High Contrast"):
            if wanted in looks:
                scene.view_settings.look = wanted
                break

    world = scene.world or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (*lin(env), 1)
    bg.inputs["Strength"].default_value = 0.18

    def area(name, loc, power, size, color):
        ld = bpy.data.lights.get(name) or bpy.data.lights.new(name, "AREA")
        ld.energy = power
        ld.size = size
        ld.color = color
        ob = bpy.data.objects.get(name) or bpy.data.objects.new(name, ld)
        if ob.name not in scene.collection.objects:
            scene.collection.objects.link(ob)
        ob.location = loc
        direction = Vector((0, 0, 0.1)) - Vector(loc)
        ob.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return ob

    area("key", (-3.6, -3.0, 4.4), 1300, 2.6, (1.0, 0.96, 0.92))
    area("rim", (2.8, 3.4, 2.6), 1100, 1.8, (0.92, 0.96, 1.0))
    area("fill", (4.2, -3.2, 0.8), 70, 4.0, (1.0, 1.0, 1.0))
    area("bounce", (0.0, -1.0, -3.5), 70, 4.0, lin(env))

    cam_d = bpy.data.cameras.get("cam") or bpy.data.cameras.new("cam")
    cam_d.lens = 100
    cam = bpy.data.objects.get("cam") or bpy.data.objects.new("cam", cam_d)
    if cam.name not in scene.collection.objects:
        scene.collection.objects.link(cam)
    cam.location = (0, -8.6, 2.6)
    direction = Vector((0, 0, -0.05)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam


def clear_scene():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.lights, bpy.data.cameras):
        for blk in list(coll):
            if blk.users == 0:
                coll.remove(blk)


def build_flavour(key, seed=3, subdiv=6, res=900, samples=64):
    f = FLAVOURS[key]
    clear_scene()
    shape = ScoopShape(seed=seed, icy=bool(f.get("icy")))
    scoop = build_scoop_mesh(f"scoop_{key}", shape, subdiv=subdiv)
    scoop.data.materials.append(make_cream_material(key, f))
    if f.get("chunks"):
        add_inclusions(f["chunks"], shape, seed=seed + 11)
    setup_studio(env=f["env"], res=res, samples=samples)
    return scoop


# ---------------------------------------------------------------- waffle cone
def make_waffle_material():
    name = "waffle"
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = _node(nt, "ShaderNodeOutputMaterial", (1200, 0))
    bsdf = _node(nt, "ShaderNodeBsdfPrincipled", (900, 0))
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    tc = _node(nt, "ShaderNodeTexCoord", (-1400, 0))
    sep = _node(nt, "ShaderNodeSeparateXYZ", (-1200, 0))
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    ang = _node(nt, "ShaderNodeMath", (-1000, 100))
    ang.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Y"], ang.inputs[0])
    nt.links.new(sep.outputs["X"], ang.inputs[1])

    def diag(sign, y):
        a = _node(nt, "ShaderNodeMath", (-800, y))
        a.operation = "MULTIPLY"
        a.inputs[1].default_value = 7.0  # diamonds around the cone (integer keeps the seam closed)
        nt.links.new(ang.outputs[0], a.inputs[0])
        b = _node(nt, "ShaderNodeMath", (-800, y - 120))
        b.operation = "MULTIPLY"
        b.inputs[1].default_value = 11.0 * sign
        nt.links.new(sep.outputs["Z"], b.inputs[0])
        c = _node(nt, "ShaderNodeMath", (-600, y))
        c.operation = "ADD"
        nt.links.new(a.outputs[0], c.inputs[0])
        nt.links.new(b.outputs[0], c.inputs[1])
        s = _node(nt, "ShaderNodeMath", (-450, y))
        s.operation = "SINE"
        nt.links.new(c.outputs[0], s.inputs[0])
        ab = _node(nt, "ShaderNodeMath", (-300, y))
        ab.operation = "ABSOLUTE"
        nt.links.new(s.outputs[0], ab.inputs[0])
        mr = _node(nt, "ShaderNodeMapRange", (-150, y))
        mr.interpolation_type = "SMOOTHSTEP"
        mr.inputs["From Min"].default_value = 0.0
        mr.inputs["From Max"].default_value = 0.42
        mr.inputs["To Min"].default_value = 1.0
        mr.inputs["To Max"].default_value = 0.0
        nt.links.new(ab.outputs[0], mr.inputs["Value"])
        return mr.outputs["Result"]

    l1 = diag(1, 300)
    l2 = diag(-1, -100)
    ridge = _node(nt, "ShaderNodeMath", (50, 100))
    ridge.operation = "MAXIMUM"
    nt.links.new(l1, ridge.inputs[0])
    nt.links.new(l2, ridge.inputs[1])

    toast = _node(nt, "ShaderNodeTexNoise", (-400, 600))
    toast.inputs["Scale"].default_value = 4.0
    toast.inputs["Detail"].default_value = 5.0
    nt.links.new(tc.outputs["Object"], toast.inputs["Vector"])
    tr = _node(nt, "ShaderNodeValToRGB", (-150, 600))
    tr.color_ramp.elements[0].position = 0.35
    tr.color_ramp.elements[0].color = (*lin((0.80, 0.53, 0.25)), 1)
    tr.color_ramp.elements[1].position = 0.72
    tr.color_ramp.elements[1].color = (*lin((0.70, 0.42, 0.17)), 1)
    nt.links.new(toast.outputs["Fac"], tr.inputs["Fac"])
    col = _node(nt, "ShaderNodeMix", (300, 350))
    col.data_type = "RGBA"
    nt.links.new(ridge.outputs[0], col.inputs["Factor"])
    nt.links.new(tr.outputs["Color"], col.inputs["A"])
    col.inputs["B"].default_value = (*lin((0.50, 0.26, 0.09)), 1)
    nt.links.new(col.outputs["Result"], bsdf.inputs["Base Color"])

    grain = _node(nt, "ShaderNodeTexNoise", (100, -350))
    grain.inputs["Scale"].default_value = 160.0
    grain.inputs["Detail"].default_value = 3.0
    nt.links.new(tc.outputs["Object"], grain.inputs["Vector"])
    h = _node(nt, "ShaderNodeMath", (350, -150))
    h.operation = "MULTIPLY_ADD"
    h.inputs[1].default_value = 1.0
    nt.links.new(ridge.outputs[0], h.inputs[0])
    gm = _node(nt, "ShaderNodeMath", (250, -350))
    gm.operation = "MULTIPLY"
    gm.inputs[1].default_value = 0.12
    nt.links.new(grain.outputs["Fac"], gm.inputs[0])
    nt.links.new(gm.outputs[0], h.inputs[2])
    bump = _node(nt, "ShaderNodeBump", (650, -200))
    bump.inputs["Strength"].default_value = 0.55
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(h.outputs[0], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Roughness"].default_value = 0.62
    bsdf.inputs["Subsurface Weight"].default_value = 0.08
    return mat


def build_cone_body(top_radius=0.6, depth=2.1):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=128, radius1=0.035, radius2=top_radius, depth=depth)
    # rolled rim
    me = bpy.data.meshes.new("cone")
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    cone = bpy.data.objects.new("cone", me)
    bpy.context.scene.collection.objects.link(cone)
    cone.location = (0, 0, -depth / 2)
    mod = cone.modifiers.new("solid", "SOLIDIFY")
    mod.thickness = 0.035
    bpy.ops.mesh.primitive_torus_add(major_radius=top_radius - 0.01, minor_radius=0.065, major_segments=128, minor_segments=24, location=(0, 0, 0.0))
    rim = bpy.context.active_object
    rim.name = "cone_rim"
    rim.scale = (1, 1, 0.8)
    for poly in rim.data.polygons:
        poly.use_smooth = True
    mat = make_waffle_material()
    cone.data.materials.append(mat)
    rim.data.materials.append(mat)
    return cone, rim


def build_cone(lower="pistachio", upper="strawberry", subdiv=8, res_x=900, res_y=1200, samples=64):
    clear_scene()
    build_cone_body()
    placements = [
        (lower, 41, 0.74, (0, 0, 0.30), (0.05, -0.06, 0.4)),
        (upper, 3, 0.68, (0.03, -0.02, 1.10), (-0.08, 0.05, 1.9)),
    ]
    for key, seed, scale, loc, rot in placements:
        f = FLAVOURS[key]
        shape = ScoopShape(seed=seed, icy=bool(f.get("icy")))
        scoop = build_scoop_mesh(f"scoop_{key}", shape, subdiv=subdiv)
        scoop.data.materials.append(make_cream_material(key, f))
        scoop.scale = (scale, scale, scale)
        scoop.location = loc
        scoop.rotation_euler = rot
        if f.get("chunks"):
            inc = add_inclusions(f["chunks"], shape, seed=seed + 11)
            if inc:
                inc.scale, inc.location, inc.rotation_euler = scoop.scale, scoop.location, scoop.rotation_euler
    setup_studio(env=(1.0, 0.82, 0.86), res=res_x, samples=samples)
    scene = bpy.context.scene
    scene.render.resolution_y = res_y
    cam = scene.camera
    cam.location = (0, -11.5, 2.4)
    direction = Vector((0, 0, -0.05)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
