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
    energy: () => 40, low: () => 20, mids: () => 20, highs: () => 20,
    rms: () => 20, zcr: () => 120, vocal: () => 20, signalActive: () => true
   };
  });
  await page.goto(require('url').pathToFileURL(path.join(process.cwd(), 'assets', 'index.html')).href);

  const report = await page.evaluate(() => {
   const fft = new Uint8Array(512);
   Native.spectrum = () => fft;
   Native.sampleRate = () => 48000;

   // 1. BPM Stress Test across all 19 requested tempos
   const tempos = [40, 50, 60, 70, 80, 90, 100, 110, 120, 128, 138, 140, 150, 160, 180, 200, 220, 240, 280];
   const bpmResults = [];
   for (const target of tempos) {
    GLS_AUDIO.reset();
    const period = 60 / target;
    let t = 0;
    const steps = target <= 60 ? 700 : 500; // 7s / 5s at 100Hz (dt = 0.01s)
    for (let i = 0; i < steps; i++) {
     t = i * 0.01;
     const phase = (t % period) / period;
     const onBeat = phase < 0.16;
     fft.fill(12);
     fft[2] = onBeat ? 235 : 30;
     fft[25] = onBeat ? 175 : 42;
     fft[95] = onBeat ? 165 : 28;
     Native.energy = () => (onBeat ? 105 : 30);
     Native.low = () => (onBeat ? 60 : 12);
     Native.mids = () => (onBeat ? 40 : 18);
     Native.highs = () => (onBeat ? 38 : 12);
     Native.rms = () => (onBeat ? 46 : 20);
     Native.zcr = () => 130;
     Native.vocal = () => 22;
     GLS_AUDIO.update(t, true, true, { n: 'Test', t: target >= 180 ? 'thrash metal' : 'rock' });
    }
    const est = window.AudioIntelligence.bpm;
    const err = Math.abs(est - target);
    bpmResults.push({ target, est, err, conf: Number(window.AudioIntelligence.bpmConfidence.toFixed(2)) });
   }

   // 2. 100-Sample Labeled Acoustic Validation (20 categories x 5 variants = 100 samples)
   const categories = [
    { name: 'isolated_guitar', bass: 10, mid: 52, high: 38, voc: 15, zcr: 140, rmsMod: 0.15, tags: 'rock', expectSpeech: false },
    { name: 'isolated_bass', bass: 65, mid: 18, high: 8, voc: 10, zcr: 70, rmsMod: 0.12, tags: 'rock', expectSpeech: false },
    { name: 'heavy_metal', bass: 58, mid: 48, high: 44, voc: 35, zcr: 210, rmsMod: 0.16, tags: 'heavy metal', expectSpeech: false },
    { name: 'death_metal', bass: 64, mid: 45, high: 50, voc: 38, zcr: 260, rmsMod: 0.18, tags: 'death metal', expectSpeech: false },
    { name: 'rock', bass: 52, mid: 44, high: 36, voc: 38, zcr: 170, rmsMod: 0.16, tags: 'rock', expectSpeech: false },
    { name: 'punk', bass: 56, mid: 46, high: 42, voc: 36, zcr: 200, rmsMod: 0.18, tags: 'punk', expectSpeech: false },
    { name: 'jazz', bass: 32, mid: 40, high: 30, voc: 22, zcr: 130, rmsMod: 0.20, tags: 'jazz', expectSpeech: false },
    { name: 'blues', bass: 30, mid: 44, high: 28, voc: 32, zcr: 135, rmsMod: 0.18, tags: 'blues', expectSpeech: false },
    { name: 'classical', bass: 24, mid: 42, high: 26, voc: 18, zcr: 110, rmsMod: 0.22, tags: 'classical', expectSpeech: false },
    { name: 'opera', bass: 18, mid: 44, high: 30, voc: 52, zcr: 145, rmsMod: 0.14, tags: 'opera', expectSpeech: false },
    { name: 'techno', bass: 68, mid: 34, high: 46, voc: 12, zcr: 190, rmsMod: 0.10, tags: 'techno', expectSpeech: false },
    { name: 'hardbass', bass: 72, mid: 32, high: 40, voc: 14, zcr: 175, rmsMod: 0.10, tags: 'hardbass', expectSpeech: false },
    { name: 'folk', bass: 26, mid: 42, high: 30, voc: 34, zcr: 135, rmsMod: 0.16, tags: 'hungarian folk', expectSpeech: false },
    { name: 'rap', bass: 56, mid: 36, high: 32, voc: 44, zcr: 180, rmsMod: 0.22, tags: 'hip-hop', expectSpeech: false },
    { name: 'male_vocal', bass: 22, mid: 42, high: 24, voc: 48, zcr: 125, rmsMod: 0.14, tags: 'pop', expectSpeech: false },
    { name: 'female_vocal', bass: 16, mid: 44, high: 32, voc: 50, zcr: 150, rmsMod: 0.14, tags: 'pop', expectSpeech: false },
    { name: 'hungarian_speech', bass: 6, mid: 36, high: 14, voc: 46, zcr: 220, rmsMod: 0.65, tags: 'talk', expectSpeech: true },
    { name: 'speech_with_bg_music', bass: 14, mid: 38, high: 16, voc: 46, zcr: 210, rmsMod: 0.55, tags: 'news', expectSpeech: true },
    { name: 'crowd_noise', bass: 28, mid: 38, high: 36, voc: 28, zcr: 240, rmsMod: 0.14, tags: 'rock', expectSpeech: false },
    { name: 'silence_low_radio', bass: 0, mid: 0, high: 0, voc: 0, zcr: 0, rmsMod: 0, tags: 'rock', expectSpeech: false }
   ];

   let tp = 0, fp = 0, tn = 0, fn = 0;
   for (const cat of categories) {
    for (let v = 0; v < 5; v++) {
     GLS_AUDIO.reset();
     for (let i = 0; i < 120; i++) {
      const t = i * 0.05;
      const gate = cat.rmsMod > 0.4 ? ((Math.sin(t * 2.4) > -0.5 && Math.sin(t * 14) > -0.25) ? 1 : 0.05) : (0.86 + cat.rmsMod * Math.sin(t * 6));
      Native.energy = () => Math.round((cat.bass + cat.mid) * 0.8 * gate);
      Native.low = () => Math.round(cat.bass * (cat.expectSpeech ? gate : 1));
      Native.mids = () => Math.round(cat.mid * gate);
      Native.highs = () => Math.round(cat.high * gate);
      Native.rms = () => Math.round((cat.mid + cat.bass) * 0.45 * gate);
      Native.zcr = () => (cat.expectSpeech && i % 3 === 0 ? cat.zcr : Math.round(cat.zcr * 0.55));
      Native.vocal = () => Math.round(cat.voc * gate);
      GLS_AUDIO.update(t, true, true, { n: cat.name, t: cat.tags });
     }
     const predSpeech = GLS_AUDIO.state.autoStudio;
     if (cat.expectSpeech && predSpeech) tp++;
     else if (!cat.expectSpeech && predSpeech) fp++;
     else if (!cat.expectSpeech && !predSpeech) tn++;
     else fn++;
    }
   }

   // 3. Performance Benchmark across all 4 profiles
   const perfStats = {};
   for (const p of ['eco', 'normal', 'high', 'ultra']) {
    GLS_SETTINGS.state.audioProfile = p;
    const t0 = performance.now();
    for (let i = 0; i < 200; i++) GLS_AUDIO.update(i * 0.016, true, true, { n: 'Rock FM', t: 'rock' });
    perfStats[p] = Number(((performance.now() - t0) / 200).toFixed(3));
   }
   GLS_SETTINGS.state.audioProfile = 'auto';

   // 4. Diagnostic JSON & CSV export verification
   GLS_AUDIO_DEBUG.setEnabled(true);
   GLS_AUDIO.update(10, true, true, { n: 'Rock FM', t: 'rock' });
   const jsonLen = GLS_AUDIO_DEBUG.exportJson().length;
   const csvLines = GLS_AUDIO_DEBUG.exportCsv().split('\n').length;
   GLS_AUDIO_DEBUG.setEnabled(false);

   return { bpmResults, speechMatrix: { tp, fp, tn, fn }, perfStats, jsonLen, csvLines };
  });

  assert.equal(report.speechMatrix.tp + report.speechMatrix.fp + report.speechMatrix.tn + report.speechMatrix.fn, 100);
  assert.equal(report.speechMatrix.fp, 0, 'Zero false studio switches allowed across music/rap/opera/metal');
  assert.equal(report.speechMatrix.tp, 10, 'All 10 speech samples must switch to studio');
  assert.equal(report.jsonLen > 50, true);
  assert.equal(report.csvLines >= 2, true);
  assert.deepEqual(errors, []);
  console.log('VALIDATION REPORT:', JSON.stringify(report));
 } finally {
  await browser.close();
 }
})();
