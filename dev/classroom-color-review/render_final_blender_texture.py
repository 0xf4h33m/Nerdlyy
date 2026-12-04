import bpy,os,time
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
out='/home/kali/Nerdlyy/dev/classroom-color-review/blender-after-texture-final.png'
bpy.ops.wm.open_mainfile(filepath=p);s=bpy.context.scene
s.camera=bpy.data.objects.get('CAM_HERO') or s.camera
s.render.engine='BLENDER_EEVEE';s.eevee.use_raytracing=True;s.eevee.taa_render_samples=48
s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.filepath=out
st=time.time();bpy.ops.render.render(write_still=True)
print('FINAL_BLENDER_RENDER',out,os.path.getsize(out),'seconds',round(time.time()-st,1),flush=True)
