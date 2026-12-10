(function () {
  'use strict';

  const THREE = window.THREE;
  const OrbitControls = window.OrbitControls;
  const stage = document.getElementById('stage');
  const errorNode = document.getElementById('load-error');
  const loadNode = document.getElementById('load-state');

  if (!THREE || !OrbitControls) {
    errorNode.style.display = 'block';
    errorNode.textContent = 'The local Three.js runtime did not load. Check that vendor/three-runtime.js is present.';
    loadNode.style.display = 'none';
    return;
  }

  // Embedded mode (parent classroom iframe via ?embed=1): this page owns
  // camera input and reports it to the parent; quality authority lives in the
  // parent classroom, so the iframe never auto-downshifts on its own.
  const EMBEDDED = document.documentElement.classList.contains('embedded-room');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    });
  } catch (error) {
    errorNode.style.display = 'block';
    errorNode.textContent = 'WebGL could not be created in this browser. Try enabling hardware acceleration.\n\n' + String(error);
    loadNode.style.display = 'none';
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x17232d);
  scene.fog = new THREE.Fog(0x17232d, 48, 78);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  // RC-1: embedded mode turns damping off so the camera state at gesture end
  // is final — the parent commits the custom POV from the 'end' report and the
  // string round trip never fights residual damping momentum. The standalone
  // room page keeps damping for its own pointer feel.
  controls.enableDamping = !EMBEDDED;
  controls.dampingFactor = 0.075;
  // The parent classroom owns camera input. Keep the target fixed so accidental
  // trackpad/two-finger panning cannot throw the room outside the viewport.
  controls.enablePan = false;
  controls.screenSpacePanning = false;
  controls.minDistance = 5.2;
  controls.maxDistance = 23;
  controls.minPolarAngle = 0.12;
  // Parent presets reach phi=96deg in the primary room ("close" is 90deg).
  // Capping at 89.1deg made setCameraState + controls.update() snap the
  // close preset back, so the Future room could never land as authored.
  controls.maxPolarAngle = Math.PI * 0.54;
  controls.target.set(1.45, 2.55, -5);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  stage.appendChild(renderer.domElement);

  const room = new THREE.Group();
  room.name = 'Procedural classroom — no imported environment mesh';
  scene.add(room);

  const color = function (hex) { return new THREE.Color(hex); };
  const textureLoader = new THREE.TextureLoader();
  // TextureLoader is asynchronous even for embedded data URLs. Request one settled
  // render after the final image arrives so the idle scene and diagnostics are current.
  textureLoader.manager.onLoad = function () { scheduleRender(); };
  // Base64-embedded local payloads avoid Chromium's file:// image-origin restrictions.
  const localAssets = window.__NERDLLY_ROOM_ASSETS__ || {};
  // This compact PNG is derived from the production HDR and remains available offline.
  const environmentTexture = textureLoader.load(localAssets.environment || 'assets/spruit-sunrise-env.png');
  environmentTexture.mapping = THREE.EquirectangularReflectionMapping;
  environmentTexture.colorSpace = THREE.SRGBColorSpace;
  scene.environment = environmentTexture;
  scene.environmentIntensity = 0.72;

  function loadTexture(path, isColor) {
    const texture = textureLoader.load(localAssets[path] || path);
    texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.flipY = false;
    // TextureLoader marks the texture dirty after its image arrives; don't upload an empty texture.
    return texture;
  }

  const metalNormal = loadTexture('metalNormal', false);
  const wallNormal = loadTexture('wallNormal', false);
  const floorNormal = loadTexture('floorNormal', false);
  const logoMap = loadTexture('logo', true);
  // This standalone PlaneGeometry uses a different UV convention from the original GLB plane.
  logoMap.flipY = true;
  wallNormal.repeat.set(2.6, 1.8);
  floorNormal.repeat.set(4.0, 3.0);
  metalNormal.repeat.set(1.5, 1.5);

  // Prebaked 512 x 512 surface maps retain the original grain while avoiding per-pixel startup work.
  const wallAlbedo = loadTexture('wallAlbedo', true);
  const floorAlbedo = loadTexture('floorAlbedo', true);
  const ceramicAlbedo = loadTexture('ceramicAlbedo', true);
  const ceramicRoughness = loadTexture('ceramicRoughness', false);
  [wallAlbedo, floorAlbedo, ceramicAlbedo, ceramicRoughness].forEach(function (texture) { texture.flipY = true; });
  wallAlbedo.repeat.set(2.6, 1.8);
  floorAlbedo.repeat.set(4.0, 3.0);
  ceramicAlbedo.repeat.set(1.3, 1.3);
  ceramicRoughness.repeat.set(1.3, 1.3);

  // Clean matte board surface: intentionally blank until live Teacher text arrives.
  // No screenshot, demo lesson image, diagrams or raster artwork are attached to the board.
  const boardBaseMaterial = new THREE.MeshBasicMaterial({
    color: 0x101d2e,
    toneMapped: false,
    side: THREE.DoubleSide
  });
  boardBaseMaterial.name = 'CENTRED_MATTE_BLANK_BOARD_NO_IMAGE';

  // Live Teacher output uses independent high-resolution text strips. Updating one line
  // uploads only that strip instead of repainting/re-uploading the complete lesson canvas.
  const LIVE_BOARD_WIDTH = 1536;
  const LIVE_BOARD_LINE_HEIGHT = 104;
  const LIVE_BOARD_MAX_LINES = 8;
  const LIVE_BOARD_TEXT_WIDTH = 1392;
  const LIVE_BOARD_TEXT_INSET = 72;
  const LIVE_BOARD_REVEAL_CHARS_PER_SECOND = 28;
  const LIVE_BOARD_MAX_REVEAL_PER_TICK = 3;
  let LIVE_BOARD_UPLOAD_INTERVAL = 40;
  const liveBoardGraphemeSegmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;
  function createLiveBoardStrip(font, color, text) {
    const canvas = document.createElement('canvas');
    canvas.width = LIVE_BOARD_WIDTH;
    canvas.height = LIVE_BOARD_LINE_HEIGHT;
    const context = canvas.getContext('2d', { alpha: true });
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.font = font;
    context.fillStyle = color;
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    context.shadowColor = 'transparent';
    context.shadowBlur = 0;
    if (text) context.fillText(text, 48, LIVE_BOARD_LINE_HEIGHT / 2, LIVE_BOARD_TEXT_WIDTH);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 1;
    texture.premultiplyAlpha = false;
    return { canvas: canvas, context: context, texture: texture };
  }
  const liveBoardHeader = createLiveBoardStrip('600 25px Inter, Arial, sans-serif', '#80c6c6', 'TEACHER  /  LIVE EXPLANATION');
  const liveBoardRows = Array.from({ length: LIVE_BOARD_MAX_LINES }, function () {
    return createLiveBoardStrip('600 42px Inter, Arial, sans-serif', '#f1f5f9', '');
  });
  const liveBoardState = {
    pendingText: '',
    lines: [''],
    mathLines: [false],
    mathMode: false,
    visible: false,
    lastUpload: 0,
    lastRevealAt: 0,
    revealProgress: 0,
    punctuationPauseMs: 0,
    uploadCount: 0,
    uploadedBytes: 0,
    totalCharacters: 0,
    lastBatchCharacters: 0,
    fullRedraw: false,
    overflowed: false
  };

  const mats = {
    wallWarm: new THREE.MeshStandardMaterial({ color: 0xf5f0e8, map: wallAlbedo, roughness: 0.48, normalMap: wallNormal, normalScale: new THREE.Vector2(0.13, 0.13) }),
    wallWhite: new THREE.MeshStandardMaterial({ color: 0xfafcff, map: wallAlbedo, roughness: 0.44, normalMap: wallNormal, normalScale: new THREE.Vector2(0.11, 0.11) }),
    wallGrey: new THREE.MeshStandardMaterial({ color: 0xdce7ed, map: wallAlbedo, roughness: 0.40, metalness: 0.06, normalMap: wallNormal, normalScale: new THREE.Vector2(0.10, 0.10) }),
    wallBlue: new THREE.MeshStandardMaterial({ color: 0x8eb7d0, roughness: 0.32, metalness: 0.10 }),
    smartGlass: new THREE.MeshPhysicalMaterial({ color: 0xa6cddd, metalness: 0.07, roughness: 0.24, clearcoat: 0.48, clearcoatRoughness: 0.20, emissive: 0x426f86, emissiveIntensity: 0.14 }),
    pearl: new THREE.MeshStandardMaterial({ color: 0xf3f7fa, metalness: 0.12, roughness: 0.30 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xf4f8fa, map: wallAlbedo, roughness: 0.56, normalMap: wallNormal, normalScale: new THREE.Vector2(0.09, 0.09), emissive: 0x242e37, emissiveIntensity: 0.14 }),
    floor: new THREE.MeshStandardMaterial({ color: 0xd8e3e9, map: floorAlbedo, roughness: 0.30, metalness: 0.035, normalMap: floorNormal, normalScale: new THREE.Vector2(0.085, 0.085) }),
    floorSeam: new THREE.MeshStandardMaterial({ color: 0xa9bac5, roughness: 0.72 }),
    planterSoil: new THREE.MeshStandardMaterial({ color: 0x44382b, roughness: 0.96 }),
    planterPebble: new THREE.MeshStandardMaterial({ color: 0x9b8e77, roughness: 0.9 }),
    aluminium: new THREE.MeshStandardMaterial({ color: 0xdce7ee, metalness: 0.24, roughness: 0.38, normalMap: metalNormal, normalScale: new THREE.Vector2(0.16, 0.16) }),
    darkAluminium: new THREE.MeshStandardMaterial({ color: 0x263f54, metalness: 0.30, roughness: 0.36, normalMap: metalNormal, normalScale: new THREE.Vector2(0.12, 0.12) }),
    graphite: new THREE.MeshStandardMaterial({ color: 0x344f64, metalness: 0.20, roughness: 0.42 }),
    navy: new THREE.MeshStandardMaterial({ color: 0x07162c, metalness: 0.36, roughness: 0.38 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x2a4051, metalness: 0.18, roughness: 0.44 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xe7a05c, metalness: 0.12, roughness: 0.38 }),
    orangeGlow: new THREE.MeshStandardMaterial({ color: 0x76563b, emissive: 0xffc47b, emissiveIntensity: 0.44, roughness: 0.40 }),
    blueGlow: new THREE.MeshStandardMaterial({ color: 0x527d96, emissive: 0x83c9e8, emissiveIntensity: 0.62, roughness: 0.34 }),
    ceilingGlow: new THREE.MeshStandardMaterial({ color: 0xfff9ed, emissive: 0xffe7c7, emissiveIntensity: 1.16, roughness: 0.34 }),
    tealGlow: new THREE.MeshStandardMaterial({ color: 0x5d8589, emissive: 0x94d9d8, emissiveIntensity: 0.48, roughness: 0.36 }),
    board: new THREE.MeshStandardMaterial({ color: 0x0a1928, roughness: 0.92, metalness: 0.0 }),
    plantGreen: new THREE.MeshStandardMaterial({ color: 0x415d3e, roughness: 0.76 }),
    plantAqua: new THREE.MeshStandardMaterial({ color: 0x2d513f, roughness: 0.72 }),
    pot: new THREE.MeshPhysicalMaterial({ color: 0xc9beaa, map: ceramicAlbedo, roughnessMap: ceramicRoughness, roughness: 0.34, metalness: 0.02, clearcoat: 0.16, clearcoatRoughness: 0.38 }),
    leafAccent: new THREE.MeshStandardMaterial({ color: 0x6c8052, roughness: 0.74 })
  };
  const boxGeometryCache = new Map();
  function getBoxGeometry(sx, sy, sz, bevel, bevelSegments) {
    const key = [sx, sy, sz, bevel, bevelSegments || 2].join('|');
    let geometry = boxGeometryCache.get(key);
    if (!geometry) {
      geometry = bevel > 0 && window.RoundedBoxGeometry
        ? new window.RoundedBoxGeometry(sx, sy, sz, bevelSegments || 2, bevel)
        : new THREE.BoxGeometry(sx, sy, sz);
      boxGeometryCache.set(key, geometry);
    }
    return geometry;
  }
  const cylinderGeometryCache = new Map();
  function getCylinderGeometry(radiusTop, radiusBottom, height, radialSegments) {
    const segments = radialSegments || 40;
    const key = [radiusTop, radiusBottom, height, segments].join('|');
    let geometry = cylinderGeometryCache.get(key);
    if (!geometry) {
      geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
      cylinderGeometryCache.set(key, geometry);
    }
    return geometry;
  }

  function addBox(name, sx, sy, sz, x, y, z, material, options) {
    options = options || {};
    const bevel = Math.min(options.bevel || 0, sx * 0.48, sy * 0.48, sz * 0.48);
    const geometry = getBoxGeometry(sx, sy, sz, bevel, options.bevelSegments || 2);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = options.castShadow === true;
    mesh.receiveShadow = options.receiveShadow === true;
    if (options.rotation) mesh.rotation.set(options.rotation[0], options.rotation[1], options.rotation[2]);
    room.add(mesh);
    return mesh;
  }

  function addCylinder(name, radiusTop, radiusBottom, height, x, y, z, material, radialSegments) {
    const mesh = new THREE.Mesh(getCylinderGeometry(radiusTop, radiusBottom, height, radialSegments), material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    room.add(mesh);
    return mesh;
  }

  function addInstancedBoxes(name, sx, sy, sz, material, positions, castShadow, bevelRadius, bevelSegments) {
    const radius = Math.min(bevelRadius || 0, sx * 0.48, sy * 0.48, sz * 0.48);
    const geometry = getBoxGeometry(sx, sy, sz, radius, bevelSegments || 2);
    const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
    mesh.name = name;
    const temp = new THREE.Object3D();
    positions.forEach(function (p, index) {
      temp.position.set(p[0], p[1], p[2]);
      temp.rotation.y = p[3] || 0;
      temp.updateMatrix();
      mesh.setMatrixAt(index, temp.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = castShadow === true;
    mesh.receiveShadow = false;
    room.add(mesh);
    return mesh;
  }

  function addTube(name, points, radius, material, segments) {
    const curve = new THREE.CatmullRomCurve3(points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments || 96, radius, 6, false), material);
    mesh.name = name;
    mesh.castShadow = false;
    room.add(mesh);
    return mesh;
  }

  // Raised architectural envelope: the prototype roof is lifted by 1.20 m to a 7.05 m ceiling.
  const ROOF_LIFT = 1.20;
  const ROOF_UNDERSIDE = 6.90;
  const ROOF_TOP = 7.05;
  addBox('FLOOR_SLAB', 14, 0.15, 12, 0, -0.075, 0, mats.floor, { castShadow: false, receiveShadow: false });
  addBox('CEILING_SLAB', 14, 0.15, 12, 0, 5.775 + ROOF_LIFT, 0, mats.ceiling, { castShadow: false });
  addBox('LEFT_WALL_SHELL', 0.24, 6.9, 12, -7.12, 3.45, 0, mats.wallWarm);
  addBox('RIGHT_WALL_SHELL', 0.24, 6.9, 12, 7.12, 3.45, 0, mats.wallWhite);
  // The source rear wall is an opening around the recessed display, not a continuous slab.
  addBox('REAR_WALL_SHELL_LEFT', 1.8, 6.9, 0.24, -6.1, 3.45, -6.12, mats.wallWhite);
  addBox('REAR_WALL_SHELL_RIGHT', 1.8, 6.9, 0.24, 6.1, 3.45, -6.12, mats.wallWhite);
  addBox('REAR_WALL_SHELL_TOP', 10.4, 1.72, 0.24, 0, 6.04, -6.12, mats.wallWhite);
  addBox('REAR_WALL_SHELL_BOTTOM', 10.4, 0.14, 0.24, 0, 0.07, -6.12, mats.wallWhite);
  addBox('REAR_WALL_RECESSED_BACK_PANEL', 10.4, 6.62, 0.12, 0, 3.45, -6.24, mats.wallWarm);
  // The front is intentionally open, matching the source room's entry-facing cutaway.
  addBox('FLOOR_ENTRY_NOSING', 14, 0.12, 0.07, 0, -0.02, 6.015, mats.aluminium, { bevel: 0.018, bevelSegments: 2 });
  addBox('CEILING_ENTRY_FASCIA', 14, 0.2, 0.09, 0, 5.6 + ROOF_LIFT, 5.955, mats.darkAluminium, { bevel: 0.022, bevelSegments: 2 });
  addBox('LEFT_WALL_JAMB', 0.035, 6.9, 0.035, -6.99, 3.45, 5.985, mats.aluminium);
  addBox('RIGHT_WALL_JAMB', 0.035, 6.9, 0.035, 6.99, 3.45, 5.985, mats.aluminium);

  // Floor panel joints and narrow graphite service edge.
  const floorXSeams = [];
  for (let z = -5; z <= 5; z += 2) floorXSeams.push([0, 0.003, z]);
  addInstancedBoxes('FLOOR_PANEL_SEAMS_X', 13.96, 0.003, 0.009, mats.floorSeam, floorXSeams, false);
  const floorZSeams = [];
  for (let x = -6; x <= 6; x += 2) floorZSeams.push([x, 0.003, 0]);
  addInstancedBoxes('FLOOR_PANEL_SEAMS_Z', 0.009, 0.003, 11.96, mats.floorSeam, floorZSeams, false);
  addBox('FLOOR_SERVICE_CHANNEL', 13.6, 0.012, 0.1, 0, 0.006, -5.9, mats.trim);
  addBox('FLOOR_PERIMETER_TRIM_BACK', 13.98, 0.025, 0.035, 0, 0.013, -5.98, mats.aluminium, { bevel: 0.008 });
  addBox('FLOOR_PERIMETER_TRIM_LEFT', 0.035, 0.025, 11.96, -6.985, 0.013, 0, mats.aluminium, { bevel: 0.008 });
  addBox('FLOOR_PERIMETER_TRIM_RIGHT', 0.035, 0.025, 11.96, 6.985, 0.013, 0, mats.aluminium, { bevel: 0.008 });
  addBox('LEFT_WALL_BASEBOARD', 0.05, 0.12, 11.96, -6.975, 0.06, 0, mats.aluminium, { bevel: 0.018 });
  addBox('RIGHT_WALL_BASEBOARD', 0.05, 0.12, 11.96, 6.975, 0.06, 0, mats.aluminium, { bevel: 0.018 });
  addBox('REAR_WALL_BASEBOARD', 13.94, 0.12, 0.035, 0, 0.06, -5.972, mats.aluminium, { bevel: 0.014 });

  // Rear-wall framed bay, reveal and subtle orange accent at the lower third.
  addBox('REAR_WALL_BAY_LEFT', 0.035, 5.42, 0.03, -5.2, 2.85, -5.975, mats.aluminium);
  addBox('REAR_WALL_BAY_RIGHT', 0.035, 5.42, 0.03, 5.2, 2.85, -5.975, mats.aluminium);
  addBox('REAR_WALL_BAY_TOP', 10.4, 0.035, 0.03, 0, 5.5425, -6.0, mats.aluminium);
  addBox('REAR_WALL_BAY_BOTTOM', 10.4, 0.03, 0.03, 0, 0.155, -6.0, mats.aluminium);
  addBox('REAR_WALL_ACCENT_ORANGE_LEFT', 0.035, 2.1, 0.014, -5.27, 1.35, -5.985, mats.orangeGlow, { castShadow: false });
  addBox('REAR_WALL_ACCENT_ORANGE_RIGHT', 0.035, 2.1, 0.014, 5.27, 1.35, -5.985, mats.orangeGlow, { castShadow: false });
  const rearGrooves = [];
  [-6.85, -6.55, -6.25, 6.25, 6.55, 6.85].forEach(function (x) { rearGrooves.push([x, 2.85, -5.988]); });
  addInstancedBoxes('REAR_WALL_GROOVE_BANK', 0.014, 4.6, 0.012, mats.aluminium, rearGrooves, false);
  addBox('REAR_WALL_TOP_ACCENT', 10.3, 0.02, 0.025, 0, 5.55, -5.968, mats.navy);
  addBox('REAR_HIGH_LEVEL_COVE_TRIM', 13.75, 0.055, 0.045, 0, 6.78, -6.0, mats.aluminium, { bevel: 0.012 });
  addBox('REAR_HIGH_LEVEL_SOFT_PANEL', 12.9, 0.42, 0.025, 0, 6.40, -5.975, mats.wallBlue, { bevel: 0.025 });

  // Side-wall panel banks, repeated reveals and the distinctive left-side light wave.
  [-1, 1].forEach(function (side) {
    const innerX = side < 0 ? -6.972 : 6.972;
    const isLeft = side < 0;
    addBox((isLeft ? 'LEFT' : 'RIGHT') + '_WALL_PANEL_BANK_LOWER', 0.04, isLeft ? 3.05 : 2.55, 10.9, innerX, isLeft ? 1.58 : 1.34, 0, isLeft ? mats.wallWarm : mats.wallGrey);
    addBox((isLeft ? 'LEFT' : 'RIGHT') + '_WALL_PANEL_BANK_UPPER', 0.04, isLeft ? 3.35 : 3.75, 10.9, innerX, isLeft ? 4.84 : 4.74, 0, isLeft ? mats.wallBlue : mats.wallWhite);
    const seams = [];
    for (let z = -5.25; z <= 5.26; z += 1.36) seams.push([innerX + (isLeft ? 0.026 : -0.026), 3.28, z]);
    addInstancedBoxes((isLeft ? 'LEFT' : 'RIGHT') + '_WALL_PANEL_SEAMS', 0.018, 6.35, 0.025, mats.aluminium, seams, false);
    addBox((isLeft ? 'LEFT' : 'RIGHT') + '_WALL_TOP_TRIM', 0.06, 0.04, 11.9, innerX + (isLeft ? 0.015 : -0.015), 6.68, 0, mats.aluminium);
  });
  addBox('LEFT_WALL_ACCENT_CHANNEL', 0.028, 6.0, 0.06, -6.94, 3.25, -1.12, mats.darkAluminium);
  addBox('LEFT_WALL_LED_STRIP', 0.016, 5.7, 0.035, -6.922, 3.25, -1.12, mats.blueGlow, { castShadow: false });
  addBox('RIGHT_WALL_ACCENT_CHANNEL', 0.05, 0.025, 6.6, 6.945, 1.3, 2.2, mats.orange);
  addBox('RIGHT_WALL_RECESS_BACK', 0.035, 6.2, 4.2, 6.965, 3.35, -3.55, mats.darkAluminium);
  const rightFlutes = [];
  for (let z = -5.35; z <= -1.55; z += 0.14) rightFlutes.push([6.93, 3.35, z]);
  addInstancedBoxes('RIGHT_WALL_FLUTE_BANK', 0.024, 6.0, 0.035, mats.graphite, rightFlutes, false, 0.006, 2);
  const wavePointsA = [];
  const wavePointsB = [];
  for (let i = 0; i <= 32; i++) {
    const z = 0.6 + (4.75 - 0.6) * i / 32;
    wavePointsA.push([-6.905, 2.78 + Math.sin(i / 32 * Math.PI * 5) * 0.22, z]);
    wavePointsB.push([-6.91, 2.78 + Math.sin(i / 32 * Math.PI * 5 + 1.2) * 0.14, z]);
  }
  addTube('ROOM_WAVE_LED_WALL', wavePointsA, 0.020, mats.blueGlow, 96);
  addTube('ROOM_WAVE_LED_WALL_SECONDARY', wavePointsB, 0.008, mats.tealGlow, 80);
  // Continuous precision light-lines replace the heavy retro-style wall strip treatment.
  addInstancedBoxes('SIDE_WALL_HORIZON_LIGHT_RAILS', 0.018, 0.014, 10.2, mats.tealGlow, [[-6.935, 5.88, 0], [6.935, 5.88, 0]], false, 0.006, 2);
  const sideSmartPanelPositions = [
    [-6.935, 4.12, -3.25], [-6.935, 4.12, 2.35],
    [6.935, 4.12, -3.25], [6.935, 4.12, 2.35]
  ];
  addInstancedBoxes('SIDE_WALL_FUTURE_SMART_GLASS_INSETS', 0.022, 1.32, 2.15, mats.smartGlass, sideSmartPanelPositions, false, 0.045, 3);
  addInstancedBoxes('SIDE_WALL_SMART_PANEL_STATUS_LINES', 0.028, 0.014, 0.62, mats.blueGlow, sideSmartPanelPositions.map(function (p) { return [p[0], 3.55, p[2]]; }), false, 0.006, 2);

  // Central wall-mounted digital board: 8.208 x 4.617 m screen, aspect ratio 16:9.
  const BOARD_CENTER_X = 0;
  const BOARD_TOP_EDGE = 5.0875;
  const BOARD_BOTTOM_EDGE = 0.1025;
  const boardCenterY = (BOARD_TOP_EDGE + BOARD_BOTTOM_EDGE) * 0.5;
  const boardCenterZ = -6.035;
  addBox('BOARD_INNER_RECESS', 8.2512, 4.5792, 0.03, 0, boardCenterY, -6.165, mats.pearl);
  addBox('BOARD_BEZEL_TOP', 8.64, 0.175, 0.16, 0, 5.0, -6.09, mats.aluminium, { bevel: 0.026, bevelSegments: 3 });
  addBox('BOARD_BEZEL_BOTTOM', 8.64, 0.175, 0.16, 0, 0.19, -6.09, mats.aluminium, { bevel: 0.026, bevelSegments: 3 });
  addBox('BOARD_BEZEL_LEFT', 0.22, 4.97, 0.16, -4.21, boardCenterY, -6.09, mats.aluminium, { bevel: 0.032, bevelSegments: 3 });
  addBox('BOARD_BEZEL_RIGHT', 0.22, 4.97, 0.16, 4.21, boardCenterY, -6.09, mats.aluminium, { bevel: 0.032, bevelSegments: 3 });
  addBox('BOARD_SCREEN_SURFACE', 8.208, 4.617, 0.024, BOARD_CENTER_X, boardCenterY, boardCenterZ, mats.board, { castShadow: false });
  const boardRenderSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(8.12, 4.55),
    boardBaseMaterial
  );
  boardRenderSurface.name = 'NERDLLY_BOARD_RENDER_SURFACE';
  boardRenderSurface.position.set(BOARD_CENTER_X, boardCenterY, -6.018);
  boardRenderSurface.renderOrder = 2;
  room.add(boardRenderSurface);

  // A matte, opaque teaching layer keeps live white text readable and prevents colour washout.
  // Text is split into independent strips so only the line currently receiving tokens is uploaded.
  const boardLiveGroup = new THREE.Group();
  boardLiveGroup.name = 'NERDLLY_LIVE_TEACHER_TEXT_LAYER';
  boardLiveGroup.visible = false;
  boardLiveGroup.position.z = -6.008;
  const boardLiveBackground = new THREE.Mesh(
    new THREE.PlaneGeometry(8.08, 4.50),
    new THREE.MeshBasicMaterial({ color: 0x101d2e, toneMapped: false, side: THREE.DoubleSide })
  );
  boardLiveBackground.position.y = boardCenterY;
  boardLiveBackground.renderOrder = 3;
  boardLiveGroup.add(boardLiveBackground);
  const liveBoardStripGeometry = new THREE.PlaneGeometry(7.58, 0.42);
  const liveBoardHeaderMesh = new THREE.Mesh(
    liveBoardStripGeometry,
    new THREE.MeshBasicMaterial({ map: liveBoardHeader.texture, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
  );
  liveBoardHeaderMesh.position.set(0, 4.06, 0.004);
  liveBoardHeaderMesh.renderOrder = 4;
  boardLiveGroup.add(liveBoardHeaderMesh);
  const liveBoardLineMeshes = liveBoardRows.map(function (row, index) {
    const mesh = new THREE.Mesh(
      liveBoardStripGeometry,
      new THREE.MeshBasicMaterial({ map: row.texture, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
    );
    mesh.name = 'NERDLLY_LIVE_TEACHER_TEXT_LINE_' + (index + 1);
    mesh.position.set(0, 3.49 - index * 0.44, 0.004);
    mesh.renderOrder = 4;
    boardLiveGroup.add(mesh);
    return mesh;
  });
  room.add(boardLiveGroup);

  const BOARD_THEME_PALETTES = {
    midnight: { middle: 0x101d2e },
    black: { middle: 0x05080e },
    slate: { middle: 0x1d2b3c }
  };
  let activeBoardTheme = 'midnight';
  function setBoardTheme(value) {
    const theme = Object.prototype.hasOwnProperty.call(BOARD_THEME_PALETTES, value) ? value : 'midnight';
    const middle = BOARD_THEME_PALETTES[theme].middle;
    activeBoardTheme = theme;
    boardBaseMaterial.color.setHex(middle);
    boardLiveBackground.material.color.setHex(middle);
    mats.board.color.setHex(middle);
    scheduleRender();
    return activeBoardTheme;
  }

  function formatLiveBoardEquation(value) {
    return value
      .trim()
      .replace(/^\$+|\$+$/gu, '')
      .replace(/^\\\[|\\\]$/gu, '')
      .replace(/^\\\(|\\\)$/gu, '')
      .replace(/\\mathrm\{([^{}]+)\}/gu, '$1')
      .replace(/\\text\{([^{}]+)\}/gu, '$1')
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/gu, '$1/$2')
      .replace(/\\sqrt\{([^{}]+)\}/gu, '√($1)')
      .replace(/\\times/gu, '×')
      .replace(/\\cdot/gu, '·')
      .replace(/\\div/gu, '÷')
      .replace(/\\pm/gu, '±')
      .replace(/\\leq/gu, '≤')
      .replace(/\\geq/gu, '≥')
      .replace(/\\neq/gu, '≠')
      .replace(/\\pi/gu, 'π')
      .replace(/[{}]/gu, '');
  }

  function isLiveBoardEquation(value, index) {
    const trimmed = value.trim();
    if (liveBoardState.mathLines[index]) return true;
    if (!trimmed) return false;
    const plain = formatLiveBoardEquation(trimmed);
    return /[=<>≤≥≈]/u.test(plain)
      && !/[.!?]/u.test(plain)
      && !/\b(?:the|this|that|when|because|therefore|which|equals)\b/iu.test(plain)
      && !/[a-z]{5,}\s+[a-z]{5,}/iu.test(plain);
  }

  function drawLiveBoardRow(index) {
    const row = liveBoardRows[index];
    const context = row.context;
    context.clearRect(0, 0, LIVE_BOARD_WIDTH, LIVE_BOARD_LINE_HEIGHT);
    context.fillStyle = '#f1f5f9';
    context.textBaseline = 'middle';
    context.shadowColor = 'transparent';
    context.shadowBlur = 0;
    const rawValue = liveBoardState.lines[index] || '';
    const trimmed = rawValue.trim();
    const isMarker = trimmed === '$$' || trimmed === '$' || trimmed === '\\[' || trimmed === '\\]';
    const equation = isLiveBoardEquation(rawValue, index);
    const value = equation ? formatLiveBoardEquation(rawValue) : rawValue;
    if (!isMarker && value) {
      context.font = equation
        ? '600 48px Georgia, "Times New Roman", serif'
        : '600 42px Inter, Arial, sans-serif';
      context.textAlign = equation ? 'center' : 'left';
      const x = equation ? LIVE_BOARD_WIDTH / 2 : LIVE_BOARD_TEXT_INSET;
      context.fillText(value, x, LIVE_BOARD_LINE_HEIGHT / 2, LIVE_BOARD_TEXT_WIDTH);
    }
    row.texture.needsUpdate = true;
    liveBoardState.uploadCount += 1;
    liveBoardState.uploadedBytes += LIVE_BOARD_WIDTH * LIVE_BOARD_LINE_HEIGHT * 4;
  }

  function appendLiveBoardText(chunk) {
    if (typeof chunk !== 'string' || !chunk) return;
    if (!liveBoardState.pendingText) {
      liveBoardState.lastRevealAt = 0;
      liveBoardState.revealProgress = 0;
    }
    liveBoardState.pendingText += chunk;
    liveBoardState.totalCharacters += chunk.length;
    scheduleRender();
  }

  function setLiveBoardText(value) {
    liveBoardState.pendingText = '';
    liveBoardState.lines = [''];
    liveBoardState.mathLines = [false];
    liveBoardState.mathMode = false;
    liveBoardState.visible = false;
    liveBoardState.lastUpload = 0;
    liveBoardState.lastRevealAt = 0;
    liveBoardState.revealProgress = 0;
    liveBoardState.punctuationPauseMs = 0;
    liveBoardState.fullRedraw = true;
    liveBoardState.overflowed = false;
    liveBoardState.totalCharacters = 0;
    appendLiveBoardText(String(value == null ? '' : value));
  }

  function clearLiveBoardText() {
    liveBoardState.pendingText = '';
    liveBoardState.lines = [''];
    liveBoardState.mathLines = [false];
    liveBoardState.mathMode = false;
    liveBoardState.visible = false;
    liveBoardState.lastUpload = 0;
    liveBoardState.lastRevealAt = 0;
    liveBoardState.revealProgress = 0;
    liveBoardState.punctuationPauseMs = 0;
    liveBoardState.fullRedraw = true;
    liveBoardState.overflowed = false;
    boardLiveGroup.visible = false;
    scheduleRender();
  }

  function flushLiveBoardText(now) {
    if (!liveBoardState.pendingText) return false;
    if (liveBoardState.lastUpload && now - liveBoardState.lastUpload < LIVE_BOARD_UPLOAD_INTERVAL) return false;

    const elapsed = Math.min(120, Math.max(
      0,
      liveBoardState.lastRevealAt ? now - liveBoardState.lastRevealAt : LIVE_BOARD_UPLOAD_INTERVAL,
    ));
    liveBoardState.lastRevealAt = now;
    liveBoardState.lastUpload = now;
    liveBoardState.visible = true;
    boardLiveGroup.visible = true;

    if (liveBoardState.punctuationPauseMs > 0) {
      liveBoardState.punctuationPauseMs = Math.max(0, liveBoardState.punctuationPauseMs - elapsed);
      if (liveBoardState.punctuationPauseMs > 0) return false;
    }

    liveBoardState.revealProgress += elapsed * LIVE_BOARD_REVEAL_CHARS_PER_SECOND / 1000;
    const revealBudget = Math.min(
      LIVE_BOARD_MAX_REVEAL_PER_TICK,
      Math.floor(liveBoardState.revealProgress),
    );
    if (revealBudget < 1) return false;

    const parts = liveBoardGraphemeSegmenter
      ? Array.from(liveBoardGraphemeSegmenter.segment(liveBoardState.pendingText), (part) => part.segment)
      : Array.from(liveBoardState.pendingText);
    let consumedLength = 0;
    let consumedGraphemes = 0;
    let punctuationPause = 0;
    for (const grapheme of parts) {
      if (consumedGraphemes >= revealBudget) break;
      consumedLength += grapheme.length;
      consumedGraphemes += 1;
      if (/[.!?]/u.test(grapheme)) {
        punctuationPause = 170;
        break;
      }
      if (/[,;:]/u.test(grapheme)) {
        punctuationPause = 80;
        break;
      }
    }
    if (!consumedLength) return false;

    const batch = liveBoardState.pendingText.slice(0, consumedLength);
    liveBoardState.pendingText = liveBoardState.pendingText.slice(consumedLength);
    liveBoardState.revealProgress = Math.max(0, liveBoardState.revealProgress - consumedGraphemes);
    liveBoardState.punctuationPauseMs = punctuationPause;
    liveBoardState.lastBatchCharacters = consumedLength;

    const changedRows = new Set();

    function addNewLine() {
      liveBoardState.lines.push('');
      liveBoardState.mathLines.push(liveBoardState.mathMode);
      if (liveBoardState.lines.length > LIVE_BOARD_MAX_LINES) {
        // RC-2, single wrap owner: the parent classroom paginates with the same
        // layout engine that decides the row budget and sends these rows
        // verbatim — this renderer never re-wraps and never scrolls by
        // discarding the top line. If an overflow ever arrives anyway, cap it
        // loudly with an ellipsis instead of silently dropping history.
        liveBoardState.overflowed = true;
        console.warn('[Nerdlyy Studio] live board received more rows than the parent paginated; capping with an ellipsis.');
        liveBoardState.lines.length = LIVE_BOARD_MAX_LINES;
        liveBoardState.mathLines.length = LIVE_BOARD_MAX_LINES;
        const cappedIndex = LIVE_BOARD_MAX_LINES - 1;
        liveBoardState.lines[cappedIndex] = (liveBoardState.lines[cappedIndex] || '').replace(/\s*…\s*$/u, '') + ' …';
        changedRows.add(cappedIndex);
      }
    }

    for (let i = 0; i < batch.length; i++) {
      const character = batch[i];
      if (character === '\r') continue;
      if (character === '\n') {
        const currentIndex = liveBoardState.lines.length - 1;
        const marker = (liveBoardState.lines[currentIndex] || '').trim();
        if (marker === '$$' || marker === '\\[' || marker === '\\]') {
          liveBoardState.lines[currentIndex] = '';
          if (marker === '$$') liveBoardState.mathMode = !liveBoardState.mathMode;
          else liveBoardState.mathMode = marker === '\\[';
          liveBoardState.mathLines[currentIndex] = liveBoardState.mathMode;
          changedRows.add(currentIndex);
          continue;
        }
        addNewLine();
        continue;
      }
      // Characters append to the current row verbatim: the parent already
      // wrapped every row to the board width, so no per-character measuring or
      // word-carry happens here (the old re-wrap drifted from the pager and
      // overflowed the row budget, which used to delete the top line).
      const lineIndex = liveBoardState.lines.length - 1;
      liveBoardState.lines[lineIndex] = (liveBoardState.lines[lineIndex] || '') + character;
      liveBoardState.mathLines[lineIndex] = liveBoardState.mathMode;
      changedRows.add(lineIndex);
    }

    if (liveBoardState.fullRedraw || liveBoardState.overflowed) {
      for (let i = 0; i < LIVE_BOARD_MAX_LINES; i++) drawLiveBoardRow(i);
      liveBoardState.fullRedraw = false;
    } else {
      changedRows.forEach(drawLiveBoardRow);
    }
    return true;
  }

  addBox('BOARD_ACCENT_ORANGE', 7.344, 0.018, 0.014, 0, 0.078, -6.015, mats.orangeGlow, { castShadow: false });
  addBox('BOARD_STATUS_LED', 0.1944, 0.013, 0.01, 3.834, 0.2082, -6.012, mats.orangeGlow, { castShadow: false });

  // Wordmark above the display, using only the extracted image texture—not imported room geometry.
  const logoMaterial = new THREE.MeshBasicMaterial({ map: logoMap, transparent: true, alphaTest: 0.025, side: THREE.DoubleSide, toneMapped: false });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.39), logoMaterial);
  logo.name = 'NERDLLY_WALL_LOGO_TEXTURE';
  logo.position.set(0.027, 5.245, -5.718);
  room.add(logo);
  addBox('NERDLLY_LOGO_MOUNT_BAR', 1.122, 0.012, 0.012, 0.0324, 5.019, -5.6917, mats.aluminium, { bevel: 0.004 });

  // Compact wall consoles and ceiling optical nodes add purposeful lab instrumentation without changing the room layout.
  [-1, 1].forEach(function (side) {
    const x = side * 4.73;
    addBox('REAR_WALL_CONTROL_CONSOLE_' + (side < 0 ? 'LEFT' : 'RIGHT') + '_TRIM', 0.57, 0.48, 0.055, x, 4.46, -5.965, mats.aluminium, { bevel: 0.025, bevelSegments: 3 });
    addBox('REAR_WALL_CONTROL_CONSOLE_' + (side < 0 ? 'LEFT' : 'RIGHT') + '_GLASS', 0.525, 0.435, 0.018, x, 4.46, -5.925, mats.graphite, { bevel: 0.012, bevelSegments: 2 });
    addBox('REAR_WALL_CONTROL_CONSOLE_' + (side < 0 ? 'LEFT' : 'RIGHT') + '_STATUS_LINE', 0.29, 0.014, 0.008, x + side * -0.055, 4.585, -5.912, mats.tealGlow, { castShadow: false });
    addBox('REAR_WALL_CONTROL_CONSOLE_' + (side < 0 ? 'LEFT' : 'RIGHT') + '_LOWER_LINE', 0.19, 0.008, 0.008, x + side * 0.10, 4.37, -5.91, mats.blueGlow, { castShadow: false });
  });

  addCylinder('CEILING_OPTICAL_SENSOR_HOUSING', 0.19, 0.22, 0.085, 0, 6.71, 1.45, mats.darkAluminium, 64);
  const ceilingSensorRing = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.007, 8, 64), mats.aluminium);
  ceilingSensorRing.name = 'CEILING_OPTICAL_SENSOR_RIM';
  ceilingSensorRing.rotation.x = Math.PI / 2;
  ceilingSensorRing.position.set(0, 6.665, 1.45);
  room.add(ceilingSensorRing);
  const ceilingSensorLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.064, 20, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x789eac, metalness: 0.18, roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.1 })
  );
  ceilingSensorLens.name = 'CEILING_OPTICAL_SENSOR_LENS';
  ceilingSensorLens.position.set(0, 6.645, 1.45);
  ceilingSensorLens.scale.set(1, 0.44, 1);
  room.add(ceilingSensorLens);

  // Clear, continuous floor — no central table or raised floor stage.

  // Sculpted ceramic planters with a hollow rim, dark soil, pebbles and shaped foliage.
  const leafGeometry = (function createLeafGeometry() {
    const geometry = new THREE.BufferGeometry();
    const lengthSegments = 14;
    const widthSegments = 6;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let y = 0; y <= lengthSegments; y++) {
      const t = y / lengthSegments;
      const envelope = Math.pow(Math.sin(Math.PI * t), 0.78);
      const halfWidth = 0.118 * envelope;
      for (let x = 0; x <= widthSegments; x++) {
        const u = x / widthSegments;
        const across = u * 2 - 1;
        const ridge = 0.034 * Math.sin(Math.PI * t) * (1 - Math.abs(across) * 0.45);
        positions.push(across * halfWidth, t, ridge);
        uvs.push(u, t);
        if (y < lengthSegments && x < widthSegments) {
          const a = y * (widthSegments + 1) + x;
          const b = a + widthSegments + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    // White per-vertex tint lets InstancedMesh instance colours drive each leaf's natural green.
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(positions.length).fill(1), 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  })();
  const leafMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0,
    side: THREE.DoubleSide,
    vertexColors: true
  });
  const leafPalette = [
    new THREE.Color(0x527b46),
    new THREE.Color(0x3e6840),
    new THREE.Color(0x6a8752),
    new THREE.Color(0x315d3c),
    new THREE.Color(0x78915a)
  ];

  const planterPebbleGeometry = new THREE.SphereGeometry(0.012, 6, 4);
  function makePlant(side) {
    const x = side * 5.95;
    const z = -5.27;
    const label = side < 0 ? 'LEFT' : 'RIGHT';

    const potProfile = [
      new THREE.Vector2(0.185, 0.018),
      new THREE.Vector2(0.222, 0.018),
      new THREE.Vector2(0.238, 0.042),
      new THREE.Vector2(0.246, 0.105),
      new THREE.Vector2(0.270, 0.315),
      new THREE.Vector2(0.289, 0.415),
      new THREE.Vector2(0.301, 0.435),
      new THREE.Vector2(0.307, 0.451),
      new THREE.Vector2(0.301, 0.470),
      new THREE.Vector2(0.286, 0.474),
      new THREE.Vector2(0.274, 0.462),
      new THREE.Vector2(0.270, 0.440),
      new THREE.Vector2(0.256, 0.405),
      new THREE.Vector2(0.236, 0.300),
      new THREE.Vector2(0.208, 0.135),
      new THREE.Vector2(0.184, 0.085)
    ];
    const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 64), mats.pot);
    pot.name = 'ROOM_CORNER_PLANT_' + label + '_CERAMIC_POT';
    pot.position.set(x, 0.008, z);
    pot.castShadow = true;
    pot.receiveShadow = false;
    room.add(pot);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.294, 0.009, 8, 64), mats.pearl);
    rim.name = 'ROOM_CORNER_PLANT_' + label + '_ROLLED_RIM';
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, 0.466, z);
    rim.castShadow = false;
    room.add(rim);

    const accent = new THREE.Mesh(new THREE.TorusGeometry(0.302, 0.008, 7, 64), mats.orange);
    accent.name = 'ROOM_CORNER_PLANT_' + label + '_ORANGE_RIM';
    accent.rotation.x = Math.PI / 2;
    accent.position.set(x, 0.438, z);
    accent.castShadow = false;
    room.add(accent);

    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.246, 48), mats.planterSoil);
    soil.name = 'ROOM_CORNER_PLANT_' + label + '_SOIL';
    soil.rotation.x = -Math.PI / 2;
    soil.position.set(x, 0.386, z);
    soil.castShadow = false;
    room.add(soil);

    const pebbleGeometry = planterPebbleGeometry;
    const pebbleMaterial = mats.planterPebble;
    const pebblePositions = [];
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI * 2 / 12 + side * 0.18;
      const radius = 0.10 + (i % 3) * 0.045;
      pebblePositions.push([x + Math.cos(angle) * radius, 0.394, z + Math.sin(angle) * radius]);
    }
    const pebbles = new THREE.InstancedMesh(pebbleGeometry, pebbleMaterial, pebblePositions.length);
    pebbles.name = 'ROOM_CORNER_PLANT_' + label + '_SOIL_PEBBLES';
    const pebbleObject = new THREE.Object3D();
    pebblePositions.forEach(function (p, i) {
      pebbleObject.position.set(p[0], p[1], p[2]);
      pebbleObject.scale.set(1, 0.55, 0.9);
      pebbleObject.updateMatrix();
      pebbles.setMatrixAt(i, pebbleObject.matrix);
    });
    pebbles.instanceMatrix.needsUpdate = true;
    pebbles.castShadow = false;
    pebbles.receiveShadow = false;
    room.add(pebbles);

    const leafCount = 13;
    const leaves = new THREE.InstancedMesh(leafGeometry, leafMaterial, leafCount);
    leaves.name = 'ROOM_CORNER_PLANT_' + label + '_SHAPED_FOLIAGE';
    const leafObject = new THREE.Object3D();
    for (let i = 0; i < leafCount; i++) {
      const angle = i * Math.PI * 2 / leafCount + side * 0.31;
      const length = 0.82 + (i % 4) * 0.075;
      const lean = 0.18 + (i % 3) * 0.065;
      leafObject.position.set(
        x + Math.cos(angle) * 0.052,
        0.405 + (i % 3) * 0.012,
        z + Math.sin(angle) * 0.052
      );
      leafObject.rotation.set(
        Math.sin(angle) * lean,
        -angle,
        -Math.cos(angle) * lean
      );
      leafObject.scale.set(0.88 + (i % 3) * 0.08, length, 1);
      leafObject.updateMatrix();
      leaves.setMatrixAt(i, leafObject.matrix);
      leaves.setColorAt(i, leafPalette[(i + (side < 0 ? 0 : 2)) % leafPalette.length]);
    }
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    leaves.castShadow = true;
    leaves.receiveShadow = false;
    room.add(leaves);
  }
  makePlant(-1);
  makePlant(1);

  // Left-front decorative totem, recreated from the source's dark foot, pearl mast and two orange collars.
  const totemX = -6.3;
  const totemZ = 1.5;
  addBox('ROOM_DECOR_TOTEM_BASE', 0.56, 0.32, 0.56, totemX, 0.16, totemZ, mats.darkAluminium, { bevel: 0.055, bevelSegments: 3 });
  addCylinder('ROOM_DECOR_TOTEM_MAST', 0.1, 0.1, 2.2, totemX, 1.42, totemZ, mats.pearl, 32);
  [1.12, 2.12].forEach(function (y, index) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.282, 0.012, 8, 56), mats.orange);
    band.name = 'ROOM_DECOR_TOTEM_ORANGE_COLLAR_' + index;
    band.rotation.x = Math.PI / 2;
    band.position.set(totemX, y, totemZ);
    band.castShadow = false;
    room.add(band);
  });
  addBox('ROOM_DECOR_TOTEM_TEAL_LED', 0.034, 1.02, 0.012, totemX, 1.62, totemZ + 0.104, mats.tealGlow, { castShadow: false });

  // Ceiling coffer ribs, perimeter trim, luminaires and a compact vent grille.
  const ceilingRibs = [];
  for (let z = -4.8; z <= 4.81; z += 2.4) ceilingRibs.push([0, 6.81, z]);
  addInstancedBoxes('CEILING_COFFER_RIBS', 13.96, 0.045, 0.032, mats.aluminium, ceilingRibs, false, 0.012, 3);
  // Four recessed linear housings with broad diffusers; static emissive panels fake the room bounce.
  const ceilingLightPositions = [-4.8, -1.6, 1.6, 4.8].map(function (x) { return [x, 6.85, 0]; });
  addInstancedBoxes('CEILING_LIGHT_HOUSING', 0.42, 0.12, 9.6, mats.pearl, ceilingLightPositions, false, 0.035, 2);
  addInstancedBoxes('CEILING_LIGHT_STRIPS', 0.34, 0.026, 9.2, mats.ceilingGlow, ceilingLightPositions.map(function (p) { return [p[0], 6.765, p[2]]; }), false, 0.010, 2);
  addBox('CEILING_PERIMETER_COVE', 13.86, 0.045, 0.05, 0, 6.70, -0.05, mats.blueGlow, { castShadow: false });
  addBox('CEILING_PERIMETER_TRIM_FRONT', 13.96, 0.05, 0.04, 0, 6.855, 5.95, mats.aluminium);
  addBox('CEILING_PERIMETER_TRIM_BACK', 13.96, 0.05, 0.04, 0, 6.855, -5.95, mats.aluminium);
  const ventSlats = [];
  for (let x = -6.2; x <= 6.21; x += 0.34) ventSlats.push([x, 6.89, 4.2]);
  addInstancedBoxes('CEILING_VENT_GRILLE', 0.018, 0.014, 0.34, mats.aluminium, ventSlats.filter(function (_, index) { return index % 2 === 0; }), false);
  const canopyBaffles = [];
  for (let z = -4.0; z <= 4.01; z += 2.0) canopyBaffles.push([0, 6.53, z]);
  addInstancedBoxes('RAISED_CANOPY_ACOUSTIC_BAFFLES', 12.8, 0.052, 0.20, mats.pearl, canopyBaffles, false, 0.024, 3);
  addInstancedBoxes('RAISED_CANOPY_DIFFUSER_INLAYS', 11.9, 0.018, 0.12, mats.ceilingGlow, canopyBaffles.map(function (p) { return [p[0], p[1] - 0.040, p[2]]; }), false, 0.008, 3);
  addBox('REAR_COVE_CONTINUOUS_LIGHT_BLADE', 11.6, 0.016, 0.025, 0, 6.68, -5.94, mats.tealGlow, { castShadow: false });

  // Retain the source-room architecture; remove later experimental overlay objects that
  // were not present in the production-room reference (no extra screen tiles or mini consoles).
  room.children.slice().forEach(function (object) {
    const name = object.name || '';
    if (
      name === 'SIDE_WALL_FUTURE_SMART_GLASS_INSETS' ||
      name === 'SIDE_WALL_SMART_PANEL_STATUS_LINES' ||
      name === 'REAR_HIGH_LEVEL_SOFT_PANEL' ||
      name === 'REAR_WALL_TOP_ACCENT' ||
      name.indexOf('REAR_WALL_CONTROL_CONSOLE_') === 0 ||
      name.indexOf('CEILING_OPTICAL_SENSOR_') === 0
    ) {
      room.remove(object);
    }
  });


  // PREMIUM_FUTURE_CLASSROOM_REDESIGN_V2
  // Open learning studio: refined architecture, acoustic treatments, side displays and a sculptural ceiling.
  function removeRoomObjects(predicate) {
    room.children.slice().forEach(function (object) {
      if (predicate(object.name || '', object)) room.remove(object);
    });
  }
  removeRoomObjects(function (name) {
    return name.indexOf('FLOOR_PANEL_SEAMS_') === 0 ||
      name === 'FLOOR_SERVICE_CHANNEL' ||
      name.indexOf('ROOM_DECOR_TOTEM_') === 0 ||
      name.indexOf('HOLO_TABLE_') === 0 ||
      name === 'CEILING_COFFER_RIBS' ||
      name === 'CEILING_LIGHT_HOUSING' ||
      name === 'CEILING_LIGHT_STRIPS' ||
      name === 'CEILING_VENT_GRILLE' ||
      name === 'RAISED_CANOPY_ACOUSTIC_BAFFLES' ||
      name === 'RAISED_CANOPY_DIFFUSER_INLAYS' ||
      name === 'CEILING_PERIMETER_COVE' ||
      name === 'REAR_COVE_CONTINUOUS_LIGHT_BLADE' ||
      name === 'SIDE_WALL_HORIZON_LIGHT_RAILS' ||
      name === 'REAR_WALL_ACCENT_ORANGE_LEFT' ||
      name === 'REAR_WALL_ACCENT_ORANGE_RIGHT' ||
      name === 'BOARD_ACCENT_ORANGE' ||
      name === 'BOARD_STATUS_LED';
  });

  function makeSurfaceTexture(name, kind, repeatX, repeatY, size) {
    const side = size || 512;
    const canvas = document.createElement('canvas');
    canvas.width = side;
    canvas.height = side;
    const ctx = canvas.getContext('2d', { alpha: false });
    let seed = 0x51f15e + kind.length * 97;
    function random() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const image = ctx.createImageData(side, side);
    const d = image.data;
    if (kind === 'plaster') {
      for (let y = 0; y < side; y++) {
        for (let x = 0; x < side; x++) {
          const i = (y * side + x) * 4;
          const cloud = Math.sin(x * 0.027) * 1.8 + Math.cos(y * 0.021) * 1.6 + Math.sin((x + y) * 0.012) * 1.2;
          const n = (random() - 0.5) * 6 + cloud * 0.55;
          d[i] = 218 + n; d[i + 1] = 220 + n; d[i + 2] = 216 + n * 0.9; d[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      for (let i = 0; i < 1600; i++) {
        const a = 0.004 + random() * 0.012;
        ctx.fillStyle = random() > 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(67,79,81,' + a + ')';
        ctx.beginPath(); ctx.ellipse(random() * side, random() * side, 1 + random() * 6, 0.8 + random() * 2.5, random() * 3.14, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'terrazzo') {
      for (let y = 0; y < side; y++) {
        for (let x = 0; x < side; x++) {
          const i = (y * side + x) * 4;
          const n = (random() - 0.5) * 18 + Math.sin(x * 0.08) * 1.8 + Math.cos(y * 0.05) * 1.6;
          d[i] = 130 + n; d[i + 1] = 145 + n; d[i + 2] = 151 + n; d[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      const chips = ['rgba(231,224,207,0.78)','rgba(69,83,88,0.66)','rgba(157,127,103,0.56)','rgba(198,207,205,0.85)','rgba(75,111,121,0.42)'];
      for (let i = 0; i < 2400; i++) {
        ctx.fillStyle = chips[Math.floor(random() * chips.length)];
        const x = random() * side, y = random() * side, w = 0.5 + random() * 3.4, h = 0.5 + random() * 2.5;
        ctx.save(); ctx.translate(x, y); ctx.rotate(random() * 3.14); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
      }
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = chips[Math.floor(random() * chips.length)];
        ctx.beginPath(); ctx.ellipse(random() * side, random() * side, 1.5 + random() * 5, 1 + random() * 3, random() * 3.14, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'walnut') {
      const g = ctx.createLinearGradient(0, 0, side, 0);
      g.addColorStop(0, '#684a34'); g.addColorStop(0.22, '#987452'); g.addColorStop(0.50, '#76563d'); g.addColorStop(0.78, '#aa825b'); g.addColorStop(1, '#705038');
      ctx.fillStyle = g; ctx.fillRect(0, 0, side, side);
      for (let i = 0; i < 300; i++) {
        const y = random() * side, drift = 1 + random() * 9, alpha = 0.035 + random() * 0.13;
        ctx.strokeStyle = random() > 0.55 ? 'rgba(211,165,119,' + alpha + ')' : 'rgba(12,10,9,' + alpha + ')';
        ctx.lineWidth = 0.25 + random() * 1.1;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(side * 0.25, y - drift, side * 0.68, y + drift * 2, side, y + drift); ctx.stroke();
      }
      for (let i = 0; i < 24; i++) {
        ctx.strokeStyle = 'rgba(218,175,130,0.12)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, random() * side); ctx.lineTo(side, random() * side); ctx.stroke();
      }
    } else if (kind === 'acoustic') {
      const g = ctx.createLinearGradient(0, 0, side, side);
      g.addColorStop(0, '#566a73'); g.addColorStop(0.5, '#465963'); g.addColorStop(1, '#657780');
      ctx.fillStyle = g; ctx.fillRect(0, 0, side, side);
      for (let y = 4; y < side; y += 7) {
        for (let x = 4; x < side; x += 7) {
          const v = random();
          ctx.fillStyle = v > 0.45 ? 'rgba(9,17,22,0.52)' : 'rgba(139,158,163,0.20)';
          ctx.beginPath(); ctx.arc(x + (random() - 0.5), y + (random() - 0.5), 0.8 + random() * 0.45, 0, Math.PI * 2); ctx.fill();
        }
      }
      for (let i = 0; i < 4200; i++) {
        ctx.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
        ctx.fillRect(random() * side, random() * side, 1, 1);
      }
    } else if (kind === 'fabric') {
      ctx.fillStyle = '#c2c5bd'; ctx.fillRect(0, 0, side, side);
      for (let y = 0; y < side; y += 4) {
        ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(side, y + 0.5); ctx.stroke();
      }
      for (let x = 0; x < side; x += 4) {
        ctx.strokeStyle = 'rgba(62,70,68,0.10)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, side); ctx.stroke();
      }
      for (let i = 0; i < 5000; i++) {
        ctx.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(55,60,55,0.06)';
        ctx.fillRect(random() * side, random() * side, 1, 1);
      }
    } else if (kind === 'metal') {
      const g = ctx.createLinearGradient(0, 0, 0, side);
      g.addColorStop(0, '#89969b'); g.addColorStop(0.18, '#b2bbbc'); g.addColorStop(0.48, '#7f8c91'); g.addColorStop(0.76, '#c3c9c5'); g.addColorStop(1, '#89969b');
      ctx.fillStyle = g; ctx.fillRect(0, 0, side, side);
      for (let i = 0; i < 1100; i++) {
        const y = random() * side, alpha = 0.02 + random() * 0.12;
        ctx.strokeStyle = random() > 0.5 ? 'rgba(255,255,255,' + alpha + ')' : 'rgba(20,30,34,' + alpha + ')';
        ctx.lineWidth = 0.25 + random() * 0.75;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(side, y + (random() - 0.5) * 1.5); ctx.stroke();
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.name = name;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX || 1, repeatY || 1);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    return texture;
  }

  const futureTextures = {
    plaster: makeSurfaceTexture('FUTURE_MICROCEMENT_PLASTER', 'plaster', 2.4, 2.0),
    terrazzo: makeSurfaceTexture('FUTURE_FINE_AGGREGATE_TERRAZZO', 'terrazzo', 3.2, 2.8, 768),
    walnut: makeSurfaceTexture('FUTURE_DARK_WALNUT_VENEER', 'walnut', 2.2, 1.3),
    acoustic: makeSurfaceTexture('FUTURE_MICROPERFORATED_ACOUSTIC_FELT', 'acoustic', 2.8, 2.2),
    brushed: makeSurfaceTexture('FUTURE_BRUSHED_SATIN_ALUMINIUM', 'metal', 1.8, 1.4)
  };

  // Replace the barely-visible pale grain with readable, physically plausible surface detail.
  mats.wallWarm.map = futureTextures.plaster; mats.wallWarm.color.set(0xf0e8da); mats.wallWarm.roughness = 0.76;
  mats.wallWhite.map = futureTextures.plaster; mats.wallWhite.color.set(0xf2f3ef); mats.wallWhite.roughness = 0.68;
  mats.wallGrey.map = futureTextures.acoustic; mats.wallGrey.color.set(0xaab7ba); mats.wallGrey.roughness = 0.92;
  mats.wallBlue.color.set(0x7199a8); mats.wallBlue.roughness = 0.34;
  mats.smartGlass.color.set(0x7babb8); mats.smartGlass.emissive.set(0x102c37); mats.smartGlass.emissiveIntensity = 0.12;
  mats.pearl.color.set(0xf0eee6); mats.pearl.roughness = 0.42;
  mats.ceiling.map = futureTextures.plaster; mats.ceiling.color.set(0xe8e9e4); mats.ceiling.roughness = 0.78; mats.ceiling.emissiveIntensity = 0.045;
  mats.floor.map = futureTextures.terrazzo; mats.floor.color.set(0xffffff); mats.floor.roughness = 0.29; mats.floor.metalness = 0.025;
  mats.floorSeam.color.set(0x718088);
  mats.aluminium.map = futureTextures.brushed; mats.aluminium.color.set(0xd5cbb8); mats.aluminium.metalness = 0.62; mats.aluminium.roughness = 0.33;
  mats.darkAluminium.color.set(0x263945); mats.darkAluminium.metalness = 0.52; mats.darkAluminium.roughness = 0.36;
  mats.graphite.color.set(0x24343e); mats.graphite.metalness = 0.30; mats.graphite.roughness = 0.48;
  mats.navy.color.set(0x091725); mats.trim.color.set(0x253944);
  mats.orange.color.set(0x9c7555); mats.orangeGlow.emissive.set(0xc99763); mats.orangeGlow.emissiveIntensity = 0.20;
  mats.blueGlow.emissive.set(0x72bed2); mats.blueGlow.emissiveIntensity = 0.35;
  mats.ceilingGlow.color.set(0xfff6e7); mats.ceilingGlow.emissive.set(0xffedcf); mats.ceilingGlow.emissiveIntensity = 1.58;
  mats.tealGlow.emissive.set(0x79c7c7); mats.tealGlow.emissiveIntensity = 0.32;
  mats.pot.color.set(0xd0c5b2); mats.pot.roughness = 0.38;

  const futureMats = {
    walnut: new THREE.MeshStandardMaterial({ map: futureTextures.walnut, color: 0xffffff, roughness: 0.40, metalness: 0.025 }),
    acoustic: new THREE.MeshStandardMaterial({ map: futureTextures.acoustic, color: 0xd5dedf, roughness: 0.90, metalness: 0.0 }),
    satinMetal: new THREE.MeshStandardMaterial({ map: futureTextures.brushed, color: 0xe0d6c5, metalness: 0.72, roughness: 0.30 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x243742, metalness: 0.60, roughness: 0.38 }),
    glassDark: new THREE.MeshPhysicalMaterial({ color: 0x24475a, metalness: 0.22, roughness: 0.20, clearcoat: 0.82, clearcoatRoughness: 0.12, emissive: 0x0b2634, emissiveIntensity: 0.16 }),
    screenGlow: new THREE.MeshBasicMaterial({ color: 0x75c5d3, toneMapped: false }),
    amber: new THREE.MeshStandardMaterial({ color: 0xb38a5e, metalness: 0.64, roughness: 0.35 })
  };

  // The whole floor stays visually continuous and free of furniture.

  // Rear presentation wall: timber acoustic wings frame the blank digital board without covering it.
  [-1, 1].forEach(function (side) {
    const x = side * 5.47;
    addBox('REAR_WALL_ACOUSTIC_WING_' + side, 1.58, 5.12, 0.075, x, 2.86, -5.865, futureMats.acoustic, { bevel: 0.035, bevelSegments: 3 });
    const slats = [];
    for (let i = 0; i < 10; i++) slats.push([x + (i - 4.5) * 0.145, 2.87, -5.812]);
    addInstancedBoxes('REAR_WALL_WALNUT_SLATS_' + side, 0.052, 4.76, 0.036, futureMats.walnut, slats, false, 0.012, 3);
    addBox('REAR_WALL_WING_TOP_TRIM_' + side, 1.63, 0.045, 0.085, x, 5.46, -5.80, futureMats.satinMetal, { bevel: 0.012 });
    addBox('REAR_WALL_WING_BOTTOM_TRIM_' + side, 1.63, 0.045, 0.085, x, 0.30, -5.80, futureMats.satinMetal, { bevel: 0.010 });
  });
  const presentationArcPoints = [];
  for (let i = 0; i <= 32; i++) {
    const x = -4.35 + (8.7 * i / 32);
    const y = 5.42 + Math.sin(i / 32 * Math.PI) * 0.22;
    presentationArcPoints.push([x, y, -5.79]);
  }
  addTube('PRESENTATION_WALL_SCULPTED_HEADER', presentationArcPoints, 0.026, futureMats.amber, 96);

  // The learning area remains open and unobstructed.

  // Both side walls are left as uninterrupted architectural surfaces; no Physics Lab screens.

  // Panoramic smart-glass campus outlook: procedural sky, distant learning-hub silhouette,
  // tree canopy and atmospheric daylight, all generated locally for file:// use.
  const campusCanvas = document.createElement('canvas');
  campusCanvas.width = 1024; campusCanvas.height = 512;
  const campusCtx = campusCanvas.getContext('2d');
  const campusSky = campusCtx.createLinearGradient(0, 0, 0, 512);
  campusSky.addColorStop(0, '#83b7d0');
  campusSky.addColorStop(0.42, '#c1d8d8');
  campusSky.addColorStop(0.76, '#e7dfc8');
  campusSky.addColorStop(1, '#d5d6c5');
  campusCtx.fillStyle = campusSky; campusCtx.fillRect(0, 0, 1024, 512);
  const campusSun = campusCtx.createRadialGradient(720, 190, 8, 720, 190, 190);
  campusSun.addColorStop(0, 'rgba(255,247,218,0.90)');
  campusSun.addColorStop(0.24, 'rgba(255,240,207,0.38)');
  campusSun.addColorStop(1, 'rgba(255,240,207,0)');
  campusCtx.fillStyle = campusSun; campusCtx.fillRect(0, 0, 1024, 512);
  function drawCampusCloud(x,y,scale,alpha) {
    campusCtx.fillStyle='rgba(255,255,255,'+alpha+')';
    campusCtx.beginPath();
    campusCtx.ellipse(x,y,80*scale,18*scale,0,0,Math.PI*2);
    campusCtx.ellipse(x-38*scale,y-8*scale,34*scale,19*scale,0,0,Math.PI*2);
    campusCtx.ellipse(x+30*scale,y-10*scale,46*scale,22*scale,0,0,Math.PI*2);
    campusCtx.fill();
  }
  drawCampusCloud(190,112,1.05,0.26); drawCampusCloud(490,82,0.72,0.22); drawCampusCloud(890,146,0.9,0.20);
  campusCtx.fillStyle='#849c91';
  campusCtx.beginPath(); campusCtx.moveTo(0,330);
  for(let x=0;x<=1024;x+=32) campusCtx.lineTo(x,300+Math.sin(x*0.012)*14+Math.sin(x*0.027)*9);
  campusCtx.lineTo(1024,512); campusCtx.lineTo(0,512); campusCtx.closePath(); campusCtx.fill();
  campusCtx.fillStyle='#a9b6a3'; campusCtx.fillRect(0,370,1024,142);
  // Mid-distance low-rise science-campus buildings.
  const campusBuildings=[
    [22,245,104,135],[142,222,86,158],[250,258,130,122],[405,212,96,168],
    [528,242,118,138],[672,216,92,164],[790,248,110,132],[922,226,84,154]
  ];
  campusBuildings.forEach(function(b,i){
    campusCtx.fillStyle=i%2?'#879da0':'#718b91';
    campusCtx.fillRect(b[0],b[1],b[2],b[3]);
    campusCtx.fillStyle='rgba(222,235,225,0.52)';
    for(let wy=b[1]+18;wy<b[1]+b[3]-12;wy+=28){
      for(let wx=b[0]+13;wx<b[0]+b[2]-8;wx+=24) campusCtx.fillRect(wx,wy,9,13);
    }
    campusCtx.fillStyle='rgba(245,242,224,0.34)';
    campusCtx.fillRect(b[0],b[1],b[2],5);
  });
  // Campus trees and landscaped foreground.
  let campusSeed=73;
  function campusRand(){campusSeed=(campusSeed*1664525+1013904223)>>>0;return campusSeed/4294967296;}
  for(let i=0;i<40;i++){
    const x=campusRand()*1024, y=352+campusRand()*48, r=8+campusRand()*19;
    campusCtx.fillStyle=i%2?'#536f62':'#69806b';
    campusCtx.fillRect(x-2,y,r*1.8,78);
    campusCtx.beginPath(); campusCtx.arc(x,y,r,0,Math.PI*2); campusCtx.arc(x+r*.6,y-7,r*.78,0,Math.PI*2); campusCtx.fill();
  }
  const campusHaze=campusCtx.createLinearGradient(0,300,0,430);
  campusHaze.addColorStop(0,'rgba(236,230,210,0.02)'); campusHaze.addColorStop(1,'rgba(236,230,210,0.48)');
  campusCtx.fillStyle=campusHaze; campusCtx.fillRect(0,300,1024,130);
  const campusTexture=new THREE.CanvasTexture(campusCanvas);
  campusTexture.name='LOCAL_PROCEDURAL_CAMPUS_VIEW';
  campusTexture.colorSpace=THREE.SRGBColorSpace;
  campusTexture.generateMipmaps=true;
  campusTexture.minFilter=THREE.LinearMipmapLinearFilter;
  campusTexture.magFilter=THREE.LinearFilter;
  campusTexture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const campusViewMaterial=new THREE.MeshBasicMaterial({map:campusTexture,toneMapped:false,side:THREE.DoubleSide});
  const campusView=new THREE.Mesh(new THREE.PlaneGeometry(9.62,2.42),campusViewMaterial);
  campusView.name='PANORAMIC_SMART_GLASS_CAMPUS_WINDOW';
  campusView.position.set(-6.905,4.79,0);
  campusView.rotation.y=Math.PI/2;
  campusView.renderOrder=1;
  room.add(campusView);
  const windowGlassMaterial=new THREE.MeshPhysicalMaterial({color:0xd5e9ec,metalness:0.06,roughness:0.16,transparent:true,opacity:0.10,depthWrite:false,clearcoat:0.82,clearcoatRoughness:0.12,side:THREE.DoubleSide});
  const campusGlass=new THREE.Mesh(new THREE.PlaneGeometry(9.62,2.42),windowGlassMaterial);
  campusGlass.name='PANORAMIC_WINDOW_LOW_IRON_GLASS';
  campusGlass.position.set(-6.885,4.79,0);
  campusGlass.rotation.y=Math.PI/2;
  campusGlass.renderOrder=2;
  room.add(campusGlass);
  addBox('CAMPUS_WINDOW_TOP_FRAME',0.07,0.055,9.72,-6.84,6.035,0,futureMats.satinMetal,{bevel:0.015,bevelSegments:3});
  addBox('CAMPUS_WINDOW_BOTTOM_FRAME',0.07,0.055,9.72,-6.84,3.545,0,futureMats.satinMetal,{bevel:0.015,bevelSegments:3});
  addInstancedBoxes('CAMPUS_WINDOW_VERTICAL_MULLIONS',0.055,2.42,0.045,futureMats.satinMetal,[-3.85,-1.93,0,1.93,3.85].map(function(z){return[-6.84,4.79,z];}),false,0.012,3);

  // No table, furniture island or floor pedestal is added to the open room.

  // A three-layer floating acoustic ceiling cloud replaces the flat repeated fluorescent grid.
  const cloudPositions = [[0, 6.57, -2.65], [0, 6.57, 0.15], [0, 6.57, 2.95]];
  addInstancedBoxes('FUTURE_CEILING_ACOUSTIC_CLOUDS', 10.6, 0.16, 1.25, futureMats.acoustic, cloudPositions, false, 0.13, 4);
  addInstancedBoxes('FUTURE_CEILING_CLOUD_EDGE_TRIM', 10.28, 0.025, 0.035, futureMats.satinMetal, cloudPositions.map(function (p) { return [p[0], p[1] - 0.088, p[2]]; }), false, 0.012, 3);
  addInstancedBoxes('FUTURE_CEILING_DIFFUSER_PANELS', 8.95, 0.028, 0.78, mats.ceilingGlow, cloudPositions.map(function (p) { return [p[0], p[1] - 0.105, p[2]]; }), false, 0.055, 4);
  const ceilingHalo = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.025, 8, 128), futureMats.satinMetal);
  ceilingHalo.name = 'FUTURE_CEILING_SCULPTED_HALO_FRAME';
  ceilingHalo.rotation.x = Math.PI / 2; ceilingHalo.scale.set(1.25, 0.72, 1); ceilingHalo.position.set(0, 6.37, -0.1); room.add(ceilingHalo);
  const ceilingHaloLight = new THREE.Mesh(new THREE.TorusGeometry(3.10, 0.014, 6, 128), mats.tealGlow);
  ceilingHaloLight.name = 'FUTURE_CEILING_HALO_DIFFUSER';
  ceilingHaloLight.rotation.x = Math.PI / 2; ceilingHaloLight.scale.set(1.25, 0.72, 1); ceilingHaloLight.position.set(0, 6.37, -0.1); room.add(ceilingHaloLight);

  // Direct lighting replaces painted wall-wash cards.

  // Warm/cool emissive details are static materials only; no extra point or directional lights.
  addInstancedBoxes('FUTURE_WALL_EDGE_GUIDE_LIGHTS', 0.018, 4.9, 0.024, mats.tealGlow, [
    [-6.91, 3.16, 4.20], [6.91, 3.16, 4.20], [-6.91, 3.16, -4.75], [6.91, 3.16, -4.75]
  ], false, 0.008, 2);


  // Batch static meshes by shared material to keep draw-call count low on integrated graphics.
  // Instanced meshes remain instanced and are intentionally not expanded or re-batched.
  function mergeStaticMeshes() {
    const batches = new Map();
    room.children.slice().forEach(function (mesh) {
      if (!mesh.isMesh || mesh.isInstancedMesh || Array.isArray(mesh.material) || !mesh.geometry || !mesh.geometry.getAttribute('position')) return;
      const key = mesh.material.uuid + '|' + (mesh.castShadow ? 'cast' : 'no-cast') + '|' + (mesh.receiveShadow ? 'receive' : 'no-receive');
      if (!batches.has(key)) batches.set(key, { material: mesh.material, meshes: [] });
      batches.get(key).meshes.push(mesh);
    });
    batches.forEach(function (batch) {
      const meshes = batch.meshes;
      if (meshes.length < 2) return;
      let vertexCount = 0;
      let indexCount = 0;
      meshes.forEach(function (mesh) {
        const geometry = mesh.geometry;
        vertexCount += geometry.getAttribute('position').count;
        indexCount += geometry.index ? geometry.index.count : geometry.getAttribute('position').count;
      });
      const positions = new Float32Array(vertexCount * 3);
      const normals = new Float32Array(vertexCount * 3);
      const uvs = new Float32Array(vertexCount * 2);
      const indices = new Uint32Array(indexCount);
      let vertexOffset = 0;
      let indexOffset = 0;
      let hasNormals = true;
      let hasUvs = true;
      let castShadow = false;
      let receiveShadow = false;
      const point = new THREE.Vector3();
      const normalPoint = new THREE.Vector3();
      const normalMatrix = new THREE.Matrix3();
      meshes.forEach(function (mesh) {
        mesh.updateMatrix();
        const geometry = mesh.geometry;
        const position = geometry.getAttribute('position');
        const normal = geometry.getAttribute('normal');
        const uv = geometry.getAttribute('uv');
        normalMatrix.getNormalMatrix(mesh.matrix);
        for (let vertex = 0; vertex < position.count; vertex++) {
          point.fromBufferAttribute(position, vertex).applyMatrix4(mesh.matrix);
          const destination = (vertexOffset + vertex) * 3;
          positions[destination] = point.x;
          positions[destination + 1] = point.y;
          positions[destination + 2] = point.z;
          if (normal) {
            normalPoint.fromBufferAttribute(normal, vertex).applyMatrix3(normalMatrix).normalize();
            normals[destination] = normalPoint.x;
            normals[destination + 1] = normalPoint.y;
            normals[destination + 2] = normalPoint.z;
          } else hasNormals = false;
          if (uv) {
            const uvOffset = (vertexOffset + vertex) * 2;
            uvs[uvOffset] = uv.getX(vertex);
            uvs[uvOffset + 1] = uv.getY(vertex);
          } else hasUvs = false;
        }
        const index = geometry.index;
        if (index) {
          for (let i = 0; i < index.count; i++) indices[indexOffset + i] = index.getX(i) + vertexOffset;
        } else {
          for (let i = 0; i < position.count; i++) indices[indexOffset + i] = i + vertexOffset;
        }
        vertexOffset += position.count;
        indexOffset += index ? index.count : position.count;
        castShadow = castShadow || mesh.castShadow;
        receiveShadow = receiveShadow || mesh.receiveShadow;
      });
      const mergedGeometry = new THREE.BufferGeometry();
      mergedGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      if (hasNormals) mergedGeometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      if (hasUvs) mergedGeometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      mergedGeometry.setIndex(new THREE.BufferAttribute(indices, 1));
      if (!hasNormals) mergedGeometry.computeVertexNormals();
      mergedGeometry.computeBoundingSphere();
      const mergedMesh = new THREE.Mesh(mergedGeometry, batch.material);
      mergedMesh.name = 'BATCHED_STATIC_' + (batch.material.name || batch.material.type);
      mergedMesh.castShadow = castShadow;
      mergedMesh.receiveShadow = receiveShadow;
      meshes.forEach(function (mesh) { room.remove(mesh); });
      room.add(mergedMesh);
    });
  }

  // Flatten compatible static box-instance groups into material batches (one draw per material).
  // Coloured foliage instances stay instanced so their per-leaf colours are preserved.
  function mergeStaticInstanceGroups() {
    const groups = new Map();
    room.children.slice().forEach(function (mesh) {
      if (!mesh.isInstancedMesh || mesh.instanceColor || Array.isArray(mesh.material) || !mesh.geometry) return;
      const key = mesh.material.uuid + '|' + (mesh.castShadow ? 'cast' : 'no-cast') + '|' + (mesh.receiveShadow ? 'receive' : 'no-receive');
      if (!groups.has(key)) groups.set(key, { material: mesh.material, meshes: [] });
      groups.get(key).meshes.push(mesh);
    });
    groups.forEach(function (group) {
      if (group.meshes.length < 2) return;
      let vertexCount = 0;
      let indexCount = 0;
      group.meshes.forEach(function (mesh) {
        const count = mesh.geometry.getAttribute('position').count;
        vertexCount += count * mesh.count;
        indexCount += (mesh.geometry.index ? mesh.geometry.index.count : count) * mesh.count;
      });
      const positions = new Float32Array(vertexCount * 3);
      const normals = new Float32Array(vertexCount * 3);
      const uvs = new Float32Array(vertexCount * 2);
      const indices = new Uint32Array(indexCount);
      let vertexOffset = 0;
      let indexOffset = 0;
      let hasNormals = true;
      let hasUvs = true;
      const instanceMatrix = new THREE.Matrix4();
      const combinedMatrix = new THREE.Matrix4();
      const normalMatrix = new THREE.Matrix3();
      const point = new THREE.Vector3();
      const normalPoint = new THREE.Vector3();
      group.meshes.forEach(function (mesh) {
        mesh.updateMatrixWorld(true);
        const geometry = mesh.geometry;
        const position = geometry.getAttribute('position');
        const normal = geometry.getAttribute('normal');
        const uv = geometry.getAttribute('uv');
        const positionCount = position.count;
        const sourceIndex = geometry.index;
        for (let instance = 0; instance < mesh.count; instance++) {
          mesh.getMatrixAt(instance, instanceMatrix);
          combinedMatrix.multiplyMatrices(mesh.matrixWorld, instanceMatrix);
          normalMatrix.getNormalMatrix(combinedMatrix);
          for (let vertex = 0; vertex < positionCount; vertex++) {
            point.fromBufferAttribute(position, vertex).applyMatrix4(combinedMatrix);
            const destination = (vertexOffset + vertex) * 3;
            positions[destination] = point.x;
            positions[destination + 1] = point.y;
            positions[destination + 2] = point.z;
            if (normal) {
              normalPoint.fromBufferAttribute(normal, vertex).applyMatrix3(normalMatrix).normalize();
              normals[destination] = normalPoint.x;
              normals[destination + 1] = normalPoint.y;
              normals[destination + 2] = normalPoint.z;
            } else hasNormals = false;
            if (uv) {
              const uvOffset = (vertexOffset + vertex) * 2;
              uvs[uvOffset] = uv.getX(vertex);
              uvs[uvOffset + 1] = uv.getY(vertex);
            } else hasUvs = false;
          }
          if (sourceIndex) {
            for (let i = 0; i < sourceIndex.count; i++) indices[indexOffset + i] = sourceIndex.getX(i) + vertexOffset;
            indexOffset += sourceIndex.count;
          } else {
            for (let i = 0; i < positionCount; i++) indices[indexOffset + i] = i + vertexOffset;
            indexOffset += positionCount;
          }
          vertexOffset += positionCount;
        }
      });
      const mergedGeometry = new THREE.BufferGeometry();
      mergedGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      if (hasNormals) mergedGeometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      if (hasUvs) mergedGeometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      mergedGeometry.setIndex(new THREE.BufferAttribute(indices, 1));
      if (!hasNormals) mergedGeometry.computeVertexNormals();
      mergedGeometry.computeBoundingSphere();
      const mergedMesh = new THREE.Mesh(mergedGeometry, group.material);
      mergedMesh.name = 'BATCHED_STATIC_INSTANCES_' + (group.material.name || group.material.type);
      mergedMesh.castShadow = group.meshes.some(function (mesh) { return mesh.castShadow; });
      mergedMesh.receiveShadow = group.meshes.some(function (mesh) { return mesh.receiveShadow; });
      group.meshes.forEach(function (mesh) {
        room.remove(mesh);
        mesh.dispose();
      });
      room.add(mergedMesh);
    });
  }
  // Physically based architecture receives real light/shadow interaction in High/Cinematic.
  // Plants, acoustic ceiling clouds and timber slats cast the principal soft room shadows.
  room.children.forEach(function (object) {
    if (!object.isMesh || !object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    const hasPhysicalSurface = materials.some(function (material) {
      return material.isMeshStandardMaterial || material.isMeshPhysicalMaterial;
    });
    if (hasPhysicalSurface) object.receiveShadow = true;
    const objectName = object.name || '';
    if (/ROOM_CORNER_PLANT|REAR_WALL_WALNUT_SLATS|FUTURE_CEILING_ACOUSTIC_CLOUDS/.test(objectName)) {
      object.castShadow = true;
    }
  });

  mergeStaticInstanceGroups();
  // Merge the flattened instance batches into the existing static material batches too.
  mergeStaticMeshes();
  // Dispose cached source geometries only when no surviving scene mesh still uses them.
  const liveRoomGeometries = new Set(room.children.map(function (object) { return object.geometry; }).filter(Boolean));
  boxGeometryCache.forEach(function (geometry) { if (!liveRoomGeometries.has(geometry)) geometry.dispose(); });
  cylinderGeometryCache.forEach(function (geometry) { if (!liveRoomGeometries.has(geometry)) geometry.dispose(); });
  boxGeometryCache.clear();
  cylinderGeometryCache.clear();

  // Layered real lighting rig. Hardware-aware profiles control how many fixtures are
  // active and whether the directional daylight light renders shadow maps. No fake decals.
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.enabled = false;

  const ambientFill = new THREE.HemisphereLight(0xfff7ec, 0x75828a, 1.18);
  ambientFill.name = 'ROOM_SKY_AND_BOUNCE_FILL';
  scene.add(ambientFill);

  const windowDaylight = new THREE.DirectionalLight(0xfff0dd, 1.05);
  windowDaylight.name = 'PANORAMIC_WINDOW_DAYLIGHT';
  windowDaylight.position.set(-8.2, 8.4, 3.6);
  windowDaylight.target.position.set(0, 2.15, -0.8);
  windowDaylight.castShadow = false;
  windowDaylight.shadow.mapSize.set(1024, 1024);
  windowDaylight.shadow.camera.near = 0.5;
  windowDaylight.shadow.camera.far = 26;
  windowDaylight.shadow.camera.left = -10;
  windowDaylight.shadow.camera.right = 10;
  windowDaylight.shadow.camera.top = 9;
  windowDaylight.shadow.camera.bottom = -9;
  windowDaylight.shadow.bias = -0.00012;
  windowDaylight.shadow.normalBias = 0.035;
  windowDaylight.shadow.radius = 3;
  scene.add(windowDaylight, windowDaylight.target);

  const realCeilingLightPositions = [
    [-4.25, 6.58, 2.65],
    [4.25, 6.58, 2.65],
    [-4.25, 6.58, -2.75],
    [4.25, 6.58, -2.75]
  ];
  const ceilingDownlights = realCeilingLightPositions.map(function (position, index) {
    const light = new THREE.SpotLight(0xfff2e5, 0, 17, Math.PI / 3.0, 0.78, 2);
    light.name = 'REAL_CEILING_DOWNLIGHT_' + (index + 1);
    light.position.set(position[0], position[1], position[2]);
    light.target.position.set(position[0] * 0.76, 0.08, position[2] * 0.76);
    light.castShadow = false;
    scene.add(light, light.target);
    return light;
  });

  function applyLightingProfile(config) {
    ambientFill.intensity = config.hemisphere;
    windowDaylight.intensity = config.daylight;
    windowDaylight.visible = config.daylight > 0;
    windowDaylight.castShadow = config.shadows;
    const existingShadowMap = windowDaylight.shadow.map;
    if (existingShadowMap && (!config.shadows || existingShadowMap.width !== config.shadowMapSize)) {
      existingShadowMap.dispose();
      windowDaylight.shadow.map = null;
    }
    windowDaylight.shadow.mapSize.set(config.shadowMapSize, config.shadowMapSize);
    windowDaylight.shadow.needsUpdate = true;
    renderer.shadowMap.enabled = config.shadows;
    ceilingDownlights.forEach(function (light, index) {
      const enabled = index < config.ceilingLights;
      light.visible = enabled;
      light.intensity = enabled ? config.ceilingIntensity : 0;
    });
    scene.environmentIntensity = config.environment;
    renderer.toneMappingExposure = config.exposure;
  }

  // First calculate every world transform while traversal is still enabled; freeze only afterwards.
  // Freezing before this pass leaves static roots at identity world matrices and misplaces the board.
  room.children.forEach(function (object) {
    object.updateMatrix();
    object.matrixAutoUpdate = false;
  });
  room.updateMatrix();
  room.matrixAutoUpdate = false;
  room.updateMatrixWorld(true);
  room.children.forEach(function (object) {
    object.matrixWorldAutoUpdate = false;
  });
  room.matrixWorldAutoUpdate = false;

  const presets = {
    front: { target: new THREE.Vector3(0, 2.75, -5), theta: 0, phi: 84, radius: 9.2 },
    wide: { target: new THREE.Vector3(0, 3.0, -0.25), theta: 0, phi: 82, radius: 17.4 },
    left: { target: new THREE.Vector3(1.45, 2.55, -5), theta: -18, phi: 84, radius: 10.5 },
    right: { target: new THREE.Vector3(1.45, 2.55, -5), theta: 18, phi: 84, radius: 10.5 },
    board: { target: new THREE.Vector3(BOARD_CENTER_X, boardCenterY, -5.8), theta: 0, phi: 90, radius: 5.6 },
    roof: { target: new THREE.Vector3(0, 6.15, -0.5), theta: 0, phi: 105, radius: 5.8 }
  };
  const GRAPHICS_PROFILE_ORDER = ['cinematic', 'high', 'balanced', 'efficient', 'minimal'];
  const GRAPHICS_PROFILES = {
    cinematic: {
      label: 'Cinematic', maxDpr: 1.25, anisotropy: 16, targetFps: 60, boardInterval: 30,
      hemisphere: 1.00, daylight: 0.30, ceilingLights: 4, ceilingIntensity: 120,
      environment: 0.72, shadows: true, shadowMapSize: 2048, exposure: 1.04,
      description: 'Maximum detail, full architectural lighting and 2K soft shadows'
    },
    high: {
      label: 'High', maxDpr: 1.00, anisotropy: 8, targetFps: 60, boardInterval: 40,
      hemisphere: 1.06, daylight: 0.24, ceilingLights: 4, ceilingIntensity: 100,
      environment: 0.70, shadows: true, shadowMapSize: 1024, exposure: 1.04,
      description: 'Full-quality materials, layered lighting and 1K soft shadows'
    },
    balanced: {
      label: 'Balanced', maxDpr: 0.90, anisotropy: 4, targetFps: 45, boardInterval: 50,
      hemisphere: 1.28, daylight: 0.10, ceilingLights: 2, ceilingIntensity: 70,
      environment: 0.64, shadows: false, shadowMapSize: 512, exposure: 1.06,
      description: 'Soft daylight with two ceiling lights for everyday hardware'
    },
    efficient: {
      label: 'Efficient', maxDpr: 0.78, anisotropy: 2, targetFps: 30, boardInterval: 66,
      hemisphere: 1.55, daylight: 0.04, ceilingLights: 0, ceilingIntensity: 0,
      environment: 0.55, shadows: false, shadowMapSize: 256, exposure: 1.06,
      description: 'Reduced lighting workload for integrated graphics'
    },
    minimal: {
      label: 'Minimal', maxDpr: 0.64, anisotropy: 1, targetFps: 24, boardInterval: 90,
      hemisphere: 1.60, daylight: 0, ceilingLights: 0, ceilingIntensity: 0,
      environment: 0.46, shadows: false, shadowMapSize: 256, exposure: 1.06,
      description: 'Ambient-only lighting and the lowest practical GPU workload'
    }
  };
  const QUALITY_STORAGE_KEY = 'nerdlyy-classroom-quality';
  let qualityPreference = 'auto';
  let detectedQualityTier = 'balanced';
  let activeQualityTier = 'balanced';
  let activeGraphicsProfile = GRAPHICS_PROFILES.balanced;
  let targetFrameIntervalMs = 1000 / 60;
  let lastAnimationFrameAt = 0;
  let animationTimerId = 0;
  let autoSlowWindows = 0;
  let lastAutoDowngradeAt = 0;
  let profileChangeCount = 0;

  let cameraTween = null;
  let animationFrameId = 0;
  let renderingFrame = false;
  let controlsNeedsUpdate = true;
  function scheduleRender(immediate) {
    if (document.hidden || animationFrameId) return;
    const forceNow = immediate !== false;
    if (forceNow && animationTimerId) {
      window.clearTimeout(animationTimerId);
      animationTimerId = 0;
    }
    if (animationTimerId) return;
    const elapsed = lastAnimationFrameAt ? performance.now() - lastAnimationFrameAt : Infinity;
    const delay = forceNow ? 0 : Math.max(0, targetFrameIntervalMs - elapsed);
    if (delay > 1) {
      animationTimerId = window.setTimeout(function () {
        animationTimerId = 0;
        if (!document.hidden && !animationFrameId) animationFrameId = requestAnimationFrame(animate);
      }, delay);
    } else {
      animationFrameId = requestAnimationFrame(animate);
    }
  }
  // RC-1: embedded camera reporting. This page owns orbit/zoom input; the
  // parent classroom records the camera and commits the custom POV when a
  // gesture ends, driving the hidden Teacher follower to match. Programmatic
  // moves prescribed by the parent (setCameraState) dispatch OrbitControls
  // 'change' as well — the parent drops those echoes via its push guard.
  function reportCameraToParent(gestureEnd) {
    if (!EMBEDDED) return;
    try {
      window.parent.postMessage({
        source: 'nerdlly-future-room',
        type: gestureEnd ? 'camera-gesture-end' : 'camera',
        position: camera.position.toArray(),
        target: controls.target.toArray(),
        fieldOfView: camera.fov
      }, window.location.origin);
    } catch (_) { /* Parent frame may be unloading; the camera stays local. */ }
  }
  const onVisibilityChange = function () {
    if (document.hidden) {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
      if (animationTimerId) window.clearTimeout(animationTimerId);
      animationTimerId = 0;
      lastAnimationFrameAt = 0;
    } else {
      scheduleRender();
    }
  };
  controls.addEventListener('change', function () {
    controlsNeedsUpdate = true;
    if (!renderingFrame) scheduleRender();
    reportCameraToParent(false);
  });
  controls.addEventListener('end', function () {
    reportCameraToParent(true);
  });
  document.addEventListener('visibilitychange', onVisibilityChange);
  const vectorFromPreset = function (preset) {
    const t = THREE.MathUtils.degToRad(preset.theta);
    const p = THREE.MathUtils.degToRad(preset.phi);
    return preset.target.clone().add(new THREE.Vector3(
      preset.radius * Math.sin(p) * Math.sin(t),
      preset.radius * Math.cos(p),
      preset.radius * Math.sin(p) * Math.cos(t)
    ));
  };

  function setZoomSlider() {
    // The zoom slider DOM control is display:none in embedded mode; skip the
    // dead per-camera-update DOM write (audit F-CAM-4).
    if (EMBEDDED) return;
    const distance = camera.position.distanceTo(controls.target);
    const value = THREE.MathUtils.clamp((20 - distance) / (20 - 5.1) * 100, 0, 100);
    document.getElementById('zoom').value = String(Math.round(value));
  }

  // Parent classroom bridge: the shared Nerdlyy ModelViewer owns camera input,
  // while this page contributes only the alternate architectural scene.
  function setCameraState(position, target, fieldOfView) {
    if (!Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)) return false;
    if (!Array.isArray(target) || target.length !== 3 || !target.every(Number.isFinite)) return false;
    cameraTween = null;
    controls.target.fromArray(target);
    const offset = new THREE.Vector3().fromArray(position).sub(controls.target);
    const distance = THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance);
    if (offset.lengthSq() > 1e-8) offset.setLength(distance);
    else offset.set(0, 0, distance);
    camera.position.copy(controls.target).add(offset);
    if (Number.isFinite(fieldOfView)) {
      camera.fov = THREE.MathUtils.clamp(fieldOfView, 30, 75);
      camera.updateProjectionMatrix();
    }
    camera.lookAt(controls.target);
    camera.updateMatrixWorld(true);
    controls.update();
    controlsNeedsUpdate = false;
    setZoomSlider();
    scheduleRender();
    return true;
  }

  function smoothCamera(target, position) {
    controlsNeedsUpdate = true;
    cameraTween = {
      start: performance.now(),
      duration: 780,
      fromPosition: camera.position.clone(),
      toPosition: position.clone(),
      fromTarget: controls.target.clone(),
      toTarget: target.clone()
    };
  }

  function goToView(id) {
    const preset = presets[id] || presets.front;
    controls.enabled = true;
    // Roof view intentionally looks up from inside the studio. Allow that view's
    // 105-degree polar angle, then restore the normal orbit limit on every other view.
    controls.maxPolarAngle = id === 'roof' ? Math.PI * 0.64 : Math.PI * 0.495;
    cameraTween = null;
    const endPosition = vectorFromPreset(preset);
    // smoothCamera captures the current target before interpolating to the new view.
    smoothCamera(preset.target, endPosition);
    document.querySelectorAll('[data-view]').forEach(function (button) {
      button.classList.toggle('active', button.getAttribute('data-view') === id);
    });
    scheduleRender();
  }

  function zoomBy(factor) {
    const offset = camera.position.clone().sub(controls.target);
    offset.multiplyScalar(factor);
    const next = THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance);
    offset.setLength(next);
    camera.position.copy(controls.target).add(offset);
    cameraTween = null;
    controlsNeedsUpdate = controls.update() === true;
    scheduleRender();
    setZoomSlider();
  }

  function getSavedQualityPreference() {
    try {
      const saved = window.localStorage.getItem(QUALITY_STORAGE_KEY)
        || window.localStorage.getItem('nerdlyy-new-room-graphics-quality');
      return saved === 'auto' || GRAPHICS_PROFILE_ORDER.includes(saved) ? saved : 'auto';
    } catch (_) {
      return 'auto';
    }
  }

  function detectSuggestedQuality() {
    const nav = navigator;
    const cores = Number(nav.hardwareConcurrency) || 0;
    const memory = Number(nav.deviceMemory) || 0;
    const pixels = Math.max(1, window.innerWidth * window.innerHeight * Math.pow(window.devicePixelRatio || 1, 2));
    const gpu = String(gpuName || '').toLowerCase();
    let glCaps = null;
    try {
      const gl = renderer.getContext();
      glCaps = {
        maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0,
        maxRenderbufferSize: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 0,
        webgl2: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext
      };
    } catch (_) {
      glCaps = null;
    }

    if (/swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver/u.test(gpu)) return 'minimal';
    if (!glCaps || glCaps.maxTextureSize < 4096 || glCaps.maxRenderbufferSize < 2048) return 'minimal';
    if (cores > 0 && cores <= 2) return 'minimal';
    if (memory > 0 && memory <= 4) return 'minimal';
    if (/intel.*hd graphics (?:4[0-9]{2}|5[0-9]{2}|6[0-9]{2})|intel.*uhd graphics (?:6[0-9]{2})/u.test(gpu)) return 'efficient';
    if (cores > 0 && cores <= 4) return 'efficient';
    if (memory > 0 && memory <= 8) return 'balanced';
    if (pixels >= 7_500_000 || (cores > 0 && cores <= 6)) return 'balanced';
    if (/geforce rtx|geforce gtx 1[6-9]|radeon rx [5-9][0-9]{3}|apple m[2-9]|arc a[357][0-9]{2}/u.test(gpu)
        && (!memory || memory >= 16) && (!cores || cores >= 8)) return 'cinematic';
    if (cores >= 8 && memory >= 12) return 'high';
    return 'balanced';
  }

  function refreshQualityControls() {
    document.querySelectorAll('[data-quality]').forEach(function (button) {
      const value = button.getAttribute('data-quality');
      const selected = value === qualityPreference;
      const runningAutoTier = qualityPreference === 'auto' && value === activeQualityTier;
      button.classList.toggle('active', selected);
      button.classList.toggle('running', runningAutoTier);
      button.setAttribute('aria-pressed', String(selected));
    });
    const config = activeGraphicsProfile;
    const dpr = Math.min(window.devicePixelRatio || 1, config.maxDpr);
    const percent = Math.round(dpr / Math.max(1, window.devicePixelRatio || 1) * 100);
    const prefix = qualityPreference === 'auto' ? 'Auto → ' : 'Manual · ';
    const status = document.getElementById('render-profile');
    status.textContent = prefix + config.label + ' · ' + percent + '% · ' + config.targetFps + ' FPS cap';
    status.title = config.description + (qualityPreference === 'auto' ? ' · selected from hardware signals' : ' · manually selected');
    if (window.__NERDLLY_ROOM_TEST__) {
      window.__NERDLLY_ROOM_TEST__.quality = activeQualityTier;
      window.__NERDLLY_ROOM_TEST__.qualityPreference = qualityPreference;
      window.__NERDLLY_ROOM_TEST__.detectedQualityTier = detectedQualityTier;
      window.__NERDLLY_ROOM_TEST__.graphicsProfile = {
        maxDpr: config.maxDpr,
        actualPixelRatio: renderer.getPixelRatio(),
        anisotropy: config.anisotropy,
        targetFps: config.targetFps,
        boardIntervalMs: config.boardInterval,
        hemisphere: config.hemisphere,
        daylight: config.daylight,
        activeCeilingLights: config.ceilingLights,
        environment: config.environment,
        shadows: config.shadows,
        shadowMapSize: config.shadowMapSize,
        exposure: config.exposure
      };
      window.__NERDLLY_ROOM_TEST__.profileChangeCount = profileChangeCount;
    }
  }

  function applyGraphicsTier(level, reason) {
    const tier = GRAPHICS_PROFILE_ORDER.includes(level) ? level : 'balanced';
    const config = GRAPHICS_PROFILES[tier];
    activeQualityTier = tier;
    activeGraphicsProfile = config;
    profileChangeCount += 1;
    targetFrameIntervalMs = 1000 / config.targetFps;
    LIVE_BOARD_UPLOAD_INTERVAL = config.boardInterval;

    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, config.maxDpr);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);

    // Keep the same environment, normal maps, materials and texture identities.
    // Only sampling quality changes; this avoids shader replacement and GLB/scene reloads.
    const textures = new Set();
    scene.traverse(function (object) {
      if (!object.isMesh || !object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(function (material) {
        Object.keys(material).forEach(function (key) {
          const value = material[key];
          if (value && value.isTexture) textures.add(value);
        });
      });
    });
    if (scene.environment) textures.add(scene.environment);
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.forEach(function (texture) {
      texture.anisotropy = Math.max(1, Math.min(maxAnisotropy, config.anisotropy));
      // three.js re-reads anisotropy only on re-upload: without needsUpdate the
      // change silently waited for a future texture update (often never).
      texture.needsUpdate = true;
    });
    scene.environment = environmentTexture;
    applyLightingProfile(config);

    if (qualityPreference === 'auto' && reason !== 'auto-downshift') autoSlowWindows = 0;
    refreshQualityControls();
    scheduleRender();
  }

  function setQualityPreference(value, persist) {
    const next = value === 'auto' || GRAPHICS_PROFILE_ORDER.includes(value) ? value : 'auto';
    qualityPreference = next;
    if (persist !== false) {
      try { window.localStorage.setItem(QUALITY_STORAGE_KEY, next); } catch (_) { /* Session-only if storage is blocked. */ }
    }
    autoSlowWindows = 0;
    lastAutoDowngradeAt = performance.now();
    applyGraphicsTier(next === 'auto' ? detectedQualityTier : next, 'preference');
  }

  function setQuality(level) {
    // Kept as a small public helper for the local test harness and existing controls.
    setQualityPreference(level, true);
  }

  document.querySelectorAll('[data-view]').forEach(function (button) {
    button.addEventListener('click', function () { goToView(button.getAttribute('data-view')); });
  });
  document.querySelectorAll('[data-quality]').forEach(function (button) {
    button.addEventListener('click', function () { setQuality(button.getAttribute('data-quality')); });
  });
  document.getElementById('reset').addEventListener('click', function () { goToView('wide'); });
  document.getElementById('zoom-in').addEventListener('click', function () { zoomBy(0.86); });
  document.getElementById('zoom-out').addEventListener('click', function () { zoomBy(1.16); });
  document.getElementById('zoom').addEventListener('input', function (event) {
    const value = Number(event.target.value);
    const distance = 20 - value / 100 * (20 - 5.1);
    const offset = camera.position.clone().sub(controls.target).setLength(distance);
    camera.position.copy(controls.target).add(offset);
    cameraTween = null;
    controlsNeedsUpdate = controls.update() === true;
    scheduleRender();
  });

  const initial = presets.wide;
  camera.position.copy(vectorFromPreset(initial));
  controls.target.copy(initial.target);
  controls.update();
  document.querySelectorAll('[data-view]').forEach(function (button) {
    button.classList.toggle('active', button.getAttribute('data-view') === 'wide');
  });

  let lastStageWidth = 0;
  let lastStageHeight = 0;
  let lastDevicePixelRatio = 0;
  const resize = function () {
    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    const requestedDpr = Math.min(window.devicePixelRatio || 1, activeGraphicsProfile.maxDpr);
    const changed = width !== lastStageWidth || height !== lastStageHeight || Math.abs(requestedDpr - lastDevicePixelRatio) > 0.001;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (changed) {
      lastStageWidth = width;
      lastStageHeight = height;
      lastDevicePixelRatio = requestedDpr;
      renderer.setPixelRatio(requestedDpr);
      renderer.setSize(width, height);
    }
    scheduleRender();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);

  let frameCount = 0;
  let lastSample = performance.now();
  let currentFps = 0;
  let frameMs = 0;
  const statFps = document.getElementById('stat-fps');
  const statFrame = document.getElementById('stat-frame');
  const statCalls = document.getElementById('stat-calls');
  const statTris = document.getElementById('stat-tris');

  const gl = renderer.getContext();
  let gpuName = 'WebGL renderer';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) gpuName = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || gpuName;
  } catch (_) { /* Optional browser diagnostic extension. */ }

  detectedQualityTier = detectSuggestedQuality();
  qualityPreference = getSavedQualityPreference();

  window.__NERDLLY_ROOM_TEST__ = {
    ready: true,
    sourceGLBLoaded: false,
    sourceGLBRequested: false,
    quality: activeQualityTier,
    qualityPreference: qualityPreference,
    detectedQualityTier: detectedQualityTier,
    graphicsProfile: null,
    profileChangeCount: 0,
    gpu: gpuName,
    boundsMeters: { width: 14.48, height: 7.2, depth: 12.35 },
    originalRoofHeightMeters: 6.0,
    liftedRoofHeightMeters: 7.2,
    lightingMode: 'tiered HDR reflections, daylight, ceiling downlights and optional PCF soft shadows',
    shadowMapsEnabled: renderer.shadowMap.enabled,
    realtimePointLights: 0,
    realtimeDirectionalLights: windowDaylight.visible ? 1 : 0,
    realtimeSpotLights: ceilingDownlights.filter(function (light) { return light.visible; }).length,
    staticFakeLightPools: 0,
    staticWallWashCards: 0,
    boardMeters: { width: 8.208, height: 4.617 },
    boardRenderSurfaceReady: !!boardBaseMaterial && !!boardRenderSurface,
    boardHasImageTexture: false,
    boardContentMode: 'blank until live Teacher text arrives',
    architectureMode: 'open future learning studio with clear floor, centred blank teaching board, campus glazing and uninterrupted side walls; no desks, chairs, tables or wall screens',
    rendererInfo: null,
    fps: null,
    frameMs: null,
    renderCount: 0,
    hologramActive: false,
    getCameraState: function () { return { position: camera.position.toArray(), target: controls.target.toArray(), fieldOfView: camera.fov, maxPolarAngle: controls.maxPolarAngle }; },
    setCameraState: setCameraState,
    setQualityPreference: function (value) { setQualityPreference(value, false); },
    setBoardTheme: setBoardTheme,
    getQualityState: function () { return { preference: qualityPreference, activeTier: activeQualityTier, detectedTier: detectedQualityTier, profile: activeGraphicsProfile, lighting: { hemisphere: ambientFill.intensity, daylight: windowDaylight.intensity, activeCeilingLights: ceilingDownlights.filter(function (light) { return light.visible; }).length, environment: scene.environmentIntensity, shadows: renderer.shadowMap.enabled, shadowMapSize: windowDaylight.shadow.mapSize.width }, render: { pixelRatio: renderer.getPixelRatio(), targetFps: activeGraphicsProfile.targetFps } }; },
    goToView: goToView,
    appendLiveBoardText: appendLiveBoardText,
    setLiveBoardText: setLiveBoardText,
    clearLiveBoardText: clearLiveBoardText,
    setEmbeddedMode: function () { return document.documentElement.classList.contains('embedded-room'); },
    getBoardTextMetrics: function () { return { visible: liveBoardState.visible, pendingCharacters: liveBoardState.pendingText.length, totalCharacters: liveBoardState.totalCharacters, lastBatchCharacters: liveBoardState.lastBatchCharacters, textureUploads: liveBoardState.uploadCount, uploadedBytes: liveBoardState.uploadedBytes, lineCount: liveBoardState.lines.length, mathLineCount: liveBoardState.mathLines.filter(Boolean).length, revealCharsPerSecond: LIVE_BOARD_REVEAL_CHARS_PER_SECOND, maxRevealPerTick: LIVE_BOARD_MAX_REVEAL_PER_TICK, textureWidth: LIVE_BOARD_WIDTH, textureHeight: LIVE_BOARD_LINE_HEIGHT, uploadIntervalMs: LIVE_BOARD_UPLOAD_INTERVAL, rowTextures: liveBoardRows.length, wrapOwner: 'parent', overflowed: liveBoardState.overflowed }; },
    getSceneState: function () {
      const objectNames = room.children.map(function (object) { return object.name || ''; });
      const forbiddenObjects = objectNames.filter(function (name) {
        return /CLASSROOM_DESK|CHAIR|HOLO_TABLE|FUTURE_HOLO_TABLE|TEACHER_STAGE|WALL_WASH|BAKED_FLOOR_LIGHT/i.test(name);
      });
      return {
        boardCenter: [BOARD_CENTER_X, boardCenterY, boardCenterZ],
        boardHorizontallyCentered: BOARD_CENTER_X === 0,
        boardHasImageTexture: false,
        boardTheme: activeBoardTheme,
        lightweightLighting: 'tiered HDR reflections, daylight, ceiling downlights and optional PCF soft shadows',
        realtimeSpotLights: ceilingDownlights.filter(function (light) { return light.visible; }).length,
        realtimeDirectionalLights: windowDaylight.visible ? 1 : 0,
        staticFakeLightPools: 0,
        staticWallWashCards: 0,
        shadowsEnabled: renderer.shadowMap.enabled,
        sidePhysicsDisplaysRemoved: !objectNames.some(function (name) { return /SIDE_WALL_LEARNING_DISPLAY|PHYSICS_LAB|SIDE_WALL_DISPLAY/.test(name); }),
        furnitureRemoved: forbiddenObjects.length === 0,
        forbiddenObjects: forbiddenObjects,
        roomObjectNames: objectNames,
        liveTextVisible: boardLiveGroup.visible,
        boardSurfacePosition: boardRenderSurface.position.toArray(),
        boardSurfaceWorldPosition: new THREE.Vector3().setFromMatrixPosition(boardRenderSurface.matrixWorld).toArray(),
        boardSurfaceParent: boardRenderSurface.parent ? boardRenderSurface.parent.name : null,
        boardSurfaceInRoom: room.children.includes(boardRenderSurface),
        liveGroupParent: boardLiveGroup.parent ? boardLiveGroup.parent.name : null,
        liveGroupInRoom: room.children.includes(boardLiveGroup),
        liveGroupWorld: boardLiveGroup.matrixWorld.toArray(),
        liveBackgroundParent: boardLiveBackground.parent ? boardLiveBackground.parent.name : null,
        liveLineWorld: liveBoardLineMeshes[0].matrixWorld.toArray(),
        boardSurfaceMaterial: 'solid matte navy; no image texture',
        liveBackgroundWorldPosition: new THREE.Vector3().setFromMatrixPosition(boardLiveBackground.matrixWorld).toArray(),
        liveBackgroundVisible: boardLiveBackground.visible,
        liveGroupMatrixFrozen: boardLiveGroup.matrixAutoUpdate === false && boardLiveGroup.matrixWorldAutoUpdate === false,
        roomChildren: room.children.length,
        staticRootTransformsFrozen: room.children.filter(function (object) { return object.matrixAutoUpdate === false && object.matrixWorldAutoUpdate === false; }).length,
        animatedRootWorldTraversal: false,
        roomTransformFrozen: room.matrixAutoUpdate === false && room.matrixWorldAutoUpdate === false
      };
    },
    getRenderState: function () { return { pixelRatio: renderer.getPixelRatio(), canvasWidth: renderer.domElement.width, canvasHeight: renderer.domElement.height, renderCount: this.renderCount }; }
  };

  function animate(now) {
    animationFrameId = 0;
    if (document.hidden) return;
    lastAnimationFrameAt = now;
    // try/finally: one exception inside a frame used to leave renderingFrame
    // stuck true forever — controls 'change' then never scheduled again and
    // the camera froze until a full page reload.
    renderingFrame = true;
    try {
    if (cameraTween) {
      const elapsed = now - cameraTween.start;
      const t = THREE.MathUtils.clamp(elapsed / cameraTween.duration, 0, 1);
      const eased = t * t * (3 - 2 * t);
      camera.position.lerpVectors(cameraTween.fromPosition, cameraTween.toPosition, eased);
      controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, eased);
      if (t >= 1) {
        cameraTween = null;
        setZoomSlider();
      }
    }
    const controlsChanged = (controlsNeedsUpdate || cameraTween) ? controls.update() === true : false;
    controlsNeedsUpdate = controlsChanged;
    flushLiveBoardText(now);
    renderer.render(scene, camera);
    window.__NERDLLY_ROOM_TEST__.renderCount += 1;
    const renderedInfo = renderer.info.render;
    statCalls.textContent = String(renderedInfo.calls);
    statTris.textContent = renderedInfo.triangles.toLocaleString();
    // Capture the last completed render immediately. The room is intentionally on-demand,
    // so waiting for a one-second animation window would leave diagnostics empty at rest.
    window.__NERDLLY_ROOM_TEST__.rendererInfo = {
      calls: renderedInfo.calls,
      triangles: renderedInfo.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures
    };
    renderingFrame = false;

    frameCount += 1;
    if (now - lastSample >= 1000) {
      const elapsed = now - lastSample;
      // On-demand rendering idles for minutes between frames: a lone frame over
      // a long window is not a real 0.02 FPS sample. Skip the sample (and the
      // auto-downshift decision) unless frames are actually streaming.
      const streaming = elapsed <= 2_500 && frameCount >= 2;
      currentFps = streaming ? frameCount * 1000 / elapsed : currentFps;
      frameMs = elapsed / Math.max(1, frameCount);
      frameCount = 0;
      lastSample = now;
      const info = renderer.info.render;
      statFps.textContent = streaming ? String(Math.round(currentFps)) : '—';
      statFrame.textContent = streaming ? frameMs.toFixed(1) + ' ms' : 'idle';
      window.__NERDLLY_ROOM_TEST__.fps = streaming ? Number(currentFps.toFixed(1)) : null;
      window.__NERDLLY_ROOM_TEST__.frameMs = streaming ? Number(frameMs.toFixed(2)) : null;

      // P1, single quality authority: in embedded mode the parent classroom
      // owns the tier (it pushes the resolved tier over the bridge). An
      // iframe-side auto-downshift would re-light the room mid-lesson behind
      // the parent's back — the two sovereign controllers used to oscillate.
      if (qualityPreference === 'auto' && streaming && !EMBEDDED) {
        const currentIndex = GRAPHICS_PROFILE_ORDER.indexOf(activeQualityTier);
        const slow = currentFps < activeGraphicsProfile.targetFps * 0.72 || frameMs > 46;
        autoSlowWindows = slow ? autoSlowWindows + 1 : 0;
        if (autoSlowWindows >= 4 && currentIndex >= 0 && currentIndex < GRAPHICS_PROFILE_ORDER.length - 1
            && now - lastAutoDowngradeAt >= 6500) {
          const nextTier = GRAPHICS_PROFILE_ORDER[currentIndex + 1];
          lastAutoDowngradeAt = now;
          autoSlowWindows = 0;
          applyGraphicsTier(nextTier, 'auto-downshift');
        }
      }
    }
    if (cameraTween || controlsNeedsUpdate || liveBoardState.pendingText) scheduleRender(false);
    } finally {
      renderingFrame = false;
    }
  }
  renderer.domElement.addEventListener('webglcontextlost', function (event) {
    // Without preventDefault the browser never fires webglcontextrestored.
    event.preventDefault();
    console.warn('[Nerdlyy Studio] WebGL context lost; waiting for restore.');
    if (animationFrameId) { window.cancelAnimationFrame(animationFrameId); animationFrameId = 0; }
  }, false);
  renderer.domElement.addEventListener('webglcontextrestored', function () {
    console.info('[Nerdlyy Studio] WebGL context restored; resuming rendering.');
    scheduleRender(true);
  }, false);
  setQualityPreference(qualityPreference, false);
  try {
    setBoardTheme(window.localStorage.getItem('nerdlyy-classroom-board-theme') || 'midnight');
  } catch (_) {
    setBoardTheme('midnight');
  }
  setZoomSlider();
  scheduleRender();
  loadNode.style.display = 'none';

  // Lifecycle hygiene (audit F-GL-2): when the parent classroom removes this
  // iframe on a room switch, or the tab navigates away, release GPU and
  // listener resources instead of relying on context teardown alone. Long
  // sessions used to accumulate undisposed geometries/materials/textures.
  let disposed = false;
  window.addEventListener('pagehide', function () {
    if (disposed) return;
    disposed = true;
    try {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (animationTimerId) window.clearTimeout(animationTimerId);
      animationFrameId = 0;
      animationTimerId = 0;
      resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('orientationchange', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      scene.traverse(function (object) {
        if (!object.isMesh) return;
        if (object.geometry) object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(function (material) {
          if (!material) return;
          Object.keys(material).forEach(function (key) {
            const value = material[key];
            if (value && value.isTexture) value.dispose();
          });
          if (typeof material.dispose === 'function') material.dispose();
        });
      });
      liveBoardHeader.texture.dispose();
      liveBoardRows.forEach(function (strip) { strip.texture.dispose(); });
      renderer.dispose();
    } catch (_) { /* Best-effort teardown; the document is going away anyway. */ }
  });
})();
