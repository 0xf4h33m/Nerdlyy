"""Bake static Nerdlyy room lighting to one atlas and export five tiered room GLBs.

The live teaching board (MAT_BOARD_SCREEN) and wall logo remain separate so the
board texture can still be replaced by TeachingBoardCanvas and logo alpha stays intact.
All other static architecture is joined into one baked/emissive mesh.
"""
from pathlib import Path
import bpy, json, struct, shutil, math
from mathutils import Vector

ROOT=Path("/home/kali/Nerdlyy/assets/3d/room/v3")
PROJECT=Path("/home/kali/Nerdlyy")
BACKUP=ROOT/"backups"
BAKE_DIR=ROOT/"bakes"
OUT_DIR=ROOT/"generated"
BACKUP.mkdir(parents=True,exist_ok=True)
BAKE_DIR.mkdir(parents=True,exist_ok=True)
OUT_DIR.mkdir(parents=True,exist_ok=True)

# Snapshot current shape-room source/runtime before the baked export.
for src,dst in [
    (ROOT/"room-v3.blend",BACKUP/"room-v3-source-before-bake.blend"),
    (ROOT/"room-v3.glb",BACKUP/"room-v3-source-before-bake.glb"),
    (ROOT/"room-v3-report.json",BACKUP/"room-v3-report.json"),
]:
    if src.exists() and not dst.exists(): shutil.copy2(src,dst)

baseline=(ROOT/"room-v3.glb").read_bytes()
base_json_len=struct.unpack_from("<I",baseline,12)[0]
base_gltf=json.loads(baseline[20:20+base_json_len])
baseline_names=[n["name"] for n in base_gltf.get("nodes",[]) if "mesh" in n]
if not {"BOARD_SCREEN_SURFACE","NERDLLY_WALL_LOGO","ROOM_WAVE_LED_WALL"}.issubset(set(baseline_names)):
    raise RuntimeError("Baseline room GLB is missing the dynamic board, logo, or RGB LED strip mesh.")

scene=bpy.context.scene
if scene.render.engine not in {"BLENDER_EEVEE","CYCLES"}:
    raise RuntimeError("Unexpected render engine "+scene.render.engine)
scene.render.engine="CYCLES"
scene.cycles.device="CPU"
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.render.bake.use_pass_color=True
scene.render.bake.use_pass_direct=True
scene.render.bake.use_pass_indirect=True
scene.render.bake.use_pass_emit=True
scene.render.bake.use_clear=True
scene.render.bake.margin=16
scene.render.bake.margin_type="EXTEND"

# Find runtime source meshes by the last proven room GLB node names.
# Keep the teaching screen and logo independent. Everything else is static.
dynamic_names={"BOARD_SCREEN_SURFACE","NERDLLY_WALL_LOGO","ROOM_WAVE_LED_WALL"}
sources=[]
for name in baseline_names:
    if name in dynamic_names: continue
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!="MESH":
        raise RuntimeError("Missing original runtime mesh from Blender: "+name)
    sources.append(obj)

# All production-detail meshes are already in the current runtime GLB node list,
# so do not append the editable collection a second time.
if len(sources)<59: raise RuntimeError(f"Static room source set is incomplete: found {len(sources)}")
screen=bpy.data.objects["BOARD_SCREEN_SURFACE"]
logo=bpy.data.objects["NERDLLY_WALL_LOGO"]
rgb_strip=bpy.data.objects["ROOM_WAVE_LED_WALL"]
if not any(slot.material and slot.material.name=="MAT_ROOM_RGB_STRIP" for slot in rgb_strip.material_slots):
    raise RuntimeError("RGB strip material MAT_ROOM_RGB_STRIP is missing from the live strip mesh.")

