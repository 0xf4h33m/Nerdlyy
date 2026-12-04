import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../src/server/curriculum-recommendation-policy.ts', import.meta.url), 'utf8');
const compiled = ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 });
const url = 'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64');
const { mayRecommendTopic, mayRecommendLab, recommendationLabel } = await import(url);

test('current and reduced topics remain eligible for normal learning recommendations', () => {
  for (const status of ['included', 'reduced', 'prerequisite', undefined]) {
    assert.equal(mayRecommendTopic(status, false), true, String(status));
  }
});

test('excluded and optional topics require an explicit learner request', () => {
  for (const status of ['excluded', 'optional']) {
    assert.equal(mayRecommendTopic(status, false), false, status);
    assert.equal(mayRecommendTopic(status, true), true, status);
  }
});

test('excluded practicals are not normal next-lab recommendations', () => {
  assert.equal(mayRecommendLab('excluded'), false);
  assert.equal(mayRecommendLab('included'), true);
  assert.equal(mayRecommendLab('reduced'), true);
  assert.equal(mayRecommendLab(undefined), true);
});

test('additional-learning labels do not imply exam inclusion', () => {
  assert.match(recommendationLabel('Physics', 'excluded'), /excluded from 2027 exam/u);
  assert.match(recommendationLabel('Mathematics', 'optional'), /optional additional learning/u);
  assert.equal(recommendationLabel('Computer Science', 'included'), 'Computer Science curriculum');
});
