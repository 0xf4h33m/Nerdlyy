import { renderSceneToSvg, simulateAt } from '../dist/index.js';

const projectileScene = {
  version: '1', kind: 'simulation', width: 720, height: 460, title: 'Projectile motion', background: '#f7fafc',
  xRange: { min: 0, max: 10 }, yRange: { min: 0, max: 8 },
  gravity: { x: 0, y: -9.8 }, duration: 1.6, timeStep: 0.02, groundY: 0, restitution: 0,
  bodies: [{ id: 'projectile', position: { x: 0.5, y: 0.5 }, velocity: { x: 4.5, y: 6.5 }, radius: 0.18, color: '#ff785d' }],
};

for (const time of [0, 0.4, 0.8, 1.2, 1.6]) {
  const frame = simulateAt(projectileScene, time);
  const body = frame.bodies[0];
  console.log(`t=${time.toFixed(1)}s position=(${body?.position.x.toFixed(2)}, ${body?.position.y.toFixed(2)})`);
}
console.log('Safe SVG preview characters:', renderSceneToSvg(projectileScene, { time: 0.8 }).length);
