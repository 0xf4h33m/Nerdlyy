import bpy, json, math
from collections import Counter
from mathutils import Vector
for o in bpy.context.scene.objects:
 if o.type!='MESH': continue
 me=o.data
 deg=0
 for p in me.polygons:
  if p.area < 1e-10: deg+=1
 smooth=sum(1 for p in me.polygons if p.use_smooth)
 if deg or (len(me.polygons)>0 and smooth==0) or o.modifiers:
  print(json.dumps({'name':o.name,'verts':len(me.vertices),'faces':len(me.polygons),'degenerate':deg,'smoothFaces':smooth,'modifiers':[{'name':m.name,'type':m.type,'show_render':m.show_render} for m in o.modifiers]}))
