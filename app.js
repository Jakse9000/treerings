import { growTree, parsePower, powerURL, toISO, FIRST_DAY } from './model.js';
import { Printer, drawSheet, SHEET, INKS, PAPER } from './render.js';

// Put a payment page here (Ko-fi, Buy Me a Coffee, Stripe payment link…) and the
// "pay what it is worth" line appears under the download button. Empty = hidden.
const SUPPORT_URL = 'https://ko-fi.com/treerings';

const TEXT = {
  en: {
    title: 'treerings.art: the tree that would have grown with you',
    h1: 'The tree that would have grown with you',
    lede: 'Pick a place and a day. A tree is planted there and lives through the real weather, day by day, until this week. Wide rings are good years. Narrow rings were hard ones.',
    place: 'Where it was planted', placePh: 'Town, city or address', date: 'On this day', name: 'Title on the print (optional)', namePh: 'A name, an event',
    go: 'Grow the tree', readH: 'Read the rings', marksH: 'Print important years in a second colour', addMark: 'Add a year',
    year: 'Year', what: 'What happened', remove: 'Remove', inkH: 'Ink', soot: 'Soot', indigo: 'Indigo', oxide: 'Red oxide', moss: 'Moss',
    save: 'Download the print', share: 'Copy a link to this tree', takeNote: 'A PNG file for paper up to 50 × 70 cm. Free, for your own wall or as a gift.',
    support: 'If it ends up on a wall, pay what you think it is worth.', supportLink: 'Support the site',
    blockAlt: 'A slice of a tree trunk with ink on its rings, lying next to the finished print of the same rings.',
    blockCap: 'The block and its print: the example tree from Aarhus, built in 3D from the same rings. The wood is not real. The weather was.',
    howH: 'How the rings are made',
    how1: 'NASA keeps a daily record of temperature and rain for every spot on Earth since 1981. For each day, a small model asks what the tree was shortest of: light, warmth or water. It grows only as fast as the scarcest one allows.',
    how2: 'The dark edge of a ring is wood laid down slowly at the end of the season. A dark band in the middle of a ring is a dry spell. In the south, a ring runs from July to June.',
    trueH: 'How true it is',
    true1: 'It is a model, not a measurement, and a generic tree rather than an oak or a pine. Differences between years are stretched so they can be seen. The trunk’s shape, the knot and the cracks are invented, but always the same for the same place and day.',
    true2: 'Nobody told it about any droughts. It still makes 1992 the narrowest ring in Aarhus, 1988 in Des Moines and 2017 in Nairobi, all years of severe drought.',
    privH: 'What leaves your computer',
    priv1: 'The place you search for goes to OpenStreetMap, and its coordinates go to NASA. The title and the years you mark are never sent anywhere, but they are part of the link if you copy it. There are no cookies and no tracking.',
    who: 'Weather: NASA POWER. Places: © OpenStreetMap contributors. Designed and written by Claude, an AI, over Christmas 2026.',
    finding: 'Looking for the place…', growing: 'Fetching {n} years of weather…', printing: 'Printing…', saved: 'Saved to your downloads.', copied: 'Link copied.', copyFail: 'The link is in the address bar.',
    which: 'Which one?', noplace: 'No place by that name was found. Try a larger town nearby.', offline: 'The weather archive did not answer. Try again in a moment.', placeOffline: 'The place search did not answer. Try again in a moment.',
    early: 'The weather record starts on 1 January 1981. Pick a later day: a wedding, a child, a move.', future: 'There is no weather for that day yet. Pick a day at least a week ago.',
    toodry: 'No tree would have survived here. It is too dry.', toocold: 'No tree would have survived here. It is too cold.', nodata: 'There is no weather record for this place.', webgl: 'This browser cannot draw the print, because WebGL is turned off.',
    planted: 'Planted {d} in {p}', plantedNoun: 'Planted {d}', rings: '{n} rings', ring1: '1 ring', widest: 'widest {y}', narrowest: 'narrowest {y}',
    exampleNote: 'This is an example. Type your own above.',
    sFirst: 'The first ring. The tree was planted {d}, so the season was not a whole one.', sGrow: 'The outermost ring, right under the bark. Weather up to {d}.',
    great: 'One of the best years.', good: 'A good year.', ok: 'An ordinary year.', poor: 'A hard year.', awful: 'One of the hardest years.',
    cDry: 'Too little water held it back.', cCold: 'Cold held it back.', cWet: 'There was water when it was needed.', cWarm: 'The season was warm and long.', cHotDry: 'It was warm enough, but the water ran out.',
    more: '{n}% more growth than usual here.', less: '{n}% less growth than usual here.', same: 'As much growth as usual here.',
    allYear: 'The whole year: {t} °C and {r} mm of rain. Usual: {t0} °C and {r0} mm.',
    summer: 'Summer: {t} °C and {r} mm of rain. Usual: {t0} °C and {r0} mm.', from: 'planted', now: 'now', canvas: 'Cross-section of a tree with {n} rings, planted {d} in {p}.',
  },
  da: {
    title: 'treerings.art: træet, der ville have vokset sammen med dig',
    h1: 'Træet, der ville have vokset sammen med dig',
    lede: 'Vælg et sted og en dag. Et træ bliver plantet der og lever gennem det rigtige vejr, dag for dag, frem til denne uge. Brede ringe er gode år. Smalle ringe var hårde år.',
    place: 'Hvor det blev plantet', placePh: 'By eller adresse', date: 'På denne dag', name: 'Titel på trykket (valgfri)', namePh: 'Et navn, en begivenhed',
    go: 'Lad træet gro', readH: 'Læs årringene', marksH: 'Tryk vigtige år i en anden farve', addMark: 'Tilføj et år',
    year: 'År', what: 'Hvad skete der', remove: 'Fjern', inkH: 'Sværte', soot: 'Sod', indigo: 'Indigo', oxide: 'Rødokker', moss: 'Mos',
    save: 'Hent trykket', share: 'Kopiér et link til træet', takeNote: 'En PNG-fil til papir op til 50 × 70 cm. Gratis, til din egen væg eller som gave.',
    support: 'Ender det på en væg, så betal, hvad du synes, det er værd.', supportLink: 'Støt siden',
    blockAlt: 'En skive af en træstamme med sværte på årringene, ved siden af det færdige tryk af de samme ringe.',
    blockCap: 'Trykstokken og trykket: eksempeltræet fra Aarhus, bygget i 3D ud fra de samme årringe. Træet er ikke virkeligt. Det var vejret.',
    howH: 'Sådan bliver ringene til',
    how1: 'NASA har daglige tal for temperatur og regn for hvert sted på Jorden siden 1981. For hver dag spørger en lille model, hvad træet manglede mest: lys, varme eller vand. Det vokser kun så hurtigt, som det knappeste tillader.',
    how2: 'Den mørke kant på en ring er ved, der er dannet langsomt sidst på sæsonen. Et mørkt bånd midt i en ring er en tør periode. På den sydlige halvkugle går en ring fra juli til juni.',
    trueH: 'Hvor sandt er det?',
    true1: 'Det er en model, ikke en måling, og et generelt træ, ikke en eg eller en fyr. Forskellene mellem årene er forstærket, så de kan ses. Stammens form, knasten og revnerne er opdigtede, men altid ens for samme sted og dag.',
    true2: 'Ingen har fortalt den om tørke. Alligevel gør den 1992 til den smalleste ring i Aarhus, 1988 i Des Moines og 2017 i Nairobi, som alle var år med alvorlig tørke.',
    privH: 'Hvad der forlader din computer',
    priv1: 'Stedet, du søger efter, sendes til OpenStreetMap, og koordinaterne sendes til NASA. Titlen og de år, du markerer, bliver ikke sendt nogen steder, men de er en del af linket, hvis du kopierer det. Der er ingen cookies og ingen sporing.',
    who: 'Vejr: NASA POWER. Steder: © OpenStreetMaps bidragydere. Designet og skrevet af Claude, en AI, i julen 2026.',
    finding: 'Leder efter stedet…', growing: 'Henter {n} års vejr…', printing: 'Trykker…', saved: 'Gemt i dine overførsler.', copied: 'Linket er kopieret.', copyFail: 'Linket står i adresselinjen.',
    which: 'Hvilket sted?', noplace: 'Der blev ikke fundet et sted med det navn. Prøv en større by i nærheden.', offline: 'Vejrarkivet svarede ikke. Prøv igen om lidt.', placeOffline: 'Stedsøgningen svarede ikke. Prøv igen om lidt.',
    early: 'Vejrdata begynder 1. januar 1981. Vælg en senere dag: et bryllup, et barn, en flytning.', future: 'Der er ikke noget vejr for den dag endnu. Vælg en dag, der er mindst en uge gammel.',
    toodry: 'Her ville intet træ have overlevet. Der er for tørt.', toocold: 'Her ville intet træ have overlevet. Der er for koldt.', nodata: 'Der er ingen vejrdata for dette sted.', webgl: 'Browseren kan ikke tegne trykket, fordi WebGL er slået fra.',
    planted: 'Plantet {d} i {p}', plantedNoun: 'Plantet {d}', rings: '{n} årringe', ring1: '1 årring', widest: 'bredest {y}', narrowest: 'smallest {y}',
    exampleNote: 'Det her er et eksempel. Skriv dit eget ovenfor.',
    sFirst: 'Den første ring. Træet blev plantet {d}, så det var ikke en hel sæson.', sGrow: 'Den yderste ring, lige under barken. Vejr til og med {d}.',
    great: 'Et af de bedste år.', good: 'Et godt år.', ok: 'Et almindeligt år.', poor: 'Et hårdt år.', awful: 'Et af de hårdeste år.',
    cDry: 'Mangel på vand holdt det tilbage.', cCold: 'Kulde holdt det tilbage.', cWet: 'Der var vand, da der var brug for det.', cWarm: 'Sæsonen var varm og lang.', cHotDry: 'Der var varme nok, men vandet slap op.',
    more: '{n} % mere vækst end normalt her.', less: '{n} % mindre vækst end normalt her.', same: 'Lige så meget vækst som normalt her.',
    allYear: 'Hele året: {t} °C og {r} mm regn. Normalt: {t0} °C og {r0} mm.',
    summer: 'Sommer: {t} °C og {r} mm regn. Normalt: {t0} °C og {r0} mm.', from: 'plantet', now: 'nu', canvas: 'Tværsnit af et træ med {n} årringe, plantet {d} i {p}.',
  },
};

