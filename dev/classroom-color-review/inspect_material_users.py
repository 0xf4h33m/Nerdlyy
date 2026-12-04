import bpy,json
p='/home/kali/Nerdlyy/assets/3d/room/room.blend'
bpy.ops.wm.open_mainfile(filepath=p)
for mn in ['MAT_ROOM_PANEL_BLUE','MAT_BLUE_LED','MAT_TEAL_LED','MAT_ORANGE_ACCENT','MAT_ORANGE','MAT_BOARD_SCREEN','MAT_WALL_WHITE','MAT_WALL_WARM','MAT_WALL_SOFTGREY','MAT_FLOOR_PORCELAIN','MAT_FLOOR_STAGE','MAT_ALU_BRUSHED','MAT_CEILING_LED']:
 m=bpy.data.materials.get(mn)
 if not m: continue
 print('\nMATERIAL',mn,'base',list(m.diffuse_color))
 for o in bpy.data.objects:
  for idx,slot in enumerate(o.material_slots):
   if slot.material==m:
    print(' USER',o.name,'TYPE',o.type,'DIMS',[round(v,3) for v in o.dimensions],'LOC',[round(v,3) for v in o.matrix_world.translation],'SLOT',idx)
    break
 if m.use_nodes and m.node_tree:
  for n in m.node_tree.nodes:
   if n.type=='BSDF_PRINCIPLED':
    def x(k):
     s=n.inputs.get(k); return list(s.default_value) if s and hasattr(s.default_value,'__len__') else (s.default_value if s else None)
    print(' PBR',json.dumps({'base':x('Base Color'),'metal':x('Metallic'),'rough':x('Roughness'),'emit':x('Emission Color'),'strength':x('Emission Strength'),'coat':x('Coat Weight')}))