# Duplicate all static sources and make private material copies for baking.
duplicates=[]
material_copies={}
temp_collection=bpy.data.collections.new("TEMP_ROOM_BAKE_EXPORT")
scene.collection.children.link(temp_collection)
for source in sources:
    dup=source.copy()
    dup.data=source.data.copy()
    temp_collection.objects.link(dup)
    dup.matrix_world=source.matrix_world.copy()
    dup.name="BAKE_"+source.name
    # Existing objects already have UVMap; the new details do not. Give every
    # object a primary UV set and reserve a second, shared-atlas UV set.
    if len(dup.data.uv_layers)==0:
        dup.data.uv_layers.new(name="UVMap")
    if dup.data.uv_layers.get("BakeUV") is None:
        dup.data.uv_layers.new(name="BakeUV")
    for slot in dup.material_slots:
        original=slot.material
        if original is None:
            fallback=bpy.data.materials.get("MAT_WALL_WHITE")
            if fallback is None: raise RuntimeError("Fallback material is missing")
            original=fallback
        key=original.as_pointer()
        if key not in material_copies:
            copy=original.copy()
            copy.name="BAKE_SOURCE_"+original.name
            material_copies[key]=copy
        slot.material=material_copies[key]
    # Apply non-destructive architectural bevels only on the temporary export copy.
    bpy.context.view_layer.objects.active=dup
    dup.select_set(True)
    for modifier in list(dup.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    dup.select_set(False)
    duplicates.append(dup)

# Join static room objects into one mesh. Keep the active source transform and
# preserve world-space placement. The board screen + logo stay separate.
bpy.ops.object.select_all(action="DESELECT")
for obj in duplicates: obj.select_set(True)
baked_obj=duplicates[0]
bpy.context.view_layer.objects.active=baked_obj
bpy.ops.object.join()
baked_obj.name="ROOM_STATIC_BAKED"
baked_obj.data.name="ROOM_STATIC_BAKED_MESH"

# Smart unwrap a second UV channel globally across the joined mesh. Existing
# UVMap (TEXCOORD_0) stays untouched for source-material baking.
if baked_obj.data.uv_layers.get("BakeUV") is None:
    baked_obj.data.uv_layers.new(name="BakeUV")
baked_obj.data.uv_layers.active=baked_obj.data.uv_layers.get("BakeUV")
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0.012,
                         area_weight=0.0,correct_aspect=True,scale_to_bounds=True)
bpy.ops.object.mode_set(mode="OBJECT")

# Shared 2K lightmap atlas. Every material's active image node targets this same
# atlas, while BakeUV allocates non-overlapping UV islands across the joined mesh.
ATLAS_SIZE=2048
atlas=bpy.data.images.new("NERDLLY_ROOM_LIGHTMAP_2K",width=ATLAS_SIZE,height=ATLAS_SIZE,
                          alpha=True,float_buffer=False)
atlas.colorspace_settings.name="sRGB"
atlas.alpha_mode="STRAIGHT"
for material in baked_obj.data.materials:
    if not material.use_nodes: material.use_nodes=True
    nodes=material.node_tree.nodes
    for node in nodes:
        if node.type=="TEX_IMAGE" and node.image==atlas:
            nodes.remove(node)
    target=nodes.new("ShaderNodeTexImage")
    target.name="BAKE_TARGET_ROOM_ATLAS"
    target.label="Bake target — shared room atlas"
    target.image=atlas
    target.select=True
    nodes.active=target

bpy.ops.object.select_all(action="DESELECT")
baked_obj.select_set(True)
bpy.context.view_layer.objects.active=baked_obj
print("[ROOM_BAKE] Begin Combined CPU bake:",ATLAS_SIZE,"x",ATLAS_SIZE,
      "samples",scene.cycles.samples,"faces",len(baked_obj.data.polygons))
bpy.ops.object.bake(type="COMBINED")
atlas_path=BAKE_DIR/"room-lightmap-beast-2k.png"
atlas.filepath_raw=str(atlas_path)
atlas.file_format="PNG"
atlas.save()
atlas.pack()
print("[ROOM_BAKE] Saved shared atlas:",atlas_path,atlas_path.stat().st_size,"bytes")

