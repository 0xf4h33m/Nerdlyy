import bpy, json, os
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
bpy.ops.wm.open_mainfile(filepath=p)
s=bpy.context.scene
print('BLEND',p,'size',os.path.getsize(p),'engine',s.render.engine,'samples',getattr(s.cycles,'samples',None),'res',s.render.resolution_x,s.render.resolution_y,'fps',s.render.fps)
print('CAMERA',s.camera.name if s.camera else None,'CAMS',[(o.name,o.type) for o in bpy.data.objects if o.type=='CAMERA'])
print('ANIM',[(a.name,len(a.fcurves) if hasattr(a,'fcurves') else None) for a in bpy.data.actions[:10]],'actions',len(bpy.data.actions))
print('OBJECTS',len(bpy.data.objects),'MESHES',sum(o.type=='MESH' for o in bpy.data.objects),'ARMATURES',sum(o.type=='ARMATURE' for o in bpy.data.objects),'LIGHTS',sum(o.type=='LIGHT' for o in bpy.data.objects))
for o in bpy.data.objects:
 if o.type=='MESH':
  mesh=o.data
  print('MESH',o.name,'verts',len(mesh.vertices),'faces',len(mesh.polygons),'uv',[(u.name,len(u.data)) for u in mesh.uv_layers],'materials',[m.name if m else None for m in mesh.materials],'actions',o.animation_data.action.name if o.animation_data and o.animation_data.action else None)
for m in bpy.data.materials:
 if not m.node_tree: continue
 nt=m.node_tree; bs=next((n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'),None)
 if bs:
  print('MAT',m.name,'nodes',len(nt.nodes),'principled', {k:{'linked':bs.inputs[k].is_linked,'value':str(bs.inputs[k].default_value)} for k in ['Base Color','Metallic','Roughness','Alpha','Normal','Emission Color','Emission Strength'] if k in bs.inputs},'images',[(n.image.name if n.image else None,n.image.filepath if n.image else None) for n in nt.nodes if n.type=='TEX_IMAGE'])
print('GLB_EXPORT_AVAILABLE',hasattr(bpy.ops.export_scene,'gltf'))
