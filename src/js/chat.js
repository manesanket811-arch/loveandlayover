/* Site chat helper (issue #124). Not AI: it matches the visitor's words with the questions
   and pages in /chat-index.json (scripts/build-chat-index.cjs) and shows our own answers.
   Loaded by site.js the first time someone opens it. The matching part also runs in Node
   for tests/chat.test.cjs. */
(function () {
  // Critical operation "chat_answer": from sending a question to the answer on screen (Datadog RUM).
  // Does nothing if RUM isn't loaded yet or the feature flag is off.
  var op = function (kind, key, ctx, why) {
    try {
      var D = window.DD_RUM;
      if (!D || !D.startFeatureOperation) return;
      var o = { operationKey: key, context: ctx || {} };
      if (kind === 'start') D.startFeatureOperation('chat_answer', o);
      else if (kind === 'succeed') D.succeedFeatureOperation('chat_answer', o);
      else { o.failureReason = why || 'error'; D.failFeatureOperation('chat_answer', o); }
    } catch (e) {}
  };
  // ---------- Matching ----------
  // Phrases that mean one thing, turned into one word on both sides
  var PHRASES = [
    [/\bemployment pass(es)?\b/g, 'ep'], [/\bs[- ]?pass(es)?\b/g, 'spass'], [/\bwork permits?\b/g, 'workpermit'],
    [/\bwork (pass|visa)(es|s)?\b/g, 'workpass'], [/\bdependa?e?nts? ?s? (pass|visa)(es)?\b/g, 'dp'], [/\bdp (pass|visa)\b/g, 'dp'],
    [/\bpermanent (residen(t|ce|cy)s?)\b/g, 'pr'], [/\bjohor bahru\b|\bjohor\b/g, 'jb'], [/\buniversal studios?\b/g, 'uss'],
    [/\bkuala lumpur\b/g, 'kl'], [/\bhow much\b|\bkitna (paisa|kharcha|kharch)?\b/g, 'cost '], [/\bhong kong\b/g, 'hongkong'],
    [/\bsouth korea\b/g, 'korea'], [/\bsri lanka\b/g, 'srilanka'], [/\bnew zealand\b/g, 'newzealand'], [/\bsouth africa\b/g, 'southafrica'],
    [/\bunited kingdom\b|\bengland\b/g, 'uk'], [/\bsim cards?\b/g, 'sim'], [/\bnight safari\b/g, 'nightsafari'],
    [/\bchinese new year\b|\blunar new year\b/g, 'cny'], [/\bpublic holidays?\b/g, 'holiday'], [/\bschool holidays?\b/g, 'schoolholiday'],
    [/\bbank accounts?\b/g, 'bankaccount'], [/\bcredit cards?\b/g, 'creditcard'], [/\barrival cards?\b/g, 'arrivalcard'],
    [/\brts( link)?\b/g, 'rts'], [/\bdriving licen[cs]e\b/g, 'drive licence'], [/\bgst refund\b|\btax refund\b|\btourist refund\b/g, 'gstrefund'], [/\bmid[- ]?day\b/g, 'midday'],
    [/\bcost of living\b|\bliving (costs?|expenses?)\b/g, 'livingcost']
  ];
  var SAME = {
    cost: 'price prices pricing fee fees fare fares charge charges expense expenses expensive kharcha kharch kitna kitne budget cheap cheapest rate rates',
    rent: 'rents rental renting kiraya kiraye lease', flat: 'flats apartment apartments hdb condo condos house housing ghar room rooms accommodation',
    child: 'kid kids children bachche bachcha', salary: 'salaries wage wages tankhwah earn earning income pay', job: 'jobs naukri vacancy vacancies career hiring',
    parent: 'parents mother father mom mum dad mummy papa aai baba', mrt: 'metro subway', veg: 'vegetarian vegetarians vegan shakahari jain',
    food: 'eat eating restaurant restaurants khana meal meals dining', send: 'transfer transferring remit remittance sending remitting bheje bhejna bheju bhejne', gold: 'sona jewellery jewelry',
    visa: 'visas evisa evisas', hotel: 'hotels hostel hostels', bring: 'carry carrying bringing', spouse: 'wife husband',
    doctor: 'hospital hospitals clinic clinics medical', weather: 'rain rainy raining climate mausam', holiday: 'holidays', ticket: 'tickets',
    buy: 'shopping shop shops gifts gift souvenir souvenirs', trip: 'travel tour', itinerary: 'plan plans itineraries', vape: 'vaping vapes ecigarette', money: 'paisa paise rupees', rule: 'allowed banned illegal legal law laws ban', zoo: 'safari', baby: 'newborn pregnancy pregnant delivery birth',
    helper: 'maid maids helpers', school: 'schools', stay: 'staying', insurance: 'insured', drive: 'driving car licence license', lost: 'lose losing stolen',
    phone: 'mobile', electricity: 'power', bill: 'bills utilities', flight: 'flights fly flying airline airlines', passport: 'passports', long: 'days', tax: 'taxes'
  };
  var MAP = {}; Object.keys(SAME).forEach(function (k) { SAME[k].split(' ').forEach(function (w) { MAP[w] = k; }); });
  var STOP = {}; ('a an the is are am was were be been do does did i im we you your yours our my me us to in of for from on at and or can could should would will shall what whats which how when where who whom why this that these those it its as if by with about into than then there any some have has had need needs want wants get gets got please tell show give find know let help info information details guide best good new much many more most take takes go going come coming also only just so not no yes ' +
    'near nearest lagta lagti lagega jana jaana aana kya kaise hai hain ka ki ke ko mein mai me mujhe chahiye se aur kaun kab kahan kaha karna karne kare liye hota hoga milega milta batao bata ' +
    'क्या है हैं का की के को में से और कैसे कब कहाँ कहां मुझे चाहिए लिए पर होता होगा मिलेगा मिलती मिलता कौन यह ये वह तो भी एक कर करें करना').split(' ').forEach(function (w) { STOP[w] = 1; });

  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[’'`]/g, ''); }
  function tokens(t) {
    var s = norm(t); PHRASES.forEach(function (r) { s = s.replace(r[0], r[1]); });
    var out = [], seen = {};
    (s.match(/[\p{L}\p{M}\p{N}]+/gu) || []).forEach(function (w) {
      if (STOP[w]) return;
      if (!MAP[w] && /^[a-z]{4,}s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
      w = MAP[w] || w;
      if (STOP[w] || (w.length < 2 && !/\d/.test(w)) || seen[w]) return;
      seen[w] = 1; out.push(w);
    });
    return out;
  }
  function near(a, b, max) {   // small typing mistakes
    if (Math.abs(a.length - b.length) > max || a[0] !== b[0]) return false;
    var prev = [], i, j; for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length] <= max;
  }
  function prepare(data) {
    var df = {}, add = function (t) { t.forEach(function (w) { df[w] = (df[w] || 0) + 1; }); };
    var P = data.p.map(function (x) {
      var o = { u: x[0], t: x[1], y: x[2], d: x[3], hi: x[5], T: tokens(x[1]), H: tokens(x[4]), D: tokens(x[3]) };
      add(Object.keys([].concat(o.T, o.H, o.D).reduce(function (a, w) { a[w] = 1; return a; }, {}))); return o;
    });
    var Q = data.q.map(function (x) { var o = { p: P[x[0]], q: x[1], a: x[2], T: tokens(x[1]), A: tokens(x[2]) }; add(o.T); return o; });
    var N = P.length + Q.length;
    return { P: P, Q: Q, df: df, idf: function (w) { return Math.log(1 + N / ((df[w] || 0) + .5)); }, vocab: Object.keys(df).filter(function (w) { return w.length > 3; }) };
  }
  function match(ix, query) {
    var devanagari = /[\u0900-\u097f]/.test(query);
    var words = tokens(query).map(function (w) {
      if (ix.df[w] || w.length < 4 || devanagari) return w;
      var max = w.length > 6 ? 2 : 1, best = null;
      ix.vocab.forEach(function (v) { if (near(w, v, max) && (!best || ix.df[v] > ix.df[best])) best = v; });
      return best || w;
    });
    if (!words.length) return { answer: null, pages: [], more: [] };
    var total = 0; words.forEach(function (w) { total += ix.idf(w); });
    var has = function (arr, w) { return arr.indexOf(w) !== -1; };
    var qs = ix.Q.map(function (o) {
      var hit = 0, extra = 0, own = 0;
      words.forEach(function (w) { if (has(o.T, w)) hit += ix.idf(w); else if (has(o.p.T, w)) extra += ix.idf(w) * .7; else if (has(o.A, w)) extra += ix.idf(w) * .4; });
      if (!hit) return null;
      o.T.forEach(function (w) { own += ix.idf(w); });
      var cover = (hit + extra) / total, focus = hit / (own || 1);
      return { o: o, cover: cover, own: hit / total, s: cover * .72 + focus * .28 + (devanagari === !!o.p.hi ? .06 : -.12) };
    }).filter(Boolean).sort(function (a, b) { return b.s - a.s; });
    var pageQ = {}; qs.forEach(function (x) { var u = x.o.p.u; if (!pageQ[u] || pageQ[u] < x.cover) pageQ[u] = x.cover; });
    var ps = ix.P.map(function (p) {
      var s = 0, got = 0;
      words.forEach(function (w) { var v = has(p.T, w) ? 1 : has(p.D, w) ? .6 : has(p.H, w) ? .5 : 0; if (v) got++; s += v * ix.idf(w); });
      s = s / total + (pageQ[p.u] || 0) * .25 + (got ? (p.y === 'Tool' ? .06 : 0) + (devanagari === !!p.hi ? .05 : -.2) : 0);
      return { p: p, s: s };
    }).filter(function (x) { return x.s >= .5; }).sort(function (a, b) { return b.s - a.s; });
    var top = qs[0] && qs[0].cover >= .78 && qs[0].own >= .55 && qs[0].s >= .62 ? qs[0].o : null;
    return {
      answer: top,
      pages: ps.filter(function (x) { return !top || x.p.u !== top.p.u; }).slice(0, 3).map(function (x) { return x.p; }),
      more: qs.filter(function (x) { return x.o !== top && x.cover >= .6 && (!top || x.o.q.toLowerCase() !== top.q.toLowerCase()); }).slice(0, 2).map(function (x) { return x.o; })
    };
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { prepare: prepare, match: match, tokens: tokens }; return; }

  // ---------- The panel ----------
  var hi = document.documentElement.lang === 'hi';
  var S = hi ? {
    title: 'मुझसे कुछ भी पूछें', sub: 'हमारी गाइड में खोजने वाला हेल्पर', ph: 'अपना सवाल लिखें…', send: 'भेजें', close: 'बंद करें',
    hello: 'नमस्ते! सिंगापुर, वीज़ा, नौकरी या ट्रिप के बारे में पूछें। मैं हमारी गाइड में से जवाब ढूँढूँगा।', from: 'पूरी गाइड', pages: 'ये पेज भी देखें', only: 'सबसे मिलती-जुलती गाइड', also: 'लोग यह भी पूछते हैं',
    none: 'इसका जवाब हमारी गाइड में नहीं मिला। कम शब्दों में पूछकर देखें, या सीधे हमसे पूछें।', ask: 'संकेत और निकिता से पूछें', thanks: 'खुशी हुई! और कुछ पूछना हो तो लिखें।', wait: 'खोज रहे हैं…', fail: 'अभी खोज नहीं हो पा रही। थोड़ी देर बाद कोशिश करें।',
    chips: ['सिंगापुर वीज़ा की फ़ीस', 'सिंगापुर में सैलरी', 'मलेशिया वीज़ा', 'ट्रिप का खर्च']
  } : {
    title: 'Ask me anything', sub: 'Searches all our guides and tools', ph: 'Type your question…', send: 'Send', close: 'Close chat',
    hello: "Hi! Ask me about Singapore, visas, jobs, costs or a trip. I'll find the answer in our guides.", from: 'Read the full guide', pages: 'These can help too', only: 'The closest guides we have', also: 'People also ask',
    none: "I couldn't find that in our guides. Try fewer words, or ask us directly.", ask: 'Ask Sanket and Nikita', thanks: 'Happy to help! Ask me anything else.', wait: 'Searching…', fail: "Search isn't working right now. Please try again in a moment.",
    chips: ['Singapore visa fee', 'Good salary in Singapore', 'Malaysia visa for JB', 'Cost of a 5-day trip']
  };
  var KEY = 'll-chat', ix = null, loading = null, box, log, input, opener;
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var load = function () {
    if (ix) return Promise.resolve(ix);
    if (!loading) loading = fetch('/chat-index.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { return (ix = prepare(d)); }).catch(function (e) { loading = null; throw e; });
    return loading;
  };
  var past = function () { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  var keep = function (q) { try { sessionStorage.setItem(KEY, JSON.stringify(past().concat(q).slice(-5))); } catch (e) {} };
  var say = function (html, who) { var d = document.createElement('div'); d.className = 'lc-msg ' + who; d.innerHTML = html; log.appendChild(d); log.scrollTop = d.offsetTop - 12; return d; };
  var chips = function (list) { return '<div class="lc-chips">' + list.map(function (c) { return '<button type="button" class="lc-chip">' + esc(c) + '</button>'; }).join('') + '</div>'; };
  var card = function (p) { return '<a class="lc-card" href="' + esc(p.u) + '"><b>' + esc(p.t) + '</b><span>' + esc(p.d.length > 95 ? p.d.slice(0, 92).replace(/[\s,;:.…]+\S*$/, '') + '…' : p.d) + '</span></a>'; };
  // Count the question without anything that could identify a person
  var count = function (q, found) {
    if (!window.gtag) return;
    window.gtag('event', 'chat_question', { search_term: q.replace(/\S+@\S+/g, '[email]').replace(/[+\d][\d\s-]{5,}\d/g, '[number]').slice(0, 80), found: found });
  };
  var reply = function (q, quiet) {
    var n = norm(q).trim();
    say(esc(q), 'me');
    if (/^(hi+|hello|hey|namaste|namaskar|hii+|good (morning|evening|afternoon)|नमस्ते|नमस्कार)[\s!.]*$/.test(n)) return say('<p>' + S.hello + '</p>' + chips(S.chips), 'bot');
    if (/^(thanks?|thank you|thx|ok(ay)?|great|dhanyavaad|shukriya|धन्यवाद|शुक्रिया)[\s!.]*$/.test(n)) return say('<p>' + S.thanks + '</p>', 'bot');
    var m = say('<p>' + S.wait + '</p>', 'bot');
    var key = 'chat-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), page = { page_path: location.pathname };
    op('start', key, page);
    return load().then(function (x) {
      var r = match(x, q), h = '';
      if (/\b(emergency|ambulance|suicide|kill myself|heart attack|accident)\b/.test(n)) h += '<p class="lc-sos"><b>In danger now?</b> In Singapore, call <a href="tel:999">999</a> for the police or <a href="tel:995">995</a> for an ambulance.</p>';
      if (r.answer) h += '<p class="lc-q">' + esc(r.answer.q) + '</p><p>' + esc(r.answer.a) + '</p><a class="lc-more" href="' + esc(r.answer.p.u) + '">' + S.from + ': ' + esc(r.answer.p.t) + ' →</a>';
      if (r.pages.length) h += '<p class="lc-label">' + (r.answer ? S.pages : S.only) + '</p>' + r.pages.map(card).join('');
      if (r.more.length && (r.answer || r.pages.length)) h += '<p class="lc-label">' + S.also + '</p>' + chips(r.more.map(function (o) { return o.q; }));
      if (!r.answer && !r.pages.length) h += '<p>' + S.none + '</p><a class="lc-more" href="/ask-us.html">' + S.ask + ' →</a>' + chips(S.chips);
      m.innerHTML = h; log.scrollTop = Math.max(0, m.offsetTop - 64);
      if (!quiet) count(q, r.answer ? 'answer' : r.pages.length ? 'pages' : 'none');
      op('succeed', key, { page_path: page.page_path, result: r.answer ? 'answer' : r.pages.length ? 'pages' : 'none' });
    }).catch(function () { m.innerHTML = '<p>' + S.fail + '</p>'; op('fail', key, page, 'load_failed'); });
  };
  var build = function () {
    box = document.createElement('section');
    box.className = 'll-chat'; box.id = 'llChat'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', S.title);
    box.innerHTML = '<div class="lc-head"><div><b>' + S.title + '</b><span>' + S.sub + '</span></div><button type="button" class="lc-x" aria-label="' + S.close + '">×</button></div>' +
      '<div class="lc-log" role="log" aria-live="polite" tabindex="0" aria-label="' + S.title + '"></div>' +
      '<form class="lc-form"><input type="text" maxlength="160" autocomplete="off" enterkeyhint="send" placeholder="' + S.ph + '" aria-label="' + S.ph + '"><button type="submit" aria-label="' + S.send + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>';
    document.body.appendChild(box);
    log = box.querySelector('.lc-log'); input = box.querySelector('input');
    box.querySelector('.lc-x').addEventListener('click', close);
    box.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
    box.addEventListener('click', function (e) { var c = e.target.closest('.lc-chip'); if (c) send(c.textContent); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    say('<p>' + S.hello + '</p>' + chips(S.chips), 'bot');
    past().forEach(function (q) { reply(q, true); });
  };
  var send = function (q) { q = String(q).trim(); if (!q) return; input.value = ''; keep(q); reply(q); };
  var open = function (btn) {
    opener = btn || opener;
    if (!box) build();
    box.classList.add('open'); document.documentElement.classList.add('ll-chat-open');
    if (opener) opener.setAttribute('aria-expanded', 'true');
    load().catch(function () {});
    setTimeout(function () { input.focus({ preventScroll: true }); }, 60);
  };
  var close = function () {
    box.classList.remove('open'); document.documentElement.classList.remove('ll-chat-open');
    if (opener) { opener.setAttribute('aria-expanded', 'false'); opener.focus({ preventScroll: true }); }
  };
  window.LLChat = { open: open };
})();
