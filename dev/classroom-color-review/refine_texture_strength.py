import bpy, os
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
bpy.ops.wm.open_mainfile(filepath=p)
profiles={
 'MAT_WALL_WHITE':      (62,0.15,0.022,(0.56,0.70),(0.955,1.045)),
 'MAT_WALL_WARM':       (58,0.14,0.021,(0.60,0.73),(0.950,1.050)),
 'MAT_WALL_SOFTGREY':   (61,0.14,0.020,(0.54,0.68),(0.955,1.045)),
 'MAT_CEILING':         (88,0.085,0.012,(0.64,0.77),(0.980,1.025)),
 'MAT_FLOOR_PORCELAIN': (34,0.18,0.022,(0.36,0.54),(0.935,1.055)),
 'MAT_FLOOR_STAGE':     (32,0.16,0.020,(0.40,0.56),(0.940,1.050)),
 'MAT_ALU_BRUSHED':     (86,0.13,0.006,(0.36,0.48),(0.970,1.030)),
 'MAT_NAVY':            (58,0.15,0.015,(0.54,0.70),(0.940,1.045)),
 'MAT_ROOM_PLANT_ICE':  (36,0.17,0.012,(0.62,0.80),(0.875,1.060)),
 'MAT_ROOM_PLANT_AQUA': (34,0.17,0.012,(0.62,0.79),(0.885,1.060)),
 'MAT_ROOM_PLANT_POT':  (27,0.21,0.023,(0.75,0.91),(0.880,1.055)),
 'MAT_BOARD_SCREEN':    (150,0.035,0.003,(0.46,0.57),(0.990,1.012)),
 'MAT_PEARL':           (65,0.085,0.009,(0.42,0.56),(0.965,1.035)),
}
for name,(scale,strength,distance,rough,colorvar) in profiles.items():
 m=bpy.data.materials.get(name)
 if not m or not m.node_tree: continue
 nodes=m.node_tree.nodes
 for n in nodes:
  if n.type=='TEX_NOISE' and 'noise' in n.label.lower() and n.get('nerdlyy_texture_pass'):
   n.inputs['Scale'].default_value=scale
  elif n.type=='BUMP' and 'micro relief' in n.label.lower() and n.get('nerdlyy_texture_pass'):
   n.inputs['Strength'].default_value=strength
   n.inputs['Distance'].default_value=distance
  elif n.type=='MAP_RANGE' and 'roughness microvariation' in n.label.lower() and n.get('nerdlyy_texture_pass'):
   n.inputs['To Min'].default_value=rough[0]
   n.inputs['To Max'].default_value=rough[1]
  elif n.type=='VALTORGB' and 'pigment variation' in n.label.lower() and n.get('nerdlyy_texture_pass'):
   n.color_ramp.elements[0].color=(colorvar[0],)*3+(1,)
   n.color_ramp.elements[1].color=(colorvar[1],)*3+(1,)
  elif n.type=='TEX_WAVE' and 'leaf grain' in n.label.lower() and n.get('nerdlyy_texture_pass'):
   n.inputs['Scale'].default_value=15.0
   n.inputs['Distortion'].default_value=4.0
   n.inputs['Detail'].default_value=3.0
# A little stronger but still soft linear brushing on the aluminium trim.
metal=bpy.data.materials.get('MAT_ALU_BRUSHED')
if metal and metal.node_tree:
 for n in metal.node_tree.nodes:
  if n.type=='TEX_WAVE' and 'directional brushed-metal' in n.label.lower():
   n.inputs['Scale'].default_value=24.0
   n.inputs['Distortion'].default_value=1.8
   n.inputs['Detail'].default_value=2.0
  if n.type=='BUMP' and 'micro relief' in n.label.lower():
   n.inputs['Strength'].default_value=0.15
   n.inputs['Distance'].default_value=0.008
# Keep native light rig broad and the material lighting soft.
s=bpy.context.scene
s.eevee.taa_render_samples=64
s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=p)
print('REFINED_TEXTURE_BLEND_SAVED',p,os.path.getsize(p),flush=True)
print('PROCEDURAL_TEXTURE_MATERIALS',len(profiles),'LIGHTS',len([o for o in bpy.data.objects if o.type=='LIGHT']),flush=True)
