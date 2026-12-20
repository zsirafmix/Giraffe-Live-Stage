(() => {
 if (window.Native) return;
 document.body.classList.add('web');
 const DRIVE_URL = 'https://drive.google.com/drive/folders/1KrjDb_JHh0TMeqa_91IJ4MFf9-EF9jJM';
 const updateBtn = document.querySelector('aside > button');
 const verMatch = updateBtn && updateBtn.textContent.match(/v(\d+\.\d+\.\d+)/);
 const VERSION = verMatch ? verMatch[1] : '0.1.3';
 const APK_NAME = 'Giraffe-Live-Stage-' + VERSION + '.apk';
 const httpsPage = location.protocol === 'https:';
 const plainAudio = new Audio();
 plainAudio.preload = 'none';
 const corsAudio = new Audio();
 corsAudio.preload = 'none';
 corsAudio.crossOrigin = 'anonymous';

 let ctx = null, analyser = null, source = null, waveBuf = null, fftBuf = null;
 let activeAudio = null, playToken = 0, connectTimer = null, objectUrl = null;
 let wantReact = true, activeUrl = '', activeLocal = false, lastNotice = '';
 let icyTimer = null, icyAbort = null, icyAttempt = 0;

 if (updateBtn) updateBtn.textContent = '📱 Android APK letöltése · v' + VERSION;

 function showNotice(msg) {
  lastNotice = msg || '';
  let el = document.getElementById('webNotice');
  if (!el) {
   el = document.createElement('small');
   el.id = 'webNotice';
   el.style.cssText = 'display:block;margin-top:4px;color:#ffb86e;min-height:1em';
   const tools = document.querySelector('.tools');
   if (tools && tools.parentNode) tools.parentNode.insertBefore(el, tools.nextSibling);
  }
  el.textContent = lastNotice;
 }

 function ensureAnalyser() {
  if (analyser) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
   ctx = new AC();
   analyser = ctx.createAnalyser();
   analyser.fftSize = 1024;
   analyser.smoothingTimeConstant = 0.3;
   analyser.minDecibels = -72;
   analyser.maxDecibels = -10;
   source = ctx.createMediaElementSource(corsAudio);
   source.connect(analyser);
   analyser.connect(ctx.destination);
   waveBuf = new Uint8Array(analyser.fftSize);
   fftBuf = new Uint8Array(analyser.frequencyBinCount);
   return true;
  } catch (e) {
   analyser = null;
   return false;
  }
 }

 function stopAudio(audio) {
  audio.onplaying = audio.onerror = audio.onended = audio.onwaiting = null;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
 }

 function stopIcyPoll() {
  clearTimeout(icyTimer);
  icyTimer = null;
  icyAttempt = 0;
  if (icyAbort) {
   try { icyAbort.abort(); } catch (e) {}
   icyAbort = null;
  }
 }

 function decodeIcyMeta(bytes) {
  let raw = '';
  try {
   raw = new TextDecoder('utf-8').decode(bytes);
   if (raw.includes('\uFFFD')) raw = new TextDecoder('windows-1250').decode(bytes);
  } catch (e) {
   try { raw = new TextDecoder('iso-8859-2').decode(bytes); } catch (e2) {}
  }
  const clean = raw.replace(/\0/g, '').trim();
  const m = clean.match(/StreamTitle=['"](.*?)['"](?:;|$)/i);
  return m ? m[1].trim() : '';
 }

 async function readIcyFromStream(resp, interval) {
  if (!resp.body || !interval || interval <= 0 || interval > 262144) return '';
  const reader = resp.body.getReader();
  let mode = 'audio', need = interval, metaBuf = null, metaPos = 0, blocks = 0;
  try {
   while (blocks < 5) {
    const { value, done } = await reader.read();
    if (done || !value) break;
    let i = 0;
    while (i < value.length && blocks < 5) {
     if (mode === 'audio') {
      const skip = Math.min(need, value.length - i);
      i += skip;
      need -= skip;
      if (need === 0) mode = 'len';
     } else if (mode === 'len') {
      const n = value[i++] * 16;
      if (n === 0) {
       blocks++;
       mode = 'audio';
       need = interval;
      } else {
       metaBuf = new Uint8Array(n);
       metaPos = 0;
       mode = 'meta';
      }
     } else if (mode === 'meta') {
      const take = Math.min(metaBuf.length - metaPos, value.length - i);
      metaBuf.set(value.subarray(i, i + take), metaPos);
      i += take;
      metaPos += take;
      if (metaPos === metaBuf.length) {
       const found = decodeIcyMeta(metaBuf);
       if (found) {
        try { reader.cancel(); } catch (e) {}
        return found;
       }
       blocks++;
       mode = 'audio';
       need = interval;
      }
     }
    }
   }
  } catch (e) {}
  try { reader.cancel(); } catch (e) {}
  return '';
 }

 async function fetchIcecastStatus(streamUrl, signal) {
  try {
   const u = new URL(streamUrl, location.href);
   const resp = await fetch(u.origin + '/status-json.xsl', { cache: 'no-store', signal });
   if (!resp.ok) return '';
   const data = await resp.json();
   const src = data && data.icestats && data.icestats.source;
   const list = Array.isArray(src) ? src : (src ? [src] : []);
   const mount = u.pathname || '';
   let pick = null;
   for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const listen = String(item.listenurl || '');
    if (mount && (listen.endsWith(mount) || listen.includes(mount))) { pick = item; break; }
   }
   if (!pick && list.length === 1) pick = list[0];
   if (!pick) return '';
   const t = String(pick.title || '').trim();
   const a = String(pick.artist || '').trim();
   if (a && t && !t.toLowerCase().includes(a.toLowerCase())) return a + ' - ' + t;
   return t;
  } catch (e) {
   return '';
  }
 }

 async function pollWebIcy(url, token) {
  if (token !== playToken || activeLocal) return;
  let found = '';
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  icyAbort = ctrl;
  const timeout = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (e) {} }, 12000);
  try {
   const resp = await fetch(url, {
    headers: { 'Icy-MetaData': '1' },
    cache: 'no-store',
    signal: ctrl ? ctrl.signal : undefined
   });
   const metaint = parseInt(resp.headers.get('icy-metaint') || '0', 10);
   if (resp.ok && metaint > 0 && metaint <= 262144) {
    found = await readIcyFromStream(resp, metaint);
   }
  } catch (e) {
  } finally {
   clearTimeout(timeout);
   try { ctrl && ctrl.abort(); } catch (e) {}
   if (icyAbort === ctrl) icyAbort = null;
  }
  if (!found && token === playToken && !activeLocal) {
   const c2 = typeof AbortController !== 'undefined' ? new AbortController() : null;
   const t2 = setTimeout(() => { try { c2 && c2.abort(); } catch (e) {} }, 4500);
   found = await fetchIcecastStatus(url, c2 ? c2.signal : undefined);
   clearTimeout(t2);
  }
  if (token !== playToken || activeLocal) return;
  if (found) {
   icyAttempt = 0;
   if (typeof songChanged === 'function') songChanged(url, found);
   updateMediaSession(true);
  } else {
   icyAttempt++;
  }
  const delay = found ? 18000 : (icyAttempt < 3 ? 9000 : 25000);
  icyTimer = setTimeout(() => pollWebIcy(url, token), delay);
 }

 function releaseAll() {
  playToken++;
  clearTimeout(connectTimer);
  connectTimer = null;
  stopIcyPoll();
  activeAudio = null;
  stopAudio(plainAudio);
  stopAudio(corsAudio);
 }

 function updateMediaSession(playing) {
  if (!('mediaSession' in navigator)) return;
  try {
   const titleEl = $('titleText');
   const trackTitle = (typeof title === 'string' && title.trim()) ? title.trim() : '';
   const stationName = typeof current !== 'undefined' && current ? current.n : ((titleEl && titleEl.textContent) || 'Giraffe Live Stage');
   navigator.mediaSession.metadata = new MediaMetadata({
    title: trackTitle || stationName,
    artist: trackTitle ? stationName : 'Giraffe Live Stage',
    album: typeof current !== 'undefined' && current && current.t ? current.t : 'Élő rádió'
   });
   navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  } catch (e) {}
 }

 if ('mediaSession' in navigator) {
  const safeSet = (action, fn) => { try { navigator.mediaSession.setActionHandler(action, fn); } catch (e) {} };
  safeSet('play', () => typeof togglePlay === 'function' && statusNow !== 'playing' && togglePlay());
  safeSet('pause', () => typeof togglePlay === 'function' && statusNow === 'playing' && togglePlay());
  safeSet('stop', () => window.Native.end());
  safeSet('previoustrack', () => typeof step === 'function' && step(-1));
  safeSet('nexttrack', () => typeof step === 'function' && step(1));
 }

 function startPlayback(url, isLocal, preferCors) {
  releaseAll();
  const token = ++playToken;
  activeUrl = url;
  activeLocal = isLocal;
  showNotice('');

  if (!isLocal && httpsPage && /^http:\/\//i.test(url)) {
   queueMicrotask(() => {
    if (token !== playToken) return;
    const allHttp = typeof current !== 'undefined' && current && current.u.every(x => /^http:\/\//i.test(x));
    if (allHttp) showNotice('Ez az adó csak HTTP-n érhető el, HTTPS böngészőben az Android appban szól.');
    state('error');
   });
   return;
  }

  const useCors = isLocal || preferCors;
  if (useCors) {
   ensureAnalyser();
   if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  const audio = useCors ? corsAudio : plainAudio;
  if (useCors) {
   if (isLocal) corsAudio.removeAttribute('crossOrigin');
   else corsAudio.crossOrigin = 'anonymous';
  }
  activeAudio = audio;

  connectTimer = setTimeout(() => {
   if (token !== playToken) return;
   if (audio.paused || audio.readyState < 2) {
    releaseAll();
    state('error');
   }
  }, 16000);

  audio.onplaying = () => {
   if (token !== playToken) return;
   clearTimeout(connectTimer);
   state('playing');
   sync(Boolean(useCors && analyser));
   updateMediaSession(true);
   stopIcyPoll();
   if (!isLocal && /^https?:\/\//i.test(url)) {
    icyTimer = setTimeout(() => pollWebIcy(url, token), 150);
   }
  };

  audio.onended = () => {
   if (token !== playToken) return;
   releaseAll();
   sync(false);
   updateMediaSession(false);
   state('idle');
  };

  audio.onerror = () => {
   if (token !== playToken) return;
   clearTimeout(connectTimer);
   if (useCors && !isLocal) {
    wantReact = false;
    sync(false);
    startPlayback(url, false, false);
    showNotice('Az adó nem támogatja a böngészős hangelemzést (CORS) — műfajalapú mód aktív.');
    return;
   }
   releaseAll();
   sync(false);
   state('error');
  };

  audio.src = url;
  audio.play().catch(err => {
   if (token !== playToken) return;
   if (err && err.name === 'NotAllowedError') {
    clearTimeout(connectTimer);
    releaseAll();
    showNotice('Kattints a lejátszás gombra a hang indításához.');
    state('idle');
   } else if (err && err.name !== 'AbortError') {
    audio.onerror && audio.onerror();
   }
  });
 }

 const picker = document.createElement('input');
 picker.type = 'file';
 picker.accept = 'audio/*';
 picker.hidden = true;
 document.body.appendChild(picker);

 async function readId3FromFile(file) {
  const meta = { artist: '', title: '', year: '', file: file.name };
  try {
   const head = new Uint8Array(await file.slice(0, 131072).arrayBuffer());
   if (head.length >= 10 && head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) {
    const ver = head[3], flags = head[5];
    const size = ((head[6] & 0x7f) << 21) | ((head[7] & 0x7f) << 14) | ((head[8] & 0x7f) << 7) | (head[9] & 0x7f);
    const limit = Math.min(head.length, 10 + size);
    let pos = 10;
    if ((flags & 0x40) && pos + 4 <= limit) {
     const ext = ver >= 4
      ? ((head[pos] & 0x7f) << 21) | ((head[pos + 1] & 0x7f) << 14) | ((head[pos + 2] & 0x7f) << 7) | (head[pos + 3] & 0x7f)
      : (head[pos] << 24) | (head[pos + 1] << 16) | (head[pos + 2] << 8) | head[pos + 3];
     pos += Math.max(4, ext);
    }
    while (pos + 10 <= limit && head[pos] !== 0) {
     const id = String.fromCharCode(head[pos], head[pos + 1], head[pos + 2], head[pos + 3]);
     const fsz = ver >= 4
      ? ((head[pos + 4] & 0x7f) << 21) | ((head[pos + 5] & 0x7f) << 14) | ((head[pos + 6] & 0x7f) << 7) | (head[pos + 7] & 0x7f)
      : ((head[pos + 4] & 0xff) << 24) | ((head[pos + 5] & 0xff) << 16) | ((head[pos + 6] & 0xff) << 8) | (head[pos + 7] & 0xff);
     pos += 10;
     if (fsz <= 0 || pos + fsz > limit) break;
     if ((id === 'TPE1' || id === 'TIT2' || id === 'TYER' || id === 'TDRC') && fsz > 1) {
      const enc = head[pos], slice = head.slice(pos + 1, pos + fsz);
      const dec = new TextDecoder(enc === 1 ? 'utf-16' : enc === 2 ? 'utf-16be' : enc === 3 ? 'utf-8' : 'iso-8859-1');
      const val = dec.decode(slice).split('\0')[0].trim();
      if (id === 'TPE1' && !meta.artist) meta.artist = val;
      if (id === 'TIT2' && !meta.title) meta.title = val;
      if ((id === 'TYER' || id === 'TDRC') && !meta.year && val.length >= 4) meta.year = val.slice(0, 4);
     }
     pos += fsz;
    }
   } else if (file.size >= 128) {
    const tail = new Uint8Array(await file.slice(file.size - 128).arrayBuffer());
    if (tail[0] === 0x54 && tail[1] === 0x41 && tail[2] === 0x47) {
     const dec = new TextDecoder('iso-8859-1');
     meta.title = dec.decode(tail.slice(3, 33)).replace(/\0+$/, '').trim();
     meta.artist = dec.decode(tail.slice(33, 63)).replace(/\0+$/, '').trim();
     meta.year = dec.decode(tail.slice(93, 97)).replace(/\0+$/, '').trim();
    }
   }
  } catch (e) {}
  return meta;
 }

 picker.addEventListener('change', async () => {
  const file = picker.files && picker.files[0];
  picker.value = '';
  if (!file) return;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(file);
  const meta = await readId3FromFile(file);
  const display = meta.artist && meta.title ? `${meta.artist} – ${meta.title}` : file.name;
  localSong(display, meta);
  startPlayback(objectUrl, true, true);
 });

 document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && typeof full !== 'undefined' && full && typeof showList === 'function') {
   showList();
  }
 });

 window.Native = {
  isWeb: true,
  stream(u) {
   if (!/^https?:\/\//i.test(u)) return;
   startPlayback(u, false, wantReact);
  },
  end() {
   releaseAll();
   sync(false);
   updateMediaSession(false);
   showNotice('');
   state('idle');
  },
  file() {
   picker.click();
  },
  drive() {
   window.open(DRIVE_URL, '_blank', 'noopener');
  },
  update() {
   if (!location.protocol.startsWith('http')) {
    window.open(DRIVE_URL, '_blank', 'noopener');
    return;
   }
   fetch(APK_NAME, { method: 'HEAD' })
    .then(r => {
     if (!r.ok) throw new Error('missing');
     const a = document.createElement('a');
     a.href = APK_NAME;
     a.download = APK_NAME;
     document.body.appendChild(a);
     a.click();
     a.remove();
    })
    .catch(() => window.open(DRIVE_URL, '_blank', 'noopener'));
  },
  allow() {
   const ok = ensureAnalyser();
   if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
   if (!ok) {
    showNotice('A böngésző nem támogatja a Web Audio hangelemzést.');
    sync(false);
    return;
   }
   if (activeLocal && activeAudio) {
    const next = !(typeof react !== 'undefined' && react);
    sync(next);
    return;
   }
   wantReact = !wantReact;
   if (!wantReact) {
    sync(false);
    showNotice('');
    if (activeAudio === corsAudio && !activeLocal && activeUrl) {
     startPlayback(activeUrl, false, false);
    }
    return;
   }
   if (activeAudio && !activeLocal && activeUrl) {
    startPlayback(activeUrl, false, true);
   } else {
    sync(true);
   }
  },
  energy() {
   if (!analyser || !activeAudio || activeAudio.paused) return 0;
   analyser.getByteTimeDomainData(waveBuf);
   let max = 0;
   for (let i = 0; i < waveBuf.length; i++) {
    const v = Math.abs(waveBuf[i] - 128);
    if (v > max) max = v;
   }
   return max;
  },
  low() {
   if (!analyser || !activeAudio || activeAudio.paused) return 0;
   analyser.getByteFrequencyData(fftBuf);
   // Sub-bass & kick drum band (~46..135 Hz at 48kHz with fftSize=1024)
   let sum = 0;
   for (let i = 1; i <= 2; i++) sum += fftBuf[i];
   return Math.round((sum / 2) * 0.42);
  },
  mids() {
   if (!analyser || !activeAudio || activeAudio.paused) return 0;
   analyser.getByteFrequencyData(fftBuf);
   let sum = 0;
   for (let i = 10; i < 48; i++) sum += fftBuf[i];
   return Math.round((sum / 38) * 0.65);
  },
  highs() {
   if (!analyser || !activeAudio || activeAudio.paused) return 0;
   analyser.getByteFrequencyData(fftBuf);
   let sum = 0;
   for (let i = 46; i < 160; i++) sum += fftBuf[i];
   return Math.round((sum / 114) * 0.75);
  },
  rms() {
   if (!analyser || !activeAudio || activeAudio.paused) return 0;
   analyser.getByteTimeDomainData(waveBuf);
   let sq = 0;
   for (let i = 0; i < waveBuf.length; i++) {
    const s = waveBuf[i] - 128;
    sq += s * s;
   }
   return Math.round(Math.sqrt(sq / waveBuf.length));
  },
  zcr() {
   if (!analyser || !activeAudio || activeAudio.paused) return 0;
   analyser.getByteTimeDomainData(waveBuf);
   let cross = 0, prev = waveBuf[0] - 128;
   for (let i = 1; i < waveBuf.length; i++) {
    const s = waveBuf[i] - 128;
    if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) cross++;
    prev = s;
   }
   return Math.round((cross * 1000) / Math.max(1, waveBuf.length - 1));
  },
  vocal() {
   if (!analyser || !activeAudio || activeAudio.paused) return 0;
   analyser.getByteFrequencyData(fftBuf);
   // Speech formant band (~280..2150 Hz)
   let sum = 0;
   for (let i = 6; i < 46; i++) sum += fftBuf[i];
   return Math.round((sum / 40) * 0.75);
  },
  spectrum() {
   if (!analyser || !activeAudio || activeAudio.paused || !fftBuf) return null;
   analyser.getByteFrequencyData(fftBuf);
   return fftBuf;
  },
  sampleRate() {
   return (ctx && ctx.sampleRate) ? ctx.sampleRate : 48000;
  },
  cachedBands() {
   try { return localStorage.getItem('gls_remote_bands') || ''; } catch (e) { return ''; }
  },
  cachedLookups() {
   try { return localStorage.getItem('gls_artist_lookups') || '{}'; } catch (e) { return '{}'; }
  },
  syncBands(manual) {
   if (!location.protocol.startsWith('http')) return;
   const urls = ['data/bands.json', 'https://raw.githubusercontent.com/zsirafmix/Giraffe-Live-Stage/main/data/bands.json'];
   (async () => {
    for (const u of urls) {
     try {
      const r = await fetch(u, { cache: 'no-cache' });
      if (!r.ok) continue;
      const text = await r.text();
      const parsed = JSON.parse(text);
      if (parsed && Array.isArray(parsed.artists)) {
       try { localStorage.setItem('gls_remote_bands', text); } catch (e) {}
       if (typeof bandDbLoaded === 'function') bandDbLoaded(parsed);
       return;
      }
     } catch (e) {}
    }
    if (manual && typeof bandDbStatus === 'function') bandDbStatus('offline');
   })();
  },
  lookupArtist(name) {
   if (!name || !location.protocol.startsWith('http')) return;
   const key = name.trim().toLowerCase();
   try {
    const cache = JSON.parse(localStorage.getItem('gls_artist_lookups') || '{}');
    if (cache[key]) {
     if (typeof artistResolved === 'function') artistResolved(key, cache[key]);
     return;
    }
   } catch (e) {}
   const ua = { Accept: 'application/json' };
   fetch('https://musicbrainz.org/ws/2/artist/?query=' + encodeURIComponent('artist:"' + name + '"') + '&fmt=json&limit=1', { headers: ua })
    .then(r => r.ok ? r.json() : null)
    .then(s => {
     const top = s && s.artists && s.artists[0];
     if (!top || (top.score || 0) < 85) return null;
     return new Promise(res => setTimeout(res, 1200)).then(() =>
      fetch('https://musicbrainz.org/ws/2/artist/' + top.id + '?inc=artist-rels+aliases+genres&fmt=json', { headers: ua })
       .then(r => r.ok ? r.json() : null)
     );
    })
    .then(d => {
     if (!d) return;
     const out = {
      n: d.name || name,
      c: d.country || '',
      t: d.type === 'Person' ? 'person' : 'group',
      g: (d.genres || []).slice(0, 5).map(x => x.name),
      m: (d.relations || []).filter(r => r.type === 'member of band' && r.artist).slice(0, 20).map(r => ({
       n: r.artist.name,
       i: (r.attributes || []).slice(0, 5),
       b: r.begin ? parseInt(r.begin.slice(0, 4), 10) : null,
       e: r.end ? parseInt(r.end.slice(0, 4), 10) : null
      })),
      src: ['musicbrainz'],
      rel: 0.9,
      id: { mb: d.id }
     };
     try {
      const cache = JSON.parse(localStorage.getItem('gls_artist_lookups') || '{}');
      cache[key] = out;
      localStorage.setItem('gls_artist_lookups', JSON.stringify(cache));
     } catch (e) {}
     if (typeof artistResolved === 'function') artistResolved(key, out);
    })
    .catch(() => {});
  },
  screen(show) {
   if (show) {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
     document.documentElement.requestFullscreen().catch(() => {});
    }
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {}
   } else {
    if (document.fullscreenElement && document.exitFullscreen) {
     document.exitFullscreen().catch(() => {});
    }
    try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
   }
  }
 };
})();
