import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const featureRoot = resolve(frontendRoot, 'src/features');
const publicRoot = resolve(frontendRoot, 'public');
const output = resolve(frontendRoot, 'src/server/nerdlyy-knowledge.generated.json');

function json(path) {
  return JSON.parse(readFileSync(resolve(featureRoot, path), 'utf8'));
}

function decodeEntities(value) {
  const named = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—',
    ndash: '–', hellip: '…', bull: '•', middot: '·', times: '×',
    divide: '÷', radic: '√', infin: '∞', minus: '−', plusmn: '±',
    le: '≤', ge: '≥', ne: '≠', isin: '∈', sub: '⊂', pi: 'π',
    alpha: 'α', beta: 'β', theta: 'θ', Delta: 'Δ', deg: '°',
    sup2: '²', sup3: '³', frac12: '½',
  };
  return String(value ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/giu, (whole, token) => {
    if (token[0] === '#') {
      const hex = token[1]?.toLowerCase() === 'x';
      const number = Number.parseInt(token.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(number) && number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : whole;
    }
    return named[token] ?? named[token.toLowerCase()] ?? whole;
  });
}

function cleanText(value) {
  return decodeEntities(String(value ?? '').replace(/<[^>]*>/gu, ' '))
    .replace(/\s+/gu, ' ').trim();
}

function pushLine(lines, label, value) {
  const text = cleanText(value);
  if (!text) return;
  lines.push({ number: lines.length + 1, label, text });
}

function htmlLines(source) {
  let html = source
    .replace(/<!--[\s\S]*?-->/gu, ' ')
    .replace(/<(script|style|svg|noscript|template|iframe|canvas)\b[^>]*>[\s\S]*?<\/\1\s*>/giu, ' ')
    .replace(/<(header|footer|nav|aside)\b[^>]*>[\s\S]*?<\/\1\s*>/giu, ' ');
  html = html.replace(/<(h[1-6]|p|li|tr|dt|dd|figcaption|label|summary|button|pre|blockquote|section|article)\b[^>]*>/giu, '\n')
    .replace(/<\/(h[1-6]|p|li|tr|dt|dd|figcaption|label|summary|button|pre|blockquote|section|article)\s*>/giu, '\n')
    .replace(/<br\s*\/?>/giu, '\n')
    .replace(/<[^>]*>/gu, ' ');
  return html.split(/\r?\n/u).map(cleanText).filter((line) => line.length >= 3);
}

const documents = [];
function addDocument(doc) {
  doc.lines = doc.lines.filter((line) => line.text);
  if (!doc.lines.length && !doc.summary) return;
  documents.push({
    id: doc.id,
    subject: doc.subject,
    subjectSlug: doc.subjectSlug,
    kind: doc.kind,
    unitNumber: doc.unitNumber ?? null,
    unitId: doc.unitId ?? null,
    unitTitle: doc.unitTitle ?? '',
    topicNumber: doc.topicNumber ?? '',
    topicId: doc.topicId ?? '',
    topicTitle: doc.topicTitle ?? '',
    title: doc.title,
    route: doc.route ?? '',
    source: doc.source,
    summary: cleanText(doc.summary ?? ''),
    keywords: (doc.keywords ?? []).map(cleanText).filter(Boolean),
    lines: doc.lines.map((line, index) => ({ number: index + 1, label: line.label, text: line.text })),
  });
}

const subjects = [
  { slug: 'physics', label: 'Physics', curriculumPath: 'physics/data/curriculum.json' },
  { slug: 'maths', label: 'Mathematics', curriculumPath: 'maths/data/curriculum.json' },
  { slug: 'computer', label: 'Computer Science and Entrepreneurship', curriculumPath: 'computer/data/curriculum.json' },
];

