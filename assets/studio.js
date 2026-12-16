(() => {
 const INK = '#161123';
 const CREAM = '#fff5d8';

 let studioEvent = null;
 let nextStudioEvent = 10;
 let lastClockAt = 0;
 let cachedClockStr = '00:00:00';

 const STUDIO_EVENTS = [
  { id: 'giraffe_window', dur: 4.0, label: 'Zsiráf az ablakban!' },
  { id: 'coffee_spill', dur: 3.2, label: 'Kávébaleset!' },
  { id: 'papers_fly', dur: 3.4, label: 'Repülő hírlapok!' },
  { id: 'cat_on_console', dur: 3.8, label: 'Stúdiócica a keverőn!' },
  { id: 'headphone_slip', dur: 3.0, label: 'Félrecsúszott fejhallgató!' },
  { id: 'chair_spin', dur: 2.8, label: 'Székpörgetés!' }
 ];

 function ell(g, x, y, rx, ry, col) {
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  g.fill();
 }

 function seg(g, x1, y1, x2, y2, col, w) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.lineCap = 'round';
  g.lineWidth = w;
  g.strokeStyle = col;
  g.stroke();
 }

 function rrect(g, x, y, w, h, r, fill, stroke, sw) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = sw || 3; g.strokeStyle = stroke; g.stroke(); }
 }

 function drawNeonSign(g, t, detail) {
  const flicker = Math.sin(t * 2.1) > -0.96 ? 1 : 0.68;
  g.save();
  rrect(g, 195, 86, 510, 48, 12, '#0e0b1c', '#47d3bb66', 2);
  g.textAlign = 'center';
  g.font = '900 28px sans-serif';
  if (detail === 'high') {
   g.globalAlpha = 0.28 * flicker;
   g.fillStyle = '#ff6b4a';
   g.fillText('GIRAFFE LIVE STAGE RADIO', 450, 120);
   g.strokeStyle = '#ff8059';
   g.lineWidth = 6;
   g.strokeText('GIRAFFE LIVE STAGE RADIO', 450, 120);
  }
  g.globalAlpha = flicker;
  g.fillStyle = '#ff9d76';
  g.fillText('GIRAFFE LIVE STAGE RADIO', 450, 120);
  g.globalAlpha = 0.9 * flicker;
  g.fillStyle = '#fff5d8';
  g.font = '900 28px sans-serif';
  g.fillText('GIRAFFE LIVE STAGE RADIO', 450, 119);
  g.restore();
 }

 function drawHost(g, cfg, t, talkAmount, turnDir, isSipping, eventState) {
  const { x, y, shirt, skin, hair, isFemale } = cfg;
  const spin = eventState && eventState.id === 'chair_spin' ? Math.cos(eventState.u * Math.PI * 4) : 1;
  const headSlip = eventState && eventState.id === 'headphone_slip' ? Math.sin(eventState.u * Math.PI) * 0.35 : 0;

  g.save();
  g.translate(x, y);
  g.scale(spin < 0 ? -1 : 1, 1);

  // Studio swivel chair back
  rrect(g, -44, -18, 88, 76, 18, '#282d3f', INK, 4);

  // Torso
  ell(g, 0, 26, 42, 50, INK);
  ell(g, 0, 26, 37, 45, shirt);
  // Collar
  g.fillStyle = CREAM;
  g.beginPath();
  g.moveTo(-14, -12); g.lineTo(0, 14); g.lineTo(14, -12);
  g.fill();

  // Gesturing / Coffee-sipping arms
  const gWave = talkAmount * Math.sin(t * 9 + cfg.id * 2) * 16;
  const sipLift = isSipping ? Math.sin(isSipping * Math.PI) : 0;
  // Outer arm (gestures when talking)
  const armDir = cfg.id === 0 ? -1 : 1;
  const gx = armDir * (44 + talkAmount * 14);
  const gy = 30 - gWave - talkAmount * 18;
  seg(g, armDir * 30, 8, armDir * 44, 28, shirt, 16);
  seg(g, armDir * 44, 28, gx, gy, shirt, 14);
  ell(g, gx, gy, 10, 10, skin);

  // Inner arm (on console or lifting coffee mug)
  const inDir = -armDir;
  const mx = inDir * (34 - sipLift * 18);
  const my = 42 - sipLift * 54;
  seg(g, inDir * 30, 8, inDir * 40, 30, shirt, 16);
  seg(g, inDir * 40, 30, mx, my, shirt, 14);
  ell(g, mx, my, 10, 10, skin);
  if (sipLift > 0.05) {
   // Lifted coffee mug
   rrect(g, mx - 9, my - 16, 18, 20, 4, CREAM, INK, 3);
  }

  // Head turning toward co-host
  g.save();
  g.translate(turnDir * 8, -44);
  g.rotate(turnDir * 0.14 + talkAmount * Math.sin(t * 7) * 0.06);

  if (isFemale) {
   ell(g, -36, 14, 22, 42, hair);
   ell(g, 36, 14, 22, 42, hair);
  }
  ell(g, 0, 0, 52, 50, INK);
  ell(g, 0, 0, 47, 45, skin);
  // Hair top
  ell(g, 0, -30, 48, 22, hair);
  if (isFemale) {
   ell(g, -28, -22, 20, 16, hair);
   ell(g, 28, -22, 20, 16, hair);
  }

  // Headphones
  g.save();
  g.rotate(headSlip);
  g.beginPath();
  g.arc(0, -4, 52, Math.PI * 1.05, Math.PI * 1.95);
  g.lineWidth = 8;
  g.strokeStyle = '#383d54';
  g.stroke();
  for (const j of [-1, 1]) {
   ell(g, j * 51, 2, 11, 18, '#ff8059');
   ell(g, j * 51, 2, 7, 13, INK);
  }
  g.restore();

  // Eyes (glancing toward co-host)
  const lookX = turnDir * 4;
  for (const j of [-1, 1]) {
   ell(g, j * 16 + lookX, -2, 13, 15, CREAM);
   ell(g, j * 16 + lookX * 1.5, -1, 5, 7, INK);
  }

  // Speech-synced mouth
  const mouthH = sipLift > 0.5 ? 5 : 3 + talkAmount * 11;
  ell(g, turnDir * 4, 26, 10 + talkAmount * 4, mouthH, INK);
  if (talkAmount > 0.35) ell(g, turnDir * 4, 29, 6, 3, '#ee4d62');

  g.restore();
  g.restore();
 }

 function drawStudio(g, t, audio, stationName, detail, allowEvents) {
  const e = audio ? audio.beat : 0.2;
  const mouth = audio ? audio.mouthOpen : 0.3;
  const vuL = audio ? audio.vuLeft : 0.4;
  const vuR = audio ? audio.vuRight : 0.35;

  // Update occasional studio humorous events
  if (allowEvents) {
   if (studioEvent && t >= studioEvent.start + studioEvent.spec.dur) studioEvent = null;
   if (!studioEvent && t >= nextStudioEvent) {
    const spec = STUDIO_EVENTS[Math.floor(Math.random() * STUDIO_EVENTS.length)];
    studioEvent = { spec, id: spec.id, start: t, u: 0, hostIdx: Math.random() < 0.5 ? 0 : 1 };
    nextStudioEvent = t + 14 + Math.random() * 14;
   }
   if (studioEvent) studioEvent.u = Math.min(1, (t - studioEvent.start) / studioEvent.spec.dur);
  }

  // Studio backdrop
  const bg = g.createLinearGradient(0, 0, 0, 430);
  bg.addColorStop(0, '#18142b');
  bg.addColorStop(1, '#36233d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 900, 430);

  // Acoustic foam wall tiles
  if (detail !== 'low') {
   g.fillStyle = '#ffffff0a';
   for (let wx = 30; wx < 870; wx += 44) {
    for (let wy = 72; wy < 280; wy += 40) {
     g.fillRect(wx, wy, 34, 30);
    }
   }
  }

  // Studio glass window on left-center showing night sky & occasional giraffe
  rrect(g, 36, 92, 134, 146, 12, '#0d152a', '#48506b', 4);
  if (detail !== 'low') {
   ell(g, 64, 118, 2, 2, CREAM);
   ell(g, 132, 130, 2, 2, CREAM);
   ell(g, 96, 112, 1.5, 1.5, CREAM);
  }
  if (studioEvent && studioEvent.id === 'giraffe_window') {
   const gu = Math.sin(studioEvent.u * Math.PI);
   g.save();
   g.beginPath();
   g.rect(38, 94, 130, 142);
   g.clip();
   const gy = 250 - gu * 115;
   seg(g, 92, 260, 102, gy, '#ffc552', 22);
   ell(g, 106, gy - 4, 20, 14, '#ffc552');
   ell(g, 114, gy - 8, 4, 5, INK);
   ell(g, 96, gy - 20, 4, 10, '#995424');
   g.restore();
  }

  // Mandatory large glowing neon sign in background
  drawNeonSign(g, t, detail);

  // Right-side wall panel: ON AIR lamp + Digital Clock + Station Name
  const onAirPulse = 0.72 + 0.28 * Math.sin(t * 5);
  rrect(g, 728, 92, 136, 42, 10, `rgba(230, 45, 65, ${onAirPulse})`, INK, 3);
  g.textAlign = 'center';
  g.fillStyle = CREAM;
  g.font = '900 18px sans-serif';
  g.fillText('● ON AIR', 796, 119);

  // Digital Clock (prefer Android OS localTime() to bypass WebView UTC timezone quirks)
  rrect(g, 728, 142, 136, 36, 8, '#0c1018', '#353b4e', 3);
  const nowMs = Date.now();
  if (!lastClockAt || nowMs - lastClockAt >= 200) {
   lastClockAt = nowMs;
   if (window.Native && window.Native.localTime) {
    try { cachedClockStr = window.Native.localTime() || cachedClockStr; } catch (e) {}
   } else {
    const d = new Date(nowMs);
    const pad = n => (n < 10 ? '0' : '') + n;
    cachedClockStr = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
   }
  }
  const clockStr = cachedClockStr;
  g.fillStyle = '#47d3bb';
  g.font = 'bold 19px monospace';
  g.fillText(clockStr, 796, 166);

  // Studio Station Display
  rrect(g, 728, 186, 136, 48, 8, '#141928', '#353b4e', 3);
  g.fillStyle = '#ffba67';
  g.font = 'bold 12px sans-serif';
  g.fillText('ÁLLOMÁS', 796, 203);
  g.fillStyle = CREAM;
  g.font = 'bold 13px sans-serif';
  g.fillText(stationName || 'Giraffe FM', 796, 223, 124);

  // Conversational turn-taking & coffee sipping between the two hosts
  const activeSpeaker = Math.floor(t / 4.4) % 2;
  const talk0 = activeSpeaker === 0 ? Math.max(0.18, mouth) : 0.04;
  const talk1 = activeSpeaker === 1 ? Math.max(0.18, mouth) : 0.04;
  const sipCycle = (t % 19);
  const sip0 = activeSpeaker === 1 && sipCycle > 2 && sipCycle < 5 ? (sipCycle - 2) / 3 : 0;
  const sip1 = activeSpeaker === 0 && sipCycle > 11 && sipCycle < 14 ? (sipCycle - 11) / 3 : 0;

  drawHost(g, { id: 0, x: 310, y: 232, shirt: '#47d3bb', skin: '#ffba82', hair: '#3a2a1d', isFemale: false }, t, talk0, activeSpeaker === 0 ? 1 : 0.7, sip0, studioEvent && studioEvent.hostIdx === 0 ? studioEvent : null);
  drawHost(g, { id: 1, x: 590, y: 232, shirt: '#fa80b3', skin: '#fdd1ac', hair: '#6f3022', isFemale: true }, t, talk1, activeSpeaker === 1 ? -1 : -0.7, sip1, studioEvent && studioEvent.hostIdx === 1 ? studioEvent : null);

  // Studio desk & mixing console
  rrect(g, 118, 286, 664, 144, 18, '#232738', INK, 4);
  rrect(g, 136, 294, 628, 16, 6, '#383e54');

  // Two Studio Computers / Monitors
  for (const [mx, waveShift] of [[156, 0], [652, 2]]) {
   rrect(g, mx, 228, 92, 58, 8, '#101420', '#5a627d', 3);
   g.fillStyle = '#47d3bb';
   for (let b = 0; b < 11; b++) {
    const bh = 6 + (0.3 + e * 0.7) * 28 * Math.abs(Math.sin(t * 7 + b + waveShift));
    g.fillRect(mx + 10 + b * 7, 276 - bh, 4, bh);
   }
   g.fillStyle = '#5a627d';
   g.fillRect(mx + 38, 286, 16, 10);
  }

  // Boom-arm studio microphones
  seg(g, 240, 292, 292, 232, '#8b93ad', 5);
  ell(g, 298, 228, 13, 10, INK);
  ell(g, 298, 228, 8, 6, '#ff8059');

  seg(g, 660, 292, 608, 232, '#8b93ad', 5);
  ell(g, 602, 228, 13, 10, INK);
  ell(g, 602, 228, 8, 6, '#ff8059');

  // Coffee mugs on desk (when not currently lifted)
  if (!sip0) {
   rrect(g, 350, 268, 20, 22, 4, CREAM, INK, 3);
   if (detail !== 'low') seg(g, 358, 262, 362 + Math.sin(t * 3) * 4, 248, '#ffffff55', 2);
  }
  if (!sip1) {
   rrect(g, 530, 268, 20, 22, 4, '#ffd659', INK, 3);
   if (detail !== 'low') seg(g, 538, 262, 542 + Math.cos(t * 3) * 4, 248, '#ffffff55', 2);
  }

  // Mixing Console (center) + Working VU Meters
  rrect(g, 384, 314, 132, 96, 10, '#171a26', '#48506b', 3);
  for (let s = 0; s < 5; s++) {
   const fx = 398 + s * 24;
   g.fillStyle = '#0e1018';
   g.fillRect(fx, 324, 6, 46);
   const fy = 330 + (Math.sin(t * 2.5 + s) * 0.5 + 0.5) * 28;
   rrect(g, fx - 5, fy, 16, 8, 2, s === 2 ? '#ff8059' : '#47d3bb');
  }

  // Working Left/Right VU Level Meters
  for (const [vx, val] of [[186, vuL], [556, vuR]]) {
   rrect(g, vx, 326, 160, 56, 8, '#10121a', '#353b4e', 3);
   const bars = 12;
   const lit = Math.round(val * bars);
   for (let b = 0; b < bars; b++) {
    const col = b < 7 ? '#47d3bb' : b < 10 ? '#f5ba40' : '#fa604e';
    g.fillStyle = b < lit ? col : '#262b3b';
    g.fillRect(vx + 10 + b * 12, 338, 9, 32);
   }
  }

  // Studio Event overlays (cat, flying papers, coffee spill)
  if (studioEvent) {
   const u = studioEvent.u;
   if (studioEvent.id === 'cat_on_console') {
    const cx = 140 + u * 620;
    const cy = 282 - Math.abs(Math.sin(u * 18)) * 6;
    ell(g, cx, cy, 20, 12, '#ff752c');
    ell(g, cx + 18, cy - 8, 10, 10, '#ff752c');
    seg(g, cx - 18, cy - 2, cx - 32, cy - 18, '#ff752c', 6);
   } else if (studioEvent.id === 'papers_fly') {
    for (let p = 0; p < 6; p++) {
     const px = 380 + Math.sin(u * 6 + p) * 140;
     const py = 260 - Math.sin(u * Math.PI) * (90 + p * 18);
     rrect(g, px, py, 22, 16, 2, CREAM, INK, 2);
    }
   } else if (studioEvent.id === 'coffee_spill') {
    const sx = studioEvent.hostIdx === 0 ? 360 : 540;
    for (let d = 0; d < 5; d++) {
     ell(g, sx + (d - 2) * 10, 272 - Math.sin(u * Math.PI) * 35 + d * 4, 4, 4, '#6f3022');
    }
   }
  }
 }

 window.GLS_STUDIO = {
  STUDIO_EVENTS,
  draw: drawStudio
 };
})();
