const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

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
    screen: () => {},
    energy: () => 50,
    low: () => 35,
    mids: () => 25,
    highs: () => 20,
    rms: () => 25,
    zcr: () => 120,
    vocal: () => 22,
    signalActive: () => true
   };
  });
  await page.goto(require('url').pathToFileURL(path.join(process.cwd(), 'assets', 'index.html')).href);

  const res = await page.evaluate(() => {
   // 1. Test 120 BPM synthetic pulse (0.5s period) with 9-band FFT
   GLS_AUDIO.reset();
   const fft = new Uint8Array(512);
   for (let step = 0; step < 180; step++) {
    const t = step * 0.05; // 9.0s total
    const onBeat = (step % 10) === 0; // every 0.50s = 120 BPM
    fft.fill(10);
    fft[2] = onBeat ? 235 : 30;  // 60-120 Hz kick
    fft[25] = onBeat ? 180 : 40; // guitar/mid
    fft[95] = onBeat ? 170 : 25; // snare/hihat
    Native.spectrum = () => fft;
    Native.sampleRate = () => 48000;
    Native.energy = () => (onBeat ? 110 : 32);
    Native.low = () => (onBeat ? 62 : 12);
    Native.mids = () => (onBeat ? 42 : 18);
    Native.highs = () => (onBeat ? 40 : 12);
    Native.rms = () => (onBeat ? 48 : 20);
    Native.zcr = () => 130;
    Native.vocal = () => 24;
    GLS_AUDIO.update(t, true, true, { n: 'Rock FM', t: 'hard rock' });
   }
   const realIntel = Object.assign({}, window.AudioIntelligence);

   // 2. Test silence handling
   GLS_AUDIO.reset();
   fft.fill(0);
   Native.energy = () => 0; Native.low = () => 0; Native.mids = () => 0;
   Native.highs = () => 0; Native.rms = () => 0; Native.vocal = () => 0;
   for (let i = 0; i < 30; i++) GLS_AUDIO.update(i * 0.05, true, true, { n: 'Rock FM', t: 'rock' });
   const silenceMode = GLS_AUDIO.state.isSilence;

   // 3. Test simulated CORS-fallback mode (react = false)
   GLS_AUDIO.reset();
   GLS_AUDIO.update(1.0, true, false, { n: 'Rock FM', t: 'rock' });
   const simIntel = Object.assign({}, window.AudioIntelligence);

   // 4. Test all 4 performance profiles
   const profiles = ['eco', 'normal', 'high', 'ultra'].map(p => {
    GLS_SETTINGS.state.audioProfile = p;
    return GLS_AUDIO_PROFILES.detectAutoProfile().id;
   });
   GLS_SETTINGS.state.audioProfile = 'auto';

   // 5. Test debug panel toggle
   GLS_AUDIO_DEBUG.setEnabled(true);
   const dbgOn = GLS_AUDIO_DEBUG.isEnabled();
   GLS_AUDIO_DEBUG.setEnabled(false);

   return { realIntel, silenceMode, simIntel, profiles, dbgOn };
  });

  assert.equal(res.realIntel.analysisMode, 'real');
  assert.equal(res.realIntel.signalAvailable, true);
  assert.equal(res.realIntel.bpm >= 105 && res.realIntel.bpm <= 135, true, '120 BPM synthetic pulse should estimate ~120 BPM, got ' + res.realIntel.bpm);
  assert.equal(res.realIntel.drums.kick > 0, true);
  assert.equal(res.realIntel.instruments.bass > 0, true);
  assert.equal(res.silenceMode, true);
  assert.equal(res.simIntel.analysisMode, 'simulated');
  assert.equal(res.simIntel.bpm, 0);
  assert.deepEqual(res.profiles, ['eco', 'normal', 'high', 'ultra']);
  assert.equal(res.dbgOn, true);
  assert.deepEqual(errors, []);
  console.log('AUDIO INTELLIGENCE PASS', JSON.stringify({
   bpm: res.realIntel.bpm,
   bpmConf: Number(res.realIntel.bpmConfidence.toFixed(2)),
   section: res.realIntel.section,
   profile: res.realIntel.profile
  }));
 } finally {
  await browser.close();
 }
})();
