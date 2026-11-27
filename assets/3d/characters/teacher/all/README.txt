Teacher character delivery
=======================

MAIN BLENDER FILE
- teacher.blend: latest editable production version with the fitted shoes, ankle alignment, smooth-edge modifiers, and speaking-face animation updates.

FULL ANIMATED EXPORT
- nova_character_full_animated.glb: destination for the full production character export, with named rig actions and facial morph animations. The background exporter stages the file and publishes this name only after validation succeeds; progress is logged to /tmp/nova_character_full_animated_export.log.
- animation_tools/nova_export_full_glb.py: repeatable Blender background export script. It validates all 153 action names, the armature skin, mesh UVs, facial morph targets, and speaking-face weight animation before publishing the GLB.
- baked/nova_character_baked_atlas.glb is a separate static snapshot; use the full animated GLB for runtime animation.

The production rig contains 153 actions: 132 original action names, a courteous-bow V2, ten speaking-face V2 variants, and ten dedicated face-only morph clips. The original NOVA_Speaking_Loop already contains eight animated visemes. The full GLB has 164 uniquely named clips, including separate body and morph-weight clips where needed. Browse NOVA_Teacher_ actions in Blender or see teacher_animation_index.txt for the cue list.

The model has 73 hero mesh objects, UVs on every hero mesh, and 26 face shape keys. The production shoe uppers overlap the soles by 4.5 mm; the shoe uppers, soles, and ankle gaskets are rig-weighted. Rig sampling and shoe checks are recorded in rig_animation_check.txt and preview/nova_shoe_connection_fixed_single.png. Face checks are in preview/nova_speaking_face_v2_contact.png.

The baked/ folder holds the static atlas GLB and 2K PBR textures. The textures/ folder holds the source material textures. The preview/ folder contains visual QA renders. The stored LOD1/LOD2 collections are older designs and remain hidden; see preview/nova_lod_identity_mismatch.png.

HOW THE ANIMATIONS WORK IN A BROWSER
The GLB stores named clips; it does not decide which clip to play. The website/app decides from its own state or events: for example, start an idle clip when Teacher is waiting, choose an explanation gesture from the lesson cue, and start a speaking-face loop when voice playback begins. When speech ends, fade the face loop and return to idle. The facial V2 clips animate the face morph weights, so a browser can run one together with a body gesture clip.

Three.js example (the event-to-clip mapping belongs to your app):

    import * as THREE from 'three';
    import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

    const gltf = await new GLTFLoader().loadAsync('/models/nova_character_full_animated.glb');
    scene.add(gltf.scene);
    const mixer = new THREE.AnimationMixer(gltf.scene);
    const clips = new Map(gltf.animations.map(clip => [clip.name, clip]));
    const active = { body: null, face: null };

    function playTeacher(name, lane, loop = true) {
      const clip = clips.get(name);
      if (!clip) throw new Error(`Teacher clip not found: ${name}`);
      const next = mixer.clipAction(clip).reset();
      next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      next.clampWhenFinished = !loop;
      if (active[lane]) next.crossFadeFrom(active[lane], 0.25, false);
      next.play();
      active[lane] = next;
      return next;
    }

    // App says Teacher is waiting:
    playTeacher('NOVA_Idle_Loop_HandDynamics', 'body');

    // App selects a teaching cue and speech playback starts:
    playTeacher('NOVA_Teacher_Explaining_Explain_With_Both_Hands', 'body');
    playTeacher('NOVA_Face_Teacher_Definition', 'face');

    // When the speech audio ends, fade the face action and return to idle:
    active.face?.fadeOut(0.25);
    active.face = null;
    playTeacher('NOVA_Idle_Loop_HandDynamics', 'body');

    const clock = new THREE.Clock();
    function renderFrame() {
      requestAnimationFrame(renderFrame);
      mixer.update(clock.getDelta());
      renderer.render(scene, camera);
    }
    renderFrame();

For a real product, map the app's semantic cues and speech start/end events to these clip names. Pair the body speaking loop with its NOVA_Face_Teacher_* morph clip (for example, Definition); select gestures from the Welcome, Explaining, Questions, Demonstration, or other categories in teacher_animation_index.txt. Three.js reads the clip list from GLTFLoader, and AnimationMixer/AnimationAction play and crossfade them.

See the official Three.js references: https://threejs.org/docs/pages/GLTFLoader.html, https://threejs.org/docs/pages/AnimationMixer.html, and https://threejs.org/docs/pages/AnimationAction.html.

Other useful files: animation_tools/nova_nla_transitions.py is a Blender transition helper; nova_technical_audit.md records the production audit; rig_animation_check.txt records rig sampling.
