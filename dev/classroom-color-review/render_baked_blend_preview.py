import bpy,os,time
from mathutils import Vector
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_gltf-baked.blend'
out='/home/kali/Nerdlyy/dev/classroom-color-review/blender-baked-room-preview.png'
bpy.ops.wm.open_mainfile(filepath=p)
s=bpy.context.scene;s.camera=bpy.data.objects.get('CAM_HERO') or s.camera
s.render.engine='BLENDER_EEVEE';s.eevee.use_raytracing=True;s.eevee.taa_render_samples=24
s.render.resolution_x=960;s.render.resolution_y=540;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.filepath=out
st=time.time();bpy.ops.render.render(write_still=True)
print('BAKED_BLEND_RENDER',out,os.path.getsize(out),'seconds',round(time.time()-st,2),'look',s.view_settings.look,'samples',s.eevee.taa_render_samples,flush=True)
