(() => {
 const A = {
  bpm: 112,
  volume: 0,
  rms: 0,
  zcr: 0,
  vocal: 0,
  bass: 0,
  mid: 0,
  high: 0,
  beat: 0,
  fast: false,
  intensity: 0.35,
  section: 'verse',      // 'verse' | 'chorus' | 'breakdown'
  solo: null,            // 'guitar' | 'drum' | null
  mode: 'music',         // 'music' | 'singing' | 'speech' | 'ad' | 'silence'
  autoStudio: false,     // true after 5s continuous speech/ad, false after 3s continuous music
  speechLikelihood: 0,
  speechHold: 0,
  musicHold: 0,
  mouthOpen: 0,
  vuLeft: 0,
  vuRight: 0,
  isSilence: false,
  isSpeech: false,
  tempoChanged: false,
  phase: 0,
  lastHit: -Infinity,
  intervals: [],
  hit: 0
 };

 let stamp = 0, average = 0, previous = 0, avgIntensity = 0.3;
 let silenceTime = 0, prevBpm = 112, histSampleAt = -1;
 let bassHist = [], midHist = [], highHist = [], rmsHist = [], zcrHist = [], vocalHist = [];

 function resetAudio() {
  A.bpm = 112;
  A.volume = A.rms = A.zcr = A.vocal = A.bass = A.mid = A.high = A.beat = A.phase = 0;
  A.fast = false;
  A.intensity = 0.35;
  A.section = 'verse';
  A.solo = null;
  A.mode = 'music';
  A.autoStudio = false;
  A.speechLikelihood = 0;
  A.speechHold = 0;
  A.musicHold = 0;
  A.mouthOpen = 0;
  A.vuLeft = A.vuRight = 0;
  A.isSilence = false;
  A.isSpeech = false;
  A.tempoChanged = false;
  A.lastHit = -Infinity;
  A.intervals = [];
  A.hit = 0;
  stamp = average = previous = silenceTime = 0;
  histSampleAt = -1;
  avgIntensity = 0.3;
  prevBpm = 112;
  bassHist = [];
  midHist = [];
  highHist = [];
  rmsHist = [];
  zcrHist = [];
  vocalHist = [];
  window.beat = 0;
  window.fast = false;
  window.phase = 0;
  window.lastHit = -Infinity;
  window.intervals = A.intervals;
  window.hit = 0;
  if (window.GLS_AUDIO_FEATURES) window.GLS_AUDIO_FEATURES.reset();
  if (window.GLS_AUDIO_RHYTHM) window.GLS_AUDIO_RHYTHM.reset();
  if (window.GLS_AUDIO_DETECTORS) window.GLS_AUDIO_DETECTORS.reset();
 }

 function pulseAudio(t) {
  const gap = t - A.lastHit;
  if (gap < 0.24) return false;
  if (gap > 0.95) A.intervals.length = 0;
  else A.intervals.push(gap);
  if (A.intervals.length > 7) A.intervals.shift();
  A.lastHit = t;
  window.lastHit = t;

  const sorted = A.intervals.slice().sort((a, b) => a - b);
  const period = sorted[Math.floor(sorted.length / 2)];
  if (period && period > 0.24) {
   const newBpm = Math.max(55, Math.min(210, Math.round(60 / period)));
   A.tempoChanged = Math.abs(newBpm - prevBpm) >= 14;
   prevBpm = A.bpm;
   A.bpm = newBpm;
  }
  A.fast = A.intervals.length >= 4 && period <= (A.fast ? 0.49 : 0.45) &&
   A.intervals.filter(x => Math.abs(x - period) < 0.085).length >= 3;
  window.fast = A.fast;
  A.hit++;
  window.hit = A.hit;
  return true;
 }

 function avg(arr) {
  if (!arr.length) return 0;
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i];
  return s / arr.length;
 }

 function stdDev(arr) {
  if (arr.length < 3) return 0;
  const m = avg(arr);
  let s = 0;
  for (let i = 0; i < arr.length; i++) {
   const d = arr[i] - m;
   s += d * d;
  }
  return Math.sqrt(s / arr.length);
 }

 function updateAudio(t, live, react, currentStation) {
  if (!live) {
   A.volume = A.rms = A.zcr = A.vocal = A.bass = A.mid = A.high = 0;
   A.beat *= 0.92;
   A.vuLeft *= 0.85;
   A.vuRight *= 0.85;
   A.mouthOpen *= 0.8;
   A.solo = null;
   A.isSilence = true;
   window.beat = A.beat;
   return false;
  }

  const dt = Math.max(0, Math.min(0.08, t - stamp));
  stamp = t;
  let triggeredPulse = false;

   const liveSignal = react && window.Native && (window.Native.isWeb || !window.Native.signalActive || window.Native.signalActive());
   if (liveSignal) {
   const vol = (window.Native.energy ? window.Native.energy() : 0) / 128;
   const low = window.Native.low ? window.Native.low() : 0;
   const mid = window.Native.mids ? window.Native.mids() : low * 0.55;
   const high = window.Native.highs ? window.Native.highs() : vol * 24;
   const rmsVal = window.Native.rms ? window.Native.rms() / 64 : vol * 0.65;
   const zcrVal = window.Native.zcr ? window.Native.zcr() / 500 : 0.18;
   const vocVal = window.Native.vocal ? window.Native.vocal() / 55 : mid / 50;
   const power = low + vol * 6;

   A.volume = vol;
   A.rms = Math.min(1, rmsVal);
   A.zcr = Math.min(1, zcrVal);
   A.vocal = Math.min(1, vocVal);
   A.bass = Math.min(1, low / 65);
   A.mid = Math.min(1, mid / 50);
   A.high = Math.min(1, high / 45);
   A.beat = Math.max(A.beat * Math.exp(-dt * 5), vol);
   A.vuLeft = Math.min(1, A.rms * 1.15 + A.bass * 0.25);
   A.vuRight = Math.min(1, A.rms * 1.1 + A.high * 0.3);

   if (power > 2 && power > average * 1.32 && power > previous * 1.13) {
    triggeredPulse = pulseAudio(t);
   }
   previous = power;
   average += (power - average) * (1 - Math.exp(-dt * 4));

   if (vol < 0.018 && A.vocal < 0.04) silenceTime += dt;
   else silenceTime = Math.max(0, silenceTime - dt * 3);
   A.isSilence = silenceTime > 0.85;

   // Sample history at fixed ~50ms intervals (1.4s window = 28 samples, independent of 30/60 FPS!)
   if (histSampleAt < 0 || t - histSampleAt >= 0.048) {
    histSampleAt = t;
    bassHist.push(A.bass); if (bassHist.length > 28) bassHist.shift();
    midHist.push(A.mid); if (midHist.length > 28) midHist.shift();
    highHist.push(A.high); if (highHist.length > 28) highHist.shift();
    rmsHist.push(A.rms); if (rmsHist.length > 28) rmsHist.shift();
    zcrHist.push(A.zcr); if (zcrHist.length > 28) zcrHist.shift();
    vocalHist.push(A.vocal); if (vocalHist.length > 28) vocalHist.shift();
   }

   // Local acoustic speech vs singing vs music vs ad classifier (calibrated on live broadcast streams)
   const bMean = avg(bassHist), vMean = avg(vocalHist), rMean = avg(rmsHist), hMean = avg(highHist), zMean = avg(zcrHist);
   const rMod = stdDev(rmsHist) / (rMean + 0.03);     // RMS syllable burst modulation (speech ~0.45-0.8, music ~0.15-0.25)
   const vMod = stdDev(vocalHist) / (vMean + 0.03);   // Vocal formant envelope modulation (speech ~0.4-0.7, music ~0.15-0.28)
   const zRel = stdDev(zcrHist) / (zMean + 0.02);     // Consonant/vowel ZCR dynamics (speech ~0.9-1.5, music ~0.35-0.65)
   const vRatio = vMean / (bMean + 0.06);             // Vocal vs sub-bass ratio
   const rMinRatio = rmsHist.length >= 14 ? Math.min.apply(null, rmsHist) / (rMean + 0.02) : 1;
   const rhythmicBeats = A.intervals.length >= 3 && stdDev(A.intervals) < 0.065 && bMean > 0.38;
   const crest = A.volume / (A.rms + 0.03);

   let sp = 0;
   // Speech indicators (works even with compressed broadcast speech & quiet music bed)
   if (rMod > 0.30) sp += 0.36;
   else if (rMod > 0.20) sp += 0.20;
   if (vMod > 0.30) sp += 0.30;
   else if (vMod > 0.22) sp += 0.14;
   if (zRel > 0.72) sp += 0.24;
   if (vRatio > 1.55 && bMean < 0.34) sp += 0.28;
   else if (vRatio > 1.15) sp += 0.20;
   if (rMinRatio < 0.42 && bMean < 0.45) sp += 0.22;
   if (zMean < 0.18 && hMean < 0.35 && rMod > 0.18) sp += 0.16;
   if (crest > 1.45 && bMean < 0.65) sp += 0.12;

   // Singing & Music indicators (prevents singing voice or rock/EDM from triggering studio)
   if (rhythmicBeats) sp -= 0.45;
   if (bMean > 0.72 && rMod < 0.30) sp -= 0.35;
   if (hMean > 0.48 && zMean > 0.24 && rMod < 0.32) sp -= 0.28; // Dense cymbals/guitars/hi-hats
   if (rmsHist.length >= 14 && rMod < 0.20 && vMod < 0.22 && rMinRatio > 0.55) sp -= 0.32; // Sustained music/singing floor
   if (A.fast && bMean > 0.45) sp -= 0.22;

   const nativeSp = (window.Native.speechProb && !window.Native.isWeb) ? window.Native.speechProb() : -1;
   const stTags = (currentStation && currentStation.t) || '';
   const stName = (currentStation && currentStation.n) || '';
   const talkHint = /kossuth|klubr|hír\s*fm|h.r\s*fm|inforádió|parlament|katolikus|mária\s*rádió|radio\s*maria|szent\s*istván|evangéliumi|sola\s*rádió|adventnet|élő\s*víz|kabaré|kabare|nemzetiségi|hbc\s*news/i.test(stName)
    || (/talk\s*&\s*speech|political\s*talk|talkshow|\bhirek\b|christian\s*preaching|christian\s*teaching|\btalk\b|\bnews\b/i.test(stTags) && !/\b(pop|rock|hits|retro|dance|metal|jazz|70s|80s|90s|adult\s*contemporary|top\s*40)\b/i.test(stTags));

   if (nativeSp >= 0) {
    const pNat = Math.min(1, nativeSp / 100 + (talkHint && !rhythmicBeats ? 0.14 : 0));
    A.speechLikelihood += (pNat - A.speechLikelihood) * (1 - Math.exp(-dt * 6.0));
   } else {
    const targetProb = Math.max(0, Math.min(1, sp + (talkHint && !rhythmicBeats ? 0.14 : 0)));
    const rate = (targetProb < A.speechLikelihood && (rhythmicBeats || bMean > 0.65)) ? 7.5 : 3.2;
    A.speechLikelihood += (targetProb - A.speechLikelihood) * (1 - Math.exp(-dt * rate));
   }

   // Commercial heuristic: loud compressed rapid changes with speech over punchy bed
   const isAd = A.speechLikelihood >= 0.48 && rMean > 0.36 && rMod > 0.22 && !rhythmicBeats;

   if (A.isSilence) {
    A.mode = 'silence';
    // Short pauses (< 1.8s) do not reset accumulated holds
    if (silenceTime > 1.8) {
     A.speechHold = Math.max(0, A.speechHold - dt * 0.4);
     A.musicHold = Math.max(0, A.musicHold - dt * 0.4);
    }
   } else if (A.speechLikelihood >= 0.48) {
    A.mode = isAd ? 'ad' : 'speech';
    A.speechHold += dt;
    A.musicHold = Math.max(0, A.musicHold - dt * 0.8);
   } else if (A.speechLikelihood <= 0.36) {
    A.mode = A.vocal > 0.35 && rMod < 0.22 ? 'singing' : 'music';
    A.musicHold += dt;
    A.speechHold = Math.max(0, A.speechHold - dt * 0.8);
   } else {
    // Ambiguous deadband (0.36..0.48): do not wipe accumulated speechHold on brief speaker breaths
    A.mode = A.autoStudio ? 'speech' : 'music';
   }

   // Exact hysteresis: 5.0s continuous speech -> Studio, 3.0s continuous music -> Concert
   if (!A.autoStudio && A.speechHold >= 5.0) {
    A.autoStudio = true;
    A.musicHold = 0;
   } else if (A.autoStudio && A.musicHold >= 3.0) {
    A.autoStudio = false;
    A.speechHold = 0;
   }

   A.isSpeech = A.autoStudio || A.mode === 'speech' || A.mode === 'ad';
   A.mouthOpen = A.isSilence ? 0 : Math.min(1, Math.max(0, (A.vocal * 1.3 + A.volume * 0.6) * (0.65 + 0.35 * Math.sin(t * 24))));

   const instNow = Math.min(1, vol * 0.75 + A.bass * 0.35 + A.high * 0.25);
   A.intensity += (instNow - A.intensity) * (1 - Math.exp(-dt * 3.5));
   avgIntensity += (A.intensity - avgIntensity) * (1 - Math.exp(-dt * 0.25));

   if (A.isSilence) A.section = 'breakdown';
   else if (A.intensity > avgIntensity * 1.22 && A.intensity > 0.48) A.section = 'chorus';
   else A.section = 'verse';

   const mMean = avg(midHist);
   if (A.isSpeech || A.isSilence) A.solo = null;
   else if (mMean > bMean * 1.45 && hMean > 0.25) A.solo = 'guitar';
   else if (bMean > 0.42 && hMean > 0.36 && mMean < bMean * 0.95) A.solo = 'drum';
   else A.solo = null;
  } else {
   // Genre / tag-based fallback when Visualizer/Web Audio isn't active
   const tags = (currentStation && currentStation.t) || '';
   const name = (currentStation && currentStation.n) || '';
   const explicitTalkName = /kossuth|klubr|hír\s*fm|h.r\s*fm|inforádió|parlament|katolikus|mária\s*rádió|radio\s*maria|szent\s*istván|evangéliumi|sola\s*rádió|adventnet|élő\s*víz|kabaré|kabare|nemzetiségi|hbc\s*news/i.test(name);
   const talkTags = /talk\s*&\s*speech|political\s*talk|talkshow|\bhirek\b|christian\s*preaching|christian\s*teaching|\btalk\b|\bnews\b/i.test(tags) && !/\b(pop|rock|hits|retro|dance|metal|jazz|70s|80s|90s|adult\s*contemporary|top\s*40)\b/i.test(tags);
   const isTalkStation = explicitTalkName || talkTags;
   const isFast = /metal|punk|hard rock|techno|dance|drum.?n.?bass|thrash|speed/i.test(tags);
   const isSlow = /ballad|ambient|chill|jazz|blues|classical|acoustic|lounge/i.test(tags);
   const speed = isFast ? 2.6 : isSlow ? 1.25 : 1.85;
   if (t - A.lastHit >= 1 / speed) triggeredPulse = pulseAudio(t);
   A.beat = 0.24 + 0.72 * Math.exp(-8 * (t - A.lastHit));
   A.volume = A.beat * 0.85;
   A.rms = A.volume * 0.7;
   A.vocal = isTalkStation ? 0.55 + 0.3 * Math.sin(t * 9) : 0.3;
   A.bass = isTalkStation ? 0.1 : A.beat * 0.75;
   A.mid = 0.4 + 0.25 * Math.sin(t * 2.1);
   A.high = 0.3 + 0.2 * Math.cos(t * 3.3);
   A.vuLeft = Math.min(1, A.volume * 0.95);
   A.vuRight = Math.min(1, A.volume * 0.88 + 0.08 * Math.sin(t * 7));
   A.intensity = isFast ? 0.8 : isSlow ? 0.32 : 0.56;
   A.isSilence = false;

   if (isTalkStation) {
    A.mode = 'speech';
    A.speechLikelihood = 0.85;
    A.speechHold += dt;
    A.musicHold = 0;
    if (A.speechHold >= 5.0) A.autoStudio = true;
   } else {
    A.mode = 'music';
    A.speechLikelihood = 0.1;
    A.musicHold += dt;
    A.speechHold = 0;
    if (A.musicHold >= 3.0) A.autoStudio = false;
   }
   A.isSpeech = A.autoStudio || isTalkStation;
   A.mouthOpen = isTalkStation ? Math.max(0.1, Math.abs(Math.sin(t * 11)) * 0.85) : 0;

   const cycle = Math.floor(t / 16) % 4;
   A.section = cycle === 2 ? 'chorus' : cycle === 3 ? 'breakdown' : 'verse';
   A.solo = !A.isSpeech && Math.floor(t / 11) % 7 === 5 ? (Math.floor(t / 11) % 2 ? 'guitar' : 'drum') : null;
  }

  if (t - A.lastHit > 0.96) {
   A.fast = false;
   window.fast = false;
  }
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const st = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
  const avOffsetSec = ((st.avSyncMs || 0) / 1000);
  const tSync = t + avOffsetSec;
  const prof = window.GLS_AUDIO_PROFILES ? window.GLS_AUDIO_PROFILES.detectAutoProfile() : { id: 'normal', useAutocorr: true };
  const styleId = (typeof activeLineup !== 'undefined' && activeLineup && activeLineup.styleId) || 'hard_rock';
  const genrePrior = window.GLS_AUDIO_PROFILES ? window.GLS_AUDIO_PROFILES.getGenrePrior(styleId) : null;

  if (window.GLS_AUDIO_FEATURES && window.GLS_AUDIO_RHYTHM && window.GLS_AUDIO_DETECTORS) {
   const fftArr = (liveSignal && window.Native && window.Native.spectrum) ? window.Native.spectrum() : null;
   const sr = (liveSignal && window.Native && window.Native.sampleRate) ? window.Native.sampleRate() : 48000;
   const leg = {
    energy: A.volume * 128,
    low: A.bass * 65,
    mids: A.mid * 50,
    highs: A.high * 45,
    vocal: A.vocal * 55
   };
   const feat = window.GLS_AUDIO_FEATURES.update(fftArr, sr, leg, prof, dt);
   window.GLS_AUDIO_RHYTHM.update(tSync, dt, feat, prof, genrePrior);
   window.GLS_AUDIO_DETECTORS.updateDrums(tSync, dt, feat, window.GLS_AUDIO_RHYTHM.state, genrePrior, A.isSpeech);
   window.GLS_AUDIO_DETECTORS.updateInstruments(tSync, dt, feat, A, genrePrior, typeof activeLineup !== 'undefined' ? activeLineup : null);
   window.GLS_AUDIO_DETECTORS.updateVocalAndStructure(tSync, dt, feat, A, window.GLS_AUDIO_RHYTHM.state);

   const rhy = window.GLS_AUDIO_RHYTHM.state;
   const det = window.GLS_AUDIO_DETECTORS.state;
   if (liveSignal && rhy.bpmConfidence > 0.35 && prof.useAutocorr) {
    A.bpm = rhy.bpm;
    A.tempoChanged = rhy.tempoChanged;
   }
   A.phase = rhy.beatPhase;

   const intel = {
    bpm: liveSignal ? A.bpm : 0,
    bpmConfidence: liveSignal ? rhy.bpmConfidence : 0,
    bpmCandidates: liveSignal ? rhy.bpmCandidates : [],
    perceivedBpm: liveSignal ? rhy.perceivedBpm : 0,
    subdivisionRate: liveSignal ? rhy.subdivisionRate : 0,
    beatPhase: rhy.beatPhase,
    beatConfidence: liveSignal ? rhy.beatConfidence : 0,
    nextBeatInSec: rhy.nextBeatInSec,
    tempoStability: liveSignal ? rhy.tempoStability : 0,
    tempoAmbiguity: liveSignal ? rhy.tempoAmbiguity : 0,
    onsetRate: liveSignal ? rhy.onsetRate : 0,
    analysisRateHz: rhy.analysisRateHz,
    energy: A.volume,
    intensity: A.intensity,
    dynamics: feat.spectralFlux,
    musicProbability: Math.max(0, Math.min(1, 1 - A.speechLikelihood)),
    speechProbability: A.speechLikelihood,
    vocalProbability: det.vocalConfidence,
    vocalType: det.vocalType,
    section: det.section || A.section,
    sectionConfidence: det.sectionConfidence,
    drums: {
     kick: det.drums.kick,
     snare: det.drums.snare,
     hihat: det.drums.hihat,
     crash: det.drums.crash,
     tom: det.drums.tom,
     doubleKick: det.drums.doubleKick,
     blastBeat: det.drums.blastBeat
    },
    instruments: {
     guitar: det.instruments.electricGuitar.activity,
     bass: det.instruments.bass.activity,
     drums: det.instruments.drums.activity,
     keyboard: Math.max(det.instruments.piano.activity, det.instruments.synth.activity),
     vocals: Math.max(det.instruments.maleVocals.activity, det.instruments.femaleVocals.activity)
    },
    instrumentDetails: det.instruments,
    soloInstrument: det.soloInstrument || A.solo,
    soloConfidence: det.soloConfidence,
    signalAvailable: Boolean(liveSignal),
    analysisMode: liveSignal ? 'real' : 'simulated',
    profile: prof.id,
    timestamp: tSync
   };
   window.AudioIntelligence = intel;
   if (window.GLS_AUDIO_DEBUG) {
    const elapsed = (typeof performance !== 'undefined' ? performance.now() : 0) - t0;
    window.GLS_AUDIO_DEBUG.update(intel, feat, elapsed);
   }
  }

  A.phase += dt * (A.fast ? 3.5 : 1.85) * Math.min(1, A.beat * 4);
  window.beat = A.beat;
  window.phase = A.phase;
  return triggeredPulse;
 }

 window.GLS_AUDIO = {
  state: A,
  reset: resetAudio,
  update: updateAudio,
  pulse: pulseAudio
 };
})();
