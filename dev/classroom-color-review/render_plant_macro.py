import bpy,os,time
from mathutils import Vector
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
out='/home/kali/Nerdlyy/dev/classroom-color-review/blender-plant-macro-detail.png'
bpy.ops.wm.open_mainfile(filepath=p)
s=bpy.context.scene
cam_data=bpy.data.cameras.new('QA_TEMP_PLANT_CAMERA')
cam=bpy.data.objects.new('QA_TEMP_PLANT_CAMERA',cam_data);s.collection.objects.link(cam)
cam.location=(4.9,2.0,1.55)
target=Vector((5.95,5.28,1.05))
cam.rotation_euler=(target-Vector(cam.location)).to_track_quat('-Z','Y').to_euler()
cam_data.lens=62
cam_data.dof.use_dof=False
s.camera=cam
s.render.resolution_x=800;s.render.resolution_y=600;s.render.resolution_percentage=100
s.eevee.taa_render_samples=24
s.render.image_settings.file_format='PNG';s.render.filepath=out
start=time.time();bpy.ops.render.render(write_still=True)
print('PLANT_MACRO_RENDER',out,os.path.getsize(out),'seconds',round(time.time()-start,1),flush=True)
# Remove the transient QA camera; it is never saved into the working .blend.
bpy.data.objects.remove(cam,do_unlink=True);bpy.data.cameras.remove(cam_data)
