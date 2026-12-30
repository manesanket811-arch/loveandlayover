// Indian grocery shops for the groceries guide, from data/grocery-shops.json (issue #153):
//   {{grocery:count}}   how many shops are listed
//   {{grocery:finder}}  pick an area or share your location, get the nearest shops with map links
//   {{grocery:table}}   every shop outside Little India, by area (also what people see without JavaScript)
// The visitor's location is used in the browser only and is never sent anywhere.
const fs = require('fs');
const path = require('path');
const { REPO } = require('./paths.cjs');

const D = JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'grocery-shops.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const maps = (s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name}, ${s.addr.replace(/, #[\w-]+$/, '')}, Singapore ${s.postcode}`)}`;

const STYLE = `<style>.gf{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:22px;margin:22px 0}.gf h3{margin:0 0 4px}.gf p{margin:0 0 14px}.gf-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.gf select,.gf button{font:600 1rem var(--sans);min-height:48px;border-radius:12px;padding:10px 14px}.gf select{flex:1 1 200px;min-width:0;border:1.5px solid var(--line);background:var(--card);color:var(--ink)}.gf button{flex:0 1 auto;border:0;background:var(--ink);color:var(--card);cursor:pointer}.gf .gf-out{list-style:none;margin:16px 0 0;padding:0}.gf .gf-out li{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:12px 0;margin:0;border-top:1px solid var(--line)}.gf-out span{min-width:0}.gf-out small{display:block;color:var(--ink-soft)}.gf-out a{flex:none;font-weight:700}.gf-msg{font-size:.92rem;color:var(--ink-soft);margin:12px 0 0!important}</style>`;

function finder() {
  const shops = D.shops.map((s) => [s.name + (s.h24 ? ' (24 hours)' : ''), s.addr, s.lat, s.lng, maps(s)]);
  return `${STYLE}
<div class="gf" id="grocery-finder">
<h3 id="find-nearest">Find the nearest Indian grocery shop</h3>
<p>Pick your nearest MRT, or use your location. It stays on your phone and isn't sent to us.</p>
<div class="gf-row"><select id="gfArea" aria-label="Your nearest MRT station"><option value="">Choose your MRT station</option>${Object.entries(D.areas).map(([n, p]) => `<option value="${p.join(',')}">${esc(n)}</option>`).join('')}</select><button type="button" id="gfGo">Use my location</button></div>
<ul class="gf-out" id="gfOut" aria-live="polite"></ul>
<p class="gf-msg" id="gfMsg">You'll see the nearest shops, with a map link for each.</p>
</div>
<script>(function(){var S=${JSON.stringify(shops).replace(/</g, '\\u003c')},a=document.getElementById('gfArea'),b=document.getElementById('gfGo'),o=document.getElementById('gfOut'),m=document.getElementById('gfMsg');function show(y,x){var r=S.map(function(s){return[Math.sqrt(Math.pow((y-s[2])*110.6,2)+Math.pow((x-s[3])*111.3,2)),s]}).sort(function(p,q){return p[0]-q[0]}).filter(function(p,i){return i<2||(i<5&&p[0]<6)});o.textContent='';if(r[0][0]>60){m.textContent="You don't seem to be in Singapore. Choose an MRT station instead.";return}r.forEach(function(p){var l=document.createElement('li'),t=document.createElement('span'),n=document.createElement('b'),d=document.createElement('small'),g=document.createElement('a');n.textContent=p[1][0];d.textContent=p[1][1]+' · '+(p[0]<1?Math.max(50,Math.round(p[0]*20)*50)+' m':p[0].toFixed(1)+' km');g.href=p[1][4];g.target='_blank';g.rel='noopener';g.textContent='Map';g.setAttribute('aria-label','Open '+p[1][0]+', '+p[1][1]+' in Google Maps');t.appendChild(n);t.appendChild(d);l.appendChild(t);l.appendChild(g);o.appendChild(l)});m.textContent='Distances are in a straight line. Tap Map to see if the shop is open now.'}a.addEventListener('change',function(){if(a.value){var p=a.value.split(',');show(+p[0],+p[1])}});b.addEventListener('click',function(){if(!navigator.geolocation){m.textContent="Your browser can't share a location. Choose an MRT station instead.";return}m.textContent='Finding you…';navigator.geolocation.getCurrentPosition(function(p){a.value='';show(p.coords.latitude,p.coords.longitude)},function(){m.textContent="We couldn't get your location. Choose an MRT station instead."},{timeout:10000,maximumAge:300000})})})()</script>`;
}

function table() {
  const areas = [...new Set(D.shops.filter((s) => !s.li).map((s) => s.area))];
  const row = (s) => `<strong>${esc(s.name)}:</strong> ${esc(s.addr)}${s.h24 ? ' (24 hours)' : ''}${s.two ? '' : ' *'} · <a href="${esc(maps(s))}" target="_blank" rel="noopener">Map</a>`;
  return `<div class="table-wrap"><table style="min-width:0">\n<tr><th>Your area</th><th>Shop and address</th></tr>\n${areas.map((a) => `<tr><td><strong>${esc(a)}</strong></td><td>${D.shops.filter((s) => s.area === a && !s.li).map(row).join('<br>')}</td></tr>`).join('\n')}\n</table></div>`;
}

const T = { finder, table, count: () => String(D.shops.length) };
const fill = (html) => html.replace(/\{\{grocery:(\w+)\}\}/g, (m, k) => {
  if (!T[k]) throw new Error(`unknown grocery token ${m}`);
  return T[k]();
});
module.exports = { fill, data: D };
