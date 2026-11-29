import bpy
from pathlib import Path
V3=Path('/home/kali/Nerdlyy/assets/3d/room/v3')
s=bpy.context.scene
# Hide the editable source meshes, keep the original camera/world and authoring lights.
for o in list(s.objects):
    if o.type=='MESH': o.hide_render=True
# Import the exact optimized GLB that is installed in all frontend LOD slots.
bpy.ops.import_scene.gltf(filepath=str(V3/'room-v3.glb'))
for o in bpy.context.selected_objects:
    o.hide_render=False
s.camera=bpy.data.objects.get('CAM_HERO')
s.render.engine='BLENDER_EEVEE'; s.eevee.taa_render_samples=32
s.render.resolution_x=1200;s.render.resolution_y=675;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.filepath=str(V3/'room-v3-glb-verified.png')
bpy.ops.render.render(write_still=True)
print('[V3_GLTF_RENDER]',s.render.filepath)