const curricula = new Map();
for (const subject of subjects) {
  const curriculum = json(subject.curriculumPath);
  curricula.set(subject.slug, curriculum);
  const moduleMap = new Map(curriculum.modules.map((module) => [module.id, module]));
  const topics = Object.values(curriculum.topics).sort((a, b) =>
    String(a.num ?? '').localeCompare(String(b.num ?? ''), undefined, { numeric: true }),
  );

  for (const module of curriculum.modules) {
    const moduleTopics = topics.filter((topic) => topic.module === module.id);
    const lines = [];
    pushLine(lines, 'Unit overview', module.blurb);
    pushLine(lines, 'Examination status', module.examNote);
    pushLine(lines, 'Exam paper allocation', module.examProfile
      ? (module.examProfile.mcqs ?? 0) + ' MCQs and ' + (module.examProfile.shortAnswerQuestions ?? 0) + ' short-answer questions; ' + (module.examProfile.source ?? '')
      : '');
    pushLine(lines, 'Study priority', module.importanceNote);
    pushLine(lines, 'Syllabus authority', curriculum.syllabus?.authority);
    pushLine(lines, 'Academic session', curriculum.syllabus?.academicSession);
    pushLine(lines, 'Examination', curriculum.syllabus?.examination);
    if (module.sourceSection) pushLine(lines, 'Official source', module.sourceSection);
    for (const topic of moduleTopics) {
      pushLine(lines, 'Topic', 'Topic ' + topic.num + ': ' + topic.name + '. ' + (topic.short ?? ''));
    }
    addDocument({
      id: subject.slug + ':unit:' + module.id,
      subject: subject.label,
      subjectSlug: subject.slug,
      kind: 'unit',
      unitNumber: module.num ?? module.code,
      unitId: module.id,
      unitTitle: module.name,
      title: 'Unit ' + (module.num ?? module.code) + ' — ' + module.name,
      route: '/' + subject.slug + '/curriculum',
      source: 'src/features/' + subject.slug + '/data/curriculum.json',
      summary: module.blurb,
      keywords: [module.id, String(module.num ?? ''), ...(moduleTopics.map((topic) => topic.name))],
      lines,
    });
  }

  const lessonData = subject.slug === 'physics' || subject.slug === 'maths'
    ? json(subject.slug + '/data/lesson-content.json')
    : null;

  for (const topic of topics) {
    const module = moduleMap.get(topic.module);
    const unitNumber = module?.num ?? module?.code;
    const lesson = lessonData?.[topic.id];
    const lines = [];
    pushLine(lines, 'Topic summary', topic.short);
    for (const objective of topic.objectives ?? []) pushLine(lines, 'Learning objective', objective);
    if (subject.slug === 'computer') {
      for (const note of topic.notes ?? []) pushLine(lines, 'Lesson note', note);
      for (const example of topic.codeExamples ?? []) {
        pushLine(lines, 'Code example — ' + (example.title ?? 'Example'), example.explain);
        pushLine(lines, 'Code example — ' + (example.title ?? 'Example'), example.code);
        if (example.output) pushLine(lines, 'Expected output', example.output);
      }
      for (const term of topic.keyTerms ?? []) pushLine(lines, 'Key term — ' + term.term, term.def);
      for (const item of topic.misconceptions ?? []) {
        pushLine(lines, 'Common misconception', 'Incorrect: ' + item.wrong);
        pushLine(lines, 'Correction', item.right);
      }
      for (const item of topic.check ?? []) {
        pushLine(lines, 'Check your understanding', item.q);
        pushLine(lines, 'Answer explanation', item.explain);
      }
    } else if (lesson) {
      for (const paragraph of lesson.intro ?? []) pushLine(lines, 'Lesson introduction', paragraph);
      for (const section of lesson.sections ?? []) {
        pushLine(lines, 'Section heading', section.heading);
        for (const paragraph of section.body ?? []) pushLine(lines, 'Section — ' + section.heading, paragraph);
      }
      if (lesson.workedExample) {
        pushLine(lines, 'Worked example — problem', lesson.workedExample.problem);
        for (const step of lesson.workedExample.solution ?? []) pushLine(lines, 'Worked example — solution', step);
      }
      for (const item of topic.equations ?? []) pushLine(lines, 'Equation — ' + item.what, item.eq);
      for (const point of lesson.keyPoints ?? []) pushLine(lines, 'Key point', point);
      for (const item of lesson.misconceptions ?? []) {
        pushLine(lines, 'Common misconception', 'Incorrect: ' + item.wrong);
        pushLine(lines, 'Correction', item.right);
      }
      for (const item of lesson.faq ?? []) {
        pushLine(lines, 'Frequently asked question', item.q);
        pushLine(lines, 'Answer', item.a);
      }
      for (const item of lesson.checks ?? []) {
        pushLine(lines, 'Check your understanding', item.q);
        pushLine(lines, 'Answer explanation', item.why);
      }
    } else {
      for (const item of topic.equations ?? []) pushLine(lines, 'Equation — ' + item.what, item.eq);
    }
    if (topic.examNote) pushLine(lines, 'Examination scope note', topic.examNote);
    addDocument({
      id: subject.slug + ':topic:' + topic.id,
      subject: subject.label,
      subjectSlug: subject.slug,
      kind: 'topic',
      unitNumber,
      unitId: topic.module,
      unitTitle: module?.name ?? '',
      topicNumber: topic.num,
      topicId: topic.id,
      topicTitle: topic.name,
      title: 'Unit ' + unitNumber + ' · Topic ' + topic.num + ' — ' + topic.name,
      route: '/' + subject.slug + '/lessons/' + topic.id,
      source: 'src/features/' + subject.slug + '/data/' + (lessonData ? 'lesson-content.json + curriculum.json' : 'curriculum.json'),
      summary: topic.short,
      keywords: [topic.id, topic.name, topic.num, module?.name ?? '', ...(topic.keywords ?? []), ...(topic.objectives ?? [])],
      lines,
    });
  }

  if (subject.slug === 'physics' || subject.slug === 'maths') {
    const labMap = json(subject.slug + '/data/lab-engine-map.json');
    const modelApi = json(subject.slug + '/data/model-api.json');
    const labs = curriculum.labs ?? {};
    const htmlRoot = resolve(publicRoot, 'physics-legacy/labs');
    for (const [labId, lab] of Object.entries({ ...labs, ...labMap })) {
      const mapped = labMap[labId] ?? {};
      const item = { ...lab, ...mapped };
      const module = moduleMap.get(item.module);
      const unitNumber = module?.num ?? module?.code;
      const relatedTopics = topics.filter((topic) =>
        topic.module === item.module || (topic.experiments ?? []).includes(labId),
      );
      const lines = [];
      pushLine(lines, 'Lab purpose', item.short);
      pushLine(lines, 'Lab overview', item.summary);
      pushLine(lines, 'Simulation type', item.sims);
      if (item.modelKey) pushLine(lines, 'Lab engine', item.modelKey);
      const api = modelApi[item.modelKey] ?? modelApi[item.modelFile] ?? null;
      if (api?.functions && typeof api.functions === 'object') {
        for (const [functionName, definition] of Object.entries(api.functions).slice(0, 40)) {
          pushLine(lines, 'Available lab calculation — ' + functionName,
            Array.isArray(definition?.params) ? 'Parameters: ' + definition.params.join(', ') + '; arity: ' + definition.params.length : '');
        }
      }
      for (const topic of relatedTopics.slice(0, 8)) {
        pushLine(lines, 'Related topic', topic.num + ' ' + topic.name + ' — ' + (topic.short ?? ''));
      }
      const htmlPath = subject.slug === 'physics'
        ? resolve(htmlRoot, labId + '.html')
        : '';
      if (htmlPath && existsSync(htmlPath)) {
        for (const line of htmlLines(readFileSync(htmlPath, 'utf8')).slice(0, 180)) {
          pushLine(lines, 'Interactive lab content', line);
        }
      }
      addDocument({
        id: subject.slug + ':lab:' + labId,
        subject: subject.label,
        subjectSlug: subject.slug,
        kind: 'lab',
        unitNumber,
        unitId: item.module,
        unitTitle: module?.name ?? '',
        topicNumber: '',
        topicId: '',
        topicTitle: '',
        title: item.name ?? labId,
        route: '/' + subject.slug + '/labs/' + labId,
        source: 'src/features/' + subject.slug + '/data/curriculum.json + lab-engine-map.json'
          + (htmlPath && existsSync(htmlPath) ? ' + public/physics-legacy/labs/' + labId + '.html' : ''),
        summary: item.summary ?? item.short ?? '',
        keywords: [labId, item.name, module?.name ?? '', item.modelKey ?? '', item.modelFile ?? ''],
        lines,
      });
    }
  }
}

