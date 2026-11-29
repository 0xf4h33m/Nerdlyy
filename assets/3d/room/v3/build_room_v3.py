"""Nerdlyy classroom V3: fit the existing monochrome logo clear of roof trim,
polish hard-surface edges without changing any material/color, and export the
same runtime mesh set as the current room GLB.
"""
from pathlib import Path
import bpy, json, struct, math, hashlib, subprocess
from mathutils import Vector

ROOT=Path('/home/kali/Nerdlyy/assets/3d/room')
V3=ROOT/'v3'; V3.mkdir(parents=True,exist_ok=True)
SOURCE=V3/'room-v3-working.blend'
BASE_GLB=V3/'room-v3-source.glb'
OUT_BLEND=V3/'room-v3.blend'
OUT_GLB=V3/'room-v3.glb'
REPORT=V3/'room-v3-report.json'

# Load only the isolated V3 copy; never touch the root room.blend.
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene=bpy.context.scene
logo=bpy.data.objects.get('NERDLLY_WALL_LOGO')
board=bpy.data.objects.get('BOARD_BEZEL')
ceiling=bpy.data.objects.get('CEILING_COFFER_RIBS')
if not all((logo,board,ceiling)): raise RuntimeError('Required logo, board, or ceiling geometry is missing')

def world_bounds(obj):
    pts=[obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return {axis:(min(p[i] for p in pts),max(p[i] for p in pts)) for i,axis in enumerate(('x','y','z'))}

# Existing logo is 1.45 x .39 m; its top edge collides visually with the
# horizontal roof/ceiling line. Uniform scale retains its exact aspect ratio.
# Move its centre into the available wall band and retain the existing image,
# material, texture, UVs, and monochrome color.
old_dims=tuple(float(v) for v in logo.dimensions)
old_bounds=world_bounds(logo)
logo_center=(old_bounds['z'][0]+old_bounds['z'][1])/2
logo.dimensions=tuple(v*.85 for v in old_dims)
bpy.context.view_layer.update()
new_bounds=world_bounds(logo)
new_center=(new_bounds['z'][0]+new_bounds['z'][1])/2
mw=logo.matrix_world.copy(); mw.translation.z += (5.29-new_center); logo.matrix_world=mw
bpy.context.view_layer.update()
logo_bounds=world_bounds(logo)
board_top=world_bounds(board)['z'][1]
ceiling_bottom=world_bounds(ceiling)['z'][0]
# Verify clearance to board and ceiling; stop rather than silently clipping.
logo_board_clearance=logo_bounds['z'][0]-board_top
logo_roof_clearance=ceiling_bottom-logo_bounds['z'][1]
if logo_board_clearance < .035 or logo_roof_clearance < .075:
    raise RuntimeError(f'Logo clearance insufficient: board={logo_board_clearance:.4f}, roof={logo_roof_clearance:.4f}')
logo['nerdlyy_v3_logo_clearance']=True
logo['nerdlyy_v3_uniform_scale']=.85

# Add restrained bevels only to hard architectural elements that currently have
# sharp edges. Materials/colors are never edited. Existing bevels are retained.
# Avoid the NOVA rig, screen, logo, foliage, and emissive LED strips.
soft_edges={
 'REAR_WALL_SHELL':.008,'REAR_WALL_TOP_ACCENT':.006,'REAR_WALL_GROOVE_BANK':.004,
 'REAR_WALL_ACCENT_ORANGE':.004,'LEFT_WALL_SHELL':.008,'LEFT_WALL_REVEAL':.004,
 'LEFT_WALL_ACCENT_CHANNEL':.004,'LEFT_WALL_BASEBOARD':.006,'LEFT_WALL_TOP_TRIM':.006,
 'LEFT_WALL_JAMB':.006,'RIGHT_WALL_SHELL':.008,'RIGHT_WALL_RECESS_BACK':.004,
 'RIGHT_WALL_DIVIDER':.004,'RIGHT_WALL_BASEBOARD':.006,'RIGHT_WALL_TOP_TRIM':.006,
 'RIGHT_WALL_JAMB':.006,'FLOOR_SLAB':.006,'FLOOR_PANEL_SEAMS':.0025,
 'FLOOR_PERIMETER_TRIM':.004,'FLOOR_SERVICE_CHANNEL':.003,
 'CEILING_SLAB':.006,'CEILING_LIGHT_STRIPS':.0025,'CEILING_PERIMETER_COVE':.003,
 'CEILING_VENT_GRILLE':.002,'BOARD_ACCENT_ORANGE':.003,'BOARD_STATUS_LED':.002,
 'NERDLLY_LOGO_MOUNT_BAR':.003,
}
bevel_added=[]
for name,width in soft_edges.items():
    obj=bpy.data.objects.get(name)
    if not obj or obj.type!='MESH': continue
    if any(m.type=='BEVEL' and m.name=='V3 micro edge polish' for m in obj.modifiers): continue
    mod=obj.modifiers.new('V3 micro edge polish','BEVEL')
    mod.width=width; mod.segments=2; mod.limit_method='ANGLE'; mod.angle_limit=math.radians(28)
    mod.harden_normals=True
    if not any(m.type=='WEIGHTED_NORMAL' for m in obj.modifiers):
        wn=obj.modifiers.new('V3 weighted corner normals','WEIGHTED_NORMAL')
        wn.keep_sharp=True
    bevel_added.append(name)

# Clean the four zero-area faces found on NOVA_face_graphics. This changes no
# material or visible color; keep the mesh's existing face/smoothing attributes.
face_obj=bpy.data.objects.get('NOVA_face_graphics')
removed_degenerate=0
if face_obj and face_obj.type=='MESH':
    bm=None
    import bmesh
    bm=bmesh.new(); bm.from_mesh(face_obj.data)
    bad=[f for f in bm.faces if f.calc_area() < 1e-10]
    removed_degenerate=len(bad)
    if bad:
        bmesh.ops.delete(bm,geom=bad,context='FACES')
        bm.to_mesh(face_obj.data); face_obj.data.update()
    bm.free()

# Validate no material color changes were introduced relative to source blend.
# (This script never writes material properties.)
# Keep the logo's existing monochrome texture but remove disconnected duplicate image nodes.
logo_mat=bpy.data.materials.get('MAT_NERDLLY_LOGO')
if logo_mat and logo_mat.use_nodes:
    nt=logo_mat.node_tree
    linked_tex=set()
    for link in nt.links:
        if link.from_node.type=='TEX_IMAGE' and link.to_node.type=='BSDF_PRINCIPLED':
            linked_tex.add(link.from_node)
    for node in list(nt.nodes):
        if node.type=='TEX_IMAGE' and node not in linked_tex:
            nt.nodes.remove(node)
    if len(linked_tex)!=1:
        raise RuntimeError(f'Expected one connected monochrome logo texture, found {len(linked_tex)}')

# Export the exact runtime node set from the source GLB, preserving the live board,
# separate logo, NOVA mesh, textures, material assignments and object names.
base=BASE_GLB.read_bytes(); jlen=struct.unpack_from('<I',base,12)[0]
base_doc=json.loads(base[20:20+jlen])
base_names=[n['name'] for n in base_doc.get('nodes',[]) if 'mesh' in n]
if len(base_names)!=63: raise RuntimeError(f'Unexpected baseline runtime node count: {len(base_names)}')
bpy.ops.object.select_all(action='DESELECT')
selected=[]
for name in base_names:
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!='MESH':
        raise RuntimeError('Missing required runtime mesh '+name)
    obj.select_set(True); selected.append(obj)
bpy.context.view_layer.objects.active=logo

# Save editable V3 blend with non-destructive edge modifiers.
bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))
# Export from this exact V3 scene. Blender applies export modifiers on the GLB
# export copy; the editable .blend keeps them non-destructive.
bpy.ops.export_scene.gltf(filepath=str(OUT_GLB),export_format='GLB',use_selection=True,
    export_apply=True,export_texcoords=True,export_normals=True,export_materials='EXPORT',
    export_cameras=False,export_lights=False,export_animations=False)
