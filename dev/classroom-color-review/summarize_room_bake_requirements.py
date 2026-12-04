import bpy,os,collections
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend';bpy.ops.wm.open_mainfile(filepath=p)
room=[];usage=collections.defaultdict(list)
for o in bpy.data.objects:
 if o.type!='MESH':continue
 if (o.name.startswith('NOVA_') and not o.name.startswith('NOVA_STAGE_')) or o.name=='H_head_dome':continue
 room.append(o)
 for m in o.data.materials:
  if m:usage[m.name].append(o.name)
print('ROOM_MESH_OBJECTS',len(room),'ROOM_VERTS',sum(len(o.data.vertices) for o in room),'ROOM_FACES',sum(len(o.data.polygons) for o in room))
print('MISSING_UV',[o.name for o in room if not o.data.uv_layers])
print('ROOM_MATERIAL_COUNT',len(usage))
for name,objs in sorted(usage.items()):
 m=bpy.data.materials[name]; nt=m.node_tree; tagged=[n for n in nt.nodes if n.get('nerdlyy_texture_pass')]
 faces=sum(sum(1 for f in o.data.polygons if f.material_index<len(o.data.materials) and o.data.materials[f.material_index]==m) for o in room)
 imgs=[(n.image.name,bool(n.image.packed_file),bpy.path.abspath(n.image.filepath),tuple(n.image.size)) for n in nt.nodes if n.type=='TEX_IMAGE' and n.image]
 print('ROOM_MAT',name,'objects',len(objs),'faces',faces,'texture_nodes',len(tagged),'images',imgs,'links',len(nt.links))
print('ORPHAN_TEX_IMAGES')
for img in bpy.data.images:
 if img.source=='FILE' and img.users:
  print('IMAGE',img.name,'packed',bool(img.packed_file),'exists',os.path.exists(bpy.path.abspath(img.filepath)),'path',bpy.path.abspath(img.filepath),'size',tuple(img.size),'users',img.users)
for light in [o for o in bpy.data.objects if o.type=='LIGHT']:
 print('LIGHT',light.name,light.data.type,light.data.energy,light.data.use_custom_distance,light.data.cutoff_distance)
print('COLOR_LOOK_CURRENT',bpy.context.scene.view_settings.look)
