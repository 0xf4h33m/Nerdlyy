import bpy,os
bpy.ops.wm.open_mainfile(filepath='/home/kali/Nerdlyy/assets/3d/room/room.blend')
s=bpy.context.scene
out='/home/kali/Nerdlyy/dev/classroom-blender-review'
s.render.resolution_percentage=48
s.eevee.taa_render_samples=16
s.render.image_settings.file_format='PNG'
for name in ['CAM_BOARD','CAM_CEILING','CAM_SIDEWALL','CAM_NOVA','CAM_TABLE','CAM_LOGO']:
 c=bpy.data.objects.get(name)
 if not c: continue
 s.camera=c
 s.render.filepath=os.path.join(out,'before-'+name.lower()+'.png')
 print('RENDER',name,s.render.filepath,flush=True)
 bpy.ops.render.render(write_still=True)
 print('DONE',name,os.path.getsize(s.render.filepath),flush=True)
