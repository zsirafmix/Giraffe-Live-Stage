(() => {
 const PERF_PROFILES = {
  eco: {
   id: 'eco',
   label: 'ECO (Projektor / Alacsony)',
   fftSize: 256,
   bands: 9,
   useMfcc: false,
   useChroma: false,
   useAutocorr: false,
   useStructure: false,
   useMl: false,
   sampleIntervalMs: 65
  },
  normal: {
   id: 'normal',
   label: 'NORMAL (Általános)',
   fftSize: 512,
   bands: 9,
   useMfcc: false,
   useChroma: false,
   useAutocorr: true,
   useStructure: true,
   useMl: false,
   sampleIntervalMs: 40
  },
  high: {
   id: 'high',
   label: 'HIGH (Erős eszköz)',
   fftSize: 1024,
   bands: 9,
   useMfcc: true,
   useChroma: true,
   useAutocorr: true,
   useStructure: true,
   useMl: true,
   sampleIntervalMs: 25
  },
  ultra: {
   id: 'ultra',
   label: 'ULTRA (PC / Csúcskészülék)',
   fftSize: 2048,
   bands: 9,
   useMfcc: true,
   useChroma: true,
   useAutocorr: true,
   useStructure: true,
   useMl: true,
   sampleIntervalMs: 16
  }
 };

 const GENRE_PRIORS = {
  heavy_metal: { guitar: 0.22, bass: 0.14, drums: 0.20, doubleKickBias: 0.18, tempoRange: [95, 185] },
  thrash_metal: { guitar: 0.24, bass: 0.14, drums: 0.24, doubleKickBias: 0.28, tempoRange: [140, 220] },
  black_metal: { guitar: 0.20, drums: 0.25, doubleKickBias: 0.30, tempoRange: [150, 240] },
  hard_rock: { guitar: 0.22, bass: 0.15, drums: 0.16, vocals: 0.12, tempoRange: [90, 155] },
  punk: { guitar: 0.20, bass: 0.14, drums: 0.20, tempoRange: [135, 210] },
  grunge: { guitar: 0.22, bass: 0.16, drums: 0.15, tempoRange: [85, 140] },
  rock_and_roll: { guitar: 0.18, piano: 0.10, drums: 0.15, tempoRange: [115, 175] },
  blues: { guitar: 0.24, harmonica: 0.10, vocals: 0.12, tempoRange: [60, 125] },
  jazz: { saxophone: 0.18, piano: 0.16, doubleBass: 0.16, drums: 0.14, tempoRange: [70, 190] },
  country: { acousticGuitar: 0.22, violin: 0.12, banjo: 0.14, tempoRange: [80, 145] },
  reggae: { bass: 0.24, guitar: 0.14, offbeatBias: 0.25, tempoRange: [68, 112] },
  pop: { vocals: 0.22, synth: 0.14, drums: 0.14, tempoRange: [95, 138] },
  disco: { bass: 0.20, synth: 0.14, drums: 0.18, vocals: 0.14, tempoRange: [110, 132] },
  hiphop: { bass: 0.24, drums: 0.18, rapBias: 0.28, tempoRange: [75, 115] },
  techno: { bass: 0.26, synth: 0.22, drums: 0.22, tempoRange: [122, 152] },
  trance: { synth: 0.26, bass: 0.20, drums: 0.18, tempoRange: [128, 145] },
  dnb: { bass: 0.26, drums: 0.28, synth: 0.14, tempoRange: [160, 185] },
  synthpop: { synth: 0.26, vocals: 0.16, drums: 0.14, tempoRange: [100, 135] },
  classical: { violin: 0.24, cello: 0.18, piano: 0.16, dynamicRangeBias: 0.25, tempoRange: [50, 150] },
  hungarian_folk: { violin: 0.24, accordion: 0.14, doubleBass: 0.14, tempoRange: [85, 165] },
  mulatos: { synth: 0.20, accordion: 0.20, vocals: 0.16, tempoRange: [110, 150] },
  latin: { percussion: 0.24, trumpet: 0.14, guitar: 0.14, tempoRange: [90, 140] },
  ska: { trumpet: 0.18, saxophone: 0.16, guitar: 0.16, offbeatBias: 0.22, tempoRange: [115, 165] },
  acoustic: { acousticGuitar: 0.26, vocals: 0.18, piano: 0.12, tempoRange: [65, 120] }
 };

 function detectAutoProfile(fpsMeasured) {
  const st = window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {};
  if (st.audioProfile && PERF_PROFILES[st.audioProfile]) return PERF_PROFILES[st.audioProfile];
  if (st.projectorMode || st.batterySaver) return PERF_PROFILES.eco;
  let dev = {};
  try {
   if (window.Native && window.Native.deviceProfile) dev = JSON.parse(window.Native.deviceProfile() || '{}');
  } catch (e) {}
  if (dev.projector || dev.lowRam) return PERF_PROFILES.eco;
  const cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
  const mem = (typeof navigator !== 'undefined' && navigator.deviceMemory) || 4;
  if (typeof fpsMeasured === 'number' && fpsMeasured > 5 && fpsMeasured < 24) return PERF_PROFILES.eco;
  if (dev.tv || cores <= 2 || mem <= 2) return PERF_PROFILES.normal;
  if (cores >= 8 && mem >= 6 && !window.Native) return PERF_PROFILES.ultra;
  return PERF_PROFILES.high;
 }

 function getGenrePrior(styleId) {
  return GENRE_PRIORS[styleId] || GENRE_PRIORS.hard_rock;
 }

 window.GLS_AUDIO_PROFILES = {
  PERF_PROFILES,
  GENRE_PRIORS,
  detectAutoProfile,
  getGenrePrior
 };
})();
