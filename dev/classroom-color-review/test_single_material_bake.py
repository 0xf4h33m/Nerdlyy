import bpy,os,math,time
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
bpy.ops.wm.open_mainfile(filepath=p)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=8;s.cycles.device='CPU';s.render.bake.use_clear=True;s.render.bake.margin=16
obj=bpy.data.objects['LEFT_WALL_SHELL'];mat=bpy.data.materials['MAT_WALL_WHITE'];obj.select_set(True);bpy.context.view_layer.objects.active=obj
for o in bpy.context.selected_objects:
 if o!=obj:o.select_set(False)
bpy.ops.object.mode_set(mode='OBJECT') if obj.mode!='OBJECT' else None
img=bpy.data.images.new('TEST_MAT_WALL_WHITE',width=512,height=512,alpha=False,float_buffer=False)
img.colorspace_settings.name='sRGB'
nt=mat.node_tree;bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output)
source_links=[(l.from_node,l.from_socket,l.to_socket) for l in nt.links if l.to_node==out and l.to_socket==out.inputs['Surface']]
imgnode=nt.nodes.new('ShaderNodeTexImage');imgnode.image=img;nt.nodes.active=imgnode
emit=nt.nodes.new('ShaderNodeEmission');base=bs.inputs['Base Color']
if base.is_linked:nt.links.new(base.links[0].from_socket,emit.inputs['Color'])
else:emit.inputs['Color'].default_value=base.default_value
emit.inputs['Strength'].default_value=1.0
for l in list(out.inputs['Surface'].links):nt.links.remove(l)
nt.links.new(emit.outputs['Emission'],out.inputs['Surface'])
start=time.time();result=bpy.ops.object.bake(type='EMIT',use_clear=True,margin=16)
print('BAKE_RESULT',result,'time',round(time.time()-start,2),'image_size',img.size,'pixel_minmax',min(img.pixels),max(img.pixels),'active_obj',bpy.context.view_layer.objects.active.name,'material',mat.name,flush=True)
img.filepath_raw='/home/kali/Nerdlyy/dev/classroom-color-review/test-wall-basecolor-bake.png';img.file_format='PNG';img.save()
for l in list(out.inputs['Surface'].links):nt.links.remove(l)
for n,fs,ts in source_links:nt.links.new(fs,ts)
nt.nodes.remove(emit);nt.nodes.remove(imgnode)
# Test plant UV project without saving source file.
for name in ['ROOM_CORNER_PLANT_LEFT_FOLIAGE','ROOM_CORNER_PLANT_LEFT_POT']:
 o=bpy.data.objects[name];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 if not o.data.uv_layers:o.data.uv_layers.new(name='UVMap')
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0.015,area_weight=0.0,correct_aspect=True,scale_to_bounds=True);bpy.ops.object.mode_set(mode='OBJECT')
 print('PLANT_UV_OK',name,len(o.data.uv_layers),len(o.data.uv_layers.active.data),flush=True)
