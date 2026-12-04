import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = process.cwd();
const read = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const physics = read('src/features/physics/data/curriculum.json');
const physicsLessons = read('src/features/physics/data/lesson-content.json');
const maths = read('src/features/maths/data/curriculum.json');
const mathsLessons = read('src/features/maths/data/lesson-content.json');
const computer = read('src/features/computer/data/curriculum.json');
const challengeBank = read('src/features/arena/data/cs-challenges.json').challenges;

const subjects = [['physics', physics], ['maths', maths], ['computer', computer]];

function assertCurriculumReferences(subject, data, lessons) {
  const topics = Object.values(data.topics);
  const moduleIds = new Set(data.modules.map((module) => module.id));
  const topicIds = new Set(topics.map((topic) => topic.id));
  assert.equal(new Set(topics.map((topic) => topic.id)).size, topics.length, subject + ': duplicate topic IDs');
  for (const topic of topics) {
    assert.ok(moduleIds.has(topic.module), subject + ': ' + topic.id + ' has missing module ' + topic.module);
    assert.ok(topic.examStatus, subject + ': ' + topic.id + ' has no exam status');
    assert.equal(topic.examYear, 2027, subject + ': ' + topic.id + ' has wrong exam year');
    assert.equal(topic.examSession, '2026-27', subject + ': ' + topic.id + ' has wrong exam session');
    for (const prerequisite of topic.prerequisites ?? topic.prereqs ?? []) {
      assert.ok(topicIds.has(prerequisite), subject + ': ' + topic.id + ' has missing prerequisite ' + prerequisite);
    }
    if (lessons) assert.ok(lessons[topic.id], subject + ': ' + topic.id + ' has no lesson content');
  }
  for (const module of data.modules) {
    assert.ok(module.examStatus, subject + ': ' + module.id + ' has no chapter status');
    assert.equal(module.examYear, 2027);
    assert.equal(module.examSession, '2026-27');
  }
}

test('all three curriculum files identify the same PECTAA Grade 11 exam session', () => {
  for (const [subject, data] of subjects) {
    assert.equal(data.syllabus.authority, 'Punjab Education, Curriculum, Training and Assessment Authority (PECTAA)', subject);
    assert.equal(data.syllabus.grade, 11, subject);
    assert.equal(data.syllabus.academicSession, '2026-27', subject);
    assert.equal(data.syllabus.examination, 'BISE Annual Examination 2027', subject);
    assert.match(data.syllabus.officialSource.url, /^https:\/\/pectaa\.edu\.pk\//u);
  }
});

test('Physics retains all chapters, lessons, labs, and stable topic identifiers', () => {
  assert.equal(physics.modules.length, 12);
  assert.equal(Object.keys(physics.topics).length, 130);
  assert.equal(Object.keys(physics.labs).length, 139);
  assert.equal(Object.keys(physicsLessons).length, 130);
  assertCurriculumReferences('physics', physics, physicsLessons);
  const linkedLabs = new Set();
  for (const topic of Object.values(physics.topics)) {
    for (const labId of topic.experiments ?? []) {
      assert.ok(physics.labs[labId], topic.id + ': missing lab ' + labId);
      linkedLabs.add(labId);
    }
  }
  assert.ok(linkedLabs.size >= 130);
  const excludedPracticals = Object.values(physics.labs).filter((lab) => lab.examStatus === 'excluded');
  assert.equal(excludedPracticals.length, 7);
  assert.ok(excludedPracticals.every((lab) => lab.examNote && lab.sourceSection));
  assert.equal(physics.topics['physical-quantities'].examStatus, 'excluded');
  assert.equal(physics.topics['rocket-propulsion'].examStatus, 'excluded');
  assert.equal(physics.topics['collisions'].examStatus, 'reduced');
  assert.equal(physics.topics['momentum-impulse'].examStatus, 'included');
  assert.equal(physics.topics['plasma-state'].examStatus, 'excluded');
});

test('Mathematics follows the 14 official PECTAA units and keeps enrichment separate', () => {
  const official = maths.modules.filter((module) => module.category === 'official');
  const additional = maths.modules.filter((module) => module.category === 'additional');
  assert.equal(official.length, 14);
  assert.equal(additional.length, 5);
  assert.deepEqual(official.map((module) => module.name), [
    'Complex Numbers','Functions and Graphs','Theory of Quadratic Functions','Matrices and Determinants',
    'Partial Fractions','Sequences and Series','Permutations and Combinations',
    'Mathematical Induction and Binomial Theorem','Division of Polynomials','Trigonometric Identities',
    'Trigonometric Functions and their Graphs','Limit and Continuity','Differentiations','Vectors in Space',
  ]);
  const unit8 = maths.modules.find((module) => module.num === 8);
  assert.equal(unit8.examStatus, 'excluded');
  assert.ok(Object.values(maths.topics).filter((topic) => topic.module === unit8.id).every((topic) => topic.examStatus === 'excluded'));
  for (const module of additional) {
    assert.equal(module.examStatus, 'optional', module.id);
    assert.ok(Object.values(maths.topics).filter((topic) => topic.module === module.id).every((topic) => topic.examStatus === 'optional'), module.id);
  }
  for (const id of ['triple-angle-identities','applications-differentiation','scalar-triple-product','function-real-world-applications','quadratic-real-world-applications','advanced-matrix-systems','sequences-geometric-applications']) {
    assert.equal(maths.topics[id].examStatus, 'excluded', id);
  }
  assert.equal(maths.topics['polar-demoivre'].examStatus, 'reduced');
  assert.equal(maths.topics['polynomial-division'].module, 'division-polynomials');
  assert.equal(maths.topics['synthetic-division'].module, 'division-polynomials');
  assertCurriculumReferences('maths', maths, mathsLessons);
  assert.equal(Object.keys(mathsLessons).length, Object.keys(maths.topics).length);
});

test('Computer Science preserves its nine official units and marks deleted topics separately', () => {
  assert.equal(computer.modules.length, 9);
  assert.equal(Object.keys(computer.topics).length, 72);
  assert.equal(challengeBank.length, 219);
  assertCurriculumReferences('computer', computer, null);
  for (const unit of [1,2,3,5,6,7,9]) assert.equal(computer.modules.find((module) => module.num === unit).examStatus, 'reduced', 'Unit ' + unit);
  for (const unit of [4,8]) assert.equal(computer.modules.find((module) => module.num === unit).examStatus, 'included', 'Unit ' + unit);
  for (const id of ['soft-uml','py-oop','ex-error-types','ex-try-except','py-advanced-file-handling','py-testing-debugging','ex-debugging','algo-complexity-classes','da-statistical-models','da-boxplots','emerging-blockchain','digital-divide','entrepreneurship-finance']) {
    assert.equal(computer.topics[id].examStatus, 'excluded', id);
  }
  assert.ok(Object.values(computer.topics).filter((topic) => topic.supplemental).every((topic) => topic.examStatus === 'optional'));
});

test('all pre-existing student topic identifiers remain available', () => {
  const checks = [
    ['src/features/physics/data/curriculum.json', physics],
    ['src/features/maths/data/curriculum.json', maths],
    ['src/features/computer/data/curriculum.json', computer],
  ];
  for (const [path, updated] of checks) {
    const originalText = execFileSync('git', ['show', 'HEAD:web/frontend/' + path], { cwd: resolve(root, '../..'), encoding: 'utf8' });
    const original = JSON.parse(originalText);
    for (const id of Object.keys(original.topics)) {
      assert.ok(updated.topics[id], path + ': historical topic ' + id + ' was removed');
    }
  }
});
