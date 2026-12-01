"""Generate biomechanically grounded human & teacher motion library (v2) for Teacher.

Run headless with Blender 5.2.3:
  /home/kali/apps/blender-5.2.3-linux-x64/blender -b \
    /home/kali/Nerdlyy/assets/3d/characters/teacher/all/teacher.blend \
    --python /home/kali/Nerdlyy/assets/3d/characters/teacher/all/animation_tools/nova_human_motion_v2.py

Outputs (isolated in /tmp/nerdlyy_nova_v2; production repo files remain untouched):
  - /tmp/nerdlyy_nova_v2/teacher_motion_working.blend
  - /tmp/nerdlyy_nova_v2/animation_report.json
"""

from __future__ import annotations

import json
import math
import os
import traceback
from dataclasses import dataclass, field
from typing import Callable, Dict, List, Optional, Sequence, Tuple

import bpy
from mathutils import Euler, Matrix, Vector

SOURCE_BLEND = "/home/kali/Nerdlyy/assets/3d/characters/teacher/all/teacher.blend"
OUTPUT_DIR = "/tmp/nerdlyy_nova_v2"
OUTPUT_BLEND = os.path.join(OUTPUT_DIR, "teacher_motion_working.blend")
OUTPUT_REPORT = os.path.join(OUTPUT_DIR, "animation_report.json")

TARGET_FPS = 24
FLOOR_SOLE_Z = 0.0031  # Exact rest-pose bottom Z of NOVA_minimal_shoe_sole_L/R

# Rest-pose sole bottom reference points (heel, midfoot, toe-ball, toe-tip)
SOLE_REF_L = [
    Vector((0.060, 0.058, FLOOR_SOLE_Z)),   # heel inner
    Vector((0.156, 0.058, FLOOR_SOLE_Z)),   # heel outer
    Vector((0.108, -0.060, FLOOR_SOLE_Z)),  # midfoot
    Vector((0.060, -0.145, FLOOR_SOLE_Z)),  # forefoot ball inner
    Vector((0.156, -0.145, FLOOR_SOLE_Z)),  # forefoot ball outer
    Vector((0.108, -0.178, FLOOR_SOLE_Z)),  # toe tip
]

SOLE_REF_R = [
    Vector((-0.054, 0.058, FLOOR_SOLE_Z)),   # heel inner
    Vector((-0.150, 0.058, FLOOR_SOLE_Z)),   # heel outer
    Vector((-0.102, -0.060, FLOOR_SOLE_Z)),  # midfoot
    Vector((-0.054, -0.145, FLOOR_SOLE_Z)),  # forefoot ball inner
    Vector((-0.150, -0.145, FLOOR_SOLE_Z)),  # forefoot ball outer
    Vector((-0.102, -0.178, FLOOR_SOLE_Z)),  # toe tip
]

ALL_BONES = [
    "NOVA_pelvis",
    "NOVA_spine",
    "NOVA_chest",
    "NOVA_neck",
    "NOVA_head",
    "NOVA_shoulder_L",
    "NOVA_upper_arm_L",
    "NOVA_forearm_L",
    "NOVA_hand_L",
    "NOVA_shoulder_R",
    "NOVA_upper_arm_R",
    "NOVA_forearm_R",
    "NOVA_hand_R",
    "NOVA_thigh_L",
    "NOVA_shin_L",
    "NOVA_foot_L",
    "NOVA_thigh_R",
    "NOVA_shin_R",
    "NOVA_foot_R",
]

HAND_PROPS = [
    "Left Pinky Curl",
    "Left Ring Curl",
    "Left Middle Curl",
    "Left Index Curl",
    "Left Thumb Curl",
    "Left Finger Spread",
    "Left Thumb Opposition",
    "Left Wrist Bend",
    "Left Wrist Deviation",
    "Right Pinky Curl",
    "Right Ring Curl",
    "Right Middle Curl",
    "Right Index Curl",
    "Right Thumb Curl",
    "Right Finger Spread",
    "Right Thumb Opposition",
    "Right Wrist Bend",
    "Right Wrist Deviation",
]

FACE_KEYS = [
    "Expr_Neutral",
    "Expr_Happy",
    "Expr_Confident",
    "Expr_Curious",
    "Expr_Thinking",
    "Expr_Confused",
    "Expr_Surprised",
    "Expr_Listening",
    "Expr_Speaking",
    "Blink_L",
    "Blink_R",
    "Eye_L_Squint",
    "Eye_R_Squint",
    "Eye_L_Wide",
    "Eye_R_Wide",
]

# Anatomical Euler rotation limits (radians) per bone: (min_xyz, max_xyz)
JOINT_LIMITS: Dict[str, Tuple[Tuple[float, float, float], Tuple[float, float, float]]] = {
    "NOVA_pelvis": ((-0.35, -0.30, -1.80), (0.45, 0.30, 1.80)),
    "NOVA_spine": ((-0.35, -0.35, -0.25), (0.65, 0.35, 0.25)),
    "NOVA_chest": ((-0.30, -0.45, -0.25), (0.45, 0.45, 0.25)),
    "NOVA_neck": ((-0.45, -0.55, -0.35), (0.45, 0.55, 0.35)),
    "NOVA_head": ((-0.50, -0.75, -0.45), (0.50, 0.75, 0.45)),
    "NOVA_shoulder_L": ((-0.25, -0.25, -0.25), (0.25, 0.25, 0.30)),
    "NOVA_shoulder_R": ((-0.25, -0.25, -0.30), (0.25, 0.25, 0.25)),
    "NOVA_upper_arm_L": ((-2.30, -1.20, -1.35), (0.95, 1.20, 0.65)),
    "NOVA_upper_arm_R": ((-2.30, -1.20, -0.65), (0.95, 1.20, 1.35)),
    "NOVA_forearm_L": ((-2.45, -0.85, -0.45), (0.05, 0.85, 0.45)),
    "NOVA_forearm_R": ((-2.45, -0.85, -0.45), (0.05, 0.85, 0.45)),
    "NOVA_hand_L": ((-0.85, -0.95, -0.55), (0.85, 0.95, 0.55)),
    "NOVA_hand_R": ((-0.85, -0.95, -0.55), (0.85, 0.95, 0.55)),
    "NOVA_thigh_L": ((-1.75, -0.55, -0.55), (0.65, 0.55, 0.45)),
    "NOVA_thigh_R": ((-1.75, -0.55, -0.45), (0.65, 0.55, 0.55)),
    "NOVA_shin_L": ((-0.01, -0.20, -0.20), (2.25, 0.20, 0.20)),
    "NOVA_shin_R": ((-0.01, -0.20, -0.20), (2.25, 0.20, 0.20)),
    "NOVA_foot_L": ((-0.65, -0.45, -0.35), (0.75, 0.45, 0.35)),
    "NOVA_foot_R": ((-0.65, -0.45, -0.35), (0.75, 0.45, 0.35)),
}


def clamp(val: float, lo: float, hi: float) -> float:
    return lo if val < lo else (hi if val > hi else val)


def clamp_joint(bone_name: str, rot: Tuple[float, float, float]) -> Tuple[float, float, float]:
    limits = JOINT_LIMITS.get(bone_name)
    if limits is None:
        return rot
    lo, hi = limits
    return (
        clamp(rot[0], lo[0], hi[0]),
        clamp(rot[1], lo[1], hi[1]),
        clamp(rot[2], lo[2], hi[2]),
    )


def smoothstep(t: float) -> float:
    t = clamp(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def smootherstep(t: float) -> float:
    t = clamp(t, 0.0, 1.0)
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


def ease_in_out_cubic(t: float) -> float:
    t = clamp(t, 0.0, 1.0)
    if t < 0.5:
        return 4.0 * t * t * t
    return 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0


def pulse_window(u: float, start: float, peak: float, end: float) -> float:
    """Smooth C1 bell pulse rising from start->peak and falling peak->end."""
    if u <= start or u >= end:
        return 0.0
    if u <= peak:
        return smootherstep((u - start) / max(1e-6, peak - start))
    return 1.0 - smootherstep((u - peak) / max(1e-6, end - peak))


def plateau_window(u: float, rise_start: float, rise_end: float, fall_start: float, fall_end: float) -> float:
    """Smooth trapezoid envelope with C2 ramps."""
    if u <= rise_start or u >= fall_end:
        return 0.0
    if u < rise_end:
        return smootherstep((u - rise_start) / max(1e-6, rise_end - rise_start))
    if u <= fall_start:
        return 1.0
    return 1.0 - smootherstep((u - fall_start) / max(1e-6, fall_end - fall_start))


def overshoot_settle(u: float, settle_start: float = 0.65, overshoot: float = 0.08) -> float:
    """Smooth motion to 1.0 with subtle damped overshoot during settle_start..1.0."""
    u = clamp(u, 0.0, 1.0)
    if u < settle_start:
        return smootherstep(u / max(1e-6, settle_start)) * (1.0 + overshoot)
    s = (u - settle_start) / max(1e-6, 1.0 - settle_start)
    return 1.0 + overshoot * math.cos(s * math.pi * 0.5) * (1.0 - smootherstep(s))


def breath_wave(phase_0_1: float) -> float:
    """Asymmetric human respiratory waveform in [0, 1]: 40% inhale, 60% exhale."""
    p = phase_0_1 % 1.0
    if p < 0.40:
        return smootherstep(p / 0.40)
    return 1.0 - smootherstep((p - 0.40) / 0.60)


def default_hand_props() -> Dict[str, float]:
    return {
        "Left Pinky Curl": 0.11,
        "Left Ring Curl": 0.09,
        "Left Middle Curl": 0.08,
        "Left Index Curl": 0.06,
        "Left Thumb Curl": 0.08,
        "Left Finger Spread": 0.18,
        "Left Thumb Opposition": 0.17,
        "Left Wrist Bend": 0.03,
        "Left Wrist Deviation": 0.01,
        "Right Pinky Curl": 0.11,
        "Right Ring Curl": 0.09,
        "Right Middle Curl": 0.08,
        "Right Index Curl": 0.06,
        "Right Thumb Curl": 0.08,
        "Right Finger Spread": 0.18,
        "Right Thumb Opposition": 0.17,
        "Right Wrist Bend": 0.03,
        "Right Wrist Deviation": 0.01,
    }


def default_face_keys() -> Dict[str, float]:
    d = {k: 0.0 for k in FACE_KEYS}
    d["Eye_L_Squint"] = 0.08
    d["Eye_R_Squint"] = 0.08
    return d


def apply_natural_blinks(
    frames_face: List[Dict[str, float]],
    blink_frames: Sequence[int],
    base_squint: float = 0.08,
) -> None:
    """Apply realistic 6-frame blinks with coordinated eyelid squint release."""
    n = len(frames_face)
    offsets = [
        (-3, 0.0, 1.0),
        (-2, 0.22, 0.78),
        (-1, 0.65, 0.35),
        (0, 1.0, 0.0),
        (1, 0.68, 0.32),
        (2, 0.20, 0.80),
        (3, 0.0, 1.0),
    ]
    for bf in blink_frames:
        for dt, b_val, sq_scale in offsets:
            idx = bf + dt
            if 0 <= idx < n:
                frames_face[idx]["Blink_L"] = max(frames_face[idx]["Blink_L"], b_val)
                frames_face[idx]["Blink_R"] = max(frames_face[idx]["Blink_R"], b_val)
                frames_face[idx]["Eye_L_Squint"] = min(
                    frames_face[idx]["Eye_L_Squint"], base_squint * sq_scale
                )
                frames_face[idx]["Eye_R_Squint"] = min(
                    frames_face[idx]["Eye_R_Squint"], base_squint * sq_scale
                )


@dataclass
class FramePose:
    pelvis_loc: Tuple[float, float, float] = (0.0, 0.0, 0.0)
    rot: Dict[str, Tuple[float, float, float]] = field(default_factory=dict)
    hand: Dict[str, float] = field(default_factory=default_hand_props)
    face: Dict[str, float] = field(default_factory=default_face_keys)

    def __post_init__(self) -> None:
        for b in ALL_BONES:
            self.rot.setdefault(b, (0.0, 0.0, 0.0))


class PoseGroundSolver:
    """Evaluates exact world shoe sole transforms and solves foot-ground locking."""

    def __init__(self, rig: bpy.types.Object) -> None:
        self.rig = rig
        self.pb = rig.pose.bones

    def reset_rig_pose(self) -> None:
        for pbone in self.pb:
            pbone.location = (0.0, 0.0, 0.0)
            pbone.rotation_mode = "XYZ"
            pbone.rotation_euler = (0.0, 0.0, 0.0)
            pbone.scale = (1.0, 1.0, 1.0)
        bpy.context.view_layer.update()

    def apply_pose_to_rig(self, pose: FramePose) -> None:
        self.pb["NOVA_pelvis"].location = pose.pelvis_loc
        for b in ALL_BONES:
            pbone = self.pb[b]
            pbone.rotation_mode = "XYZ"
            pbone.rotation_euler = clamp_joint(b, pose.rot[b])
        bpy.context.view_layer.update()

    def compute_foot_flat_euler(
        self,
        side: str,
        yaw_z: float = 0.0,
        pitch_x: float = 0.0,
        roll_y: float = 0.0,
    ) -> Tuple[float, float, float]:
        """Compute local foot Euler so sole aligns with world floor + optional pitch/roll/yaw."""
        foot_name = f"NOVA_foot_{side}"
        shin_name = f"NOVA_shin_{side}"
        pfoot = self.pb[foot_name]
        pshin = self.pb[shin_name]
        m_rest_rel = pshin.bone.matrix_local.inverted() @ pfoot.bone.matrix_local
        r_parent_chain = (self.rig.matrix_world @ pshin.matrix @ m_rest_rel).to_3x3()
        r_world_yaw = Euler((0.0, 0.0, yaw_z), "XYZ").to_matrix()
        r_local_offset = Euler((pitch_x, roll_y, 0.0), "XYZ").to_matrix()
        r_target = r_world_yaw @ pfoot.bone.matrix_local.to_3x3() @ r_local_offset
        r_pose_basis = r_parent_chain.inverted() @ r_target
        eu = r_pose_basis.to_euler("XYZ")
        return clamp_joint(foot_name, (eu.x, eu.y, eu.z))

    def sole_world_points(self, side: str) -> List[Vector]:
        foot_name = f"NOVA_foot_{side}"
        pfoot = self.pb[foot_name]
        xform = self.rig.matrix_world @ pfoot.matrix @ pfoot.bone.matrix_local.inverted()
        refs = SOLE_REF_L if side == "L" else SOLE_REF_R
        return [xform @ pt for pt in refs]

    def solve_planted_feet(
        self,
        pose: FramePose,
        plant_L: bool = True,
        plant_R: bool = True,
        yaw_L: float = 0.0,
        yaw_R: float = 0.0,
        pitch_L: float = 0.0,
        pitch_R: float = 0.0,
        anchor_xy_side: Optional[str] = None,
        anchor_target_xy: Optional[Tuple[float, float]] = None,
    ) -> Dict[str, float]:
        """Orient planted foot/feet flat on ground and solve pelvis height (and optional XY anchor)."""
        self.apply_pose_to_rig(pose)

        if plant_L:
            pose.rot["NOVA_foot_L"] = self.compute_foot_flat_euler("L", yaw_z=yaw_L, pitch_x=pitch_L)
        if plant_R:
            pose.rot["NOVA_foot_R"] = self.compute_foot_flat_euler("R", yaw_z=yaw_R, pitch_x=pitch_R)
        self.apply_pose_to_rig(pose)

        # Optional horizontal anchor lock so a planted stance foot does not slide in X or Y
        if anchor_xy_side in ("L", "R") and anchor_target_xy is not None:
            pts = self.sole_world_points(anchor_xy_side)
            mid_pt = pts[2]  # midfoot reference
            dx = anchor_target_xy[0] - mid_pt.x
            dy = anchor_target_xy[1] - mid_pt.y
            # pelvis.location: (dx_world, dz_world, -dy_world)
            px, pz, pny = pose.pelvis_loc
            pose.pelvis_loc = (px + dx, pz, pny - dy)
            self.apply_pose_to_rig(pose)

        # Solve vertical pelvis height (pelvis.location[1]) so lowest planted sole point sits at FLOOR_SOLE_Z
        pts_L = self.sole_world_points("L")
        pts_R = self.sole_world_points("R")
        min_z_L = min(p.z for p in pts_L)
        min_z_R = min(p.z for p in pts_R)

        if plant_L and plant_R:
            ref_min_z = min(min_z_L, min_z_R)
        elif plant_L:
            ref_min_z = min_z_L
        elif plant_R:
            ref_min_z = min_z_R
        else:
            ref_min_z = min(min_z_L, min_z_R)

        dz_correction = FLOOR_SOLE_Z - ref_min_z
        px, pz, pny = pose.pelvis_loc
        pose.pelvis_loc = (px, pz + dz_correction, pny)
        self.apply_pose_to_rig(pose)

        pts_L = self.sole_world_points("L")
        pts_R = self.sole_world_points("R")
        return {
            "min_z_L": min(p.z for p in pts_L),
            "min_z_R": min(p.z for p in pts_R),
            "mid_L_x": pts_L[2].x,
            "mid_L_y": pts_L[2].y,
            "mid_R_x": pts_R[2].x,
            "mid_R_y": pts_R[2].y,
        }


class LayeredActionBuilder:
    """Creates Blender 5.2 layered actions with OBJECT ('NOVA_Rig') and KEY ('Face') slots."""

    def __init__(self, rig: bpy.types.Object, face_obj: bpy.types.Object) -> None:
        self.rig = rig
        self.face_obj = face_obj
        self.shape_keys = face_obj.data.shape_keys

    def build_action(
        self,
        name: str,
        frames: List[FramePose],
        is_loop: bool = False,
        frame_start: int = 1,
    ) -> bpy.types.Action:
        existing = bpy.data.actions.get(name)
        if existing is not None:
            bpy.data.actions.remove(existing)

        act = bpy.data.actions.new(name=name)
        # Keep generated clips as persistent library datablocks even without NLA users.
        act.use_fake_user = True
        obj_slot = act.slots.new("OBJECT", "NOVA_Rig")
        key_slot = act.slots.new("KEY", "Face")

        layer = act.layers.new("Layer")
        strip = layer.strips.new(type="KEYFRAME")
        obj_bag = strip.channelbag(obj_slot, ensure=True)
        key_bag = strip.channelbag(key_slot, ensure=True)

        n_frames = len(frames)
        frame_end = frame_start + n_frames - 1

        # 1. Pelvis location (3 channels)
        for axis in range(3):
            fc = obj_bag.fcurves.new(data_path='pose.bones["NOVA_pelvis"].location', index=axis)
            fc.keyframe_points.add(n_frames)
            for i, fp in enumerate(frames):
                kp = fc.keyframe_points[i]
                kp.co = (float(frame_start + i), float(fp.pelvis_loc[axis]))
                kp.interpolation = "BEZIER"
                kp.handle_left_type = "AUTO_CLAMPED"
                kp.handle_right_type = "AUTO_CLAMPED"
            fc.update()
            self._enforce_loop_tangents(fc, is_loop)

        # 2. Bone rotations (19 bones x 3 Euler axes)
        for b in ALL_BONES:
            dp = f'pose.bones["{b}"].rotation_euler'
            for axis in range(3):
                fc = obj_bag.fcurves.new(data_path=dp, index=axis)
                fc.keyframe_points.add(n_frames)
                for i, fp in enumerate(frames):
                    kp = fc.keyframe_points[i]
                    kp.co = (float(frame_start + i), float(fp.rot[b][axis]))
                    kp.interpolation = "BEZIER"
                    kp.handle_left_type = "AUTO_CLAMPED"
                    kp.handle_right_type = "AUTO_CLAMPED"
                fc.update()
                self._enforce_loop_tangents(fc, is_loop)

        # 3. Hand custom properties on NOVA_Rig
        for prop_name in HAND_PROPS:
            dp = f'["{prop_name}"]'
            fc = obj_bag.fcurves.new(data_path=dp, index=0)
            fc.keyframe_points.add(n_frames)
            for i, fp in enumerate(frames):
                kp = fc.keyframe_points[i]
                kp.co = (float(frame_start + i), float(fp.hand.get(prop_name, 0.0)))
                kp.interpolation = "BEZIER"
                kp.handle_left_type = "AUTO_CLAMPED"
                kp.handle_right_type = "AUTO_CLAMPED"
            fc.update()
            self._enforce_loop_tangents(fc, is_loop)

        # 4. Facial shape keys on Face slot
        for sk_name in FACE_KEYS:
            dp = f'key_blocks["{sk_name}"].value'
            fc = key_bag.fcurves.new(data_path=dp, index=0)
            fc.keyframe_points.add(n_frames)
            for i, fp in enumerate(frames):
                kp = fc.keyframe_points[i]
                kp.co = (float(frame_start + i), float(fp.face.get(sk_name, 0.0)))
                kp.interpolation = "BEZIER"
                kp.handle_left_type = "AUTO_CLAMPED"
                kp.handle_right_type = "AUTO_CLAMPED"
            fc.update()
            self._enforce_loop_tangents(fc, is_loop)

        act.use_frame_range = True
        act.frame_start = float(frame_start)
        act.frame_end = float(frame_end)
        act.use_cyclic = bool(is_loop)
        return act

    @staticmethod
    def _enforce_loop_tangents(fc: bpy.types.FCurve, is_loop: bool) -> None:
        if not is_loop or len(fc.keyframe_points) < 3:
            return
        k0 = fc.keyframe_points[0]
        k1 = fc.keyframe_points[1]
        kn_prev = fc.keyframe_points[-2]
        kn = fc.keyframe_points[-1]
        # Match end value to start value and compute periodic central slope
        kn.co[1] = k0.co[1]
        dt_next = max(1e-4, k1.co[0] - k0.co[0])
        dt_prev = max(1e-4, kn.co[0] - kn_prev.co[0])
        slope = 0.5 * ((k1.co[1] - k0.co[1]) / dt_next + (kn.co[1] - kn_prev.co[1]) / dt_prev)
        k0.handle_left_type = "FREE"
        k0.handle_right_type = "FREE"
        kn.handle_left_type = "FREE"
        kn.handle_right_type = "FREE"
        h_dt = dt_next / 3.0
        k0.handle_left = (k0.co[0] - h_dt, k0.co[1] - slope * h_dt)
        k0.handle_right = (k0.co[0] + h_dt, k0.co[1] + slope * h_dt)
        kn.handle_left = (kn.co[0] - h_dt, kn.co[1] - slope * h_dt)
        kn.handle_right = (kn.co[0] + h_dt, kn.co[1] + slope * h_dt)
        fc.update()


def make_base_standing_pose() -> FramePose:
    """Natural relaxed standing posture (non-robotic baseline with unlocked knees)."""
    pose = FramePose()
    pose.rot["NOVA_pelvis"] = (0.004, 0.0, 0.0)
    pose.rot["NOVA_spine"] = (0.022, 0.0, 0.0)
    pose.rot["NOVA_chest"] = (0.010, 0.0, 0.0)
    pose.rot["NOVA_neck"] = (-0.008, 0.0, 0.0)
    pose.rot["NOVA_head"] = (0.004, 0.0, 0.0)
    pose.rot["NOVA_shoulder_L"] = (0.0, 0.0, -0.012)
    pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.012)
    pose.rot["NOVA_upper_arm_L"] = (0.012, 0.015, -0.048)
    pose.rot["NOVA_upper_arm_R"] = (0.012, -0.015, 0.048)
    pose.rot["NOVA_forearm_L"] = (-0.135, -0.025, -0.012)
    pose.rot["NOVA_forearm_R"] = (-0.135, 0.025, 0.012)
    pose.rot["NOVA_hand_L"] = (0.015, 0.06, -0.02)
    pose.rot["NOVA_hand_R"] = (0.015, -0.06, 0.02)
    pose.rot["NOVA_thigh_L"] = (-0.058, 0.0, -0.012)
    pose.rot["NOVA_shin_L"] = (0.115, 0.0, 0.0)
    pose.rot["NOVA_thigh_R"] = (-0.058, 0.0, 0.012)
    pose.rot["NOVA_shin_R"] = (0.115, 0.0, 0.0)
    return pose


