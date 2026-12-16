// Love & Layovers line icons (issue #55): one consistent set instead of emojis.
// 24×24, 1.8px rounded strokes in currentColor, so each icon takes its card's colour.
// Usage: const { icon } = require('./icons.cjs'); icon('planner')  →  '<svg …>'
const P = {
  planner: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5.5A1.5 1.5 0 0 1 9.5 4h5A1.5 1.5 0 0 1 16 5.5V7"/><path d="M3 12.5h18"/><path d="M10 12.5v2h4v-2"/>',
  salary: '<rect x="2.5" y="6" width="19" height="13" rx="2.5"/><circle cx="12" cy="12.5" r="2.6"/><path d="M6 9.5v.01M18 15.5v.01"/>',
  compass: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  transfer: '<path d="M4 8h13l-3.5-3.5"/><path d="M20 16H7l3.5 3.5"/>',
  month: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
  news: '<path d="M5 4.5h11a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 0 1.5-1.5V9h-1.5"/><path d="M5 4.5A1.5 1.5 0 0 0 3.5 6v12A1.5 1.5 0 0 0 5 19.5h14"/><path d="M7 8.5h7M7 12h7M7 15.5h4"/>',
  trip: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h3.5"/>',
  layover: '<path d="M10.2 13.8 5 12l-1.6-1.6 1.8-.6 5 .9 3.6-3.6C15 5.9 17.4 5 18.5 5.5c.5 1.1-.4 3.5-1.6 4.7l-3.6 3.6.9 5-.6 1.8-1.6-1.6-1.8-5.2"/><path d="m6 18 2.5-2.5"/>',
  visa: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="10" r="3.4"/><path d="M8.6 10h6.8M9 16.5h6"/>',
  finder: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  call: '<path d="M6.5 4h3l1.5 4-2 1.3a10 10 0 0 0 5.7 5.7l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A16 16 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4"/>',
};

function icon(name, size = 24) {
  if (!P[name]) throw new Error(`no icon "${name}"`);
  return `<svg class="lli" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
}

module.exports = { icon, ICONS: Object.keys(P) };
