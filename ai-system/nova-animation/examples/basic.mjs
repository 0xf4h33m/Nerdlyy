import { adaptBrainBehaviour, resolveNovaClipPlan } from '../dist/index.js';

const explanation = resolveNovaClipPlan(adaptBrainBehaviour({ kind: 'explain', intensity: 0.8 }, 'lesson-42-explain'));
const speaking = resolveNovaClipPlan({ version: '1', eventId: 'voice-segment-4', kind: 'speak', speechStyle: 'example' });
const pointing = resolveNovaClipPlan({ version: '1', eventId: 'board-point-1', kind: 'point', target: 'upper-right' });
console.log(`Brain explain: ${explanation.bodyClip} + ${explanation.faceClip}`);
console.log(`Voice example: ${speaking.bodyClip} + ${speaking.faceClip}`);
console.log(`Board point: ${pointing.bodyClip}`);
