(() => {
 if (window.Native) return;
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
 let wantReact = false, activeUrl = '', activeLocal = false, lastNotice = '';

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
   analyser.fftSize = 256;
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

 function releaseAll() {
  playToken++;
  clearTimeout(connectTimer);
  connectTimer = null;
  activeAudio = null;
  stopAudio(plainAudio);
  stopAudio(corsAudio);
 }

 function updateMediaSession(playing) {
  if (!('mediaSession' in navigator)) return;
  try {
   const title = typeof current !== 'undefined' && current ? current.n : ($('titleText')?.textContent || 'Giraffe Live Stage');
   navigator.mediaSession.metadata = new MediaMetadata({
    title,
    artist: 'Giraffe Live Stage',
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
    showNotice('Az adó nem támogatja a böngészős hangelemzést (CORS) — ritmusbecslés aktív.');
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
 picker.addEventListener('change', () => {
  const file = picker.files && picker.files[0];
  picker.value = '';
  if (!file) return;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(file);
  localSong(file.name);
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
   let sum = 0;
   for (let i = 0; i < 4; i++) sum += fftBuf[i] * fftBuf[i];
   return Math.round(Math.sqrt(sum) * 0.25);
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
