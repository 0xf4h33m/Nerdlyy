import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(here, '../public/physics-legacy/js/core/quiz.js'), 'utf8');

function mountQuiz(questions) {
  const dom = new JSDOM('<!doctype html><div id="quiz"></div>');
  const { window } = dom;
  const document = window.document;
  const utils = {
    el(tag, attributes, html) {
      const element = document.createElement(tag);
      if (attributes) {
        for (const [key, value] of Object.entries(attributes)) {
          if (key === 'onclick') element.addEventListener('click', value);
          else if (key === 'class') element.className = String(value);
          else if (key === 'style') element.setAttribute('style', String(value));
          else element.setAttribute(key, String(value));
        }
      }
      if (html !== undefined) element.innerHTML = String(html);
      return element;
    },
    icon() { return '<svg class="ic"></svg>'; },
    esc(value) { return String(value); },
    $$(selector, root) { return Array.from(root.querySelectorAll(selector)); },
  };
  const recorded = [];
  window.NERDLYY = {
    utils,
    progress: {
      getQuiz() { return null; },
      recordQuiz(id, score, total) { recorded.push({ id, score, total }); },
    },
  };
  vm.runInNewContext(source, { window, document, console });
  const container = document.getElementById('quiz');
  window.NERDLYY.quiz.render(container, {
    labId: 'accuracy-precision',
    title: 'Accuracy and precision',
    questions,
  });
  return { dom, container, recorded };
}

test('quiz score chip updates in the same grading event, before Next is clicked', () => {
  const { dom, container, recorded } = mountQuiz([
    { q: 'Q1', options: ['right', 'wrong'], answer: 0, explain: 'Explanation 1' },
    { q: 'Q2', options: ['wrong', 'right'], answer: 1, explain: 'Explanation 2' },
    { q: 'Q3', options: ['wrong', 'right'], answer: 1, explain: 'Explanation 3' },
  ]);

  const answerCorrectly = (optionIndex) => {
    container.querySelectorAll('.quiz-opt')[optionIndex].click();
  };
  const next = () => container.querySelector('.quiz-explain .btn').click();

  assert.equal(container.querySelector('.quiz-meta').textContent, 'Question 1 of 3 · Score 0');
  answerCorrectly(0);
  assert.equal(container.querySelector('.quiz-meta').textContent, 'Question 1 of 3 · Score 1');

  next();
  assert.equal(container.querySelector('.quiz-meta').textContent, 'Question 2 of 3 · Score 1');
  answerCorrectly(1);
  assert.equal(container.querySelector('.quiz-meta').textContent, 'Question 2 of 3 · Score 2');

  next();
  assert.equal(container.querySelector('.quiz-meta').textContent, 'Question 3 of 3 · Score 2');
  answerCorrectly(1);
  assert.equal(container.querySelector('.quiz-meta').textContent, 'Question 3 of 3 · Score 3');

  next();
  assert.match(container.querySelector('.quiz-score').textContent, /You scored 3 out of 3/u);
  assert.deepEqual(recorded, [{ id: 'accuracy-precision', score: 3, total: 3 }]);
  dom.window.close();
});
