(() => {
 const DRUM_KEYS = [
  'kick', 'snare', 'tom', 'hihat', 'openHihat', 'crash',
  'ride', 'roll', 'doubleKick', 'drumBreak', 'drumSolo', 'blastBeat'
 ];
 const INST_KEYS = [
  'electricGuitar', 'acousticGuitar', 'bass', 'drums', 'piano', 'synth',
  'organ', 'violin', 'cello', 'doubleBass', 'saxophone', 'trumpet',
  'trombone', 'accordion', 'flute', 'banjo', 'balalaika', 'percussion',
  'maleVocals', 'femaleVocals', 'choir', 'speech'
 ];

 const drums = {};
 const drumCooldown = {};
 for (const k of DRUM_KEYS) { drums[k] = 0; drumCooldown[k] = -Infinity; }

 const instruments = {};
 for (const k of INST_KEYS) {
  instruments[k] = { activity: 0, confidence: 0, intensity: 0, lastSeenAt: -Infinity, soloProb: 0 };
 }

 const state = {
  drums,
  instruments,
  soloInstrument: null,
  soloConfidence: 0,
  vocalType: 'instrumental',
  vocalConfidence: 0.5,
  section: 'verse',
  sectionConfidence: 0.5
 };

 let avgKick = 0.1, avgSnare = 0.1, avgHat = 0.1;
 let kickHits = [], snareHits = [];
 let avgEnergy = 0.35, prevEnergy = 0.35, songAge = 0;

 function reset() {
  for (const k of DRUM_KEYS) { drums[k] = 0; drumCooldown[k] = -Infinity; }
  for (const k of INST_KEYS) {
   instruments[k].activity = 0;
   instruments[k].confidence = 0;
   instruments[k].intensity = 0;
   instruments[k].lastSeenAt = -Infinity;
   instruments[k].soloProb = 0;
  }
  state.soloInstrument = null;
  state.soloConfidence = 0;
  state.vocalType = 'instrumental';
  state.vocalConfidence = 0.5;
  state.section = 'verse';
  state.sectionConfidence = 0.5;
  avgKick = avgSnare = avgHat = 0.1;
  kickHits = [];
  snareHits = [];
  avgEnergy = prevEnergy = 0.35;
  songAge = 0;
 }

 function decayDrums(dt) {
  const d = Math.exp(-dt * 9);
  for (const k of DRUM_KEYS) drums[k] *= d;
 }

 function updateDrums(t, dt, features, rhythm, genrePrior, isSpeech) {
  decayDrums(dt);
  if (isSpeech || !features.noiseGateOpen) return;
  const b = features.bands;
  const kickE = b[0] * 0.45 + b[1] * 0.55;
  const snareE = b[3] * 0.25 + b[6] * 0.55 + b[7] * 0.20;
  const tomE = b[2] * 0.55 + b[3] * 0.45;
  const hatE = b[7] * 0.50 + b[8] * 0.50;

  avgKick += (kickE - avgKick) * Math.min(1, dt * 3);
  avgSnare += (snareE - avgSnare) * Math.min(1, dt * 3);
  avgHat += (hatE - avgHat) * Math.min(1, dt * 3);

  if (kickE > Math.max(0.22, avgKick * 1.42) && t - drumCooldown.kick >= 0.12) {
   drums.kick = Math.min(1, kickE * 1.2);
   drumCooldown.kick = t;
   kickHits.push(t);
   if (kickHits.length > 10) kickHits.shift();
  }
  if (snareE > Math.max(0.22, avgSnare * 1.45) && features.spectralFlux > 0.12 && t - drumCooldown.snare >= 0.14) {
   drums.snare = Math.min(1, snareE * 1.15);
   drumCooldown.snare = t;
   snareHits.push(t);
   if (snareHits.length > 10) snareHits.shift();
  }
  if (tomE > 0.42 && kickE < tomE * 0.85 && t - drumCooldown.tom >= 0.16) {
   drums.tom = Math.min(1, tomE);
   drumCooldown.tom = t;
  }
  if (hatE > Math.max(0.18, avgHat * 1.35) && t - drumCooldown.hihat >= 0.09) {
   drums.hihat = Math.min(1, hatE);
   drumCooldown.hihat = t;
   if (b[8] > 0.55 && features.spectralFlux < 0.22) drums.openHihat = Math.min(1, b[8]);
   if (b[7] > 0.65 && b[8] > 0.65 && features.spectralFlux > 0.32) drums.crash = Math.min(1, (b[7] + b[8]) * 0.55);
   if (b[7] > 0.45 && b[8] < 0.45) drums.ride = Math.min(1, b[7]);
  }

  // Rapid patterns: doubleKick, blastBeat, roll, drumSolo
  const recentKicks = kickHits.filter(x => t - x <= 1.0).length;
  const recentSnares = snareHits.filter(x => t - x <= 1.0).length;
  if (recentKicks >= 5 || (genrePrior && genrePrior.doubleKickBias && recentKicks >= 4)) {
   drums.doubleKick = Math.min(1, recentKicks / 7);
  }
  if (recentKicks >= 5 && recentSnares >= 5 && rhythm.bpm >= 150) {
   drums.blastBeat = Math.min(1, (recentKicks + recentSnares) / 14);
  }
  if (recentSnares >= 5) drums.roll = Math.min(1, recentSnares / 7);
  if (drums.kick > 0.4 && drums.snare > 0.4 && b[4] < 0.32 && b[5] < 0.32) {
   drums.drumSolo = Math.min(1, (drums.kick + drums.snare) * 0.5);
  }
  if (features.spectralFlux < 0.05 && recentKicks === 0 && avgKick > 0.25) {
   drums.drumBreak = 0.6;
  }
 }

 function setInst(key, rawAct, confScale, t, dt, isSolo) {
  const obj = instruments[key];
  const act = Math.max(0, Math.min(1, rawAct));
  obj.activity += (act - obj.activity) * Math.min(1, dt * 8);
  obj.intensity = Math.max(obj.intensity * Math.exp(-dt * 2), act);
  obj.confidence = Math.min(1, act * confScale);
  if (act > 0.28) obj.lastSeenAt = t;
  obj.soloProb += ((isSolo ? act : 0) - obj.soloProb) * Math.min(1, dt * 3);
 }

 function updateInstruments(t, dt, features, audioState, genrePrior, lineup) {
  const b = features.bands;
  const harm = features.harmonicity;
  const flux = features.spectralFlux;
  const isSp = audioState.isSpeech;
  const gp = genrePrior || {};

  // Band-based probabilistic evidence (priors only bias slightly, never fabricate)
  const bassAct = isSp ? 0.04 : (b[0] * 0.4 + b[1] * 0.4 + b[2] * 0.2);
  const drumAct = isSp ? 0.02 : Math.max(drums.kick, drums.snare, drums.hihat * 0.7);
  const gtrAct = isSp ? 0.03 : (b[4] * 0.3 + b[5] * 0.45 + b[6] * 0.25) * (0.65 + (gp.guitar || 0) * 0.6);
  const acGtrAct = isSp ? 0.02 : (b[4] * 0.35 + b[5] * 0.35 + b[7] * 0.30) * harm * (0.5 + (gp.acousticGuitar || 0));
  const keyAct = isSp ? 0.02 : (b[3] * 0.3 + b[4] * 0.4 + b[5] * 0.3) * harm * (0.45 + (gp.synth || gp.piano || 0));
  const vocRaw = audioState.vocal || 0;
  const vocAct = isSp ? 0.05 : vocRaw * (0.7 + harm * 0.3);

  setInst('bass', bassAct, 0.85, t, dt, false);
  setInst('drums', drumAct, 0.9, t, dt, drums.drumSolo > 0.45);
  setInst('electricGuitar', gtrAct, 0.78, t, dt, gtrAct > 0.62 && gtrAct > bassAct * 1.25);
  setInst('acousticGuitar', acGtrAct, 0.65, t, dt, false);
  setInst('piano', keyAct * (gp.piano ? 1.15 : 0.75), 0.62, t, dt, false);
  setInst('synth', keyAct * (gp.synth ? 1.25 : 0.75) + (1 - harm) * b[5] * 0.2, 0.68, t, dt, false);
  setInst('organ', keyAct * 0.65, 0.55, t, dt, false);
  setInst('violin', (b[5] * 0.5 + b[6] * 0.5) * harm * (gp.violin ? 1.3 : 0.45), 0.58, t, dt, false);
  setInst('cello', (b[2] * 0.5 + b[3] * 0.5) * harm * (gp.cello ? 1.3 : 0.4), 0.55, t, dt, false);
  setInst('doubleBass', bassAct * harm * (gp.doubleBass ? 1.2 : 0.4), 0.58, t, dt, false);
  setInst('saxophone', (b[4] * 0.5 + b[5] * 0.5) * harm * (gp.saxophone ? 1.3 : 0.45), 0.60, t, dt, false);
  setInst('trumpet', (b[5] * 0.4 + b[6] * 0.6) * harm * (gp.trumpet ? 1.3 : 0.4), 0.58, t, dt, false);
  setInst('trombone', (b[3] * 0.6 + b[4] * 0.4) * harm * (gp.trombone ? 1.2 : 0.35), 0.52, t, dt, false);
  setInst('accordion', (b[4] * 0.5 + b[5] * 0.5) * harm * (gp.accordion ? 1.3 : 0.35), 0.55, t, dt, false);
  setInst('flute', (b[5] * 0.4 + b[6] * 0.6) * harm * 0.4, 0.50, t, dt, false);
  setInst('banjo', acGtrAct * (gp.banjo ? 1.3 : 0.3), 0.50, t, dt, false);
  setInst('balalaika', acGtrAct * 0.25, 0.45, t, dt, false);
  setInst('percussion', (b[6] * 0.4 + b[7] * 0.6) * flux * (gp.percussion ? 1.4 : 0.6), 0.68, t, dt, false);
  setInst('maleVocals', vocAct * (b[3] >= b[6] ? 0.95 : 0.6), 0.72, t, dt, false);
  setInst('femaleVocals', vocAct * (b[6] > b[3] ? 0.95 : 0.6), 0.72, t, dt, false);
  setInst('choir', vocAct * harm * (b[4] > 0.45 ? 0.8 : 0.4), 0.55, t, dt, false);
  setInst('speech', isSp ? audioState.speechLikelihood : 0, 0.92, t, dt, false);

  // Solo estimation
  if (isSp || audioState.isSilence) {
   state.soloInstrument = null;
   state.soloConfidence = 0;
  } else if (drums.drumSolo > 0.5) {
   state.soloInstrument = 'drum';
   state.soloConfidence = Math.min(1, drums.drumSolo);
  } else if (instruments.electricGuitar.soloProb > 0.55 && (!lineup || lineup.styleId !== 'techno')) {
   state.soloInstrument = 'guitar';
   state.soloConfidence = Math.min(1, instruments.electricGuitar.soloProb);
  } else {
   state.soloInstrument = null;
   state.soloConfidence = 0;
  }
 }

 function updateVocalAndStructure(t, dt, features, audioState, rhythm) {
  songAge += dt;
  const e = audioState.intensity;
  avgEnergy += (e - avgEnergy) * Math.min(1, dt * 0.22);
  const eDelta = e - prevEnergy;
  prevEnergy = e;

  // Vocal classification
  if (audioState.isSilence) {
   state.vocalType = 'silence';
   state.vocalConfidence = 0.95;
  } else if (audioState.mode === 'ad') {
   state.vocalType = 'ad';
   state.vocalConfidence = 0.75;
  } else if (audioState.isSpeech) {
   state.vocalType = audioState.autoStudio ? 'radioHost' : 'normalSpeech';
   state.vocalConfidence = audioState.speechLikelihood;
  } else if (audioState.vocal > 0.35) {
   if (features.spectralFlatness > 0.45 && audioState.bass > 0.5) state.vocalType = 'metalGrowl';
   else if (audioState.zcr > 0.45 && rhythm.bpm >= 75 && rhythm.bpm <= 115 && features.spectralFlux > 0.25) state.vocalType = 'rap';
   else if (features.harmonicity > 0.72 && audioState.vocal > 0.65 && audioState.bass < 0.35) state.vocalType = 'opera';
   else state.vocalType = 'singing';
   state.vocalConfidence = Math.min(1, audioState.vocal * 1.15);
  } else {
   state.vocalType = 'instrumental';
   state.vocalConfidence = 0.7;
  }

  // Rolling probabilistic musical section
  const isSparsePulse = features.spectralFlatness < 0.08 && features.spectralCentroid < 0.06 && audioState.vocal < 0.08;
  if (audioState.isSilence) {
   state.section = 'break';
   state.sectionConfidence = 0.9;
  } else if (!features.noiseGateOpen || isSparsePulse) {
   state.section = 'unknown';
   state.sectionConfidence = 0.35;
  } else if (songAge < 8 && e < avgEnergy * 0.95) {
   state.section = 'intro';
   state.sectionConfidence = 0.65;
  } else if (state.soloInstrument === 'guitar') {
   state.section = 'guitar_solo';
   state.sectionConfidence = state.soloConfidence;
  } else if (state.soloInstrument === 'drum') {
   state.section = 'drum_solo';
   state.sectionConfidence = state.soloConfidence;
  } else if (eDelta > 0.14 && e > avgEnergy * 1.25) {
   state.section = 'drop';
   state.sectionConfidence = 0.72;
  } else if (eDelta > 0.04 && e > 0.45) {
   state.section = 'buildup';
   state.sectionConfidence = 0.64;
  } else if (e > avgEnergy * 1.20 && e > 0.52) {
   state.section = e > 0.80 ? 'climax' : 'chorus';
   state.sectionConfidence = 0.76;
  } else if (e < avgEnergy * 0.65) {
   state.section = e < 0.22 ? 'quiet' : 'breakdown';
   state.sectionConfidence = 0.7;
  } else if (audioState.vocal < 0.2) {
   state.section = 'instrumental';
   state.sectionConfidence = 0.65;
  } else {
   state.section = 'verse';
   state.sectionConfidence = 0.68;
  }
 }

 window.GLS_AUDIO_DETECTORS = {
  state,
  reset,
  updateDrums,
  updateInstruments,
  updateVocalAndStructure
 };
})();
