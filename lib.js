// Amer Karim Rotational Dynamics Calculator - core physics (SI units, no DOM)
(function (root) {
  'use strict';

  var SHAPES = {
    point:       { label: 'نقطة مادية على بعد r من المحور', needs: ['m', 'r'], formula: 'I = m r²' },
    rodCenter:   { label: 'قضيب حول منتصفه', needs: ['m', 'L'], formula: 'I = m L² / 12' },
    rodEnd:      { label: 'قضيب حول طرفه', needs: ['m', 'L'], formula: 'I = m L² / 3' },
    disc:        { label: 'قرص/أسطوانة مصمتة', needs: ['m', 'r'], formula: 'I = ½ m r²', k: 0.5 },
    hoop:        { label: 'حلقة/أسطوانة مفرغة', needs: ['m', 'r'], formula: 'I = m r²', k: 1 },
    sphereSolid: { label: 'كرة مصمتة', needs: ['m', 'r'], formula: 'I = ⅖ m r²', k: 2 / 5 },
    sphereShell: { label: 'كرة مفرغة (قشرة)', needs: ['m', 'r'], formula: 'I = ⅔ m r²', k: 2 / 3 },
    plate:       { label: 'لوح مستطيل حول محور في مركزه', needs: ['m', 'a', 'b'], formula: 'I = m (a² + b²) / 12' },
    custom:      { label: 'قيمة I معروفة', needs: ['I'], formula: 'I كما هي' }
  };

  function positive(v, name) {
    var n = Number(v);
    if (!isFinite(n) || n <= 0) throw new Error('القيمة ' + name + ' لازم تكون أكبر من صفر');
    return n;
  }

  function inertia(shape, p) {
    var def = SHAPES[shape];
    if (!def) throw new Error('شكل غير معروف: ' + shape);
    p = p || {};
    def.needs.forEach(function (k) { positive(p[k], k); });
    var m = p.m, r = p.r, L = p.L, a = p.a, b = p.b;
    switch (shape) {
      case 'point': return m * r * r;
      case 'rodCenter': return m * L * L / 12;
      case 'rodEnd': return m * L * L / 3;
      case 'disc': return m * r * r / 2;
      case 'hoop': return m * r * r;
      case 'sphereSolid': return 2 / 5 * m * r * r;
      case 'sphereShell': return 2 / 3 * m * r * r;
      case 'plate': return m * (a * a + b * b) / 12;
      case 'custom': return positive(p.I, 'I');
    }
    throw new Error('شكل غير معروف: ' + shape);
  }

  function parallelAxis(I, m, d) {
    if (!(I > 0)) throw new Error('I لازم تكون أكبر من صفر');
    m = positive(m, 'm');
    var dd = Number(d);
    if (!isFinite(dd)) throw new Error('d مش رقم');
    return I + m * dd * dd;
  }

  function torque(I, alpha) {
    positive(I, 'I');
    var al = Number(alpha);
    if (!isFinite(al)) throw new Error('alpha مش رقم');
    return I * al;
  }

  function angularAccel(tau, I) {
    positive(I, 'I');
    var t = Number(tau);
    if (!isFinite(t)) throw new Error('العزم مش رقم');
    return t / I;
  }

  function angularMomentum(I, w) {
    positive(I, 'I');
    var om = Number(w);
    if (!isFinite(om)) throw new Error('السرعة الزاوية مش رقم');
    return I * om;
  }

  function rotKE(I, w) {
    positive(I, 'I');
    var om = Number(w);
    if (!isFinite(om)) throw new Error('السرعة الزاوية مش رقم');
    return 0.5 * I * om * om;
  }

  function rotWork(tau, dTheta) {
    var t = Number(tau), d = Number(dTheta);
    if (!isFinite(t) || !isFinite(d)) throw new Error('قيم غير رقمية');
    return t * d;
  }

  function rotPower(tau, w) {
    var t = Number(tau), om = Number(w);
    if (!isFinite(t) || !isFinite(om)) throw new Error('قيم غير رقمية');
    return t * om;
  }

  // Body of mass m, radius r, shape s rolling down an incline of angle theta (degrees)
  function rollingIncline(shape, p, thetaDeg, lengthM, g) {
    var def = SHAPES[shape];
    if (!def || def.k === undefined) throw new Error('الشكل ده مش بيتدحرج (محتاج قرص أو حلقة أو كرة)');
    var m = positive(p.m, 'm'), r = positive(p.r, 'r');
    var th = Number(thetaDeg);
    if (!isFinite(th) || th <= 0 || th >= 90) throw new Error('الزاوية لازم تكون بين 0 و 90 درجة');
    var L = positive(lengthM, 'الطول');
    g = g === undefined ? 9.81 : Number(g);
    if (!isFinite(g) || g <= 0) throw new Error('g غير صحيحة');
    var I = inertia(shape, p);
    var k = I / (m * r * r);
    var sinT = Math.sin(th * Math.PI / 180);
    var a = g * sinT / (1 + k);
    var t = Math.sqrt(2 * L / a);
    var v = a * t;
    var omega = v / r;
    var keLinear = 0.5 * m * v * v;
    var keRot = 0.5 * I * omega * omega;
    var lostPotential = m * g * L * sinT;
    return {
      I: I, k: k, sinT: sinT, a: a, t: t, v: v, omega: omega,
      keLinear: keLinear, keRot: keRot, keTotal: keLinear + keRot,
      potential: lostPotential,
      energyError: Math.abs(keLinear + keRot - lostPotential),
      friction: k * m * a,
      minMu: (k * m * a) / (m * g * Math.cos(th * Math.PI / 180))
    };
  }

  // Speed reached after dropping height h while rolling from rest: v = sqrt(2 g h / (1 + k))
  function rollingSpeedFromHeight(shape, p, h, g) {
    var def = SHAPES[shape];
    if (!def || def.k === undefined) throw new Error('الشكل ده مش بيتدحرج');
    var m = positive(p.m, 'm'), r = positive(p.r, 'r');
    var hh = positive(h, 'الارتفاع');
    g = g === undefined ? 9.81 : Number(g);
    var k = inertia(shape, p) / (m * r * r);
    return Math.sqrt(2 * g * hh / (1 + k));
  }

  function listShapes() {
    return Object.keys(SHAPES).map(function (k) {
      return { key: k, label: SHAPES[k].label, needs: SHAPES[k].needs.slice(), formula: SHAPES[k].formula, rolling: SHAPES[k].k !== undefined };
    });
  }

  var api = {
    SHAPES: SHAPES, listShapes: listShapes, inertia: inertia, parallelAxis: parallelAxis,
    torque: torque, angularAccel: angularAccel, angularMomentum: angularMomentum,
    rotKE: rotKE, rotWork: rotWork, rotPower: rotPower,
    rollingIncline: rollingIncline, rollingSpeedFromHeight: rollingSpeedFromHeight
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.RotCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
