// Singapore income tax estimate for employees on a work pass (issue #91), used in
// /blog/singapore-income-tax-for-indians.html and, in Hindi, /blog/singapore-tax-hindi.html (issue #103). Rates and reliefs: IRAS, checked 22 December 2026
// (resident rates from Year of Assessment 2024; relief amounts for Year of Assessment 2026).
(function (root) {
  'use strict';
  var BANDS = [[20000, 0], [30000, .02], [40000, .035], [80000, .07], [120000, .115], [160000, .15], [200000, .18], [240000, .19], [280000, .195], [320000, .2], [500000, .22], [1000000, .23], [Infinity, .24]];
  var RELIEF = { earned: 1000, spouse: 2000, child: 4000, parent: 9000, srsMax: 35700, cap: 80000 };

  function progressive(income) {
    var t = 0, prev = 0;
    for (var i = 0; i < BANDS.length && income > prev; i++) { t += (Math.min(income, BANDS[i][0]) - prev) * BANDS[i][1]; prev = BANDS[i][0]; }
    return t;
  }
  function num(v, max) { v = Number(v); return v > 0 ? Math.min(v, max) : 0; }

  // o: { salary, months, bonus, resident, spouse, kids, parents, srs }
  function estimate(o) {
    var income = num(o.salary, 1e6) * num(o.months, 12) + num(o.bonus, 1e7);
    if (!o.resident) return { income: income, relief: 0, chargeable: income, tax: Math.max(income * .15, progressive(income)) };
    var relief = Math.min(RELIEF.earned, income) + (o.spouse ? RELIEF.spouse : 0) + num(o.kids, 10) * RELIEF.child + num(o.parents, 2) * RELIEF.parent + num(o.srs, RELIEF.srsMax);
    relief = Math.min(relief, RELIEF.cap, income);
    return { income: income, relief: relief, chargeable: income - relief, tax: progressive(income - relief) };
  }

  if (typeof module === 'object' && module.exports) { module.exports = { BANDS: BANDS, RELIEF: RELIEF, progressive: progressive, estimate: estimate }; return; }

  var form = document.getElementById('taxForm');
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var sgd = function (n) { return 'S$' + Math.round(n).toLocaleString('en-SG'); };
  var inr = function (n) { return '₹' + (Math.round(n * 70 / 100) * 100).toLocaleString('en-IN'); };

  var HI = document.documentElement.lang === 'hi';
  var TEXT = HI ? {
    inr: function (x) { return 'करीब ' + x + ' (₹70 प्रति S$1)'; },
    save: 'हर सैलरी से इतना अलग रखें, क्योंकि टैक्स हर महीने नहीं कटता।',
    none: 'इस कमाई पर कोई टैक्स नहीं। IRAS कहे तो रिटर्न फिर भी भरना होगा।',
    non: 'नॉन-रेज़िडेंट को 15% या रेज़िडेंट रेट, जो ज़्यादा हो, देना होता है और रिलीफ़ नहीं मिलती। साल में 60 दिन या कम काम पर आम तौर पर टैक्स नहीं लगता।'
  } : {
    inr: function (x) { return 'about ' + x + ' at ₹70 per S$1'; },
    save: 'Set this aside from each salary, because tax is not deducted every month.',
    none: 'No tax to pay on this income. You may still have to file if IRAS asks you to.',
    non: 'Non-residents pay 15% or the resident rates, whichever is higher, with no personal reliefs. Employment of 60 days or less in a year is usually exempt.'
  };

  function show() {
    var resident = $('txRes').value === '1', months = num($('txMonths').value, 12);
    $('txReliefs').hidden = !resident;
    var r = estimate({ salary: $('txSalary').value, months: months, bonus: $('txBonus').value, resident: resident, spouse: $('txSpouse').checked, kids: $('txKids').value, parents: $('txParents').value, srs: $('txSrs').value });
    $('txTax').textContent = sgd(r.tax);
    $('txInr').textContent = TEXT.inr(inr(r.tax));
    $('txIncome').textContent = sgd(r.income);
    $('txRelief').textContent = r.relief ? '− ' + sgd(r.relief) : sgd(0);
    $('txCharge').textContent = sgd(r.chargeable);
    $('txRate').textContent = (r.income ? r.tax / r.income * 100 : 0).toFixed(1) + '%';
    $('txMonth').textContent = months ? sgd(r.tax / months) : sgd(0);
    $('txNote').textContent = resident ? (r.tax ? TEXT.save : TEXT.none) : TEXT.non;
  }
  form.addEventListener('input', show);
  form.addEventListener('change', show);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  show();
})(this);
