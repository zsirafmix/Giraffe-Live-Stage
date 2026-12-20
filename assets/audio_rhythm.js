(() => {
 const MAX_SLOTS = 800; // 8.0s at 100Hz
 const onsetBuf = new Float32Array(MAX_SLOTS);
 const ioiTimes = new Float64Array(96);
 let ioiIdx = 0, ioiCount = 0;
 let bufIdx = 0, bufCount = 0, lastSampleAt = -1, lastEstAt = -1;
 let prevEnergy = 0, avgOnset = 0.05;
 let smoothRateHz = 100;
 let stableHits = 0, prevEstBpm = 112;

 const state = {
  bpm: 112,
  bpmConfidence: 0.2,
  bpmCandidates: [],
  perceivedBpm: 112,
  subdivisionRate: 112,
  beatPhase: 0,
  beatConfidence: 0.2,
  nextBeatInSec: 0.5,
  tempoStability: 0.5,
  tempoAmbiguity: 0.5,
  onsetRate: 0,
  analysisRateHz: 100,
  tempoChanged: false,
  syncopation: 0,
  onsetStrength: 0,
  lastOnsetAt: -Infinity,
  barBeat: 0
 };

 function reset() {
  onsetBuf.fill(0);
  ioiTimes.fill(0);
  ioiIdx = ioiCount = bufIdx = bufCount = 0;
  lastSampleAt = lastEstAt = -1;
  prevEnergy = 0;
  avgOnset = 0.05;
  smoothRateHz = 100;
  stableHits = 0;
  prevEstBpm = 112;
  state.bpm = 112;
  state.bpmConfidence = 0.2;
  state.bpmCandidates = [];
  state.perceivedBpm = 112;
  state.subdivisionRate = 112;
  state.beatPhase = 0;
  state.beatConfidence = 0.2;
  state.nextBeatInSec = 0.5;
  state.tempoStability = 0.5;
  state.tempoAmbiguity = 0.5;
  state.onsetRate = 0;
  state.analysisRateHz = 100;
  state.tempoChanged = false;
  state.syncopation = 0;
  state.onsetStrength = 0;
  state.lastOnsetAt = -Infinity;
  state.barBeat = 0;
 }

 function targetHzForProfile(profile) {
  const id = profile && profile.id ? profile.id : 'normal';
  if (id === 'eco') return 50;
  if (id === 'ultra') return 200;
  return 100;
 }

 function parabolicPeak(y0, y1, y2) {
  const denom = y0 - 2 * y1 + y2;
  if (Math.abs(denom) < 1e-6) return 0;
  return Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / denom));
 }

 function ioiSupport(bpm, t) {
  if (ioiCount < 3) return 0;
  const period = 60 / bpm;
  let hits = 0, total = 0;
  for (let i = 0; i < ioiCount - 1; i++) {
   const t1 = ioiTimes[(ioiIdx - 1 - i + 96) % 96];
   const t2 = ioiTimes[(ioiIdx - 2 - i + 96) % 96];
   const dt = t1 - t2;
   if (t - t1 > 8.0 || dt <= 0.14 || dt > 1.8) continue;
   total++;
   const err = Math.abs(dt - period) / period;
   if (err < 0.08) hits += 1.0 - err * 6;
  }
  return total > 0 ? Math.min(1, hits / Math.max(2, total * 0.7)) : 0;
 }

 function estimateTempo(t, rateHz, genrePrior) {
  const win = Math.min(bufCount, Math.round(rateHz * 8));
  if (win < Math.round(rateHz * 2.2)) return null;

  const minLag = Math.max(4, Math.floor((60 * rateHz) / 290));
  const maxLag = Math.min(win - 4, Math.ceil((60 * rateHz) / 38));
  const corrs = new Float32Array(maxLag + 2);

  let rawBestLag = minLag, rawBest = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
   let sum = 0, nA = 0, nB = 0;
   const n = win - lag;
   for (let i = 0; i < n; i++) {
    const a = onsetBuf[(bufIdx - 1 - i + MAX_SLOTS) % MAX_SLOTS];
    const b = onsetBuf[(bufIdx - 1 - i - lag + MAX_SLOTS * 2) % MAX_SLOTS];
    sum += a * b;
    nA += a * a;
    nB += b * b;
   }
   const c = sum / (Math.sqrt(nA * nB) + 1e-6);
   corrs[lag] = c;
   if (c > rawBest * 1.08) { rawBest = c; rawBestLag = lag; }
  }
  if (rawBest < 0.10) return null;

  // Compute IOI onset rate (beats/min equivalent)
  let recentOnsets = 0;
  for (let i = 0; i < ioiCount; i++) {
   if (t - ioiTimes[(ioiIdx - 1 - i + 96) % 96] <= 4.0) recentOnsets++;
  }
  const onsetBpm = (recentOnsets / 4.0) * 60;
  state.onsetRate = Number((recentOnsets / 4.0).toFixed(2));

  // Parabolic interpolation around rawBestLag
  const frac = parabolicPeak(corrs[Math.max(minLag, rawBestLag - 1)], corrs[rawBestLag], corrs[Math.min(maxLag, rawBestLag + 1)]);
  const baseBpm = (60 * rateHz) / Math.max(1, rawBestLag + frac);

  // Evaluate harmonic family: B/3, B/2, B, B*2, B*3
  const mults = [1 / 3, 0.5, 1, 2, 3];
  const candidates = [];
  for (const m of mults) {
   const candBpm = baseBpm * m;
   if (candBpm < 38 || candBpm > 285) continue;
   const lagF = (60 * rateHz) / candBpm;
   const lagI = Math.round(lagF);
   const acScore = (lagI >= minLag && lagI <= maxLag) ? corrs[lagI] : 0;
   const ioiScore = ioiSupport(candBpm, t);
   // Onset density match (crucial for distinguishing 70 vs 140 vs 280!)
   const densityDiff = onsetBpm > 20 ? Math.abs(candBpm - onsetBpm) / Math.max(candBpm, onsetBpm) : 0.3;
   const densityScore = Math.max(0, 1 - densityDiff * 1.4);
   let priorBonus = 0;
   if (genrePrior && genrePrior.tempoRange && candBpm >= genrePrior.tempoRange[0] && candBpm <= genrePrior.tempoRange[1]) {
    priorBonus = 0.06;
   }
   const score = acScore * 0.35 + ioiScore * 0.40 + densityScore * 0.25 + priorBonus;
   candidates.push({ bpm: Math.round(candBpm), exactBpm: candBpm, score: Number(score.toFixed(3)) });
  }
  candidates.sort((a, b) => b.score - a.score);
  if (!candidates.length) return null;

  const top = candidates[0];
  const second = candidates[1] || { score: 0 };
  const ambiguity = Math.max(0, Math.min(1, 1 - (top.score - second.score) * 3.5));
  return {
   bpm: Math.max(40, Math.min(280, top.bpm)),
   conf: Math.max(0.1, Math.min(0.96, top.score * 0.82 + (1 - ambiguity) * 0.18)),
   candidates: candidates.slice(0, 4),
   ambiguity
  };
 }

 function update(t, dt, features, profile, genrePrior) {
  const b = features.bands;
  const energy = b[0] * 0.35 + b[1] * 0.40 + b[6] * 0.15 + b[7] * 0.10;
  const delta = Math.max(0, energy - prevEnergy);
  prevEnergy = energy;

  const onset = Math.min(1, features.spectralFlux * 0.6 + delta * 1.8);
  state.onsetStrength = onset;
  avgOnset += (onset - avgOnset) * Math.min(1, dt * 1.8);

  const isBeatOnset = onset > Math.max(0.13, avgOnset * 1.5) && (t - state.lastOnsetAt) >= 0.16;
  if (isBeatOnset) {
   state.lastOnsetAt = t;
   ioiTimes[ioiIdx] = t;
   ioiIdx = (ioiIdx + 1) % 96;
   if (ioiCount < 96) ioiCount++;
   const phaseErr = state.beatPhase > 0.5 ? state.beatPhase - 1.0 : state.beatPhase;
   state.beatPhase = (state.beatPhase - phaseErr * 0.35 + 1) % 1;
   state.barBeat = (state.barBeat + 1) % 4;
   state.beatConfidence = Math.min(0.96, state.beatConfidence * 0.7 + 0.3);
  } else {
   state.beatConfidence = Math.max(0.1, state.beatConfidence - dt * 0.08);
  }

  const targetHz = targetHzForProfile(profile);
  const actualHz = dt > 0.001 ? Math.min(targetHz, Math.max(20, 1 / dt)) : targetHz;
  smoothRateHz += (actualHz - smoothRateHz) * 0.15;
  state.analysisRateHz = Math.round(smoothRateHz);

  // Sample onset buffer at targetHz (or actual rate when slower)
  const stepSec = 1 / Math.max(20, Math.min(targetHz, actualHz));
  if (lastSampleAt < 0 || (t - lastSampleAt) >= stepSec - 0.002) {
   lastSampleAt = t;
   onsetBuf[bufIdx] = onset;
   bufIdx = (bufIdx + 1) % MAX_SLOTS;
   if (bufCount < MAX_SLOTS) bufCount++;
  }

  if (lastEstAt < 0 || (t - lastEstAt) >= 0.35) {
   lastEstAt = t;
   const est = estimateTempo(t, state.analysisRateHz, genrePrior);
   if (est) {
    if (Math.abs(est.bpm - prevEstBpm) <= 3) stableHits++;
    else { prevEstBpm = est.bpm; stableHits = 1; }
    state.bpmCandidates = est.candidates;
    state.tempoAmbiguity = Number(est.ambiguity.toFixed(2));
    state.tempoStability = Number(Math.min(1, stableHits / 4).toFixed(2));
    if (stableHits >= 2 || Math.abs(est.bpm - state.bpm) <= 3) {
     state.tempoChanged = Math.abs(est.bpm - state.bpm) >= 12;
     state.bpm = est.bpm;
     state.bpmConfidence = Number(est.conf.toFixed(2));
     state.perceivedBpm = est.bpm > 180 ? Math.round(est.bpm / 2) : est.bpm;
     state.subdivisionRate = Math.round(state.onsetRate * 60) || est.bpm;
    }
   }
  }

  const beatsPerSec = state.bpm / 60;
  state.beatPhase = (state.beatPhase + dt * beatsPerSec) % 1;
  state.nextBeatInSec = (1 - state.beatPhase) / Math.max(0.5, beatsPerSec);

  const offbeat = state.beatPhase > 0.3 && state.beatPhase < 0.7 ? onset : 0;
  state.syncopation += (offbeat - state.syncopation) * Math.min(1, dt * 3);
  return isBeatOnset;
 }

 window.GLS_AUDIO_RHYTHM = {
  state,
  reset,
  update
 };
})();
