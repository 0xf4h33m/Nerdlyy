import bpy, os, time
src='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04.blend'
out='/home/kali/Nerdlyy/dev/classroom-color-review/blender-before-texture-hero.png'
bpy.ops.wm.open_mainfile(filepath=src)
s=bpy.context.scene
s.camera=bpy.data.objects.get('CAM_HERO') or s.camera
s.render.image_settings.file_format='PNG'
s.render.film_transparent=False
s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100
s.eevee.taa_render_samples=64
s.render.filepath=out
st=time.time();bpy.ops.render.render(write_still=True)
print('BASELINE_RENDER',out,os.path.getsize(out),'SECONDS',round(time.time()-st,1),flush=True)
print('WORLD_STRENGTH',[(n.inputs['Strength'].default_value) for n in s.world.node_tree.nodes if n.type=='BACKGROUND'],flush=True)
print('LIGHT_OBJECTS',[o.name for o in bpy.data.objects if o.type=='LIGHT'],flush=True)