def _eval_leg_gait(s: float) -> Tuple[float, float, float]:
    """Return (thigh_x, shin_x, foot_ground_pitch) for normalized leg phase s in [0, 1)."""
    s = s % 1.0
    # Key phase control points for natural human walking
    # (phase, thigh_x, shin_x, foot_pitch)
    keys = [
        (0.00, -0.340, 0.065, -0.140),  # Heel strike
        (0.12, -0.200, 0.220,  0.000),  # Foot flat / loading response peak knee flexion
        (0.26,  0.015, 0.075,  0.000),  # Mid-stance vertical pass
        (0.40,  0.200, 0.085,  0.035),  # Terminal stance / heel lift begins
        (0.52,  0.255, 0.340,  0.330),  # Push-off / toe-off
        (0.66,  0.020, 0.920,  0.060),  # Initial/mid-swing peak knee clearance
        (0.82, -0.365, 0.560, -0.070),  # Late swing extension & ankle dorsiflexion
        (0.93, -0.360, 0.160, -0.125),  # Terminal swing deceleration
        (1.00, -0.340, 0.065, -0.140),  # Loop closure at heel strike
    ]
    for idx in range(len(keys) - 1):
        p0, th0, sh0, fp0 = keys[idx]
        p1, th1, sh1, fp1 = keys[idx + 1]
        if p0 <= s <= p1:
            u = smootherstep((s - p0) / max(1e-6, p1 - p0))
            return (
                th0 + (th1 - th0) * u,
                sh0 + (sh1 - sh0) * u,
                fp0 + (fp1 - fp0) * u,
            )
    return (-0.340, 0.065, -0.140)


def generate_walk_cycle(
    solver: PoseGroundSolver,
    forward_travel: bool = False,
    n_frames: int = 29,
) -> Tuple[List[FramePose], float]:
    """Generate 2-step bipedal walk cycle (in-place or forward-traveling with zero foot slip)."""
    frames: List[FramePose] = []
    period = n_frames - 1  # 28 frames = 1.167s @ 24fps (natural 103 steps/min classroom pace)
    step_length = 0.54 if forward_travel else 0.0  # 1.08 m full stride per 2-step cycle
    stride_length = 2.0 * step_length

    for i in range(n_frames):
        phi = (i % period) / float(period)
        pose = make_base_standing_pose()

        # Right leg leads at phi=0.0, Left leg leads at phi=0.5
        th_R, sh_R, fp_R = _eval_leg_gait(phi)
        th_L, sh_L, fp_L = _eval_leg_gait(phi + 0.5)

        # Pelvic lateral weight shift toward stance leg + pelvic list & axial twist
        lat_shift = -0.024 * math.sin(2.0 * math.pi * phi + 0.35)
        pelvis_yaw = 0.068 * math.cos(2.0 * math.pi * phi)
        pelvis_roll = -0.032 * math.sin(2.0 * math.pi * phi)
        pelvis_pitch = 0.032 + 0.014 * math.cos(4.0 * math.pi * phi)

        # Forward travel along -Y (encoded in pelvis.location[2])
        cycle_idx = i // period
        within_cycle = (i % period) / float(period)
        # Subtle natural velocity modulation within double/single support
        prog = within_cycle + 0.015 * math.sin(4.0 * math.pi * within_cycle)
        fwd_y = (cycle_idx + prog) * stride_length if forward_travel else 0.0

        pose.pelvis_loc = (lat_shift, 0.0, fwd_y)
        pose.rot["NOVA_pelvis"] = (pelvis_pitch, pelvis_roll, pelvis_yaw)

        # Counter-rotating spine & chest (opposes pelvis yaw & roll)
        pose.rot["NOVA_spine"] = (
            0.034 + 0.012 * math.cos(4.0 * math.pi * phi - 0.3),
            -pelvis_roll * 0.65,
            -pelvis_yaw * 0.78,
        )
        pose.rot["NOVA_chest"] = (
            0.018 + 0.010 * math.cos(4.0 * math.pi * phi - 0.5),
            -pelvis_roll * 0.55,
            -pelvis_yaw * 0.92,
        )
        # Head & neck stabilize forward gaze
        pose.rot["NOVA_neck"] = (
            -0.018 - 0.010 * math.cos(4.0 * math.pi * phi - 0.7),
            pelvis_roll * 0.45,
            pelvis_yaw * 0.82,
        )
        pose.rot["NOVA_head"] = (
            0.006 - 0.012 * math.cos(4.0 * math.pi * phi - 0.9),
            pelvis_roll * 0.35,
            pelvis_yaw * 0.75,
        )

        # Legs (with slight hip abduction for clean thigh clearance)
        pose.rot["NOVA_thigh_R"] = (th_R, -pelvis_roll * 0.6, 0.018 - pelvis_yaw * 0.35)
        pose.rot["NOVA_shin_R"] = (sh_R, 0.0, 0.0)
        pose.rot["NOVA_thigh_L"] = (th_L, -pelvis_roll * 0.6, -0.018 - pelvis_yaw * 0.35)
        pose.rot["NOVA_shin_L"] = (sh_L, 0.0, 0.0)

        # Natural opposite arm swing with forearm lag
        arm_swing_L = 0.25 * math.cos(2.0 * math.pi * phi)   # Left arm forward (-X) at phi=0
        arm_swing_R = -0.25 * math.cos(2.0 * math.pi * phi)  # Right arm forward (-X) at phi=0.5
        forearm_lag_L = -0.22 - 0.14 * max(0.0, -math.cos(2.0 * math.pi * phi - 0.45))
        forearm_lag_R = -0.22 - 0.14 * max(0.0, math.cos(2.0 * math.pi * phi - 0.45))

        pose.rot["NOVA_shoulder_L"] = (0.0, 0.0, -0.015 - 0.018 * math.cos(2.0 * math.pi * phi))
        pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.015 - 0.018 * math.cos(2.0 * math.pi * phi))
        pose.rot["NOVA_upper_arm_L"] = (arm_swing_L, 0.025, -0.058)
        pose.rot["NOVA_upper_arm_R"] = (arm_swing_R, -0.025, 0.058)
        pose.rot["NOVA_forearm_L"] = (forearm_lag_L, -0.03, -0.015)
        pose.rot["NOVA_forearm_R"] = (forearm_lag_R, 0.03, 0.015)
        pose.rot["NOVA_hand_L"] = (0.02 + 0.03 * math.sin(2.0 * math.pi * phi), 0.08, -0.02)
        pose.rot["NOVA_hand_R"] = (0.02 - 0.03 * math.sin(2.0 * math.pi * phi), -0.08, 0.02)

        # Relaxed walking finger curl
        for side in ("L", "R"):
            prefix = "Left" if side == "L" else "Right"
            s_arm = math.sin(2.0 * math.pi * phi + (0.0 if side == "L" else math.pi))
            pose.hand[f"{prefix} Pinky Curl"] = 0.22 + 0.04 * s_arm
            pose.hand[f"{prefix} Ring Curl"] = 0.19 + 0.035 * s_arm
            pose.hand[f"{prefix} Middle Curl"] = 0.16 + 0.03 * s_arm
            pose.hand[f"{prefix} Index Curl"] = 0.13 + 0.025 * s_arm
            pose.hand[f"{prefix} Thumb Curl"] = 0.14 + 0.02 * s_arm
            pose.hand[f"{prefix} Finger Spread"] = 0.14

        # Subtle alert classroom expression
        pose.face["Expr_Happy"] = 0.18
        pose.face["Expr_Confident"] = 0.14

        # Ground contact solve: orient both feet relative to world ground, and plant stance foot on Z=0.0031
        is_R_stance = (phi % 1.0) <= 0.52
        is_L_stance = ((phi + 0.5) % 1.0) <= 0.52
        solver.solve_planted_feet(
            pose,
            plant_L=True,
            plant_R=True,
            yaw_L=0.025,
            yaw_R=-0.025,
            pitch_L=fp_L,
            pitch_R=fp_R,
        )
        # Ensure non-stance swing foot never dips below floor
        pts_L = solver.sole_world_points("L")
        pts_R = solver.sole_world_points("R")
        min_both = min(min(p.z for p in pts_L), min(p.z for p in pts_R))
        if min_both < FLOOR_SOLE_Z - 1e-4:
            px, pz, pny = pose.pelvis_loc
            pose.pelvis_loc = (px, pz + (FLOOR_SOLE_Z - min_both), pny)
            solver.apply_pose_to_rig(pose)

        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[14])
    return frames, stride_length


