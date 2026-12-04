import type { ComponentProps } from 'react';
import { ModelViewer } from '../../web/frontend/src/components/3d/ModelViewer';

const classroomViewerProps = {
  src: '/generated/room-v3.glb',
  poster: '/room-preview.png',
  alt: 'Nerdlyy classroom',
  environmentImage: 'neutral',
  exposure: 0.95,
  toneMapping: 'aces',
  classroomColorCorrection: true,
  staticLighting: true,
} satisfies ComponentProps<typeof ModelViewer>;

void classroomViewerProps;
