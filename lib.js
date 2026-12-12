/*
 * The Haber process: Kp from a mixture, the equilibrium mixture from Kp, and how temperature moves K.
 * Every number on the page comes from this file, and the tests run this file.
 * Amer Karim - MIT
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Haber = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var R = 8.314; // J / (mol K)
  var ABSOLUTE_ZERO_C = -273.15;

  function fail(message) {
    throw new Error(message);
  }

  function positive(value, message) {
    var v = Number(value);
    if (!isFinite(v) || v <= 0) fail(message);
    return v;
  }

  function nonNegative(value, message) {
    var v = Number(value);
    if (!isFinite(v) || v < 0) fail(message);
    return v;
  }

  function kelvin(celsius) {
    var c = Number(celsius);
    if (!isFinite(c)) fail('درجة الحرارة لازم تكون رقم');
    if (c <= ABSOLUTE_ZERO_C) fail('درجة الحرارة لازم تكون أكبر من الصفر المطلق');
    return c + 273.15;
  }

  // N2 + 3 H2 <=> 2 NH3, with the amounts at equilibrium and the total pressure in bar.
  function kpFromMixture(options) {
    var nN2 = positive(options.nN2, 'مولات النيتروجين لازم تكون أكبر من صفر');
    var nH2 = positive(options.nH2, 'مولات الهيدروجين لازم تكون أكبر من صفر');
    var nNH3 = nonNegative(options.nNH3, 'مولات الأمونيا لازم تكون صفر أو أكبر');
    var p = positive(options.totalPressureBar, 'الضغط الكلي لازم يكون أكبر من صفر');
    var total = nN2 + nH2 + nNH3;
    var pNH3 = p * nNH3 / total;
    var pN2 = p * nN2 / total;
    var pH2 = p * nH2 / total;
    var kp = (pNH3 * pNH3) / (pN2 * pH2 * pH2 * pH2);
    return { kp: kp, totalMoles: total, pNH3: pNH3, pN2: pN2, pH2: pH2 };
  }

  function equilibriumMoles(a, b, x) {
    return { nN2: a - x, nH2: b - 3 * x, nNH3: 2 * x, total: a + b - 2 * x };
  }

  // Kp for a given extent of reaction, starting from a moles of N2 and b of H2.
  function kpAtExtent(a, b, x, p) {
    var m = equilibriumMoles(a, b, x);
    if (m.nN2 <= 0 || m.nH2 <= 0) fail('التحول أكبر من اللي الخليط بيسمح بيه');
    return kpFromMixture({ nN2: m.nN2, nH2: m.nH2, nNH3: m.nNH3, totalPressureBar: p }).kp;
  }

  // The extent of reaction that reaches a given Kp, found by halving the interval.
  function extentFromKp(options) {
    var a = positive(options.nN2_0, 'مولات النيتروجين الابتدائية لازم تكون أكبر من صفر');
    var b = positive(options.nH2_0, 'مولات الهيدروجين الابتدائية لازم تكون أكبر من صفر');
    var kp = positive(options.kp, 'ثابت الاتزان Kp لازم يكون أكبر من صفر');
    var p = positive(options.totalPressureBar, 'الضغط الكلي لازم يكون أكبر من صفر');
    var hi = Math.min(a, b / 3) * (1 - 1e-12);
    var lo = 0;
    for (var i = 0; i < 200; i += 1) {
      var mid = (lo + hi) / 2;
      if (kpAtExtent(a, b, mid, p) < kp) lo = mid; else hi = mid;
    }
    var x = (lo + hi) / 2;
    var m = equilibriumMoles(a, b, x);
    return { extent: x, nN2: m.nN2, nH2: m.nH2, nNH3: m.nNH3, totalMoles: m.total };
  }

  // How K moves with temperature: van't Hoff, with the enthalpy in kJ per mole.
  function kAtOtherTemperature(options) {
    var k1 = positive(options.k1, 'ثابت الاتزان عند الحرارة الأولى لازم يكون أكبر من صفر');
    var t1 = kelvin(options.t1C);
    var t2 = kelvin(options.t2C);
    var dh = Number(options.deltaHKj);
    if (!isFinite(dh)) fail('التغير في الإنثالبي لازم يكون رقم');
    var exponent = -(dh * 1000 / R) * ((1 / t2) - (1 / t1));
    return { k2: k1 * Math.exp(exponent), t1K: t1, t2K: t2 };
  }

  // The Haber conditions as the syllabus states them, with what each one is for.
  var CONDITIONS = [
    { key: 'pressure', label: 'الضغط', value: '200 ضغط جوي', why: 'ضغط عالي بيزق الاتزان ناحية الأمونيا، لأن 4 مولات غاز بيبقوا 2' },
    { key: 'temperature', label: 'الحرارة', value: '450 °س', why: 'حرارة معتدلة: أقل ترفع المحصول بس أبطأ، وأعلى ترفعه أسرع بس المحصول يقل لأن التفاعل طارد' },
    { key: 'catalyst', label: 'العامل الحفاز', value: 'حديد مع أكسيد البوتاسيوم والألومنيوم', why: 'بيسرّع الوصول للاتزان من غير ما يغير المحصول' },
    { key: 'removal', label: 'سحب الأمونيا', value: 'تبريد وتكثيف', why: 'سحب الناتج بيزق الاتزان ناحية اليمين' }
  ];

  return {
    R: R,
    conditions: CONDITIONS,
    kelvin: kelvin,
    kpFromMixture: kpFromMixture,
    kpAtExtent: kpAtExtent,
    equilibriumMoles: equilibriumMoles,
    extentFromKp: extentFromKp,
    kAtOtherTemperature: kAtOtherTemperature
  };
});
