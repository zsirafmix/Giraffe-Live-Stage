let title = '', currentTrack = { artist: '', title: '', year: null }, guest = null, trick = null, nextGuest = 0, nextTrick = 0, bag = [], lastAnimalKickAt = -Infinity;
let activeLineup = null, activeRoster = [];

function applyBandLineup(rawTitle, id3Meta) {
 if (!window.GLS_BANDS || !window.GLS_CHARS) return;
 const parsed = window.GLS_BANDS.parseTrackInfo(rawTitle, id3Meta);
 currentTrack = parsed;
 const audioState = window.GLS_AUDIO ? window.GLS_AUDIO.state : null;
 const lineup = window.GLS_BANDS.resolveLineup(parsed, typeof current !== 'undefined' ? current : null, null, audioState);
 const key = (lineup.matched ? lineup.matched.n : lineup.artistName || '') + '|' + (lineup.styleId || '') + '|' + lineup.members.map(m => m.primaryRole).join(',');
 const newRoster = window.GLS_CHARS.buildRoster(lineup, 0);
 activeLineup = lineup;
 const songKey = (rawTitle && rawTitle.trim()) ? rawTitle.trim() : (typeof current !== 'undefined' && current ? current.n : '');
 if (typeof notifySongForBackdrop === 'function') notifySongForBackdrop(songKey, lineup.styleId);
 if (window.GLS_COVER && (parsed.artist || parsed.title)) window.GLS_COVER.onTrack(parsed.artist, parsed.title);
 if (window.GLS_LYRICS && (parsed.artist || parsed.title)) window.GLS_LYRICS.onTrack(parsed.artist, parsed.title);

 if (window.GLS_TRANSITION && activeRoster.length && window.GLS_TRANSITION.state.artistKey && window.GLS_TRANSITION.state.artistKey !== key) {
  const now = performance.now() / 1000;
  window.GLS_TRANSITION.start(key, lineup.artistName, newRoster, now);
 } else {
  activeRoster = newRoster;
  if (window.GLS_TRANSITION) window.GLS_TRANSITION.state.artistKey = key;
 }

 const st = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
 if (window.GLS_PACKS && st.autoBand !== false && !st.randomBand && (parsed.artist || lineup.artistName)) {
  const lookupName = lineup.artistName || parsed.artist;
  window.GLS_PACKS.loadBandPack(lookupName).then(pack => {
   if (!pack || activeLineup !== lineup) return;
   if ((!lineup.matched || !lineup.matched.m || !lineup.matched.m.length) && Array.isArray(pack.members) && pack.members.length) {
    const packMembers = pack.members.map(m => ({
     name: m.name,
     primaryRole: m.role || 'lead_guitar',
     roles: m.roles || [m.role || 'lead_guitar'],
     altRoles: []
    }));
    const upgraded = window.GLS_CHARS.buildRoster({ artistName: pack.name, styleId: pack.styleId || lineup.styleId, style: lineup.style, members: packMembers }, 0);
    window.GLS_PACKS.attachPackToRoster(pack, upgraded);
    if (activeLineup === lineup) {
     newRoster.length = 0;
     for (const u of upgraded) newRoster.push(u);
    }
    return;
   }
   window.GLS_PACKS.attachPackToRoster(pack, newRoster);
  }).catch(() => {});
 }
}

window.onArtistDatabaseHit = function () {
 if (typeof statusNow !== 'undefined' && statusNow === 'playing') {
  applyBandLineup(title || (typeof $('titleText') !== 'undefined' ? $('titleText').textContent : ''), null);
 }
};

function songChanged(url, name) {
 if (typeof current !== 'undefined' && current && current.u[idx] === url && statusNow === 'playing') {
  const clean = (name || '').trim();
  const changed = title !== clean;
  title = clean;
  if ($('statusText')) $('statusText').textContent = clean ? ('● ÉLŐ ADÁS · ' + clean) : '● ÉLŐ ADÁS';
  if (changed && clean) applyBandLineup(clean, null);
 }
}

