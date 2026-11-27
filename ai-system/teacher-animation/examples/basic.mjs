import { adaptBrainBehaviour, resolveTeacherClipPlan } from '../dist/index.js';

const explanation = resolveTeacherClipPlan(adaptBrainBehaviour({ kind: 'explain', intensity: 0.8 }, 'lesson-42-explain'));
const speaking = resolveTeacherClipPlan({ version: '1', eventId: 'voice-segment-4', kind: 'speak', speechStyle: 'example' });
const pointing = resolveTeacherClipPlan({ version: '1', eventId: 'board-point-1', kind: 'point', target: 'upper-right' });
console.log(`Brain explain: ${explanation.bodyClip} + ${explanation.faceClip}`);
console.log(`Voice example: ${speaking.bodyClip} + ${speaking.faceClip}`);
console.log(`Board point: ${pointing.bodyClip}`);
