import React, { Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
import { makeAvailableTeacherRegistry } from '../data/projectileLesson.js';
import BoardScreen from './BoardScreen.jsx';
import HologramProjectile from './HologramProjectile.jsx';

const ROOM_URL = '/assets/teaching-room.glb';
const TEACHER_URL = '/assets/teacher-animated.glb';
const DEFAULT_BOUNDS = { minimum: [-29.5, 1, -26], maximum: [29.5, 27.5, 26], radius: 0.85 };

const CAMERA_PRESETS = {
  overview: { position: [18, 12, 24], target: [0, 9, -5], fov: 53, label: 'Hall overview' },
  board: { position: [0, 15.5, -8], target: [0, 14, -24.7], fov: 52, label: 'Teaching board' },
  teacher: { position: [0, 4.8, -10.7], target: [0, 3.4, -18.5], fov: 42, label: 'Teacher stage' },
  table: { position: [7, 7, 1], target: [0, 2.4, -8], fov: 50, label: 'Hologram table' },
};

const MATERIAL_PRESETS = {
  nebula: {
    MAT_HALL_TITANIUM: '#506A7A', MAT_HALL_CYAN_TITANIUM_PANEL: '#A0C6D2', MAT_HALL_SLATE_PANEL: '#2B4657',
    MAT_HALL_OBSIDIAN: '#080F19', MAT_HALL_BRUSHED_TITANIUM: '#7796A5', MAT_HALL_FLOOR_SLATE: '#455E6C',
    MAT_HALL_FLOOR_INLAY: '#101A27', MAT_HALL_ELECTRIC_CYAN: '#51DFFF', MAT_HALL_ULTRAVIOLET: '#9273FF',
  },
  arctic: {
    MAT_HALL_TITANIUM: '#647E8A', MAT_HALL_CYAN_TITANIUM_PANEL: '#D0E5E7', MAT_HALL_SLATE_PANEL: '#375568',
    MAT_HALL_OBSIDIAN: '#101923', MAT_HALL_BRUSHED_TITANIUM: '#A4C1C9', MAT_HALL_FLOOR_SLATE: '#526B78',
    MAT_HALL_FLOOR_INLAY: '#263D4D', MAT_HALL_ELECTRIC_CYAN: '#73E8FF', MAT_HALL_ULTRAVIOLET: '#A695FF',
  },
  solar: {
    MAT_HALL_TITANIUM: '#5C6070', MAT_HALL_CYAN_TITANIUM_PANEL: '#AEBFCE', MAT_HALL_SLATE_PANEL: '#29394F',
    MAT_HALL_OBSIDIAN: '#111421', MAT_HALL_BRUSHED_TITANIUM: '#96A7BA', MAT_HALL_FLOOR_SLATE: '#45495D',
    MAT_HALL_FLOOR_INLAY: '#282B3D', MAT_HALL_ELECTRIC_CYAN: '#66D8F0', MAT_HALL_ULTRAVIOLET: '#B08AFF',
  },
};

function isFaceClip(name) {
  return name.startsWith('NOVA_Face_') || name.endsWith('_Face');
}

function cloneRoomScene(source) {
  const root = source.clone(true);
  const materialCopies = new Map();
  const table = root.getObjectByName('HOLOGRAM_TABLE');
  const tableMeshes = new Set();
  table?.traverse((child) => { if (child.isMesh) tableMeshes.add(child); });

  root.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const cloneMaterial = (material, unique) => {
      if (unique) return material.clone();
      if (!materialCopies.has(material)) materialCopies.set(material, material.clone());
      return materialCopies.get(material);
    };
    child.material = Array.isArray(child.material)
      ? child.material.map((material) => cloneMaterial(material, tableMeshes.has(child)))
      : cloneMaterial(child.material, tableMeshes.has(child));
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    for (const mat of mats) {
      mat.userData.labBaseColor = mat.color?.getHexString?.();
      mat.userData.labBaseEmissiveIntensity = mat.emissiveIntensity ?? 0;
    }
  });
  if (table) table.visible = false;
  root.traverse((child) => {
    if (child.isLight) child.userData.labBaseIntensity = child.intensity;
  });
  return root;
}

