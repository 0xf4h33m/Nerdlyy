/* Nerdlyy — Gyroscope 3D scene: spinning wheel on a pivot, precessing steadily.
   Rendering ONLY — precession/spin angles come from N.physics.gyro3d. */
(function (N) {
  'use strict';

  function create(container, opts) {
    opts = opts || {};
    var base = N.labs.lab3d.create(container, { units: 14, ground: true, axes: false, onTick: opts.onTick });
    if (!base) return null;
    var THREE = window.THREE;
    var scene = base.scene;
    var api = {};

    /* ---------- pedestal ---------- */
    var pedestal = new THREE.Group();
    var basePlate = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.6, 0.5, 32),
      new THREE.MeshStandardMaterial({ color: 0x223252, roughness: 0.6, metalness: 0.3 })
    );
    basePlate.position.y = 0.25;
    basePlate.castShadow = true;
    pedestal.add(basePlate);
    var post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 8.4, 20),
      new THREE.MeshStandardMaterial({ color: 0x2A3A5C, roughness: 0.5, metalness: 0.4 })
    );
    post.position.y = 4.2;
    post.castShadow = true;
    pedestal.add(post);
    var pivotCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xFF6B50, roughness: 0.35, metalness: 0.5 })
    );
    pivotCap.position.y = 8.5;
    pedestal.add(pivotCap);
    scene.add(pedestal);

    /* ---------- gyro assembly: precesses about vertical, tilts on the axle ---------- */
    var gyro = new THREE.Group();        // precession (φ) about y
    gyro.position.y = 8.5;
    pedestal.add(gyro);

    var tiltGroup = new THREE.Group();   // fixed tilt about z (axle dips slightly)
    tiltGroup.rotation.z = -4 * Math.PI / 180;
    gyro.add(tiltGroup);

    var axle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 9.6, 12),
      new THREE.MeshStandardMaterial({ color: 0xC9D2DF, roughness: 0.35, metalness: 0.75 })
    );
    axle.rotation.z = Math.PI / 2;       // axle along x
    tiltGroup.add(axle);

    // counterweight tip (opposite the rotor)
    var counterweight = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0x172747, roughness: 0.4, metalness: 0.6 })
    );
    counterweight.position.x = -4.6;
    tiltGroup.add(counterweight);

    /* rotor: disc + spokes + rim, spins ψ about its own axle (local x) */
    var rotor = new THREE.Group();
    rotor.position.x = 3.2;
    tiltGroup.add(rotor);
    var disc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 0.22, 48),
      new THREE.MeshStandardMaterial({ color: 0xFFD166, roughness: 0.35, metalness: 0.55 })
    );
    disc.rotation.z = Math.PI / 2;       // disc plane ⊥ axle (axis along x)
    disc.castShadow = true;
    rotor.add(disc);
    var rim = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.14, 12, 60),
      new THREE.MeshStandardMaterial({ color: 0xE4573F, roughness: 0.4, metalness: 0.5 })
    );
    rim.rotation.y = Math.PI / 2;
    rotor.add(rim);
    var spokeMat = new THREE.MeshStandardMaterial({ color: 0x172747, roughness: 0.5, metalness: 0.4 });
    for (var s = 0; s < 6; s++) {
      var spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 5.0, 0.08), spokeMat);
      spoke.rotation.x = s * Math.PI / 6;
      rotor.add(spoke);
    }
    var hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.6, 16),
      new THREE.MeshStandardMaterial({ color: 0x2A3A5C, roughness: 0.4, metalness: 0.6 })
    );
    hub.rotation.z = Math.PI / 2;
    rotor.add(hub);

    /* ---------- vectors ---------- */
    var lArrow = base.arrow(0x1E9E7B, [1, 0, 0], [0, 0, 0], 6);   // L along +axle
    gyro.add(lArrow);
    lArrow.position.set(0, 0, 0);
    var tauArrow = base.arrow(0xFF6B50, [0, 0, 1], [0, 0, 0], 4); // τ = r × F (horizontal, ⊥ axle)
    gyro.add(tauArrow);
    var gArrow = base.arrow(0x4A7DE0, [0, -1, 0], [3.2, 0, 0], 4); // weight at the rotor
    tiltGroup.add(gArrow);

    var lLabel = base.label('L', '#1E9E7B', 3.2);
    scene.add(lLabel);
    var tauLabel = base.label('τ', '#FF6B50', 3.2);
    scene.add(tauLabel);
    var omegaLabel = base.label('ω', '#B8860B', 3.2);
    scene.add(omegaLabel);

    /* ---------- precession trail ring on the ground ---------- */
    var ringPts = [];
    for (var k = 0; k <= 96; k++) {
      var a = k / 96 * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a) * 3.2, 0.04, -Math.sin(a) * 3.2));
    }
    var groundRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ringPts),
      new THREE.LineBasicMaterial({ color: 0xFF6B50, transparent: true, opacity: 0.35 })
    );
    scene.add(groundRing);
    var dropLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineDashedMaterial({ color: 0xFF6B50, dashSize: 0.4, gapSize: 0.3, transparent: true, opacity: 0.5 })
    );
    scene.add(dropLine);

    api.setTilt = function (deg) {
      tiltGroup.rotation.z = -(deg || 0) * Math.PI / 180;
    };

    api.setPose = function (pose, opts2) {
      opts2 = opts2 || {};
      gyro.rotation.y = -pose.phi;                    // precession about vertical
      tiltGroup.rotation.z = -pose.tilt;
      rotor.rotation.x = pose.psi;                    // rotor spin about its axle
      // rotor world position for the drop line + ω label
      var wp = new THREE.Vector3();
      rotor.getWorldPosition(wp);
      dropLine.visible = api.showGuides !== false;
      if (dropLine.visible) {
        dropLine.geometry.dispose();
        dropLine.geometry = new THREE.BufferGeometry().setFromPoints([wp, new THREE.Vector3(wp.x, 0.05, wp.z)]);
        dropLine.computeLineDistances();
      }
      // L arrow: along the axle (+x of tiltGroup, in world)
      var lDir = new THREE.Vector3(1, 0, 0).applyQuaternion(tiltGroup.getWorldQuaternion(new THREE.Quaternion()));
      lArrow.setDirection(lDir);
      lArrow.setLength(6, 1.3, 0.7);
      lLabel.position.copy(wp).add(lDir.clone().multiplyScalar(8.4));
      // τ arrow: horizontal, perpendicular to the horizontal projection of the axle
      var h = new THREE.Vector3(lDir.x, 0, lDir.z).normalize();
      var tauDir = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), h).negate();
      tauArrow.setDirection(tauDir);
      tauArrow.setLength(4.4, 1.0, 0.55);
      tauArrow.position.set(0, 0, 0);
      tauLabel.position.copy(tauDir.clone().multiplyScalar(6)).add(new THREE.Vector3(0, 1.4, 0));
      omegaLabel.position.copy(wp).add(new THREE.Vector3(0, 3.4, 0));
      omegaLabel.visible = opts2.spinning !== false;
    };

    api.setToggles = function (t) {
      api.showGuides = !!t.guides;
      groundRing.visible = !!t.guides;
      dropLine.visible = !!t.guides;
      lArrow.visible = tauArrow.visible = gArrow.visible = !!t.vectors;
      lLabel.visible = tauLabel.visible = omegaLabel.visible = !!t.vectors;
    };
    api.showGuides = true;

    api.cameraPreset = function (mode) {
      if (mode === 'top') base.setOrbit(-Math.PI / 2, 0.16, 26, [0, 4, 0]);
      else if (mode === 'side') base.setOrbit(0.02, 1.42, 24, [0, 6, 0]);
      else base.setOrbit(0.8, 1.05, 24, [0, 6, 0]);
    };

    api.dispose = base.dispose;
    return api;
  }

  N.labs = N.labs || {};
  N.labs.gyroScene = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
