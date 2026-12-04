import bpy, json, os
src='/home/kali/Nerdlyy/assets/3d/room/room.blend'
out='/home/kali/Nerdlyy/dev/classroom-blender-review'
bpy.ops.wm.open_mainfile(filepath=src)
s=bpy.context.scene
print('SCENE_SETTINGS', json.dumps({'name':s.name,'engine':s.render.engine,'res':[s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage],'fps':s.render.fps,'view_transform':s.view_settings.view_transform,'look':s.view_settings.look,'exposure':s.view_settings.exposure,'gamma':s.view_settings.gamma,'camera':s.camera.name if s.camera else None,'eevee':{k:str(getattr(s.eevee,k)) for k in dir(s.eevee) if not k.startswith('_') and k in ('taa_render_samples','taa_samples','use_gtao','gtao_distance','gtao_factor','use_raytracing','use_shadow_high_bitdepth','use_taa_reprojection') }}))
if s.world and s.world.node_tree:
 for n in s.world.node_tree.nodes:
  if n.type=='BACKGROUND': print('WORLD_BG',n.inputs['Color'].default_value[:],n.inputs['Strength'].default_value)
for m in bpy.data.materials:
 if not m.use_nodes or not m.node_tree: continue
 for n in m.node_tree.nodes:
  if n.type=='BSDF_PRINCIPLED':
   def val(k):
    x=n.inputs.get(k)
    return list(x.default_value) if x and hasattr(x.default_value,'__len__') else (x.default_value if x else None)
   print('PBR',m.name,json.dumps({'base':val('Base Color'),'metallic':val('Metallic'),'roughness':val('Roughness'),'alpha':val('Alpha'),'coat':val('Coat Weight'),'coat_rough':val('Coat Roughness'),'emission':val('Emission Color'),'emission_strength':val('Emission Strength')}))
for o in bpy.data.objects:
 if o.type=='LIGHT':
  d=o.data
  print('LIGHT',o.name,json.dumps({'type':d.type,'energy':d.energy,'color':list(d.color),'shape':getattr(d,'shape',None),'size':getattr(d,'size',None),'size_y':getattr(d,'size_y',None),'angle':getattr(d,'angle',None),'use_shadow':getattr(d,'use_shadow',None),'matrix_world_translation':list(o.matrix_world.translation)}))
for name in ['NERDLLY_WALL_LOGO','NERDLLY_LOGO_MOUNT_BAR','NOVA_Rig','BOARD_BEZEL','BOARD_SCREEN_SURFACE','FLOOR_SLAB','CEILING_SLAB']:
 o=bpy.data.objects.get(name)
 if o: print('KEY_OBJECT',name,json.dumps({'parent':o.parent.name if o.parent else None,'collections':[c.name for c in o.users_collection],'loc':list(o.location),'world':list(o.matrix_world.translation),'dims':list(o.dimensions),'hide_render':o.hide_render,'hide_viewport':o.hide_viewport,'visible':o.visible_get()}))
for c in ['CAM_WIDE','CAM_HERO','CAM_BOARD','CAM_CEILING','CAM_SIDEWALL','CAM_NOVA','CAM_TABLE','CAM_LOGO']:
 o=bpy.data.objects.get(c)
 if o: print('CAM',c,json.dumps({'loc':list(o.matrix_world.translation),'rot':list(o.rotation_euler),'focal':o.data.lens,'sensor':o.data.sensor_width,'clip':[o.data.clip_start,o.data.clip_end]}))
# Baseline render through the approved room camera; no source edits are saved.
cam=bpy.data.objects.get('CAM_WIDE') or s.camera
s.camera=cam
s.render.resolution_percentage=75
s.render.image_settings.file_format='PNG'
s.render.filepath=os.path.join(out,'before-room-wide.png')
s.render.film_transparent=False
print('RENDER_START',s.render.filepath,flush=True)
bpy.ops.render.render(write_still=True)
print('RENDER_DONE',s.render.filepath,os.path.getsize(s.render.filepath),flush=True)
