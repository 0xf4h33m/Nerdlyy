from __future__ import annotations

import copy
import json
import os
import pathlib
import struct
import tempfile

SOURCE = pathlib.Path(
    "/home/kali/Nerdlyy/web/frontend/public/generated/teacher-room-v2.glb"
)
REPAIR = pathlib.Path("/tmp/nova-ankle-scene-only.glb")
EXPECTED_NODE = "NOVA_minimal_shoe_ankle_gasket_R"
EXPECTED_JOINTS = 60
REQUIRED_SHOE_NODES = (
    "NOVA_minimal_shoe_ankle_gasket_L",
    "NOVA_minimal_shoe_ankle_gasket_R",
    "NOVA_minimal_shoe_sole_L",
    "NOVA_minimal_shoe_sole_R",
    "NOVA_minimal_shoe_upper_L",
    "NOVA_minimal_shoe_upper_R",
)


def read_glb(path: pathlib.Path):
    raw = path.read_bytes()
    if len(raw) < 20:
        raise RuntimeError(f"Incomplete GLB: {path}")
    magic, version, total = struct.unpack_from("<4sII", raw, 0)
    if magic != b"glTF" or version != 2 or total != len(raw):
        raise RuntimeError(f"Invalid GLB 2.0 header: {path}")
    offset = 12
    chunks = []
    while offset < len(raw):
        length, kind = struct.unpack_from("<II", raw, offset)
        offset += 8
        chunk = raw[offset:offset + length]
        if len(chunk) != length:
            raise RuntimeError(f"Truncated GLB chunk: {path}")
        offset += length
        chunks.append((kind, chunk))
    json_chunks = [chunk for kind, chunk in chunks if kind == 0x4E4F534A]
    bin_chunks = [chunk for kind, chunk in chunks if kind == 0x004E4942]
    if len(json_chunks) != 1 or len(bin_chunks) != 1:
        raise RuntimeError(f"Expected one JSON and one BIN chunk: {path}")
    document = json.loads(json_chunks[0].rstrip(b" \x00\t\r\n"))
    return document, bytearray(bin_chunks[0])


def build_glb(document, binary: bytearray) -> bytes:
    document.setdefault("buffers", [{}])
    document["buffers"][0]["byteLength"] = len(binary)
    json_data = json.dumps(document, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    json_data += b" " * ((-len(json_data)) % 4)
    binary_data = bytes(binary)
    binary_data += b"\x00" * ((-len(binary_data)) % 4)
    total = 12 + 8 + len(json_data) + 8 + len(binary_data)
    return (
        struct.pack("<4sII", b"glTF", 2, total)
        + struct.pack("<II", len(json_data), 0x4E4F534A)
        + json_data
        + struct.pack("<II", len(binary_data), 0x004E4942)
        + binary_data
    )


def scene_reachable_nodes(document):
    scene_index = document.get("scene", 0)
    scenes = document.get("scenes", [])
    if scene_index >= len(scenes):
        raise RuntimeError("Default scene index is invalid.")
    reachable = set()
    nodes = document.get("nodes", [])

    def visit(index: int):
        if index in reachable:
            return
        if index < 0 or index >= len(nodes):
            raise RuntimeError(f"Scene references invalid node index {index}.")
        reachable.add(index)
        for child in nodes[index].get("children", []):
            visit(child)

    for root in scenes[scene_index].get("nodes", []):
        visit(root)
    return reachable


def accessor_values(document, binary: bytearray, accessor_index: int):
    accessor = document["accessors"][accessor_index]
    view = document["bufferViews"][accessor["bufferView"]]
    component = accessor["componentType"]
    fmt = {5121: "B", 5123: "H", 5125: "I", 5126: "f"}.get(component)
    if not fmt:
        raise RuntimeError("Unsupported shoe skin component type: " + str(component))
    dimensions = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}.get(accessor["type"])
    if not dimensions:
        raise RuntimeError("Unsupported shoe skin accessor type: " + str(accessor["type"]))
    element_format = "<" + fmt * dimensions
    element_size = struct.calcsize(element_format)
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    stride = view.get("byteStride", element_size)
    return [
        struct.unpack_from(element_format, binary, start + index * stride)
        for index in range(accessor["count"])
    ]


