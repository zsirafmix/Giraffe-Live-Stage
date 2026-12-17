(() => {
 const ROLES = {
  lead_vocals: { label: 'Szólóénekes', tier: 'front', group: 'vocal', inst: 'mic' },
  guitar_vocals: { label: 'Gitározó énekes', tier: 'front', group: 'guitar', inst: 'guitar' },
  bass_vocals: { label: 'Basszusgitározó énekes', tier: 'front', group: 'bass', inst: 'bass' },
  lead_guitar: { label: 'Szólógitáros', tier: 'front', group: 'guitar', inst: 'guitar' },
  rhythm_guitar: { label: 'Ritmusgitáros', tier: 'front', group: 'guitar', inst: 'guitar' },
  acoustic_guitar: { label: 'Akusztikus gitáros', tier: 'front', group: 'guitar', inst: 'acoustic' },
  bass: { label: 'Basszusgitáros', tier: 'front', group: 'bass', inst: 'bass' },
  drums: { label: 'Dobos', tier: 'back', group: 'drum', inst: 'drum' },
  percussion: { label: 'Ütőhangszeres', tier: 'back', group: 'drum', inst: 'percussion' },
  keyboards: { label: 'Billentyűs', tier: 'back', group: 'keys', inst: 'keys' },
  piano: { label: 'Zongorista', tier: 'back', group: 'keys', inst: 'piano' },
  synth: { label: 'Szintetizátoros', tier: 'back', group: 'keys', inst: 'synth' },
  keytar: { label: 'Keytaros', tier: 'front', group: 'keys', inst: 'keytar' },
  dj: { label: 'DJ', tier: 'back', group: 'dj', inst: 'dj' },
  violin: { label: 'Hegedűs', tier: 'front', group: 'strings', inst: 'violin' },
  viola: { label: 'Brácsás', tier: 'front', group: 'strings', inst: 'viola' },
  cello: { label: 'Csellós', tier: 'back', group: 'strings', inst: 'cello' },
  upright_bass: { label: 'Nagybőgős', tier: 'front', group: 'bass', inst: 'upright_bass' },
  cimbalom: { label: 'Cimbalmos', tier: 'back', group: 'folk', inst: 'cimbalom' },
  banjo: { label: 'Bendzsós', tier: 'front', group: 'guitar', inst: 'banjo' },
  harmonica: { label: 'Szájharmonikás', tier: 'front', group: 'wind', inst: 'harmonica' },
  sax: { label: 'Szaxofonos', tier: 'front', group: 'wind', inst: 'sax' },
  trumpet: { label: 'Trombitás', tier: 'back', group: 'wind', inst: 'trumpet' },
  trombone: { label: 'Harsonás', tier: 'back', group: 'wind', inst: 'trombone' },
  accordion: { label: 'Harmonikaszólista', tier: 'front', group: 'folk', inst: 'accordion' },
  conductor: { label: 'Karmester', tier: 'front', group: 'vocal', inst: 'conductor' },
  dancer: { label: 'Táncos', tier: 'front', group: 'vocal', inst: 'dancer' },
  mc: { label: 'MC', tier: 'front', group: 'vocal', inst: 'mc' },
  backing_vocals: { label: 'Vokalista', tier: 'back', group: 'vocal', inst: 'mic' }
 };

 let index = new Map();
 let dbStats = { total: 0, hungarian: 0, withMembers: 0, source: 'builtin' };
 let lastPendingLookup = '';

 function normKey(s) {
  return String(s || '')
   .toLowerCase()
   .normalize('NFD')
   .replace(/[\u0300-\u036f]/g, '')
   .replace(/^(the|a|az)\s+/i, '')
   .replace(/[^a-z0-9]+/g, ' ')
   .trim();
 }

 function ingestDb(payload, sourceLabel) {
  if (!payload || !Array.isArray(payload.artists)) return;
  for (const a of payload.artists) {
   if (!a || !a.n) continue;
   const k = normKey(a.n);
   if (k) {
    const prev = index.get(k);
    if (!prev || (a.m && a.m.length >= (prev.m ? prev.m.length : 0))) {
     index.set(k, a);
    }
   }
   if (Array.isArray(a.a)) {
    for (const al of a.a) {
     const ak = normKey(al);
     if (ak && !index.has(ak)) index.set(ak, a);
    }
   }
  }
  dbStats = {
   total: payload.counts ? payload.counts.total : index.size,
   hungarian: payload.counts ? payload.counts.hungarian : 0,
   withMembers: payload.counts ? payload.counts.withMembers : 0,
   source: sourceLabel || 'builtin'
  };
  const info = document.getElementById('bandInfoLine');
  if (info) {
   info.textContent = `Adatbázis: ${dbStats.total} előadó (${dbStats.hungarian} magyar) · forrás: ${dbStats.source}`;
  }
 }

 function initDb() {
  if (typeof BANDS_DB !== 'undefined') ingestDb(BANDS_DB, 'beépített');
  try {
   if (window.Native && window.Native.cachedBands) {
    const raw = window.Native.cachedBands();
    if (raw) ingestDb(JSON.parse(raw), 'GitHub cache');
   }
   if (window.Native && window.Native.cachedLookups) {
    const raw = window.Native.cachedLookups();
    if (raw) {
     const map = JSON.parse(raw);
     for (const k of Object.keys(map)) {
      const a = map[k];
      if (a && a.n) index.set(normKey(a.n), a);
     }
    }
   }
  } catch (e) {}
 }

 window.bandDbLoaded = function (payload) {
  ingestDb(payload, 'GitHub frissítés');
 };
 window.bandDbStatus = function (status) {
  const info = document.getElementById('bandInfoLine');
  if (info) info.textContent += status === 'up-to-date' ? ' (naprakész)' : ' (offline)';
 };
 window.artistResolved = function (key, artistObj) {
  if (!artistObj || !artistObj.n) return;
  index.set(normKey(artistObj.n), artistObj);
  if (key) index.set(normKey(key), artistObj);
  if (typeof window.onArtistDatabaseHit === 'function') {
   window.onArtistDatabaseHit(artistObj);
  }
 };

 function parseTrackInfo(rawTitle, id3Meta) {
  if (id3Meta && (id3Meta.artist || id3Meta.title)) {
   return {
    artist: (id3Meta.artist || '').trim(),
    title: (id3Meta.title || id3Meta.file || '').trim(),
    year: id3Meta.year ? parseInt(id3Meta.year, 10) || null : null
   };
  }
  let s = String(rawTitle || '').trim();
  s = s.replace(/\.(mp3|flac|ogg|wav|m4a|aac|opus)$/i, '');
  s = s.replace(/^(now playing|most szól|playing)\s*:\s*/i, '');
  s = s.replace(/\s*\[(official|hd|hq|live|lyrics?|audio|\d+kbps).*?\]\s*/gi, ' ').trim();

  let year = null;
  const ym = s.match(/\b(19[5-9]\d|20[0-2]\d)\b/);
  if (ym) year = parseInt(ym[1], 10);

  // Common ICY formats: "Artist - Title", "Artist – Title", "Artist: Title"
  const sep = s.match(/^(.+?)\s+[–—-]\s+(.+)$/) || s.match(/^(.+?):\s+(.+)$/);
  if (sep) {
   let a = sep[1].trim();
   let t = sep[2].trim();
   // Clean featured artists for band lookup while keeping raw title
   const feat = a.replace(/\s*\((?:feat\.?|ft\.?|featuring|with)[^)]*\)/ig, '').split(/\s+(?:feat\.?|ft\.?|featuring|vs\.?|x|&|and)\s+/i)[0].trim();
   return { artist: feat || a, rawArtist: a, title: t, year };
  }
  return { artist: '', title: s, year };
 }

 function findArtist(artistName) {
  const k = normKey(artistName);
  if (!k) return null;
  if (index.has(k)) return index.get(k);
  // Try stripping feat/and suffixes and punctuation variants
  const cleaned = String(artistName || '').replace(/\s*\((?:feat\.?|ft\.?|featuring|with)[^)]*\)/ig, '').split(/\s+(?:feat\.?|ft\.?|featuring|vs\.?|with)\s+/i)[0];
  const base = normKey(cleaned);
  if (base && index.has(base)) return index.get(base);
  const compact = base.replace(/\s+/g, '');
  for (const [ik, v] of index.entries()) {
   if (ik.replace(/\s+/g, '') === compact) return v;
  }
  return null;
 }

 function inferRoleFromGenres(genres, kind) {
  const txt = (genres || []).join(' ').toLowerCase();
  if (/dj|electronic|house|techno|trance|dubstep|drum.?n.?bass|edm/.test(txt)) {
   return kind === 'person' ? ['dj'] : ['dj', 'synth', 'lead_vocals'];
  }
  if (/folk|népzene|polka|world|balkán/.test(txt)) {
   return ['lead_vocals', 'violin', 'accordion', 'acoustic_guitar', 'bass', 'drums'];
  }
  if (/jazz|swing|big band|ska|funk|soul/.test(txt)) {
   return ['lead_vocals', 'sax', 'trumpet', 'piano', 'bass', 'drums'];
  }
  if (/symphonic|orchestral|classical|prog/.test(txt)) {
   return ['lead_vocals', 'lead_guitar', 'keyboards', 'synth', 'violin', 'cello', 'bass', 'drums'];
  }
  if (/punk|grunge|hardcore/.test(txt)) {
   return ['guitar_vocals', 'bass', 'drums'];
  }
  if (/heavy metal|power metal|thrash|iron/.test(txt)) {
   return ['lead_vocals', 'lead_guitar', 'rhythm_guitar', 'bass', 'drums'];
  }
  if (/metal|hard rock|rock|alternative/.test(txt)) {
   return ['lead_vocals', 'lead_guitar', 'rhythm_guitar', 'bass', 'drums'];
  }
  if (kind === 'person') return ['guitar_vocals'];
  return ['lead_vocals', 'lead_guitar', 'bass', 'drums'];
 }

 function mapMemberRoles(m) {
  if (Array.isArray(m.r) && m.r.length) return m.r.filter(r => ROLES[r]);
  const text = (m.i || []).join(' ').toLowerCase();
  const nonBass = text.replace(/\b(?:bass guitar|electric bass|double bass|upright bass|bass drum)\b/g, '');
  const out = [];
  if (/vocal|singer|rapper|mc/.test(text) && /guitar/.test(nonBass)) out.push('guitar_vocals');
  else if (/vocal|singer/.test(text) && /bass/.test(text)) out.push('bass_vocals');
  else if (/rapper|\bmc\b/.test(text)) out.push('mc');
  else if (/lead vocal|vocal|singer/.test(text)) out.push('lead_vocals');
  if (/banjo/.test(text)) out.push('banjo');
  if (/harmonica/.test(text)) out.push('harmonica');
  if (/cimbalom/.test(text)) out.push('cimbalom');
  if (/viola/.test(text)) out.push('viola');
  if (/conductor/.test(text)) out.push('conductor');
  if (/double bass|upright bass/.test(text)) out.push('upright_bass');
  if (/acoustic/.test(nonBass)) out.push('acoustic_guitar');
  if (/rhythm/.test(nonBass)) out.push('rhythm_guitar');
  if (/guitar/.test(nonBass)) out.push('lead_guitar');
  if (/bass/.test(text) && !/drum|double bass|upright bass/.test(text)) out.push('bass');
  if (/drum|membranophone/.test(text)) out.push('drums');
  if (/percussion|conga|bongo/.test(text)) out.push('percussion');
  if (/piano/.test(text)) out.push('piano');
  if (/synth/.test(text)) out.push('synth');
  if (/keyboard|organ/.test(text)) out.push('keyboards');
  if (/dj|turntable/.test(text)) out.push('dj');
  if (/violin|fiddle/.test(text)) out.push('violin');
  if (/cello/.test(text)) out.push('cello');
  if (/sax/.test(text)) out.push('sax');
  if (/trumpet/.test(text)) out.push('trumpet');
  if (/trombone/.test(text)) out.push('trombone');
  if (/accordion/.test(text)) out.push('accordion');
  return out.length ? out : ['lead_guitar'];
 }

 function pickEraLineup(artist, songYear, eraAccurate) {
  const members = Array.isArray(artist.m) ? artist.m : [];
  if (!members.length) return [];

  let chosen = [];
  const targetYear = (eraAccurate && songYear) ? songYear : (artist.y && artist.y[1] ? artist.y[1] : null);
  if (targetYear) {
   chosen = members.filter(m => {
    const start = m.b || 1900;
    const end = m.e || 2099;
    return start <= targetYear && end >= targetYear;
   });
  }
  if (!chosen.length) {
   // Default to current/latest lineup (members with e == null)
   chosen = members.filter(m => m.e == null);
   // If current active count is tiny (e.g. disbanded or deceased classic bands like Omega),
   // pick the richest later-era overlap year
   if (chosen.length < 3 && members.length >= 3) {
    let bestYear = null, bestSet = chosen;
    const years = Array.from(new Set(members.map(m => m.b).filter(Boolean))).sort((a, b) => b - a);
    for (const y of years) {
     const atY = members.filter(m => (m.b || 1900) <= y && (m.e || 2099) >= y);
     const uniq = new Set(atY.map(m => m.n)).size;
     const bestUniq = new Set(bestSet.map(m => m.n)).size;
     if (uniq > bestUniq && uniq <= 10) {
      bestSet = atY;
      bestYear = y;
     }
    }
    chosen = bestSet;
   }
  }
  if (!chosen.length) chosen = members.slice(0, 6);

  // Merge duplicate entries for the same musician in the same era (e.g. vocals + bass)
  const byPerson = new Map();
  for (const m of chosen) {
   const key = m.n;
   const roles = mapMemberRoles(m);
   if (!byPerson.has(key)) {
    byPerson.set(key, { name: m.n, roles: roles.slice(), instruments: (m.i || []).slice() });
   } else {
    const cur = byPerson.get(key);
    for (const r of roles) if (!cur.roles.includes(r)) cur.roles.push(r);
   }
  }
  const list = Array.from(byPerson.values()).slice(0, 12);

  // Consolidate vocal+instrument roles if a member has both
  for (const p of list) {
   const hasVoc = p.roles.includes('lead_vocals') || p.roles.includes('backing_vocals');
   if (hasVoc && (p.roles.includes('lead_guitar') || p.roles.includes('rhythm_guitar') || p.roles.includes('acoustic_guitar'))) {
    p.primaryRole = 'guitar_vocals';
   } else if (hasVoc && p.roles.includes('bass')) {
    p.primaryRole = 'bass_vocals';
   } else {
    p.primaryRole = p.roles[0] || 'lead_guitar';
   }
   p.altRoles = p.roles.filter(r => r !== p.primaryRole);
  }
  return list;
 }

 function buildStyleLineup(styleObj) {
  const spec = styleObj.spec;
  let roles = (spec.lineup || ['lead_vocals', 'lead_guitar', 'bass', 'drums']).slice();
  if (spec.singleChance && Math.random() < spec.singleChance) {
   roles = [roles[0]];
  }
  return roles.slice(0, 12).map((r, i) => ({
   name: `Zenész ${i + 1}`,
   primaryRole: r,
   roles: [r],
   altRoles: []
  }));
 }

 function resolveLineup(parsed, station, settings, audio) {
  const st = settings || (window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {});
  const auto = st.autoBand !== false;
  const real = st.realLineup !== false;
  const rand = Boolean(st.randomBand);
  const era = st.eraAccurate !== false;
  const audioState = audio || (window.GLS_AUDIO ? window.GLS_AUDIO.state : null);

  const hit = (!rand && auto && parsed && parsed.artist) ? findArtist(parsed.artist) : null;
  const styleObj = window.GLS_STYLES
   ? window.GLS_STYLES.resolveStyle(parsed, hit, audioState, station)
   : { id: 'hard_rock', spec: { label: 'Hard Rock', lineup: ['lead_vocals', 'lead_guitar', 'bass', 'drums'] } };

  if (rand) {
   const styleKeys = window.GLS_STYLES ? Object.keys(window.GLS_STYLES.STYLES) : ['hard_rock'];
   const rk = styleKeys[Math.floor(Math.random() * styleKeys.length)];
   const rStyle = window.GLS_STYLES ? { id: rk, spec: window.GLS_STYLES.STYLES[rk] } : styleObj;
   return {
    artistName: (parsed && parsed.artist) || (station && station.n) || 'Giraffe Band',
    matched: null,
    source: 'random-style',
    styleId: rStyle.id,
    style: rStyle.spec,
    members: buildStyleLineup(rStyle)
   };
  }

  if (!auto || !parsed || !parsed.artist || !hit) {
   if (auto && parsed && parsed.artist && !hit && lastPendingLookup !== parsed.artist && window.Native && window.Native.lookupArtist) {
    lastPendingLookup = parsed.artist;
    window.Native.lookupArtist(parsed.artist);
   }
   return {
    artistName: (parsed && parsed.artist) || (station && station.n) || 'Giraffe Band',
    matched: null,
    source: hit ? 'db' : 'style-fallback',
    styleId: styleObj.id,
    style: styleObj.spec,
    members: buildStyleLineup(styleObj)
   };
  }

  if (real && hit.m && hit.m.length) {
   const eraList = pickEraLineup(hit, parsed.year, era);
   if (eraList.length) {
    return {
     artistName: hit.n,
     matched: hit,
     source: (hit.src || ['db']).join('+'),
     styleId: styleObj.id,
     style: styleObj.spec,
     members: eraList
    };
   }
  }

  // Known artist without pre-fetched members: use style lineup scaled to target count k
  const inferred = styleObj.spec.lineup || inferRoleFromGenres(hit.g && hit.g.length ? hit.g : [station ? station.t : 'rock'], hit.t);
  let targetCount = hit.k ? Math.max(1, Math.min(12, hit.k)) : inferred.length;
  const members = [];
  for (let i = 0; i < targetCount; i++) {
   const role = inferred[i] || (i % 2 === 0 ? 'backing_vocals' : 'percussion');
   members.push({ name: i === 0 && hit.t === 'person' ? hit.n : `${hit.n} #${i + 1}`, primaryRole: role, roles: [role], altRoles: [] });
  }
  if (!hit.m && hit.n !== lastPendingLookup && window.Native && window.Native.lookupArtist) {
   lastPendingLookup = hit.n;
   window.Native.lookupArtist(hit.n);
  }
  return {
   artistName: hit.n,
   matched: hit,
   source: (hit.src || ['db']).join('+'),
   styleId: styleObj.id,
   style: styleObj.spec,
   members
  };
 }

 if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDb);
 } else {
  initDb();
 }

 window.GLS_BANDS = {
  ROLES,
  normKey,
  ingestDb,
  parseTrackInfo,
  findArtist,
  resolveLineup,
  stats: () => dbStats
 };
})();