def generate_walk_start_transition(solver: PoseGroundSolver) -> List[FramePose]:
    """One-shot walk start (22 frames = 0.92s): weight shift left, forward lean, right first step."""
    n_frames = 22
    frames: List[FramePose] = []
    # Capture initial planted right foot XY so it stays anchored during frames 0..9
    init_pose = make_base_standing_pose()
    init_info = solver.solve_planted_feet(init_pose, plant_L=True, plant_R=True)
    anchor_L = (init_info["mid_L_x"], init_info["mid_L_y"])
    anchor_R = (init_info["mid_R_x"], init_info["mid_R_y"])

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        # Phase 1 (0..0.42): weight shifts onto Left leg, subtle forward lean
        w_shift = pulse_window(u, 0.0, 0.36, 0.88)
        lean = smootherstep(u)
        # Phase 2 (0.35..1.0): Right leg lifts and steps forward into heel strike; pelvis advances
        step_u = smootherstep((u - 0.32) / 0.68) if u > 0.32 else 0.0
        swing_lift = pulse_window(u, 0.32, 0.68, 1.0)

        fwd_y = 0.48 * (u ** 1.45)
        lat_x = 0.036 * w_shift - 0.018 * step_u

        pose.pelvis_loc = (lat_x, 0.0, fwd_y)
        pose.rot["NOVA_pelvis"] = (0.045 * lean, -0.025 * w_shift, 0.065 * step_u)
        pose.rot["NOVA_spine"] = (0.022 + 0.032 * lean, 0.018 * w_shift, -0.052 * step_u)
        pose.rot["NOVA_chest"] = (0.010 + 0.024 * lean, 0.015 * w_shift, -0.060 * step_u)
        pose.rot["NOVA_neck"] = (-0.008 - 0.022 * lean, -0.010 * w_shift, 0.048 * step_u)
        pose.rot["NOVA_head"] = (0.004 - 0.018 * lean, -0.008 * w_shift, 0.045 * step_u)

        # Left leg supports and extends smoothly behind as body advances
        pose.rot["NOVA_thigh_L"] = (-0.058 + 0.24 * step_u, 0.0, -0.015)
        pose.rot["NOVA_shin_L"] = (0.115 + 0.06 * w_shift - 0.04 * step_u, 0.0, 0.0)
        # Right leg unloads, bends knee to clear ground, and swings forward to heel-strike
        pose.rot["NOVA_thigh_R"] = (-0.058 - 0.28 * step_u, 0.0, 0.015)
        pose.rot["NOVA_shin_R"] = (0.115 + 0.68 * swing_lift - 0.04 * step_u, 0.0, 0.0)

        # Opposite arm swing builds smoothly
        pose.rot["NOVA_upper_arm_L"] = (0.012 - 0.24 * step_u, 0.02, -0.052)
        pose.rot["NOVA_upper_arm_R"] = (0.012 + 0.20 * step_u, -0.02, 0.052)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.12 * step_u, -0.025, -0.012)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.06 * step_u, 0.025, 0.012)

        pose.face["Expr_Confident"] = 0.22 * lean
        pose.face["Expr_Happy"] = 0.15

        fp_R = -0.14 * smootherstep((u - 0.72) / 0.28) if u > 0.72 else 0.18 * swing_lift
        fp_L = 0.16 * smootherstep((u - 0.75) / 0.25) if u > 0.75 else 0.0

        if u <= 0.35:
            solver.solve_planted_feet(
                pose, plant_L=True, plant_R=True, pitch_L=fp_L, pitch_R=fp_R,
                anchor_xy_side="L", anchor_target_xy=anchor_L,
            )
        else:
            solver.solve_planted_feet(
                pose, plant_L=True, plant_R=True, pitch_L=fp_L, pitch_R=fp_R,
            )
        frames.append(pose)

    return frames


def generate_walk_stop_settle(solver: PoseGroundSolver) -> List[FramePose]:
    """One-shot walk stop & settle (24 frames = 1.00s): braking step, trailing foot close, vertical settle."""
    n_frames = 24
    frames: List[FramePose] = []
    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        # Decelerating forward motion over 0.42 m into final stop
        decel = 1.0 - (1.0 - smootherstep(min(1.0, u / 0.72))) ** 1.6
        fwd_y = 0.42 * decel
        settle_bounce = pulse_window(u, 0.58, 0.78, 1.0)
        sway_damped = 0.022 * math.sin(u * math.pi * 2.0) * (1.0 - smootherstep(u))

        # Right foot lands first (0..0.42), Left trailing foot steps up alongside (0.28..0.75)
        r_trail = 1.0 - smootherstep(min(1.0, u / 0.45))
        l_step = smootherstep(clamp((u - 0.24) / 0.50, 0.0, 1.0))
        l_lift = pulse_window(u, 0.24, 0.50, 0.74)

        pose.pelvis_loc = (sway_damped, 0.0, fwd_y)
        pose.rot["NOVA_pelvis"] = (0.028 * (1.0 - u) + 0.004, -0.015 * (1.0 - u), 0.045 * (1.0 - l_step))
        pose.rot["NOVA_spine"] = (0.036 * (1.0 - u) + 0.022 + 0.015 * settle_bounce, 0.012 * (1.0 - u), -0.038 * (1.0 - l_step))
        pose.rot["NOVA_chest"] = (0.020 * (1.0 - u) + 0.010 + 0.012 * settle_bounce, 0.010 * (1.0 - u), -0.045 * (1.0 - l_step))
        pose.rot["NOVA_neck"] = (-0.015 * (1.0 - u) - 0.008, 0.0, 0.035 * (1.0 - l_step))
        pose.rot["NOVA_head"] = (0.004 + 0.016 * settle_bounce, 0.0, 0.030 * (1.0 - l_step))

        # Right leg absorbs braking force then straightens to neutral
        pose.rot["NOVA_thigh_R"] = (-0.058 - 0.18 * r_trail, 0.0, 0.012)
        pose.rot["NOVA_shin_R"] = (0.115 + 0.14 * settle_bounce + 0.08 * r_trail, 0.0, 0.0)
        # Left trailing leg steps forward alongside Right foot
        pose.rot["NOVA_thigh_L"] = (0.18 * (1.0 - l_step) - 0.058 * l_step, 0.0, -0.012)
        pose.rot["NOVA_shin_L"] = (0.115 + 0.52 * l_lift + 0.14 * settle_bounce, 0.0, 0.0)

        # Arms damp back to natural hanging stance
        arm_damp = 1.0 - smootherstep(u)
        pose.rot["NOVA_upper_arm_L"] = (0.012 - 0.18 * arm_damp, 0.015, -0.048)
        pose.rot["NOVA_upper_arm_R"] = (0.012 + 0.16 * arm_damp, -0.015, 0.048)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.10 * arm_damp, -0.025, -0.012)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.08 * arm_damp, 0.025, 0.012)

        pose.face["Expr_Happy"] = 0.20
        fp_R = -0.10 * r_trail
        fp_L = 0.18 * (1.0 - l_step) * (1.0 - l_lift)
        solver.solve_planted_feet(pose, plant_L=True, plant_R=True, pitch_L=fp_L, pitch_R=fp_R)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[17])
    return frames


def generate_sidestep(solver: PoseGroundSolver, direction: str = "L") -> List[FramePose]:
    """One-shot lateral sidestep ('L' or 'R', 24 frames = 1.00s, ~0.34 m travel) with zero foot clip."""
    n_frames = 24
    sign = 1.0 if direction == "L" else -1.0  # +X = Left, -X = Right
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        # 1. Prep weight shift opposite to step direction (u: 0..0.28)
        prep = pulse_window(u, 0.0, 0.22, 0.48)
        # 2. Lead foot abducts and steps laterally (u: 0.18..0.60)
        lead_move = smootherstep(clamp((u - 0.18) / 0.42, 0.0, 1.0))
        lead_lift = pulse_window(u, 0.18, 0.39, 0.60)
        # 3. Trail foot closes back to shoulder-width stance (u: 0.48..0.92)
        trail_move = smootherstep(clamp((u - 0.48) / 0.44, 0.0, 1.0))
        trail_lift = pulse_window(u, 0.48, 0.70, 0.92)

        step_dist = 0.34 * sign
        lat_pelvis = step_dist * (0.52 * lead_move + 0.48 * trail_move) - 0.042 * sign * prep

        pose.pelvis_loc = (lat_pelvis, 0.0, 0.0)
        pose.rot["NOVA_pelvis"] = (
            0.012 + 0.018 * (lead_lift + trail_lift),
            0.028 * sign * (prep - 0.6 * trail_lift),
            0.025 * sign * (lead_lift - trail_lift),
        )
        pose.rot["NOVA_spine"] = (
            0.025,
            -0.022 * sign * (prep - 0.5 * trail_lift),
            -0.020 * sign * (lead_lift - trail_lift),
        )
        pose.rot["NOVA_chest"] = (0.012, -0.018 * sign * prep, 0.0)
        pose.rot["NOVA_head"] = (0.004, 0.012 * sign * prep, 0.06 * sign * pulse_window(u, 0.0, 0.45, 1.0))

        # Abduction angle: thigh_z < 0 abducts Left leg outward (+X); thigh_z > 0 abducts Right leg outward (-X)
        lead_abd = -0.26 * sign * (lead_move - trail_move)
        trail_abd = -0.24 * sign * (lead_move - trail_move)

        if direction == "L":
            pose.rot["NOVA_thigh_L"] = (-0.058 - 0.18 * lead_lift, 0.0, -0.012 + lead_abd)
            pose.rot["NOVA_shin_L"] = (0.115 + 0.36 * lead_lift, 0.0, 0.0)
            pose.rot["NOVA_thigh_R"] = (-0.058 - 0.16 * trail_lift, 0.0, 0.012 + trail_abd)
            pose.rot["NOVA_shin_R"] = (0.115 + 0.34 * trail_lift, 0.0, 0.0)
        else:
            pose.rot["NOVA_thigh_R"] = (-0.058 - 0.18 * lead_lift, 0.0, 0.012 + lead_abd)
            pose.rot["NOVA_shin_R"] = (0.115 + 0.36 * lead_lift, 0.0, 0.0)
            pose.rot["NOVA_thigh_L"] = (-0.058 - 0.16 * trail_lift, 0.0, -0.012 + trail_abd)
            pose.rot["NOVA_shin_L"] = (0.115 + 0.34 * trail_lift, 0.0, 0.0)

        # Subtle arm counterbalance
        bal = lead_lift + trail_lift
        pose.rot["NOVA_upper_arm_L"] = (0.012, 0.015, -0.048 - 0.08 * bal)
        pose.rot["NOVA_upper_arm_R"] = (0.012, -0.015, 0.048 + 0.08 * bal)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.06 * bal, -0.025, -0.012)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.06 * bal, 0.025, 0.012)

        pose.face["Expr_Confident"] = 0.18
        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    return frames


def generate_turn_in_place_90(solver: PoseGroundSolver, direction: str = "L") -> List[FramePose]:
    """One-shot 90-degree turn in place ('L'=+90 deg, 'R'=-90 deg, 26 frames = 1.08s) with 2-step foot pivot."""
    n_frames = 26
    sign = 1.0 if direction == "L" else -1.0  # +Z yaw turns left, -Z yaw turns right
    target_yaw = sign * (math.pi * 0.5)
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        # Head leads gaze first (0..0.55), torso follows (0.12..0.78), pelvis completes turn (0.20..0.88)
        head_u = smootherstep(clamp(u / 0.58, 0.0, 1.0))
        chest_u = smootherstep(clamp((u - 0.10) / 0.68, 0.0, 1.0))
        pelvis_u = smootherstep(clamp((u - 0.18) / 0.72, 0.0, 1.0))

        # Two small pivot steps so feet re-orient cleanly without sliding
        step1_u = smootherstep(clamp((u - 0.18) / 0.36, 0.0, 1.0))
        step1_lift = pulse_window(u, 0.18, 0.36, 0.54)
        step2_u = smootherstep(clamp((u - 0.52) / 0.38, 0.0, 1.0))
        step2_lift = pulse_window(u, 0.52, 0.71, 0.90)

        p_yaw = target_yaw * pelvis_u
        # Relative spinal lead that resolves to 0 once pelvis catches up
        lead_diff_chest = target_yaw * (chest_u - pelvis_u)
        lead_diff_head = target_yaw * (head_u - chest_u)

        pose.pelvis_loc = (0.022 * sign * (step1_lift - step2_lift), 0.0, 0.0)
        pose.rot["NOVA_pelvis"] = (0.010 + 0.015 * (step1_lift + step2_lift), 0.0, p_yaw)
        pose.rot["NOVA_spine"] = (0.022, 0.0, lead_diff_chest * 0.45)
        pose.rot["NOVA_chest"] = (0.010, 0.0, lead_diff_chest * 0.55)
        pose.rot["NOVA_neck"] = (-0.008, 0.0, lead_diff_head * 0.50)
        pose.rot["NOVA_head"] = (0.004, 0.0, lead_diff_head * 0.50)

        # Lead foot steps first to target_yaw, trail foot follows on step 2
        if direction == "L":
            yaw_L = target_yaw * step1_u
            yaw_R = target_yaw * step2_u
            lift_L, lift_R = step1_lift, step2_lift
        else:
            yaw_R = target_yaw * step1_u
            yaw_L = target_yaw * step2_u
            lift_R, lift_L = step1_lift, step2_lift

        pose.rot["NOVA_thigh_L"] = (-0.058 - 0.18 * lift_L, 0.0, -0.012)
        pose.rot["NOVA_shin_L"] = (0.115 + 0.38 * lift_L, 0.0, 0.0)
        pose.rot["NOVA_thigh_R"] = (-0.058 - 0.18 * lift_R, 0.0, 0.012)
        pose.rot["NOVA_shin_R"] = (0.115 + 0.38 * lift_R, 0.0, 0.0)

        # Gentle arm follow-through during turn
        arm_lag = -0.14 * lead_diff_chest
        pose.rot["NOVA_upper_arm_L"] = (0.012 + arm_lag, 0.015, -0.052)
        pose.rot["NOVA_upper_arm_R"] = (0.012 - arm_lag, -0.015, 0.052)
        pose.rot["NOVA_forearm_L"] = (-0.145, -0.025, -0.012)
        pose.rot["NOVA_forearm_R"] = (-0.145, 0.025, 0.012)

        pose.face["Expr_Confident"] = 0.16
        solver.solve_planted_feet(pose, plant_L=True, plant_R=True, yaw_L=yaw_L, yaw_R=yaw_R)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[9])
    return frames


# ==============================================================================
# CATEGORY B: STANDING IDLE, WEIGHT SHIFTS & POSTURE
# ==============================================================================


