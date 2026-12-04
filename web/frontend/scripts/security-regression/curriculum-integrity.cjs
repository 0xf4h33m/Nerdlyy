const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const physics = read('src/features/physics/data/curriculum.json');
const physicsLessons = read('src/features/physics/data/lesson-content.json');
const physicsModels = read('src/features/physics/data/lab-engine-map.json');
const modelApi = read('src/features/physics/data/model-api.json');
const computer = read('src/features/computer/data/curriculum.json');
const challengeData = read('src/features/arena/data/cs-challenges.json');
const challenges = challengeData.challenges;

assert.equal(physics.modules.length, 12, 'Physics must expose all 12 chapters');
assert.equal(Object.keys(physics.topics).length, 130, 'Physics must expose all 130 curriculum lessons');
assert.equal(Object.keys(physics.labs).length, 139, 'Physics must expose all 139 laboratories');
assert.equal(Object.keys(physicsLessons).length, 130, 'Every Physics lesson must have extracted prose/content');

for (const [id, lab] of Object.entries(physics.labs)) {
  const mapping = physicsModels[id];
  assert.ok(mapping, 'lab mapping missing for ' + id);
  assert.ok(mapping.modelFile, 'model file missing for ' + id);
  assert.ok(fs.existsSync(path.join(root, 'public/physics-models', mapping.modelFile)), 'copied model file missing for ' + id);
  assert.ok(mapping.modelKey && modelApi[mapping.modelKey], 'model API metadata missing for ' + id);
  assert.equal(lab.id, id, 'lab ID mismatch for ' + id);
}

for (const [id, topic] of Object.entries(physics.topics)) {
  assert.ok(physicsLessons[id], 'lesson content missing for ' + id);
  for (const labId of topic.experiments || []) {
    assert.ok(physics.labs[labId], 'linked experiment ' + labId + ' missing from ' + id);
  }
}

assert.equal(computer.modules.length, 9, 'Computer Science must expose all 9 published modules');
assert.equal(Object.keys(computer.topics).length, 72, 'Computer Science must expose all 72 structured lessons');
assert.equal(challenges.length, 219, 'the challenge bank must contain all 219 challenges');
for (const challenge of challenges) {
  assert.ok(challenge.id && challenge.title && Array.isArray(challenge.tests), 'invalid challenge record');
  assert.ok(challenge.starter !== undefined, 'starter code missing for ' + challenge.id);
}

console.log('PASS 12 Physics chapters / 130 lessons / 139 model-backed labs');
console.log('PASS all Physics topics link to valid lesson and experiment data');
console.log('PASS 9 Computer Science modules / 72 lessons / 219 challenges');
