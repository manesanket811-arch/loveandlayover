// The personal move planner's logic (issue #52). Shared by the page (inlined with toString, so keep
// it plain ES5 with no outside references) and by tests/move-planner.test.cjs.
// Every fact here comes from our guides: moving-to-singapore-from-india, first-30-days-in-singapore,
// renting-a-flat-in-singapore, dependants-pass-singapore and schools-for-indian-kids-in-singapore.
// Money rules come from RULES in build-salary-calc.cjs.

function buildPlan(inp, R) {
  var B = function (s) { return '/blog/' + s + '.html'; };
  var DAY = 86400000;
  var move = new Date(inp.date + 'T00:00:00Z');
  var withFamily = inp.who === 'couple' || inp.who === 'family';
  var kids = inp.who === 'family' ? Math.max(1, +inp.kids || 1) : 0;
  var y2027 = inp.date >= '2027-01-01';

  // ---- Checks ----
  function interp(range, age) {
    if (age <= 23 || range[1] == null) return range[0];
    if (age >= 45) return range[1];
    return Math.round(range[0] + (range[1] - range[0]) * (age - 23) / 22); // matches MOM's table to the dollar
  }
  var table = R.ep[y2027 ? 'y2027' : 'now'][inp.sector === 'fin' ? 'fin' : 'gen'];
  var epMin = interp(table, +inp.age || 30);
  var salary = +inp.salary || 0;
  var checks = [];
  checks.push({ id: 'ep', ok: salary >= epMin, title: 'Employment Pass salary',
    text: salary >= epMin
      ? 'S$' + salary.toLocaleString('en-US') + ' meets the minimum of S$' + epMin.toLocaleString('en-US') + ' for your age' + (y2027 ? ' under the 2027 rules' : '') + '. It must also pass COMPASS' + (salary >= R.compassExempt ? ', unless it is S$22,500 or more (you are exempt).' : '.')
      : 'The minimum for your age' + (y2027 ? ' under the 2027 rules' : '') + ' is S$' + epMin.toLocaleString('en-US') + ' a month. Below that, an Employment Pass is unlikely.' });
  if (withFamily) checks.push({ id: 'dp', ok: salary >= R.dp, title: "Dependant's Pass for your family",
    text: salary >= R.dp ? 'Your salary meets the S$6,000 fixed monthly salary needed for your family to join you.' : "A Dependant's Pass needs a fixed monthly salary of at least S$6,000." });

  // ---- Money ----
  function tax(annual) {
    var t = 0, prev = 0;
    for (var i = 0; i < R.tax.length; i++) { var top = R.tax[i][0]; if (annual > prev) t += (Math.min(annual, top) - prev) * R.tax[i][1]; prev = top; }
    return t;
  }
  var home = R.rent[inp.home] ? inp.home : 'hdb';
  var rent = R.rent[home];
  var house = inp.who === 'family' ? 'family' : inp.who === 'couple' ? 'couple' : 'single';
  var school = kids && R.school[inp.school] ? R.school[inp.school] : [0, 0];
  var monthly = [0, 1].map(function (i) {
    return rent[i] + R.living[house][i] + Math.max(0, kids - 2) * R.extraChild[i] + school[i] * kids;
  });
  var takeHome = salary - tax(salary * 12) / 12;
  // Flat upfront, 1-year lease: deposit (1 month) + first month in advance + stamp duty (0.4% of a year's rent)
  var upfront = [0, 1].map(function (i) { return Math.round(rent[i] * (2 + 12 * 0.004)); });
  var money = { takeHome: Math.round(takeHome), monthly: monthly, save: [Math.round(takeHome - monthly[1]), Math.round(takeHome - monthly[0])], upfront: upfront, home: home };

  // ---- Steps: [id, days from move day, phase, title, detail, link, link text, condition] ----
  var S = [];
  var add = function (id, d, title, text, url, lt) { S.push({ id: id, d: d, title: title, text: text, url: url || '', lt: lt || '' }); };
  if (inp.offer !== 'yes') {
    add('job', -150, 'Land a job offer', 'Singapore has no job-seeker visa, so your employer applies for your pass. Start with LinkedIn and MyCareersFuture, and make your CV Singapore-ready.', B('how-to-get-a-job-in-singapore'), 'Job guide');
    add('interview', -130, 'Prepare for Singapore interviews', 'Work culture, notice periods and how interviews run here.', B('singapore-work-culture-and-interview-tips'), 'Interview tips');
    add('compass', -120, 'Check your offer against COMPASS', 'Employment Pass applications must pass the COMPASS points test (40 points).', '/compass-score-calculator.html', 'COMPASS calculator');
  }
  if (kids && inp.school === 'local') add('aeis', -120, 'Plan school entry through AEIS', "Foreign children usually join local schools through MOE's AEIS test. The main round usually opens around July for January entry, with a supplementary round (S-AEIS) opening in January. Places aren't guaranteed.", B('schools-for-indian-kids-in-singapore'), 'Schools guide');
  if (kids && inp.school === 'intl') add('school', -120, 'Apply to international schools', 'Popular schools have waitlists, so apply early, check the boards offered for your child\'s grade, and look at the bus ride from where you plan to live.', B('schools-for-indian-kids-in-singapore'), 'Schools guide');
  add('ipa', -56, 'Get your In-Principle Approval (IPA) letter', 'Your employer applies for the Employment Pass. Print the IPA and keep a copy on your phone: you show it on arrival.', B('moving-to-singapore-from-india'), 'Moving guide');
  add('docs', -49, 'Gather your documents', 'Passport and degree certificates' + (withFamily ? ', your marriage certificate' : '') + (kids ? " and your children's birth certificates" : '') + '. Carry originals and scans' + (withFamily ? '; documents not in English need official translations' : '') + '.', withFamily ? B('dependants-pass-singapore') : B('first-30-days-in-singapore'), withFamily ? "Dependant's Pass guide" : 'First 30 days');
  if (withFamily) add('dp', -42, "Ask your employer to apply for Dependant's Passes", 'They can apply with your Employment Pass or later. Processing usually takes about three weeks.', B('dependants-pass-singapore'), "Dependant's Pass guide");
  add('stay', -28, 'Book 2–4 weeks of temporary stay', 'A hotel or licensed serviced apartment. Airbnb-style short stays in flats and condos are illegal in Singapore.', B('renting-a-flat-in-singapore'), 'Renting guide');
  add('nri', -21, 'Prepare your Indian bank accounts', 'Keep your Indian mobile number active for OTPs, and plan to convert savings accounts to NRO and update your KYC once you move.', B('nri-guide-for-indians-in-singapore'), 'NRI guide');
  add('wise', -14, 'Set up a way to move money', 'A Wise account is handy for moving money before your local bank account is ready.', B('send-money-from-singapore-to-india'), 'Sending money');
  add('cash', -7, 'Carry some Singapore dollars', 'Plus a card that works abroad for the first days.', B('first-30-days-in-singapore'), 'First 30 days');
  add('arrival', -3, 'Submit the SG Arrival Card', 'Online, in the 3 days before you arrive' + (withFamily ? ', for everyone travelling' : '') + '.', B('first-30-days-in-singapore'), 'First 30 days');
  add('sim', 0, 'Buy a SIM card', 'Prepaid SIMs are sold at Changi Airport and any 7-Eleven (bring your passport). Switch to a monthly plan once you have your pass card.', B('first-30-days-in-singapore'), 'First 30 days');
  add('mrt', 0, 'Get around by tapping your card', 'Tap a contactless Visa or Mastercard, or your phone, at MRT gates and on buses. No eating or drinking on board.', B('first-30-days-in-singapore'), 'First 30 days');
  add('medical', 2, 'Do your medical check-up', 'If your IPA asks for one, at a registered clinic in your first days.', B('first-30-days-in-singapore'), 'First 30 days');
  add('pass', 7, 'Register for your pass card', "MOM's letter tells you whether to register fingerprints and a photo at the MOM Services Centre, usually within 2 weeks. Your digital pass appears in the SGWorkPass app.", B('first-30-days-in-singapore'), 'First 30 days');
  add('singpass', 10, 'Set up Singpass', 'Your digital ID for government services, tax and healthcare. Register once you have your FIN, and set up face verification.', B('first-30-days-in-singapore'), 'First 30 days');
  add('bank', 10, 'Open a bank account and PayNow', 'DBS/POSB, OCBC or UOB. Set up PayNow and give your account details to HR for your salary.', B('first-30-days-in-singapore'), 'First 30 days');
  add('flat', 14, 'Find your long-term home', 'Search PropertyGuru and 99.co, shortlist by a direct MRT ride to the office, view in person or on a live video call, and check agents on the CEA register.', B('renting-a-flat-in-singapore'), 'Renting guide');
  add('lease', 21, 'Sign the lease and stamp it', 'Pay the deposit and first month, ask for a diplomatic clause, photograph the inventory, and stamp the agreement with IRAS within 14 days of signing.', B('renting-a-flat-in-singapore'), 'Renting guide');
  add('internet', 21, 'Book home internet', 'Fibre installation usually takes a few days, so book it as soon as you sign.', B('first-30-days-in-singapore'), 'First 30 days');
  add('utilities', 24, 'Open your utilities account', 'With SP Group for electricity and water, if the bills are in your name.', B('first-30-days-in-singapore'), 'First 30 days');
  add('health', 24, 'Sort out healthcare', "Check your employer's insurance" + (withFamily ? ' covers your family' : '') + ', find a nearby GP, and save 995 (ambulance) and 999 (police).', B('healthcare-in-singapore-for-expats'), 'Healthcare guide');
  add('remit', 30, 'Update your Indian accounts to NRI status', 'Convert savings to NRO, consider an NRE account for money earned here, and update your KYC (address, mobile, PAN).', B('nri-guide-for-indians-in-singapore'), 'NRI guide');
  if (withFamily) add('family', 35, 'Welcome your family', 'They enter with the approval letter, do any required registration and receive their pass cards.', B('dependants-pass-singapore'), "Dependant's Pass guide");
  add('groceries', 28, 'Stock up on home food', 'NTUC FairPrice and Sheng Siong for everyday shopping; Mustafa Centre and Little India for Indian groceries.', B('indian-groceries-in-singapore'), 'Indian groceries');
  add('rules', 45, 'Learn the rules that get people fined', 'Littering, jaywalking, smoking outside marked areas, durians on public transport and more.', B('singapore-rules-and-fines'), 'Rules and fines');
  add('trip', 75, 'Plan your first weekend trip', 'Malaysia, Bintan and Thailand are a short hop away. Check visas first.', '/visa-checker.html', 'Visa checker');

  var PH = [[-1e9, -30, 'Before you go'], [-30, 0, 'The month before you fly'], [0, 7, 'Week 1'], [7, 14, 'Week 2'], [14, 31, 'Weeks 3–4'], [31, 1e9, 'Months 2–3']];
  S.sort(function (a, b) { return a.d - b.d; });
  var phases = PH.map(function (p) {
    return { name: p[2], steps: S.filter(function (s) { return s.d >= p[0] && s.d < p[1]; }).map(function (s) {
      var t = new Date(move.getTime() + s.d * DAY);
      s.date = t.toISOString().slice(0, 10);
      return s;
    }) };
  }).filter(function (p) { return p.steps.length; });

  return { epMin: epMin, y2027: y2027, checks: checks, money: money, phases: phases, total: S.length };
}

module.exports = { buildPlan };
