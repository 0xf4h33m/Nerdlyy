import bpy,hashlib,struct,json,os
from mathutils import Vector
SRC='/home/kali/Nerdlyy/assets/3d/room/room.blend'
DST='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
OUT='/home/kali/Nerdlyy/dev/classroom-color-review/blender-geometry-integrity.json'
def snap(path):
 bpy.ops.wm.open_mainfile(filepath=path)
 objs={}
 for o in bpy.data.objects:
  if o.type!='MESH':continue
  h=hashlib.sha256();h.update(struct.pack('<II',len(o.data.vertices),len(o.data.polygons)))
  for v in o.data.vertices:h.update(struct.pack('<3f',*v.co))
  for f in o.data.polygons:
   h.update(struct.pack('<I',len(f.vertices)))
   for vi in f.vertices:h.update(struct.pack('<I',vi))
  objs[o.name]={'geometry':h.hexdigest(),'loc':tuple(round(float(x),6) for x in o.location),'rot':tuple(round(float(x),6) for x in o.rotation_euler),'scale':tuple(round(float(x),6) for x in o.scale),'dimensions':tuple(round(float(x),6) for x in o.dimensions),'type':o.type}
 return objs
before=snap(SRC);after=snap(DST)
missing=sorted(set(before)-set(after));added=sorted(set(after)-set(before))
changed=[]
for name in sorted(set(before)&set(after)):
 fields=[k for k in before[name] if before[name][k]!=after[name][k]]
 if fields:changed.append({'object':name,'fields':fields})
# Texture node count / environment and light manifest from the final file.
counts={m.name:sum(bool(n.get('nerdlyy_texture_pass')) for n in m.node_tree.nodes) for m in bpy.data.materials if m.node_tree and any(n.get('nerdlyy_texture_pass') for n in m.node_tree.nodes)}
world=bpy.context.scene.world
env=[{'name':n.image.name if n.image else None,'packed':bool(n.image and n.image.packed_file),'path':n.image.filepath if n.image else None} for n in world.node_tree.nodes if n.type=='TEX_ENVIRONMENT'] if world and world.node_tree else []
lights=[{'name':o.name,'type':o.data.type,'energy':round(o.data.energy,2)} for o in bpy.data.objects if o.type=='LIGHT']
result={'result':'PASS' if not missing and not added and not changed else 'FAIL','source_mesh_object_count':len(before),'working_mesh_object_count':len(after),'missing_mesh_objects':missing,'added_mesh_objects':added,'mesh_objects_with_geometry_or_transform_changes':changed,'procedural_texture_material_count':len(counts),'procedural_texture_nodes_by_material':counts,'environment_images':env,'light_count':len(lights),'lights':lights,'scene_property_geometry_changed':bpy.context.scene.get('nerdlyy_geometry_changed'),'scene_property_glb_exported':bpy.context.scene.get('nerdlyy_glb_exported')}
open(OUT,'w').write(json.dumps(result,indent=2));print(json.dumps(result,indent=2),flush=True)
assert result['result']=='PASS'
