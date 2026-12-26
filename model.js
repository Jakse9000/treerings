// Weather in, tree rings out. No DOM, no network: runs in the browser and in Node.
//
// The growth rule is the idea behind the Vaganov-Shashkin tree-ring models used in
// dendroclimatology: on any day a tree grows as fast as its scarcest resource allows,
//     growth = daylight * min(warmth, soil moisture)
// Soil moisture is a daily water budget: rain and snowmelt in, evaporation out.

export const FIRST_DAY = '1981-01-01';
const DAY = 86400000;

export const toDay = iso => Math.round(Date.parse(iso + 'T00:00:00Z') / DAY);
export const toISO = day => new Date(day * DAY).toISOString().slice(0, 10);

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ramp = (x, lo, hi) => clamp((x - lo) / (hi - lo), 0, 1);

const T_MIN = 5, T_OPT = 17;       // °C: growth starts / is no longer held back
// Soil water, with textbook values (FAO-56) rather than values tuned to look good:
const SOIL_MM = 150;               // water a metre of ordinary soil can offer roots
const STRESS = 0.5;                // growth suffers once half of it is gone
const MELT = 3;                    // mm of snow melting per day per °C above zero

function daylight(lat, doy) {
  const phi = clamp(lat, -89, 89) * Math.PI / 180;
  const dec = -0.4093 * Math.cos(2 * Math.PI * (doy + 10) / 365.25);
  const c = clamp(-Math.tan(phi) * Math.tan(dec), -1, 1);
  return Math.acos(c) / Math.PI;   // fraction of the day with sun, 0..1
}

// The growing year follows the season: January-December north of the equator,
// July-June south of it (labelled by the year it ends in).
export function ringYear(day, lat) {
  const d = new Date(day * DAY);
  const y = d.getUTCFullYear();
  return lat < 0 && d.getUTCMonth() >= 6 ? y + 1 : y;
}
const ringStart = (year, lat) => lat < 0 ? toDay(`${year - 1}-07-01`) : toDay(`${year}-01-01`);

// Water a day could evaporate, in mm (Hamon 1961): warmth and day length.
function thirstOfAir(t, light) {
  if (t <= 0) return 0;
  const es = 6.108 * Math.exp(17.27 * t / (t + 237.3));       // hPa
  return 0.1651 * (light * 2) * 216.7 * es / (t + 273.3);
}

// How well watered the roots are each day: 0 = parched, 1 = as much as they want.
function soilWater(T, P, light, n) {
  const out = new Float32Array(n);
  let w = SOIL_MM / 2, snow = 0;
  const day = i => {
    let water = 0;
    if (T[i] < 0) snow += P[i]; else { water = P[i]; const m = Math.min(snow, MELT * T[i]); snow -= m; water += m; }
    w = Math.min(SOIL_MM, w + water);
    const supply = clamp(w / SOIL_MM / STRESS, 0, 1);
    w = Math.max(0, w - thirstOfAir(T[i], light[i]) * supply);
    return supply;
  };
  for (let k = 0; k < 3; k++) for (let i = 0; i < Math.min(365, n); i++) day(i); // settle first
  for (let i = 0; i < n; i++) out[i] = day(i);
  return out;
}

