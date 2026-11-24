import { SessionCoordinator } from '../dist/index.js';

const session = new SessionCoordinator({
  sessionId: 'lesson-42',
  participants: {
    text: { execute: (action) => ({ accepted: true, command: action.command }) },
    board: { execute: (action, context) => { context.emit({ type: 'board.updated', payload: action.payload }); } },
  },
});
session.subscribe((event) => console.log(event.sequence, event.type));
const result = await session.submit({
  version: '1', turnId: 'turn-1', requestId: 'request-1',
  actions: [
    { version: '1', id: 'answer', capability: 'text', command: 'text.present', payload: { text: 'A triangle has three sides.' }, failurePolicy: 'stop-turn' },
    { version: '1', id: 'board', capability: 'board', command: 'board.present', payload: { heading: 'Triangles', revealed: true }, failurePolicy: 'continue' },
  ],
});
console.log('result:', result.status);
await session.close();
