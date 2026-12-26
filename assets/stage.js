const g = $('c').getContext('2d'), ink = '#161123', cream = '#fff5d8', colors = ['#fa604e', '#f5ba40', '#47d3bb', '#a088ff', '#fa80b3'], pick = a => a[Math.floor(Math.random() * a.length)];
const STAGE_BG_FILES = {
 rock: 'stage_bg.jpg',
 electro: 'stage_bg_electro.jpg',
 club: 'stage_bg_club.jpg',
 fest: 'stage_bg_fest.jpg'
};
const stageBgCache = {};
function getBackdrop(family) {
 const key = STAGE_BG_FILES[family] ? family : 'rock';
 if (!stageBgCache[key]) {
  const img = new Image();
  const entry = { img, ready: false };
  img.onload = () => { entry.ready = true; };
  img.src = STAGE_BG_FILES[key];
  stageBgCache[key] = entry;
 }
 return stageBgCache[key];
}
getBackdrop('rock');
function backdropFamily(styleId) {
 if (['techno', 'trance', 'dnb', 'synthpop', 'disco'].includes(styleId)) return 'electro';
 if (['jazz', 'blues', 'classical', 'acoustic', 'country'].includes(styleId)) return 'club';
 if (['pop', 'reggae', 'latin', 'hiphop', 'hungarian_folk', 'mulatos', 'ska'].includes(styleId)) return 'fest';
 return 'rock';
}
let bgStyleId = null, bgSongCount = 0, lastBgSongKey = '';
let autoBgSlot = 0, nextAutoBgAt = 28, lastAutoBgVenueId = '', autoBgFlashUntil = -Infinity;
function stepAutoBackdrop(t, force) {
 const st = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
 if (st.venueId && st.venueId !== 'auto') return null;
 if (!force && t < nextAutoBgAt) return null;
 nextAutoBgAt = t + 28 + Math.random() * 14;
 autoBgSlot++;
 autoBgFlashUntil = t + 0.7;
 if (window.GLS_VENUES) {
  const baseStyle = bgStyleId || (activeLineup && activeLineup.styleId) || 'hard_rock';
  const useAll = (autoBgSlot % 3 === 0);
  const pool = useAll ? window.GLS_VENUES.VENUE_LIST : window.GLS_VENUES.VENUE_LIST.filter(v => v.styleTags.includes(baseStyle));
  const checkPool = pool.length > 1 ? pool : window.GLS_VENUES.VENUE_LIST;
  for (let k = 0; k < checkPool.length; k++) {
   const styleArg = (pool.length <= 1 || useAll) ? '__all__' : baseStyle;
   const cand = window.GLS_VENUES.pickVenueForSong(styleArg, (lastBgSongKey || baseStyle) + '#auto:' + autoBgSlot, 'auto');
   if (cand && cand.id !== lastAutoBgVenueId) {
    lastAutoBgVenueId = cand.id;
    return cand;
   }
   autoBgSlot++;
  }
 }
 return null;
}
function notifySongForBackdrop(songKey, styleId) {
 if (!styleId) return;
 if (!bgStyleId) {
  bgStyleId = styleId;
  lastBgSongKey = songKey || '';
  bgSongCount = 0;
  return;
 }
 if (songKey && songKey !== lastBgSongKey) {
  lastBgSongKey = songKey;
  bgSongCount++;
  if (bgSongCount >= 3) {
   bgStyleId = styleId;
   bgSongCount = 0;
  }
 }
}
let band, beat = 0;
let lastHit = -Infinity, average = 0, previous = 0, intervals = [], hit = 0, moves = [], fast = false, phase = 0, stamp = 0;
let activeChoreo = null, nextChoreoAt = 16, recentMoveIds = [], shuffleCount = 0;
let lastFrameMs = 0, studioBlend = 0;

function shuffle() {
 shuffleCount++;
 band = Array.from({ length: 4 }, () => [pick(colors), pick(['#b7714e', '#ffba82', '#fdd1ac', '#854a38']), pick([ink, '#6f3022', '#f6af4c', '#ee4d62']), Math.floor(Math.random() * 5)]);
 band[pick([0, 1, 3])][3] = 4;
 if (window.GLS_BANDS && window.GLS_CHARS) {
  const lineup = window.GLS_BANDS.resolveLineup(typeof currentTrack !== 'undefined' ? currentTrack : null, typeof current !== 'undefined' ? current : null);
  activeLineup = lineup;
  activeRoster = window.GLS_CHARS.buildRoster(lineup, shuffleCount);
 }
}
shuffle();

