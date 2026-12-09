"""Export only the two ankle-gasket meshes and the production rig for a safe runtime repair."""
import bpy
import json
import os
import struct

ROOT = "/home/kali/Nerdlyy"
SOURCE = os.path.join(ROOT, "assets/3d/characters/teacher/all/v2/teacher_v2.blend")
OUTPUT = "/tmp/nova-ankle-scene-only.glb"
SCENE_NAME = "Scene"
RIG_NAME = "NOVA_Rig"
GASKETS = (
    "NOVA_minimal_shoe_ankle_gasket_L",
    "NOVA_minimal_shoe_ankle_gasket_R",
)


def read_glb_json(path):
    with open(path, "rb") as handle:
        raw = handle.read()
    if len(raw) < 20 or raw[:4] != b"glTF" or struct.unpack_from("<I", raw, 4)[0] != 2:
        raise RuntimeError("Blender did not produce a valid GLB 2.0 file.")
    length, kind = struct.unpack_from("<II", raw, 12)
    if kind != 0x4E4F534A:
        raise RuntimeError("The ankle repair export is missing its JSON chunk.")
    return json.loads(raw[20:20 + length].decode("utf-8").rstrip("\x00 \t\r\n"))


def main():
    bpy.ops.wm.open_mainfile(filepath=SOURCE)
    scene = bpy.data.scenes.get(SCENE_NAME)
    rig = bpy.data.objects.get(RIG_NAME)
    if scene is None or rig is None or rig.type != "ARMATURE":
        raise RuntimeError("The production scene or NOVA_Rig is missing.")

    if bpy.context.window is not None:
        bpy.context.window.scene = scene

    objects = [bpy.data.objects.get(name) for name in GASKETS]
    for name, obj in zip(GASKETS, objects):
        if obj is None or obj.type != "MESH":
            raise RuntimeError("Required ankle gasket is missing: " + name)
        if not any(
            modifier.type == "ARMATURE" and modifier.object == rig
            for modifier in obj.modifiers
        ):
            raise RuntimeError(name + " is not driven by NOVA_Rig.")
        for group in (("NOVA_foot_L", "NOVA_shin_L") if name.endswith("_L")
                      else ("NOVA_foot_R", "NOVA_shin_R")):
            if obj.vertex_groups.get(group) is None:
                raise RuntimeError(name + " is missing its expected group " + group + ".")

    bpy.ops.object.select_all(action="DESELECT")
    for obj in [*objects, rig]:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig

    result = bpy.ops.export_scene.gltf(
        filepath=OUTPUT,
        export_format="GLB",
        use_selection=True,
        use_active_scene=True,
        export_animations=False,
        export_skins=True,
        export_morph=False,
        export_apply=False,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_cameras=False,
        export_lights=False,
        export_extras=True,
    )
    if "FINISHED" not in result or not os.path.isfile(OUTPUT) or os.path.getsize(OUTPUT) < 1024:
        raise RuntimeError("Blender did not finish the ankle repair export.")

    gltf = read_glb_json(OUTPUT)
    if len(gltf.get("skins", [])) != 1 or len(gltf["skins"][0].get("joints", [])) != 60:
        raise RuntimeError("The ankle repair export does not contain the expected 60-joint skin.")
    for name in GASKETS:
        node_matches = [
            node for node in gltf.get("nodes", [])
            if node.get("name") == name and isinstance(node.get("mesh"), int)
        ]
        if len(node_matches) != 1 or node_matches[0].get("skin") != 0:
            raise RuntimeError(name + " did not export as a skinned node.")
        primitives = gltf["meshes"][node_matches[0]["mesh"]].get("primitives", [])
        if not primitives or any(
            "JOINTS_0" not in primitive.get("attributes", {})
            or "WEIGHTS_0" not in primitive.get("attributes", {})
            for primitive in primitives
        ):
            raise RuntimeError(name + " exported without complete skin attributes.")

    print("[NOVA_ANKLE_EXPORT] production_scene=" + gltf["scenes"][gltf.get("scene", 0)].get("name", ""))
    print("[NOVA_ANKLE_EXPORT] joints=60 gaskets=2 output=" + OUTPUT)
    print("[NOVA_ANKLE_EXPORT] right_gasket_skin_attributes=verified")


if __name__ == "__main__":
    main()