function LoadingCard() {
  return (
    <Html center>
      <div className="scene-loading-card" role="status" data-testid="asset-loading">
        <span className="spinner" />
        <strong>Loading Teacher + room</strong>
        <span>Reading local GLB assets</span>
      </div>
    </Html>
  );
}

function CameraRig({ preset, bounds }) {
  const controlRef = useRef();
  const { camera, invalidate } = useThree();
  const activePreset = CAMERA_PRESETS[preset] ?? CAMERA_PRESETS.overview;

  useEffect(() => {
    camera.position.set(...activePreset.position);
    camera.fov = activePreset.fov;
    camera.near = 0.08;
    camera.far = 180;
    camera.updateProjectionMatrix();
    if (controlRef.current) {
      controlRef.current.target.set(...activePreset.target);
      controlRef.current.update();
    }
    invalidate();
  }, [camera, activePreset, invalidate]);

  useFrame(() => {
    const data = bounds ?? DEFAULT_BOUNDS;
    const r = data.radius ?? 0.85;
    const min = new THREE.Vector3(data.minimum[0] + r, data.minimum[1] + r, data.minimum[2] + r);
    const max = new THREE.Vector3(data.maximum[0] - r, data.maximum[1] - r, data.maximum[2] - r);
    camera.position.clamp(min, max);
    if (controlRef.current) {
      controlRef.current.target.clamp(min, max);
      controlRef.current.update();
    }
  }, 1);

  return (
    <OrbitControls
      ref={controlRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      minDistance={2.2}
      maxDistance={39}
      maxPolarAngle={Math.PI * 0.485}
      minPolarAngle={0.08}
      rotateSpeed={0.58}
      zoomSpeed={0.72}
      panSpeed={0.58}
    />
  );
}

function TeacherActor({ source, animations, onReady, onStatus, onRegistry }) {
  const { invalidate } = useThree();
  const actor = useMemo(() => cloneSkinned(source), [source]);
  const mixer = useMemo(() => new THREE.AnimationMixer(actor), [actor]);
  const activeActions = useRef({ body: null, face: null });
  const shouldUpdate = useRef(false);
  const byName = useMemo(() => new Map(animations.map((clip) => [clip.name, clip])), [animations]);
  const registry = useMemo(() => makeAvailableTeacherRegistry(animations), [animations]);
  const actorBox = useMemo(() => {
    actor.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(actor);
  }, [actor]);
  const height = actorBox.isEmpty() ? 1.72 : actorBox.getSize(new THREE.Vector3()).y;
  const scale = height > 0.25 && height < 8 ? 1.72 / height : 1;
  const stageTop = 1.84;
  const actorCenter = actorBox.getCenter(new THREE.Vector3());
  const actorBottom = actorBox.min.y * scale;
  const actorPosition = [-actorCenter.x * scale, stageTop - actorBottom, -18.5 - actorCenter.z * scale];

  const playClip = useCallback((name, lane = 'auto', loop = undefined) => {
    const clip = byName.get(name);
    if (!clip) {
      onStatus?.(`Clip unavailable: ${name}`);
      return false;
    }
    const track = lane === 'auto' ? (isFaceClip(name) ? 'face' : 'body') : lane;
    const action = mixer.clipAction(clip, actor);
    const previous = activeActions.current[track];
    const repeat = loop ?? /_Loop|_Loop_|Beat_Loop/.test(name);
    action.reset();
    action.enabled = true;
    action.setEffectiveWeight(1);
    action.setEffectiveTimeScale(1);
    action.setLoop(repeat ? THREE.LoopRepeat : THREE.LoopOnce, repeat ? Infinity : 1);
    action.clampWhenFinished = !repeat;
    action.fadeIn(0.2);
    if (previous && previous !== action) action.crossFadeFrom(previous, 0.22, false);
    action.play();
    activeActions.current[track] = action;
    shouldUpdate.current = true;
    onStatus?.(`Playing ${name} · ${track}${repeat ? ' · loop' : ''}`);
    invalidate();
    return true;
  }, [actor, byName, invalidate, mixer, onStatus]);

  const stopAll = useCallback(() => {
    mixer.stopAllAction();
    activeActions.current = { body: null, face: null };
    shouldUpdate.current = false;
    invalidate();
  }, [invalidate, mixer]);

  useEffect(() => {
    const onFinished = (event) => {
      if (Object.values(activeActions.current).includes(event.action)) return;
      shouldUpdate.current = Object.values(activeActions.current).some((action) => action?.isRunning());
    };
    mixer.addEventListener('finished', onFinished);
    playClip(registry.idle, 'body', true);
    const idleFace = byName.has('NOVA_Idle_Loop_HandDynamics_Face')
      ? 'NOVA_Idle_Loop_HandDynamics_Face'
      : (byName.has('NOVA_Idle_Loop_Face') ? 'NOVA_Idle_Loop_Face' : null);
    if (idleFace) playClip(idleFace, 'face', true);
    onRegistry?.(animations.map((clip) => ({ name: clip.name, duration: clip.duration, lane: isFaceClip(clip.name) ? 'face' : 'body' })), registry);
    const box = new THREE.Box3().setFromObject(actor);
    onReady?.({
      playClip,
      stopAll,
      registry,
      clipNames: animations.map((clip) => clip.name),
      modelHeight: box.getSize(new THREE.Vector3()).y * scale,
      object: actor,
    });
    return () => {
      mixer.removeEventListener('finished', onFinished);
      stopAll();
    };
  }, [actor, animations, byName, mixer, onReady, onRegistry, playClip, registry, stopAll]);

  useFrame((_, delta) => {
    if (!shouldUpdate.current) return;
    mixer.update(Math.min(delta, 0.05));
    const hasRunningAction = Object.values(activeActions.current).some((action) => action?.isRunning());
    if (hasRunningAction) invalidate();
    else shouldUpdate.current = false;
  });

  return (
    <group position={actorPosition} scale={scale}>
      <primitive object={actor} />
    </group>
  );
}

function RoomContent(props) {
  const { invalidate } = useThree();
  const [roomAsset, teacherAsset] = useLoader(
    GLTFLoader,
    [ROOM_URL, TEACHER_URL],
    (loader) => loader.setMeshoptDecoder(MeshoptDecoder),
  );
  const room = useMemo(() => cloneRoomScene(roomAsset.scene), [roomAsset.scene, props.epoch]);
  const teacherApi = useRef(null);
  const lightObjects = useMemo(() => {
    const found = [];
    room.traverse((object) => {
      if (object.isLight) found.push(object);
    });
    return found;
  }, [room]);
  const lightNames = useMemo(() => lightObjects.map((light) => light.name).sort(), [lightObjects]);
  const bounds = useMemo(() => {
    const object = room.getObjectByName('CAMERA_COLLISION_BOUNDS');
    return object?.userData?.minimum && object?.userData?.maximum ? object.userData : DEFAULT_BOUNDS;
  }, [room]);

  useEffect(() => {
    const hologram = room.getObjectByName('HOLOGRAM_TABLE');
    if (hologram) hologram.visible = false;
    return () => {
      room.traverse((object) => {
        if (object.isMesh) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material?.dispose?.());
        }
      });
    };
  }, [room]);

  useEffect(() => {
    const materials = new Map();
    room.traverse((object) => {
      if (!object.isMesh) return;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.forEach((material) => materials.set(material.name, material));
    });
    const palette = MATERIAL_PRESETS[props.palette] ?? MATERIAL_PRESETS.nebula;
    for (const [name, hex] of Object.entries(palette)) materials.get(name)?.color?.set(hex);
    materials.get('MAT_NERDLLY_CORAL')?.color?.set(props.accentColor);

    for (const light of lightObjects) {
      const base = light.userData.labBaseIntensity ?? light.intensity;
      const personal = (props.individualLights[light.name] ?? 100) / 100;
      light.intensity = base * (props.lightingOn ? props.masterLight / 100 : 0) * personal;
      light.visible = props.lightingOn;
    }

    for (const [name, material] of materials.entries()) {
      const base = material.userData.labBaseEmissiveIntensity ?? 0;
      if (/ELECTRIC_CYAN|ULTRAVIOLET|NERDLLY_CORAL|POLAR_LIGHT/.test(name)) {
        material.emissiveIntensity = props.effectsOn ? Math.max(base, 0.15) : 0;
      }
    }
    const hologram = room.getObjectByName('HOLOGRAM_TABLE');
    if (hologram) hologram.visible = props.hologramOn;
    hologram?.traverse((object) => {
      if (!object.isMesh) return;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.forEach((material) => {
        if (material.emissive) material.emissiveIntensity = props.hologramOn ? props.holoIntensity : 0;
      });
    });
    props.onRoomRuntime?.({
      meshCount: (() => { let count = 0; room.traverse((o) => { if (o.isMesh) count += 1; }); return count; })(),
      lightNames,
      bounds,
      objectNames: ['BOARD_SCREEN_SURFACE', 'HOLOGRAM_TABLE', 'NOVA_STAGE'].map((name) => Boolean(room.getObjectByName(name))),
    });
    invalidate();
  }, [accentColorKey(props.accentColor), bounds, effectsOnKey(props.effectsOn), hologramOnKey(props.hologramOn), individualKey(props.individualLights), invalidate, lightNames, lightObjects, lightingKey(props.lightingOn), masterKey(props.masterLight), paletteKey(props.palette), props.holoIntensity, props.onRoomRuntime, room]);

  useEffect(() => {
    if (!teacherApi.current) return;
    props.onReady?.({
      ...teacherApi.current,
      lightNames,
      bounds,
      roomObject: room,
      animationCount: teacherAsset.animations.length,
    });
  }, [bounds, lightNames, teacherAsset.animations.length, props.onReady, room]);

  const readyTeacher = useCallback((api) => {
    teacherApi.current = api;
    props.onReady?.({ ...api, lightNames, bounds, roomObject: room, animationCount: teacherAsset.animations.length });
  }, [bounds, lightNames, teacherAsset.animations.length, props.onReady, room]);

  return (
    <>
      <primitive object={room} />
      <TeacherActor source={teacherAsset.scene} animations={teacherAsset.animations} onReady={readyTeacher} onStatus={props.onTeacherStatus} onRegistry={props.onRegistry} />
      <BoardScreen visible={props.boardVisible} slide={props.slide} slideIndex={props.slideIndex} brightness={props.boardBrightness} motion={props.boardMotion} highlight={props.highlight} />
      <HologramProjectile visible={props.hologramOn} motion={props.hologramMotion} scale={props.holoScale} rotation={props.holoRotation} intensity={props.holoIntensity} />
      <CameraRig preset={props.cameraPreset} bounds={bounds} />
      <RuntimeReporter />
    </>
  );
}

