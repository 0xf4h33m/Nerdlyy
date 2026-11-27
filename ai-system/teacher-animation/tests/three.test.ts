import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createTeacherThreeActor } from '../src/three/controller.js';
import { TEACHER_FACE_TARGET_NAMES } from '../src/registry.js';

function makeFaceRig(): THREE.Group {
  const root = new THREE.Group(); root.name = 'NOVA_Root';
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  geometry.morphAttributes.position = TEACHER_FACE_TARGET_NAMES.map((name) => {
    const target = new THREE.Float32BufferAttribute([0, 0, 0], 3); target.name = name; return target;
  });
  const face = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
  face.name = 'NOVA_face_graphics'; face.updateMorphTargets(); root.add(face);
  return root;
}

function clip(name: string, track = true): THREE.AnimationClip {
  const tracks = track ? [new THREE.NumberKeyframeTrack('.position[y]', [0, 1], [0, 1])] : [];
  return new THREE.AnimationClip(name, 1, tracks);
}

const clips = [
  clip('NOVA_Idle_Loop_HandDynamics'), clip('NOVA_Idle_Loop_HandDynamics_Face', false),
  clip('NOVA_Listening'), clip('NOVA_Listening_Face', false), clip('NOVA_Thinking'), clip('NOVA_Thinking_Face', false),
  clip('NOVA_Teacher_Explaining_Explain_With_Both_Hands'), clip('NOVA_Face_Teacher_Concept', false),
  clip('NOVA_Teacher_Speaking_Loops_Example_Beat_Loop_V2_Facial'), clip('NOVA_Face_Teacher_Example', false),
  clip('NOVA_Teacher_Questions_Pose_Class_Question'),
];

describe('Three.js Teacher controller', () => {
  it('clones the supplied actor, crossfades semantic/body+face clips, and maps Brain behaviours', () => {
    const source = makeFaceRig(); const scene = new THREE.Group(); scene.add(source);
    const actor = createTeacherThreeActor(source, clips);
    expect(actor.object).not.toBe(source);
    expect(source.parent).toBe(scene);
    expect(actor.controller.snapshot.bodyClip).toBe('NOVA_Idle_Loop_HandDynamics');
    actor.controller.playBrainBehaviour({ kind: 'explain', intensity: 0.7 }, 'brain-explain');
    expect(actor.controller.snapshot.semantic).toBe('explain');
    expect(actor.controller.snapshot.faceClip).toBe('NOVA_Face_Teacher_Concept');
    actor.controller.update(0.05);
    expect(actor.object.position.y).toBeGreaterThan(0);
    actor.controller.dispose();
    expect(actor.object.parent).toBeNull();
    expect(source.parent).toBe(scene);
    expect(() => actor.controller.update(0.01)).toThrow(/disposed/u);
    source.traverse((node) => { if (node instanceof THREE.Mesh) { node.geometry.dispose(); node.material.dispose(); } });
  });

  it('applies face expressions, viseme blends, pause/resume, speaking styles, and interruption', () => {
    const actor = createTeacherThreeActor(makeFaceRig(), clips);
    const face = actor.object.getObjectByName('NOVA_face_graphics') as THREE.Mesh;
    const indices = face.morphTargetDictionary!;
    actor.controller.setExpression('curious', 0.75);
    actor.controller.setVisemePose({ version: '1', weights: [{ viseme: 'aa', weight: 0.8 }] });
    expect(face.morphTargetInfluences?.[indices.Expr_Curious!]).toBeCloseTo(0.75);
    expect(face.morphTargetInfluences?.[indices.Viseme_AA!]).toBeCloseTo(0.8);
    expect(face.morphTargetInfluences?.[indices.Viseme_EE!]).toBe(0);
    actor.controller.startSpeaking('voice-started', 'example');
    expect(actor.controller.snapshot.state).toBe('speaking');
    expect(actor.controller.snapshot.bodyClip).toBe('NOVA_Teacher_Speaking_Loops_Example_Beat_Loop_V2_Facial');
    actor.controller.pause(); expect(actor.controller.snapshot.state).toBe('paused');
    actor.controller.resume(); expect(actor.controller.snapshot.state).toBe('speaking');
    actor.controller.interrupt('voice-interrupted', 'listen');
    expect(actor.controller.snapshot.state).toBe('listening');
    actor.controller.clearVisemePose(); actor.controller.clearExpression();
    actor.dispose();
  });

  it('falls back to idle when a nonessential gesture clip is absent and returns after one-shot completion', () => {
    const actor = createTeacherThreeActor(makeFaceRig(), clips);
    const events: string[] = [];
    actor.controller.subscribe((event) => events.push(event.type));
    actor.controller.play({ version: '1', eventId: 'celebrate', kind: 'celebrate' });
    expect(actor.controller.snapshot.semantic).toBe('idle');
    expect(events).toContain('teacher.animation.capability-unavailable');
    actor.controller.play({ version: '1', eventId: 'ask', kind: 'ask' });
    for (let frame = 0; frame < 25; frame += 1) actor.controller.update(0.05);
    expect(events).toContain('teacher.animation.completed');
    expect(actor.controller.snapshot.semantic).toBe('idle');
    actor.dispose();
  });
});