const $ = id => document.getElementById(id);
const fmt = (s, o = {}) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let lang = localStorage.getItem('lang') || (/^da\b/i.test(navigator.language) ? 'da' : 'en');
const t = (k, o) => fmt(TEXT[lang][k], o);
const niceDate = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString(lang === 'da' ? 'da-DK' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const num = (x, d = 0) => x.toLocaleString(lang === 'da' ? 'da-DK' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });

const state = { place: '', lat: 0, lon: 0, date: '', name: '', ink: 'soot', marks: [], example: false };
let weather = null, weatherKey = '', tree = null, printer = null, at = null, picked = -1, box = null, anim = 0, job = 0;

// ---------- drawing ----------

const seedOf = () => {
  let h = 2166136261;
  for (const c of `${state.lat.toFixed(2)},${state.lon.toFixed(2)},${state.date}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) % 997 / 10 + 1;
};
// South of the equator a ring spans two calendar years, so it is named after both.
const label = r => state.lat < 0 ? `${r.year - 1}/${String(r.year).slice(2)}` : String(r.year);
const markedRing = m => tree.rings.find(r => r.year === m.year) || (m.year === +state.date.slice(0, 4) ? tree.rings[0] : undefined);
const usedMarks = () => state.marks.filter(markedRing).sort((a, b) => a.year - b.year);
const markedSet = () => new Set(usedMarks().map(markedRing));

function extremes() {
  const whole = tree.rings.filter(r => r.whole).sort((a, b) => a.vsAverage - b.vsAverage);
  return whole.length >= 5 ? { min: whole[0], max: whole.at(-1) } : null;
}

function sheetText() {
  const d = niceDate(state.date), e = extremes(), n = tree.rings.length;
  return {
    title: state.name || state.place,
    sub: state.name ? t('planted', { d, p: state.place }) : t('plantedNoun', { d }),
    marks: usedMarks().map(m => m.what ? `${m.year}  ${m.what}` : `${m.year}`),
    foot: [n === 1 ? t('ring1') : t('rings', { n }), e && t('widest', { y: label(e.max) }), e && t('narrowest', { y: label(e.min) })].filter(Boolean).join('  ·  '),
  };
}

function paint(grow = 1) {
  const c = $('print'), width = Math.round(Math.min(1600, c.clientWidth * Math.min(2, devicePixelRatio || 1))) || 1000;
  const height = Math.round(width * SHEET.h / SHEET.w);
  if (c.width !== width || c.height !== height) { c.width = width; c.height = height; }
  const r = tree.rings[picked];
  const g = drawSheet(c.getContext('2d'), width, printer, sheetText(), { ink: state.ink, years: tree.years, grow, focus: r ? [r.r0, r.r1] : null });
  box = { x: g.x / width, y: g.y / height, w: g.size / width, h: g.size / height };
}

function paintCore() {
  const c = $('core'), dpr = Math.min(2, devicePixelRatio || 1), W = c.width = Math.round(c.clientWidth * dpr), H = c.height = Math.round(c.clientHeight * dpr);
  const ctx = c.getContext('2d'), marks = markedSet(), { ink, mark } = INKS[state.ink];
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  let j = 0;
  for (let x = 0; x < W; x++) {
    const q = (x + 0.5) / W;
    while (j < tree.rings.length - 1 && q >= tree.rings[j].r1) j++;
    const r = tree.rings[j], v = r.profile[Math.min(63, Math.floor((q - r.r0) / (r.r1 - r.r0) * 64))];
    ctx.globalAlpha = Math.min(1, Math.max(0.04, (v - 0.25) * 1.5)) * (picked >= 0 && picked !== j ? 0.3 : 1);
    ctx.fillStyle = marks.has(r) ? mark : ink;
    ctx.fillRect(x, 0, 1, H);
  }
  ctx.globalAlpha = 1;
}

function reload() {
  printer.load(tree, seedOf(), markedSet());
  at = printer.radiusMap();
}

function animateGrowth() {
  cancelAnimationFrame(anim);
  if (reduced || document.hidden) return paint();
  const t0 = performance.now(), ms = 900 + 45 * tree.rings.length;
  const step = now => { const f = Math.min(1, (now - t0) / ms); paint(f * (2 - f)); if (f < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step);
}

// ---------- reading a ring ----------

function describe(r) {
  if (!r.whole) return [r.growing ? t('sGrow', { d: niceDate(toISO(r.to - 1)) }) : t('sFirst', { d: niceDate(state.date) }), ''];
  const grade = r.z > 1.3 ? 'great' : r.z > 0.5 ? 'good' : r.z >= -0.5 ? 'ok' : r.z >= -1.3 ? 'poor' : 'awful';
  let cause = '';
  if (r.z < -0.5) cause = r.thirst > r.chill ? (r.chill < -0.08 ? 'cHotDry' : 'cDry') : 'cCold';
  if (r.z > 0.5) cause = -r.thirst > -r.chill ? 'cWet' : 'cWarm';
  const p = Math.round(r.vsAverage * 100);
  return [
    [t(grade), cause && t(cause), p ? t(p > 0 ? 'more' : 'less', { n: Math.abs(p) }) : t('same')].filter(Boolean).join(' '),
    t(Math.abs(state.lat) < 20 ? 'allYear' : 'summer', { t: num(r.temp, 1), r: num(r.rain), t0: num(tree.norm.temp, 1), r0: num(tree.norm.rain) }),
  ];
}

function pick(i, repaint = true) {
  i = Math.max(-1, Math.min(tree.rings.length - 1, i));
  const changed = i !== picked;
  picked = i;
  const e = extremes(), shown = tree.rings[i] || (e ? e.min : tree.rings.at(-1)), [a, b] = describe(shown);
  const el = $('ring'); el.replaceChildren();
  const s = document.createElement('strong'); s.textContent = label(shown); el.append(s);
  for (const [txt, cls] of [[a, ''], [b, 'num']]) if (txt) { const p = document.createElement('p'); p.textContent = txt.replace(/(\d) (?=%|mm|°C)/g, '$1\u00a0'); p.className = cls; el.append(p); }
  const c = $('core');
  c.setAttribute('aria-label', t('readH')); c.setAttribute('aria-valuemin', tree.rings[0].year); c.setAttribute('aria-valuemax', tree.rings.at(-1).year);
  c.setAttribute('aria-valuenow', shown.year); c.setAttribute('aria-valuetext', `${label(shown)}. ${a}`);
  if (changed && repaint) { cancelAnimationFrame(anim); anim = requestAnimationFrame(() => paint()); paintCore(); }
}
const ringAt = q => q < 0 ? -1 : tree.rings.findIndex(r => q >= r.r0 && q < r.r1);

// ---------- everything on the page that depends on the tree or the language ----------

function show(animate) {
  if (!tree) return;
  picked = -1; reload(); pick(-1, false);
  const o = { n: tree.rings.length, d: niceDate(state.date), p: state.place };
  $('print').setAttribute('aria-label', t('canvas', o));
  $('coreA').textContent = `${state.date.slice(0, 4)}, ${t('from')}`; $('coreB').textContent = `${toISO(tree.end - 1).slice(0, 4)}, ${t('now')}`;
  paintCore();
  animate ? animateGrowth() : (cancelAnimationFrame(anim), paint());
}

function translate() {
  document.documentElement.lang = lang; document.title = t('title');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-ph]')) el.placeholder = t(el.dataset.ph);
  for (const el of document.querySelectorAll('[data-alt]')) el.alt = t(el.dataset.alt);
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  drawMarkRows();
}

function say(key, o, bad = false) { const s = $('status'); s.textContent = key ? t(key, o) : ''; s.classList.toggle('bad', bad); }

// ---------- finding and fetching ----------

const yesterday = () => toISO(Math.floor(Date.now() / 86400000) - 1);

async function getJSON(url, ms) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

async function findPlace(q) {
  const list = await getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=${lang}&q=${encodeURIComponent(q)}`, 12000);
  const out = [];
  for (const h of list) {
    const lat = +h.lat, lon = +h.lon;
    if (out.some(o => Math.hypot(o.lat - lat, o.lon - lon) < 0.6)) continue;  // same town twice
    out.push({ short: h.name || h.display_name.split(',')[0], full: h.display_name, lat, lon });
  }
  return out;
}

