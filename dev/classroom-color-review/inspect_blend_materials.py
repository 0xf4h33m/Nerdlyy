import bpy,json
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04.blend'
bpy.ops.wm.open_mainfile(filepath=p)
s=bpy.context.scene
print('SCENE',s.name,'ENGINE',s.render.engine,'RES',s.render.resolution_x,s.render.resolution_y,'PERCENT',s.render.resolution_percentage,'SAMPLES',s.eevee.taa_render_samples if s.render.engine=='BLENDER_EEVEE' else None,'CAM',s.camera.name if s.camera else None)
print('WORLD',s.world.name if s.world else None)
if s.world and s.world.node_tree:
 for n in s.world.node_tree.nodes:
  if n.type=='TEX_ENVIRONMENT': print('ENV',n.name,n.image.filepath if n.image else None,n.image.packed_file is not None if n.image else None)
  if n.type=='BACKGROUND': print('BACKGROUND_STRENGTH',n.inputs['Strength'].default_value)
print('CAMERAS')
for o in bpy.data.objects:
 if o.type=='CAMERA': print(o.name,'loc',tuple(round(v,2) for v in o.location),'rot',tuple(round(v,2) for v in o.rotation_euler),'lens',o.data.lens)
print('LIGHTS')
for o in bpy.data.objects:
 if o.type=='LIGHT': print(o.name,o.data.type,'energy',round(o.data.energy,2),'color',tuple(round(v,2) for v in o.data.color),'size',round(getattr(o.data,'shape',0) if isinstance(getattr(o.data,'shape',0),float) else getattr(o.data,'size',0),2),'loc',tuple(round(v,2) for v in o.location),'rot',tuple(round(v,2) for v in o.rotation_euler))
for name in ['MAT_WALL_WHITE','MAT_WALL_WARM','MAT_WALL_SOFTGREY','MAT_CEILING','MAT_FLOOR_PORCELAIN','MAT_FLOOR_STAGE','MAT_ALU_BRUSHED','MAT_ROOM_PLANT_ICE','MAT_ROOM_PLANT_AQUA','MAT_ROOM_PLANT_POT','MAT_BOARD_SCREEN','MAT_NAVY']:
 m=bpy.data.materials.get(name)
 if not m: continue
 print('\nMATERIAL',name,'USE_NODES',m.use_nodes)
 if m.node_tree:
  for n in m.node_tree.nodes:
   print(' NODE',n.name,n.type)
   if n.type=='BSDF_PRINCIPLED':
    print('  BASE',list(n.inputs['Base Color'].default_value),'ROUGH',n.inputs['Roughness'].default_value,'METAL',n.inputs['Metallic'].default_value)
  for l in m.node_tree.links:
   print(' LINK',l.from_node.name,l.from_socket.name,'->',l.to_node.name,l.to_socket.name)
