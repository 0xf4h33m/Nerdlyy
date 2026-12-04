import bpy, os, hashlib
DST='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04.blend'
HDR='/home/kali/Nerdlyy/web/frontend/public/nerdlyy/studio/spruit-sunrise-1k.hdr'
OUT='/home/kali/Nerdlyy/dev/classroom-blender-review'
bpy.ops.wm.open_mainfile(filepath=DST)
scene=bpy.context.scene
world=scene.world
if not world or not world.use_nodes: raise RuntimeError('World shader is missing')
nt=world.node_tree
background=next((n for n in nt.nodes if n.type=='BACKGROUND'),None)
output=next((n for n in nt.nodes if n.type=='OUTPUT_WORLD'),None)
if not background or not output: raise RuntimeError('Expected existing World Background/Output')
image=bpy.data.images.load(HDR,check_existing=True)
image.pack()
env=next((n for n in nt.nodes if n.type=='TEX_ENVIRONMENT' and n.image==image),None)
if env is None:
 env=nt.nodes.new('ShaderNodeTexEnvironment')
 env.name='NERDLLY_Approved_Classroom_HDR'
 env.label='Approved classroom daylight HDR'
 env.image=image
 coord=next((n for n in nt.nodes if n.type=='TEX_COORD'),None)
 if coord is None: coord=nt.nodes.new('ShaderNodeTexCoord')
 mapping=next((n for n in nt.nodes if n.type=='MAPPING' and n.label=='Classroom HDR orientation'),None)
 if mapping is None:
  mapping=nt.nodes.new('ShaderNodeMapping'); mapping.label='Classroom HDR orientation'
  mapping.inputs['Rotation'].default_value[2]=0.0
 links=nt.links
 links.new(coord.outputs['Generated'],mapping.inputs['Vector'])
 links.new(mapping.outputs['Vector'],env.inputs['Vector'])
 # This scene has no HDR-based direct sun object; retain the authored large
 # architectural softboxes and use the HDR as restrained environment/reflection fill.
 links.new(env.outputs['Color'],background.inputs['Color'])
background.inputs['Strength'].default_value=0.12
image.pack()
world['nerdlyy_environment']='spruit-sunrise-1k.hdr (existing approved classroom runtime environment)'
world['nerdlyy_environment_strength']=0.12
scene['nerdlyy_review_environment']='Existing runtime HDRI packed into Blender world at restrained 0.12 strength'
original_camera=scene.camera
original_res=(scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage)
scene.render.engine='BLENDER_EEVEE'
scene.eevee.use_raytracing=True
scene.eevee.taa_render_samples=64
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.camera=bpy.data.objects.get('CAM_WIDE') or original_camera
scene.render.filepath=os.path.join(OUT,'after-room-wide.png')
print('HDR_INFO',image.name,image.size[:],image.packed_file is not None,'WORLD_STRENGTH',background.inputs['Strength'].default_value,flush=True)
print('RENDER_START',scene.render.filepath,flush=True)
bpy.ops.render.render(write_still=True)
print('RENDER_DONE',scene.render.filepath,os.path.getsize(scene.render.filepath),flush=True)
scene.render.resolution_percentage=48; scene.eevee.taa_render_samples=16
for name in ['CAM_BOARD','CAM_CEILING','CAM_SIDEWALL','CAM_NOVA','CAM_TABLE','CAM_LOGO']:
 c=bpy.data.objects.get(name)
 if not c: continue
 scene.camera=c; scene.render.filepath=os.path.join(OUT,'after-'+name.lower()+'.png')
 print('RENDER_START',scene.render.filepath,flush=True)
 bpy.ops.render.render(write_still=True)
 print('RENDER_DONE',scene.render.filepath,os.path.getsize(scene.render.filepath),flush=True)
scene.camera=original_camera
scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=original_res
scene.eevee.taa_render_samples=64
bpy.ops.wm.save_as_mainfile(filepath=DST)
print('WORKING_COPY_UPDATED',DST,os.path.getsize(DST),flush=True)