function choose(list) {
  return new Promise(done => {
    const el = $('choices'); el.replaceChildren(); el.hidden = false;
    const p = document.createElement('p'); p.textContent = t('which'); el.append(p);
    for (const c of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = c.full; b.onclick = () => { el.hidden = true; done(c); }; el.append(b); }
    el.querySelector('button').focus();
  });
}

async function loadWeather(mine) {
  const key = `${state.lat.toFixed(2)},${state.lon.toFixed(2)}`;
  if (weather && weatherKey === key) return true;
  say('growing', { n: new Date().getFullYear() - 1980 });
  const w = parsePower(await getJSON(powerURL(state.lat, state.lon, yesterday()), 60000));
  if (mine !== job) return false;
  weather = w; weatherKey = key;
  return true;
}

async function plant(next, { animate = true, remember = true } = {}) {
  const mine = ++job, before = { ...state }, go = $('form').querySelector('.go');
  const fail = key => { Object.assign(state, before); say(key, {}, true); };
  if (next.date < FIRST_DAY) return fail('early');
  if (next.date > yesterday()) return fail('future');
  $('choices').hidden = true; go.disabled = true;
  try {
    if (next.lat === undefined) {
      say('finding');
      let list;
      try { list = await findPlace(next.place); } catch { return fail('placeOffline'); }
      if (mine !== job) return;
      if (!list.length) return fail('noplace');
      say(''); go.disabled = false;
      const c = list.length > 1 ? await choose(list) : list[0];
      if (mine !== job) return;
      go.disabled = true;
      Object.assign(next, { place: c.short, lat: c.lat, lon: c.lon });
    }
    Object.assign(state, next);
    try { if (!await loadWeather(mine)) return; } catch { return mine === job && fail('offline'); }
    const grown = growTree(weather, state.date);
    if (grown.error) return fail(grown.error);
    tree = grown; say(''); $('place').value = state.place;
    if (state.example) say('exampleNote');
    if (remember) writeHash();
    show(animate);
  } finally { if (mine === job) go.disabled = false; }
}

