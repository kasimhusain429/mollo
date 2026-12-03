"""Batch-render every Mollo asset headless.

    blender.exe -b --factory-startup -P design/blender/render_all.py -- [only=key1,key2]

Writes transparent PNGs to design/renders/. Convert for the web with
`node scripts/optimize-renders.mjs` (outputs public/renders/*.webp).
"""
import os
import sys
import time

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "renders"))
os.makedirs(OUT, exist_ok=True)

exec(open(os.path.join(HERE, "mollo_scoop.py"), encoding="utf-8").read())
exec(open(os.path.join(HERE, "mollo_ingredients.py"), encoding="utf-8").read())

SCOOP_SEEDS = {
    "strawberry": 3, "pistachio": 8, "chocolate": 12, "vanilla": 5,
    "caramel": 21, "mango": 4, "blueberry": 17, "sesame": 9, "fig": 14,
}

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
only = None
for a in argv:
    if a.startswith("only="):
        only = set(a[5:].split(","))


def wanted(name):
    return only is None or name in only


def render(path):
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.filepath = path
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"[mollo] wrote {os.path.basename(path)} in {time.time() - t0:.0f}s", flush=True)


def fresh():
    for m in list(bpy.data.materials):
        bpy.data.materials.remove(m)


for key, seed in SCOOP_SEEDS.items():
    name = f"scoop-{key}"
    if not wanted(name):
        continue
    fresh()
    build_flavour(key, seed=seed, subdiv=8, res=900, samples=64)
    render(os.path.join(OUT, f"{name}.png"))

if wanted("cone"):
    fresh()
    build_cone(lower="pistachio", upper="strawberry", subdiv=8, res_x=900, res_y=1200, samples=64)
    render(os.path.join(OUT, "cone-double.png"))

for key in INGREDIENTS:
    name = f"ingredient-{key}"
    if not wanted(name):
        continue
    fresh()
    build_ingredient(key, res=640, samples=48)
    render(os.path.join(OUT, f"{name}.png"))

print("[mollo] all done", flush=True)
