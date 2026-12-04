import bpy
bpy.ops.wm.open_mainfile(filepath='/home/kali/Nerdlyy/assets/3d/room/room.blend')
for n in ['ROOM_CORNER_PLANT_LEFT_FOLIAGE','ROOM_CORNER_PLANT_RIGHT_FOLIAGE','ROOM_CORNER_PLANT_LEFT_POT','ROOM_CORNER_PLANT_RIGHT_POT']:
 o=bpy.data.objects[n]
 print(o.name,'vertices',len(o.data.vertices),'polygons',len(o.data.polygons),'dimensions',tuple(round(v,3) for v in o.dimensions),'materials',[m.name for m in o.data.materials])