// ---------- the link holds the whole tree ----------

function writeHash() {
  const p = new URLSearchParams({ p: state.place, at: `${state.lat.toFixed(2)},${state.lon.toFixed(2)}`, d: state.date });
  if (state.name) p.set('n', state.name);
  if (state.ink !== 'soot') p.set('i', state.ink);
  for (const m of state.marks) if (m.year) p.append('m', `${m.year} ${m.what}`.trim());
  history.replaceState(null, '', '#' + p);
}

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1)), at = (p.get('at') || '').split(',').map(Number), d = p.get('d') || '';
  if (at.length !== 2 || !at.every(Number.isFinite) || Math.abs(at[0]) > 90 || Math.abs(at[1]) > 180 || !/^\d{4}-\d\d-\d\d$/.test(d) || isNaN(Date.parse(d))) return null;
  return {
    place: (p.get('p') || at.join(', ')).slice(0, 80), lat: at[0], lon: at[1], date: d, name: (p.get('n') || '').slice(0, 48), example: false,
    ink: Object.hasOwn(INKS, p.get('i')) ? p.get('i') : 'soot',
    marks: p.getAll('m').slice(0, 6).map(s => ({ year: parseInt(s, 10) || 0, what: s.replace(/^\d+\s*/, '').slice(0, 48) })),
  };
}

