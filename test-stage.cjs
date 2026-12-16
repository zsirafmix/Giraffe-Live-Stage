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

   return {
    roleCount,
    moveCount,
    uniqueMoveCurves: moveSigSet.size,
    choreoCount,
    eventCount,
    animalCount,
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
  console.log('STAGE PASS');
 } finally {
  await browser.close();
 }
})();
