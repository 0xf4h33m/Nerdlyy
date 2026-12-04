import bpy,os
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
bpy.ops.wm.open_mainfile(filepath=p)
s=bpy.context.scene
m=bpy.data.materials['MAT_WALL_WHITE'];nt=m.node_tree;bsdf=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');noise=next(n for n in nt.nodes if n.type=='TEX_NOISE' and n.get('nerdlyy_texture_pass'))
for l in list(nt.links):
 if l.to_node==bsdf and l.to_socket==bsdf.inputs['Base Color']:nt.links.remove(l)
nt.links.new(noise.outputs['Fac'],bsdf.inputs['Base Color'])
s.camera=bpy.data.objects.get('CAM_HERO');s.render.resolution_x=640;s.render.resolution_y=360;s.render.resolution_percentage=100;s.eevee.taa_render_samples=8;s.render.filepath='/home/kali/Nerdlyy/dev/classroom-color-review/procedural-noise-diagnostic.png'
bpy.ops.render.render(write_still=True)
print('NOISE_DIAGNOSTIC_SAVED',s.render.filepath,os.path.getsize(s.render.filepath),flush=True)