function resetShow() {
 title = '';
 currentTrack = { artist: '', title: '', year: null };
 guest = trick = null;
 lastAnimalKickAt = -Infinity;
 const now = performance.now() / 1000;
 fan = null;
 nextFan = now + 17 + Math.random() * 8;
 nextGuest = now + 8 + Math.random() * 7;
 nextTrick = now + 6 + Math.random() * 5;
 if (window.GLS_EVENTS) window.GLS_EVENTS.reset();
 if (window.GLS_TRANSITION) window.GLS_TRANSITION.reset();
 if (window.GLS_CROWD) window.GLS_CROWD.reset();
}

function marquee(t) {
 const radio = typeof current !== 'undefined' && current ? current.n : 'Helyi zene';
 const track = typeof current !== 'undefined' && current
  ? (title || (statusNow === 'playing' ? 'Élő adás' : $('statusText').textContent))
  : $('titleText').textContent;

 const hasLyrics = !!(window.GLS_LYRICS && window.GLS_LYRICS.hasLyrics && window.GLS_LYRICS.hasLyrics());
 const boxX = hasLyrics ? 10 : 145;
 const boxW = hasLyrics ? 606 : 610;
 const centerX = hasLyrics ? 313 : 450;
 const maxW = hasLyrics ? 576 : 580;
 const scrollX0 = hasLyrics ? 24 : 160;

 g.save();
 g.beginPath();
 if (g.roundRect) g.roundRect(boxX, 5, boxW, 74, 15);
 else g.rect(boxX, 5, boxW, 74);
 g.fillStyle = '#100d20ee';
 g.fill();
 g.clip();
 g.textAlign = 'center';
 g.fillStyle = '#ffba67';
 g.font = '900 25px sans-serif';
 g.fillText(radio, centerX, 33, maxW - 5);
 g.font = 'bold 24px sans-serif';
 g.fillStyle = cream;
 const w = g.measureText(track).width;
 if (w <= maxW) g.fillText(track, centerX, 65);
 else {
  g.textAlign = 'left';
  const x = scrollX0 - (t * 48) % (w + 90);
  g.fillText(track, x, 65);
  g.fillText(track, x + w + 90, 65);
 }
 g.restore();
}

function surprise(t) {
 const st = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
 const crazy = st.crazyLevel !== undefined ? Number(st.crazyLevel) : 1;
 const afreq = (st.animalFreq !== undefined ? st.animalFreq : 1) * (crazy === 0 ? 0 : 0.65 + crazy * 0.3);
 if (t >= nextGuest && afreq > 0.05 && !fan) {
  if (!bag.length) bag = animals.slice();
  const kind = bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
  const dir = pick([-1, 1]);
  const duration = 2.6 + Math.random() * 1.7;
  const humor = st.humorLevel !== undefined ? st.humorLevel : 1.0;
  let kickerId = null, kickTime = Infinity, kickX = 450;
  if (crazy > 0 && humor > 0.1 && (t - lastAnimalKickAt >= (crazy >= 4 ? 22 : 55)) && Math.random() < (0.20 + crazy * 0.05)) {
   const pool = (typeof activeRoster !== 'undefined' && activeRoster.length)
    ? activeRoster.filter(c => (c.activeRole || c.role) !== 'drums' && c.slotX >= 140 && c.slotX <= 760)
    : [];
   const kicker = pool.length ? pick(pool) : null;
   const targetX = kicker ? kicker.x : 363;
   const uKick = Math.max(0.28, Math.min(0.72, 0.5 + (targetX - 450) / (dir * 1130)));
   kickerId = kicker ? kicker.id : 1;
   kickTime = t + uKick * duration;
   kickX = 450 + dir * (uKick - 0.5) * 1130;
   lastAnimalKickAt = t;
  }
  guest = { kind, start: t, dir, duration, kickerId, kickTime, kickX };
  nextGuest = t + (19 + Math.random() * 27) / Math.max(0.25, afreq);
 }
 if (t >= nextTrick) {
  trick = { id: pick([0, 1, 3]), kind: pick(['spin', 'slide', 'bang']), start: t };
  nextTrick = t + 12 + Math.random() * 16;
 }
 if (trick && t - trick.start > 1.8) trick = null;
}

