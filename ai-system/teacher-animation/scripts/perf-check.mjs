import { performance } from 'node:perf_hooks';
import * as THREE from 'three';
import { createTeacherThreeActor } from '../dist/three/controller.js';
import { TEACHER_FACE_TARGET_NAMES } from '../dist/index.js';

const source = new THREE.Group();
source.name = 'NOVA_Root';
const bones = [];
for (let index = 0; index < 60; index += 1) {
  const bone = new THREE.Object3D(); bone.name = `NOVA_CTRL_${String(index).padStart(2, '0')}`; source.add(bone); bones.push(bone);
}
const faceGeometry = new THREE.BufferGeometry();
faceGeometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
faceGeometry.morphAttributes.position = TEACHER_FACE_TARGET_NAMES.map((name) => {
  const target = new THREE.Float32BufferAttribute([0, 0, 0], 3); target.name = name; return target;
});
const face = new THREE.Mesh(faceGeometry, new THREE.MeshBasicMaterial());
face.name = 'NOVA_face_graphics'; face.updateMorphTargets(); source.add(face);

function fullBodyClip(name) {
  const tracks = [];
  for (const bone of bones) {
    tracks.push(new THREE.VectorKeyframeTrack(`${bone.name}.position`, [0, 1], [0, 0, 0, 0, 0.01, 0]));
    tracks.push(new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`, [0, 1], [0, 0, 0, 1, 0, 0.001, 0, 0.99999]));
    tracks.push(new THREE.VectorKeyframeTrack(`${bone.name}.scale`, [0, 1], [1, 1, 1, 1, 1, 1]));
  }
  return new THREE.AnimationClip(name, 1, tracks);
}

const clips = [
  fullBodyClip('NOVA_Idle_Loop_HandDynamics'),
  new THREE.AnimationClip('NOVA_Idle_Loop_HandDynamics_Face', 1, []),
  fullBodyClip('NOVA_Teacher_Speaking_Loops_Definition_Beat_Loop_V2_Facial'),
  new THREE.AnimationClip('NOVA_Face_Teacher_Definition', 1, []),
];
const actor = createTeacherThreeActor(source, clips);
actor.controller.startSpeaking('perf-voice-segment', 'definition');
for (let frame = 0; frame < 30; frame += 1) actor.controller.update(1 / 60);
const started = performance.now();
for (let frame = 0; frame < 200; frame += 1) actor.controller.update(1 / 60);
const elapsedMs = performance.now() - started;
if (elapsedMs > 5_000) throw new Error(`Teacher animation perf fixture exceeded 5000ms: ${elapsedMs.toFixed(1)}ms`);
console.log(`60-bone / 180-track body clip, face rig, 200 frame updates: ${elapsedMs.toFixed(1)}ms (limit 5000ms).`);
actor.dispose();
faceGeometry.dispose(); face.material.dispose();
