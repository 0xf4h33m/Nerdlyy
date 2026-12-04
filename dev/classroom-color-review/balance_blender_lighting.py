import bpy,os
p='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
bpy.ops.wm.open_mainfile(filepath=p)
s=bpy.context.scene
# Remove only the four area sources introduced by this texture pass; retain the
# original ten authored classroom/board/Teacher lights.
for name in ['LIGHT_STUDIO_KEY','LIGHT_STUDIO_FILL','LIGHT_STUDIO_TOP','LIGHT_STUDIO_RIM']:
 o=bpy.data.objects.get(name)
 if o and o.type=='LIGHT':
  data=o.data
  bpy.data.objects.remove(o,do_unlink=True)
  if data.users==0: bpy.data.lights.remove(data)
# Rebalance the original light rig: keep the room bright but create clearer
# directional key/fill contrast so procedural relief and surface grain read.
energies={
 'LIGHT_BOARD_WASH':142,
 'LIGHT_CEILING_BOUNCE':185,
 'LIGHT_ENTRY_FILL':112,
 'LIGHT_NOVA_FILL':112,
 'LIGHT_NOVA_KEY':330,
 'LIGHT_NOVA_RIM':178,
 'LIGHT_ROOM_CEILING_A':500,
 'LIGHT_ROOM_CEILING_B':310,
 'LIGHT_TABLE_DOWN':112,
 'LIGHT_WAVE_WALL_WASH':58,
}
for name,energy in energies.items():
 o=bpy.data.objects.get(name)
 if o and o.type=='LIGHT': o.data.energy=energy
world=s.world
if world and world.node_tree:
 for n in world.node_tree.nodes:
  if n.type=='BACKGROUND': n.inputs['Strength'].default_value=0.17
# Save final scene state while preserving 64-sample native render configuration.
s.render.engine='BLENDER_EEVEE';s.eevee.use_raytracing=True;s.eevee.taa_render_samples=64
s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100
s.camera=bpy.data.objects.get('CAM_HERO') or s.camera
s['nerdlyy_texture_lighting_pass']='Balanced original ten-light rig + packed neutral softbox HDR'
bpy.ops.wm.save_as_mainfile(filepath=p)
print('LIGHT_BALANCE_SAVED',p,os.path.getsize(p),flush=True)
print('REMAINING_LIGHTS',[(o.name,round(o.data.energy,1)) for o in bpy.data.objects if o.type=='LIGHT'],flush=True)
print('WORLD_STRENGTH',[n.inputs['Strength'].default_value for n in world.node_tree.nodes if n.type=='BACKGROUND'],flush=True)