function box(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function oval(x, y, w, h, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); }
function path(p, c, w = 0) { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); if (w) { g.lineJoin = g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = c; g.stroke(); } else { g.fillStyle = c; g.fill(); } }
function word(x, y, s, z, c) { g.textAlign = 'center'; g.fillStyle = c; g.font = '900 ' + z + 'px sans-serif'; g.fillText(s, x, y); }

function resetTempo() {
 lastHit = -Infinity; average = previous = hit = phase = stamp = beat = 0;
 intervals = []; moves = []; fast = false;
 activeChoreo = null;
 nextChoreoAt = performance.now() / 1000 + 14;
 if (window.GLS_AUDIO) window.GLS_AUDIO.reset();
}
resetTempo();

function pulse(t) {
 const gap = t - lastHit;
 if (gap < 0.24) return;
 if (gap > 0.95) intervals = [];
 else intervals.push(gap);
 if (intervals.length > 7) intervals.shift();
 lastHit = t;
 const period = intervals.slice().sort((a, b) => a - b)[Math.floor(intervals.length / 2)];
 fast = intervals.length >= 4 && period <= (fast ? 0.49 : 0.45) && intervals.filter(x => Math.abs(x - period) < 0.085).length >= 3;
 if (fast) {
  const order = [0, 3, 1, 3, 0, 1], id = order[hit % 6], flip = hit % 4 === 0;
  if (!moves[id] || moves[id].end < t) {
   moves[id] = { start: t, end: t + (flip ? 0.69 : 0.41), flip };
  }
  hit++;
 }
}

function dance(t, live) {
 if (!live) return;
 const triggered = window.GLS_AUDIO ? window.GLS_AUDIO.update(t, live, react, typeof current !== 'undefined' ? current : null) : false;
 if (triggered) {
  // Keep legacy pulse/moves behavior synchronized for tests & fast cueing
  const prevFast = fast;
  pulse(t);
  if (!prevFast && window.GLS_AUDIO && window.GLS_AUDIO.state.fast) fast = true;
 } else if (window.GLS_AUDIO) {
  beat = window.GLS_AUDIO.state.beat;
  fast = window.GLS_AUDIO.state.fast;
  phase = window.GLS_AUDIO.state.phase;
 }
}

