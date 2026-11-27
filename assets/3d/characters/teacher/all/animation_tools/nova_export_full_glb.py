"""Export Teacher's complete production character and all named actions to GLB.

Run with Blender 5.2.3:
  blender -b teacher.blend --python nova_export_full_glb.py

The script applies only non-armature modifiers in this disposable export
process, preserving the production .blend and its shape keys.
"""
import bpy
import json
import os
import struct
import sys
import traceback

ROOT = '/home/kali/Nerdlyy/assets/3d/characters/teacher/all'
SOURCE = os.path.join(ROOT, 'teacher.blend')
TEMP = os.path.join(ROOT, 'nova_character_full_animated.building.glb')
FINAL = os.path.join(ROOT, 'nova_character_full_animated.glb')
LOG = '/tmp/nova_character_full_animated_export.log'


def log(msg):
    print('[NOVA_GLTF]', msg, flush=True)


def read_glb_json(path):
    with open(path, 'rb') as f:
        header = f.read(12)
        if len(header) != 12:
            raise RuntimeError('GLB header is incomplete')
        magic, version, total_length = struct.unpack('<4sII', header)
        if magic != b'glTF' or version != 2:
            raise RuntimeError(f'Invalid GLB header: {magic!r}, version={version}')
        chunk_length, chunk_type = struct.unpack('<II', f.read(8))
        if chunk_type != 0x4E4F534A:
            raise RuntimeError('First GLB chunk is not JSON')
        doc = json.loads(f.read(chunk_length).decode('utf-8').rstrip('\x00 \t\r\n'))
        return doc, total_length