def generate_idle_breathing_sway_loop(solver: PoseGroundSolver) -> List[FramePose]:
    """5.0s (121 frames @ 24fps) organic breathing & posture sway loop."""
    n_frames = 121
    period = n_frames - 1  # 120 frames = 5.00s
    frames: List[FramePose] = []

    for i in range(n_frames):
        phi = (i % period) / float(period)
        pose = make_base_standing_pose()

        # 2 asymmetric respiratory cycles per 5s (2.5s per breath)
        b_chest = breath_wave(phi * 2.0)
        b_head = breath_wave(phi * 2.0 - 0.06)  # 3.6 frames lag
        b_arm = breath_wave(phi * 2.0 - 0.09)   # 5.4 frames lag

        # Slow figure-8 weight sway across full 5s period
        sway_x = 0.016 * math.sin(2.0 * math.pi * phi)
        sway_y = -0.006 * math.cos(4.0 * math.pi * phi)
        hip_roll = -0.018 * math.sin(2.0 * math.pi * phi)
        hip_yaw = -0.015 * math.sin(2.0 * math.pi * phi + 0.4)

        pose.pelvis_loc = (sway_x, 0.0, sway_y)
        pose.rot["NOVA_pelvis"] = (0.004 + 0.004 * b_chest, hip_roll, hip_yaw)
        pose.rot["NOVA_spine"] = (
            0.022 + 0.014 * b_chest,
            -hip_roll * 0.65,
            -hip_yaw * 0.55,
        )
        pose.rot["NOVA_chest"] = (
            0.010 + 0.022 * b_chest,
            -hip_roll * 0.45,
            -hip_yaw * 0.45,
        )
        pose.rot["NOVA_neck"] = (
            -0.008 - 0.014 * b_head,
            hip_roll * 0.40,
            hip_yaw * 0.40 + 0.018 * math.sin(2.0 * math.pi * phi + 0.9),
        )
        pose.rot["NOVA_head"] = (
            0.004 - 0.012 * b_head + 0.008 * math.sin(4.0 * math.pi * phi + 0.5),
            hip_roll * 0.35 + 0.014 * math.sin(2.0 * math.pi * phi + 1.2),
            hip_yaw * 0.35 + 0.024 * math.sin(2.0 * math.pi * phi + 0.9),
        )

        # Asymmetric knee micro-unlocking matching weight shift
        load_L = 0.5 + 0.5 * math.sin(2.0 * math.pi * phi)
        pose.rot["NOVA_thigh_L"] = (-0.058 - 0.022 * (1.0 - load_L), -hip_roll * 0.5, -0.012)
        pose.rot["NOVA_shin_L"] = (0.115 + 0.045 * (1.0 - load_L), 0.0, 0.0)
        pose.rot["NOVA_thigh_R"] = (-0.058 - 0.022 * load_L, -hip_roll * 0.5, 0.012)
        pose.rot["NOVA_shin_R"] = (0.115 + 0.045 * load_L, 0.0, 0.0)

        # Clavicle lift & arm response to respiration
        pose.rot["NOVA_shoulder_L"] = (0.0, 0.0, -0.012 - 0.018 * b_chest)
        pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.012 + 0.018 * b_chest)
        pose.rot["NOVA_upper_arm_L"] = (0.012 - 0.014 * b_arm, 0.015, -0.048 - 0.012 * b_arm)
        pose.rot["NOVA_upper_arm_R"] = (0.012 - 0.014 * b_arm, -0.015, 0.048 + 0.012 * b_arm)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.022 * b_arm, -0.025, -0.012)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.022 * b_arm, 0.025, 0.012)
        pose.rot["NOVA_hand_L"] = (0.015 + 0.016 * b_arm, 0.06, -0.02)
        pose.rot["NOVA_hand_R"] = (0.015 + 0.016 * b_arm, -0.06, 0.02)

        # Subtle finger relaxation micro-motion
        for side, phase_off in (("L", 0.0), ("R", 0.35)):
            prefix = "Left" if side == "L" else "Right"
            w = 0.5 + 0.5 * math.sin(2.0 * math.pi * (phi + phase_off))
            pose.hand[f"{prefix} Pinky Curl"] = 0.10 + 0.05 * w
            pose.hand[f"{prefix} Ring Curl"] = 0.08 + 0.045 * w
            pose.hand[f"{prefix} Middle Curl"] = 0.07 + 0.04 * w
            pose.hand[f"{prefix} Index Curl"] = 0.05 + 0.03 * w
            pose.hand[f"{prefix} Thumb Curl"] = 0.07 + 0.03 * w
            pose.hand[f"{prefix} Finger Spread"] = 0.17 + 0.05 * (1.0 - w)

        pose.face["Expr_Happy"] = 0.16 + 0.05 * math.sin(2.0 * math.pi * phi)
        pose.face["Expr_Confident"] = 0.12

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[28, 86])
    return frames


def generate_idle_weight_shift_lr_loop(solver: PoseGroundSolver) -> List[FramePose]:
    """6.0s (145 frames @ 24fps) contrapposto weight shift from Left leg to Right leg and back."""
    n_frames = 145
    period = n_frames - 1  # 144 frames = 6.00s
    frames: List[FramePose] = []

    for i in range(n_frames):
        phi = (i % period) / float(period)
        pose = make_base_standing_pose()

        # Dwell plateau over Left hip (phi ~ 0.25) and Right hip (phi ~ 0.75)
        shift_L = plateau_window(phi, 0.04, 0.18, 0.34, 0.48)
        shift_R = plateau_window(phi, 0.54, 0.68, 0.84, 0.98)
        net_shift = shift_L - shift_R  # +1 = weight on Left, -1 = weight on Right
        b = breath_wave(phi * 2.0)

        lat_x = 0.044 * net_shift
        hip_roll = -0.048 * net_shift  # Unloaded hip drops slightly
        hip_yaw = -0.032 * net_shift

        pose.pelvis_loc = (lat_x, 0.0, -0.008 * abs(net_shift))
        pose.rot["NOVA_pelvis"] = (0.006 + 0.004 * b, hip_roll, hip_yaw)
        # Upper torso counter-tilts (contrapposto balance)
        pose.rot["NOVA_spine"] = (0.022 + 0.012 * b, -hip_roll * 0.72, -hip_yaw * 0.50)
        pose.rot["NOVA_chest"] = (0.010 + 0.018 * b, -hip_roll * 0.55, -hip_yaw * 0.40)
        pose.rot["NOVA_neck"] = (-0.008 - 0.010 * b, hip_roll * 0.45, hip_yaw * 0.35)
        pose.rot["NOVA_head"] = (0.004 - 0.008 * b, hip_roll * 0.40, hip_yaw * 0.35)

        # Loaded leg straightens cleanly; unloaded leg relaxes knee & hip
        pose.rot["NOVA_thigh_L"] = (-0.035 - 0.085 * shift_R, -hip_roll * 0.6, -0.012)
        pose.rot["NOVA_shin_L"] = (0.065 + 0.175 * shift_R, 0.0, 0.0)
        pose.rot["NOVA_thigh_R"] = (-0.035 - 0.085 * shift_L, -hip_roll * 0.6, 0.012)
        pose.rot["NOVA_shin_R"] = (0.065 + 0.175 * shift_L, 0.0, 0.0)

        pose.rot["NOVA_shoulder_L"] = (0.0, 0.0, -0.012 - 0.015 * b)
        pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.012 + 0.015 * b)
        pose.rot["NOVA_upper_arm_L"] = (0.012 + 0.02 * shift_R, 0.015, -0.048 - 0.018 * shift_L)
        pose.rot["NOVA_upper_arm_R"] = (0.012 + 0.02 * shift_L, -0.015, 0.048 + 0.018 * shift_R)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.04 * shift_L, -0.025, -0.012)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.04 * shift_R, 0.025, 0.012)

        pose.face["Expr_Happy"] = 0.15
        pose.face["Expr_Confident"] = 0.15
        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[34, 108])
    return frames


def generate_idle_thoughtful_posture_shift(solver: PoseGroundSolver) -> List[FramePose]:
    """2.33s (56 frames @ 24fps) one-shot reflective posture shift with hand-to-chin & return."""
    n_frames = 56
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        env = plateau_window(u, 0.05, 0.28, 0.72, 0.96)
        arm_lag = plateau_window(u, 0.10, 0.34, 0.70, 0.94)
        head_tilt = plateau_window(u, 0.14, 0.36, 0.72, 0.95)

        pose.pelvis_loc = (-0.032 * env, 0.0, 0.008 * env)
        pose.rot["NOVA_pelvis"] = (0.004, 0.032 * env, 0.03 * env)
        pose.rot["NOVA_spine"] = (0.026, -0.022 * env, -0.02 * env)
        pose.rot["NOVA_chest"] = (0.014, -0.018 * env, -0.02 * env)
        pose.rot["NOVA_neck"] = (-0.018 * head_tilt, 0.035 * head_tilt, 0.04 * head_tilt)
        pose.rot["NOVA_head"] = (-0.045 * head_tilt, 0.065 * head_tilt, 0.06 * head_tilt)

        # Weight on Right leg, Left knee relaxed
        pose.rot["NOVA_thigh_R"] = (-0.038, -0.025 * env, 0.012)
        pose.rot["NOVA_shin_R"] = (0.072, 0.0, 0.0)
        pose.rot["NOVA_thigh_L"] = (-0.095 * env - 0.058 * (1.0 - env), -0.025 * env, -0.012)
        pose.rot["NOVA_shin_L"] = (0.115 + 0.12 * env, 0.0, 0.0)

        # Left arm folds lightly across lower torso; Right hand rises near chin
        pose.rot["NOVA_upper_arm_L"] = (-0.18 * arm_lag, 0.14 * arm_lag, -0.048 + 0.10 * arm_lag)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 1.18 * arm_lag, -0.18 * arm_lag, -0.012)
        pose.rot["NOVA_hand_L"] = (0.04 * arm_lag, 0.12 * arm_lag, -0.05 * arm_lag)

        pose.rot["NOVA_upper_arm_R"] = (-0.68 * arm_lag, -0.22 * arm_lag, 0.048 - 0.24 * arm_lag)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 1.78 * arm_lag, 0.28 * arm_lag, 0.012)
        pose.rot["NOVA_hand_R"] = (-0.18 * arm_lag, -0.15 * arm_lag, 0.10 * arm_lag)

        # Thoughtful finger pose on Right hand (index lightly extended, others gently curled)
        pose.hand["Right Index Curl"] = 0.06 + 0.12 * arm_lag
        pose.hand["Right Middle Curl"] = 0.08 + 0.48 * arm_lag
        pose.hand["Right Ring Curl"] = 0.09 + 0.56 * arm_lag
        pose.hand["Right Pinky Curl"] = 0.11 + 0.62 * arm_lag
        pose.hand["Right Thumb Opposition"] = 0.17 + 0.22 * arm_lag

        pose.face["Expr_Thinking"] = 0.58 * head_tilt
        pose.face["Expr_Curious"] = 0.25 * head_tilt

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[19, 44])
    return frames


def generate_idle_attentive_ready_loop(solver: PoseGroundSolver) -> List[FramePose]:
    """4.0s (97 frames @ 24fps) engaged teacher ready-stance loop with poised hands & micro-nods."""
    n_frames = 97
    period = n_frames - 1  # 96 frames = 4.00s
    frames: List[FramePose] = []

    for i in range(n_frames):
        phi = (i % period) / float(period)
        pose = make_base_standing_pose()

        b = breath_wave(phi * 1.0)
        nod1 = pulse_window(phi, 0.22, 0.30, 0.40)
        nod2 = pulse_window(phi, 0.68, 0.76, 0.86)
        sway = math.sin(2.0 * math.pi * phi)

        pose.pelvis_loc = (0.012 * sway, 0.0, 0.008)
        pose.rot["NOVA_pelvis"] = (0.012, -0.012 * sway, 0.0)
        pose.rot["NOVA_spine"] = (0.036 + 0.012 * b, 0.008 * sway, 0.0)
        pose.rot["NOVA_chest"] = (0.022 + 0.016 * b, 0.006 * sway, 0.0)
        pose.rot["NOVA_neck"] = (-0.014 + 0.025 * (nod1 + nod2), -0.006 * sway, 0.015 * sway)
        pose.rot["NOVA_head"] = (0.012 + 0.048 * (nod1 + nod2), 0.018 * sway, 0.022 * sway)

        # Poised hands held comfortably in front of waist/lower-chest
        pose.rot["NOVA_upper_arm_L"] = (-0.16 - 0.015 * b, 0.08, -0.06)
        pose.rot["NOVA_upper_arm_R"] = (-0.16 - 0.015 * b, -0.08, 0.06)
        pose.rot["NOVA_forearm_L"] = (-0.76 - 0.03 * b, -0.14, -0.02)
        pose.rot["NOVA_forearm_R"] = (-0.76 - 0.03 * b, 0.14, 0.02)
        pose.rot["NOVA_hand_L"] = (0.04, 0.18, -0.04)
        pose.rot["NOVA_hand_R"] = (0.04, -0.18, 0.04)

        pose.hand["Left Finger Spread"] = 0.24
        pose.hand["Right Finger Spread"] = 0.24
        pose.face["Expr_Listening"] = 0.42
        pose.face["Expr_Happy"] = 0.28

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[46])
    return frames


# ==============================================================================
# CATEGORY C: TEACHER EXPLAINING, GESTURING & EMPHASIS
# ==============================================================================


def generate_teacher_explain_conversational_loop(solver: PoseGroundSolver) -> List[FramePose]:
    """4.0s (97 frames @ 24fps) natural asymmetric conversational explaining loop."""
    n_frames = 97
    period = n_frames - 1  # 96 frames = 4.00s
    frames: List[FramePose] = []

    for i in range(n_frames):
        phi = (i % period) / float(period)
        pose = make_base_standing_pose()

        # Two conversational gesture phrases per 4s cycle, asymmetric R-lead / L-support
        beat_R1 = pulse_window(phi, 0.04, 0.20, 0.44)
        beat_R2 = pulse_window(phi, 0.50, 0.68, 0.92)
        beat_L1 = pulse_window(phi, 0.10, 0.26, 0.48)
        beat_L2 = pulse_window(phi, 0.56, 0.74, 0.96)

        # Torso turns gently left on phrase 1 and right on phrase 2 to address entire class
        class_scan = math.sin(2.0 * math.pi * phi)
        b = breath_wave(phi * 2.0)

        pose.pelvis_loc = (0.018 * class_scan, 0.0, 0.010)
        pose.rot["NOVA_pelvis"] = (0.014, -0.016 * class_scan, 0.035 * class_scan)
        pose.rot["NOVA_spine"] = (0.038 + 0.014 * b + 0.016 * (beat_R1 + beat_R2), 0.012 * class_scan, 0.045 * class_scan)
        pose.rot["NOVA_chest"] = (0.022 + 0.018 * b + 0.020 * (beat_R1 + beat_R2), 0.010 * class_scan, 0.055 * class_scan)
        pose.rot["NOVA_neck"] = (-0.012 + 0.018 * (beat_R1 + beat_R2), 0.012 * class_scan, 0.040 * class_scan)
        pose.rot["NOVA_head"] = (0.014 + 0.032 * (beat_R1 + beat_R2), 0.022 * class_scan, 0.045 * class_scan)

        # Right hand (dominant) makes expressive open-palm outward gestures
        r_act = 0.95 * beat_R1 + 0.75 * beat_R2
        pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.012 + 0.035 * r_act)
        pose.rot["NOVA_upper_arm_R"] = (-0.34 - 0.26 * r_act, -0.14 - 0.12 * beat_R2, 0.08 + 0.10 * beat_R2)
        pose.rot["NOVA_forearm_R"] = (-0.98 - 0.34 * r_act, 0.22 + 0.10 * beat_R1, 0.03)
        pose.rot["NOVA_hand_R"] = (-0.06 - 0.14 * r_act, -0.26 - 0.12 * beat_R1, 0.06)

        # Left hand (supporting) complements with slightly smaller amplitude & phase lag
        l_act = 0.60 * beat_L1 + 0.85 * beat_L2
        pose.rot["NOVA_shoulder_L"] = (0.0, 0.0, -0.012 - 0.028 * l_act)
        pose.rot["NOVA_upper_arm_L"] = (-0.28 - 0.22 * l_act, 0.14 + 0.10 * beat_L1, -0.08 - 0.08 * beat_L1)
        pose.rot["NOVA_forearm_L"] = (-0.88 - 0.30 * l_act, -0.20 - 0.08 * beat_L2, -0.03)
        pose.rot["NOVA_hand_L"] = (-0.04 - 0.12 * l_act, 0.24 + 0.10 * beat_L2, -0.05)

        # Open, articulate hand shapes during beats
        pose.hand["Right Finger Spread"] = 0.22 + 0.18 * r_act
        pose.hand["Left Finger Spread"] = 0.20 + 0.15 * l_act
        pose.hand["Right Wrist Bend"] = 0.04 + 0.14 * r_act
        pose.hand["Left Wrist Bend"] = 0.04 + 0.12 * l_act

        pose.face["Expr_Speaking"] = 0.45 + 0.25 * max(r_act, l_act)
        pose.face["Expr_Happy"] = 0.32
        pose.face["Expr_Confident"] = 0.20

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[44])
    return frames


