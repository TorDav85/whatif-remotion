import json
import sys

import bpy


operation, source, output = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.open_mainfile(filepath=source, use_scripts=False, load_ui=False)
scene = bpy.context.scene
result = {"scene": scene.name}

if operation == "blender_inspect_scene":
    meshes = [
        {"name": obj.name, "vertices": len(obj.data.vertices), "faces": len(obj.data.polygons)}
        for obj in scene.objects if obj.type == "MESH"
    ]
    result.update(
        meshes=meshes, cameras=[obj.name for obj in scene.objects if obj.type == "CAMERA"],
        activeCamera=scene.camera.name if scene.camera else None,
        objects=len(scene.objects), meshCount=len(meshes),
        vertices=sum(mesh["vertices"] for mesh in meshes),
        faces=sum(mesh["faces"] for mesh in meshes),
    )
elif operation == "blender_render_preview":
    if not scene.camera:
        raise ValueError("The scene needs an active camera for preview.")
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.use_sequencer = False
    scene.render.use_compositing = False
    scene.render.use_multiview = False
    scene.render.use_border = False
    width, height = scene.render.resolution_x, scene.render.resolution_y
    scale = min(1, 960 / max(width, height))
    scene.render.resolution_x = max(4, round(width * scale))
    scene.render.resolution_y = max(4, round(height * scale))
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = output
    bpy.ops.render.render(write_still=True)
    result.update(width=scene.render.resolution_x, height=scene.render.resolution_y)
elif operation == "blender_export_glb":
    bpy.ops.export_scene.gltf(filepath=output, export_format="GLB", use_active_scene=True)
else:
    raise ValueError("Unknown operation.")

print("WHATIF_RESULT " + json.dumps(result, ensure_ascii=True), flush=True)