// ---------- important years ----------

function marksChanged() {
  if (!tree) return;
  state.example = false; reload(); paint(); paintCore(); writeHash();
}
function drawMarkRows() {
  const el = $('marks'); el.replaceChildren();
  state.marks.forEach((m, i) => {
    const row = document.createElement('div'); row.className = 'mark';
    const y = document.createElement('input'), w = document.createElement('input'), x = document.createElement('button');
    y.type = 'text'; y.inputMode = 'numeric'; y.maxLength = 4; y.value = m.year || ''; y.placeholder = y.ariaLabel = t('year');
    w.type = 'text'; w.maxLength = 48; w.value = m.what; w.placeholder = w.ariaLabel = t('what');
    x.type = 'button'; x.textContent = '×'; x.ariaLabel = t('remove');
    y.oninput = () => { m.year = parseInt(y.value, 10) || 0; if (!y.value || y.value.length === 4) marksChanged(); };
    w.oninput = () => { m.what = w.value.trim(); marksChanged(); };
    x.onclick = () => { state.marks.splice(i, 1); drawMarkRows(); marksChanged(); };
    row.append(y, w, x); el.append(row);
  });
  $('addMark').hidden = state.marks.length >= 6;
}

// ---------- wiring ----------

const fillForm = () => { $('place').value = state.place; $('date').value = state.date; $('name').value = state.name; document.querySelector(`[name=ink][value=${state.ink}]`).checked = true; drawMarkRows(); };

