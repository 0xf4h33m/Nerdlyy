import bpy, math, statistics
from mathutils import Vector
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_gltf-baked.blend';bpy.ops.wm.open_mainfile(filepath=p)
for name in ['BOARD_BEZEL','BOARD_INNER_RECESS','BOARD_SCREEN_SURFACE']:
 o=bpy.data.objects[name];m=o.data
 print('\nOBJECT',name,'dims',tuple(round(x,3) for x in o.dimensions),'verts',len(m.vertices),'faces',len(m.polygons),'slots',[(s.name if s else None) for s in m.materials])
 print('UVS',[(uv.name,uv.active_render,len(uv.data)) for uv in m.uv_layers], 'active',m.uv_layers.active.name if m.uv_layers.active else None,'render',[uv.name for uv in m.uv_layers if uv.active_render])
 uv=m.uv_layers.get('NERDLLY_BAKE_UV')
 if uv:
  xs=[d.uv.x for d in uv.data];ys=[d.uv.y for d in uv.data]
  print('UV_BOUNDS',min(xs),max(xs),min(ys),max(ys),'loops',len(xs))
  areas=[];faceData=[]
  for f in m.polygons:
   coords=[Vector(uv.data[li].uv) for li in f.loop_indices]
   area=abs(sum(coords[i].x*coords[(i+1)%len(coords)].y-coords[(i+1)%len(coords)].x*coords[i].y for i in range(len(coords)))/2) if len(coords)>=3 else 0
   areas.append(area);faceData.append((f.index,f.material_index,area,min(v.x for v in coords),max(v.x for v in coords),min(v.y for v in coords),max(v.y for v in coords),tuple(round(x,2) for x in f.normal)))
  print('FACE_AREA_MINMAX',min(areas),max(areas),'ZERO',sum(x<1e-10 for x in areas),'NONZERO',sum(x>=1e-10 for x in areas))
  for f in faceData[:30]:print('FACE',f)
 for mat in m.materials:
  if not mat or not mat.node_tree:continue
  print('MATERIAL',mat.name)
  for n in mat.node_tree.nodes:
   print('NODE',n.name,n.type,n.label,'image',n.image.name if n.type=='TEX_IMAGE' and n.image else None, 'uv',n.uv_map if n.type=='UVMAP' else None)
  for l in mat.node_tree.links:print('LINK',l.from_node.name,l.from_socket.name,'->',l.to_node.name,l.to_socket.name)