def generate_teacher_emphasize_key_point(solver: PoseGroundSolver) -> List[FramePose]:
    """1.83s (44 frames @ 24fps) one-shot 3-phase emphasis beat: anticipation -> strike -> hold -> settle."""
    n_frames = 44
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        # Phase 1: anticipation lift (0..0.24)
        antic = pulse_window(u, 0.0, 0.18, 0.34)
        # Phase 2-3: decisive strike & hold (0.20..0.72) -> smooth settle (0.72..1.0)
        strike = plateau_window(u, 0.18, 0.34, 0.70, 0.98)
        impact_accent = pulse_window(u, 0.24, 0.35, 0.50)

        pose.pelvis_loc = (0.0, 0.0, 0.018 * strike - 0.008 * antic)
        pose.rot["NOVA_pelvis"] = (0.022 * strike - 0.010 * antic, 0.0, 0.0)
        pose.rot["NOVA_spine"] = (0.022 + 0.058 * strike - 0.025 * antic, 0.0, 0.0)
        pose.rot["NOVA_chest"] = (0.010 + 0.045 * strike - 0.020 * antic, 0.0, 0.0)
        pose.rot["NOVA_neck"] = (-0.008 + 0.025 * strike - 0.020 * antic, 0.0, 0.0)
        pose.rot["NOVA_head"] = (0.004 + 0.085 * strike - 0.035 * antic + 0.025 * impact_accent, 0.0, 0.0)

        # Slight knee loading on strike
        pose.rot["NOVA_thigh_L"] = (-0.058 - 0.035 * strike, 0.0, -0.012)
        pose.rot["NOVA_shin_L"] = (0.115 + 0.070 * strike, 0.0, 0.0)
        pose.rot["NOVA_thigh_R"] = (-0.058 - 0.035 * strike, 0.0, 0.012)
        pose.rot["NOVA_shin_R"] = (0.115 + 0.070 * strike, 0.0, 0.0)

        # Arms lift on anticipation, then strike forward & slightly outward with open palms
        pose.rot["NOVA_shoulder_L"] = (0.0, 0.0, -0.012 - 0.045 * antic - 0.025 * strike)
        pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.012 + 0.045 * antic + 0.025 * strike)

        pose.rot["NOVA_upper_arm_L"] = (-0.42 * antic - 0.52 * strike, 0.12 * strike, -0.06 - 0.12 * strike)
        pose.rot["NOVA_upper_arm_R"] = (-0.42 * antic - 0.52 * strike, -0.12 * strike, 0.06 + 0.12 * strike)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 1.25 * antic - 0.85 * strike, -0.18 * strike, -0.02)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 1.25 * antic - 0.85 * strike, 0.18 * strike, 0.02)
        pose.rot["NOVA_hand_L"] = (0.18 * antic - 0.16 * strike, 0.28 * strike, -0.05 * strike)
        pose.rot["NOVA_hand_R"] = (0.18 * antic - 0.16 * strike, -0.28 * strike, 0.05 * strike)

        pose.hand["Left Finger Spread"] = 0.18 + 0.24 * strike
        pose.hand["Right Finger Spread"] = 0.18 + 0.24 * strike
        pose.face["Expr_Confident"] = 0.55 * strike
        pose.face["Expr_Speaking"] = 0.45 * strike
        pose.face["Expr_Happy"] = 0.25 * strike

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    return frames


def generate_teacher_enumerate_points_1_2_3(solver: PoseGroundSolver) -> List[FramePose]:
    """3.0s (72 frames @ 24fps) sequential 3-beat enumeration gesture across classroom space."""
    n_frames = 72
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        overall = plateau_window(u, 0.04, 0.14, 0.84, 0.98)
        b1 = pulse_window(u, 0.08, 0.22, 0.38)
        b2 = pulse_window(u, 0.34, 0.48, 0.64)
        b3 = pulse_window(u, 0.60, 0.74, 0.90)

        # Horizontal sweep from left-center (-1) -> center (0) -> right (+1)
        pan = -0.8 * b1 + 0.0 * b2 + 0.9 * b3
        beat_pulse = b1 + b2 + b3

        pose.pelvis_loc = (-0.018 * pan, 0.0, 0.010 * overall)
        pose.rot["NOVA_pelvis"] = (0.010 * overall, 0.0, -0.05 * pan)
        pose.rot["NOVA_spine"] = (0.022 + 0.022 * overall, 0.0, -0.07 * pan)
        pose.rot["NOVA_chest"] = (0.010 + 0.018 * overall, 0.0, -0.09 * pan)
        pose.rot["NOVA_neck"] = (-0.008, 0.0, -0.06 * pan)
        pose.rot["NOVA_head"] = (0.004 + 0.035 * beat_pulse, 0.0, -0.08 * pan)

        # Right hand marks 3 distinct spatial points with crisp downward wrist accents
        pose.rot["NOVA_upper_arm_R"] = (
            -0.46 * overall - 0.14 * beat_pulse,
            -0.18 * overall - 0.18 * pan,
            0.06 + 0.16 * max(0.0, pan),
        )
        pose.rot["NOVA_forearm_R"] = (
            -0.135 - 1.15 * overall + 0.18 * beat_pulse,
            0.22 * overall,
            0.02,
        )
        pose.rot["NOVA_hand_R"] = (-0.18 * beat_pulse, -0.25 * overall, 0.12 * pan)

        # Left hand holds steady supportive framing
        pose.rot["NOVA_upper_arm_L"] = (-0.22 * overall, 0.08 * overall, -0.055)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.68 * overall, -0.14 * overall, -0.015)

        pose.hand["Right Finger Spread"] = 0.18 + 0.22 * beat_pulse
        pose.hand["Right Wrist Bend"] = 0.04 + 0.18 * beat_pulse
        pose.face["Expr_Speaking"] = 0.50 * overall
        pose.face["Expr_Confident"] = 0.35 * overall

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[32])
    return frames


def generate_teacher_compare_concepts_lr(solver: PoseGroundSolver) -> List[FramePose]:
    """2.67s (64 frames @ 24fps) weighs Concept A (left palm) vs Concept B (right palm) -> synthesis."""
    n_frames = 64
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        left_side = plateau_window(u, 0.06, 0.20, 0.42, 0.56)
        right_side = plateau_window(u, 0.42, 0.56, 0.76, 0.90)
        both_synth = pulse_window(u, 0.72, 0.84, 0.98)
        net = left_side - right_side

        pose.pelvis_loc = (0.024 * net, 0.0, 0.010 * (left_side + right_side + both_synth))
        pose.rot["NOVA_pelvis"] = (0.010, -0.018 * net, 0.055 * net)
        pose.rot["NOVA_spine"] = (0.028, 0.014 * net, 0.065 * net)
        pose.rot["NOVA_chest"] = (0.016, 0.012 * net, 0.075 * net)
        pose.rot["NOVA_head"] = (0.012 + 0.025 * both_synth, 0.03 * net, 0.085 * net)

        l_act = left_side + 0.85 * both_synth
        r_act = right_side + 0.85 * both_synth

        pose.rot["NOVA_upper_arm_L"] = (-0.48 * l_act, 0.16 * l_act, -0.06 - 0.14 * left_side)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 1.05 * l_act, -0.24 * l_act, -0.02)
        pose.rot["NOVA_hand_L"] = (-0.10 * l_act, 0.34 * l_act, -0.04)

        pose.rot["NOVA_upper_arm_R"] = (-0.48 * r_act, -0.16 * r_act, 0.06 + 0.14 * right_side)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 1.05 * r_act, 0.24 * r_act, 0.02)
        pose.rot["NOVA_hand_R"] = (-0.10 * r_act, -0.34 * r_act, 0.04)

        pose.hand["Left Finger Spread"] = 0.18 + 0.22 * l_act
        pose.hand["Right Finger Spread"] = 0.18 + 0.22 * r_act
        pose.face["Expr_Speaking"] = 0.45 * (l_act + r_act) * 0.5
        pose.face["Expr_Curious"] = 0.25 * abs(net)
        pose.face["Expr_Confident"] = 0.35 * both_synth

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[28])
    return frames


def generate_teacher_present_open_hands(solver: PoseGroundSolver) -> List[FramePose]:
    """2.0s (48 frames @ 24fps) warm two-hand open presentation gesture."""
    n_frames = 48
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()
        env = plateau_window(u, 0.06, 0.30, 0.68, 0.96)

        pose.pelvis_loc = (0.0, 0.0, 0.014 * env)
        pose.rot["NOVA_pelvis"] = (0.012 * env, 0.0, 0.0)
        pose.rot["NOVA_spine"] = (0.022 + 0.032 * env, 0.0, 0.0)
        pose.rot["NOVA_chest"] = (0.010 + 0.028 * env, 0.0, 0.0)
        pose.rot["NOVA_head"] = (0.004 + 0.022 * env, 0.0, 0.0)

        pose.rot["NOVA_shoulder_L"] = (0.0, 0.0, -0.012 - 0.035 * env)
        pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.012 + 0.035 * env)
        pose.rot["NOVA_upper_arm_L"] = (-0.42 * env, 0.14 * env, -0.05 - 0.16 * env)
        pose.rot["NOVA_upper_arm_R"] = (-0.42 * env, -0.14 * env, 0.05 + 0.16 * env)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.92 * env, -0.28 * env, -0.02)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.92 * env, 0.28 * env, 0.02)
        pose.rot["NOVA_hand_L"] = (-0.12 * env, 0.36 * env, -0.06 * env)
        pose.rot["NOVA_hand_R"] = (-0.12 * env, -0.36 * env, 0.06 * env)

        pose.hand["Left Finger Spread"] = 0.18 + 0.26 * env
        pose.hand["Right Finger Spread"] = 0.18 + 0.26 * env
        pose.face["Expr_Happy"] = 0.48 * env
        pose.face["Expr_Confident"] = 0.38 * env

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[22])
    return frames


def generate_teacher_encourage_and_nod(solver: PoseGroundSolver) -> List[FramePose]:
    """1.92s (46 frames @ 24fps) supportive double nod & encouraging affirmation gesture."""
    n_frames = 46
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()
        env = plateau_window(u, 0.06, 0.26, 0.70, 0.96)
        nod1 = pulse_window(u, 0.14, 0.28, 0.44)
        nod2 = pulse_window(u, 0.44, 0.58, 0.74)

        pose.pelvis_loc = (-0.014 * env, 0.0, 0.012 * env)
        pose.rot["NOVA_pelvis"] = (0.012 * env, 0.012 * env, 0.0)
        pose.rot["NOVA_spine"] = (0.022 + 0.035 * env, -0.010 * env, 0.0)
        pose.rot["NOVA_chest"] = (0.010 + 0.028 * env, -0.008 * env, 0.0)
        pose.rot["NOVA_neck"] = (-0.008 + 0.032 * (nod1 + nod2), 0.0, 0.0)
        pose.rot["NOVA_head"] = (0.004 + 0.085 * nod1 + 0.070 * nod2, 0.018 * env, 0.0)

        pose.rot["NOVA_upper_arm_R"] = (-0.38 * env, -0.12 * env, 0.05 + 0.08 * env)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.88 * env, 0.24 * env, 0.02)
        pose.rot["NOVA_hand_R"] = (-0.08 * env, -0.30 * env, 0.04)

        pose.rot["NOVA_upper_arm_L"] = (-0.22 * env, 0.08 * env, -0.05 - 0.04 * env)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.62 * env, -0.16 * env, -0.02)

        pose.face["Expr_Happy"] = 0.65 * env
        pose.face["Expr_Confident"] = 0.25 * env

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[20])
    return frames


# ==============================================================================
# CATEGORY D: CLASSROOM BOARD WORK & POINTING
# ==============================================================================


def generate_teacher_point_board_upper_right(solver: PoseGroundSolver) -> List[FramePose]:
    """2.25s (54 frames @ 24fps) open-stance turn toward board and index-point to upper-right zone."""
    n_frames = 54
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        body_env = plateau_window(u, 0.04, 0.24, 0.74, 0.96)
        arm_env = plateau_window(u, 0.10, 0.32, 0.72, 0.94)
        # Head looks at board during reach (0.10..0.48), glances back at class (0.48..0.78), then returns
        board_look = pulse_window(u, 0.06, 0.26, 0.52)
        class_check = pulse_window(u, 0.44, 0.62, 0.84)

        pose.pelvis_loc = (-0.028 * body_env, 0.0, 0.015 * body_env)
        pose.rot["NOVA_pelvis"] = (0.010 * body_env, 0.015 * body_env, -0.34 * body_env)
        pose.rot["NOVA_spine"] = (0.022 - 0.025 * body_env, -0.012 * body_env, -0.18 * body_env)
        pose.rot["NOVA_chest"] = (0.010 - 0.030 * body_env, -0.010 * body_env, -0.18 * body_env)
        pose.rot["NOVA_neck"] = (-0.008 - 0.08 * board_look, 0.0, -0.16 * board_look + 0.22 * class_check)
        pose.rot["NOVA_head"] = (0.004 - 0.14 * board_look + 0.02 * class_check, 0.0, -0.20 * board_look + 0.30 * class_check)

        # Right arm raises cleanly to upper-right board target
        pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.012 + 0.085 * arm_env)
        pose.rot["NOVA_upper_arm_R"] = (-1.42 * arm_env, -0.18 * arm_env, 0.05 + 0.24 * arm_env)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.28 * arm_env, 0.18 * arm_env, 0.02)
        pose.rot["NOVA_hand_R"] = (-0.08 * arm_env, -0.12 * arm_env, 0.06 * arm_env)

        # Left arm stays relaxed at side/waist
        pose.rot["NOVA_upper_arm_L"] = (-0.12 * body_env, 0.04 * body_env, -0.05)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.25 * body_env, -0.06 * body_env, -0.015)

        # Crisp index-finger pointing hand shape on Right hand
        pose.hand["Right Index Curl"] = 0.02 * arm_env + 0.06 * (1.0 - arm_env)
        pose.hand["Right Middle Curl"] = 0.08 + 0.60 * arm_env
        pose.hand["Right Ring Curl"] = 0.09 + 0.65 * arm_env
        pose.hand["Right Pinky Curl"] = 0.11 + 0.70 * arm_env
        pose.hand["Right Thumb Curl"] = 0.08 + 0.35 * arm_env
        pose.hand["Right Thumb Opposition"] = 0.17 + 0.25 * arm_env

        pose.face["Expr_Confident"] = 0.38 * body_env
        pose.face["Expr_Speaking"] = 0.35 * class_check

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True, yaw_R=-0.16 * body_env)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[26])
    return frames


def generate_teacher_point_board_middle_left(solver: PoseGroundSolver) -> List[FramePose]:
    """2.25s (54 frames @ 24fps) open-stance turn toward left board and index-point to middle-left zone."""
    n_frames = 54
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        body_env = plateau_window(u, 0.04, 0.24, 0.74, 0.96)
        arm_env = plateau_window(u, 0.10, 0.32, 0.72, 0.94)
        board_look = pulse_window(u, 0.06, 0.26, 0.52)
        class_check = pulse_window(u, 0.44, 0.62, 0.84)

        pose.pelvis_loc = (0.028 * body_env, 0.0, 0.015 * body_env)
        pose.rot["NOVA_pelvis"] = (0.010 * body_env, -0.015 * body_env, 0.34 * body_env)
        pose.rot["NOVA_spine"] = (0.022 - 0.012 * body_env, 0.012 * body_env, 0.18 * body_env)
        pose.rot["NOVA_chest"] = (0.010 - 0.015 * body_env, 0.010 * body_env, 0.18 * body_env)
        pose.rot["NOVA_neck"] = (-0.008 - 0.03 * board_look, 0.0, 0.16 * board_look - 0.22 * class_check)
        pose.rot["NOVA_head"] = (0.004 - 0.06 * board_look + 0.02 * class_check, 0.0, 0.20 * board_look - 0.30 * class_check)

        # Left arm extends smoothly to middle-left board height
        pose.rot["NOVA_shoulder_L"] = (0.0, 0.0, -0.012 - 0.065 * arm_env)
        pose.rot["NOVA_upper_arm_L"] = (-1.12 * arm_env, 0.16 * arm_env, -0.05 - 0.22 * arm_env)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.32 * arm_env, -0.18 * arm_env, -0.02)
        pose.rot["NOVA_hand_L"] = (-0.06 * arm_env, 0.12 * arm_env, -0.06 * arm_env)

        pose.rot["NOVA_upper_arm_R"] = (-0.12 * body_env, -0.04 * body_env, 0.05)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.25 * body_env, 0.06 * body_env, 0.015)

        # Crisp index-finger pointing hand shape on Left hand
        pose.hand["Left Index Curl"] = 0.02 * arm_env + 0.06 * (1.0 - arm_env)
        pose.hand["Left Middle Curl"] = 0.08 + 0.60 * arm_env
        pose.hand["Left Ring Curl"] = 0.09 + 0.65 * arm_env
        pose.hand["Left Pinky Curl"] = 0.11 + 0.70 * arm_env
        pose.hand["Left Thumb Curl"] = 0.08 + 0.35 * arm_env
        pose.hand["Left Thumb Opposition"] = 0.17 + 0.25 * arm_env

        pose.face["Expr_Confident"] = 0.38 * body_env
        pose.face["Expr_Speaking"] = 0.35 * class_check

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True, yaw_L=0.16 * body_env)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[26])
    return frames


