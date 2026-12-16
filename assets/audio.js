(() => {
 const A = {
  bpm: 112,
  volume: 0,
  bass: 0,
  mid: 0,
  high: 0,
  beat: 0,
  fast: false,
  intensity: 0.35,
  section: 'verse', // 'verse' | 'chorus' | 'breakdown'
  solo: null,       // 'guitar' | 'drum' | null
  isSilence: false,
  isSpeech: false,
  tempoChanged: false,
  phase: 0,
  lastHit: -Infinity,
  intervals: [],
  hit: 0
 };

 let stamp = 0, average = 0, previous = 0, avgIntensity = 0.3;
 let silenceTime = 0, speechScore = 0, prevBpm = 112;
 let bassHist = [], midHist = [], highHist = [];

 function resetAudio() {
  A.bpm = 112;
  A.volume = A.bass = A.mid = A.high = A.beat = A.phase = 0;
  A.fast = false;
  A.intensity = 0.35;
  A.section = 'verse';
  A.solo = null;
  A.isSilence = false;
  A.isSpeech = false;
  A.tempoChanged = false;
  A.lastHit = -Infinity;
  A.intervals = [];
  A.hit = 0;
  stamp = average = previous = silenceTime = speechScore = 0;
  avgIntensity = 0.3;
  prevBpm = 112;
  bassHist = [];
  midHist = [];
  highHist = [];
  // Keep legacy globals synchronized for test.cjs compatibility
  window.beat = 0;
  window.fast = false;
  window.phase = 0;
  window.lastHit = -Infinity;
  window.intervals = A.intervals;
  window.hit = 0;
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

 function updateAudio(t, live, react, currentStation) {
  if (!live) {
   A.volume = A.bass = A.mid = A.high = 0;
   A.beat *= 0.92;
   A.solo = null;
   A.isSilence = true;
   window.beat = A.beat;
   return false;
  }

  const dt = Math.max(0, Math.min(0.08, t - stamp));
  stamp = t;
  let triggeredPulse = false;

  if (react && window.Native) {
   const vol = (window.Native.energy ? window.Native.energy() : 0) / 128;
   const low = window.Native.low ? window.Native.low() : 0;
   const mid = window.Native.mids ? window.Native.mids() : low * 0.55;
   const high = window.Native.highs ? window.Native.highs() : vol * 24;
   const power = low + vol * 6;

   A.volume = vol;
   A.bass = Math.min(1, low / 65);
   A.mid = Math.min(1, mid / 50);
   A.high = Math.min(1, high / 45);
   A.beat = Math.max(A.beat * Math.exp(-dt * 5), vol);

   if (power > 2 && power > average * 1.32 && power > previous * 1.13) {
    triggeredPulse = pulseAudio(t);
   }
   previous = power;
   average += (power - average) * (1 - Math.exp(-dt * 4));

   // Silence & speech detection
   if (vol < 0.045) silenceTime += dt;
   else silenceTime = Math.max(0, silenceTime - dt * 2.5);
   A.isSilence = silenceTime > 0.65;

   const rhythmic = A.intervals.length >= 3;
   if (vol > 0.06 && !rhythmic && A.mid > A.bass * 1.4 && A.high < 0.35) {
    speechScore = Math.min(1, speechScore + dt * 0.45);
   } else {
    speechScore = Math.max(0, speechScore - dt * 0.6);
   }
   A.isSpeech = speechScore > 0.72;

   // Band balance for solos & sections
   bassHist.push(A.bass); if (bassHist.length > 45) bassHist.shift();
   midHist.push(A.mid); if (midHist.length > 45) midHist.shift();
   highHist.push(A.high); if (highHist.length > 45) highHist.shift();

   const instNow = Math.min(1, vol * 0.75 + A.bass * 0.35 + A.high * 0.25);
   A.intensity += (instNow - A.intensity) * (1 - Math.exp(-dt * 3.5));
   avgIntensity += (A.intensity - avgIntensity) * (1 - Math.exp(-dt * 0.25));

   if (A.isSilence) A.section = 'breakdown';
   else if (A.intensity > avgIntensity * 1.22 && A.intensity > 0.48) A.section = 'chorus';
   else A.section = 'verse';

   const bMean = avg(bassHist), mMean = avg(midHist), hMean = avg(highHist);
   if (A.isSpeech || A.isSilence) A.solo = null;
   else if (mMean > bMean * 1.45 && hMean > 0.25) A.solo = 'guitar';
   else if (bMean > 0.42 && hMean > 0.36 && mMean < bMean * 0.95) A.solo = 'drum';
   else A.solo = null;
  } else {
   // Genre / tag-based fallback when Visualizer/Web Audio isn't active
   const tags = (currentStation && currentStation.t) || '';
   const isFast = /metal|punk|hard rock|techno|dance|drum.?n.?bass|thrash|speed/i.test(tags);
   const isSlow = /ballad|ambient|chill|jazz|blues|classical|acoustic|lounge/i.test(tags);
   const speed = isFast ? 2.6 : isSlow ? 1.25 : 1.85;
   if (t - A.lastHit >= 1 / speed) triggeredPulse = pulseAudio(t);
   A.beat = 0.24 + 0.72 * Math.exp(-8 * (t - A.lastHit));
   A.volume = A.beat * 0.85;
   A.bass = A.beat * 0.75;
   A.mid = 0.4 + 0.25 * Math.sin(t * 2.1);
   A.high = 0.3 + 0.2 * Math.cos(t * 3.3);
   A.intensity = isFast ? 0.8 : isSlow ? 0.32 : 0.56;
   A.isSilence = false;
   A.isSpeech = /talk|news|speech|hír|beszélgetős|sport/i.test(tags);
   const cycle = Math.floor(t / 16) % 4;
   A.section = cycle === 2 ? 'chorus' : cycle === 3 ? 'breakdown' : 'verse';
   A.solo = !A.isSpeech && Math.floor(t / 11) % 7 === 5 ? (Math.floor(t / 11) % 2 ? 'guitar' : 'drum') : null;
  }

  if (t - A.lastHit > 0.96) {
   A.fast = false;
   window.fast = false;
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