// The standalone Python Track is a hand-authored TypeScript curriculum rather than JSON.
const pythonSource = readFileSync(resolve(featureRoot, 'python/curriculumData.ts'), 'utf8');
const pythonJavaScript = ts.transpileModule(pythonSource, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const pythonCurriculum = await import('data:text/javascript;base64,' + Buffer.from(pythonJavaScript).toString('base64'));
const pythonModules = pythonCurriculum.PYTHON_MODULES ?? [];
const pythonTopics = pythonCurriculum.PYTHON_TOPICS ?? [];
const pythonModuleMap = new Map(pythonModules.map((module) => [module.id, module]));
for (const module of pythonModules) {
  const moduleTopics = pythonTopics.filter((topic) => topic.module === module.id);
  const lines = [];
  pushLine(lines, 'Unit overview', module.blurb);
  for (const topic of moduleTopics) pushLine(lines, 'Topic', topic.num + ': ' + topic.name + ' — ' + topic.short);
  addDocument({
    id: 'python:unit:' + module.id,
    subject: 'Python Track',
    subjectSlug: 'python',
    kind: 'unit',
    unitNumber: module.num,
    unitId: module.id,
    unitTitle: module.name,
    title: 'Python Track · Unit ' + module.num + ' — ' + module.name,
    route: '/python',
    source: 'src/features/python/curriculumData.ts',
    summary: module.blurb,
    keywords: [module.id, String(module.num), module.name, ...moduleTopics.map((topic) => topic.name)],
    lines,
  });
}
for (const topic of pythonTopics) {
  const module = pythonModuleMap.get(topic.module);
  const lines = [];
  pushLine(lines, 'Topic summary', topic.short);
  for (const objective of topic.objectives ?? []) pushLine(lines, 'Learning objective', objective);
  for (const note of topic.notes ?? []) pushLine(lines, 'Lesson note', note);
  for (const example of topic.codeExamples ?? []) {
    pushLine(lines, 'Code example — ' + (example.title ?? 'Example'), example.explain);
    pushLine(lines, 'Code example — ' + (example.title ?? 'Example'), example.code);
    pushLine(lines, 'Expected output', example.output);
  }
  for (const term of topic.keyTerms ?? []) pushLine(lines, 'Key term — ' + term.term, term.def);
  for (const item of topic.misconceptions ?? []) {
    pushLine(lines, 'Common misconception', 'Incorrect: ' + item.wrong);
    pushLine(lines, 'Correction', item.right);
  }
  for (const item of topic.check ?? []) {
    pushLine(lines, 'Check your understanding', item.q);
    pushLine(lines, 'Answer explanation', item.explain);
  }
  addDocument({
    id: 'python:topic:' + topic.id,
    subject: 'Python Track',
    subjectSlug: 'python',
    kind: 'topic',
    unitNumber: module?.num ?? null,
    unitId: topic.module,
    unitTitle: module?.name ?? '',
    topicNumber: topic.num,
    topicId: topic.id,
    topicTitle: topic.name,
    title: 'Python Track · Unit ' + (module?.num ?? '?') + ' · Topic ' + topic.num + ' — ' + topic.name,
    route: '/python',
    source: 'src/features/python/curriculumData.ts',
    summary: topic.short,
    keywords: [topic.id, topic.num, topic.name, ...(topic.objectives ?? [])],
    lines,
  });
}

// Challenges are included as learning tasks, but private solutions and hidden tests are never
// copied into the AI corpus. Public prompt, hint, and starter code are safe teaching material.
const challengeBanks = [
  json('arena/data/cs-computer-public.json').challenges ?? [],
  json('arena/data/cs-arena-public.json').challenges ?? [],
  json('arena/data/cs-challenges.json').challenges ?? [],
];
const challengeById = new Map();
for (const item of challengeBanks.flat()) {
  if (!item?.id || challengeById.has(item.id)) continue;
  challengeById.set(item.id, item);
}
for (const challenge of challengeById.values()) {
  const lines = [];
  pushLine(lines, 'Challenge brief', challenge.brief);
  pushLine(lines, 'Hint', challenge.hint);
  pushLine(lines, 'Starter code', challenge.starter);
  addDocument({
    id: 'computer:challenge:' + challenge.id,
    subject: 'Computer Science and Entrepreneurship',
    subjectSlug: 'computer',
    kind: 'challenge',
    unitNumber: null,
    unitId: challenge.chapter ?? '',
    unitTitle: challenge.chapter ?? '',
    topicNumber: '',
    topicId: '',
    topicTitle: (challenge.topics ?? []).join(', '),
    title: challenge.title,
    route: '/computer/labs',
    source: 'src/features/arena/data/cs-computer-public.json / cs-arena-public.json / cs-challenges.json',
    summary: challenge.brief,
    keywords: [challenge.id, challenge.chapter ?? '', ...(challenge.topics ?? [])],
    lines,
  });
}

// A compact first-party product map gives the Agent grounded route and feature knowledge.
const productPages = [
  ['/', 'Nerdlyy home', 'Start page, introduction to the learning platform and featured learning areas.'],
  ['/classroom', 'Immersive Classroom', 'Ask Teacher questions, receive explanations, watch the animated teacher, and follow lesson content on the board.'],
  ['/physics', 'Physics', 'Physics curriculum, topic lessons, formulas, simulations and interactive physics laboratories.'],
  ['/maths', 'Mathematics', 'Mathematics curriculum, lessons, formula reference and interactive mathematics workbenches.'],
  ['/computer', 'Computer Science and Entrepreneurship', 'Nine-unit curriculum, Python programming lessons, worked code examples and practice.'],
  ['/computer/labs', 'Computer Labs', 'Python coding challenge bank with searchable problems, starter code, hints, difficulty filters, runnable tests and saved progress.'],
  ['/labs', 'Labs', 'Interactive subject laboratories and simulations.'],
  ['/arena', 'Coding Arena', 'Programming challenges grouped by topic and difficulty with practice and code evaluation.'],
  ['/ide', 'IDE', 'Browser-based coding workspace for writing and running supported code.'],
  ['/python', 'Python Track', 'Structured Python learning and hands-on practice.'],
  ['/paths', 'Learning Paths', 'Goal-based roadmaps, milestones, deliverables and progress.'],
  ['/subjects', 'Subjects', 'Browse available learning subjects and curricula.'],
  ['/test-yourself', 'Test Yourself', 'Assessment and revision questions for practice.'],
  ['/dashboard', 'Dashboard', 'Personal learning overview and progress.'],
  ['/achievements', 'Achievements', 'Learning milestones and earned achievements.'],
  ['/connect', 'Nerdlyy Connect', 'Community and learner connection features.'],
  ['/profile', 'Profile', 'Personal profile and learning preferences.'],
  ['/settings', 'Settings', 'Account and application preferences.'],
];
for (const [route, title, description] of productPages) {
  const lines = [];
  pushLine(lines, 'Feature description', description);
  addDocument({
    id: 'product:' + route,
    subject: 'Nerdlyy',
    subjectSlug: 'product',
    kind: 'feature',
    title,
    route,
    source: 'First-party Nerdlyy product route map',
    summary: description,
    keywords: [route, title],
    lines,
  });
}

documents.sort((a, b) => a.id.localeCompare(b.id));
const stats = {
  version: 1,
  documentCount: documents.length,
  byKind: Object.fromEntries(['unit', 'topic', 'lab', 'challenge', 'feature'].map((kind) => [
    kind, documents.filter((doc) => doc.kind === kind).length,
  ])),
  bySubject: Object.fromEntries([...subjects.map((subject) => subject.slug), 'python'].map((slug) => [slug, {
    units: documents.filter((doc) => doc.subjectSlug === slug && doc.kind === 'unit').length,
    topics: documents.filter((doc) => doc.subjectSlug === slug && doc.kind === 'topic').length,
    labs: documents.filter((doc) => doc.subjectSlug === slug && doc.kind === 'lab').length,
    challenges: documents.filter((doc) => doc.subjectSlug === slug && doc.kind === 'challenge').length,
  }])),
};
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify({ stats, documents }) + '\n');
console.log('[NERDLYY_KNOWLEDGE] Generated ' + documents.length + ' documents (' + JSON.stringify(stats.byKind) + ').');
console.log('[NERDLYY_KNOWLEDGE] Subject inventory: ' + JSON.stringify(stats.bySubject));
console.log('[NERDLYY_KNOWLEDGE] Output: ' + output);