// Legacy musician renderer preserved for test.cjs direct calls
function musician(x, y, i, role, t, e) {
 const [shirt, skin, hair, h] = band[i % band.length], s = Math.sin(t * 12 + i) * e; g.save(); const active = statusNow === 'playing' && $('mode').selectedIndex === 0;
 const kicking = active && i === 1 && fan;
 const drum = role === 'drum', move = active && !kicking && (!trick || trick.id !== i) && moves[i];
 const u = move ? Math.min(1, Math.max(0, (t - move.start) / (move.end - move.start))) : 0;
 const arc = 4 * u * (1 - u), jump = arc * (move && move.flip ? 96 : 62);
 const stride = active ? Math.sin(phase + i * 0.65) : 0;
 const dx = kicking ? fan.x - x : stride * (drum ? 12 : i === 1 ? 38 : 46);
 g.translate(x + dx, y);
 oval(0, 104, 75 - arc * 25, 12 - arc * 4, '#100d20');
 g.translate(0, -jump);
 const wild = active ? stunt(i, t) : 0;
 if (move && move.flip && u < 1) g.rotate((i === 3 ? -1 : 1) * Math.PI * 2 * u * u * (3 - 2 * u));
 for (const j of [-1, 1]) {
  if (kicking && j === 1) {
   const k = kickPose(t);
   path([18, 53, 24 + 30 * k, 75 - 37 * k, 27 + 54 * k, 96 - 57 * k, 42 + 52 * k, 96 - 63 * k], ink, 22);
   path([42 + 52 * k, 92 - 63 * k, 42 + 52 * k, 101 - 63 * k], cream, 4);
   continue;
  }
  const foot = 96 - arc * 24 - (active && !drum ? Math.max(0, j * Math.cos(phase * 2)) * 10 : 0);
  path([j * 18, 53, j * (22 + arc * 21), 72, j * 27, foot, j * 42, foot], ink, 22);
 }
 g.translate(0, -e * 9); oval(0, 31, 44, 55, ink); oval(0, 30, 39, 48, shirt); path([-19, 4, 0, 40, 19, 4], ink);
 g.save(); g.translate(0, -43); g.rotate(s * 0.17 + wild * 0.72);
 oval(0, 0, 60, 57, ink); oval(0, 0, 55, 52, skin);
 if (h === 4) locks(hair, Math.sin(t * 7 + i) * e * 22 + wild * 43);
 if (h === 0) path([-58, 13, -68, -37, -41, -34, -43, -72, -19, -54, 5, -81, 19, -49, 55, -60, 57, 8, 27, -26, -39, -18], hair);
 if (h === 1) { oval(0, -36, 58, 28, hair); box(-57, -38, 114, 20, shirt); box(-58, -24, 133, 9, ink); }
 if (h === 2) for (let k = 0; k < 8; k++) oval(54 * Math.cos(k * 0.55 - 0.38), -49 * Math.sin(k * 0.55 - 0.38), 21, 22, hair);
 if (h === 3) { path([-16, -42, -23, -89, 0, -66, 18, -92, 19, -43], hair); oval(0, 33, 45, 24, hair); }
 for (const j of [-1, 1]) { oval(j * 18, 2, 17, 20, cream); oval(j * 16, 3, 5, 8, ink); }
 if (i === 0) { box(-47, -9, 94, 8, ink); for (const j of [-1, 1]) oval(j * 22, 2, 22, 14, ink); }
 oval(0, 32, 12, role === 'mic' ? 4 + e * 10 : 4, ink); g.restore();
 for (const j of [-1, 1]) { const end = role === 'drum' ? 25 + s * 23 * j : 42 + s * 9; path([j * 32, 19, j * 51, 37, j * 35, end], shirt, 19); oval(j * 35, end, 11, 11, skin); if (role === 'drum') path([j * 35, end, j * 70, end - 39], cream, 5); }
 if (role === 'drum') { g.translate(-dx, e * 9); oval(0, 78, 54, 51, cream); oval(0, 78, 48, 45, ink); word(0, 89, 'oli', 33, shirt); for (const j of [-1, 1]) { box(j * 68, 31, 4, 70, cream); oval(j * 68, 30, 29, 6, '#ffd659'); } }
 if (role === 'guitar') { g.rotate(s * 0.08); oval(-22, 58, 38, 31, ink); oval(-22, 58, 34, 27, cream); path([-20, 58, 81, 8], ink, 15); path([-20, 58, 81, 8], '#cc8048', 6); oval(80, 8, 14, 8, cream); oval(-19, 56 + s * 13, 12, 11, skin); oval(42, 27, 11, 11, skin); }
 if (role === 'mic') { path([25, 107, 25, 0, 4, -9], '#a79ab8', 5); oval(5, -9, 12, 10, ink); oval(25, 15, 12, 12, skin); }
 g.restore();
}

function updateCharacterPhysics(c, targetX, dt, t, pose) {
 // Smooth velocity + acceleration towards targetX + prevent overlap
 const dx = targetX - c.x;
 const accel = dx * 18 - c.vx * 6.5;
 c.vx += accel * dt;
 c.x += c.vx * dt;

 // Physical spring-pendulum hair inertia reacting to movement, jumps, flips, headbang
 const force = -c.vx * 0.012 + (pose.headRoll || 0) * 1.8 + (pose.fullRot ? Math.sin(pose.fullRot) * 2.2 : 0) + (pose.jump ? pose.jump * 0.01 : 0);
 const spring = (force - c.hairAngle) * 26 - c.hairVel * 5.2;
 c.hairVel += spring * dt;
 c.hairAngle += c.hairVel * dt;
}

function resolveHorizontalCollisions(roster) {
 const minSep = roster.length > 7 ? 56 : 74;
 const sorted = roster.slice().sort((a, b) => a.x - b.x);
 for (let i = 1; i < sorted.length; i++) {
  const a = sorted[i - 1], b = sorted[i];
  if (Math.abs(a.slotY - b.slotY) < 25) {
   const diff = b.x - a.x;
   if (diff < minSep && diff > -200) {
    const push = (minSep - diff) * 0.35;
    a.x -= push;
    b.x += push;
   }
  }
 }
}

