import bpy
from pathlib import Path
s=bpy.context.scene
s.camera=bpy.data.objects.get('CAM_HERO')
s.render.resolution_x=1200;s.render.resolution_y=675;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.filepath='/home/kali/Nerdlyy/v3/before-hero.png'
s.render.engine='BLENDER_EEVEE'
s.eevee.taa_render_samples=32
bpy.ops.render.render(write_still=True)
print('BEFORE_RENDER',s.render.filepath)