def generate_teacher_write_board_phrase(solver: PoseGroundSolver) -> List[FramePose]:
    """3.17s (76 frames @ 24fps) turns toward board and writes 3 horizontal strokes with precision grip."""
    n_frames = 76
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        turn_env = plateau_window(u, 0.04, 0.20, 0.80, 0.96)
        write_env = plateau_window(u, 0.16, 0.26, 0.74, 0.86)
        # 3 left-to-right writing strokes during u in [0.22, 0.76]
        stroke_u = clamp((u - 0.22) / 0.54, 0.0, 1.0)
        sweep_lr = -0.5 + stroke_u  # -0.5 -> +0.5
        letter_osc = math.sin(stroke_u * math.pi * 10.0) * write_env

        pose.pelvis_loc = (-0.035 * sweep_lr * write_env, 0.0, 0.025 * turn_env)
        pose.rot["NOVA_pelvis"] = (0.015 * turn_env, 0.0, -0.62 * turn_env - 0.08 * sweep_lr * write_env)
        pose.rot["NOVA_spine"] = (0.022 + 0.02 * turn_env, 0.0, -0.22 * turn_env - 0.06 * sweep_lr * write_env)
        pose.rot["NOVA_chest"] = (0.010 + 0.02 * turn_env, 0.0, -0.22 * turn_env - 0.06 * sweep_lr * write_env)
        pose.rot["NOVA_neck"] = (-0.008 - 0.03 * write_env, 0.0, -0.14 * turn_env)
        pose.rot["NOVA_head"] = (0.004 - 0.04 * write_env + 0.015 * letter_osc, 0.0, -0.16 * turn_env - 0.08 * sweep_lr * write_env)

        # Right arm raised at chest/shoulder height performing fine writing strokes
        pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.012 + 0.055 * turn_env)
        pose.rot["NOVA_upper_arm_R"] = (
            -0.96 * turn_env - 0.04 * letter_osc,
            -0.24 * turn_env - 0.18 * sweep_lr * write_env,
            0.05 + 0.18 * turn_env + 0.12 * sweep_lr * write_env,
        )
        pose.rot["NOVA_forearm_R"] = (
            -0.135 - 1.18 * turn_env + 0.08 * letter_osc,
            0.26 * turn_env,
            0.02,
        )
        pose.rot["NOVA_hand_R"] = (
            -0.12 * turn_env + 0.09 * letter_osc,
            -0.18 * turn_env,
            0.06 * sweep_lr * write_env,
        )

        # Left arm relaxed behind/side
        pose.rot["NOVA_upper_arm_L"] = (0.06 * turn_env, 0.04 * turn_env, -0.05)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.22 * turn_env, -0.06 * turn_env, -0.015)

        # Precision pen/stylus grip
        pose.hand["Right Index Curl"] = 0.06 + 0.24 * turn_env
        pose.hand["Right Middle Curl"] = 0.08 + 0.44 * turn_env
        pose.hand["Right Ring Curl"] = 0.09 + 0.58 * turn_env
        pose.hand["Right Pinky Curl"] = 0.11 + 0.64 * turn_env
        pose.hand["Right Thumb Curl"] = 0.08 + 0.28 * turn_env
        pose.hand["Right Thumb Opposition"] = 0.17 + 0.34 * turn_env

        pose.face["Expr_Confident"] = 0.35 * turn_env
        pose.face["Expr_Thinking"] = 0.22 * write_env

        solver.solve_planted_feet(
            pose, plant_L=True, plant_R=True,
            yaw_L=-0.22 * turn_env, yaw_R=-0.42 * turn_env,
        )
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[56])
    return frames


def generate_teacher_step_back_review_board(solver: PoseGroundSolver) -> List[FramePose]:
    """2.17s (52 frames @ 24fps) half-step back from board, inspect thoughtfully, nod, and face class."""
    n_frames = 52
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        step_back = plateau_window(u, 0.04, 0.30, 0.72, 0.96)
        step_lift = pulse_window(u, 0.06, 0.18, 0.30) + pulse_window(u, 0.72, 0.84, 0.96)
        nod = pulse_window(u, 0.42, 0.54, 0.66)

        # Step backward (+Y world -> negative pelvis.location[2]) by 0.20m and angle slightly toward board
        pose.pelvis_loc = (0.025 * step_back, 0.0, -0.20 * step_back)
        pose.rot["NOVA_pelvis"] = (0.008, -0.015 * step_back, -0.26 * step_back)
        pose.rot["NOVA_spine"] = (0.022, 0.012 * step_back, -0.12 * step_back)
        pose.rot["NOVA_chest"] = (0.010, 0.010 * step_back, -0.10 * step_back)
        pose.rot["NOVA_head"] = (0.004 - 0.06 * step_back + 0.075 * nod, 0.02 * step_back, -0.14 * step_back)

        pose.rot["NOVA_thigh_R"] = (-0.058 - 0.16 * step_lift, 0.0, 0.012)
        pose.rot["NOVA_shin_R"] = (0.115 + 0.34 * step_lift, 0.0, 0.0)
        pose.rot["NOVA_thigh_L"] = (-0.058 - 0.10 * step_lift, 0.0, -0.012)
        pose.rot["NOVA_shin_L"] = (0.115 + 0.22 * step_lift, 0.0, 0.0)

        # Right hand rises to thoughtful chin/chest review pose
        pose.rot["NOVA_upper_arm_R"] = (-0.54 * step_back, -0.18 * step_back, 0.05 - 0.18 * step_back)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 1.56 * step_back, 0.24 * step_back, 0.02)
        pose.rot["NOVA_hand_R"] = (-0.14 * step_back, -0.16 * step_back, 0.08 * step_back)

        pose.rot["NOVA_upper_arm_L"] = (-0.18 * step_back, 0.10 * step_back, -0.05)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.85 * step_back, -0.15 * step_back, -0.02)

        pose.face["Expr_Thinking"] = 0.45 * step_back * (1.0 - nod)
        pose.face["Expr_Happy"] = 0.42 * nod + 0.20 * step_back

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True, yaw_R=-0.18 * step_back)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[34])
    return frames


# ==============================================================================
# CATEGORY E: LISTENING, THINKING & STUDENT INTERACTION
# ==============================================================================


def generate_teacher_listen_attentive_loop(solver: PoseGroundSolver) -> List[FramePose]:
    """4.0s (97 frames @ 24fps) active listening loop with head tilt & periodic nods."""
    n_frames = 97
    period = n_frames - 1
    frames: List[FramePose] = []

    for i in range(n_frames):
        phi = (i % period) / float(period)
        pose = make_base_standing_pose()

        b = breath_wave(phi)
        nod1 = pulse_window(phi, 0.20, 0.29, 0.40)
        nod2 = pulse_window(phi, 0.64, 0.73, 0.84)
        sway = math.sin(2.0 * math.pi * phi)

        pose.pelvis_loc = (0.015 * sway, 0.0, 0.008)
        pose.rot["NOVA_pelvis"] = (0.010, -0.014 * sway, 0.0)
        pose.rot["NOVA_spine"] = (0.032 + 0.012 * b, 0.010 * sway, 0.0)
        pose.rot["NOVA_chest"] = (0.018 + 0.016 * b, 0.008 * sway, 0.0)
        pose.rot["NOVA_neck"] = (-0.012 + 0.028 * (nod1 + nod2), 0.028, 0.02 * sway)
        pose.rot["NOVA_head"] = (-0.015 + 0.068 * (nod1 + nod2), 0.055 + 0.015 * sway, 0.035)

        pose.rot["NOVA_upper_arm_L"] = (-0.18, 0.10, -0.055)
        pose.rot["NOVA_upper_arm_R"] = (-0.18, -0.10, 0.055)
        pose.rot["NOVA_forearm_L"] = (-0.82 - 0.025 * b, -0.16, -0.02)
        pose.rot["NOVA_forearm_R"] = (-0.82 - 0.025 * b, 0.16, 0.02)

        pose.face["Expr_Listening"] = 0.62
        pose.face["Expr_Happy"] = 0.26
        pose.face["Expr_Curious"] = 0.18

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[48])
    return frames


def generate_teacher_think_hand_chin(solver: PoseGroundSolver) -> List[FramePose]:
    """2.67s (64 frames @ 24fps) reflective thinking pose with hand near chin & upward-left gaze."""
    n_frames = 64
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        env = plateau_window(u, 0.05, 0.25, 0.74, 0.96)
        arm = plateau_window(u, 0.08, 0.30, 0.72, 0.94)

        pose.pelvis_loc = (-0.026 * env, 0.0, -0.006 * env)
        pose.rot["NOVA_pelvis"] = (0.004, 0.024 * env, 0.03 * env)
        pose.rot["NOVA_spine"] = (0.022, -0.018 * env, -0.02 * env)
        pose.rot["NOVA_chest"] = (0.010, -0.015 * env, -0.02 * env)
        pose.rot["NOVA_neck"] = (-0.025 * env, 0.035 * env, 0.05 * env)
        pose.rot["NOVA_head"] = (-0.065 * env, 0.065 * env, 0.085 * env)

        # Left forearm folds horizontally across waist supporting right elbow
        pose.rot["NOVA_upper_arm_L"] = (-0.22 * arm, 0.18 * arm, -0.05 + 0.14 * arm)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 1.32 * arm, -0.22 * arm, -0.02)

        # Right hand rises to chin
        pose.rot["NOVA_upper_arm_R"] = (-0.74 * arm, -0.24 * arm, 0.05 - 0.28 * arm)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 1.84 * arm, 0.30 * arm, 0.02)
        pose.rot["NOVA_hand_R"] = (-0.20 * arm, -0.14 * arm, 0.12 * arm)

        pose.hand["Right Index Curl"] = 0.06 + 0.10 * arm
        pose.hand["Right Middle Curl"] = 0.08 + 0.52 * arm
        pose.hand["Right Ring Curl"] = 0.09 + 0.60 * arm
        pose.hand["Right Pinky Curl"] = 0.11 + 0.65 * arm
        pose.hand["Right Thumb Opposition"] = 0.17 + 0.25 * arm

        pose.face["Expr_Thinking"] = 0.72 * env
        pose.face["Expr_Curious"] = 0.20 * env

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[22, 50])
    return frames


def generate_teacher_invite_student_question(solver: PoseGroundSolver) -> List[FramePose]:
    """2.08s (50 frames @ 24fps) open-palm invitation toward a student with curious expression."""
    n_frames = 50
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()
        env = plateau_window(u, 0.06, 0.28, 0.70, 0.96)

        pose.pelvis_loc = (-0.016 * env, 0.0, 0.016 * env)
        pose.rot["NOVA_pelvis"] = (0.014 * env, 0.012 * env, -0.14 * env)
        pose.rot["NOVA_spine"] = (0.022 + 0.032 * env, -0.010 * env, -0.08 * env)
        pose.rot["NOVA_chest"] = (0.010 + 0.025 * env, -0.008 * env, -0.08 * env)
        pose.rot["NOVA_head"] = (-0.015 * env, 0.035 * env, -0.12 * env)

        pose.rot["NOVA_upper_arm_R"] = (-0.56 * env, -0.18 * env, 0.05 + 0.14 * env)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.86 * env, 0.28 * env, 0.02)
        pose.rot["NOVA_hand_R"] = (-0.14 * env, -0.38 * env, 0.06 * env)

        pose.rot["NOVA_upper_arm_L"] = (-0.18 * env, 0.08 * env, -0.05)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.58 * env, -0.14 * env, -0.015)

        pose.hand["Right Finger Spread"] = 0.18 + 0.26 * env
        pose.face["Expr_Curious"] = 0.55 * env
        pose.face["Expr_Listening"] = 0.45 * env
        pose.face["Expr_Happy"] = 0.28 * env

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[24])
    return frames


def generate_teacher_warm_greeting_wave(solver: PoseGroundSolver) -> List[FramePose]:
    """2.17s (52 frames @ 24fps) natural classroom greeting wave with elbow-to-wrist follow-through."""
    n_frames = 52
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        lift_env = plateau_window(u, 0.04, 0.22, 0.74, 0.96)
        wave_env = plateau_window(u, 0.16, 0.26, 0.68, 0.80)
        wave_osc = math.sin((u - 0.18) * math.pi * 6.5) * wave_env
        wrist_lag = math.sin((u - 0.22) * math.pi * 6.5) * wave_env

        pose.pelvis_loc = (-0.018 * lift_env, 0.0, 0.012 * lift_env)
        pose.rot["NOVA_pelvis"] = (0.010 * lift_env, 0.016 * lift_env, -0.05 * lift_env)
        pose.rot["NOVA_spine"] = (0.022 + 0.022 * lift_env, -0.012 * lift_env, 0.0)
        pose.rot["NOVA_chest"] = (0.010 + 0.018 * lift_env, -0.010 * lift_env, 0.0)
        pose.rot["NOVA_head"] = (0.004 - 0.015 * lift_env, -0.035 * lift_env, -0.04 * lift_env)

        # Right arm raises to shoulder/head wave zone with 2.5 wave oscillations
        pose.rot["NOVA_shoulder_R"] = (0.0, 0.0, 0.012 + 0.075 * lift_env)
        pose.rot["NOVA_upper_arm_R"] = (-1.15 * lift_env, -0.22 * lift_env, 0.05 + 0.42 * lift_env + 0.14 * wave_osc)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 1.38 * lift_env + 0.24 * wave_osc, 0.20 * lift_env, 0.02)
        pose.rot["NOVA_hand_R"] = (-0.08 * lift_env, -0.18 * lift_env, 0.26 * wrist_lag)

        pose.hand["Right Finger Spread"] = 0.18 + 0.28 * lift_env
        pose.hand["Right Pinky Curl"] = 0.05
        pose.hand["Right Ring Curl"] = 0.04
        pose.hand["Right Middle Curl"] = 0.04
        pose.hand["Right Index Curl"] = 0.03

        pose.face["Expr_Happy"] = 0.78 * lift_env
        pose.face["Expr_Confident"] = 0.25 * lift_env

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[20])
    return frames


# ==============================================================================
# CATEGORY F: SEATED & SIT / STAND TRANSITIONS
# ==============================================================================