function computeMemberPose(c, idx, total, t, e, active, audio, intensityScale, tr) {
 const role = c.activeRole || c.role;
 const isDrum = role === 'drums' || role === 'percussion' || role === 'keyboards' || role === 'piano' || role === 'dj';
 let pose = {
  pelvisX: 0,
  pelvisY: 0,
  jump: 0,
  torsoLean: 0,
  headRoll: 0,
  fullRot: 0,
  flipX: 1,
  lFoot: { x: -28, y: 96 },
  rFoot: { x: 28, y: 96 }
 };

 if (active) {
  // Natural continuous groove sway + step
  const sway = Math.sin(phase + idx * 0.65);
  const stepLift = !isDrum ? Math.max(0, Math.cos(phase * 2 + idx)) * 10 : 0;
  pose.pelvisX = sway * (isDrum ? 8 : total > 6 ? 20 : 34) * intensityScale;
  pose.lFoot = { x: -28, y: 96 - stepLift };
  pose.rFoot = { x: 28, y: 96 - Math.max(0, -Math.cos(phase * 2 + idx)) * 10 };
  pose.headRoll = Math.sin(t * 6 + idx) * (audio.isSpeech ? 0.04 : 0.14 * e * intensityScale);
  const intel = window.AudioIntelligence;
  if (intel && !audio.isSpeech) {
   if (role === 'drums' && intel.drums) {
    pose.torsoLean += (intel.drums.kick || 0) * 0.14 - (intel.drums.snare || 0) * 0.10;
    pose.headRoll += (intel.drums.hihat || 0) * 0.10 * Math.sin(t * 14);
   } else if (role === 'bass' && intel.instruments) {
    const bAct = intel.instruments.bass || 0;
    pose.pelvisY = (pose.pelvisY || 0) + bAct * 8 * Math.sin(t * 6);
   } else if (role.includes('guitar') && intel.soloInstrument === 'guitar') {
    pose.torsoLean -= 0.18 * (intel.soloConfidence || 0.7);
    pose.jump = (pose.jump || 0) + 14 * Math.abs(Math.sin(t * 5));
   } else if (role.includes('vocal')) {
    const isSinging = ['singing', 'rap', 'opera', 'metalGrowl'].includes(intel.vocalType);
    if (!isSinging) pose.headRoll *= 0.45;
   }
  }

  // Crowd surfer or occasional animal kick override
  if (fan && c.id === fan.kickerId) {
   const k = kickPose(t);
   pose.pelvisX = fan.x - c.slotX;
   pose.rFoot = { x: 32 + 54 * k, y: 96 - 68 * k };
  } else if (guest && guest.kickerId === c.id && Math.abs(t - guest.kickTime) < 0.32) {
   const k = animalKickPose(t);
   pose.rFoot = { x: (guest.dir > 0 ? 32 : -32) + guest.dir * 54 * k, y: 96 - 68 * k };
   pose.torsoLean = -guest.dir * 0.22 * k;
  } else if (activeChoreo && t < activeChoreo.end) {
   const cu = Math.min(1, Math.max(0, (t - activeChoreo.start) / activeChoreo.spec.duration));
   Object.assign(pose, activeChoreo.spec.evalMember(c, idx, total, cu));
  } else if (!audio.isSpeech) {
   // Pick universal move from GLS_MOVES
   if ((!c.move || t >= c.move.end) && window.GLS_MOVES && Math.random() < (audio.fast ? 0.08 : 0.03) * intensityScale) {
    const spec = window.GLS_MOVES.pickMove(c, audio, recentMoveIds);
    const dur = spec.duration / Math.max(0.7, Math.min(1.3, intensityScale));
    c.move = { spec, start: t, end: t + dur };
    c.moveCooldowns[spec.id] = t + dur + spec.cooldown;
    recentMoveIds.push(spec.id);
    if (recentMoveIds.length > 12) recentMoveIds.shift();
   }
   if (c.move && t < c.move.end) {
    const mu = Math.min(1, Math.max(0, (t - c.move.start) / (c.move.end - c.move.start)));
    const mp = c.move.spec.evalPose(mu, audio, c);
    if (mp) {
     Object.assign(pose, mp);
     if (pose.jump) pose.jump *= intensityScale;
    }
   }
  }
 }

 if (window.GLS_EVENTS) pose = window.GLS_EVENTS.applyCharOverride(c, pose, t);
 if (window.GLS_TRANSITION) pose = window.GLS_TRANSITION.applyPose(c, pose, tr);

 const stNow = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
 const vId = stNow.venueId || 'auto';
 const curStyle = bgStyleId || (activeLineup && activeLineup.styleId) || 'hard_rock';
 const activeVenue = window.GLS_VENUES ? window.GLS_VENUES.pickVenueForSong(curStyle, lastBgSongKey, vId) : null;
 if (activeVenue && active) {
  if (activeVenue.zeroGravity) {
   pose.jump = (pose.jump || 0) + 28 + Math.sin(t * 2.1 + idx) * 18;
   pose.torsoLean += Math.sin(t * 1.4 + idx) * 0.14;
  } else if (activeVenue.lowGravity && pose.jump) {
   pose.jump *= 1.4;
  } else if (activeVenue.underwater) {
   pose.jump = (pose.jump || 0) + 10 + Math.sin(t * 2.3 + idx) * 8;
   pose.torsoLean += Math.sin(t * 1.6 + idx) * 0.08;
  }
  if (activeVenue.shipRoll) {
   pose.pelvisY = (pose.pelvisY || 0) + (c.slotX - 450) * Math.sin(t * 1.4) * 0.025;
  }
 }
 return pose;
}

