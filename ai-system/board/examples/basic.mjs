import { presentationFromBrainResponse, serializeMathML } from '../dist/index.js';

const response = {
  version: '2',
  response: { blocks: [
    { type: 'heading', level: 2, text: 'The trajectory' },
    { type: 'paragraph', text: 'Horizontal and vertical motion can be modeled independently.' },
    { type: 'math', expression: 'x = v_0 \\cos(\\theta)t', display: true },
    { type: 'table', columns: ['Quantity', 'Model'], rows: [['Horizontal velocity', 'constant'], ['Vertical acceleration', '-g']] },
  ] },
};
const board = presentationFromBrainResponse(response, { id: 'projectile-motion', title: 'Projectile Motion', subtitle: 'Position and velocity', layout: 'split' });
console.log(`${board.title}: ${board.steps.length} step, ${board.steps[0].blocks.length} blocks`);
console.log(`Safe MathML preview: ${serializeMathML('x = v_0 \\cos(\\theta)t', true).slice(0, 180)}…`);
