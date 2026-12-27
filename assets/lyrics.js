(() => {
 const cache = new Map();
 let currentKey = '', currentText = '', currentLabel = '';

 function isEnabled() {
  const st = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
  return st.showLyrics !== false;
 }

 function onLyricsResult(artist, title, text) {
  const key = (artist + '|' + title).toLowerCase();
  const clean = String(text || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  cache.set(key, clean);
  if (key === currentKey) {
   currentText = clean;
  }
 }

 async function fetchFromLrclib(artist, title) {
  try {
   const u = 'https://lrclib.net/api/get?artist_name=' + encodeURIComponent(artist) + '&track_name=' + encodeURIComponent(title);
   const r = await fetch(u);
   if (r.ok) {
    const d = await r.json();
    if (d && (d.plainLyrics || d.syncedLyrics)) {
     return d.plainLyrics || String(d.syncedLyrics).replace(/\[\d+:\d+(?:\.\d+)?\]\s*/g, '');
    }
   }
  } catch (e) {}
  try {
   const u2 = 'https://lrclib.net/api/search?q=' + encodeURIComponent(artist + ' ' + title);
   const r2 = await fetch(u2);
   if (r2.ok) {
    const arr = await r2.json();
    if (Array.isArray(arr) && arr[0] && (arr[0].plainLyrics || arr[0].syncedLyrics)) {
     return arr[0].plainLyrics || String(arr[0].syncedLyrics).replace(/\[\d+:\d+(?:\.\d+)?\]\s*/g, '');
    }
   }
  } catch (e) {}
  return '';
 }

 async function fetchFromLyricsOvh(artist, title) {
  try {
   const r = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(artist) + '/' + encodeURIComponent(title));
   if (r.ok) {
    const d = await r.json();
    if (d && d.lyrics) return d.lyrics;
   }
  } catch (e) {}
  return '';
 }

 function onTrack(artist, title) {
  const a = String(artist || '').trim();
  const t = String(title || '').trim();
  if (!a && !t) return;
  if (/^(élő adás|kapcsolódás|leállítva|válassz rádiót)$/i.test(t)) return;
  const key = (a + '|' + t).toLowerCase();
  if (key === currentKey) return;
  currentKey = key;
  currentLabel = [a, t].filter(Boolean).join(' – ');
  if (cache.has(key)) {
   currentText = cache.get(key);
   return;
  }
  currentText = '';
  if (window.Native && window.Native.fetchLyrics) {
   try { window.Native.fetchLyrics(a, t); return; } catch (e) {}
  }
  (async () => {
   let txt = await fetchFromLrclib(a, t);
   if (!txt && a && t) txt = await fetchFromLyricsOvh(a, t);
   onLyricsResult(a, t, txt);
  })();
 }

 function wrapLines(g, text, maxW, fontPx) {
  g.font = fontPx + 'px sans-serif';
  const out = [];
  for (const para of text.split('\n')) {
   const words = para.trim().split(/\s+/);
   if (!words[0]) { out.push(''); continue; }
   let line = words[0];
   for (let i = 1; i < words.length; i++) {
    const test = line + ' ' + words[i];
    if (g.measureText(test).width <= maxW) line = test;
    else { out.push(line); line = words[i]; }
   }
   out.push(line);
  }
  return out;
 }

 function draw(g) {
  if (!isEnabled() || !currentText) return;
  const boxX = 626, boxY = 10, boxW = 264, boxH = 410;
  g.save();
  g.fillStyle = '#100d20d4';
  g.strokeStyle = '#ff805966';
  g.lineWidth = 2;
  if (g.roundRect) {
   g.beginPath(); g.roundRect(boxX, boxY, boxW, boxH, 12); g.fill(); g.stroke();
  } else {
   g.fillRect(boxX, boxY, boxW, boxH); g.strokeRect(boxX, boxY, boxW, boxH);
  }

  g.fillStyle = '#ffba67';
  g.font = 'bold 11px sans-serif';
  g.textAlign = 'left';
  g.fillText(currentLabel.slice(0, 36), boxX + 10, boxY + 18, boxW - 20);

  const availW = boxW - 18, availH = boxH - 30;
  let fontPx = 11, lines = [];
  for (let px = 12; px >= 6; px--) {
   const lns = wrapLines(g, currentText, availW, px);
   const lh = px + 2;
   const cols = lns.length * lh > availH ? 2 : 1;
   const colW = cols === 2 ? (availW - 8) / 2 : availW;
   const lnsCol = cols === 2 ? wrapLines(g, currentText, colW, px) : lns;
   const maxPerCol = Math.floor(availH / lh);
   if (lnsCol.length <= maxPerCol * cols || px === 6) {
    fontPx = px;
    lines = lnsCol;
    g.fillStyle = '#faf7ee';
    g.font = fontPx + 'px sans-serif';
    for (let i = 0; i < Math.min(lines.length, maxPerCol * cols); i++) {
     const col = Math.floor(i / maxPerCol);
     const row = i % maxPerCol;
     const lx = boxX + 9 + col * (colW + 8);
     const ly = boxY + 34 + row * lh;
     g.fillText(lines[i], lx, ly, colW);
    }
    break;
   }
  }
  g.restore();
 }

 window.GLS_LYRICS = {
  onTrack,
  onLyricsResult,
  draw,
  hasLyrics: () => !!(isEnabled() && currentText),
  clear: () => { currentKey = ''; currentText = ''; }
 };
})();