function frame(ms) {
 const st = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
 const targetFps = window.GLS_SETTINGS ? window.GLS_SETTINGS.effectiveFps() : 60;
 if (targetFps <= 30 && ms - lastFrameMs < 31) {
  requestAnimationFrame(frame);
  return;
 }
 const dtFrame = lastFrameMs ? Math.min(0.1, (ms - lastFrameMs) / 1000) : 0.016;
 lastFrameMs = ms;

 const t = ms / 1000;
 const m = $('mode').selectedIndex;
 const live = statusNow === 'playing';
 const detail = window.GLS_SETTINGS ? window.GLS_SETTINGS.effectiveDetail() : 'high';
 const effectsOn = st.stageEffects !== false;
 const styleSpec = activeLineup && activeLineup.style ? activeLineup.style : null;
 const styleMotion = styleSpec && styleSpec.motionScale ? styleSpec.motionScale : 1.0;
 const intensityScale = (st.motionIntensity !== undefined ? st.motionIntensity : 1.0) * styleMotion;

 dance(t, live);
 const audio = window.GLS_AUDIO ? window.GLS_AUDIO.state : { beat, solo: null, intensity: 0.5, isSpeech: false, autoStudio: false, fast };
 const e = beat;

 // Smooth crossfade between Concert and Radio Studio (instant on manual Studio select, smooth fade on auto)
 const wantStudio = m === 1 ? 1 : (m === 0 && live && st.autoStudio !== false && audio.autoStudio) ? 1 : 0;
 if (m === 1) studioBlend = 1;
 else if (m === 2) studioBlend = 0;
 else studioBlend += (wantStudio - studioBlend) * Math.min(1, dtFrame * 2.5);

 const bgId = bgStyleId || (activeLineup && activeLineup.styleId) || 'hard_rock';
 const bgSpec = (window.GLS_STYLES && window.GLS_STYLES.STYLES[bgId]) || styleSpec;
 if (live && m === 0 && studioBlend < 0.98) {
  stepAutoBackdrop(t, false);
 }
 let activeVenue = null;
 if (window.GLS_VENUES) {
  const basePool = window.GLS_VENUES.VENUE_LIST.filter(v => v.styleTags.includes(bgId));
  const useAll = autoBgSlot > 0 && (basePool.length <= 1 || autoBgSlot % 3 === 0);
  const vStyle = useAll ? '__all__' : bgId;
  const vSeed = autoBgSlot > 0 ? ((lastBgSongKey || bgId) + '#auto:' + autoBgSlot) : lastBgSongKey;
  activeVenue = window.GLS_VENUES.pickVenueForSong(vStyle, vSeed, st.venueId);
  if (activeVenue) lastAutoBgVenueId = activeVenue.id;
 }

 if (m === 0 && studioBlend < 0.98) {
  // Genre- & venue-adaptive concert stage backdrop (updates at most every 3 songs)
  const dj = typeof current !== 'undefined' && current && /house|techno|dance|trance|electro/i.test(current.t) && !current.r;
  const topCol = bgSpec ? bgSpec.bgTop : '#1c1738';
  const botCol = bgSpec ? bgSpec.bgBot : (dj ? '#0c7379' : '#863765');
  const bgEntry = getBackdrop(backdropFamily(bgId));

  if (activeVenue && window.GLS_VENUES) {
   window.GLS_VENUES.drawBackdrop(g, activeVenue, t, e, detail, bgSpec);
   if (activeVenue.id === 'festival' && bgEntry && bgEntry.ready && bgEntry.img.naturalWidth > 0 && detail !== 'low') {
    g.save();
    g.globalAlpha = 0.24;
    g.drawImage(bgEntry.img, 0, -46, 900, 476);
    g.restore();
   }
  } else if (bgEntry && bgEntry.ready && bgEntry.img.naturalWidth > 0) {
   g.drawImage(bgEntry.img, 0, -46, 900, 476);
   g.save();
   g.globalAlpha = detail === 'low' ? 0.22 : 0.28;
   box(0, 0, 900, 430, botCol);
   if (detail !== 'low') {
    g.globalCompositeOperation = 'screen';
    const glow = g.createRadialGradient(450, 360, 20, 450, 360, 420);
    glow.addColorStop(0, botCol);
    glow.addColorStop(1, 'transparent');
    g.globalAlpha = 0.20 + e * 0.22;
    box(0, 180, 900, 250, glow);
   }
   g.restore();
  } else if (detail === 'low') {
   box(0, 0, 900, 430, botCol);
   box(0, 347, 900, 83, '#2c2039');
   box(0, 371, 900, 5, '#c68675');
  } else {
   const bg = g.createLinearGradient(0, 0, 0, 410);
   bg.addColorStop(0, topCol);
   bg.addColorStop(1, botCol);
   box(0, 0, 900, 430, bg);
   box(0, 347, 900, 83, '#2c2039');
   box(0, 371, 900, 5, '#c68675');
  }
  if (t < autoBgFlashUntil) {
   g.save();
   g.globalAlpha = Math.max(0, (autoBgFlashUntil - t) / 0.7) * 0.45;
   box(0, 0, 900, 430, '#090b14');
   g.restore();
  }

  if (effectsOn && detail !== 'low') {
   const spotPalette = (bgSpec && bgSpec.shirts && bgSpec.shirts.length >= 2) ? bgSpec.shirts : colors;
   for (let i = 0; i < 5; i++) {
    const x = i * 188 + 75, b = x + 155 * Math.sin(t * 0.85 + i);
    const col = bgSpec ? spotPalette[i % spotPalette.length] : colors[i];
    g.save();
    g.globalAlpha = 0.11 + e * 0.16;
    path([x - 9, 15, x + 9, 15, b + 142, 375, b - 142, 375], col);
    g.restore();
    oval(x, 14, 18, 8, cream);
   }
  }
  if (effectsOn && window.GLS_STYLES && bgSpec) {
   window.GLS_STYLES.drawEffects(g, bgId, bgSpec, t, e, detail);
  }

  const tr = window.GLS_TRANSITION ? window.GLS_TRANSITION.update(t, (newRoster) => {
   activeRoster = newRoster;
  }) : { phase: 'live', dim: 0 };

  const active = live;
  if (active) {
   surprise(t);
   fanCue(t);
   if (window.GLS_EVENTS) window.GLS_EVENTS.update(t, activeRoster, audio, st, activeVenue);
   if (st.syncChoreo !== false && window.GLS_CHOREO) {
    if (activeChoreo && t >= activeChoreo.end) activeChoreo = null;
    if (!activeChoreo && t >= nextChoreoAt && tr.phase === 'live') {
     const spec = window.GLS_CHOREO.pickChoreo(audio);
     activeChoreo = { spec, start: t, end: t + spec.duration };
     nextChoreoAt = t + 16 + Math.random() * 14;
    }
   }
  }

  if (activeRoster.length && window.GLS_SKELETON) {
   const ordered = activeRoster.slice().sort((a, b) => a.slotY - b.slotY);
   const dt = 0.016;
   const poses = new Map();
   for (let idx = 0; idx < activeRoster.length; idx++) {
    const c = activeRoster[idx];
    const pose = computeMemberPose(c, idx, activeRoster.length, t, e, active, audio, intensityScale, tr);
    poses.set(c, pose);
    if (pose.pelvisX > -2000) {
     updateCharacterPhysics(c, c.slotX + (pose.pelvisX || 0), dt, t, pose);
    }
   }
   resolveHorizontalCollisions(activeRoster);

   for (const c of ordered) {
    const pose = poses.get(c);
    if (pose.pelvisX < -2000) continue;
    const role = c.activeRole || c.role;
    const isSoloFocus = effectsOn && active && ((audio.solo === 'guitar' && role.includes('guitar')) || (audio.solo === 'drum' && role === 'drums'));
    if (isSoloFocus && detail !== 'low') {
     g.save();
     g.globalAlpha = 0.22 + e * 0.12;
     path([c.x - 14, 0, c.x + 14, 0, c.x + 95, 375, c.x - 95, 375], '#fff5d8');
     g.restore();
    }
    const drawPose = Object.assign({}, pose, { pelvisX: 0 });
    window.GLS_SKELETON.drawCharacter(g, c, drawPose, t, e, detail);
   }
   if (window.GLS_TRANSITION) window.GLS_TRANSITION.drawRoadies(g, tr);
  } else {
   musician(570, 216, 2, 'drum', t, e); musician(164, 255, 0, 'guitar', t, e); musician(733, 252, 3, 'guitar', t, e); musician(363, 263, 1, 'mic', t, e);
  }
  if (active && window.GLS_COVER) window.GLS_COVER.draw(g, t, e);
  if (active && window.GLS_LYRICS) window.GLS_LYRICS.draw(g);

  if (tr.dim > 0) {
   g.save();
   g.globalAlpha = tr.dim;
   box(0, 0, 900, 430, '#080812');
   g.restore();
  }

  if (live) {
   crossing(t);
   crowdSurf(t);
   if (window.GLS_EVENTS) window.GLS_EVENTS.drawOverlay(g, t, activeRoster);
  }

  if (window.GLS_CROWD) {
   window.GLS_CROWD.draw(g, t, e, active, activeVenue, st.crazyLevel, detail);
  } else {
   const crowdCount = detail === 'low' ? 14 : 32;
   const step = 960 / crowdCount;
   for (let i = 0; i < crowdCount; i++) {
    const x = i * step, y = 419 + 13 * Math.sin(i * 17 + t * 4) - e * 10;
    if (i % 4 === 0 && detail !== 'low') path([x, y, x - 13, y - 44 - e * 19], ink, 12);
    oval(x, y, 22, 26, ink);
    box(x - 20, y, 40, 46, ink);
   }
  }
 }

 if (m === 2) {
  const bg = g.createLinearGradient(0, 0, 0, 410);
  bg.addColorStop(0, '#1c1738'); bg.addColorStop(1, '#814234');
  box(0, 0, 900, 430, bg);
  box(0, 347, 900, 83, '#2c2039'); box(0, 371, 900, 5, '#c68675');
  musician(335, 231, 1, 'rest', t, 0);
  musician(565, 231, 3, 'rest', t, 0);
  box(145, 285, 610, 105, ink);
  for (let i = 0; i < 33; i++) {
   const h = 7 + e * 52 * Math.abs(Math.sin(t * 3 + i));
   box(185 + i * 16, 372 - h, 10, h, colors[i % 5]);
  }
  for (const x of [271, 633]) { oval(x + 21, 265, 14, 12, cream); oval(x + 21, 265, 8, 6, ink); box(x - 20, 244, 40, 41, cream); }
 } else if (studioBlend > 0.02 && window.GLS_STUDIO) {
  g.save();
  g.globalAlpha = Math.min(1, studioBlend);
  const stName = (typeof current !== 'undefined' && current ? current.n : 'Helyi zene');
  window.GLS_STUDIO.draw(g, t, audio, stName, detail, (st.humorLevel !== undefined ? st.humorLevel : 1) > 0.05);
  g.restore();
 }

 marquee(t);
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
