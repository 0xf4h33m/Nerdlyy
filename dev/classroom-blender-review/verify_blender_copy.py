import bpy, json, math, os, hashlib, struct
SRC='/home/kali/Nerdlyy/assets/3d/room/room.blend'
DST='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04.blend'
OUT='/home/kali/Nerdlyy/dev/classroom-blender-review/blender-verification.json'
def hashfile(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''): h.update(b)
 return h.hexdigest()
def snap(path):
 bpy.ops.wm.open_mainfile(filepath=path)
 s=bpy.context.scene
 objs={}
 for o in bpy.data.objects:
  objs[o.name]={
   'type':o.type,
   'data':o.data.name if o.data else None,
   'location':[round(float(v),7) for v in o.location],
   'rotation':[round(float(v),7) for v in o.rotation_euler],
   'scale':[round(float(v),7) for v in o.scale],
   'dimensions':[round(float(v),7) for v in o.dimensions],
  }
  if o.type=='MESH':
   gh=hashlib.sha256()
   gh.update(struct.pack('<II',len(o.data.vertices),len(o.data.polygons)))
   for vert in o.data.vertices:
    gh.update(struct.pack('<3f',*vert.co))
   for poly in o.data.polygons:
    gh.update(struct.pack('<I',len(poly.vertices)))
    for vi in poly.vertices: gh.update(struct.pack('<I',vi))
   objs[o.name]['mesh_geometry_sha256']=gh.hexdigest()
 mesh_polys=sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH')
 collection_tree=[]
 def walk(c,depth=0):
  collection_tree.append({'name':c.name,'depth':depth,'objects':len(c.objects)})
  for ch in c.children: walk(ch,depth+1)
 for c in bpy.data.collections: walk(c)
 mats={}
 for name in ['MAT_BOARD_SCREEN','MAT_FLOOR_PORCELAIN','MAT_FLOOR_STAGE','MAT_ALU_BRUSHED','MAT_ROOM_PANEL_BLUE','MAT_WALL_WHITE','MAT_WALL_SOFTGREY','MAT_WALL_WARM']:
  m=bpy.data.materials.get(name)
  if not m: continue
  p=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if m.use_nodes and m.node_tree else None
  def v(k):
   x=p.inputs.get(k) if p else None
   return float(x.default_value) if x and hasattr(x.default_value,'__float__') else (list(x.default_value) if x and hasattr(x.default_value,'__len__') else None)
  mats[name]={'roughness':v('Roughness'),'metallic':v('Metallic'),'coat':v('Coat Weight')}
 normals={}
 for name in ['MAT_FLOOR_PORCELAIN','MAT_WALL_WHITE','MAT_WALL_SOFTGREY','MAT_WALL_WARM']:
  m=bpy.data.materials.get(name)
  normals[name]=bool(m and m.node_tree and any(n.type=='NORMAL_MAP' for n in m.node_tree.nodes))
 world=s.world
 env=[{'node':n.name,'image':n.image.name if n.image else None,'packed':bool(n.image and n.image.packed_file)} for n in world.node_tree.nodes if n.type=='TEX_ENVIRONMENT'] if world and world.node_tree else []
 bg=[float(n.inputs['Strength'].default_value) for n in world.node_tree.nodes if n.type=='BACKGROUND'] if world and world.node_tree else []
 return {
  'file':path,
  'sha256':hashfile(path),
  'scene':s.name,
  'engine':s.render.engine,
  'eevee_raytracing':bool(s.eevee.use_raytracing),
  'eevee_render_samples':int(s.eevee.taa_render_samples),
  'camera':s.camera.name if s.camera else None,
  'object_count':len(bpy.data.objects),
  'mesh_object_count':sum(o.type=='MESH' for o in bpy.data.objects),
  'total_mesh_polygons':mesh_polys,
  'camera_count':sum(o.type=='CAMERA' for o in bpy.data.objects),
  'light_count':sum(o.type=='LIGHT' for o in bpy.data.objects),
  'objects':objs,
  'collection_tree':collection_tree,
  'materials':mats,
  'normal_map_nodes_preserved':normals,
  'world_background_strength':bg,
  'environment_images':env,
 }
source=snap(SRC)
working=snap(DST)
keys=['type','data','location','rotation','scale','dimensions','mesh_geometry_sha256']
missing_source=sorted(set(source['objects'])-set(working['objects']))
added_working=sorted(set(working['objects'])-set(source['objects']))
changed=[]
for name in sorted(set(source['objects']) & set(working['objects'])):
 diffs=[k for k in keys if source['objects'][name][k]!=working['objects'][name][k]]
 if diffs: changed.append({'object':name,'fields':diffs})
result={
 'result':'PASS' if not missing_source and not added_working and not changed else 'FAIL',
 'original_sha256':source['sha256'],
 'working_sha256':working['sha256'],
 'objects_missing_from_copy':missing_source,
 'objects_added_in_copy':added_working,
 'objects_with_transform_or_mesh_changes':changed,
 'object_count_original':source['object_count'],
 'object_count_copy':working['object_count'],
 'mesh_polygon_count_original':source['total_mesh_polygons'],
 'mesh_polygon_count_copy':working['total_mesh_polygons'],
 'camera_count_copy':working['camera_count'],
 'light_count_copy':working['light_count'],
 'render_engine_copy':working['engine'],
 'raytracing_copy':working['eevee_raytracing'],
 'render_samples_copy':working['eevee_render_samples'],
 'saved_camera_copy':working['camera'],
 'normal_maps_preserved':working['normal_map_nodes_preserved'],
 'world_strength_copy':working['world_background_strength'],
 'environment_copy':working['environment_images'],
 'materials_copy':working['materials'],
}
with open(OUT,'w') as f: json.dump(result,f,indent=2)
print(json.dumps(result,indent=2),flush=True)