function accentColorKey(value) { return value; }
function effectsOnKey(value) { return value; }
function hologramOnKey(value) { return value; }
function individualKey(value) { return JSON.stringify(value); }
function lightingKey(value) { return value; }
function masterKey(value) { return value; }
function paletteKey(value) { return value; }

function RuntimeReporter() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    window.__ROOM_LAB__ = {
      renderer: gl,
      scene,
      camera,
      memory: () => ({ ...gl.info.memory }),
      render: () => ({ ...gl.info.render }),
    };
    return () => { delete window.__ROOM_LAB__; };
  }, [camera, gl, scene]);
  return null;
}

export default function RoomScene(props) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.35]}
      camera={{ position: CAMERA_PRESETS.overview.position, fov: CAMERA_PRESETS.overview.fov, near: 0.08, far: 180 }}
      gl={{ antialias: true, powerPreference: 'low-power', alpha: false, stencil: false, depth: true }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor('#07111d', 1);
        scene.background = new THREE.Color('#07111d');
      }}
      data-testid="room-canvas"
    >
      <color attach="background" args={['#07111d']} />
      <hemisphereLight args={['#c6eaff', '#152638', 0.34]} />
      <ambientLight intensity={0.18} />
      {props.active && (
        <Suspense fallback={<LoadingCard />}>
          <RoomContent {...props} />
        </Suspense>
      )}
    </Canvas>
  );
}