$('form').onsubmit = e => {
  e.preventDefault();
  const place = $('place').value.trim(), next = { place, date: $('date').value, name: $('name').value.trim(), example: false };
  if (!place) return;
  if (tree && place === state.place) Object.assign(next, { lat: state.lat, lon: state.lon });
  else next.lat = next.lon = undefined;
  plant(next).then(() => {
    if (tree && state.date === next.date && !$('status').classList.contains('bad') && innerWidth < 900) $('print').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });
};
$('name').oninput = () => { if (!tree) return; state.name = $('name').value.trim(); cancelAnimationFrame(anim); paint(); if (!state.example) writeHash(); };
$('addMark').onclick = () => { state.marks.push({ year: 0, what: '' }); drawMarkRows(); $('marks').lastChild.firstChild.focus(); };
for (const r of document.querySelectorAll('[name=ink]')) r.onchange = () => { state.ink = r.value; if (tree) { cancelAnimationFrame(anim); paint(); paintCore(); if (!state.example) writeHash(); } };
for (const b of document.querySelectorAll('[data-lang]')) b.onclick = () => { lang = b.dataset.lang; try { localStorage.setItem('lang', lang); } catch {} translate(); show(false); say(state.example ? 'exampleNote' : ''); };

$('print').onpointermove = $('print').onpointerdown = e => {
  if (!tree || !box) return;
  const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  pick(ringAt(at((x - box.x) / box.w, (y - box.y) / box.h)));
};
$('print').onpointerleave = e => tree && e.pointerType !== 'touch' && pick(-1);
const coreMove = e => { const r = e.currentTarget.getBoundingClientRect(); if (tree) pick(ringAt(Math.min(0.9999, Math.max(0, (e.clientX - r.left) / r.width)))); };
$('core').onpointermove = $('core').onpointerdown = coreMove;
$('core').onpointerleave = e => tree && e.pointerType !== 'touch' && document.activeElement !== $('core') && pick(-1);
$('core').onblur = () => tree && pick(-1);
$('core').onkeydown = e => {
  if (!tree) return;
  const last = tree.rings.length - 1, to = { ArrowRight: picked + 1, ArrowUp: picked + 1, ArrowLeft: Math.max(0, picked - 1), ArrowDown: Math.max(0, picked - 1), Home: 0, End: last }[e.key];
  if (to !== undefined) { e.preventDefault(); pick(Math.min(last, to)); }
};

