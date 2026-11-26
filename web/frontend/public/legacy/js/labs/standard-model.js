/* Nerdlyy — Standard Model Explorer lab app. Renders the 17-particle
   chart (8 columns x 4 rows) from the physics module's chartLayout();
   clicking a cell fills the facts panel; filter buttons isolate a family;
   the Higgs spotlight, the honest gaps panel and the string-theory note
   come straight from the data. Click-driven — every change repaints. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.standardModel, K = N.labkit;
  var LAB = 'standard-model';

  var FAMILY = {
    quark: 'Quark \u2014 matter, fermion (spin \u00bd)',
    lepton: 'Lepton \u2014 matter, fermion (spin \u00bd)',
    gauge: 'Gauge boson \u2014 force carrier (spin 1)',
    higgs: 'Higgs boson \u2014 scalar (spin 0)'
  };
  var GEN_LABEL = { 0: '\u2014', 1: 'I', 2: 'II', 3: 'III' };

  var S = { selected: 'e', filter: 'all' };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sm-grid', 'sm-filter', 'sim-badge', 'f-name', 'f-sym', 'f-family', 'f-gen', 'f-charge',
      'f-mass', 'f-spin', 'f-disc', 'f-role', 'c-quark', 'c-lepton', 'c-gauge', 'c-higgs', 'c-total',
      'h-mass', 'h-massnum', 'h-spin', 'h-disc', 'h-field', 'h-boson', 'gap-list', 'string-note',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    buildChart();
    buildFilter();
    renderCounts();
    renderHiggs();
    renderGaps();
    renderStringNote();
    select('e');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        /* 6 quarks + 3 charged leptons (e, mu, tau) + W = 10; neutrinos,
           photon, gluon, Z and Higgs are all neutral. */
        var charged = P.PARTICLES.filter(function (p) { return p.q3 !== 0; }).length;
        return {
          actual: charged, unit: 'particles', digits: 0,
          note: 'All six quarks are charged (in thirds of e), the three charged leptons e, \u03bc, \u03c4 carry \u22121 e, ' +
            'and the W is the only gauge boson with charge (+1 e): 6 + 3 + 1 = 10. The neutrinos, the photon, ' +
            'the gluon, the Z and the Higgs are all electrically neutral.'
        };
      }
    });

    if (G['quiz-box']) renderQuiz();
  });

  /* ---------------- the chart ---------------- */

  function buildChart() {
    if (!G['sm-grid']) return;
    var grid = G['sm-grid'];
    grid.innerHTML = '';

    /* column-group headers: quarks | leptons | force carriers | Higgs */
    [{ t: 'quarks', span: 3 }, { t: 'leptons', span: 3 }, { t: 'force carriers', span: 1 }, { t: 'Higgs', span: 1 }]
      .forEach(function (h) {
        grid.appendChild(U.el('div', {
          'class': 'sm-colhead', role: 'columnheader',
          style: h.span > 1 ? 'grid-column:span ' + h.span : ''
        }, h.t));
      });

    /* generation headers: I II III for quarks, I II III for leptons */
    ['I', 'II', 'III', 'I', 'II', 'III', '', ''].forEach(function (g) {
      grid.appendChild(U.el('div', { 'class': 'sm-gen', role: 'columnheader' }, g));
    });

    /* cell grid in reading order: 4 rows x 8 columns */
    var at = {};
    P.chartLayout().forEach(function (c) { at[c.col + ',' + c.row] = c.id; });
    for (var row = 0; row < 4; row++) {
      for (var col = 0; col < 8; col++) {
        var id = at[col + ',' + row];
        if (!id) {
          grid.appendChild(U.el('div', { 'class': 'sm-cell blank', 'aria-hidden': 'true' }));
          continue;
        }
        var p = P.byId(id);
        var cell = U.el('div', {
          'class': 'sm-cell cls-' + p.cls, 'data-pid': p.id, role: 'button', tabindex: '0',
          'aria-label': p.name + ', charge ' + P.chargeLabel(p) + ', mass ' + p.massLabel + '. Click for facts.',
          title: p.name + ' \u00b7 ' + P.chargeLabel(p)
        }, '<b>' + U.esc(p.sym.replace('_', '')) + '</b><span>' + P.chargeLabel(p) + '</span>');
        grid.appendChild(cell);
      }
    }

    /* delegated click + keyboard activation */
    grid.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('.sm-cell[data-pid]') : null;
      if (t) select(t.getAttribute('data-pid'));
    });
    grid.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute('data-pid')) {
        e.preventDefault();
        select(t.getAttribute('data-pid'));
      }
    });
  }

  function select(id) {
    var p = P.byId(id);
    if (!p || !G['sm-grid']) return;
    S.selected = id;
    U.$$('.sm-cell[data-pid]', G['sm-grid']).forEach(function (c) {
      c.classList.toggle('sel', c.getAttribute('data-pid') === id);
    });
    renderFacts(p);
    if (G['sim-badge']) {
      G['sim-badge'].textContent = p.name + ' \u00b7 ' + P.chargeLabel(p) + ' \u00b7 ' + p.massLabel;
    }
  }

  function renderFacts(p) {
    if (!G['f-name']) return;
    G['f-name'].textContent = p.name;
    G['f-sym'].textContent = p.sym.replace('_', '');
    G['f-family'].textContent = FAMILY[p.cls] || p.cls;
    G['f-gen'].textContent = GEN_LABEL[p.gen] || '\u2014';
    G['f-charge'].textContent = P.chargeLabel(p);
    G['f-mass'].textContent = p.massLabel;
    G['f-spin'].textContent = p.spin;
    G['f-disc'].textContent = p.discovered;
    G['f-role'].textContent = p.role;
  }

  /* ---------------- family filter ---------------- */

  function buildFilter() {
    if (!G['sm-filter']) return;
    var c = P.counts();
    [
      { k: 'all', label: 'All ' + c.total },
      { k: 'quark', label: 'Quarks ' + c.quark },
      { k: 'lepton', label: 'Leptons ' + c.lepton },
      { k: 'gauge', label: 'Force carriers ' + c.gauge },
      { k: 'higgs', label: 'Higgs ' + c.higgs }
    ].forEach(function (d) {
      var b = U.el('button', {
        'class': 'btn btn-ghost btn-sm', type: 'button', 'data-cls': d.k, 'aria-pressed': 'false'
      }, d.label);
      b.addEventListener('click', function () { setFilter(d.k); });
      G['sm-filter'].appendChild(b);
    });
    setFilter('all');
  }

  function setFilter(k) {
    S.filter = k;
    if (G['sm-filter']) {
      Array.prototype.forEach.call(G['sm-filter'].children, function (b) {
        var on = b.getAttribute('data-cls') === k;
        b.className = 'btn btn-sm ' + (on ? 'btn-primary' : 'btn-ghost');
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    if (!G['sm-grid']) return;
    U.$$('.sm-cell[data-pid]', G['sm-grid']).forEach(function (c) {
      var p = P.byId(c.getAttribute('data-pid'));
      c.classList.toggle('dim', !(k === 'all' || (p && p.cls === k)));
    });
  }

  /* ---------------- counts, Higgs, gaps, string note ---------------- */

  function renderCounts() {
    var c = P.counts();
    if (G['c-quark']) G['c-quark'].textContent = String(c.quark);
    if (G['c-lepton']) G['c-lepton'].textContent = String(c.lepton);
    if (G['c-gauge']) G['c-gauge'].textContent = String(c.gauge);
    if (G['c-higgs']) G['c-higgs'].textContent = String(c.higgs);
    if (G['c-total']) G['c-total'].textContent = c.quark + '+' + c.lepton + '+' + c.gauge + '+' + c.higgs + ' = ' + c.total;
  }

  function renderHiggs() {
    var f = P.higgsFacts();
    if (G['h-mass']) G['h-mass'].textContent = f.massLabel;
    if (G['h-massnum']) G['h-massnum'].textContent = f.massGeV + ' GeV/c\u00b2';
    if (G['h-spin']) G['h-spin'].textContent = f.spin;
    if (G['h-disc']) G['h-disc'].textContent = f.discovered;
    if (G['h-field']) G['h-field'].textContent = f.field;
    if (G['h-boson']) G['h-boson'].textContent = f.boson;
  }

  function renderGaps() {
    if (!G['gap-list']) return;
    G['gap-list'].innerHTML = '';
    P.gaps().forEach(function (g) {
      var item = U.el('div', { 'class': 'sm-gap' });
      item.appendChild(U.el('b', null, U.esc(g.title)));
      item.appendChild(U.el('p', { 'class': 'small muted', style: 'margin:3px 0 0' }, g.text));
      G['gap-list'].appendChild(item);
    });
  }

  function renderStringNote() {
    if (G['string-note']) G['string-note'].textContent = P.STRING_NOTE;
  }

  /* ---------------- quiz ---------------- */

  function renderQuiz() {
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'The Standard Model \u2014 check your understanding',
      questions: [
        {
          q: 'How is the Standard Model chart organised?',
          options: [
            'Into three generations of matter fermions \u2014 each with two quarks and two leptons \u2014 plus four gauge bosons and the Higgs',
            'By electric charge, running from the most negative to the most positive particle',
            'Into shells that fill from the centre outward, like the periodic table',
            'Into two groups: particles made of quarks and particles made of leptons'
          ],
          answer: 0,
          explain: 'Matter comes in three generations (I: u, d, e, \u03bd\u2091 \u00b7 II: c, s, \u03bc, \u03bd\u2098 \u00b7 III: t, b, \u03c4, \u03bd\u209c), each heavier than the last, and ordinary matter uses only generation I. Beside them stand the four force carriers (\u03b3, g, W\u00b1, Z) and the spin-0 Higgs \u2014 17 particles in all. Click through the chart and watch the generations repeat.'
        },
        {
          q: 'What is the Higgs field\u2019s role in the Standard Model?',
          options: [
            'It pulls masses together gravitationally',
            'Particles gain mass by interacting with it \u2014 stronger coupling, heavier particle',
            'It carries the strong force that binds quarks inside protons',
            'It exists only inside particle accelerators, briefly, during collisions'
          ],
          answer: 1,
          explain: 'The Higgs field has a non-zero value everywhere. Particles that couple to it drag against it and acquire mass: the photon does not couple and stays massless (infinite-range electromagnetism), while the W and Z couple strongly and weigh 80\u201391 GeV/c\u00b2 \u2014 which is why the weak force is short-ranged. The Higgs boson is a quantum ripple of that field, seen at CERN in 2012 at about 125 GeV/c\u00b2.'
        },
        {
          q: 'Which statement about the Standard Model is TRUE?',
          options: [
            'It includes gravity as its fourth force',
            'It explains dark matter as heavy neutrinos',
            'It says nothing about gravity, dark matter or dark energy, and its nineteen-odd parameters are measured, not predicted',
            'Together with string theory it forms a complete description of nature'
          ],
          answer: 2,
          explain: 'The model has no graviton and no dark-matter candidate among its 17 particles, is silent on dark energy and the matter\u2013antimatter imbalance, and takes its masses and mixing angles as measured inputs. Ideas that reach beyond it \u2014 string theory included \u2014 are speculative and unproven: honest physics keeps them clearly labelled as hypothesis.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