def generate_sit_down_transition(solver: PoseGroundSolver) -> List[FramePose]:
    """1.83s (44 frames @ 24fps) biomechanically balanced standing-to-seated transition."""
    n_frames = 44
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        # Descent curve (0.10 -> 0.82) with subtle cushion settle (0.82 -> 1.0)
        sit_u = smootherstep(clamp((u - 0.08) / 0.74, 0.0, 1.0))
        # Forward trunk counterbalance peaks mid-descent (u ~ 0.45) then returns upright once seated
        trunk_lean = pulse_window(u, 0.05, 0.46, 0.94)
        cushion = pulse_window(u, 0.74, 0.85, 1.0)

        # Hips shift backward (+Y -> negative pelvis.location[2]) by 0.25m while thighs flex to ~84 deg
        back_y = -0.25 * sit_u
        pose.pelvis_loc = (0.0, 0.0, back_y)

        # Thighs flex to -1.46 rad (~84 deg horizontal); shins flex to +1.44 rad so lower legs stay vertical
        thigh_x = -0.058 - 1.40 * sit_u - 0.03 * cushion
        shin_x = 0.115 + 1.32 * sit_u + 0.03 * cushion

        pose.rot["NOVA_thigh_L"] = (thigh_x, 0.0, -0.035 * sit_u - 0.012)
        pose.rot["NOVA_shin_L"] = (shin_x, 0.0, 0.0)
        pose.rot["NOVA_thigh_R"] = (thigh_x, 0.0, 0.035 * sit_u + 0.012)
        pose.rot["NOVA_shin_R"] = (shin_x, 0.0, 0.0)

        # Pelvis & spine pitch forward during descent to keep CoM over feet, then settle upright
        pose.rot["NOVA_pelvis"] = (0.004 + 0.16 * trunk_lean - 0.04 * sit_u, 0.0, 0.0)
        pose.rot["NOVA_spine"] = (0.022 + 0.24 * trunk_lean + 0.02 * sit_u, 0.0, 0.0)
        pose.rot["NOVA_chest"] = (0.010 + 0.18 * trunk_lean, 0.0, 0.0)
        pose.rot["NOVA_neck"] = (-0.008 - 0.14 * trunk_lean, 0.0, 0.0)
        pose.rot["NOVA_head"] = (0.004 - 0.18 * trunk_lean, 0.0, 0.0)

        # Arms reach slightly forward for balance during descent, then rest hands on thighs
        pose.rot["NOVA_upper_arm_L"] = (-0.36 * trunk_lean - 0.34 * sit_u, 0.10 * sit_u, -0.05 - 0.05 * sit_u)
        pose.rot["NOVA_upper_arm_R"] = (-0.36 * trunk_lean - 0.34 * sit_u, -0.10 * sit_u, 0.05 + 0.05 * sit_u)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.45 * trunk_lean - 0.72 * sit_u, -0.14 * sit_u, -0.02)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.45 * trunk_lean - 0.72 * sit_u, 0.14 * sit_u, 0.02)
        pose.rot["NOVA_hand_L"] = (0.14 * sit_u, 0.08, -0.02)
        pose.rot["NOVA_hand_R"] = (0.14 * sit_u, -0.08, 0.02)

        pose.face["Expr_Confident"] = 0.20
        pose.face["Expr_Happy"] = 0.18

        # Feet stay 100% planted flat on floor while pelvis lowers to seated height (~0.525m)!
        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[24])
    return frames


def generate_seated_idle_loop(solver: PoseGroundSolver) -> List[FramePose]:
    """2.0s seated idle loop matched to the transition endpoints, with breathing and subtle gaze."""
    n_frames = 49
    frames: List[FramePose] = []

    for i in range(n_frames):
        phase = i / float(n_frames - 1)
        breath = math.sin(2.0 * math.pi * phase)
        sway = math.sin(2.0 * math.pi * phase + 0.28)
        nod = math.sin(4.0 * math.pi * phase)

        pose = make_base_standing_pose()
        pose.pelvis_loc = (0.004 * sway, 0.0, -0.25)

        # Match the seated endpoint of NOVA_Human_Sit_Down_Transition.
        pose.rot["NOVA_pelvis"] = (-0.036 + 0.006 * breath, 0.003 * sway, 0.006 * sway)
        pose.rot["NOVA_thigh_L"] = (-1.458, 0.0, -0.047)
        pose.rot["NOVA_thigh_R"] = (-1.458, 0.0, 0.047)
        pose.rot["NOVA_shin_L"] = (1.435, 0.0, 0.0)
        pose.rot["NOVA_shin_R"] = (1.435, 0.0, 0.0)

        pose.rot["NOVA_spine"] = (0.042 + 0.014 * breath, 0.006 * sway, -0.005 * sway)
        pose.rot["NOVA_chest"] = (0.010 + 0.022 * breath, 0.003 * sway, 0.004 * sway)
        pose.rot["NOVA_neck"] = (-0.008 - 0.010 * breath, -0.006 * sway, 0.004 * sway)
        pose.rot["NOVA_head"] = (0.004 - 0.012 * nod, 0.012 * sway, -0.012 * sway)

        # Hands rest naturally over the upper thighs, with subtle finger motion.
        pose.rot["NOVA_upper_arm_L"] = (-0.34, 0.10, -0.10)
        pose.rot["NOVA_upper_arm_R"] = (-0.34, -0.10, 0.10)
        pose.rot["NOVA_forearm_L"] = (-0.855, -0.14, -0.02)
        pose.rot["NOVA_forearm_R"] = (-0.855, 0.14, 0.02)
        pose.rot["NOVA_hand_L"] = (0.14 + 0.012 * breath, 0.08, -0.02)
        pose.rot["NOVA_hand_R"] = (0.14 + 0.012 * breath, -0.08, 0.02)

        for side, prefix in (("L", "Left"), ("R", "Right")):
            pulse = 0.02 * math.sin(2.0 * math.pi * phase + (0.0 if side == "L" else math.pi))
            pose.hand[f"{prefix} Pinky Curl"] = 0.14 + pulse
            pose.hand[f"{prefix} Ring Curl"] = 0.12 + pulse * 0.8
            pose.hand[f"{prefix} Middle Curl"] = 0.11 + pulse * 0.7
            pose.hand[f"{prefix} Index Curl"] = 0.09 + pulse * 0.5
            pose.hand[f"{prefix} Thumb Curl"] = 0.10 + pulse * 0.4
            pose.hand[f"{prefix} Finger Spread"] = 0.12 + 0.01 * breath

        pose.face["Expr_Confident"] = 0.20
        pose.face["Expr_Happy"] = 0.10
        pose.face["Expr_Listening"] = 0.08

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[12, 36])
    return frames


def generate_stand_up_transition(solver: PoseGroundSolver) -> List[FramePose]:
    """1.75s (42 frames @ 24fps) biomechanically balanced seated-to-standing transition."""
    n_frames = 42
    frames: List[FramePose] = []

    for i in range(n_frames):
        u = i / float(n_frames - 1)
        pose = make_base_standing_pose()

        # Seated = 1.0 -> Standing = 0.0
        seated_amt = 1.0 - smootherstep(clamp((u - 0.16) / 0.68, 0.0, 1.0))
        # Forward momentum transfer ("nose over toes") peaks around u = 0.28 before hip extension
        trunk_lean = pulse_window(u, 0.0, 0.28, 0.78)
        top_settle = pulse_window(u, 0.72, 0.85, 1.0)

        back_y = -0.25 * seated_amt
        pose.pelvis_loc = (0.0, 0.0, back_y)

        thigh_x = -0.058 - 1.40 * seated_amt + 0.015 * top_settle
        shin_x = 0.115 + 1.32 * seated_amt - 0.025 * top_settle

        pose.rot["NOVA_thigh_L"] = (thigh_x, 0.0, -0.035 * seated_amt - 0.012)
        pose.rot["NOVA_shin_L"] = (shin_x, 0.0, 0.0)
        pose.rot["NOVA_thigh_R"] = (thigh_x, 0.0, 0.035 * seated_amt + 0.012)
        pose.rot["NOVA_shin_R"] = (shin_x, 0.0, 0.0)

        pose.rot["NOVA_pelvis"] = (0.004 + 0.20 * trunk_lean - 0.04 * seated_amt, 0.0, 0.0)
        pose.rot["NOVA_spine"] = (0.022 + 0.28 * trunk_lean + 0.02 * seated_amt, 0.0, 0.0)
        pose.rot["NOVA_chest"] = (0.010 + 0.22 * trunk_lean, 0.0, 0.0)
        pose.rot["NOVA_neck"] = (-0.008 - 0.16 * trunk_lean, 0.0, 0.0)
        pose.rot["NOVA_head"] = (0.004 - 0.20 * trunk_lean, 0.0, 0.0)

        pose.rot["NOVA_upper_arm_L"] = (-0.34 * seated_amt - 0.28 * trunk_lean, 0.10 * seated_amt, -0.05)
        pose.rot["NOVA_upper_arm_R"] = (-0.34 * seated_amt - 0.28 * trunk_lean, -0.10 * seated_amt, 0.05)
        pose.rot["NOVA_forearm_L"] = (-0.135 - 0.72 * seated_amt - 0.35 * trunk_lean, -0.14 * seated_amt, -0.02)
        pose.rot["NOVA_forearm_R"] = (-0.135 - 0.72 * seated_amt - 0.35 * trunk_lean, 0.14 * seated_amt, 0.02)

        pose.face["Expr_Confident"] = 0.24
        pose.face["Expr_Happy"] = 0.20

        solver.solve_planted_feet(pose, plant_L=True, plant_R=True)
        frames.append(pose)

    apply_natural_blinks([f.face for f in frames], blink_frames=[26])
    return frames


# ==============================================================================
# REGISTRY, VALIDATION & REPORT GENERATION
# ==============================================================================


@dataclass
class MotionSpec:
    name: str
    category: str
    is_loop: bool
    description: str
    builder_fn: Callable[[PoseGroundSolver], List[FramePose]]
    forward_stride_y: float = 0.0


def build_motion_catalog(solver: PoseGroundSolver) -> List[MotionSpec]:
    return [
        # Category A: Bipedal Locomotion & Turns (8)
        MotionSpec(
            name="NOVA_Human_Walk_InPlace_Loop",
            category="locomotion",
            is_loop=True,
            description="2-step natural bipedal walk cycle in place with heel-to-toe roll, pelvic list, counter-rotating torso, and opposite arm swing.",
            builder_fn=lambda s: generate_walk_cycle(s, forward_travel=False, n_frames=29)[0],
        ),
        MotionSpec(
            name="NOVA_Human_Walk_Forward_Cycle",
            category="locomotion",
            is_loop=True,
            description="2-step forward-traveling walk cycle (-Y, 1.08m stride) with ground-locked stance velocity and zero foot slip.",
            builder_fn=lambda s: generate_walk_cycle(s, forward_travel=True, n_frames=29)[0],
            forward_stride_y=1.08,
        ),
        MotionSpec(
            name="NOVA_Human_Walk_Start_Transition",
            category="locomotion",
            is_loop=False,
            description="Anticipatory weight shift left, subtle forward lean, and first right step from standing into stride.",
            builder_fn=generate_walk_start_transition,
        ),
        MotionSpec(
            name="NOVA_Human_Walk_Stop_Settle",
            category="locomotion",
            is_loop=False,
            description="Decelerating braking step, trailing foot close to shoulder-width stance, and natural vertical settle.",
            builder_fn=generate_walk_stop_settle,
        ),
        MotionSpec(
            name="NOVA_Human_Step_Side_Left",
            category="locomotion",
            is_loop=False,
            description="Natural lateral sidestep left (~0.34m) with counter-weight prep and clean two-step foot re-plant.",
            builder_fn=lambda s: generate_sidestep(s, direction="L"),
        ),
        MotionSpec(
            name="NOVA_Human_Step_Side_Right",
            category="locomotion",
            is_loop=False,
            description="Natural lateral sidestep right (~0.34m) with counter-weight prep and clean two-step foot re-plant.",
            builder_fn=lambda s: generate_sidestep(s, direction="R"),
        ),
        MotionSpec(
            name="NOVA_Human_Turn_InPlace_Left_90",
            category="locomotion",
            is_loop=False,
            description="Head-led +90 deg left pivot turn in place using two clean foot steps without ground sliding.",
            builder_fn=lambda s: generate_turn_in_place_90(s, direction="L"),
        ),
        MotionSpec(
            name="NOVA_Human_Turn_InPlace_Right_90",
            category="locomotion",
            is_loop=False,
            description="Head-led -90 deg right pivot turn in place using two clean foot steps without ground sliding.",
            builder_fn=lambda s: generate_turn_in_place_90(s, direction="R"),
        ),
        # Category B: Standing Idle, Weight Shifts & Posture (4)
        MotionSpec(
            name="NOVA_Human_Idle_Breathing_Sway_Loop",
            category="idle_posture",
            is_loop=True,
            description="5.0s organic breathing, figure-8 weight sway, knee micro-unlocking, finger drift, and coordinated blinks.",
            builder_fn=generate_idle_breathing_sway_loop,
        ),
        MotionSpec(
            name="NOVA_Human_Idle_Weight_Shift_Left_Right",
            category="idle_posture",
            is_loop=True,
            description="6.0s contrapposto weight shift from Left hip to Right hip and back with counter-tilting shoulders.",
            builder_fn=generate_idle_weight_shift_lr_loop,
        ),
        MotionSpec(
            name="NOVA_Human_Idle_Thoughtful_Posture_Shift",
            category="idle_posture",
            is_loop=False,
            description="Reflective posture shift folding left forearm across waist and raising right hand near chin.",
            builder_fn=generate_idle_thoughtful_posture_shift,
        ),
        MotionSpec(
            name="NOVA_Human_Idle_Attentive_Ready",
            category="idle_posture",
            is_loop=True,
            description="4.0s alert classroom ready-stance with poised hands and subtle responsive head nods.",
            builder_fn=generate_idle_attentive_ready_loop,
        ),
        # Category C: Teacher Explaining, Gesturing & Emphasis (6)
        MotionSpec(
            name="NOVA_Teacher_Human_Explain_Conversational_Loop",
            category="teacher_gestures",
            is_loop=True,
            description="4.0s asymmetric conversational explaining loop with R-lead/L-support beat phrasing and classroom scan.",
            builder_fn=generate_teacher_explain_conversational_loop,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Emphasize_Key_Point",
            category="teacher_gestures",
            is_loop=False,
            description="3-phase pedagogical emphasis beat: anticipation lift, two-hand open-palm strike, hold, and settle.",
            builder_fn=generate_teacher_emphasize_key_point,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Enumerate_Points_1_2_3",
            category="teacher_gestures",
            is_loop=False,
            description="Sequential 3-beat enumeration gesture across left, center, and right classroom zones.",
            builder_fn=generate_teacher_enumerate_points_1_2_3,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Compare_Concepts_Left_Right",
            category="teacher_gestures",
            is_loop=False,
            description="Contrasts Concept A on left open palm against Concept B on right open palm before two-hand synthesis.",
            builder_fn=generate_teacher_compare_concepts_lr,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Present_Open_Hands",
            category="teacher_gestures",
            is_loop=False,
            description="Welcoming two-hand open presentation with soft wrist supination and confident expression.",
            builder_fn=generate_teacher_present_open_hands,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Encourage_And_Nod",
            category="teacher_gestures",
            is_loop=False,
            description="Supportive double head nod with warm open-palm affirmation and smile.",
            builder_fn=generate_teacher_encourage_and_nod,
        ),
        # Category D: Classroom Board Work & Pointing (4)
        MotionSpec(
            name="NOVA_Teacher_Human_Point_Board_Upper_Right",
            category="board_work",
            is_loop=False,
            description="Open-stance turn toward board with index-finger point to upper-right board zone and gaze check.",
            builder_fn=generate_teacher_point_board_upper_right,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Point_Board_Middle_Left",
            category="board_work",
            is_loop=False,
            description="Open-stance turn toward left board with index-finger point to middle-left zone and gaze check.",
            builder_fn=generate_teacher_point_board_middle_left,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Write_Board_Phrase",
            category="board_work",
            is_loop=False,
            description="Turns toward board with precision stylus grip and executes 3 horizontal writing strokes.",
            builder_fn=generate_teacher_write_board_phrase,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Step_Back_Review_Board",
            category="board_work",
            is_loop=False,
            description="Steps back from board, inspects work thoughtfully with hand near chin, nods, and faces class.",
            builder_fn=generate_teacher_step_back_review_board,
        ),
        # Category E: Listening, Thinking & Student Interaction (4)
        MotionSpec(
            name="NOVA_Teacher_Human_Listen_Attentive_Loop",
            category="interaction",
            is_loop=True,
            description="4.0s active listening loop with slight head tilt, periodic acknowledgement nods, and attentive gaze.",
            builder_fn=generate_teacher_listen_attentive_loop,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Think_Hand_Chin",
            category="interaction",
            is_loop=False,
            description="Reflective pause with right hand near chin, left arm across waist, and upward-left gaze.",
            builder_fn=generate_teacher_think_hand_chin,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Invite_Student_Question",
            category="interaction",
            is_loop=False,
            description="Turns toward student with open-palm invitation and curious/listening facial expression.",
            builder_fn=generate_teacher_invite_student_question,
        ),
        MotionSpec(
            name="NOVA_Teacher_Human_Warm_Greeting_Wave",
            category="interaction",
            is_loop=False,
            description="Friendly classroom greeting wave with elbow-to-wrist follow-through and warm smile.",
            builder_fn=generate_teacher_warm_greeting_wave,
        ),
        # Category F: Seated & Sit/Stand Transitions (2)
        MotionSpec(
            name="NOVA_Human_Seated_Idle_Loop",
            category="seated_transitions",
            is_loop=True,
            description="2.0s seated breathing/listening loop matched to the sit/stand transition pose, with natural hand and gaze motion.",
            builder_fn=generate_seated_idle_loop,
        ),
        MotionSpec(
            name="NOVA_Human_Sit_Down_Transition",
            category="seated_transitions",
            is_loop=False,
            description="Balanced standing-to-seated transition with dynamic forward trunk counterbalance and planted feet.",
            builder_fn=generate_sit_down_transition,
        ),
        MotionSpec(
            name="NOVA_Human_Stand_Up_Transition",
            category="seated_transitions",
            is_loop=False,
            description="Balanced seated-to-standing transition with nose-over-toes momentum transfer and smooth vertical settle.",
            builder_fn=generate_stand_up_transition,
        ),
    ]