# One baked emissive PBR material. Because static illumination is in this texture,
# browsers no longer need to evaluate the room's full material/light response.
baked_material=bpy.data.materials.new("MAT_ROOM_STATIC_BAKED")
baked_material.use_nodes=True
nodes=baked_material.node_tree.nodes
nodes.clear()
output=nodes.new("ShaderNodeOutputMaterial")
output.location=(520,40)
principled=nodes.new("ShaderNodeBsdfPrincipled")
principled.location=(260,40)
principled.inputs["Base Color"].default_value=(0,0,0,1)
principled.inputs["Metallic"].default_value=0.0
principled.inputs["Roughness"].default_value=1.0
if principled.inputs.get("Emission Strength"):
    principled.inputs["Emission Strength"].default_value=1.0
uv=nodes.new("ShaderNodeUVMap")
uv.uv_map="BakeUV"
uv.location=(-520,40)
texture=nodes.new("ShaderNodeTexImage")
texture.image=atlas
texture.location=(-260,40)
baked_material.node_tree.links.new(uv.outputs["UV"],texture.inputs["Vector"])
if principled.inputs.get("Emission Color"):
    baked_material.node_tree.links.new(texture.outputs["Color"],principled.inputs["Emission Color"])
elif principled.inputs.get("Emission"):
    baked_material.node_tree.links.new(texture.outputs["Color"],principled.inputs["Emission"])
baked_material.node_tree.links.new(principled.outputs["BSDF"],output.inputs["Surface"])
baked_obj.data.materials.clear()
baked_obj.data.materials.append(baked_material)
for poly in baked_obj.data.polygons: poly.material_index=0

# Five runtime profiles share the same full-detail static room mesh and 2K bake.
# No mesh decimation or lightmap downscaling is used: the existing renderer profile
# controls HDR, shadows and render scale while room geometry/lighting stays identical.
tiers=[
    ("beast",2048,1.00),
    ("high",2048,1.00),
    ("medium",2048,1.00),
    ("low",2048,1.00),
    ("cheap",2048,1.00),
]
report={"visualRevision":"Baked room atlas + merged static mesh + five performance LODs",
        "bakeType":"COMBINED (direct + indirect + color + emission)",
        "bakeEngine":"Cycles CPU","bakeSamples":scene.cycles.samples,
        "version":"room-v3 optimized export",
        "lightmap":{"width":ATLAS_SIZE,"height":ATLAS_SIZE,"path":str(atlas_path)},
        "staticSourceObjects":len(sources),"dynamicBoardLogoAndRgbStripSeparate":True,
        "dynamicMeshes":["BOARD_SCREEN_SURFACE","NERDLLY_WALL_LOGO","ROOM_WAVE_LED_WALL"],
        "rgbStrip":{"material":"MAT_ROOM_RGB_STRIP","runtimeColorCycle":True,"runtimeLights":0},
        "mergedStaticBaseTriangles":sum(len(p.vertices)-2 for p in baked_obj.data.polygons),
        "realTimeLightObjectsInEditableScene":sum(1 for o in scene.objects if o.type=="LIGHT"),
        "tiers":[]}

def triangle_count(obj):
    return sum(len(poly.vertices)-2 for poly in obj.data.polygons)

def create_scaled_atlas(size,tier):
    if size != ATLAS_SIZE:
        raise RuntimeError("All performance tiers must retain the full baked atlas resolution.")
    # Each export references the same high-resolution atlas, so no tier silently
    # falls back to a stale packed copy or downsampled lightmap.
    return atlas,atlas_path

