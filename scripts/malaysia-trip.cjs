// The rules behind malaysia-trip-checker.html (issue #76). tripCheck() is copied into
// the page as text, so it must not use anything outside itself except its arguments.
//
// Sources: JIM notice of 17 Nov 2026 (visa needed for entries from 1 Jan 2027), MyVISA (2-7 working days,
// single entry within 6 months of issue, 30 days per entry, apply from outside Malaysia, a new eVISA cancels
// an earlier active one). The fee is as reported, not confirmed on the official site.
const RULES = {
  start: '2027-01-01', maxStay: 30, slowest: 7, fastest: 2, comfort: 14, validity: 180, fee: 155,
  // Days we count as closed: federal and Kuala Lumpur/Putrajaya holidays plus likely replacement days. Where
  // lists disagree we include the day, which only makes the apply-by date earlier. Add each new year here.
  closed: ['2026-12-25', '2027-01-01', '2027-01-22', '2027-02-01', '2027-02-08', '2027-02-09', '2027-02-24', '2027-03-10', '2027-03-11',
    '2027-05-17', '2027-05-18', '2027-05-20', '2027-06-07', '2027-06-08', '2027-08-16', '2027-08-31', '2027-09-16', '2027-10-28'],
  until: '2027-12-31', // the last arrival date the list above covers
};

function tripCheck(q, R) {
  var DAY = 86400000;
  var t = function (s) { return Date.parse(s + 'T00:00:00Z'); };
  var iso = function (n) { return new Date(n).toISOString().slice(0, 10); };
  var plus = function (s, n) { return iso(t(s) + n * DAY); };
  var working = function (s) { var d = new Date(t(s)).getUTCDay(); return d !== 0 && d !== 6 && R.closed.indexOf(s) < 0; };
  // Last working day to apply so that n full working days pass before the arrival day
  var applyBy = function (arrive, n) {
    var d = arrive;
    while (n > 0) { d = plus(d, -1); if (working(d)) n--; }
    do { d = plus(d, -1); } while (!working(d));
    return d;
  };
  var out = { notes: [], mdac: [plus(q.arrive, -3), plus(q.arrive, -1)] };
  var transit = q.via === 'transit', leave = transit ? q.arrive : q.leave;
  if (q.arrive < q.today) { out.error = 'That arrival date has passed. Pick a date from today.'; return out; }
  if (q.arrive > R.until) { out.error = 'We can check trips up to the end of ' + R.until.slice(0, 4) + ' for now.'; return out; }
  if (leave < q.arrive) { out.error = 'Your leaving date is before your arrival date.'; return out; }

  var days = Math.round((t(leave) - t(q.arrive)) / DAY) + 1;
  var before = q.arrive < R.start, again = !transit && q.entries === 'more';
  if (days > R.maxStay) out.notes.push(['Your stay is over 30 days', 'You can stay up to 30 days per entry, so shorten the trip or ask Malaysian immigration before you book.']);

  if (transit && q.bags === 'through') {
    out.visa = 'ask'; out.level = 'mid'; out.title = 'Ask your airline first';
    out.text = 'If you stay airside on one ticket, you don\'t go through Malaysian immigration, and different rules can apply. We couldn\'t confirm the airside rule for Indian passports from 2027, so get your airline\'s answer in writing before you book.';
    out.mdac = null; out.cost = 0;
    return out;
  }
  if (before) {
    out.visa = 'no'; out.level = 'ok'; out.title = 'No visa needed'; out.cost = 0;
    out.text = 'You arrive before 1 January 2027, while visa-free entry for up to 30 days still applies.';
    if (leave >= R.start) {
      out.level = 'mid';
      out.notes.push(['You\'ll be in Malaysia when the rule changes', 'The notice is about people entering from 1 January. It doesn\'t say how stays that began in December are treated, so check with Malaysian immigration or your airline.']);
    }
    if (again) {
      out.level = 'mid'; out.title = leave >= R.start ? 'First entry is visa-free, coming back may not be' : 'No visa needed in December';
      out.notes.push(['Coming back in 2027 needs a visa', 'Any entry on or after 1 January 2027 needs an approved visa, even if you were in Malaysia days earlier. You can\'t apply from inside Malaysia.']);
    }
    return out;
  }

  out.visa = 'yes'; out.cost = R.fee * q.people;
  out.latest = applyBy(q.arrive, R.slowest);
  out.fast = applyBy(q.arrive, R.fastest);
  // Two weeks ahead, and always a few days before the last day (long holidays push that date earlier)
  out.comfort = [plus(q.arrive, -R.comfort), plus(out.latest, -4)].sort()[0];
  out.earliest = plus(q.arrive, -R.validity);
  out.title = 'You need a visa';
  var why = transit ? 'Collecting bags or checking in again means entering Malaysia, so you need an approved visa. ' : q.via === 'land' ? 'This applies to JB day trips too. ' : '';
  if (q.today < out.earliest) { out.level = 'ok'; out.status = 'Too early to apply'; out.text = why + 'A single-entry visa is valid for 6 months from issue, so wait until your trip is less than 6 months away.'; }
  else if (q.today <= out.comfort) { out.level = 'ok'; out.status = 'You have time'; out.text = why + 'Apply at least 2 weeks before you travel, in case MyVISA asks for more documents.'; }
  else if (q.today <= out.latest) { out.level = 'mid'; out.status = 'Apply now'; out.text = why + 'There\'s still time for the full 7 working days, but little to spare if MyVISA asks for more documents.'; }
  else if (q.today <= out.fast) { out.level = 'no'; out.status = 'Cutting it close'; out.text = why + 'The full 7 working days won\'t fit before you arrive. It only works if yours is approved sooner, so be ready to move your dates.'; }
  else { out.level = 'no'; out.status = 'Too late for these dates'; out.text = why + 'Even the quickest processing time, 2 working days, doesn\'t fit before you arrive. Move your trip before you pay for a visa: the fee isn\'t refunded.'; }
  if (again) out.notes.push(['One visa covers one entry', 'If you leave Malaysia and come back, you need another visa. A new eVISA cancels an earlier one that\'s still active, and you can\'t apply from inside Malaysia. Plan a single stay if you can.']);
  return out;
}

module.exports = { RULES, tripCheck };
