import bpy, json
from mathutils import Vector
for name in ['NERDLLY_WALL_LOGO','BOARD_BEZEL','BOARD_INNER_RECESS','BOARD_SCREEN_SURFACE','CEILING_COFFER_RIBS','CEILING_LIGHT_HOUSING','CEILING_ENTRY_FASCIA','CEILING_PERIMETER_TRIM','ROOM_PRODUCTION_ROOF_SPINE','ROOM_PRODUCTION_ROOF_LIGHT_L','ROOM_PRODUCTION_ROOF_LIGHT_R','ROOM_PRODUCTION_ROOF_ORANGE_TICK']:
 o=bpy.data.objects.get(name)
 if not o:
  print('MISSING',name); continue
 pts=[o.matrix_world@Vector(v) for v in o.bound_box]
 print(json.dumps({'name':name,'type':o.type,'location':list(o.location),'dimensions':list(o.dimensions),'world_bounds':[[round(min(p[i] for p in pts),4),round(max(p[i] for p in pts),4)] for i in range(3)],'modifiers':[{'name':m.name,'type':m.type,'width':getattr(m,'width',None),'segments':getattr(m,'segments',None)} for m in o.modifiers],'materials':[s.material.name if s.material else None for s in o.material_slots]}))
print('scene',bpy.context.scene.render.engine, bpy.context.scene.render.resolution_x,bpy.context.scene.render.resolution_y)
