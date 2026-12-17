const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
 const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--no-sandbox']
 });
 try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.addInitScript(() => {
   window.Native = {
    stream: () => state('playing'),
    end: () => state('idle'),
    screen: v => window.wide = v,
    energy: () => 56,
    low: () => 28,
    mids: () => 44,
    highs: () => 30
   };
  });

  await page.goto(require('url').pathToFileURL(path.join(process.cwd(), 'assets', 'index.html')).href);

  const audit = await page.evaluate(() => {
   const roleCount = Object.keys(GLS_BANDS.ROLES).length;
   const moveCount = GLS_MOVES.MOVES.length;
   const choreoCount = GLS_CHOREO.CHOREOS.length;
   const eventCount = GLS_EVENTS.EVENTS.length;
   const animalCount = animals.length;

   // Verify every move has required metadata & distinct pose curves
   const moveSigSet = new Set();
   for (const m of GLS_MOVES.MOVES) {
    if (!m.id || !Array.isArray(m.roles) || !m.roles.length || !m.duration || !m.bpmMin || !m.bpmMax) {
     return { error: 'Missing move metadata on ' + m.id };
    }
    const p1 = m.evalPose(0.25, { bpm: 120, intensity: 0.7 }, { id: 0 });
    const p2 = m.evalPose(0.55, { bpm: 120, intensity: 0.7 }, { id: 0 });
    const sig = m.roles.join(',') + '|' + JSON.stringify([p1, p2]);
    moveSigSet.add(sig);
   }

   // Verify band DB stats if built
   const dbStats = GLS_BANDS.stats();

   // Verify parsing ICY & ID3
   const p1 = GLS_BANDS.parseTrackInfo('Tankcsapda – Mennyország tourist (1999)', null);
   const p2 = GLS_BANDS.parseTrackInfo('ignored.mp3', { artist: 'Omega', title: 'Gyöngyhajú lány', year: '1969' });

   // Verify 1..12 musician dynamic roster & slot spacing
   const sizesOk = [];
   for (const cnt of [1, 2, 3, 5, 6, 12]) {
    const fakeMembers = Array.from({ length: cnt }, (_, i) => ({
     name: 'M' + i,
     primaryRole: Object.keys(GLS_BANDS.ROLES)[i % roleCount],
     roles: [Object.keys(GLS_BANDS.ROLES)[i % roleCount]],
     altRoles: []
    }));
    const roster = GLS_CHARS.buildRoster({ artistName: 'TestBand', members: fakeMembers }, 0);
    sizesOk.push(roster.length === cnt);
   }

   // Verify era lineup selection for a multi-era band
   const eraTest = GLS_BANDS.resolveLineup({ artist: 'Tankcsapda', title: 'Test', year: 1991 }, { t: 'rock' }, { autoBand: true, realLineup: true, eraAccurate: true });
   const curTest = GLS_BANDS.resolveLineup({ artist: 'Tankcsapda', title: 'Test', year: 2020 }, { t: 'rock' }, { autoBand: true, realLineup: true, eraAccurate: true });

   // Verify transition phases
   GLS_TRANSITION.reset();
   GLS_TRANSITION.start('BandA', 'BandA', [], 10);
   const started = GLS_TRANSITION.start('BandB', 'BandB', [{ id: 0, slotX: 450, slotY: 250, x: 450, y: 250, vx: 0, vy: 0, hairAngle: 0, hairVel: 0, role: 'lead_vocals', activeRole: 'lead_vocals', moveCooldowns: {} }], 11);

   // Verify settings toggle
   GLS_SETTINGS.toggle(true);
   const modalOpen = document.getElementById('settingsModal').classList.contains('open');
   GLS_SETTINGS.toggle(false);

   // Verify all 24 styles render cleanly with distinct rosters & stage effects
   const styleKeys = Object.keys(GLS_STYLES.STYLES);
   const styleRendered = [];
   for (const sk of styleKeys) {
    const spec = GLS_STYLES.STYLES[sk];
    const r = GLS_CHARS.buildRoster({ artistName: 'StyleTest_' + sk, styleId: sk, style: spec, members: spec.lineup.map((role, idx) => ({ name: 'Artist ' + idx, primaryRole: role, roles: [role], altRoles: [] })) }, 0);
    GLS_STYLES.drawEffects(g, sk, spec, 1.2, 0.5, 'high');
    if (r.length > 0) GLS_SKELETON.drawCharacter(g, r[0], { lFoot: { x: -24, y: 96 }, rFoot: { x: 24, y: 96 } }, 1.2, 0.5, 'high');
    styleRendered.push(r.length > 0);
   }

   // Verify Studio rendering + Speech (5s -> Studio) & Music (3s -> Concert) hysteresis
   GLS_AUDIO.reset();
   sync(true);
   // 6.0s simulated speech (high vocal/rms modulation + high ZCR variance + weak bass + no beat)
   for (let i = 0; i < 125; i++) {
    const t = i * 0.05;
    const burst = Math.sin(t * 24) > -0.2 ? 1 : 0.15;
    Native.energy = () => Math.round(42 * burst);
    Native.low = () => 6;
    Native.mids = () => Math.round(40 * burst);
    Native.highs = () => Math.round(28 * burst);
    Native.rms = () => Math.round(18 * burst);
    Native.zcr = () => (i % 3 === 0 ? 320 : 120);
    Native.vocal = () => Math.round(48 * burst);
    GLS_AUDIO.update(t, true, true, { t: 'pop' });
   }
   const switchedToStudio = GLS_AUDIO.state.autoStudio === true;

   // Short 0.6s silence pause should NOT revert studio
   for (let i = 125; i < 137; i++) {
    const t = i * 0.05;
    Native.energy = () => 0; Native.low = () => 0; Native.rms = () => 0; Native.vocal = () => 0;
    GLS_AUDIO.update(t, true, true, { t: 'pop' });
   }
   const stayedAfterShortPause = GLS_AUDIO.state.autoStudio === true;

   // 4.4s continuous rhythmic music after pause (regular beats every 0.4s + strong bass) -> returns to concert
   for (let i = 137; i < 225; i++) {
    const t = i * 0.05;
    const isBeat = i % 8 === 0;
    Native.energy = () => isBeat ? 95 : 52;
    Native.low = () => isBeat ? 58 : 34;
    Native.mids = () => 30;
    Native.highs = () => 26;
    Native.rms = () => 38;
    Native.zcr = () => 140;
    Native.vocal = () => 20;
    GLS_AUDIO.update(t, true, true, { t: 'rock' });
   }
   const returnedToConcert = GLS_AUDIO.state.autoStudio === false;

   // Verify 60 FPS speech-over-quiet-background-music -> Studio, while singing+beats stays Concert
   GLS_AUDIO.reset();
   for (let i = 0; i < 380; i++) { // ~6.3s at 60 FPS
    const t = i * (1 / 60);
    const wordGate = Math.sin(t * 7.5) > -0.1 ? 1 : 0.2;
    Native.energy = () => Math.round(48 * wordGate + 8);
    Native.low = () => 12; // quiet background music bed
    Native.mids = () => Math.round(36 * wordGate + 6);
    Native.highs = () => Math.round(24 * wordGate);
    Native.rms = () => Math.round(20 * wordGate + 4);
    Native.zcr = () => (i % 6 < 3 ? 280 : 120);
    Native.vocal = () => Math.round(44 * wordGate + 4);
    GLS_AUDIO.update(t, true, true, { t: 'rock' });
   }
   const bgSpeechToStudio = GLS_AUDIO.state.autoStudio === true;

   GLS_AUDIO.reset();
   for (let i = 0; i < 360; i++) { // 6.0s singing over rhythmic music at 60 FPS -> must stay Concert
    const t = i * (1 / 60);
    const isBeat = i % 24 === 0;
    Native.energy = () => isBeat ? 95 : 58;
    Native.low = () => isBeat ? 56 : 34;
    Native.mids = () => 38;
    Native.highs = () => 28;
    Native.rms = () => 40;
    Native.zcr = () => 150;
    Native.vocal = () => 38;
    GLS_AUDIO.update(t, true, true, { t: 'rock' });
   }
   const singingStaysConcert = GLS_AUDIO.state.autoStudio === false;

   // Render radio studio cleanly
   GLS_STUDIO.draw(g, 2.5, GLS_AUDIO.state, 'Rock FM 103.9', 'high', true);

   // Verify low-volume Android Visualizer speech -> Studio
   GLS_AUDIO.reset();
   for (let i = 0; i < 125; i++) {
    const t = i * 0.05;
    const burst = Math.sin(t * 24) > -0.2 ? 1 : 0.12;
    Native.energy = () => Math.round(14 * burst);
    Native.low = () => 3;
    Native.mids = () => Math.round(16 * burst);
    Native.highs = () => Math.round(6 * burst);
    Native.rms = () => Math.round(8 * burst);
    Native.zcr = () => (i % 3 === 0 ? 290 : 100);
    Native.vocal = () => Math.round(22 * burst);
    Native.signalActive = () => true;
    GLS_AUDIO.update(t, true, true, { n: 'Rock FM 103.9', t: 'rock' });
   }
   const lowVolSpeechToStudio = GLS_AUDIO.state.autoStudio === true;

   // Verify compressed broadcast DJ speech (moderate rMod, phrase dips, low sub-bass) -> Studio
   GLS_AUDIO.reset();
   for (let i = 0; i < 140; i++) {
    const t = i * 0.05;
    const gate = (Math.sin(t * 2.2) > -0.55 && Math.sin(t * 14) > -0.3) ? 1 : 0.04;
    Native.energy = () => Math.round(70 * gate);
    Native.low = () => 5;
    Native.mids = () => Math.round(42 * gate);
    Native.highs = () => Math.round(14 * gate);
    Native.rms = () => Math.round(32 * gate);
    Native.zcr = () => (i % 3 === 0 ? 240 : 90);
    Native.vocal = () => Math.round(48 * gate);
    Native.signalActive = () => true;
    GLS_AUDIO.update(t, true, true, { n: 'Retro Rádió', t: 'pop,retro' });
   }
   const djSpeechToStudio = GLS_AUDIO.state.autoStudio === true;

   // Verify sustained acoustic singing (no heavy kick, steady envelope) -> Concert
   GLS_AUDIO.reset();
   for (let i = 0; i < 140; i++) {
    const t = i * 0.05;
    const vib = 0.88 + 0.12 * Math.sin(t * 5);
    Native.energy = () => Math.round(65 * vib);
    Native.low = () => 10;
    Native.mids = () => Math.round(46 * vib);
    Native.highs = () => 18;
    Native.rms = () => Math.round(38 * vib);
    Native.zcr = () => 130;
    Native.vocal = () => Math.round(50 * vib);
    Native.signalActive = () => true;
    GLS_AUDIO.update(t, true, true, { n: 'Petőfi Rádió', t: 'pop' });
   }
   const acousticSingingStaysConcert = GLS_AUDIO.state.autoStudio === false;

   // Verify Android signalActive=false hardware-bypassed fallback for MR4/MR5 talk stations
   GLS_AUDIO.reset();
   Native.energy = () => 0; Native.low = () => 0; Native.mids = () => 0; Native.highs = () => 0; Native.rms = () => 0; Native.vocal = () => 0;
   Native.signalActive = () => false;
   for (let i = 0; i < 110; i++) {
    GLS_AUDIO.update(i * 0.05, true, true, { n: 'MR4 - Nemzetiségi Adások', t: 'folk music,minority,music,news,pop music,public radio,talk' });
   }
   const signalDeadTalkFallback = GLS_AUDIO.state.autoStudio === true;

   // Verify handleBack closes settings modal first, then fullscreen
   GLS_SETTINGS.toggle(true);
   handleBack();
   const backClosedModal = !document.getElementById('settingsModal').classList.contains('open');

   // Verify backdrop updates at most every 3 songs
   bgStyleId = null; bgSongCount = 0; lastBgSongKey = '';
   notifySongForBackdrop('Song 1', 'hard_rock');
   const bgAfter1 = bgStyleId;
   notifySongForBackdrop('Song 2', 'techno');
   const bgAfter2 = bgStyleId;
   notifySongForBackdrop('Song 3', 'techno');
   const bgAfter3 = bgStyleId;
   notifySongForBackdrop('Song 4', 'techno');
   const bgAfter4 = bgStyleId;
   // Verify periodic auto-rotation switches venues over time without song changes
   GLS_SETTINGS.state.venueId = 'auto';
   autoBgSlot = 0; lastAutoBgVenueId = '';
   const rot1 = stepAutoBackdrop(100, true);
   const rot2 = stepAutoBackdrop(140, true);
   const rot3 = stepAutoBackdrop(180, true);
   const autoBgRotated = Boolean(rot1 && rot2 && rot3 && (rot1.id !== rot2.id || rot2.id !== rot3.id));

   // Verify animal kick helper works cleanly
   guest = { kind: animals[0], start: 10, dir: 1, duration: 3, kickerId: 1, kickTime: 11.5, kickX: 420 };
   const animalKickVal = animalKickPose(11.5);
   crossing(11.6);
   guest = null;

   // Verify projectorMode (Wanbo Dali 1 optimization)
   GLS_SETTINGS.state.projectorMode = true;
   const projFps = GLS_SETTINGS.effectiveFps();
   const projDetail = GLS_SETTINGS.effectiveDetail();
   GLS_SETTINGS.state.projectorMode = false;

   // Verify all 20 themed venues + interactive crowd + 16 signature crazy events + 0-5 crazyLevel
   const venueList = window.GLS_VENUES ? GLS_VENUES.VENUE_LIST : [];
   let venuesRendered = 0;
   for (const v of venueList) {
    GLS_VENUES.drawBackdrop(g, v, 2.5, 0.7, 'high', GLS_STYLES.STYLES.hard_rock);
    if (window.GLS_CROWD) GLS_CROWD.draw(g, 2.5, 0.7, true, v, 3, 'high');
    venuesRendered++;
   }
   const crazyEventIds = [
    'ufo_abduction', 'runaway_drum', 'power_blackout', 'cleaning_lady', 'pizza_courier',
    'police_interrupt', 'headbanging_grandma', 'giant_fan', 'giant_chicken', 'background_dinosaur',
    'time_travel', 'robot_invasion', 'firefighters_smoke', 'giant_giraffe', 'stage_ghost', 'plush_giraffe_gift'
   ];
   const all16EventsPresent = crazyEventIds.every(id => GLS_EVENTS.BY_ID.has(id));
   GLS_EVENTS.reset();
   const testRoster = activeRoster.length ? activeRoster : [{ id: 0, x: 300, y: 250, slotX: 300, slotY: 250, role: 'lead_vocals', activeRole: 'lead_vocals', moveCooldowns: {} }];
   GLS_EVENTS.update(999, testRoster, GLS_AUDIO.state, { crazyLevel: 0, eventFreq: 1, humorLevel: 1 }, venueList[0]);
   const zeroBlockedEvents = GLS_EVENTS.current() === null;
   GLS_EVENTS.update(999, testRoster, GLS_AUDIO.state, { crazyLevel: 5, eventFreq: 1, humorLevel: 1 }, venueList[0]);
   const chaosStartedEvent = GLS_EVENTS.current() !== null;
   GLS_EVENTS.reset();

   return {
    roleCount,
    moveCount,
    uniqueMoveCurves: moveSigSet.size,
    choreoCount,
    eventCount,
    animalCount,
    venueCount: venueList.length,
    venuesRendered,
    all16EventsPresent,
    zeroBlockedEvents,
    chaosStartedEvent,
    styleCount: styleKeys.length,
    allStylesRendered: styleRendered.every(Boolean),
    switchedToStudio,
    stayedAfterShortPause,
    returnedToConcert,
    bgSpeechToStudio,
    singingStaysConcert,
    lowVolSpeechToStudio,
    djSpeechToStudio,
    acousticSingingStaysConcert,
    signalDeadTalkFallback,
    backClosedModal,
    bgAfter1,
    bgAfter2,
    bgAfter3,
    bgAfter4,
    autoBgRotated,
    animalKickVal,
    projFps,
    projDetail,
    dbStats,
    p1,
    p2,
    allSizesOk: sizesOk.every(Boolean),
    eraCount: eraTest.members.length,
    curCount: curTest.members.length,
    started,
    modalOpen
   };
  });

  console.log('STAGE AUDIT:', JSON.stringify(audit));
  assert.equal(audit.error, undefined);
  assert.equal(audit.roleCount >= 20, true, 'Need >= 20 roles');
  assert.equal(audit.moveCount >= 250, true, 'Need >= 250 moves');
  assert.equal(audit.uniqueMoveCurves >= 250, true, 'All 250+ moves must have distinct curves');
  assert.equal(audit.choreoCount >= 30, true, 'Need >= 30 choreos');
  assert.equal(audit.eventCount >= 100, true, 'Need >= 100 events');
  assert.equal(audit.animalCount >= 20, true, 'Need >= 20 animals');
  assert.equal(audit.venueCount, 20, 'Need all 20 concert venues');
  assert.equal(audit.venuesRendered, 20, 'All 20 venues must render cleanly');
  assert.equal(audit.all16EventsPresent, true, 'All 16 crazy events must exist');
  assert.equal(audit.zeroBlockedEvents, true, 'crazyLevel=0 must keep stage realistic');
  assert.equal(audit.chaosStartedEvent, true, 'crazyLevel=5 must trigger crazy events');
  assert.equal(audit.styleCount >= 24, true, 'Need all 24 styles');
  assert.equal(audit.allStylesRendered, true);
  assert.equal(audit.switchedToStudio, true, 'Should switch to studio after 5s speech');
  assert.equal(audit.stayedAfterShortPause, true, 'Short pause must not reset studio');
  assert.equal(audit.returnedToConcert, true, 'Should return to concert after 3s music');
  assert.equal(audit.bgSpeechToStudio, true, 'Speech over quiet background music at 60fps should switch to studio');
  assert.equal(audit.singingStaysConcert, true, 'Singing over rhythmic music should stay in concert');
  assert.equal(audit.lowVolSpeechToStudio, true, 'Low-volume Android Visualizer speech should switch to studio');
  assert.equal(audit.djSpeechToStudio, true, 'Broadcast-compressed DJ speech should switch to studio');
  assert.equal(audit.acousticSingingStaysConcert, true, 'Sustained acoustic singing should stay in concert');
  assert.equal(audit.signalDeadTalkFallback, true, 'Hardware-bypassed talk station should switch to studio');
  assert.equal(audit.backClosedModal, true, 'handleBack should close settings modal');
  assert.equal(audit.bgAfter1, 'hard_rock');
  assert.equal(audit.bgAfter2, 'hard_rock', 'Backdrop must not change on song 2');
  assert.equal(audit.bgAfter3, 'hard_rock', 'Backdrop must not change before 3rd new song');
  assert.equal(audit.bgAfter4, 'techno', 'Backdrop should switch on 3rd song change');
  assert.equal(audit.autoBgRotated, true, 'Stage venue should rotate periodically over time');
  assert.equal(audit.animalKickVal, 1, 'Animal kick pose should peak at kickTime');
  assert.equal(audit.projFps, 30);
  assert.equal(audit.projDetail, 'low');
  assert.equal(audit.p1.artist, 'Tankcsapda');
  assert.equal(audit.p1.year, 1999);
  assert.equal(audit.p2.artist, 'Omega');
  assert.equal(audit.p2.year, 1969);
  assert.equal(audit.allSizesOk, true);
  assert.equal(audit.started, true);
  assert.equal(audit.modalOpen, true);

  if (fs.existsSync(path.join(process.cwd(), 'data', 'bands.json'))) {
   assert.equal(audit.dbStats.total >= 6000, true, 'Need >= 6000 artists');
   assert.equal(audit.dbStats.hungarian >= 500, true, 'Need >= 500 Hungarian artists');
  }

  assert.deepEqual(errors, []);

  // Verify legacy HY320 / AOSP WebView (< Chrome 86) compatibility: no replaceChildren, no append, no roundRect, broken localStorage
  const legacyPage = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const legacyErrors = [];
  legacyPage.on('pageerror', e => legacyErrors.push(e.message));
  await legacyPage.addInitScript(() => {
   delete Element.prototype.replaceChildren;
   delete Element.prototype.append;
   if (window.CanvasRenderingContext2D) delete CanvasRenderingContext2D.prototype.roundRect;
   Object.defineProperty(window, 'localStorage', {
    get() { throw new Error('SecurityError: localStorage blocked'); }
   });
   window.Native = {
    stream: () => state('playing'),
    end: () => state('idle'),
    screen: () => {},
    energy: () => 40,
    low: () => 20,
    deviceProfile: () => JSON.stringify({ tv: true, projector: true, lowRam: true })
   };
  });
  await legacyPage.goto(require('url').pathToFileURL(path.join(process.cwd(), 'assets', 'index.html')).href);
  const rockCount = await legacyPage.locator('#list article').count();
  await legacyPage.locator('nav button').nth(1).click();
  const allCount = await legacyPage.locator('#list article').count();
  const topFiveAll = await legacyPage.evaluate(() => visible.slice(0, 5).map(s => s.r));
  assert.equal(topFiveAll.some(r => r === 0), true, 'Összes tab must show non-rock stations right away');
  await legacyPage.locator('#list article b').first().click();
  const legacyState = await legacyPage.evaluate(() => ({
   statusNow,
   projMode: GLS_SETTINGS.state.projectorMode,
   isTvClass: document.body.classList.contains('tv')
  }));
  assert.equal(rockCount >= 20, true, 'Legacy WebView should render Rock stations');
  assert.equal(allCount, 350, 'Legacy WebView should render all 350 stations');
  assert.equal(legacyState.statusNow, 'playing', 'Legacy WebView should start playing');
  assert.equal(legacyState.projMode, true, 'HY320 profile should default projectorMode=true');
  assert.equal(legacyState.isTvClass, true, 'HY320 profile should enable tv class');
  assert.deepEqual(legacyErrors, [], 'Legacy WebView must have zero JS errors');
  await legacyPage.close();

  console.log('STAGE PASS');
 } finally {
  await browser.close();
 }
})();
