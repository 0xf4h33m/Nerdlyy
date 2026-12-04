import bpy,os,time
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04.blend'
out='/home/kali/Nerdlyy/dev/classroom-color-review/blender-before-texture-matched.png'
bpy.ops.wm.open_mainfile(filepath=p);s=bpy.context.scene
s.camera=bpy.data.objects.get('CAM_HERO') or s.camera
s.view_settings.view_transform='AgX'
try:s.view_settings.look='AgX - Medium High Contrast'
except Exception:pass
s.render.image_settings.file_format='PNG';s.render.resolution_x=960;s.render.resolution_y=540;s.render.resolution_percentage=100;s.eevee.taa_render_samples=24;s.render.filepath=out
start=time.time();bpy.ops.render.render(write_still=True)
print('MATCHING_BEFORE_RENDER',out,os.path.getsize(out),'seconds',round(time.time()-start,1),flush=True)
