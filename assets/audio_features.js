(() => {
 // 9 logarithmic frequency bands (Hz)
 const BAND_RANGES = [
  [20, 60],     // 0: Sub-bass
  [60, 120],    // 1: Kick / bass
  [120, 250],   // 2: Bass guitar / low instruments
  [250, 500],   // 3: Low-mids
  [500, 1000],  // 4: Instruments / vocals
  [1000, 2000], // 5: Melody / guitar / vocals
  [2000, 4000], // 6: Vocals / guitar / snare
  [4000, 8000], // 7: Cymbals / transients
  [8000, 16000] // 8: Highs / cymbals
 ];

 const bands = new Float32Array(9);
 const prevBands = new Float32Array(9);
 const noiseFloor = new Float32Array(9);
 const peakGain = new Float32Array(9);
 const mfcc = new Float32Array(13);
 const chroma = new Float32Array(12);
 peakGain.fill(0.35);

 const state = {
  bands,
  spectralFlux: 0,
  spectralCentroid: 0,
  spectralRolloff: 0,
  spectralFlatness: 0,
  harmonicity: 0,
  mfcc,
  chroma,
  autoGain: 1.0,
  noiseGateOpen: false
 };

 function reset() {
  bands.fill(0);
  prevBands.fill(0);
  noiseFloor.fill(0.01);
  peakGain.fill(0.35);
  mfcc.fill(0);
  chroma.fill(0);
  state.spectralFlux = 0;
  state.spectralCentroid = 0;
  state.spectralRolloff = 0;
  state.spectralFlatness = 0;
  state.harmonicity = 0;
  state.autoGain = 1.0;
  state.noiseGateOpen = false;
 }

 function update(fftArray, sampleRate, legacy, profile, dt) {
  prevBands.set(bands);
  const useFft = fftArray && fftArray.length >= 32;
  const sr = sampleRate || 48000;

  if (useFft) {
   const nBins = fftArray.length;
   const binHz = (sr * 0.5) / nBins;
   for (let b = 0; b < 9; b++) {
    const lo = Math.max(1, Math.floor(BAND_RANGES[b][0] / binHz));
    const hi = Math.min(nBins - 1, Math.max(lo, Math.ceil(BAND_RANGES[b][1] / binHz)));
    let sum = 0;
    for (let i = lo; i <= hi; i++) sum += fftArray[i] / 255;
    const raw = sum / (hi - lo + 1);
    noiseFloor[b] += (Math.min(raw, noiseFloor[b] * 1.4) - noiseFloor[b]) * Math.min(1, dt * 0.35);
    const cleaned = Math.max(0, raw - noiseFloor[b] * 0.85);
    peakGain[b] = Math.max(0.22, peakGain[b] * (1 - dt * 0.08), cleaned);
    const norm = Math.min(1, cleaned / peakGain[b]);
    bands[b] += (norm - bands[b]) * Math.min(1, dt * 16);
   }
  } else {
   // Map legacy Native bands smoothly into 9-band representation
   const low = Math.min(1, (legacy.low || 0) / 70);
   const mid = Math.min(1, (legacy.mids || 0) / 55);
   const high = Math.min(1, (legacy.highs || 0) / 50);
   const voc = Math.min(1, (legacy.vocal || 0) / 55);
   const vol = Math.min(1, (legacy.energy || 0) / 128);
   const targets = [
    low * 0.85,
    low,
    low * 0.72 + mid * 0.25,
    mid * 0.8 + low * 0.15,
    Math.max(mid, voc * 0.9),
    voc * 0.95,
    voc * 0.75 + high * 0.35,
    high,
    high * 0.78 + vol * 0.12
   ];
   const alpha = Math.min(1, dt * 16);
   for (let b = 0; b < 9; b++) {
    bands[b] += (Math.min(1, targets[b]) - bands[b]) * alpha;
   }
  }

  // Spectral flux (half-wave rectified positive change across bands)
  let flux = 0, weightedSum = 0, totalE = 0, logSum = 0, arithSum = 0;
  for (let b = 0; b < 9; b++) {
   const diff = bands[b] - prevBands[b];
   if (diff > 0) flux += diff;
   const centerFreq = (BAND_RANGES[b][0] + BAND_RANGES[b][1]) * 0.5;
   weightedSum += centerFreq * bands[b];
   totalE += bands[b];
   const eps = Math.max(0.001, bands[b]);
   logSum += Math.log(eps);
   arithSum += eps;
  }
  state.spectralFlux = Math.min(1, flux / 2.2);
  state.spectralCentroid = totalE > 0.01 ? Math.min(1, (weightedSum / totalE) / 8000) : 0;

  // Spectral rolloff (85% energy band)
  let cum = 0, rollIdx = 0;
  const target85 = totalE * 0.85;
  for (let b = 0; b < 9; b++) {
   cum += bands[b];
   if (cum >= target85) { rollIdx = b; break; }
  }
  state.spectralRolloff = rollIdx / 8;

  // Spectral flatness (geometric mean / arithmetic mean)
  const geo = Math.exp(logSum / 9);
  const arith = arithSum / 9;
  state.spectralFlatness = arith > 0.001 ? Math.min(1, geo / arith) : 1;
  state.harmonicity = Math.max(0, 1 - state.spectralFlatness);
  state.noiseGateOpen = totalE > 0.08;

  // Lightweight DCT-based MFCC & Chroma in high/ultra profiles
  if (profile && profile.useMfcc) {
   for (let k = 0; k < 13; k++) {
    let s = 0;
    for (let b = 0; b < 9; b++) {
     s += Math.log(0.01 + bands[b]) * Math.cos((Math.PI * k * (b + 0.5)) / 9);
    }
    mfcc[k] = s * 0.25;
   }
  }
  if (profile && profile.useChroma && useFft) {
   chroma.fill(0);
   const nBins = fftArray.length;
   const binHz = (sr * 0.5) / nBins;
   const maxBin = Math.min(nBins - 1, Math.floor(2200 / binHz));
   for (let i = 2; i <= maxBin; i++) {
    const freq = i * binHz;
    if (freq < 65) continue;
    const midi = Math.round(12 * Math.log2(freq / 440) + 69);
    const pc = ((midi % 12) + 12) % 12;
    chroma[pc] += fftArray[i] / 255;
   }
   let cMax = 0.001;
   for (let p = 0; p < 12; p++) if (chroma[p] > cMax) cMax = chroma[p];
   for (let p = 0; p < 12; p++) chroma[p] /= cMax;
  }

  return state;
 }

 window.GLS_AUDIO_FEATURES = {
  BAND_RANGES,
  state,
  reset,
  update
 };
})();
