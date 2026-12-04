import bpy,math
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend';bpy.ops.wm.open_mainfile(filepath=p)
for name in ['BOARD_BEZEL','REAR_WALL_SHELL','ROOM_CORNER_PLANT_LEFT_FOLIAGE']:
 o=bpy.data.objects[name]
 if not o.data.uv_layers:o.data.uv_layers.new(name='UVMap')
 uv=o.data.uv_layers.new(name='NERDLLY_BAKE_UV');o.data.uv_layers.active=uv;o.data.uv_layers.active_render=uv
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
 bpy.ops.uv.smart_project(angle_limit=math.radians(68),island_margin=0.018,area_weight=0.0,correct_aspect=True,scale_to_bounds=True)
 bpy.ops.uv.pack_islands(rotate=True,scale=True,margin=0.018,margin_method='SCALED',shape_method='CONCAVE')
 bpy.ops.object.mode_set(mode='OBJECT')
 d=o.data.uv_layers['NERDLLY_BAKE_UV'].data;vals=[x.uv for x in d]
 bounds=(min(v.x for v in vals),max(v.x for v in vals),min(v.y for v in vals),max(v.y for v in vals))
 print('TEST_UV',name,'bounds',bounds,'loops',len(vals),'within01',bounds[0]>=-1e-5 and bounds[1]<=1.00001 and bounds[2]>=-1e-5 and bounds[3]<=1.00001,flush=True)