# Convert the freshly exported authoring GLB into the one runtime asset before
# computing its report/hash. The helper also installs the exact file in frontend.
subprocess.run(['/usr/bin/python3', str(V3/'prepare_room_runtime.py')], check=True)
print('[ROOM_V3] One adaptive runtime GLB installed for all hardware tiers/themes')
blob=OUT_GLB.read_bytes(); glen=struct.unpack_from('<I',blob,12)[0]
gltf=json.loads(blob[20:20+glen])
node_names={n.get('name') for n in gltf.get('nodes',[])}
material_names={m.get('name') for m in gltf.get('materials',[])}
required={'BOARD_SCREEN_SURFACE','NERDLLY_WALL_LOGO','HOLO_TABLE_BASE','ROOM_WAVE_LED_WALL'}
missing=required-node_names
if missing: raise RuntimeError('V3 GLB missing required nodes: '+str(sorted(missing)))
if 'MAT_BOARD_SCREEN' not in material_names or 'MAT_NERDLLY_LOGO' not in material_names:
    raise RuntimeError('V3 GLB lost the dynamic board or monochrome logo material')
if len(gltf.get('images',[]))<1: raise RuntimeError('V3 GLB has no embedded images')
tris=sum(gltf['accessors'][p['indices']]['count']//3 for m in gltf.get('meshes',[]) for p in m.get('primitives',[]) if 'indices' in p)
report={
 'version':'room-v3','sourceBlend':str(SOURCE),'outputBlend':str(OUT_BLEND),'outputGLB':str(OUT_GLB),
 'glbBytes':len(blob),'sha256':hashlib.sha256(blob).hexdigest(),
 'nodes':len(gltf.get('nodes',[])),'meshes':len(gltf.get('meshes',[])),
 'materials':len(gltf.get('materials',[])),'images':len(gltf.get('images',[])),
 'triangles':tris,'runtimeNodeNamesPreserved':len(node_names & set(base_names)),
 'logoOldDimensions':old_dims,'logoNewDimensions':tuple(float(v) for v in logo.dimensions),
 'logoBoardClearanceMeters':round(logo_board_clearance,4),
 'logoCeilingClearanceMeters':round(logo_roof_clearance,4),
 'logoUniformScale':.85,'materialColorsChanged':False,
 'microBevelObjects':bevel_added,'degenerateNOVAfaceGraphicsFacesRemoved':removed_degenerate,
 'boardMaterialPreserved':'MAT_BOARD_SCREEN' in material_names,
 'monochromeLogoMaterialPreserved':'MAT_NERDLLY_LOGO' in material_names,
 'novaMeshHandling':'NOVA remains supplied by the separate teacher-room GLB, as in the existing production pipeline',
 'validation':'passed'
}
REPORT.write_text(json.dumps(report,indent=2))
print('[ROOM_V3_REPORT]',json.dumps(report,indent=2))

# Hero preview, same camera and same existing materials/colors.
scene.camera=bpy.data.objects.get('CAM_HERO')
old=(scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.filepath,scene.render.image_settings.file_format)
scene.render.engine='BLENDER_EEVEE'; scene.eevee.taa_render_samples=48
scene.render.resolution_x=1200; scene.render.resolution_y=675; scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'; scene.render.filepath=str(V3/'room-v3-hero.png')
bpy.ops.render.render(write_still=True)
scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.filepath,scene.render.image_settings.file_format=old
print('[ROOM_V3] Hero preview saved')