def validate_action(
    rig: bpy.types.Object,
    face_obj: bpy.types.Object,
    solver: PoseGroundSolver,
    act: bpy.types.Action,
    spec: MotionSpec,
    scene: bpy.types.Scene,
) -> Dict[str, object]:
    """Evaluate action across sampled and dense frames in Blender and audit kinematics."""
    obj_slot = next((s for s in act.slots if s.target_id_type == "OBJECT"), None)
    key_slot = next((s for s in act.slots if s.target_id_type == "KEY"), None)
    if obj_slot is None or key_slot is None:
        raise RuntimeError(f"Action {act.name!r} missing required OBJECT or KEY slot")

    rig_anim = rig.animation_data_create()
    rig_anim.use_nla = False
    rig_anim.action = act
    rig_anim.action_slot = obj_slot

    sk = face_obj.data.shape_keys
    sk_anim = sk.animation_data_create()
    sk_anim.use_nla = False
    sk_anim.action = act
    sk_anim.action_slot = key_slot

    f_start = int(round(act.frame_start))
    f_end = int(round(act.frame_end))
    n_frames = f_end - f_start + 1

    # Dense evaluation across every frame to catch any mid-curve overshoot or ground clip
    min_sole_z_L = 999.0
    max_sole_z_L = -999.0
    min_sole_z_R = 999.0
    max_sole_z_R = -999.0
    min_knee_deg = 999.0
    pelvis_z_vals: List[float] = []
    pelvis_y_vals: List[float] = []
    pelvis_x_vals: List[float] = []

    sample_indices = sorted(
        set(
            [
                f_start,
                f_start + int(round(0.25 * (n_frames - 1))),
                f_start + int(round(0.50 * (n_frames - 1))),
                f_start + int(round(0.75 * (n_frames - 1))),
                f_end,
            ]
        )
    )
    sampled_poses: Dict[int, Dict[str, object]] = {}

    for f in range(f_start, f_end + 1):
        scene.frame_set(f)
        bpy.context.view_layer.update()

        pts_L = solver.sole_world_points("L")
        pts_R = solver.sole_world_points("R")
        zL = min(p.z for p in pts_L)
        zR = min(p.z for p in pts_R)
        min_sole_z_L = min(min_sole_z_L, zL)
        max_sole_z_L = max(max_sole_z_L, zL)
        min_sole_z_R = min(min_sole_z_R, zR)
        max_sole_z_R = max(max_sole_z_R, zR)

        knee_L_deg = math.degrees(rig.pose.bones["NOVA_shin_L"].rotation_euler.x)
        knee_R_deg = math.degrees(rig.pose.bones["NOVA_shin_R"].rotation_euler.x)
        min_knee_deg = min(min_knee_deg, knee_L_deg, knee_R_deg)

        p_head_world = (rig.matrix_world @ rig.pose.bones["NOVA_pelvis"].matrix).translation
        pelvis_x_vals.append(float(p_head_world.x))
        pelvis_y_vals.append(float(p_head_world.y))
        pelvis_z_vals.append(float(p_head_world.z))

        if f in sample_indices:
            sampled_poses[f] = {
                "pelvis_world_xyz": [round(p_head_world.x, 4), round(p_head_world.y, 4), round(p_head_world.z, 4)],
                "sole_L_min_z": round(zL, 5),
                "sole_R_min_z": round(zR, 5),
                "knee_L_deg": round(knee_L_deg, 2),
                "knee_R_deg": round(knee_R_deg, 2),
                "head_rot_deg": [
                    round(math.degrees(v), 2) for v in rig.pose.bones["NOVA_head"].rotation_euler
                ],
                "upper_arm_R_deg": [
                    round(math.degrees(v), 2) for v in rig.pose.bones["NOVA_upper_arm_R"].rotation_euler
                ],
            }

    # Verify loop closure if cyclic
    loop_closure_max_delta = 0.0
    if spec.is_loop:
        scene.frame_set(f_start)
        bpy.context.view_layer.update()
        start_rots = {b: tuple(rig.pose.bones[b].rotation_euler) for b in ALL_BONES}
        start_loc = tuple(rig.pose.bones["NOVA_pelvis"].location)
        start_sk = {k: float(sk.key_blocks[k].value) for k in FACE_KEYS}

        scene.frame_set(f_end)
        bpy.context.view_layer.update()
        for b in ALL_BONES:
            r1 = rig.pose.bones[b].rotation_euler
            for ax in range(3):
                loop_closure_max_delta = max(loop_closure_max_delta, abs(r1[ax] - start_rots[b][ax]))
        end_loc = rig.pose.bones["NOVA_pelvis"].location
        for ax in range(3):
            expected_end = start_loc[ax] + (spec.forward_stride_y if ax == 2 else 0.0)
            loop_closure_max_delta = max(loop_closure_max_delta, abs(end_loc[ax] - expected_end))
        for k in FACE_KEYS:
            loop_closure_max_delta = max(loop_closure_max_delta, abs(float(sk.key_blocks[k].value) - start_sk[k]))

    # Count F-curves across both slots
    layer = act.layers[0]
    strip = layer.strips[0]
    obj_fcurves = len(strip.channelbag(obj_slot).fcurves)
    key_fcurves = len(strip.channelbag(key_slot).fcurves)

    min_sole_both = min(min_sole_z_L, min_sole_z_R)
    floor_penetration_ok = min_sole_both >= (FLOOR_SOLE_Z - 0.0020)
    knee_ok = min_knee_deg >= -0.6
    loop_ok = (not spec.is_loop) or (loop_closure_max_delta < 1e-4)

    return {
        "name": spec.name,
        "category": spec.category,
        "is_loop": spec.is_loop,
        "description": spec.description,
        "frame_start": f_start,
        "frame_end": f_end,
        "frame_count": n_frames,
        "duration_seconds": round((n_frames - 1) / float(TARGET_FPS), 3),
        "slots": {
            "object_slot": getattr(obj_slot, "name_display", getattr(obj_slot, "identifier", "OBJECT")),
            "object_fcurves": obj_fcurves,
            "key_slot": getattr(key_slot, "name_display", getattr(key_slot, "identifier", "KEY")),
            "key_fcurves": key_fcurves,
        },
        "kinematics_audit": {
            "sole_L_z_range_m": [round(min_sole_z_L, 5), round(max_sole_z_L, 5)],
            "sole_R_z_range_m": [round(min_sole_z_R, 5), round(max_sole_z_R, 5)],
            "pelvis_x_range_m": [round(min(pelvis_x_vals), 4), round(max(pelvis_x_vals), 4)],
            "pelvis_y_range_m": [round(min(pelvis_y_vals), 4), round(max(pelvis_y_vals), 4)],
            "pelvis_z_range_m": [round(min(pelvis_z_vals), 4), round(max(pelvis_z_vals), 4)],
            "min_knee_flexion_deg": round(min_knee_deg, 2),
            "loop_closure_max_delta": round(loop_closure_max_delta, 7),
            "floor_contact_pass": floor_penetration_ok,
            "knee_limits_pass": knee_ok,
            "loop_closure_pass": loop_ok,
        },
        "sampled_frames": {str(k): v for k, v in sampled_poses.items()},
    }


def main() -> None:
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    if bpy.data.filepath != SOURCE_BLEND:
        bpy.ops.wm.open_mainfile(filepath=SOURCE_BLEND)

    scene = bpy.data.scenes.get("Scene") or bpy.context.scene
    scene.render.fps = TARGET_FPS
    scene.render.fps_base = 1.0

    rig = bpy.data.objects.get("NOVA_Rig")
    face_obj = bpy.data.objects.get("NOVA_face_graphics")
    if rig is None or rig.type != "ARMATURE":
        raise RuntimeError("NOVA_Rig armature not found in blend file")
    if face_obj is None or face_obj.data.shape_keys is None:
        raise RuntimeError("NOVA_face_graphics mesh or shape keys not found in blend file")

    # Record original production state so we restore it cleanly after validation
    orig_action_count = len(bpy.data.actions)
    orig_rig_action = rig.animation_data.action if rig.animation_data else None
    orig_rig_slot = rig.animation_data.action_slot if rig.animation_data else None
    orig_rig_use_nla = rig.animation_data.use_nla if rig.animation_data else False
    sk = face_obj.data.shape_keys
    orig_sk_action = sk.animation_data.action if sk.animation_data else None
    orig_sk_slot = sk.animation_data.action_slot if sk.animation_data else None
    orig_sk_use_nla = sk.animation_data.use_nla if sk.animation_data else False

    # Ground-solve needs armature bone matrices and fixed shoe reference points,
    # not skinned mesh deformation. Temporarily unlink every non-face mesh from the
    # working scene so the dependency graph evaluates only NOVA_Rig + the face mesh.
    # All original collection memberships are restored before the .blend is saved.
    mesh_memberships = []
    for obj in list(bpy.data.objects):
        if obj.type != "MESH" or obj == face_obj:
            continue
        memberships = list(obj.users_collection)
        if not memberships:
            continue
        mesh_memberships.append((obj, memberships))
        for collection in memberships:
            collection.objects.unlink(obj)
    print(f"[NOVA_MOTION_V2] Rig-only evaluation: isolated {len(mesh_memberships)} non-face meshes", flush=True)
    bpy.context.view_layer.update()

    solver = PoseGroundSolver(rig)
    solver.reset_rig_pose()
    builder = LayeredActionBuilder(rig, face_obj)
    catalog = build_motion_catalog(solver)

    action_reports: List[Dict[str, object]] = []
    all_passed = True

    for spec in catalog:
        frames = spec.builder_fn(solver)
        act = builder.build_action(
            name=spec.name,
            frames=frames,
            is_loop=spec.is_loop,
            frame_start=1,
        )

        # Preserve forward stride offset on NOVA_Human_Walk_Forward_Cycle
        if spec.forward_stride_y > 0.0:
            obj_slot = next(s for s in act.slots if s.target_id_type == "OBJECT")
            bag = act.layers[0].strips[0].channelbag(obj_slot)
            fc = next(
                c for c in bag.fcurves
                if c.data_path == 'pose.bones["NOVA_pelvis"].location' and c.array_index == 2
            )
            for idx_k, fp in enumerate(frames):
                fc.keyframe_points[idx_k].co[1] = float(fp.pelvis_loc[2])
            fc.update()
            k0, k1 = fc.keyframe_points[0], fc.keyframe_points[1]
            kn_prev, kn = fc.keyframe_points[-2], fc.keyframe_points[-1]
            dt = max(1e-4, k1.co[0] - k0.co[0])
            slope = 0.5 * ((k1.co[1] - k0.co[1]) / dt + (kn.co[1] - kn_prev.co[1]) / dt)
            for kp in (k0, kn):
                kp.handle_left_type = "FREE"
                kp.handle_right_type = "FREE"
                kp.handle_left = (kp.co[0] - dt / 3.0, kp.co[1] - slope * dt / 3.0)
                kp.handle_right = (kp.co[0] + dt / 3.0, kp.co[1] + slope * dt / 3.0)
            fc.update()

        rep = validate_action(rig, face_obj, solver, act, spec, scene)
        audit = rep["kinematics_audit"]
        if not (audit["floor_contact_pass"] and audit["knee_limits_pass"] and audit["loop_closure_pass"]):
            all_passed = False
        action_reports.append(rep)
        print(
            f"[NOVA_MOTION_V2] Built & validated {spec.name} "
            f"({rep['frame_count']}f, {rep['duration_seconds']}s, "
            f"sole_z={audit['sole_L_z_range_m'][0]:.4f}/{audit['sole_R_z_range_m'][0]:.4f}, "
            f"pass={audit['floor_contact_pass'] and audit['knee_limits_pass'] and audit['loop_closure_pass']})",
            flush=True,
        )

    # Restore every temporarily unlinked mesh to its original collections before saving.
    for obj, collections in mesh_memberships:
        for collection in collections:
            if collection.objects.get(obj.name) is None:
                collection.objects.link(obj)
    bpy.context.view_layer.update()

    # Restore active animation/NLA state before saving.
    if rig.animation_data:
        rig.animation_data.action = orig_rig_action
        if orig_rig_slot is not None:
            rig.animation_data.action_slot = orig_rig_slot
        rig.animation_data.use_nla = orig_rig_use_nla
    if sk.animation_data:
        sk.animation_data.action = orig_sk_action
        if orig_sk_slot is not None:
            sk.animation_data.action_slot = orig_sk_slot
        sk.animation_data.use_nla = orig_sk_use_nla
    scene.frame_set(1)
    bpy.context.view_layer.update()

    # Save working blend copy in /tmp/nerdlyy_nova_v2 (never touching SOURCE_BLEND)
    bpy.ops.wm.save_as_mainfile(filepath=OUTPUT_BLEND, copy=False)

    # Reopen the saved file to verify that zero-user animation datablocks persisted.
    bpy.ops.wm.open_mainfile(filepath=OUTPUT_BLEND)
    persisted_action_names = sorted(action.name for action in bpy.data.actions)
    expected_generated_names = sorted(item["name"] for item in action_reports)
    missing_persisted = [name for name in expected_generated_names if name not in persisted_action_names]
    if missing_persisted or len(persisted_action_names) != orig_action_count + len(action_reports):
        raise RuntimeError(
            f"Saved blend did not preserve the complete animation library: "
            f"actions={len(persisted_action_names)}, missing={missing_persisted[:10]}"
        )

    report_payload = {
        "generator_script": "/home/kali/Nerdlyy/assets/3d/characters/teacher/all/animation_tools/nova_human_motion_v2.py",
        "source_blend": SOURCE_BLEND,
        "working_blend": OUTPUT_BLEND,
        "fps": TARGET_FPS,
        "floor_sole_target_z_m": FLOOR_SOLE_Z,
        "original_action_count": orig_action_count,
        "generated_action_count": len(action_reports),
        "total_actions_in_working_blend": len(persisted_action_names),
        "saved_action_persistence_passed": True,
        "all_validations_passed": all_passed,
        "categories": {
            "locomotion": [r["name"] for r in action_reports if r["category"] == "locomotion"],
            "idle_posture": [r["name"] for r in action_reports if r["category"] == "idle_posture"],
            "teacher_gestures": [r["name"] for r in action_reports if r["category"] == "teacher_gestures"],
            "board_work": [r["name"] for r in action_reports if r["category"] == "board_work"],
            "interaction": [r["name"] for r in action_reports if r["category"] == "interaction"],
            "seated_transitions": [r["name"] for r in action_reports if r["category"] == "seated_transitions"],
        },
        "actions": action_reports,
    }

    with open(OUTPUT_REPORT, "w", encoding="utf-8") as f:
        json.dump(report_payload, f, indent=2)
        f.flush()

    print(
        f"[NOVA_MOTION_V2] Completed {len(action_reports)} actions | "
        f"all_validations_passed={all_passed} | "
        f"working_blend={OUTPUT_BLEND} | report={OUTPUT_REPORT}",
        flush=True,
    )
    if not all_passed:
        raise RuntimeError("One or more motion validations failed; see animation_report.json")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        traceback.print_exc()
        raise
