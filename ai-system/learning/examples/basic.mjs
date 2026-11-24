import { LearningEngine, MemoryLearningRepository } from '../dist/index.js';

const learning = new LearningEngine({ repository: new MemoryLearningRepository() });
const result = await learning.recordAssessment('demo-student-scope', {
  version: '1', assessmentId: 'attempt-physics-0001', subjectId: 'physics', skillId: 'projectile-motion',
  outcome: 'partial', difficulty: 'standard', hintsUsed: 1, misconceptionCodes: ['axis-confusion'],
  assessedAt: new Date().toISOString(),
});
console.log({ mastery: result.profile.mastery, level: result.profile.level, nextReviewAt: result.profile.nextReviewAt });
console.log('Brain observations:', (await learning.toBrainObservations('demo-student-scope')).observations.length);
