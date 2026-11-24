import { performance } from 'node:perf_hooks';
import { LearningEngine, MemoryLearningRepository } from '../dist/index.js';

const learning = new LearningEngine({ repository: new MemoryLearningRepository() });
const start = performance.now();
for (let index = 0; index < 2_000; index += 1) await learning.recordAssessment('performance-scope', {
  version: '1', assessmentId: `assessment-${index}`, subjectId: 'math', skillId: `skill-${index % 40}`,
  outcome: index % 5 === 0 ? 'incorrect' : 'correct', difficulty: index % 3 === 0 ? 'challenging' : 'standard',
  hintsUsed: index % 7 === 0 ? 1 : 0, assessedAt: '2026-11-24T00:00:00.000Z',
});
const elapsedMs = performance.now() - start;
const progress = await learning.getProgress('performance-scope');
if (progress.assessmentCount !== 2_000 || progress.profiles.length !== 40 || elapsedMs > 5_000) {
  throw new Error(`Learning performance check failed: ${progress.assessmentCount} results in ${elapsedMs.toFixed(1)}ms`);
}
console.log(JSON.stringify({ assessments: progress.assessmentCount, skills: progress.profiles.length, elapsedMs: Number(elapsedMs.toFixed(1)) }));