def export_tier(tier,size,ratio):
    lightmap,lightmap_file=create_scaled_atlas(size,tier)
    static_copy=baked_obj.copy()
    static_copy.data=baked_obj.data.copy()
    static_copy.name="ROOM_STATIC_"+tier.upper()
    temp_collection.objects.link(static_copy)
    material=baked_material.copy()
    material.name="MAT_ROOM_BAKED_"+tier.upper()
    for node in material.node_tree.nodes:
        if node.type=="TEX_IMAGE" and node.image==atlas:
            node.image=lightmap
    static_copy.data.materials.clear()
    static_copy.data.materials.append(material)
    if ratio<0.999:
        decimate=static_copy.modifiers.new("Conservative silhouette LOD","DECIMATE")
        decimate.decimate_type="COLLAPSE"
        decimate.ratio=ratio
        try: decimate.delimit={"UV"}
        except Exception: pass
        bpy.context.view_layer.objects.active=static_copy
        bpy.ops.object.modifier_apply(modifier=decimate.name)
    triangles=triangle_count(static_copy)
    bpy.ops.object.select_all(action="DESELECT")
    static_copy.select_set(True)
    screen.select_set(True)
    logo.select_set(True)
    rgb_strip.select_set(True)
    bpy.context.view_layer.objects.active=static_copy
    out=OUT_DIR/f"room-{tier}.glb"
    bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",use_selection=True,
        export_apply=True,export_texcoords=True,export_normals=True,export_materials="EXPORT",
        export_cameras=False,export_lights=False,export_animations=False)
    blob=out.read_bytes()
    json_len=struct.unpack_from("<I",blob,12)[0]
    gltf=json.loads(blob[20:20+json_len])
    names={node.get("name") for node in gltf.get("nodes",[])}
    materials={m.get("name") for m in gltf.get("materials",[])}
    if "BOARD_SCREEN_SURFACE" not in names or "MAT_BOARD_SCREEN" not in materials:
        raise RuntimeError(tier+" export lost the live teaching board material")
    if "NERDLLY_WALL_LOGO" not in names:
        raise RuntimeError(tier+" export lost the wall logo")
    if "ROOM_WAVE_LED_WALL" not in names or "MAT_ROOM_RGB_STRIP" not in materials:
        raise RuntimeError(tier+" export lost the independently addressable RGB strip")
    # All static room geometry must now be one mesh/node and one material primitive.
    static_nodes=[node for node in gltf.get("nodes",[]) if node.get("name","").startswith("ROOM_STATIC_")]
    if len(static_nodes)!=1:
        raise RuntimeError(tier+" should contain exactly one merged static room mesh")
    mesh=gltf["meshes"][static_nodes[0]["mesh"]]
    if len(mesh.get("primitives",[]))!=1:
        raise RuntimeError(tier+" static mesh should use one baked material/primitive")
    report["tiers"].append({
        "name":tier,"lightmapResolution":size,"decimateRatio":ratio,
        "staticTriangles":triangles,"glbBytes":len(blob),"glbMeshes":len(gltf.get("meshes",[])),
        "glbNodes":len(gltf.get("nodes",[])),
        "glbPrimitives":sum(len(m.get("primitives",[])) for m in gltf.get("meshes",[])),
        "glbMaterials":len(gltf.get("materials",[])),
        "glbImages":len(gltf.get("images",[])),
        "boardMaterialPreserved":True,"logoPreserved":True,"rgbStripPreserved":True,
        "rgbStripMaterial":"MAT_ROOM_RGB_STRIP",
        "staticRoomPrimitives":len(mesh.get("primitives",[]))})
    print("[ROOM_LOD]",tier,"triangles",triangles,"size",size,"glb",len(blob),"bytes")
    bpy.ops.object.select_all(action="DESELECT")
    bpy.data.objects.remove(static_copy,do_unlink=True)
    bpy.data.materials.remove(material,do_unlink=True)
    # The shared 2K image remains alive for the next performance-tier export.

for tier,size,ratio in tiers:
    export_tier(tier,size,ratio)

# Ensure temporary bake data does not contaminate the user's editable scene.
bpy.ops.object.select_all(action="DESELECT")
for obj in list(temp_collection.objects):
    bpy.data.objects.remove(obj,do_unlink=True)
bpy.data.collections.remove(temp_collection)
# Keep only the packed 2K atlas used for reproducibility; the downsampled images
# are already saved on disk and embedded in each generated GLB.
report["tierFilesDirectory"]=str(OUT_DIR)
report["drawCallIntent"]="4 mesh primitives total: one baked static room, one live screen, one logo, one RGB LED strip"
report["runtimeLightsExported"]=0
(ROOT/"room-v3-lod-report.json").write_text(json.dumps(report,indent=2))
print("[ROOM_BAKE_COMPLETE]",json.dumps(report,indent=2))
