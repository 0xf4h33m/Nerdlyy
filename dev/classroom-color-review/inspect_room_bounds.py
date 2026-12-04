import bpy
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04.blend')
items=[]
for o in bpy.data.objects:
 if o.type=='MESH':
  for c in o.bound_box: items.append(o.matrix_world@Vector(c))
lo=Vector((min(v[i] for v in items) for i in range(3))); hi=Vector((max(v[i] for v in items) for i in range(3)))
print('BOUNDS_MIN',tuple(round(x,2) for x in lo),'MAX',tuple(round(x,2) for x in hi),'SIZE',tuple(round(hi[i]-lo[i],2) for i in range(3)))
for n in ['ROOM_CORNER_PLANT_LEFT_FOLIAGE','ROOM_CORNER_PLANT_RIGHT_FOLIAGE','ROOM_CORNER_PLANT_LEFT_POT','ROOM_CORNER_PLANT_RIGHT_POT','BOARD_SCREEN','TEACHER_STAGE','TABLE_SCREEN','ROOM_CEILING']:
 o=bpy.data.objects.get(n)
 if o: print('OBJECT',n,'loc',tuple(round(v,2) for v in o.matrix_world.translation),'dims',tuple(round(v,2) for v in o.dimensions))
for mat in ['MAT_WALL_WHITE','MAT_WALL_WARM','MAT_WALL_SOFTGREY','MAT_CEILING','MAT_FLOOR_PORCELAIN','MAT_FLOOR_STAGE','MAT_ALU_BRUSHED','MAT_NAVY']:
 m=bpy.data.materials.get(mat)
 if m and m.node_tree:
  for n in m.node_tree.nodes:
   if n.type=='NORMAL_MAP': print('NORMAL',mat,n.name,'strength',n.inputs['Strength'].default_value)
