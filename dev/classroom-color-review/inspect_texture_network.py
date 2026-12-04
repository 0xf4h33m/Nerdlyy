import bpy
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
bpy.ops.wm.open_mainfile(filepath=p)
for name in ['MAT_WALL_WHITE','MAT_FLOOR_PORCELAIN','MAT_ROOM_PLANT_ICE','MAT_ROOM_PLANT_POT']:
 m=bpy.data.materials[name]; nt=m.node_tree; bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
 print('\nMAT',name,'base-linked',bs.inputs['Base Color'].is_linked,'normal-linked',bs.inputs['Normal'].is_linked,'rough-linked',bs.inputs['Roughness'].is_linked)
 for n in nt.nodes:
  if n.get('nerdlyy_texture_pass'):
   print('NODE',n.name,n.type,n.label, 'scale',n.inputs['Scale'].default_value if n.type=='TEX_NOISE' else '', 'bump',[(i.name,i.default_value) for i in n.inputs if i.name in ['Strength','Distance','To Min','To Max']])
 for l in nt.links:
  if l.to_node==bs or l.from_node.type=='TEX_COORD': print('LINK',l.from_node.type,l.from_socket.name,'->',l.to_node.type,l.to_socket.name)
print('\nFLOOR OBJECTS')
for o in bpy.data.objects:
 if o.type=='MESH' and any(s.material and s.material.name=='MAT_FLOOR_PORCELAIN' for s in o.material_slots):
  print(o.name,'dims',tuple(round(v,2) for v in o.dimensions),'uvs',len(o.data.uv_layers),'mat_slots',[x.material.name if x.material else None for x in o.material_slots])
