(() => {
 const REMOTE_BASE = 'https://zsirafmix.github.io/Giraffe-Live-Stage/';
 const META_KEY = 'gls_pack_lru_v1';
 const CACHE_NAME = 'gls-packs-v1';

 let indexData = null;
 let indexMap = new Map();
 let indexPromise = null;
 const bandCache = new Map();      // bandId -> band.json + loaded rigs
 const inflightBands = new Map();  // bandId -> Promise
 const imageCache = new Map();     // relPath -> HTMLImageElement
 let lruMeta = loadLruMeta();

 function normKey(s) {
  return String(s || '')
   .toLowerCase()
   .normalize('NFD')
   .replace(/[\u0300-\u036f]/g, '')
   .replace(/&/g, ' and ')
   .replace(/^(the|a|az)\s+/i, '')
   .replace(/[^a-z0-9]+/g, ' ')
   .trim();
 }

 function stripFeat(s) {
  return String(s || '')
   .replace(/\s*\((?:feat\.?|ft\.?|featuring|with)[^)]*\)/ig, '')
   .split(/\s+(?:feat\.?|ft\.?|featuring|vs\.?)\s+/i)[0]
   .trim();
 }

 function loadLruMeta() {
  try {
   const raw = localStorage.getItem(META_KEY);
   if (raw) {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.bands) return parsed;
   }
  } catch (e) {}
  return { version: 1, totalBytes: 0, bands: {} };
 }

 function saveLruMeta() {
  try {
   localStorage.setItem(META_KEY, JSON.stringify(lruMeta));
  } catch (e) {}
 }

 function getLimitMb() {
  const st = window.GLS_SETTINGS && window.GLS_SETTINGS.state ? window.GLS_SETTINGS.state : null;
  const mb = st && typeof st.packCacheLimitMb === 'number' ? st.packCacheLimitMb : 100;
  return Math.max(20, Math.min(2000, mb));
 }

 function getBaseUrl() {
  try {
   const loc = window.location;
   if (loc && loc.protocol && (loc.protocol === 'http:' || loc.protocol === 'https:')) {
    return loc.href.replace(/[^/]*([?#].*)?$/, '');
   }
   if (loc && loc.protocol === 'file:' && !loc.href.includes('/android_asset/')) {
    return loc.href.replace(/[^/]*$/, '');
   }
  } catch (e) {}
  return REMOTE_BASE;
 }

 const nativeWaiters = new Map();
 let nextNativeReqId = 1;

 function useNativeBridge() {
  return Boolean(window.Native && typeof window.Native.getPackAsset === 'function');
 }

 function nativeFetchAsync(relPath, asText) {
  return new Promise(resolve => {
   if (!window.Native || typeof window.Native.fetchPackAsync !== 'function') {
    resolve('');
    return;
   }
   const id = nextNativeReqId++;
   const timer = setTimeout(() => {
    nativeWaiters.delete(id);
    resolve('');
   }, 12000);
   nativeWaiters.set(id, val => {
    clearTimeout(timer);
    resolve(val || '');
   });
   window.Native.fetchPackAsync(id, relPath, REMOTE_BASE, getLimitMb(), Boolean(asText));
  });
 }

 async function fetchAssetText(relPath) {
  if (useNativeBridge()) {
   const cached = window.Native.getPackAsset(relPath);
   if (cached && relPath !== 'bands-index.json') return cached;
   const downloaded = await nativeFetchAsync(relPath, true);
   if (downloaded) return downloaded;
   if (cached) return cached;
  }
  const url = getBaseUrl() + relPath;
  const isIndex = relPath === 'bands-index.json';
  if (typeof caches !== 'undefined') {
   try {
    const cache = await caches.open(CACHE_NAME);
    if (!isIndex) {
     const hit = await cache.match(url);
     if (hit && hit.ok) return await hit.text();
    }
    try {
     const res = await fetch(url, { mode: 'cors', cache: isIndex ? 'no-cache' : 'default' });
     if (res.ok) {
      await cache.put(url, res.clone());
      return await res.text();
     }
    } catch (netErr) {
     const fallback = await cache.match(url);
     if (fallback && fallback.ok) return await fallback.text();
    }
   } catch (e) {}
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return await res.text();
 }

 async function fetchAssetUrlForImage(relPath) {
  if (useNativeBridge()) {
   if (typeof window.Native.getPackFileUri === 'function') {
    const cachedUri = window.Native.getPackFileUri(relPath);
    if (cachedUri) return cachedUri;
   }
   const downloadedUri = await nativeFetchAsync(relPath, false);
   if (downloadedUri) return downloadedUri;
  }
  const url = getBaseUrl() + relPath;
  if (typeof caches !== 'undefined') {
   try {
    const cache = await caches.open(CACHE_NAME);
    let hit = await cache.match(url);
    if (!hit) {
     const res = await fetch(url, { mode: 'cors' });
     if (res.ok) {
      await cache.put(url, res.clone());
      hit = await cache.match(url);
     }
    }
    if (hit && hit.ok) {
     const blob = await hit.blob();
     return URL.createObjectURL(blob);
    }
   } catch (e) {}
  }
  return url;
 }

 function loadImageRel(relPath) {
  if (!relPath) return Promise.resolve(null);
  if (imageCache.has(relPath)) return Promise.resolve(imageCache.get(relPath));
  return fetchAssetUrlForImage(relPath).then(src => new Promise(resolve => {
   const img = new Image();
   img.crossOrigin = 'anonymous';
   img.onload = () => {
    imageCache.set(relPath, img);
    resolve(img);
   };
   img.onerror = () => resolve(null);
   img.src = src;
  })).catch(() => null);
 }

 function buildIndexMap(data) {
  indexMap.clear();
  if (!data || !Array.isArray(data.bands)) return;
  for (const b of data.bands) {
   if (!b || !b.n) continue;
   const keys = [b.n].concat(Array.isArray(b.a) ? b.a : []);
   for (const raw of keys) {
    const k = normKey(raw);
    if (k && !indexMap.has(k)) indexMap.set(k, b);
    const stripped = normKey(stripFeat(raw));
    if (stripped && !indexMap.has(stripped)) indexMap.set(stripped, b);
   }
  }
 }

 async function ensureIndex() {
  if (indexData) return indexData;
  if (indexPromise) return indexPromise;
  indexPromise = (async () => {
   try {
    const raw = await fetchAssetText('bands-index.json');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.bands)) {
     indexData = parsed;
     buildIndexMap(parsed);
     return parsed;
    }
   } catch (e) {
    indexPromise = null;
   }
   return null;
  })();
  return indexPromise;
 }

 function findBandEntry(artistName) {
  if (!artistName || !indexMap.size) return null;
  const k1 = normKey(artistName);
  if (k1 && indexMap.has(k1)) return indexMap.get(k1);
  const k2 = normKey(stripFeat(artistName));
  if (k2 && indexMap.has(k2)) return indexMap.get(k2);
  return null;
 }

 async function touchBandLru(bandId, estimatedBytes, version) {
  const prev = lruMeta.bands[bandId];
  if (prev && prev.version && version && prev.version !== version) {
   await evictBandWebCache(bandId);
  }
  const bytes = estimatedBytes || (prev ? prev.bytes : 200000);
  lruMeta.bands[bandId] = {
   bytes,
   lastUsedMs: Date.now(),
   version: version || 1,
   urls: []
  };
  let total = 0;
  for (const id of Object.keys(lruMeta.bands)) total += lruMeta.bands[id].bytes || 0;
  lruMeta.totalBytes = total;

  const limitBytes = getLimitMb() * 1024 * 1024;
  if (total > limitBytes) {
   const ordered = Object.entries(lruMeta.bands)
    .filter(([id]) => id !== bandId)
    .sort((a, b) => (a[1].lastUsedMs || 0) - (b[1].lastUsedMs || 0));
   for (const [oldId] of ordered) {
    if (lruMeta.totalBytes <= limitBytes * 0.88) break;
    await evictBandWebCache(oldId);
   }
  }
  saveLruMeta();
 }

 async function evictBandWebCache(bandId) {
  bandCache.delete(bandId);
  const entry = lruMeta.bands[bandId];
  if (entry) {
   lruMeta.totalBytes = Math.max(0, (lruMeta.totalBytes || 0) - (entry.bytes || 0));
   delete lruMeta.bands[bandId];
  }
  if (typeof caches !== 'undefined') {
   try {
    const cache = await caches.open(CACHE_NAME);
    const keys = await cache.keys();
    const needle = `/bands/${bandId}/`;
    for (const req of keys) {
     if (req.url.includes(needle)) await cache.delete(req);
    }
   } catch (e) {}
  }
  saveLruMeta();
 }

 async function clearCache() {
  bandCache.clear();
  lruMeta = { version: 1, totalBytes: 0, bands: {} };
  saveLruMeta();
  if (useNativeBridge() && typeof window.Native.clearPackCache === 'function') {
   try { window.Native.clearPackCache(); } catch (e) {}
  }
  if (typeof caches !== 'undefined') {
   try { await caches.delete(CACHE_NAME); } catch (e) {}
  }
  return getCacheStats();
 }

 function getCacheStats() {
  if (useNativeBridge() && typeof window.Native.getPackCacheStats === 'function') {
   try {
    const raw = window.Native.getPackCacheStats();
    if (raw) return JSON.parse(raw);
   } catch (e) {}
  }
  return {
   cachedBands: Object.keys(lruMeta.bands).length,
   bytes: lruMeta.totalBytes || 0,
   limitMb: getLimitMb(),
   indexedBands: indexData ? indexData.count : 0
  };
 }

 async function loadBandPack(artistName) {
  await ensureIndex();
  const entry = findBandEntry(artistName);
  if (!entry) return null;

  const bandId = entry.id;
  if (bandCache.has(bandId)) {
   const cached = bandCache.get(bandId);
   await touchBandLru(bandId, cached._bytes, entry.v);
   return cached;
  }
  if (inflightBands.has(bandId)) return inflightBands.get(bandId);

  const task = (async () => {
   try {
    const rawBand = await fetchAssetText(entry.p);
    const bandDoc = JSON.parse(rawBand);
    let totalBytes = rawBand.length;
    const hdMode = (window.devicePixelRatio || 1) >= 1.5 && !(window.GLS_SETTINGS && window.GLS_SETTINGS.state.projectorMode);

    await Promise.all((bandDoc.members || []).map(async m => {
     try {
      const rigRaw = await fetchAssetText(m.files.rig);
      totalBytes += rigRaw.length;
      m._rig = JSON.parse(rigRaw);
      const [atlasImg, instImg] = await Promise.all([
       loadImageRel(m.files.parts),
       m._rig && m._rig.instrumentMeta ? loadImageRel(hdMode && m._rig.instrumentMeta.webpHd ? m._rig.instrumentMeta.webpHd : m._rig.instrumentMeta.webp) : Promise.resolve(null)
      ]);
      m._atlasImg = atlasImg;
      m._instImg = instImg;
      totalBytes += 45000;
     } catch (e) {}
    }));

    bandDoc._bytes = totalBytes;
    bandCache.set(bandId, bandDoc);
    await touchBandLru(bandId, totalBytes, bandDoc.version || entry.v);
    return bandDoc;
   } catch (e) {
    return null;
   } finally {
    inflightBands.delete(bandId);
   }
  })();

  inflightBands.set(bandId, task);
  return task;
 }

 function attachPackToRoster(pack, roster) {
  if (!pack || !Array.isArray(pack.members) || !Array.isArray(roster)) return false;
  let attached = 0;
  for (let i = 0; i < roster.length; i++) {
   const c = roster[i];
   const m = pack.members.find(x => normKey(x.name) === normKey(c.name)) || pack.members[i];
   if (m && m._rig && m._atlasImg) {
    c.packRig = m._rig;
    c.packAtlas = m._atlasImg;
    c.packInstImg = m._instImg || null;
    if (m.stagePos && Array.isArray(m.stagePos)) {
     c.slotX = m.stagePos[0];
     c.slotY = m.stagePos[1];
    }
    attached++;
   }
  }
  return attached > 0;
 }

 // Kick off background index load safely without blocking initial render
 if (typeof window !== 'undefined') {
  setTimeout(() => { ensureIndex().catch(() => {}); }, 250);
 }

 window.GLS_PACKS = {
  normKey,
  stripFeat,
  ensureIndex,
  findBandEntry,
  loadBandPack,
  attachPackToRoster,
  getCacheStats,
  clearCache,
  touchBandLru,
  _resolveNative(reqId, val) {
   const cb = nativeWaiters.get(reqId);
   if (cb) {
    nativeWaiters.delete(reqId);
    cb(val);
   }
  }
 };
})();