function stunt(i, t) {
 if (!trick || trick.id !== i) return 0;
 const u = Math.min(1, (t - trick.start) / 1.8), lift = Math.sin(u * Math.PI);
 if (trick.kind === 'spin') { g.translate(0, -82 * lift); g.rotate(4 * Math.PI * u * u * (3 - 2 * u)); }
 if (trick.kind === 'slide') { g.translate((i === 3 ? -1 : 1) * 85 * lift, 23 * lift); g.rotate(-0.8 * lift); }
 if (trick.kind === 'bang') return lift * Math.sin(u * 11 * Math.PI);
 return 0;
}

function locks(hair, swing) {
 for (const j of [-1, 1]) {
  const x = j * 53, end = j * 73 + swing;
  g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(j * 88, -77, x, 29, end, 91);
  g.quadraticCurveTo(end - j * 20, 86, j * 37, 73); g.lineTo(j * 41, 7); g.closePath();
  g.fillStyle = hair; g.fill();
  path([j * 18, -52, j * 51, -27, j * 54, 25, end - j * 7, 74], '#ffffff38', 4);
 }
 path([-48, -30, -32, -53, 9, -59, 45, -39, 57, -12, 8, -35, -42, -14], hair);
}

const animals = [
 ['cat', '#8594ac'], ['dog', '#c58650'], ['fox', '#ff752c'], ['rabbit', '#f2e7df'],
 ['pig', '#ff90a4'], ['cow', '#fff7e2'], ['sheep', '#fffbea'], ['horse', '#a45635'],
 ['giraffe', '#ffc552'], ['zebra', '#f7f5eb'], ['elephant', '#879cc8'], ['lion', '#f6b049'],
 ['tiger', '#ff8d2c'], ['panda', '#fdf8ed'], ['mouse', '#b4afc8'], ['deer', '#cc8549'],
 ['croc', '#78bf60'], ['turtle', '#80cd73'], ['duck', '#ffdd50'], ['penguin', '#253146']
];

function animalKickPose(t) {
 if (!guest || guest.kickerId == null) return 0;
 const elapsed = t - guest.kickTime;
 return Math.pow(Math.max(0, 1 - Math.abs(elapsed) / 0.30), 1.4);
}

