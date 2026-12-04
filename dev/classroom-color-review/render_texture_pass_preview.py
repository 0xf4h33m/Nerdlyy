import bpy,os,time
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
out='/home/kali/Nerdlyy/dev/classroom-color-review'
bpy.ops.wm.open_mainfile(filepath=p)
s=bpy.context.scene
s.render.image_settings.file_format='PNG'
s.render.film_transparent=False
s.eevee.use_raytracing=True

def render(camera,name,w,h,samples):
 c=bpy.data.objects.get(camera)
 if not c: print('CAMERA_MISSING',camera); return
 s.camera=c;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.eevee.taa_render_samples=samples
 s.render.filepath=os.path.join(out,name)
 t=time.time();bpy.ops.render.render(write_still=True)
 print('PREVIEW_RENDERED',name,os.path.getsize(s.render.filepath),'seconds',round(time.time()-t,1),'samples',samples,'size',w,h,flush=True)
render('CAM_HERO','blender-after-texture-hero-preview.png',960,540,24)
render('CAM_NOVA','blender-after-texture-plant-detail-preview.png',640,360,16)
print('PREVIEW_FINISHED',flush=True)
