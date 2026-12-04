import bpy
from mathutils import Vector
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
bpy.ops.wm.open_mainfile(filepath=p)
for n in ['ROOM_CORNER_PLANT_LEFT_FOLIAGE','ROOM_CORNER_PLANT_RIGHT_FOLIAGE','ROOM_CORNER_PLANT_LEFT_POT','ROOM_CORNER_PLANT_RIGHT_POT']:
 o=bpy.data.objects[n]
 pts=[o.matrix_world@Vector(c) for c in o.bound_box]
 lo=Vector((min(v[i] for v in pts) for i in range(3))); hi=Vector((max(v[i] for v in pts) for i in range(3)))
 print(n,'loc',tuple(round(v,3) for v in o.location),'parent',o.parent.name if o.parent else None,'bounds',tuple(round(v,2) for v in lo),tuple(round(v,2) for v in hi),'world-center',tuple(round(v,2) for v in (lo+hi)/2))
