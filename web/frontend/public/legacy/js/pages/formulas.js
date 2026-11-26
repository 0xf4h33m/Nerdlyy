/* Nerdlyy — Formula Sheet page.
   Aggregates every topic's equations from the curriculum manifest, grouped
   by chapter, with a per-chapter jump list and a print-optimised layout.
   Honours admin blurb overrides where relevant; works fully offline.

   Native MathML: a small, curated set of high-value formulas is rendered as
   browser-native MathML (no LaTeX parsing, no external renderer). Every key
   maps to one exact equation; unmapped formulas keep their original HTML. */
(function (N) {
  'use strict';
  var U = N.utils;

  function norm(s) {
    return String(s).replace(/[\u2019\u2018]/g, "'").replace(/[\u2013\u2014]/g, '-');
  }

  /* Curated native-MathML formulas. Key: topicId + '|' + what (normalised).
     Every expression must correspond exactly to the original formula text. */
  var MATHML_NS = 'http://www.w3.org/1998/Math/MathML';
  function m(inner) { return '<math xmlns="' + MATHML_NS + '" display="block">' + inner + '</math>'; }
  var MATHML = {
    'momentum-impulse|Momentum': m('<mrow><mi>p</mi><mo>=</mo><mi>m</mi><mi>v</mi></mrow>'),
    'newtons-laws|Second law': m('<mrow><mo>Σ</mo><mi>F</mi><mo>=</mo><mi>m</mi><mi>a</mi></mrow>'),
    'equations-of-motion|First equation': m('<mrow><mi>v</mi><mo>=</mo><msub><mi>v</mi><mn>0</mn></msub><mo>+</mo><mi>a</mi><mi>t</mi></mrow>'),
    'equations-of-motion|Second equation': m('<mrow><mi>S</mi><mo>=</mo><msub><mi>v</mi><mn>0</mn></msub><mi>t</mi><mo>+</mo><mfrac><mn>1</mn><mn>2</mn></mfrac><mi>a</mi><msup><mi>t</mi><mn>2</mn></msup></mrow>'),
    'equations-of-motion|Third equation': m('<mrow><mn>2</mn><mi>a</mi><mi>S</mi><mo>=</mo><msup><mi>v</mi><mn>2</mn></msup><mo>−</mo><msubsup><mi>v</mi><mn>0</mn><mn>2</mn></msubsup></mrow>'),
    'kinematics-quantities|Acceleration': m('<mrow><mi>a</mi><mo>=</mo><mfrac><mrow><mo>Δ</mo><mi>v</mi></mrow><mrow><mo>Δ</mo><mi>t</mi></mrow></mfrac></mrow>'),
    'kinetic-energy|Kinetic energy': m('<mrow><mi>K</mi><mo>=</mo><mfrac><mn>1</mn><mn>2</mn></mfrac><mi>m</mi><msup><mi>v</mi><mn>2</mn></msup></mrow>'),
    'power|Average power': m('<mrow><mi>P</mi><mo>=</mo><mfrac><mi>W</mi><mi>t</mi></mfrac></mrow>'),
    "ohms-law|Ohm's law": m('<mrow><mi>V</mi><mo>=</mo><mi>I</mi><mi>R</mi></mrow>'),
    'wave-propagation|Wave speed': m('<mrow><mi>v</mi><mo>=</mo><mi>f</mi><mi>λ</mi></mrow>'),
    "coulombs-law|Coulomb's law": m('<mrow><mi>F</mi><mo>=</mo><mfrac><mrow><mi>k</mi><msub><mi>q</mi><mn>1</mn></msub><msub><mi>q</mi><mn>2</mn></msub></mrow><msup><mi>r</mi><mn>2</mn></msup></mfrac></mrow>'),
    'gravitation|Universal gravitation': m('<mrow><mi>F</mi><mo>=</mo><mfrac><mrow><mi>G</mi><msub><mi>m</mi><mn>1</mn></msub><msub><mi>m</mi><mn>2</mn></msub></mrow><msup><mi>r</mi><mn>2</mn></msup></mfrac></mrow>'),
    'centripetal-force|Centripetal force': m('<mrow><msub><mi>F</mi><mi>c</mi></msub><mo>=</mo><mfrac><mrow><mi>m</mi><msup><mi>v</mi><mn>2</mn></msup></mrow><mi>r</mi></mfrac></mrow>'),
    'ideal-gas-laws|Ideal gas': m('<mrow><mi>P</mi><mi>V</mi><mo>=</mo><mi>n</mi><mi>R</mi><mi>T</mi><mo>=</mo><mi>N</mi><mi>k</mi><mi>T</mi></mrow>'),
    'simple-pendulum|Pendulum period': m('<mrow><mi>T</mi><mo>=</mo><mn>2</mn><mi>π</mi><msqrt><mfrac><mi>L</mi><mi>g</mi></mfrac></msqrt></mrow>'),
    'relativistic-energy|Mass-energy': m('<mrow><mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup></mrow>'),
    'time-dilation|Time dilation': m('<mrow><mo>Δ</mo><mi>t</mi><mo>=</mo><mi>γ</mi><mo>Δ</mo><mi>τ</mi></mrow>'),
    'radioactive-decay|Decay law': m('<mrow><mi>N</mi><mo>=</mo><msub><mi>N</mi><mn>0</mn></msub><msup><mi>e</mi><mrow><mo>−</mo><mi>λ</mi><mi>t</mi></mrow></msup></mrow>'),
    "malus-law|Malus's law": m('<mrow><mi>I</mi><mo>=</mo><msub><mi>I</mi><mn>0</mn></msub><msup><mi>cos</mi><mn>2</mn></msup><mi>θ</mi></mrow>'),
    'carnot|Carnot efficiency': m('<mrow><msub><mi>η</mi><mi>C</mi></msub><mo>=</mo><mn>1</mn><mo>−</mo><mfrac><msub><mi>T</mi><mi>c</mi></msub><msub><mi>T</mi><mi>h</mi></msub></mfrac></mrow>'),
    'escape-velocity|Escape speed': m('<mrow><msub><mi>v</mi><mi>esc</mi></msub><mo>=</mo><msqrt><mfrac><mrow><mn>2</mn><mi>G</mi><mi>M</mi></mrow><mi>R</mi></mfrac></msqrt></mrow>'),
    'wave-nature-light|Fringe spacing': m('<mrow><mo>Δ</mo><mi>y</mi><mo>=</mo><mfrac><mrow><mi>λ</mi><mi>L</mi></mrow><mi>d</mi></mfrac></mrow>'),
    'resistivity|Resistance factors': m('<mrow><mi>R</mi><mo>=</mo><mfrac><mrow><mi>ρ</mi><mi>L</mi></mrow><mi>A</mi></mfrac></mrow>'),
    'fluid-pressure|Pressure': m('<mrow><mi>P</mi><mo>=</mo><mfrac><mi>F</mi><mi>A</mi></mfrac></mrow>')
  };

  document.addEventListener('DOMContentLoaded', function () {
    var D = N.data;
    var root = document.getElementById('fs-root');
    var jump = document.getElementById('fs-jump');
    if (!root || !D) return;

    var count = 0;
    D.MODULES.forEach(function (m) {
      var topics = D.topicsByModule(m.id);
      var eqs = [];
      topics.forEach(function (t) {
        (t.equations || []).forEach(function (e) {
          eqs.push({ what: e.what, eq: e.eq, topic: t });
        });
      });
      if (!eqs.length) return;
      count += eqs.length;

      var card = U.el('div', { 'class': 'fsheet-card', id: 'fs-' + m.id });
      var h = U.el('h3');
      h.innerHTML = '<img src="assets/icons/' + U.esc(m.icon || 'unit-02') + '.svg" alt="">' +
        'Chapter ' + U.esc(m.num) + ' · ' + U.esc(m.name) +
        ' <span class="badge badge-dim" style="margin-left:auto">' + eqs.length + ' formulas</span>';
      card.appendChild(h);
      var table = U.el('table', { 'class': 'fsheet-table' });
      table.innerHTML = eqs.map(function (e) {
        var key = e.topic.id + '|' + norm(e.what);
        var hasMath = !!MATHML[key];
        return '<tr><td class="f-what">' + U.esc(e.what) +
          '<br><span class="tiny muted">' + U.esc(e.topic.name) + '</span></td>' +
          '<td class="f-eq"' + (hasMath ? ' data-ny-math="' + U.esc(key) + '" data-ny-math-label="' + U.esc(e.what) + '"' : '') + '>' + e.eq + '</td></tr>';
      }).join('');
      /* .table-wrap gives narrow screens a horizontal scroll surface instead of
         overflowing the page (the equation column keeps a readable width).
         The flush variant keeps the sheet-card's own border, no double box. */
      var tableWrap = U.el('div', { 'class': 'table-wrap table-wrap-flush' });
      tableWrap.appendChild(table);
      card.appendChild(tableWrap);

      /* native MathML for the curated set — original HTML is kept on any failure */
      if (window.NerdlyyMathML) {
        U.$$('[data-ny-math]', table).forEach(function (td) {
          var markup = MATHML[td.getAttribute('data-ny-math')];
          if (!markup) return;
          var res = NerdlyyMathML.render(td, markup, { displayBlock: true, label: td.getAttribute('data-ny-math-label') || 'Formula' });
          if (!res.ok && window.console && console.warn) console.warn('MathML kept original for', td.getAttribute('data-ny-math-label'), res.error);
        });
      }

      /* link back to the first lesson of the chapter for study */
      var foot = U.el('p', { 'class': 'tiny', style: 'margin:10px 0 0' });
      foot.innerHTML = '<a href="curriculum.html#module-' + U.esc(m.id) + '">Open Chapter ' + U.esc(m.num) + ' lessons →</a>';
      card.appendChild(foot);
      root.appendChild(card);

      if (jump) jump.appendChild(U.el('option', { value: 'fs-' + m.id, text: 'Ch ' + m.num + ' · ' + m.name }));
    });

    var c = document.getElementById('fs-count');
    if (c) c.textContent = count + ' formulas from 12 chapters';

    if (jump) jump.addEventListener('change', function () {
      var t = document.getElementById(jump.value);
      if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var printBtn = document.getElementById('fs-print');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
    var note = document.getElementById('fs-open-note');
    if (note) note.textContent = 'Tip: choose “Save as PDF” in the print dialog to keep a copy on your phone.';
  });
})(window.NERDLYY = window.NERDLYY || {});
