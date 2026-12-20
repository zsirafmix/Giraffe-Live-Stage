(() => {
 const RB_MIRRORS = [
  'https://de1.api.radio-browser.info/json',
  'https://de2.api.radio-browser.info/json',
  'https://fi1.api.radio-browser.info/json'
 ];
 const TP_BASE = 'https://api.tuneping.com/v1';
 const CACHE_TTL_COUNTRIES = 24 * 3600 * 1000;
 const CACHE_TTL_STATIONS = 6 * 3600 * 1000;

 const DEFAULT_COUNTRIES = [
  { code: 'HU', name: 'Magyarország (HU)' },
  { code: 'ALL', name: '🌍 Összes ország' },
  { code: 'DE', name: 'Németország (DE)' },
  { code: 'GB', name: 'Egyesült Királyság (GB)' },
  { code: 'US', name: 'Egyesült Államok (US)' },
  { code: 'AT', name: 'Ausztria (AT)' },
  { code: 'RO', name: 'Románia (RO)' },
  { code: 'SK', name: 'Szlovákia (SK)' },
  { code: 'CZ', name: 'Csehország (CZ)' },
  { code: 'PL', name: 'Lengyelország (PL)' },
  { code: 'FR', name: 'Franciaország (FR)' },
  { code: 'IT', name: 'Olaszország (IT)' },
  { code: 'ES', name: 'Spanyolország (ES)' },
  { code: 'NL', name: 'Hollandia (NL)' },
  { code: 'CH', name: 'Svájc (CH)' },
  { code: 'SE', name: 'Svédország (SE)' },
  { code: 'JP', name: 'Japán (JP)' },
  { code: 'BR', name: 'Brazília (BR)' },
  { code: 'CA', name: 'Kanada (CA)' },
  { code: 'AU', name: 'Ausztrália (AU)' }
 ];

 const countryStations = {};
 const uuidCache = {};

 function normKey(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
 }

 function sanitizeLogo(url) {
  const u = String(url || '').trim();
  if (!/^https?:\/\//i.test(u)) return '';
  if (typeof location !== 'undefined' && location.protocol === 'https:' && /^http:\/\//i.test(u)) {
   return u.replace(/^http:\/\//i, 'https://');
  }
  return u;
 }

 function classifyRock(tags) {
  const t = String(tags || '').toLowerCase();
  if (/\b(rock|metal|punk|grunge|hardcore|stoner)\b/.test(t)) return 2;
  if (/\b(alternative|indie|blues|pop rock)\b/.test(t)) return 1;
  return 0;
 }

 function readCache(key, ttl) {
  try {
   const raw = localStorage.getItem(key);
   if (!raw) return null;
   const parsed = JSON.parse(raw);
   if (!parsed || !parsed.ts || (Date.now() - parsed.ts > ttl)) return null;
   return parsed.data;
  } catch (e) {
   return null;
  }
 }

 function writeCache(key, data) {
  try {
   localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch (e) {}
 }

 async function fetchRbJson(path, timeoutMs = 7000) {
  for (const base of RB_MIRRORS) {
   const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
   const timer = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (e) {} }, timeoutMs);
   try {
    const resp = await fetch(base + path, {
     headers: { Accept: 'application/json' },
     signal: ctrl ? ctrl.signal : undefined
    });
    clearTimeout(timer);
    if (resp.ok) return await resp.json();
   } catch (e) {
    clearTimeout(timer);
   }
  }
  return null;
 }

 function mapRbStation(item) {
  if (!item || !item.name) return null;
  const u = [];
  const u1 = String(item.url_resolved || '').trim();
  const u2 = String(item.url || '').trim();
  if (/^https?:\/\//i.test(u1)) u.push(u1);
  if (/^https?:\/\//i.test(u2) && !u.includes(u2)) u.push(u2);
  if (!u.length) return null;
  const tags = String(item.tags || '').trim();
  return {
   n: String(item.name).trim(),
   u,
   r: classifyRock(tags),
   t: tags,
   cc: String(item.countrycode || '').toUpperCase(),
   l: sanitizeLogo(item.favicon),
   uuid: String(item.stationuuid || '')
  };
 }

 async function fetchCountries() {
  const cached = readCache('gls_rb_countries_v1', CACHE_TTL_COUNTRIES);
  if (Array.isArray(cached) && cached.length) return cached;
  const raw = await fetchRbJson('/countries?order=stationcount&reverse=true&hidebroken=true');
  if (!Array.isArray(raw)) return DEFAULT_COUNTRIES;
  const seen = new Set(['HU', 'ALL']);
  const out = [
   { code: 'HU', name: 'Magyarország (HU)' },
   { code: 'ALL', name: '🌍 Összes ország' }
  ];
  for (const c of raw) {
   const code = String(c.iso_3166_1 || '').toUpperCase();
   const count = Number(c.stationcount || 0);
   if (!code || code.length !== 2 || count < 5 || seen.has(code)) continue;
   seen.add(code);
   out.push({ code, name: `${c.name} (${code}) · ${count}` });
  }
  writeCache('gls_rb_countries_v1', out);
  return out;
 }

 async function fetchCountryStations(cc) {
  const code = String(cc || 'HU').toUpperCase();
  if (countryStations[code]) return countryStations[code];
  const cached = readCache('gls_rb_st_' + code, CACHE_TTL_STATIONS);
  if (Array.isArray(cached) && cached.length) {
   countryStations[code] = cached;
   return cached;
  }
  const path = code === 'ALL'
   ? '/stations/topvote/200?hidebroken=true'
   : `/stations/bycountrycodeexact/${encodeURIComponent(code)}?hidebroken=true&order=votes&reverse=true&limit=200`;
  const raw = await fetchRbJson(path);
  if (!Array.isArray(raw)) return [];
  const mapped = raw.map(mapRbStation).filter(Boolean);
  countryStations[code] = mapped;
  writeCache('gls_rb_st_' + code, mapped);
  return mapped;
 }

 async function searchGlobalStations(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return [];
  const raw = await fetchRbJson(`/stations/search?name=${encodeURIComponent(q)}&hidebroken=true&order=votes&reverse=true&limit=80`);
  if (!Array.isArray(raw)) return [];
  return raw.map(mapRbStation).filter(Boolean);
 }

 async function enrichStationsInPlace(list, cc = 'HU') {
  if (!Array.isArray(list) || !list.length) return false;
  const remote = await fetchCountryStations(cc);
  if (!remote.length) return false;
  const byUrl = new Map();
  const byName = new Map();
  for (const r of remote) {
   for (const u of r.u) byUrl.set(u.replace(/\/+$/, '').toLowerCase(), r);
   byName.set(normKey(r.n), r);
  }
  let updated = false;
  for (const s of list) {
   if (!s.cc) s.cc = cc;
   if (s.l && s.uuid) continue;
   let hit = null;
   for (const u of (s.u || [])) {
    hit = byUrl.get(u.replace(/\/+$/, '').toLowerCase());
    if (hit) break;
   }
   if (!hit) hit = byName.get(normKey(s.n));
   if (hit) {
    if (!s.l && hit.l) { s.l = hit.l; updated = true; }
    if (!s.uuid && hit.uuid) { s.uuid = hit.uuid; updated = true; }
   }
  }
  return updated;
 }

 async function resolveTunepingUuid(station) {
  if (!station) return '';
  if (station.uuid) return station.uuid;
  const key = normKey(station.n);
  if (uuidCache[key]) return uuidCache[key];
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (e) {} }, 5000);
  try {
   const cc = station.cc ? `&country=${encodeURIComponent(station.cc)}` : '';
   const resp = await fetch(`${TP_BASE}/stations?q=${encodeURIComponent(station.n)}&has_now_playing=true&limit=5${cc}`, {
    headers: { Accept: 'application/json' },
    signal: ctrl ? ctrl.signal : undefined
   });
   clearTimeout(timer);
   if (!resp.ok) return '';
   const json = await resp.json();
   const rows = Array.isArray(json && json.data) ? json.data : [];
   const urls = new Set((station.u || []).map(u => u.replace(/\/+$/, '').toLowerCase()));
   let match = rows.find(r => r.stream_url && urls.has(String(r.stream_url).replace(/\/+$/, '').toLowerCase()));
   if (!match) match = rows.find(r => normKey(r.name) === key) || rows[0];
   if (match && match.id) {
    station.uuid = match.id;
    uuidCache[key] = match.id;
    return match.id;
   }
  } catch (e) {
   clearTimeout(timer);
  }
  return '';
 }

 async function fetchTunepingNowPlaying(station) {
  if (!station) return '';
  const uuid = await resolveTunepingUuid(station);
  if (!uuid) return '';
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (e) {} }, 5000);
  try {
   const resp = await fetch(`${TP_BASE}/stations/${encodeURIComponent(uuid)}/now-playing`, {
    headers: { Accept: 'application/json' },
    signal: ctrl ? ctrl.signal : undefined
   });
   clearTimeout(timer);
   if (!resp.ok) return '';
   const d = await resp.json();
   if (!d || d.classification === 'empty') return '';
   const artist = String(d.artist || '').trim();
   const title = String(d.title || (d.track && d.track.title) || '').trim();
   if (artist && title && !title.toLowerCase().includes(artist.toLowerCase())) return `${artist} - ${title}`;
   if (title) return title;
   const raw = String(d.raw_title || '').trim();
   return raw;
  } catch (e) {
   clearTimeout(timer);
   return '';
  }
 }

 window.GLS_RADIO = {
  DEFAULT_COUNTRIES,
  fetchCountries,
  fetchCountryStations,
  searchGlobalStations,
  enrichStationsInPlace,
  fetchTunepingNowPlaying,
  sanitizeLogo
 };
})();
