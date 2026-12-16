(() => {
 const T = {
  phase: 'live', // 'live' | 'bow' | 'exit' | 'lights' | 'enter'
  start: 0,
  artistKey: '',
  pendingRoster: null,
  pendingArtistName: ''
 };

 const DUR = { bow: 0.9, exit: 0.9, lights: 0.7, enter: 0.9 };

 function startTransition(newKey, newName, newRoster, t) {
  if (!T.artistKey) {
   T.artistKey = newKey;
   return false; // First artist -> apply immediately
  }
  if (T.artistKey === newKey) {
   return false; // Same artist -> keep current band!
  }
  T.phase = 'bow';
  T.start = t;
  T.pendingRoster = newRoster;
  T.pendingArtistName = newName;
  T.pendingKey = newKey;
  return true;
 }

 function updateTransition(t, applyPending) {
  if (T.phase === 'live') return { phase: 'live', u: 1, dim: 0 };
  const elapsed = t - T.start;
  const dur = DUR[T.phase] || 0.8;
  const u = Math.min(1, Math.max(0, elapsed / dur));

  if (u >= 1) {
   if (T.phase === 'bow') {
    T.phase = 'exit';
    T.start = t;
   } else if (T.phase === 'exit') {
    T.phase = 'lights';
    T.start = t;
    if (T.pendingRoster && applyPending) {
     applyPending(T.pendingRoster, T.pendingKey);
     T.artistKey = T.pendingKey;
     T.pendingRoster = null;
    }
   } else if (T.phase === 'lights') {
    T.phase = 'enter';
    T.start = t;
   } else if (T.phase === 'enter') {
    T.phase = 'live';
   }
  }

  let dim = 0;
  if (T.phase === 'lights') dim = 0.65 * Math.sin(u * Math.PI);
  return { phase: T.phase, u, dim };
 }

 function applyTransitionPose(c, pose, tr) {
  if (!tr || tr.phase === 'live') return pose;
  const u = tr.u;
  if (tr.phase === 'bow') {
   const a = Math.sin(u * Math.PI);
   pose.torsoLean = 0.6 * a;
   pose.headRoll = 0.3 * a;
  } else if (tr.phase === 'exit') {
   const dir = c.slotX < 450 ? -1 : 1;
   pose.pelvisX = dir * u * 520;
   pose.jump = Math.abs(Math.sin(u * Math.PI * 5)) * 12;
  } else if (tr.phase === 'lights') {
   pose.pelvisX = -9999; // Offstage while roadies rearrange
  } else if (tr.phase === 'enter') {
   const dir = c.slotX < 450 ? -1 : 1;
   pose.pelvisX = dir * (1 - u) * 520;
   pose.jump = Math.abs(Math.sin(u * Math.PI * 5)) * 12;
  }
  return pose;
 }

 function drawRoadies(g, tr) {
  if (!tr || tr.phase !== 'lights') return;
  const { ell, seg } = window.GLS_SKELETON;
  const u = tr.u;
  g.save();
  g.globalAlpha = 0.75;
  for (const dir of [-1, 1]) {
   const rx = 450 + dir * (220 - Math.sin(u * Math.PI) * 140);
   ell(g, rx, 285, 22, 32, '#161123');
   ell(g, rx, 240, 16, 16, '#161123');
   seg(g, rx, 280, rx - dir * 32, 270, '#a79ab8', 6);
  }
  g.restore();
 }

 function resetTransition() {
  T.phase = 'live';
  T.artistKey = '';
  T.pendingRoster = null;
 }

 window.GLS_TRANSITION = {
  state: T,
  start: startTransition,
  update: updateTransition,
  applyPose: applyTransitionPose,
  drawRoadies,
  reset: resetTransition
 };
})();