function crossing(t) {
 if (!guest) return;
 const kicked = guest.kickerId != null && t >= guest.kickTime;
 const kdt = kicked ? (t - guest.kickTime) : 0;
 const u = (t - guest.start) / guest.duration;
 if (!kicked && u >= 1) { guest = null; return; }
 if (kicked && kdt > 1.2) { guest = null; return; }
 const [a, c] = guest.kind, dir = guest.dir, step = (t - guest.start) * 18, bob = Math.abs(Math.sin(step));
 const is = (...types) => types.includes(a), bird = is('duck', 'penguin'), long = is('horse', 'zebra', 'deer', 'giraffe');
 g.save();
 if (kicked) {
  const px = guest.kickX + dir * 720 * kdt;
  const py = 375 - 520 * kdt + 340 * kdt * kdt;
  if (px < -160 || px > 1060 || py > 520) { g.restore(); guest = null; return; }
  if (kdt < 0.28) {
   g.save(); g.globalAlpha = 1 - kdt / 0.28;
   for (let k = 0; k < 10; k++) {
    const angle = k * Math.PI / 5, r = 16 + kdt * 140;
    oval(guest.kickX + Math.cos(angle) * r, 355 + Math.sin(angle) * r, 4, 4, colors[k % 5]);
   }
   g.restore();
  }
  g.translate(px, py);
  g.scale(dir, 1);
  g.rotate(kdt * 11);
 } else {
  g.translate(450 + dir * (u - 0.5) * 1130, 375);
  g.scale(dir, 1);
  oval(0, 0, 45, 6, '#110e23a0');
  g.translate(0, -bob * (a === 'rabbit' ? 28 : 7));
 }
 const y = long ? -42 : -27;
 for (const j of [-1, 1]) for (const f of bird ? [1] : [-1, 1]) {
  const x = bird ? 0 : j * 20, d = Math.sin(step) * j * f * 15;
  path([x, y, x + d * 0.4, -13, x + d, -5 - Math.max(0, Math.cos(step) * j * f * 11)], f < 0 ? ink : bird ? '#ff8b38' : c, 9);
 }
 g.translate(0, y);
 if (!bird) {
  if (is('fox', 'dog', 'lion', 'horse', 'cat', 'tiger', 'mouse', 'zebra', 'croc')) {
   const tip = -27 + 9 * Math.sin(step * 0.5);
   path([-22, 0, -49, -9, -64, tip], is('horse', 'zebra') ? ink : c, is('fox', 'croc') ? 17 : a === 'mouse' ? 4 : 9);
   if (is('fox', 'lion')) oval(-64, tip, 8, 7, a === 'fox' ? cream : '#8b4627');
  } else oval(-32, -4, 9, 8, c);
 }
 oval(0, 0, bird ? 22 : 34, bird ? 24 : 19, c);
 if (is('penguin', 'duck')) oval(6, 2, 14, 18, cream);
 if (a === 'sheep') for (let k = 0; k < 9; k++) oval(26 * Math.cos(k * 0.7), 14 * Math.sin(k * 0.7), 11, 11, c);
 if (is('cow', 'giraffe', 'deer')) for (let k = 0; k < 3; k++) oval(-20 + k * 16, 6 * Math.cos(k * 3), a === 'cow' ? 9 : 5, 6, a === 'cow' ? ink : a === 'deer' ? cream : '#a65e2a');
 if (is('zebra', 'tiger')) for (let k = -22; k <= 16; k += 12) path([k, -15, k + 9, -15, k + 3, 11], ink);
 if (a === 'turtle') { oval(-5, -6, 32, 23, '#306546'); for (let k = -1; k <= 1; k++) oval(k * 17 - 6, -10, 7, 9, '#b3d066'); }
 if (bird) { g.save(); g.rotate(Math.sin(step) * 0.8); oval(-13, -3, 19, 8, a === 'duck' ? '#ffab32' : '#101326'); g.restore(); }
 const neck = a === 'giraffe' ? 66 : long ? 35 : bird ? 25 : is('croc', 'turtle') ? 5 : 15;
 if (long) { path([15, -5, 24, -neck], c, 20); path([8, -10, 16, -neck], a === 'zebra' ? ink : '#783831', 6); }
 g.translate(bird ? 11 : 30, -neck);
 if (a === 'lion') oval(0, 0, 27, 27, '#ac4521');
 if (a === 'deer') for (const j of [-1, 1]) path([j * 7, -11, j * 16, -28, j * 9, -34, j * 16, -28, j * 22, -37], cream, 4);
 if (a === 'giraffe') for (const j of [-1, 1]) path([j * 8, -10, j * 9, -24], '#995424', 6);
 if (!bird && !is('turtle', 'croc')) for (const j of [-1, 1]) {
  if (is('cat', 'fox', 'horse', 'zebra')) path([j * 17, -4, j * 18, -26, j * 2, -12], c);
  else if (a === 'rabbit') oval(j * 8, -23, 6, 20, c);
  else if (a === 'dog') oval(j * 15, 0, 7, 18, '#763f29');
  else oval(j * 13, -12, a === 'elephant' ? 15 : a === 'mouse' ? 11 : 7, a === 'elephant' ? 19 : 8, is('panda', 'cow') ? ink : a === 'mouse' ? '#ed98ab' : c);
 }
 oval(0, 0, 18, 17, a === 'sheep' ? ink : c);
 if (a === 'elephant') path([12, 5, 21, 21, 28, 12], c, 9);
 else if (bird) oval(18, 3, 11, 5, '#ff852a');
 else if (a === 'pig') { oval(12, 6, 10, 7, '#e25380'); for (const j of [9, 15]) oval(j, 6, 1.7, 3, ink); }
 else if (a === 'croc') { oval(18, 5, 24, 8, c); path([10, 6, 38, 6], ink, 2); }
 else if (a !== 'turtle') { oval(13, 6, long ? 15 : 9, 7, cream); oval(long ? 25 : 20, 4, 4, 3, ink); }
 if (a === 'panda') oval(5, -3, 9, 10, ink);
 oval(6, -4, 5, 6, 'white'); oval(8, -4, 3, 4, ink); g.restore();
}

