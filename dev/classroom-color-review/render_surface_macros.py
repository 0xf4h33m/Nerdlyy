import bpy,os,time
from mathutils import Vector
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
out='/home/kali/Nerdlyy/dev/classroom-color-review'
bpy.ops.wm.open_mainfile(filepath=p);s=bpy.context.scene
s.render.image_settings.file_format='PNG';s.render.resolution_percentage=100;s.eevee.taa_render_samples=16

def render(name,loc,target,lens=64):
 d=bpy.data.cameras.new('QA_TEMP_'+name);o=bpy.data.objects.new('QA_TEMP_'+name,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();d.lens=lens;s.camera=o
 s.render.resolution_x=720;s.render.resolution_y=480;s.render.filepath=os.path.join(out,name+'.png')
 t=time.time();bpy.ops.render.render(write_still=True);print('RENDERED',name,os.path.getsize(s.render.filepath),round(time.time()-t,1),flush=True)
 bpy.data.objects.remove(o,do_unlink=True);bpy.data.cameras.remove(d)
render('blender-floor-texture-detail',(0.0,-2.4,1.15),(0.0,-1.2,0.08),58)
render('blender-wall-texture-detail',(-4.7,-1.0,2.45),(-6.75,0.3,2.45),58)
