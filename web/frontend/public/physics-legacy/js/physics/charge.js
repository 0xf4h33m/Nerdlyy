/* Nerdlyy — electric charge & charging methods (pure physics).
   Quantization q = n e, conservation of total charge, and the three
   charging routes: friction (electron transfer between rubbed bodies),
   conduction (identical conductors share charge equally) and induction
   (grounded sphere near a charged rod, image-charge result
   q_ind = -q_rod * R / d). All charges in coulombs, distances in metres.
   No DOM, no canvas — Node-testable. */
(function (N) {
  'use strict';

  var E_CHARGE = 1.602e-19;   // elementary charge, C
  var RUB_QUANTUM = 1e-9;    // charge moved per rub, C (1 nC)

  /** Number of electrons whose combined charge equals q (may be fractional
      for display purposes; charge is quantized in units of e). */
  function chargeToElectrons(q) {
    return q / E_CHARGE;
  }

  /** Charge carried by n electrons (n may be signed: negative = deficit). */
  function electronsToCharge(n) {
    return n * E_CHARGE;
  }

  /** Friction: one rub moves `quantum` of electrons OFF `from` and ONTO `to`.
      The loser of electrons becomes positive, the gainer negative.
      Returns the new pair of charges; their sum is unchanged (conservation). */
  function rub(qFrom, qTo, quantum) {
    var dq = Math.abs(quantum == null ? RUB_QUANTUM : quantum);
    // electrons (charge -dq) leave `from` and land on `to`: the loser of
    // electrons becomes MORE positive, the gainer more negative.
    return { qFrom: qFrom + dq, qTo: qTo - dq };
  }

  /** Conduction: two identical conductors brought into contact share their
      total charge equally. Exact conservation: qa' + qb' = qa + qb. */
  function shareEqually(qa, qb) {
    var half = (qa + qb) / 2;
    return { qa: half, qb: half };
  }

  /** Induction (grounded sphere): a point-like rod of charge qRod held with
      its centre a distance d from the centre of a grounded conducting sphere
      of radius R induces q_ind = -q_rod * R / d on the sphere (exact
      image-charge result for an isolated grounded sphere). The induced
      charge flows up from the earth through the ground wire. Clamped so
      |q_ind| <= |q_rod| (the sphere can never invert more charge than the
      rod carries, however close it comes). */
  function inducedCharge(qRod, R, d) {
    if (!(R > 0) || !(d > 0)) return 0;
    var dd = Math.max(d, R);
    var q = -qRod * R / dd;
    if (Math.abs(q) > Math.abs(qRod)) q = (qRod >= 0 ? -1 : 1) * Math.abs(qRod);
    return q;
  }

  /** One full induction sequence on a sphere of charge qSphere:
      ground it while the rod (qRod at distance d) is nearby, then remove
      the ground, then withdraw the rod. The sphere keeps q_ind.
      earthFlow is what the earth absorbed (=-sphere change): conservation
      gives qSphere + qRod + earthFlow = qSphereBefore + qRod. */
  function runInduction(qSphere, qRod, R, d) {
    var qAfter = inducedCharge(qRod, R, d);
    return { qSphereAfter: qAfter, earthFlow: -(qAfter - qSphere) };
  }

  /** Charge that must flow through a ground wire to move a body from
      qBefore to qAfter (positive = electrons/charge pushed out to earth). */
  function groundFlow(qBefore, qAfter) {
    return qAfter - qBefore;
  }

  /** Sum of charges of a list of bodies [{q}, ...] — the conservation check. */
  function totalCharge(bodies) {
    var s = 0;
    for (var i = 0; i < bodies.length; i++) s += bodies[i].q;
    return s;
  }

  /** Electroscope leaf deflection (simplified visual model, disclosed in the
      UI): angle grows linearly with |q| up to qRef then saturates at 60
      degrees. Returns degrees. */
  function electroscopeAngle(q, qRef) {
    if (!(qRef > 0)) return 0;
    var f = Math.min(Math.abs(q) / qRef, 1);
    return f * 60;
  }

  N.physics = N.physics || {};
  N.physics.charge = {
    E_CHARGE: E_CHARGE,
    RUB_QUANTUM: RUB_QUANTUM,
    chargeToElectrons: chargeToElectrons,
    electronsToCharge: electronsToCharge,
    rub: rub,
    shareEqually: shareEqually,
    inducedCharge: inducedCharge,
    runInduction: runInduction,
    groundFlow: groundFlow,
    totalCharge: totalCharge,
    electroscopeAngle: electroscopeAngle
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