// weather: { lat, start (day number), temp: number[], rain: number[] }  NaN = missing
export function growTree(weather, plantedISO) {
  const { lat, start, temp, rain } = weather;
  let n = temp.length;
  while (n && !(Number.isFinite(temp[n - 1]) && Number.isFinite(rain[n - 1]))) n--;
  if (n < 30) return { error: 'nodata' };

  const T = fill(temp, n), P = Float32Array.from({ length: n }, (_, i) => rain[i] > 0 ? rain[i] : 0);
  const planted = Math.max(toDay(plantedISO), start);
  const end = start + n;                           // exclusive
  if (planted >= end) return { error: 'future' };

  const light = Float32Array.from({ length: n }, (_, i) => {
    const d = new Date((start + i) * DAY);
    return daylight(lat, (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY + 1);
  });
  const M = soilWater(T, P, light, n);

  const g = new Float32Array(n), dry = new Float32Array(n), cold = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const gT = ramp(T[i], T_MIN, T_OPT), gM = M[i];
    g[i] = light[i] * Math.min(gT, gM);
    dry[i] = light[i] * Math.max(0, gT - gM);         // growth lost to thirst
    cold[i] = light[i] * Math.max(0, gM - gT);        // growth lost to cold
    peak = Math.max(peak, g[i]);
  }

  // Whole years on record at this place: the yardstick each ring is measured against.
  const firstY = ringYear(start, lat), lastY = ringYear(end - 1, lat);
  const all = [];
  for (let y = firstY; y <= lastY; y++) {
    const a = ringStart(y, lat), b = ringStart(y + 1, lat);
    if (a >= start && b <= end) all.push(sumUp(a, b));
  }
  function sumUp(a, b) {
    let G = 0, D = 0, C = 0, tSum = 0, tN = 0, pSum = 0;
    for (let d = a; d < b; d++) {
      const i = d - start; G += g[i]; D += dry[i]; C += cold[i];
      const m = new Date(d * DAY).getUTCMonth();
      const summer = Math.abs(lat) < 20 || (lat < 0 ? (m === 11 || m <= 1) : (m >= 5 && m <= 7));
      if (summer) { tSum += T[i]; pSum += P[i]; tN++; }
    }
    return { G, D, C, temp: tN ? tSum / tN : NaN, rain: tN ? pSum : NaN };
  }
  const mean = k => all.reduce((s, r) => s + r[k], 0) / all.length;
  const norm = { G: mean('G'), D: mean('D'), C: mean('C'), temp: mean('temp'), rain: mean('rain') };
  const mmPerYear = P.reduce((a, b) => a + b, 0) / n * 365.25, tMean = T.reduce((a, b) => a + b, 0) / n;
  if (mmPerYear < 110 && tMean > 5) return { error: 'toodry' };   // desert: no trees without groundwater
  if (norm.G < 4) return { error: tMean < 5 ? 'toocold' : 'toodry' };
  const sd = Math.sqrt(all.reduce((s, r) => s + (r.G - norm.G) ** 2, 0) / all.length) || 1;

  const rings = [];
  // A young tree has few rings and much room, so there single cold or dry spells show as fine lines.
  const detail = clamp((5 - (lastY - ringYear(planted, lat) + 1)) / 3, 0, 1);
  for (let y = ringYear(planted, lat); y <= lastY; y++) {
    const a = Math.max(ringStart(y, lat), planted), b = Math.min(ringStart(y + 1, lat), end);
    const s = sumUp(a, b);
    const whole = a === ringStart(y, lat) && b === ringStart(y + 1, lat);
    const z = whole ? clamp((s.G - norm.G) / sd, -2.3, 2.3) : 0;
    const age = rings.length;
    const young = 0.8 + 0.55 * Math.exp(-age / 9); // saplings lay down wider rings
    // Year-to-year differences are stretched to one scale for every place on Earth,
    // otherwise mild climates would look like a ruled page.
    let width = young * Math.exp(0.44 * z);
    if (!whole) width = young * clamp(s.G / norm.G, 0.04, 1.3);
    rings.push({
      year: y, from: a, to: b, whole, width, vsAverage: s.G / norm.G - 1, z,
      temp: s.temp, rain: s.rain,
      thirst: (s.D - norm.D) / norm.G, chill: (s.C - norm.C) / norm.G,
      profile: profile(a - start, b - start, whole || b < end),
      growing: b === end && end < ringStart(y + 1, lat),
    });
  }
  const total = rings.reduce((s, r) => s + r.width, 0);
  let r0 = 0;
  for (const r of rings) { r.r0 = r0 / total; r0 += r.width; r.r1 = r0 / total; }
  return { rings, norm, lat, planted, end, years: (end - planted) / 365.25 };

  // How dark the wood is from the inner to the outer edge of one ring. Position is
  // measured in growth, not in days, as in real wood: winter takes up no room at all.
  function profile(i0, i1, finished) {
    const N = 64, out = new Float32Array(N), cnt = new Float32Array(N);
    let G = 0; for (let i = i0; i < i1; i++) G += g[i];
    if (G <= 0) return out.fill(0.9);
    let c = 0;
    for (let i = i0; i < i1; i++) {
      const f0 = c / G; c += g[i]; const f1 = c / G;
      const slow = 1 - g[i] / peak, thirsty = clamp(dry[i] * 2.6, 0, 1);
      let v = 0.38 * slow + 0.72 * thirsty;
      if (detail) {
        let near = 0, m = 0;
        for (let k = Math.max(i0, i - 10); k < Math.min(i1, i + 11); k++) { near += g[k]; m++; }
        v += detail * 0.9 * ramp(1 - g[i] / (near / m + 1e-6), 0.04, 0.35);
      }
      for (let k = Math.floor(f0 * N); k <= Math.min(N - 1, Math.floor(f1 * N)); k++) { out[k] += v; cnt[k]++; }
    }
    for (let k = 0; k < N; k++) {
      const f = (k + 0.5) / N;
      const late = finished ? ramp(f, 0.58, 0.93) ** 1.6 : 0;
      out[k] = clamp((cnt[k] ? out[k] / cnt[k] : 0.4) * 0.8 + late, 0, 1);
    }
    return out;
  }
}

function fill(src, n) {
  const out = new Float32Array(n);
  let last = src.find(Number.isFinite);
  for (let i = 0; i < n; i++) { if (Number.isFinite(src[i])) last = src[i]; out[i] = last; }
  return out;
}

export function parsePower(json) {
  const p = json.properties.parameter, keys = Object.keys(p.T2M);
  const val = v => v === undefined || v <= -900 ? NaN : v;
  const k0 = keys[0];
  return {
    lat: json.geometry.coordinates[1], lon: json.geometry.coordinates[0],
    start: toDay(`${k0.slice(0, 4)}-${k0.slice(4, 6)}-${k0.slice(6)}`),
    temp: keys.map(k => val(p.T2M[k])), rain: keys.map(k => val(p.PRECTOTCORR[k])),
  };
}

export const powerURL = (lat, lon, endISO) =>
  'https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR&community=AG&format=JSON' +
  `&latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&start=19810101&end=${endISO.replaceAll('-', '')}`;