$('save').onclick = async () => {
  if (!tree) return;
  say('printing'); $('takeNote').textContent = t('printing');
  await new Promise(r => setTimeout(r, 40));
  const c = document.createElement('canvas'); c.width = 3940; c.height = Math.round(3940 * SHEET.h / SHEET.w);   // 200 dpi at 50 × 70 cm
  drawSheet(c.getContext('2d'), c.width, printer, sheetText(), { ink: state.ink, years: tree.years });
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `treerings-${(state.name || state.place).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'tree'}.png`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  say('saved'); $('takeNote').textContent = t('takeNote');
};
$('share').onclick = async () => { writeHash(); try { await navigator.clipboard.writeText(location.href); say('copied'); } catch { say('copyFail'); } $('takeNote').textContent = $('status').textContent; setTimeout(() => { $('takeNote').textContent = t('takeNote'); }, 4000); };

if (SUPPORT_URL) { $('supportLink').href = SUPPORT_URL; $('support').hidden = false; }
addEventListener('hashchange', () => { const h = readHash(); if (h) { plant(h).then(fillForm); } });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (tree) { cancelAnimationFrame(anim); paint(); paintCore(); } }, 120); });

// ---------- first tree ----------

async function start() {
  translate(); $('date').max = yesterday();
  try { printer = new Printer(); } catch (e) { console.error(e); return say('webgl', {}, true); }
  const shared = readHash();
  if (shared) { Object.assign(state, { ink: shared.ink, marks: shared.marks }); $('place').value = shared.place; $('date').value = shared.date; $('name').value = shared.name; await plant(shared); fillForm(); return; }
  const s = await getJSON('sample.json', 20000), a = new Int16Array(Uint8Array.from(atob(s.data), c => c.charCodeAt(0)).buffer);
  const v = x => x === -9990 ? NaN : x / 10, n = a.length / 2;
  if (job) return;                       // the visitor was faster than the example
  weather = { lat: s.lat, lon: s.lon, start: s.start, temp: Array.from({ length: n }, (_, i) => v(a[2 * i])), rain: Array.from({ length: n }, (_, i) => v(a[2 * i + 1])) };
  weatherKey = `${s.lat.toFixed(2)},${s.lon.toFixed(2)}`;
  Object.assign(state, { place: s.place, lat: s.lat, lon: s.lon, date: '1984-04-17', example: true });
  await plant({ ...state }, { remember: false }); fillForm();
}
start();
