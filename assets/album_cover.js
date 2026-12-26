(() => {
 const coverCache = new Map();
 let active = null; // { artist, title, side, start, duration, img, ready, failed }

 function getDurationSec() {
  const st = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
  const v = Number(st.coverDurationSec);
  return (v >= 3 && v <= 30) ? v : 10;
 }

 function trigger(artist, title, coverUrl, durationOverride) {
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  const dur = durationOverride || getDurationSec();
  const side = Math.random() < 0.5 ? -1 : 1; // -1 = left, 1 = right
  const entry = {
   artist: String(artist || '').trim(),
   title: String(title || '').trim(),
   side,
   start: now,
   duration: dur,
   img: null,
   ready: false,
   failed: false
  };
  if (coverUrl) {
   const img = new Image();
   img.onload = () => { entry.ready = true; };
   img.onerror = () => { entry.failed = true; };
   img.src = coverUrl;
   entry.img = img;
  } else {
   entry.failed = true;
  }
  active = entry;
 }

 async function fetchCoverUrl(artist, title) {
  const q = [artist, title].filter(Boolean).join(' ').trim();
  if (!q || q.length < 3) return '';
  const key = q.toLowerCase();
  if (coverCache.has(key)) return coverCache.get(key);
  try {
   const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
   const timer = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (e) {} }, 5000);
   const resp = await fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(q) + '&entity=song&limit=3', {
    signal: ctrl ? ctrl.signal : undefined
   });
   clearTimeout(timer);
   if (resp.ok) {
    const data = await resp.json();
    const hit = data && Array.isArray(data.results) && data.results[0];
    if (hit && hit.artworkUrl100) {
     const url = String(hit.artworkUrl100).replace('100x100bb', '300x300bb');
     coverCache.set(key, url);
     return url;
    }
   }
  } catch (e) {}
  coverCache.set(key, '');
  return '';
 }

 function onTrack(artist, title) {
  const a = String(artist || '').trim();
  const t = String(title || '').trim();
  if (!a && !t) return;
  if (/^(élő adás|kapcsolódás|leállítva|válassz rádiót)$/i.test(t)) return;
  const key = [a, t].filter(Boolean).join(' ').toLowerCase();
  if (coverCache.has(key)) {
   trigger(a, t, coverCache.get(key));
   return;
  }
  trigger(a, t, '');
  if (window.Native && window.Native.fetchCover) {
   try { window.Native.fetchCover(a, t); return; } catch (e) {}
  }
  fetchCoverUrl(a, t).then(url => {
   if (url && active && active.artist === a && active.title === t) {
    const img = new Image();
    img.onload = () => {
     if (active && active.artist === a && active.title === t) {
      active.img = img;
      active.ready = true;
      active.failed = false;
     }
    };
    img.src = url;
   }
  });
 }

 function draw(g, t, beat) {
  if (!active) return;
  const elapsed = t - active.start;
  const total = active.duration;
  if (elapsed < 0 || elapsed >= total) {
   if (elapsed >= total) active = null;
   return;
  }
  const fade = 0.65;
  let slide = 1;
  if (elapsed < fade) slide = elapsed / fade;
  else if (elapsed > total - fade) slide = Math.max(0, (total - elapsed) / fade);
  // Smooth ease-out
  slide = 1 - Math.pow(1 - slide, 3);

  const side = active.side; // -1 left, 1 right
  const stageH = (g && g.canvas && g.canvas.height) || 430;
  const stageW = (g && g.canvas && g.canvas.width) || 900;
  const sz = Math.round(stageH * 0.5); // 50% of stage height (215px on 430px stage)
  const bob = Math.sin(t * 5.2) * (3 + (beat || 0) * 4);
  const baseX = side < 0 ? (-sz + slide * (sz * 1.65)) : (stageW + sz - slide * (sz * 1.65));
  const baseY = Math.round(stageH * 0.56) + bob;

  g.save();
  g.translate(baseX, baseY);

  // Person leaning in from side
  const lean = side < 0 ? 0.14 : -0.14;
  g.save();
  g.translate(side * (sz * 0.52), 24);
  g.rotate(lean);
  // Body / hoodie
  g.fillStyle = '#252a3a';
  g.strokeStyle = '#161123';
  g.lineWidth = 4;
  g.beginPath();
  g.ellipse(0, 32, 26, 34, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // Head
  g.fillStyle = '#ffba82';
  g.beginPath();
  g.arc(0, -14, 20, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // Cap
  g.fillStyle = '#fa604e';
  g.beginPath();
  g.arc(0, -20, 19, Math.PI, 0);
  g.fill();
  g.stroke();
  // Eyes
  g.fillStyle = '#161123';
  g.beginPath();
  g.arc(-side * 7, -14, 2.8, 0, Math.PI * 2);
  g.arc(-side * 15, -14, 2.8, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Vinyl disc peeking out from sleeve
  g.fillStyle = '#14151c';
  g.strokeStyle = '#2f3447';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(-side * (sz * 0.36), 0, sz * 0.40, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#ff8059';
  g.beginPath();
  g.arc(-side * (sz * 0.36), 0, sz * 0.12, 0, Math.PI * 2);
  g.fill();

  // Album cover sleeve (50% of stage height)
  const x0 = -sz / 2, y0 = -sz / 2;
  g.fillStyle = '#1a1d2b';
  g.fillRect(x0 - 4, y0 - 4, sz + 8, sz + 8);
  if (active.ready && active.img) {
   g.drawImage(active.img, x0, y0, sz, sz);
  } else {
   const grd = g.createLinearGradient(x0, y0, x0 + sz, y0 + sz);
   grd.addColorStop(0, '#5a2243');
   grd.addColorStop(1, '#22315c');
   g.fillStyle = grd;
   g.fillRect(x0, y0, sz, sz);
   g.fillStyle = '#fff5d8';
   g.textAlign = 'center';
   g.font = 'bold 28px sans-serif';
   g.fillText('♫', 0, 4);
   g.font = 'bold 11px sans-serif';
   const lbl = (active.artist || active.title || 'LIVE').slice(0, 16);
   g.fillText(lbl, 0, 30);
  }
  g.strokeStyle = '#fff5d8';
  g.lineWidth = 3;
  g.strokeRect(x0, y0, sz, sz);

  // Hands holding the sleeve
  g.fillStyle = '#ffba82';
  g.strokeStyle = '#161123';
  g.lineWidth = 3;
  for (const hy of [-26, 26]) {
   g.beginPath();
   g.ellipse(side * (sz / 2 - 2), hy, 10, 8, 0, 0, Math.PI * 2);
   g.fill();
   g.stroke();
  }

  g.restore();
 }

 window.GLS_COVER = {
  trigger,
  onTrack,
  onCoverResult: (a, t, url) => {
   const key = [a, t].filter(Boolean).join(' ').toLowerCase();
   coverCache.set(key, url || '');
   if (url && active && active.artist === a && active.title === t) {
    const img = new Image();
    img.onload = () => {
     if (active && active.artist === a && active.title === t) {
      active.img = img; active.ready = true; active.failed = false;
     }
    };
    img.src = url;
   }
  },
  draw,
  isActive: () => Boolean(active),
  clear: () => { active = null; }
 };
})();