let nextFan = Infinity, fan = null;
function fanCue(t) {
 const st = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
 const crazy = st.crazyLevel !== undefined ? Number(st.crazyLevel) : 1;
 if (fan && t - fan.start > 2.65) fan = null;
 if (crazy > 0 && !fan && t >= nextFan && !guest && !trick && (!moves[1] || moves[1].end < t)) {
  const singer = (activeRoster && activeRoster.find(c => (c.activeRole || c.role).includes('vocal'))) || (activeRoster && activeRoster[1]);
  const sx = singer ? singer.x : 363 + 38 * Math.sin(phase + 1);
  fan = { start: t, shirt: pick(colors), x: sx, kickerId: singer ? singer.id : 1 };
  nextFan = t + 35 + Math.random() * 40;
  nextGuest = Math.max(nextGuest, t + 3);
  nextTrick = Math.max(nextTrick, t + 3);
 }
}

function kickPose(t) {
 const elapsed = t - fan.start;
 return Math.pow(Math.max(0, 1 - Math.abs(elapsed - 1.55) / 0.32), 1.4);
}

function crowdSurf(t) {
 if (!fan) return;
 const time = t - fan.start, dt = time - 1.55, u = Math.max(0, Math.min(1, (time - 0.32) / 1.23));
 const contact = fan.x + 114;
 const x = dt < 0 ? contact + 45 * (1 - u) : contact + 565 * dt;
 const y = dt < 0 ? 402 - 106 * u - 570 * u * (1 - u) : 296 - 455 * dt + 328 * dt * dt;
 const lift = Math.sin(Math.min(1, time / 0.65) * Math.PI);
 for (const side of [-1, 1]) {
  const palm = 395 - 58 * lift;
  path([contact + 45 + side * 58, 430, contact + 45 + side * 39, palm], ink, 15);
  oval(contact + 45 + side * 39, palm, 10, 11, ink);
 }
 g.save(); g.translate(x, y);
 g.rotate(dt < 0 ? u * Math.PI * 2 : dt * 10);
 for (const j of [-1, 1]) {
  const wave = Math.sin(time * 17 + j) * 8;
  path([j * 8, 9, j * 15, 25, j * 24, 33 + wave], ink, 10);
  oval(j * 24, 33 + wave, 8, 5, cream);
  path([j * 12, -5, j * 25, -14, j * 31, -32 + wave], fan.shirt, 9);
  oval(j * 31, -32 + wave, 6, 6, '#ffb886');
 }
 oval(0, 1, 19, 21, ink); oval(0, 1, 16, 18, fan.shirt); word(0, 7, '★', 18, ink);
 oval(0, -26, 24, 23, ink); oval(0, -25, 21, 19, '#ffb886');
 path([-20, -34, -23, -53, -9, -45, 0, -59, 9, -45, 23, -51, 20, -34], fan.shirt);
 for (const j of [-1, 1]) oval(j * 8, -28, 3, 4, ink);
 path([-8, -20, 0, -16, 8, -20], ink, 3); g.restore();
 if (dt >= 0 && dt < 0.32) {
  g.save(); g.globalAlpha = 1 - dt / 0.32;
  for (let k = 0; k < 12; k++) {
   const angle = k * Math.PI / 6, r = 22 + dt * 152;
   oval(contact - 13 + Math.cos(angle) * r, 296 + Math.sin(angle) * r, 5, 5, colors[k % 5]);
  }
  g.restore();
 }
}