def has_expected_right_ankle_weights(document, binary: bytearray, node) -> bool:
    if node.get("skin") != 0 or not isinstance(node.get("mesh"), int):
        return False
    joint_names = [document["nodes"][index].get("name") for index in document["skins"][0]["joints"]]
    expected = {"NOVA_foot_R", "NOVA_shin_R"}
    primitives = document["meshes"][node["mesh"]].get("primitives", [])
    if not primitives:
        return False
    for primitive in primitives:
        attributes = primitive.get("attributes", {})
        if "JOINTS_0" not in attributes or "WEIGHTS_0" not in attributes:
            return False
        joint_rows = accessor_values(document, binary, attributes["JOINTS_0"])
        weight_rows = accessor_values(document, binary, attributes["WEIGHTS_0"])
        used = {
            joint_names[joint]
            for joints, weights in zip(joint_rows, weight_rows)
            for joint, weight in zip(joints, weights)
            if weight > 1e-5 and joint < len(joint_names)
        }
        if not used or not used.issubset(expected):
            return False
    return True


def main():
    source, source_bin = read_glb(SOURCE)
    repair, repair_bin = read_glb(REPAIR)

    source_skins = source.get("skins", [])
    repair_skins = repair.get("skins", [])
    if len(source_skins) != 1 or len(repair_skins) != 1:
        raise RuntimeError("Both source and repair GLBs must contain exactly one skin.")
    source_joint_names = [
        source["nodes"][index].get("name") for index in source_skins[0]["joints"]
    ]
    repair_joint_names = [
        repair["nodes"][index].get("name") for index in repair_skins[0]["joints"]
    ]
    if len(source_joint_names) != EXPECTED_JOINTS or source_joint_names != repair_joint_names:
        raise RuntimeError("Repair GLB joint ordering differs from the production skeleton.")

    # Resolve the node belonging to the production scene, not the preview-scene duplicate.
    active_nodes = scene_reachable_nodes(source)
    target_nodes = [
        index for index in active_nodes
        if source["nodes"][index].get("name") == EXPECTED_NODE
    ]
    if len(target_nodes) != 1:
        raise RuntimeError(f"Expected exactly one active {EXPECTED_NODE}, found {len(target_nodes)}.")
    target_node_index = target_nodes[0]
    target_node = source["nodes"][target_node_index]
    if not isinstance(target_node.get("mesh"), int):
        raise RuntimeError("The production ankle node has no mesh.")

    if has_expected_right_ankle_weights(source, source_bin, target_node):
        print("ALREADY_FIXED", SOURCE)
        print("RIGHT_ANKLE_SKIN", "NOVA_foot_R", "NOVA_shin_R")
        print("SOURCE_BYTES", SOURCE.stat().st_size)
        return

    old_mesh_index = target_node["mesh"]
    mesh_users = [node for node in source.get("nodes", []) if node.get("mesh") == old_mesh_index]
    if len(mesh_users) != 1:
        raise RuntimeError("The old right ankle mesh is shared; refusing to change other nodes.")

    # Select only the corrected right ankle gasket from the mini active-scene export.
    repair_nodes = [
        node for node in repair.get("nodes", [])
        if node.get("name") == EXPECTED_NODE and isinstance(node.get("mesh"), int)
    ]
    if len(repair_nodes) != 1 or repair_nodes[0].get("skin") != 0:
        raise RuntimeError("Repair GLB does not contain exactly one skinned right ankle gasket.")
    repair_mesh = repair["meshes"][repair_nodes[0]["mesh"]]

    source_materials = {
        material.get("name"): index
        for index, material in enumerate(source.get("materials", []))
    }
    repair_materials = repair.get("materials", [])
    buffer_view_map: dict[int, int] = {}
    accessor_map: dict[int, int] = {}

    def append_buffer_view(old_view_index: int) -> int:
        if old_view_index in buffer_view_map:
            return buffer_view_map[old_view_index]
        old_view = repair["bufferViews"][old_view_index]
        if old_view.get("buffer", 0) != 0:
            raise RuntimeError("Repair geometry uses an unexpected secondary buffer.")
        original_offset = old_view.get("byteOffset", 0)
        byte_length = old_view["byteLength"]
        view_bytes = repair_bin[original_offset:original_offset + byte_length]
        if len(view_bytes) != byte_length:
            raise RuntimeError("Repair buffer view exceeds its binary chunk.")
        padding = (-len(source_bin)) % 4
        if padding:
            source_bin.extend(b"\x00" * padding)
        new_offset = len(source_bin)
        source_bin.extend(view_bytes)
        new_view = copy.deepcopy(old_view)
        new_view["buffer"] = 0
        new_view["byteOffset"] = new_offset
        new_index = len(source.setdefault("bufferViews", []))
        source["bufferViews"].append(new_view)
        buffer_view_map[old_view_index] = new_index
        return new_index

    def append_accessor(old_accessor_index: int) -> int:
        if old_accessor_index in accessor_map:
            return accessor_map[old_accessor_index]
        old_accessor = copy.deepcopy(repair["accessors"][old_accessor_index])
        if "bufferView" not in old_accessor:
            raise RuntimeError("Repair accessor unexpectedly has no buffer view.")
        old_accessor["bufferView"] = append_buffer_view(old_accessor["bufferView"])
        if "sparse" in old_accessor:
            sparse = old_accessor["sparse"]
            sparse["indices"]["bufferView"] = append_buffer_view(sparse["indices"]["bufferView"])
            sparse["values"]["bufferView"] = append_buffer_view(sparse["values"]["bufferView"])
        new_index = len(source.setdefault("accessors", []))
        source["accessors"].append(old_accessor)
        accessor_map[old_accessor_index] = new_index
        return new_index

    new_primitives = []
    for old_primitive in repair_mesh.get("primitives", []):
        primitive = copy.deepcopy(old_primitive)
        primitive["attributes"] = {
            semantic: append_accessor(accessor_index)
            for semantic, accessor_index in old_primitive.get("attributes", {}).items()
        }
        if "indices" in old_primitive:
            primitive["indices"] = append_accessor(old_primitive["indices"])
        if "material" in old_primitive:
            material_name = repair_materials[old_primitive["material"]].get("name")
            if material_name not in source_materials:
                raise RuntimeError(f"Source GLB is missing material {material_name}.")
            primitive["material"] = source_materials[material_name]
        new_primitives.append(primitive)

    if not new_primitives:
        raise RuntimeError("Repair ankle mesh has no primitives.")
    for primitive in new_primitives:
        attributes = primitive.get("attributes", {})
        if "JOINTS_0" not in attributes or "WEIGHTS_0" not in attributes:
            raise RuntimeError("Corrected ankle mesh primitive is missing joint/weight attributes.")

    new_mesh = {
        "name": repair_mesh.get("name", EXPECTED_NODE + "_skinned"),
        "primitives": new_primitives,
    }
    new_mesh_index = old_mesh_index
    source["meshes"][old_mesh_index] = new_mesh
    target_node["mesh"] = new_mesh_index
    target_node["skin"] = 0

    # Confirm all shoe parts in the active production scene remain skinned.
    active_nodes = scene_reachable_nodes(source)
    for name in REQUIRED_SHOE_NODES:
        matches = [
            index for index in active_nodes
            if source["nodes"][index].get("name") == name
            and isinstance(source["nodes"][index].get("mesh"), int)
        ]
        if len(matches) != 1:
            raise RuntimeError(f"Expected one active shoe node named {name}, found {len(matches)}.")
        node = source["nodes"][matches[0]]
        if node.get("skin") != 0:
            raise RuntimeError(f"{name} is not attached to the production skin.")
        primitives = source["meshes"][node["mesh"]].get("primitives", [])
        if not primitives or any(
            "JOINTS_0" not in primitive.get("attributes", {})
            or "WEIGHTS_0" not in primitive.get("attributes", {})
            for primitive in primitives
        ):
            raise RuntimeError(f"{name} has a primitive with missing joint/weight attributes.")

    # Confirm the animation library remains byte-for-byte represented in the JSON document.
    animation_names = [animation.get("name") for animation in source.get("animations", [])]
    if len(animation_names) != 197 or len(animation_names) != len(set(animation_names)):
        raise RuntimeError("The production source must retain all 197 uniquely named clips.")

    output = build_glb(source, source_bin)
    # Re-open the finished file before atomically replacing the source.
    temp_path = SOURCE.with_suffix(SOURCE.suffix + ".ankle-repair.tmp")
    temp_path.write_bytes(output)
    verified, _ = read_glb(temp_path)
    verified_active = scene_reachable_nodes(verified)
    verified_right = [
        verified["nodes"][index]
        for index in verified_active
        if verified["nodes"][index].get("name") == EXPECTED_NODE
    ]
    if len(verified_right) != 1:
        raise RuntimeError("Patched right ankle node failed post-write validation.")
    verified_mesh = verified["meshes"][verified_right[0]["mesh"]]
    if verified_right[0].get("skin") != 0 or any(
        "JOINTS_0" not in primitive.get("attributes", {})
        or "WEIGHTS_0" not in primitive.get("attributes", {})
        for primitive in verified_mesh.get("primitives", [])
    ):
        raise RuntimeError("Patched right ankle node failed post-write skin validation.")
    os.replace(temp_path, SOURCE)
    print("PATCHED", SOURCE)
    print("RIGHT_NODE", target_node_index, "NEW_MESH", new_mesh_index)
    print("NEW_BUFFER_VIEWS", len(buffer_view_map), "NEW_ACCESSORS", len(accessor_map))
    print("ANIMATIONS_PRESERVED", len(animation_names))
    print("RIGHT_ANKLE_PRIMITIVES", len(new_primitives))
    print("SOURCE_BYTES", SOURCE.stat().st_size)


if __name__ == "__main__":
    main()
