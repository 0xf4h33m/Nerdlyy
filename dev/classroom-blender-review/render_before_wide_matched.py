import bpy,os
bpy.ops.wm.open_mainfile(filepath='/home/kali/Nerdlyy/assets/3d/room/room.blend')
s=bpy.context.scene
s.camera=bpy.data.objects['CAM_WIDE']
s.render.resolution_percentage=100
s.eevee.taa_render_samples=64
s.render.image_settings.file_format='PNG'
s.render.filepath='/home/kali/Nerdlyy/dev/classroom-blender-review/before-room-wide.png'
print('MATCHED_BASELINE_RENDER',s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage,s.eevee.taa_render_samples,flush=True)
bpy.ops.render.render(write_still=True)
print('BASELINE_SAVED',s.render.filepath,os.path.getsize(s.render.filepath),flush=True)
