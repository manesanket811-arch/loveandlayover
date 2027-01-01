const { loadGuides, fmt } = require('./guide-data.cjs');
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Departure board (issue #54), shown on travel.html: every destination guide as a flight, in-season ones first.
// Facts come from the guides (best time, ₹ per day, visa for Indians); JS flips the rows.
const VSHORT = { free: ['Visa-free', 'v-free'], arrival: ['On arrival', 'v-arr'], evisa: ['E-visa', 'v-e'], visa: ['Visa needed', 'v-need'] };
const month = +new Date().toLocaleString('en-US', { timeZone: 'Asia/Singapore', month: 'numeric' });
const FLIGHTS = loadGuides().filter((d) => d.slug !== 'india').map((d) => ({
  s: d.slug, n: d.name, f: d.flag,
  b: String(d.best || '').replace(/\s*\(.*?\)/g, '').replace(/-/g, '–').trim(),
  c: d.inr ? `${fmt(d.inr.lo)}–${fmt(d.inr.hi).slice(1)}` : '',
  v: d.visaType, now: (d.months || []).includes(month),
})).sort((a, b) => (b.now - a.now) || a.n.localeCompare(b.n));
const TILES = 11;
const tiles = (name) => name.toUpperCase().padEnd(TILES).slice(0, TILES).split('').map((c) => `<i>${c === ' ' ? '&nbsp;' : esc(c)}</i>`).join('');
const boardRow = (d) => `<li><a class="db-row" href="/destinations/${d.s}.html"><span class="db-dest"><img src="${d.f}" alt="" width="24" height="18"><span class="db-tiles" aria-hidden="true">${tiles(d.n)}</span><span class="db-sr">${esc(d.n)}</span></span><span class="db-best">${esc(d.b)}</span><span class="db-cost">${esc(d.c)}</span><span class="db-visa ${VSHORT[d.v][1]}">${VSHORT[d.v][0]}</span></a></li>`;
const inSeason = FLIGHTS.filter((d) => d.now).length;
const board = `<div class="dboard" data-board='${JSON.stringify(FLIGHTS).replace(/'/g, '&#39;')}'>
      <div class="db-head"><b><span aria-hidden="true">✈</span> Departures</b><span class="db-sub">${inSeason} destinations in season this month</span><span class="db-clock" data-clock>Singapore</span></div>
      <div class="db-cols" aria-hidden="true"><span>Destination</span><span>Best time</span><span>₹ per person / day</span><span>Visa for Indians</span></div>
      <ol class="db-rows">${FLIGHTS.slice(0, 6).map(boardRow).join('')}</ol>
      <a class="db-all" href="/destinations/">All ${FLIGHTS.length + 1} destination guides →</a>
    </div>`;
const boardJs = `<script>(function(){var b=document.querySelector('[data-board]');if(!b)return;var F=JSON.parse(b.getAttribute('data-board')),rows=b.querySelectorAll('.db-row'),N=${TILES};
var V={free:['Visa-free','v-free'],arrival:['On arrival','v-arr'],evisa:['E-visa','v-e'],visa:['Visa needed','v-need']};
var clk=b.querySelector('[data-clock]');function tick(){try{clk.textContent='SGT '+new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit'});}catch(e){}}tick();setInterval(tick,20000);
var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,shown=[].map.call(rows,function(r){return r.getAttribute('href');}),next=rows.length,r=0,vis=true;
document.addEventListener('visibilitychange',function(){vis=!document.hidden;});
function swap(row,d){var t=row.querySelectorAll('.db-tiles i'),w=d.n.toUpperCase();while(w.length<N)w+=' ';
[].forEach.call(t,function(el,i){var c=w.charAt(i)===' '?'\\u00a0':w.charAt(i);if(el.textContent===c)return;setTimeout(function(){if(still){el.textContent=c;return;}el.classList.remove('flip');void el.offsetWidth;el.classList.add('flip');setTimeout(function(){el.textContent=c;},140);},i*45);});
setTimeout(function(){row.href='/destinations/'+d.s+'.html';row.querySelector('img').src=d.f;row.querySelector('.db-sr').textContent=d.n;row.querySelector('.db-best').textContent=d.b;row.querySelector('.db-cost').textContent=d.c;var v=row.querySelector('.db-visa');v.className='db-visa '+V[d.v][1];v.textContent=V[d.v][0];},still?0:260);}
setInterval(function(){if(!vis)return;var tries=0;while(shown.indexOf('/destinations/'+F[next%F.length].s+'.html')>-1&&tries++<F.length)next++;var d=F[next++%F.length],row=rows[r];shown[r]='/destinations/'+d.s+'.html';swap(row,d);r=(r+1)%rows.length;},still?6000:2600);})();</script>`;

module.exports = { board, boardJs };
