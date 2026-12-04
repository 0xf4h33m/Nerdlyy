import bpy,os,math,time,statistics
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend';bpy.ops.wm.open_mainfile(filepath=p)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=8;s.cycles.device='CPU';s.render.bake.use_clear=True;s.render.bake.margin=16
obj=bpy.data.objects['LEFT_WALL_SHELL'];mat=bpy.data.materials['MAT_WALL_WHITE'];bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
nt=mat.node_tree;bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output)
source_links=[(l.from_node,l.from_socket,l.to_socket) for l in nt.links if l.to_node==out and l.to_socket==out.inputs['Surface']]
# Roughness: temporary emissive readout of the final Principled roughness socket.
rough=bpy.data.images.new('TEST_ROUGHNESS',512,512,alpha=False,float_buffer=False);rough.colorspace_settings.name='Non-Color'
rnode=nt.nodes.new('ShaderNodeTexImage');rnode.image=rough;nt.nodes.active=rnode
emit=nt.nodes.new('ShaderNodeEmission');rs=bs.inputs['Roughness']
if rs.is_linked:nt.links.new(rs.links[0].from_socket,emit.inputs['Color'])
else:emit.inputs['Color'].default_value=(rs.default_value,)*3+(1,)
for l in list(out.inputs['Surface'].links):nt.links.remove(l)
nt.links.new(emit.outputs['Emission'],out.inputs['Surface'])
st=time.time();bpy.ops.object.bake(type='EMIT',use_clear=True,margin=16);print('ROUGH_BAKE',round(time.time()-st,2),min(rough.pixels),max(rough.pixels),'avg',sum(rough.pixels)/len(rough.pixels),flush=True)
rough.filepath_raw='/home/kali/Nerdlyy/dev/classroom-color-review/test-wall-roughness-bake.png';rough.file_format='PNG';rough.save()
# Restore original shader for tangent-space normal baking.
for l in list(out.inputs['Surface'].links):nt.links.remove(l)
for n,fs,ts in source_links:nt.links.new(fs,ts)
normal=bpy.data.images.new('TEST_NORMAL',512,512,alpha=False,float_buffer=False);normal.colorspace_settings.name='Non-Color'
nnode=nt.nodes.new('ShaderNodeTexImage');nnode.image=normal;nt.nodes.active=nnode
st=time.time();bpy.ops.object.bake(type='NORMAL',normal_space='TANGENT',use_clear=True,margin=16);print('NORMAL_BAKE',round(time.time()-st,2),min(normal.pixels),max(normal.pixels),'avg',sum(normal.pixels)/len(normal.pixels),flush=True)
normal.filepath_raw='/home/kali/Nerdlyy/dev/classroom-color-review/test-wall-normal-bake.png';normal.file_format='PNG';normal.save()
print('DONE',flush=True)