def normalize_animation_names(path):
    """Give body and morph clips distinct, stable names in the GLB."""
    with open(path, 'rb') as f:
        raw = f.read()
    magic, version, total_length = struct.unpack_from('<4sII', raw, 0)
    json_length, json_type = struct.unpack_from('<II', raw, 12)
    if magic != b'glTF' or version != 2 or json_type != 0x4E4F534A:
        raise RuntimeError('Cannot normalize an invalid GLB container')
    json_start = 20
    doc = json.loads(raw[json_start:json_start + json_length].decode('utf-8').rstrip('\x00 \t\r\n'))
    grouped = {}
    for animation in doc.get('animations', []):
        grouped.setdefault(animation.get('name', 'Animation'), []).append(animation)
    for base, group in grouped.items():
        if len(group) < 2:
            continue
        used = set()
        for animation in group:
            is_face = any(ch.get('target', {}).get('path') == 'weights'
                          for ch in animation.get('channels', []))
            stem = base + ('_Face' if is_face else '')
            name = stem
            suffix = 2
            while name in used:
                name = f'{stem}_{suffix}'
                suffix += 1
            animation['name'] = name
            used.add(name)

    new_json = json.dumps(doc, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    new_json += b' ' * ((-len(new_json)) % 4)
    remainder = raw[json_start + json_length:]
    new_length = 12 + 8 + len(new_json) + len(remainder)
    normalized = (struct.pack('<4sII', b'glTF', 2, new_length)
                  + struct.pack('<II', len(new_json), 0x4E4F534A)
                  + new_json + remainder)
    temporary = path + '.normalized'
    with open(temporary, 'wb') as f:
        f.write(normalized)
        f.flush()
        os.fsync(f.fileno())
    os.replace(temporary, path)
    return doc


def main():
    os.environ['BLENDER_USER_CONFIG'] = '/tmp/nova_blender_config'
    bpy.ops.preferences.addon_enable(module='io_scene_gltf2')
    bpy.ops.wm.open_mainfile(filepath=SOURCE)
    scene = bpy.data.scenes.get('Scene')
    if scene is None:
        raise RuntimeError('Production scene is missing')
    if bpy.context.window is not None and bpy.context.scene != scene:
        bpy.context.window.scene = scene

    rig = bpy.data.objects.get('NOVA_Rig')
    if rig is None or rig.type != 'ARMATURE':
        raise RuntimeError('NOVA_Rig armature is missing')
    face = bpy.data.objects.get('NOVA_face_graphics')
    if face is None or face.type != 'MESH' or face.data.shape_keys is None:
        raise RuntimeError('Facial morph mesh or shape keys are missing')

    actions = sorted(bpy.data.actions, key=lambda a: a.name)
    expected_names = [a.name for a in actions]
    if len(expected_names) != 153:
        raise RuntimeError(f'Expected latest production file with 153 actions, got {len(expected_names)}')
    face_only_names = [
        'NOVA_Face_Teacher_Definition', 'NOVA_Face_Teacher_Concept',
        'NOVA_Face_Teacher_Example', 'NOVA_Face_Teacher_Contrast',
        'NOVA_Face_Teacher_Story', 'NOVA_Face_Teacher_Slow_Emphasis',
        'NOVA_Face_Teacher_Quick_Emphasis', 'NOVA_Face_Teacher_Transition',
        'NOVA_Face_Teacher_Recap', 'NOVA_Face_Teacher_Instruction',
    ]
    missing_face_actions = [n for n in face_only_names if bpy.data.actions.get(n) is None]
    if missing_face_actions:
        raise RuntimeError('Latest production file lacks facial animation actions: ' + str(missing_face_actions))
    shape_keys = face.data.shape_keys
    tracks = (shape_keys.animation_data.nla_tracks
              if shape_keys.animation_data else [])
    linked_face_actions = {strip.action.name for track in tracks for strip in track.strips
                           if strip.action and not strip.mute}
    missing_linked = [n for n in face_only_names if n not in linked_face_actions]
    if missing_linked:
        raise RuntimeError('Latest production file lacks linked face animation strips: ' + str(missing_linked))

    hero = [o for o in bpy.data.objects
            if o.type == 'MESH'
            and o.name.startswith('NOVA_')
            and o.name != 'NOVA_studio_floor'
            and 'LOD' not in o.name]
    # 71 hero meshes after removing the two orange elbow accent discs (2026-11-23)
    if len(hero) != 71:
        raise RuntimeError(f'Expected 71 hero meshes, got {len(hero)}')
    if any(not o.data.uv_layers for o in hero):
        raise RuntimeError('One or more hero meshes are missing UVs')

    # Apply bevel/subdivision/normal modifiers while leaving every armature
    # modifier intact. Keep the facial mesh's modifiers in the source stack:
    # applying its topology-changing bevel would discard the 26 morph targets.
    applied = 0
    kept_for_morphs = []
    if bpy.context.object and bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    for obj in hero:
        non_armature = [m for m in obj.modifiers if m.type != 'ARMATURE']
        if not non_armature:
            continue
        if obj.data.shape_keys is not None:
            kept_for_morphs.append(obj.name)
            continue
        armature_state = [(m, m.show_viewport, m.show_render)
                          for m in obj.modifiers if m.type == 'ARMATURE']
        for m, _, _ in armature_state:
            m.show_viewport = False
            m.show_render = False
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        for modifier in list(obj.modifiers):
            if modifier.type == 'ARMATURE':
                continue
            name = modifier.name
            bpy.ops.object.modifier_apply(modifier=name)
            applied += 1
        for m, show_viewport, show_render in armature_state:
            m.show_viewport = show_viewport
            m.show_render = show_render
    if kept_for_morphs:
        log('Preserving shape-key mesh modifiers to keep facial morph topology: '
            + ','.join(kept_for_morphs))
    log(f'Applied {applied} non-armature modifiers in the export process; production file remains unchanged')

    # Export only the complete hero and skeleton, excluding floor and legacy LODs.
    bpy.ops.object.select_all(action='DESELECT')
    for obj in hero + [rig]:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    scene.frame_set(1)

    if os.path.exists(TEMP):
        os.remove(TEMP)
    result = bpy.ops.export_scene.gltf(
        filepath=TEMP,
        export_format='GLB',
        use_selection=True,
        export_animations=True,
        export_animation_mode='ACTIONS',
        export_action_filter=False,
        export_nla_strips=False,
        export_bake_animation=True,
        export_anim_single_armature=True,
        export_frame_range=False,
        export_frame_step=1,
        export_current_frame=False,
        export_skins=True,
        export_morph=True,
        export_morph_animation=True,
        export_apply=False,
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_cameras=False,
        export_lights=False,
        export_extras=True,
        export_merge_animation='NONE',
        export_optimize_animation_size=False,
    )
    if 'FINISHED' not in result or not os.path.isfile(TEMP) or os.path.getsize(TEMP) < 1024:
        raise RuntimeError(f'GLB exporter did not finish: {result}')

    doc = normalize_animation_names(TEMP)
    doc, header_length = read_glb_json(TEMP)
    animations = doc.get('animations', [])
    names = [a.get('name', '') for a in animations]
    missing = [n for n in expected_names if n not in names]
    if missing:
        raise RuntimeError(f'GLB is missing {len(missing)} named actions: {missing[:20]}')
    if not doc.get('skins'):
        raise RuntimeError('Exported GLB has no skin')
    if not doc.get('meshes'):
        raise RuntimeError('Exported GLB has no meshes')
    morph_target_count = sum(len(p.get('targets', []))
                             for mesh in doc.get('meshes', [])
                             for p in mesh.get('primitives', []))
    weight_animations = [a.get('name', '') for a in animations
                         if any(ch.get('target', {}).get('path') == 'weights'
                                for ch in a.get('channels', []))]
    face_variants_without_weights = [n for n in face_only_names if n not in weight_animations]
    if morph_target_count < 25:
        raise RuntimeError(f'Expected facial morph targets; found {morph_target_count}')
    if face_variants_without_weights:
        raise RuntimeError('Face clips lack morph-weight animation: ' + str(face_variants_without_weights))
    if len(names) != len(set(names)):
        raise RuntimeError('GLB animation names are not unique after normalization')
    if header_length != os.path.getsize(TEMP):
        raise RuntimeError('GLB header length does not match file size')

    os.replace(TEMP, FINAL)
    log(f'GLB_VALIDATED path={FINAL}')
    log(f'animations={len(animations)} expected_actions={len(expected_names)} named_actions={len(expected_names)-len(missing)}')
    log(f'skins={len(doc.get("skins", []))} meshes={len(doc.get("meshes", []))} morph_targets={morph_target_count} weight_animations={len(weight_animations)}')
    log(f'bytes={os.path.getsize(FINAL)}')


try:
    main()
except Exception as exc:
    log('EXPORT_FAILED ' + repr(exc))
    traceback.print_exc()
    sys.exit(1)
