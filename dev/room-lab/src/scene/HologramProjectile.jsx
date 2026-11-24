import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const pointOnArc = (t) => new THREE.Vector3(-2.25 + 4.5 * t, 0.3 + Math.sin(Math.PI * t) * 1.42, 0);

export default function HologramProjectile({ visible, motion, scale, rotation, intensity }) {
  const root = useRef();
  const ball = useRef();
  const { invalidate } = useThree();
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-2.25, 0.3, 0),
    new THREE.Vector3(0, 3.1, 0),
    new THREE.Vector3(2.25, 0.3, 0),
  ), []);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 64, 0.025, 8, false), [curve]);

  useEffect(() => {
    if (root.current) root.current.visible = visible;
    if (root.current) root.current.rotation.y = rotation;
    invalidate();
  }, [visible, rotation, invalidate]);

  useFrame((state) => {
    if (!root.current || !visible) return;
    root.current.scale.setScalar(scale);
    if (motion) {
      const t = (state.clock.elapsedTime * 0.28) % 1;
      const pt = pointOnArc(t);
      ball.current.position.copy(pt);
      root.current.rotation.y += 0.0025;
      invalidate();
    } else if (ball.current) {
      ball.current.position.copy(pointOnArc(0.5));
    }
  });

  useEffect(() => () => tube.dispose(), [tube]);

  return (
    <group ref={root} position={[0, 2.05, -8.0]} visible={visible}>
      <mesh geometry={tube}>
        <meshStandardMaterial color="#5adfff" emissive="#37c9f5" emissiveIntensity={intensity * 0.8} transparent opacity={0.64} />
      </mesh>
      <mesh ref={ball} position={pointOnArc(0.5).toArray()}>
        <sphereGeometry args={[0.24, 24, 16]} />
        <meshStandardMaterial color="#ff785d" emissive="#ff684d" emissiveIntensity={intensity * 1.3} metalness={0.18} roughness={0.2} />
      </mesh>
      <mesh position={[-2.25, 0.3, 0]}>
        <sphereGeometry args={[0.09, 16, 12]} />
        <meshBasicMaterial color="#fff2e7" />
      </mesh>
      <mesh position={[2.25, 0.3, 0]}>
        <sphereGeometry args={[0.09, 16, 12]} />
        <meshBasicMaterial color="#75e6ff" />
      </mesh>
    </group>
  );
}
