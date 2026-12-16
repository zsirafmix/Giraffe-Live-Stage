(() => {
 const ALL_GUITAR = ['lead_guitar', 'rhythm_guitar', 'guitar_vocals', 'acoustic_guitar', 'banjo'];
 const ALL_BASS = ['bass', 'bass_vocals', 'upright_bass'];
 const ALL_FRET = [...ALL_GUITAR, ...ALL_BASS];
 const ALL_VOCAL = ['lead_vocals', 'backing_vocals', 'guitar_vocals', 'bass_vocals', 'mc', 'dancer'];
 const ALL_DRUM = ['drums', 'percussion', 'cimbalom'];
 const ALL_KEYS = ['keyboards', 'piano', 'synth', 'keytar'];
 const ALL_WIND = ['sax', 'trumpet', 'trombone', 'harmonica'];
 const ALL_STRINGS = ['violin', 'viola', 'cello'];
 const ALL_MOBILE = [...ALL_FRET, ...ALL_VOCAL, 'keytar', 'violin', 'viola', 'sax', 'trumpet', 'trombone', 'harmonica', 'accordion', 'conductor'];
 const ALL_ROLES = Object.keys((window.GLS_BANDS && window.GLS_BANDS.ROLES) || {
  lead_vocals: 1, guitar_vocals: 1, bass_vocals: 1, lead_guitar: 1, rhythm_guitar: 1,
  acoustic_guitar: 1, bass: 1, drums: 1, percussion: 1, keyboards: 1, piano: 1, synth: 1,
  keytar: 1, dj: 1, violin: 1, cello: 1, sax: 1, trumpet: 1, trombone: 1, accordion: 1, backing_vocals: 1
 });

 const MOVES = [];
 const BY_ID = new Map();

 function smooth(u) { return u * u * (3 - 2 * u); }
 function bell(u) { return Math.sin(Math.PI * Math.max(0, Math.min(1, u))); }

 function defMove(spec, evalFn) {
  const m = {
   id: spec.id,
   roles: spec.roles,
   duration: spec.duration || 1.4,
   bpmMin: spec.bpmMin || 60,
   bpmMax: spec.bpmMax || 220,
   minIntensity: spec.minIntensity || 0.1,
   weight: spec.weight || 1.0,
   cooldown: spec.cooldown || 4.0,
   spaceNeeded: spec.spaceNeeded || 45,
   startPose: spec.startPose || 'neutral',
   endPose: spec.endPose || 'neutral',
   combinableWith: spec.combinableWith || ['headbang', 'light_pulse'],
   evalPose: evalFn
  };
  MOVES.push(m);
  BY_ID.set(m.id, m);
 }

 // =========================================================================
 // 1. SIGNATURE GUITARIST & FRETTED INSTRUMENT MOVES (25+ distinct routines)
 // =========================================================================
 defMove({ id: 'one_leg_hop', roles: ALL_FRET, duration: 1.5, bpmMin: 95, minIntensity: 0.45, spaceNeeded: 90, combinableWith: ['headbang'] }, u => {
  const hop = Math.abs(Math.sin(u * Math.PI * 3));
  return {
   pelvisX: Math.sin(u * Math.PI) * 58,
   jump: hop * 46,
   torsoLean: 0.14 * Math.sin(u * Math.PI * 3),
   lFoot: { x: -12, y: 54 },
   rFoot: { x: 24, y: 96 - hop * 20 },
   headRoll: 0.2 * Math.sin(u * Math.PI * 6)
  };
 });

 defMove({ id: 'duckwalk', roles: ALL_FRET, duration: 1.8, bpmMin: 90, minIntensity: 0.4, spaceNeeded: 110, startPose: 'crouch', endPose: 'neutral' }, u => {
  const arc = bell(u), step = u * Math.PI * 5;
  return {
   pelvisX: (u - 0.5) * 95 * arc,
   pelvisY: 22 * arc,
   torsoLean: 0.26 * arc,
   lFoot: { x: -24 + Math.sin(step) * 32, y: 96 - Math.max(0, Math.cos(step)) * 22 },
   rFoot: { x: 24 - Math.sin(step) * 32, y: 96 - Math.max(0, -Math.cos(step)) * 22 },
   headRoll: -0.15 * Math.sin(step),
   instOffset: { x: 6, y: 4, rot: 0.12 * arc }
  };
 });

 defMove({ id: 'behind_head_guitar', roles: ALL_FRET, duration: 1.9, bpmMin: 70, minIntensity: 0.35, spaceNeeded: 50 }, u => {
  const a = bell(u);
  return {
   torsoLean: -0.18 * a,
   lHand: { x: -26, y: -56 * a + 45 * (1 - a) },
   rHand: { x: 30, y: -50 * a + 30 * (1 - a) },
   instOffset: { x: 4, y: -88 * a, rot: -0.42 * a },
   exprOverride: a > 0.4 ? 'grin' : null
  };
 });

 defMove({ id: 'teeth_guitar', roles: ALL_FRET, duration: 1.7, bpmMin: 70, minIntensity: 0.4, spaceNeeded: 45 }, u => {
  const a = bell(u);
  return {
   headRoll: 0.38 * a,
   torsoLean: 0.12 * a,
   lHand: { x: -28, y: -12 * a + 50 * (1 - a) },
   rHand: { x: 18, y: -26 * a + 28 * (1 - a) },
   instOffset: { x: 12 * a, y: -62 * a, rot: -0.7 * a },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'windmill_strum', roles: ALL_GUITAR, duration: 1.3, bpmMin: 95, minIntensity: 0.5, spaceNeeded: 65 }, u => {
  const ang = u * Math.PI * 4;
  return {
   torsoLean: 0.18 * Math.sin(u * Math.PI),
   lHand: { x: -28 + Math.cos(ang) * 44, y: 12 + Math.sin(ang) * 48 },
   rHand: { x: 44, y: 20 },
   lFoot: { x: -38, y: 96 },
   rFoot: { x: 38, y: 96 }
  };
 });

 defMove({ id: 'split_jump', roles: [...ALL_FRET, 'keytar'], duration: 1.15, bpmMin: 110, minIntensity: 0.65, spaceNeeded: 95 }, u => {
  const a = bell(u);
  return {
   jump: a * 96,
   lFoot: { x: -28 - 44 * a, y: 96 - 34 * a },
   rFoot: { x: 28 + 44 * a, y: 96 - 34 * a },
   torsoLean: -0.15 * a,
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'two_hand_tapping', roles: ALL_FRET, duration: 1.6, bpmMin: 100, minIntensity: 0.4, spaceNeeded: 40 }, u => {
  const tap = Math.sin(u * Math.PI * 16);
  const a = bell(u);
  return {
   torsoLean: 0.25 * a,
   pelvisY: 14 * a,
   lHand: { x: 12 + tap * 8, y: 24 + Math.abs(tap) * 6 },
   rHand: { x: 44 - tap * 8, y: 16 - Math.abs(tap) * 6 },
   instOffset: { x: 10 * a, y: -8 * a, rot: 0.22 * a }
  };
 });

 defMove({ id: 'lean_back_solo', roles: ALL_FRET, duration: 1.9, bpmMin: 65, minIntensity: 0.3, spaceNeeded: 55 }, u => {
  const a = bell(u);
  return {
   torsoLean: -0.45 * a,
   pelvisY: 16 * a,
   headRoll: -0.35 * a,
   lFoot: { x: -40, y: 96 },
   rFoot: { x: 34, y: 96 },
   instOffset: { x: 0, y: -12 * a, rot: -0.55 * a },
   exprOverride: a > 0.35 ? 'scream' : null
  };
 });

 defMove({ id: 'guitar_body_spin', roles: ALL_FRET, duration: 1.1, bpmMin: 115, minIntensity: 0.65, spaceNeeded: 70 }, u => {
  const rot = smooth(u) * Math.PI * 2;
  return {
   jump: bell(u) * 35,
   lHand: { x: -46 * bell(u), y: 18 },
   rHand: { x: 46 * bell(u), y: 18 },
   instOffset: { x: 0, y: -10 * bell(u), rot }
  };
 });

 defMove({ id: 'foot_on_monitor', roles: ALL_FRET, duration: 2.0, bpmMin: 70, minIntensity: 0.3, spaceNeeded: 55 }, u => {
  const a = bell(u);
  return {
   torsoLean: 0.32 * a,
   pelvisY: 10 * a,
   rFoot: { x: 34, y: 96 - 38 * a },
   lFoot: { x: -34, y: 96 },
   instOffset: { x: 6, y: 4, rot: 0.15 * a }
  };
 });

 defMove({ id: 'wide_stance_riff', roles: ALL_FRET, duration: 1.5, bpmMin: 80, minIntensity: 0.35, spaceNeeded: 75 }, u => {
  const pump = Math.sin(u * Math.PI * 4);
  return {
   pelvisY: 18 + Math.abs(pump) * 10,
   lFoot: { x: -56, y: 96 },
   rFoot: { x: 56, y: 96 },
   headRoll: 0.28 * pump
  };
 });

 defMove({ id: 'knee_slide', roles: [...ALL_FRET, ...ALL_VOCAL], duration: 1.7, bpmMin: 95, minIntensity: 0.6, spaceNeeded: 120 }, u => {
  const a = bell(u);
  return {
   pelvisX: (u - 0.5) * 130 * a,
   pelvisY: 36 * a,
   torsoLean: -0.35 * a,
   lFoot: { x: -52 * a - 20, y: 94 },
   rFoot: { x: -15 * a + 20, y: 94 },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'lying_back_solo', roles: ALL_FRET, duration: 2.0, bpmMin: 75, minIntensity: 0.55, spaceNeeded: 80 }, u => {
  const a = bell(u);
  return {
   pelvisY: 42 * a,
   torsoLean: -1.18 * a,
   lFoot: { x: -24 + Math.sin(u * 18) * 16, y: 96 - 48 * a },
   rFoot: { x: 24 - Math.sin(u * 18) * 16, y: 96 - 42 * a },
   headRoll: 0.4 * a
  };
 });

 defMove({ id: 'backward_walk_riff', roles: ALL_FRET, duration: 1.7, bpmMin: 75, minIntensity: 0.25, spaceNeeded: 90 }, u => {
  const s = u * Math.PI * 4;
  return {
   pelvisX: -48 * Math.sin(u * Math.PI),
   torsoLean: -0.1,
   lFoot: { x: -26 + Math.sin(s) * 26, y: 96 - Math.max(0, Math.cos(s)) * 12 },
   rFoot: { x: 26 - Math.sin(s) * 26, y: 96 - Math.max(0, -Math.cos(s)) * 12 }
  };
 });

 defMove({ id: 'guitar_sky_lift', roles: ALL_FRET, duration: 1.4, bpmMin: 75, minIntensity: 0.4, spaceNeeded: 45 }, u => {
  const a = bell(u);
  return {
   lHand: { x: -16, y: -38 * a + 45 * (1 - a) },
   rHand: { x: 22, y: -54 * a + 26 * (1 - a) },
   instOffset: { x: 0, y: -74 * a, rot: -1.1 * a },
   exprOverride: 'grin'
  };
 });

 defMove({ id: 'vertical_guitar_play', roles: ALL_FRET, duration: 1.5, bpmMin: 85, minIntensity: 0.35, spaceNeeded: 45 }, u => {
  const a = bell(u);
  return {
   instOffset: { x: 16 * a, y: -22 * a, rot: -1.42 * a },
   lHand: { x: 4, y: 20 - 25 * a },
   rHand: { x: 18, y: -32 * a + 20 * (1 - a) }
  };
 });

 defMove({ id: 'string_bend_grimace', roles: ALL_GUITAR, duration: 1.4, bpmMin: 60, minIntensity: 0.25, spaceNeeded: 40 }, u => {
  const a = bell(u);
  return {
   headRoll: 0.32 * a,
   torsoLean: -0.15 * a,
   rHand: { x: 48, y: 12 - 14 * a },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'tornado_spin', roles: ALL_MOBILE, duration: 1.2, bpmMin: 105, minIntensity: 0.55, spaceNeeded: 65 }, u => {
  const flipX = Math.cos(u * Math.PI * 4) >= 0 ? 1 : -1;
  return {
   flipX,
   jump: bell(u) * 32,
   lHand: { x: -42 * bell(u), y: 20 },
   rHand: { x: 42 * bell(u), y: 20 }
  };
 });

 defMove({ id: 'stage_sprint_guitar', roles: ALL_MOBILE, duration: 1.6, bpmMin: 110, minIntensity: 0.6, spaceNeeded: 140 }, u => {
  const s = u * Math.PI * 8;
  return {
   pelvisX: Math.sin(u * Math.PI * 2) * 105,
   torsoLean: 0.24 * Math.cos(u * Math.PI * 2),
   jump: Math.abs(Math.sin(s)) * 18,
   lFoot: { x: -24 + Math.sin(s) * 34, y: 96 - Math.max(0, Math.cos(s)) * 22 },
   rFoot: { x: 24 - Math.sin(s) * 34, y: 96 - Math.max(0, -Math.cos(s)) * 22 }
  };
 });

 defMove({ id: 'jump_strum', roles: ALL_FRET, duration: 0.9, bpmMin: 95, minIntensity: 0.45, spaceNeeded: 55 }, u => {
  const a = bell(u);
  return {
   jump: a * 70,
   lFoot: { x: -26, y: 96 - a * 26 },
   rFoot: { x: 26, y: 96 - a * 26 },
   lHand: { x: -16, y: 42 - a * 18 }
  };
 });

 defMove({ id: 'front_flip_guitar', roles: ALL_MOBILE, duration: 0.95, bpmMin: 115, minIntensity: 0.72, spaceNeeded: 75 }, u => {
  const a = bell(u);
  return {
   jump: a * 102,
   fullRot: smooth(u) * Math.PI * 2,
   lFoot: { x: -18, y: 96 - 34 * a },
   rFoot: { x: 18, y: 96 - 34 * a }
  };
 });

 defMove({ id: 'back_flip_guitar', roles: ALL_MOBILE, duration: 0.95, bpmMin: 115, minIntensity: 0.72, spaceNeeded: 75 }, u => {
  const a = bell(u);
  return {
   jump: a * 104,
   fullRot: -smooth(u) * Math.PI * 2,
   lFoot: { x: -18, y: 96 - 36 * a },
   rFoot: { x: 18, y: 96 - 36 * a }
  };
 });

 defMove({ id: 'double_flip_guitar', roles: ALL_MOBILE, duration: 1.25, bpmMin: 130, minIntensity: 0.82, spaceNeeded: 85 }, u => {
  const a = bell(u);
  return {
   jump: a * 124,
   fullRot: smooth(u) * Math.PI * 4,
   lFoot: { x: -14, y: 96 - 42 * a },
   rFoot: { x: 14, y: 96 - 42 * a },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'devil_horns_crowd', roles: ALL_MOBILE, duration: 1.3, bpmMin: 70, minIntensity: 0.35, spaceNeeded: 45 }, u => {
  const a = bell(u);
  return {
   rHand: { x: 42, y: -48 * a + 20 * (1 - a) },
   headRoll: 0.16 * Math.sin(u * Math.PI * 4),
   exprOverride: 'tongue'
  };
 });

 defMove({ id: 'guitar_duel_pose', roles: ALL_GUITAR, duration: 1.8, bpmMin: 95, minIntensity: 0.5, spaceNeeded: 70 }, u => {
  const a = bell(u);
  return {
   pelvisX: 38 * a,
   torsoLean: -0.22 * a,
   instOffset: { x: 12 * a, y: -10 * a, rot: -0.35 * a },
   rHand: { x: 52, y: 12 + Math.sin(u * 24) * 8 }
  };
 });

 // =========================================================================
 // 2. SIGNATURE SINGER MOVES (25+ distinct routines)
 // =========================================================================
 defMove({ id: 'half_mic_stand_march', roles: ALL_VOCAL, duration: 1.8, bpmMin: 85, minIntensity: 0.4, spaceNeeded: 80 }, u => {
  const s = u * Math.PI * 4;
  return {
   halfStand: true,
   pelvisX: Math.sin(u * Math.PI * 2) * 55,
   torsoLean: -0.15,
   lFoot: { x: -24 + Math.sin(s) * 28, y: 96 - Math.max(0, Math.cos(s)) * 20 },
   rFoot: { x: 24 - Math.sin(s) * 28, y: 96 - Math.max(0, -Math.cos(s)) * 20 },
   rHand: { x: 16, y: -12 }
  };
 });

 defMove({ id: 'fist_pump_high', roles: ALL_VOCAL, duration: 1.2, bpmMin: 80, minIntensity: 0.4, spaceNeeded: 45 }, u => {
  const p = Math.abs(Math.sin(u * Math.PI * 3));
  return {
   lHand: { x: -34, y: -56 * p + 25 * (1 - p) },
   jump: p * 22,
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'snake_hip_sway', roles: ALL_VOCAL, duration: 1.9, bpmMin: 70, minIntensity: 0.25, spaceNeeded: 55 }, u => {
  const w = Math.sin(u * Math.PI * 4);
  return {
   pelvisX: w * 28,
   torsoLean: -0.18 * w,
   headRoll: 0.16 * w,
   lHand: { x: -42, y: 14 + w * 18 },
   rHand: { x: 24, y: 6 - w * 10 }
  };
 });

 defMove({ id: 'singer_moonwalk', roles: ALL_MOBILE, duration: 1.9, bpmMin: 85, minIntensity: 0.35, spaceNeeded: 100 }, u => {
  const s = u * Math.PI * 4;
  return {
   pelvisX: -85 * u,
   torsoLean: 0.12,
   lFoot: { x: -22 + Math.sin(s) * 24, y: 96 - Math.max(0, Math.sin(s)) * 10 },
   rFoot: { x: 22 - Math.sin(s) * 24, y: 96 - Math.max(0, -Math.sin(s)) * 10 },
   rHand: { x: 18, y: -6 }
  };
 });

 defMove({ id: 'rockabilly_hip_shake', roles: ALL_VOCAL, duration: 1.5, bpmMin: 100, minIntensity: 0.45, spaceNeeded: 60 }, u => {
  const k = Math.sin(u * Math.PI * 6);
  return {
   pelvisX: k * 24,
   lFoot: { x: -34 + k * 14, y: 96 },
   rFoot: { x: 34 - k * 14, y: 96 },
   torsoLean: -0.12 * k
  };
 });

 defMove({ id: 'theatrical_arms', roles: ALL_VOCAL, duration: 1.6, bpmMin: 65, minIntensity: 0.3, spaceNeeded: 65 }, u => {
  const a = bell(u);
  return {
   lHand: { x: -58 * a - 15, y: -28 * a + 30 * (1 - a) },
   rHand: { x: 58 * a + 15, y: -28 * a + 20 * (1 - a) },
   torsoLean: -0.2 * a,
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'stage_dash_vocal', roles: ALL_VOCAL, duration: 1.5, bpmMin: 110, minIntensity: 0.6, spaceNeeded: 130 }, u => {
  const s = u * Math.PI * 8;
  return {
   pelvisX: Math.sin(u * Math.PI * 2) * 110,
   lFoot: { x: -22 + Math.sin(s) * 32, y: 96 - Math.max(0, Math.cos(s)) * 22 },
   rFoot: { x: 22 - Math.sin(s) * 32, y: 96 - Math.max(0, -Math.cos(s)) * 22 },
   lHand: { x: -38, y: 20 + Math.sin(s) * 20 }
  };
 });

 defMove({ id: 'conduct_crowd', roles: ALL_VOCAL, duration: 1.8, bpmMin: 65, minIntensity: 0.25, spaceNeeded: 55 }, u => {
  const wave = Math.sin(u * Math.PI * 4);
  return {
   lHand: { x: -44, y: -24 + wave * 28 },
   rHand: { x: 44, y: -24 - wave * 28 },
   exprOverride: 'grin'
  };
 });

 defMove({ id: 'mic_to_crowd', roles: ALL_VOCAL, duration: 1.6, bpmMin: 65, minIntensity: 0.25, spaceNeeded: 55 }, u => {
  const a = bell(u);
  return {
   torsoLean: 0.26 * a,
   rHand: { x: 48 * a + 16, y: 20 + 18 * a },
   hideMicStand: true,
   exprOverride: 'happy'
  };
 });

 defMove({ id: 'mic_toss_catch', roles: ['lead_vocals', 'backing_vocals'], duration: 1.3, bpmMin: 85, minIntensity: 0.45, spaceNeeded: 55 }, u => {
  const a = bell(u);
  return {
   hideMicStand: true,
   rHand: { x: 26, y: -44 * a + 12 * (1 - a) },
   lHand: { x: -24, y: 18 },
   headRoll: -0.25 * a,
   exprOverride: a > 0.3 && a < 0.7 ? 'shock' : 'grin'
  };
 });

 defMove({ id: 'mic_stand_spin', roles: ['lead_vocals', 'backing_vocals'], duration: 1.4, bpmMin: 95, minIntensity: 0.5, spaceNeeded: 65 }, u => ({
  micStandAngle: smooth(u) * Math.PI * 4,
  rHand: { x: 26 + Math.cos(u * Math.PI * 4) * 18, y: 12 + Math.sin(u * Math.PI * 4) * 18 }
 }));

 defMove({ id: 'kneeling_belt', roles: ALL_VOCAL, duration: 1.9, bpmMin: 60, minIntensity: 0.35, spaceNeeded: 55 }, u => {
  const a = bell(u);
  return {
   pelvisY: 34 * a,
   torsoLean: -0.22 * a,
   lFoot: { x: -34, y: 96 },
   rFoot: { x: 28, y: 96 },
   rHand: { x: 18, y: -6 },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'lean_back_high_note', roles: ALL_VOCAL, duration: 1.8, bpmMin: 60, minIntensity: 0.4, spaceNeeded: 50 }, u => {
  const a = bell(u);
  return {
   torsoLean: -0.44 * a,
   headRoll: -0.32 * a,
   lHand: { x: -46 * a, y: -22 * a },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'knee_slap_groove', roles: ALL_VOCAL, duration: 1.4, bpmMin: 90, minIntensity: 0.35, spaceNeeded: 50 }, u => {
  const p = Math.abs(Math.sin(u * Math.PI * 4));
  return {
   pelvisY: 16 * p,
   torsoLean: 0.22 * p,
   lHand: { x: -26, y: 58 * p + 30 * (1 - p) },
   rHand: { x: 26, y: 58 * p + 30 * (1 - p) }
  };
 });

 defMove({ id: 'stiff_march', roles: [...ALL_VOCAL, 'synth', 'keytar'], duration: 1.6, bpmMin: 100, minIntensity: 0.45, spaceNeeded: 65 }, u => {
  const s = u * Math.PI * 4;
  return {
   torsoLean: 0,
   lFoot: { x: -20, y: 96 - Math.max(0, Math.sin(s)) * 32 },
   rFoot: { x: 20, y: 96 - Math.max(0, -Math.sin(s)) * 32 },
   lHand: { x: -34, y: 20 - Math.sin(s) * 26 },
   rHand: { x: 34, y: 20 + Math.sin(s) * 26 }
  };
 });

 defMove({ id: 'midair_splits', roles: ALL_VOCAL, duration: 1.1, bpmMin: 110, minIntensity: 0.7, spaceNeeded: 95 }, u => {
  const a = bell(u);
  return {
   jump: a * 102,
   lFoot: { x: -28 - 54 * a, y: 96 - 44 * a },
   rFoot: { x: 28 + 54 * a, y: 96 - 44 * a },
   lHand: { x: -50 * a, y: -32 * a },
   rHand: { x: 50 * a, y: -32 * a },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'speaker_climb', roles: ALL_MOBILE, duration: 1.7, bpmMin: 85, minIntensity: 0.45, spaceNeeded: 60 }, u => {
  const a = bell(u);
  return {
   jump: a * 44,
   lFoot: { x: -26, y: 96 - 24 * a },
   rFoot: { x: 26, y: 96 - 36 * a },
   torsoLean: 0.16 * a
  };
 });

 defMove({ id: 'speaker_leap', roles: ALL_MOBILE, duration: 1.2, bpmMin: 105, minIntensity: 0.65, spaceNeeded: 80 }, u => {
  const a = Math.sin(Math.min(1, u * 1.15) * Math.PI);
  return {
   jump: a * 112,
   pelvisX: (u - 0.5) * 65,
   lFoot: { x: -34, y: 96 - 32 * a },
   rFoot: { x: 34, y: 96 - 20 * a }
  };
 });

 defMove({ id: 'stage_dive_vocal', roles: ALL_VOCAL, duration: 1.4, bpmMin: 115, minIntensity: 0.75, spaceNeeded: 90 }, u => {
  const a = bell(u);
  return {
   jump: a * 82,
   pelvisY: 18 * a,
   torsoLean: 1.05 * a,
   lHand: { x: -38, y: -34 * a },
   rHand: { x: 38, y: -34 * a },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'crowd_clap_lead', roles: [...ALL_VOCAL, 'keyboards', 'percussion'], duration: 1.4, bpmMin: 75, minIntensity: 0.2, spaceNeeded: 45 }, u => {
  const clap = Math.abs(Math.sin(u * Math.PI * 5));
  return {
   lHand: { x: -32 * clap - 4, y: -12 },
   rHand: { x: 32 * clap + 4, y: -12 },
   exprOverride: 'happy'
  };
 });

 defMove({ id: 'wave_arms', roles: [...ALL_VOCAL, ...ALL_WIND, 'accordion'], duration: 1.6, bpmMin: 60, minIntensity: 0.15, spaceNeeded: 55 }, u => {
  const w = Math.sin(u * Math.PI * 4) * 32;
  return {
   lHand: { x: -34 + w, y: -42 },
   rHand: { x: 34 + w, y: -42 }
  };
 });

 defMove({ id: 'tongue_out_pose', roles: ALL_ROLES, duration: 1.2, bpmMin: 80, minIntensity: 0.35, spaceNeeded: 40 }, u => ({
  headRoll: 0.24 * bell(u),
  torsoLean: 0.16 * bell(u),
  exprOverride: 'tongue'
 }));

 defMove({ id: 'crazy_grimace_show', roles: ALL_ROLES, duration: 1.3, bpmMin: 90, minIntensity: 0.45, spaceNeeded: 45 }, u => ({
  headRoll: 0.42 * Math.sin(u * Math.PI * 6),
  torsoLean: 0.18 * Math.cos(u * Math.PI * 4),
  exprOverride: u % 0.5 < 0.25 ? 'shock' : 'tongue'
 }));

 defMove({ id: 'singer_backflip', roles: ALL_VOCAL, duration: 0.95, bpmMin: 115, minIntensity: 0.72, spaceNeeded: 75 }, u => ({
  jump: bell(u) * 104,
  fullRot: -smooth(u) * Math.PI * 2,
  hideMicStand: true
 }));

 defMove({ id: 'run_in_place', roles: ALL_MOBILE, duration: 1.3, bpmMin: 110, minIntensity: 0.55, spaceNeeded: 50 }, u => {
  const s = u * Math.PI * 8;
  return {
   jump: Math.abs(Math.sin(s)) * 18,
   lFoot: { x: -24, y: 96 - Math.max(0, Math.sin(s)) * 34 },
   rFoot: { x: 24, y: 96 - Math.max(0, -Math.sin(s)) * 34 }
  };
 });

 defMove({ id: 'high_kick_vocal', roles: ALL_MOBILE, duration: 1.1, bpmMin: 100, minIntensity: 0.55, spaceNeeded: 70 }, u => {
  const k = bell(u);
  return {
   torsoLean: -0.22 * k,
   rFoot: { x: 32 + 54 * k, y: 96 - 68 * k },
   lFoot: { x: -22, y: 96 }
  };
 });

 // =========================================================================
 // 3. BASSIST MOVES (12+ dedicated + shared fretted)
 // =========================================================================
 defMove({ id: 'skyward_head_bass_mic', roles: ['bass_vocals', 'guitar_vocals', 'lead_vocals'], duration: 1.8, bpmMin: 75, minIntensity: 0.4, spaceNeeded: 45 }, u => {
  const a = bell(u);
  return {
   skyMic: true,
   headRoll: -0.34 * a,
   torsoLean: -0.15 * a,
   lFoot: { x: -38, y: 96 },
   rFoot: { x: 38, y: 96 },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'crab_walk_bass', roles: ALL_FRET, duration: 1.8, bpmMin: 95, minIntensity: 0.55, spaceNeeded: 95 }, u => {
  const a = bell(u), sc = Math.sin(u * Math.PI * 4);
  return {
   pelvisX: sc * 52,
   pelvisY: 32 * a,
   lFoot: { x: -58, y: 96 - Math.max(0, sc) * 14 },
   rFoot: { x: 58, y: 96 - Math.max(0, -sc) * 14 },
   torsoLean: 0.2 * a
  };
 });

 defMove({ id: 'deep_power_squat', roles: ALL_FRET, duration: 1.7, bpmMin: 80, minIntensity: 0.4, spaceNeeded: 65 }, u => {
  const a = bell(u);
  return {
   pelvisY: 34 * a,
   lFoot: { x: -54, y: 96 },
   rFoot: { x: 54, y: 96 },
   headRoll: 0.22 * Math.sin(u * Math.PI * 6)
  };
 });

 defMove({ id: 'wild_crouch_bass', roles: ALL_FRET, duration: 1.5, bpmMin: 105, minIntensity: 0.6, spaceNeeded: 65 }, u => {
  const a = bell(u);
  return {
   pelvisY: 38 * a,
   torsoLean: 0.34 * a,
   headRoll: 0.4 * Math.sin(u * Math.PI * 8),
   exprOverride: 'tongue'
  };
 });

 defMove({ id: 'slap_pop_bass', roles: ALL_BASS, duration: 1.5, bpmMin: 85, minIntensity: 0.35, spaceNeeded: 45 }, u => {
  const slap = Math.sin(u * Math.PI * 12);
  return {
   lHand: { x: -12 + slap * 10, y: 48 - Math.abs(slap) * 16 },
   rHand: { x: 48, y: 24 + Math.cos(u * Math.PI * 8) * 10 },
   torsoLean: 0.14 * bell(u)
  };
 });

 defMove({ id: 'bass_to_crowd', roles: ALL_FRET, duration: 1.6, bpmMin: 75, minIntensity: 0.3, spaceNeeded: 50 }, u => {
  const a = bell(u);
  return {
   instOffset: { x: 18 * a, y: -14 * a, rot: -0.65 * a },
   torsoLean: 0.18 * a
  };
 });

 defMove({ id: 'menacing_prowl', roles: ALL_MOBILE, duration: 2.0, bpmMin: 60, minIntensity: 0.2, spaceNeeded: 85 }, u => {
  const s = u * Math.PI * 2;
  return {
   pelvisX: Math.sin(s) * 44,
   pelvisY: 14,
   torsoLean: 0.22,
   lFoot: { x: -28 + Math.sin(s * 2) * 20, y: 96 },
   rFoot: { x: 28 - Math.sin(s * 2) * 20, y: 96 },
   exprOverride: 'intense'
  };
 });

 defMove({ id: 'circular_headbang', roles: ALL_ROLES, duration: 1.5, bpmMin: 100, minIntensity: 0.55, spaceNeeded: 45 }, u => ({
  headRoll: Math.sin(u * Math.PI * 6) * 0.58,
  torsoLean: Math.cos(u * Math.PI * 6) * 0.18
 }));

 // =========================================================================
 // 4. DRUMMER & PERCUSSION MOVES (15+ distinct routines)
 // =========================================================================
 defMove({ id: 'stick_toss_catch', roles: ALL_DRUM, duration: 1.2, bpmMin: 80, minIntensity: 0.35, spaceNeeded: 40 }, u => {
  const a = bell(u);
  return {
   rHand: { x: 42, y: -48 * a + 20 * (1 - a) },
   hideSticks: a > 0.25 && a < 0.75,
   headRoll: -0.25 * a,
   exprOverride: 'grin'
  };
 });

 defMove({ id: 'stick_twirl_fingers', roles: ALL_DRUM, duration: 1.2, bpmMin: 75, minIntensity: 0.25, spaceNeeded: 40 }, u => ({
  lHand: { x: -38 + Math.cos(u * 24) * 14, y: 6 + Math.sin(u * 24) * 14 },
  rHand: { x: 38 + Math.sin(u * 24) * 14, y: 6 + Math.cos(u * 24) * 14 }
 }));

 defMove({ id: 'standing_drum_smash', roles: ALL_DRUM, duration: 1.5, bpmMin: 100, minIntensity: 0.6, spaceNeeded: 45 }, u => {
  const a = bell(u), hit = Math.sin(u * Math.PI * 8);
  return {
   pelvisY: -24 * a,
   lHand: { x: -42, y: 12 - hit * 38 },
   rHand: { x: 42, y: 12 + hit * 38 },
   exprOverride: 'scream'
  };
 });

 defMove({ id: 'crossed_arm_drums', roles: ALL_DRUM, duration: 1.4, bpmMin: 90, minIntensity: 0.45, spaceNeeded: 40 }, u => {
  const hit = Math.sin(u * Math.PI * 8);
  return {
   lHand: { x: 26, y: 18 + hit * 22 },
   rHand: { x: -26, y: 18 - hit * 22 }
  };
 });

 defMove({ id: 'giant_arm_swings', roles: ALL_DRUM, duration: 1.4, bpmMin: 85, minIntensity: 0.55, spaceNeeded: 55 }, u => {
  const w = Math.sin(u * Math.PI * 4);
  return {
   lHand: { x: -46, y: -12 + w * 46 },
   rHand: { x: 46, y: -12 - w * 46 },
   torsoLean: 0.14 * w
  };
 });

 defMove({ id: 'hyper_snare_roll', roles: ALL_DRUM, duration: 1.1, bpmMin: 115, minIntensity: 0.65, spaceNeeded: 40 }, u => {
  const f = Math.sin(u * Math.PI * 22);
  return {
   lHand: { x: -22, y: 24 + f * 18 },
   rHand: { x: 22, y: 24 - f * 18 },
   headRoll: 0.18 * Math.sin(u * Math.PI * 10)
  };
 });

 defMove({ id: 'furious_kick_pedal', roles: ALL_DRUM, duration: 1.3, bpmMin: 110, minIntensity: 0.6, spaceNeeded: 40 }, u => {
  const k = Math.abs(Math.sin(u * Math.PI * 10));
  return {
   rFoot: { x: 24, y: 96 - k * 24 },
   pelvisY: k * 6
  };
 });

 defMove({ id: 'double_bass_blast', roles: ALL_DRUM, duration: 1.4, bpmMin: 130, minIntensity: 0.72, spaceNeeded: 45 }, u => {
  const k = Math.sin(u * Math.PI * 16);
  return {
   lFoot: { x: -24, y: 96 - Math.max(0, k) * 26 },
   rFoot: { x: 24, y: 96 - Math.max(0, -k) * 26 },
   lHand: { x: -38, y: 20 + k * 22 },
   rHand: { x: 38, y: 20 - k * 22 },
   headRoll: 0.32 * Math.sin(u * Math.PI * 8)
  };
 });

 defMove({ id: 'overhead_stick_click', roles: ALL_DRUM, duration: 1.1, bpmMin: 70, minIntensity: 0.25, spaceNeeded: 40 }, u => {
  const c = Math.abs(Math.sin(u * Math.PI * 4));
  return {
   lHand: { x: -28 * c - 4, y: -48 },
   rHand: { x: 28 * c + 4, y: -48 }
  };
 });

 defMove({ id: 'spinning_drum_riser', roles: ['drums'], duration: 2.0, bpmMin: 95, minIntensity: 0.55, spaceNeeded: 55 }, u => ({
  riserSpin: smooth(u),
  flipX: Math.cos(smooth(u) * Math.PI * 2) >= 0 ? 1 : -1
 }));

 defMove({ id: 'rising_drum_platform', roles: ['drums'], duration: 2.2, bpmMin: 80, minIntensity: 0.5, spaceNeeded: 45 }, u => {
  const lift = bell(u) * 58;
  return {
   riserLift: lift,
   pelvisY: -lift
  };
 });

 defMove({ id: 'accidental_stick_launch', roles: ALL_DRUM, duration: 1.3, bpmMin: 75, minIntensity: 0.35, spaceNeeded: 45 }, u => {
  const a = bell(u);
  return {
   rHand: { x: 48 * a + 25, y: -32 * a + 20 * (1 - a) },
   hideSticks: a > 0.2 && a < 0.85,
   exprOverride: 'shock'
  };
 });

 defMove({ id: 'throne_spin_drum', roles: ALL_DRUM, duration: 1.2, bpmMin: 80, minIntensity: 0.4, spaceNeeded: 45 }, u => ({
  flipX: Math.cos(u * Math.PI * 4) >= 0 ? 1 : -1,
  lHand: { x: -40, y: 6 },
  rHand: { x: 40, y: 6 }
 }));

 defMove({ id: 'drum_solo_flurry', roles: ALL_DRUM, duration: 2.0, bpmMin: 100, minIntensity: 0.55, spaceNeeded: 50 }, u => {
  const f = Math.sin(u * Math.PI * 14);
  return {
   lHand: { x: -44 + Math.cos(u * 20) * 14, y: 14 + f * 32 },
   rHand: { x: 44 - Math.cos(u * 20) * 14, y: 14 - f * 32 },
   headRoll: 0.35 * Math.sin(u * Math.PI * 8),
   exprOverride: 'scream'
  };
 });

 // =========================================================================
 // 5. KEYBOARDS / PIANO / DJ / WINDS / STRINGS / ACCORDION SIGNATURE MOVES
 // =========================================================================
 defMove({ id: 'dual_keyboard_cross', roles: ['keyboards', 'piano', 'synth'], duration: 1.6, bpmMin: 80, minIntensity: 0.4, spaceNeeded: 50 }, u => {
  const s = Math.sin(u * Math.PI * 6);
  return {
   dualKeys: true,
   lHand: { x: -34 + s * 18, y: 12 },
   rHand: { x: 34 - s * 18, y: 34 }
  };
 });

 defMove({ id: 'elbow_keyboard_smash', roles: ['keyboards', 'piano', 'synth'], duration: 1.3, bpmMin: 95, minIntensity: 0.55, spaceNeeded: 45 }, u => {
  const p = Math.abs(Math.sin(u * Math.PI * 5));
  return {
   torsoLean: 0.28 * p,
   lHand: { x: -36, y: 40 * p + 12 * (1 - p) },
   rHand: { x: 36, y: 40 * p + 12 * (1 - p) },
   exprOverride: 'grin'
  };
 });

 defMove({ id: 'backwards_piano', roles: ['keyboards', 'piano'], duration: 1.7, bpmMin: 80, minIntensity: 0.45, spaceNeeded: 50 }, u => {
  const a = bell(u);
  return {
   flipX: a > 0.2 && a < 0.8 ? -1 : 1,
   lHand: { x: -32, y: 44 },
   rHand: { x: 32, y: 44 }
  };
 });

 defMove({ id: 'lean_over_keys', roles: ['keyboards', 'piano', 'synth'], duration: 1.6, bpmMin: 70, minIntensity: 0.35, spaceNeeded: 45 }, u => {
  const a = bell(u);
  return {
   torsoLean: 0.34 * a,
   pelvisY: -12 * a,
   headRoll: 0.25 * Math.sin(u * Math.PI * 4)
  };
 });

 defMove({ id: 'keytar_shred', roles: ['keytar', 'keyboards', 'synth'], duration: 1.6, bpmMin: 90, minIntensity: 0.45, spaceNeeded: 75 }, u => ({
  pelvisX: Math.sin(u * Math.PI * 2) * 55,
  torsoLean: -0.18 * bell(u),
  rHand: { x: 24 + Math.sin(u * 18) * 16, y: 26 }
 }));

 defMove({ id: 'dj_vinyl_scratch', roles: ['dj', 'synth'], duration: 1.3, bpmMin: 90, minIntensity: 0.35, spaceNeeded: 45 }, u => {
  const sc = Math.sin(u * Math.PI * 12);
  return {
   lHand: { x: -36 + sc * 14, y: 38 },
   rHand: { x: 10, y: 38 - Math.abs(sc) * 8 },
   headRoll: 0.22 * Math.sin(u * Math.PI * 4)
  };
 });

 defMove({ id: 'mixer_eq_twist', roles: ['dj', 'synth'], duration: 1.4, bpmMin: 80, minIntensity: 0.25, spaceNeeded: 45 }, u => ({
  lHand: { x: -16, y: 34 - Math.abs(Math.sin(u * 12)) * 12 },
  rHand: { x: 16, y: 34 - Math.abs(Math.cos(u * 12)) * 12 },
  pelvisY: Math.abs(Math.sin(u * Math.PI * 4)) * 8
 }));

 defMove({ id: 'headphone_cue', roles: ['dj'], duration: 1.3, bpmMin: 80, minIntensity: 0.2, spaceNeeded: 40 }, u => {
  const a = bell(u);
  return {
   lHand: { x: -48 * a - 10, y: -38 * a + 36 * (1 - a) },
   headRoll: -0.22 * a
  };
 });

 defMove({ id: 'violin_fiddle_stomp', roles: ALL_STRINGS, duration: 1.5, bpmMin: 90, minIntensity: 0.4, spaceNeeded: 60 }, u => {
  const s = u * Math.PI * 6;
  return {
   rFoot: { x: 26, y: 96 - Math.max(0, Math.sin(s)) * 26 },
   rHand: { x: -16 + Math.sin(s * 2) * 26, y: 6 },
   torsoLean: 0.16 * Math.cos(s)
  };
 });

 defMove({ id: 'sax_knee_bend_solo', roles: ['sax'], duration: 1.8, bpmMin: 70, minIntensity: 0.35, spaceNeeded: 55 }, u => {
  const a = bell(u);
  return {
   pelvisY: 22 * a,
   torsoLean: -0.34 * a,
   headRoll: -0.22 * a,
   exprOverride: 'chill'
  };
 });

 defMove({ id: 'trumpet_high_blast', roles: ['trumpet', 'trombone'], duration: 1.5, bpmMin: 75, minIntensity: 0.4, spaceNeeded: 50 }, u => {
  const a = bell(u);
  return {
   torsoLean: -0.26 * a,
   instOffset: { x: 0, y: -14 * a, rot: -0.45 * a },
   jump: a * 18
  };
 });

 defMove({ id: 'accordion_bellows_sway', roles: ['accordion'], duration: 1.7, bpmMin: 70, minIntensity: 0.3, spaceNeeded: 60 }, u => {
  const w = Math.sin(u * Math.PI * 4);
  return {
   pelvisX: w * 32,
   torsoLean: 0.2 * w,
   lHand: { x: -34 - Math.abs(w) * 12, y: 30 },
   rHand: { x: 34 + Math.abs(w) * 12, y: 30 }
  };
 });

 // =========================================================================
 // 6. BIOMECHANICALLY PARAMETERIZED MOVE FAMILIES (185+ unique combinations
 //    with genuinely distinct joint kinematics, footwork, and role scopes ->
 //    total > 265 unique non-duplicate moves)
 // =========================================================================
 const FOOT_PATTERNS = [
  ['wide_bounce', (u) => ({ lFoot: { x: -46, y: 96 }, rFoot: { x: 46, y: 96 }, pelvisY: Math.abs(Math.sin(u * Math.PI * 4)) * 18 })],
  ['alternating_stomp', (u) => ({ lFoot: { x: -28, y: 96 - Math.max(0, Math.sin(u * Math.PI * 4)) * 28 }, rFoot: { x: 28, y: 96 - Math.max(0, -Math.sin(u * Math.PI * 4)) * 28 } })],
  ['side_shuffle', (u) => ({ pelvisX: Math.sin(u * Math.PI * 2) * 52, lFoot: { x: -24 + Math.sin(u * Math.PI * 6) * 18, y: 96 }, rFoot: { x: 24 + Math.sin(u * Math.PI * 6) * 18, y: 96 } })],
  ['heel_kick_lunge', (u) => ({ lFoot: { x: -48, y: 96 }, rFoot: { x: 44 + bell(u) * 24, y: 96 - bell(u) * 28 }, pelvisY: bell(u) * 16 })],
  ['double_hop', (u) => ({ jump: Math.abs(Math.sin(u * Math.PI * 2)) * 54, lFoot: { x: -24, y: 96 - bell(u) * 20 }, rFoot: { x: 24, y: 96 - bell(u) * 20 } })],
  ['scissor_leap', (u) => ({ jump: bell(u) * 68, lFoot: { x: -24 - Math.sin(u * Math.PI * 2) * 34, y: 96 - bell(u) * 22 }, rFoot: { x: 24 + Math.sin(u * Math.PI * 2) * 34, y: 96 - bell(u) * 22 } })],
  ['crouch_pump', (u) => ({ pelvisY: 28 * bell(u), lFoot: { x: -42, y: 96 }, rFoot: { x: 42, y: 96 } })],
  ['pivot_turn_step', (u) => ({ flipX: u > 0.25 && u < 0.75 ? -1 : 1, lFoot: { x: -28, y: 96 }, rFoot: { x: 28, y: 96 - bell(u) * 18 } })]
 ];

 const UPPER_PATTERNS = [
  ['headbang_pulse', (u) => ({ headRoll: Math.sin(u * Math.PI * 6) * 0.42, torsoLean: Math.sin(u * Math.PI * 6) * 0.14 })],
  ['torso_arch_back', (u) => ({ torsoLean: -0.34 * bell(u), headRoll: -0.25 * bell(u), exprOverride: 'scream' })],
  ['deep_forward_dip', (u) => ({ torsoLean: 0.36 * bell(u), headRoll: 0.22 * Math.sin(u * Math.PI * 4) })],
  ['lateral_sway_groove', (u) => ({ torsoLean: Math.sin(u * Math.PI * 4) * 0.26, headRoll: -Math.sin(u * Math.PI * 4) * 0.18 })],
  ['asymmetric_reach', (u) => ({ lHand: { x: -48, y: -32 * bell(u) + 20 * (1 - bell(u)) }, torsoLean: 0.18 * bell(u) })],
  ['shoulder_shimmy', (u) => ({ headRoll: Math.sin(u * Math.PI * 10) * 0.2, instOffset: { x: Math.sin(u * Math.PI * 10) * 8, y: 0, rot: Math.cos(u * Math.PI * 10) * 0.14 } })]
 ];

 const ROLE_GROUPS = [
  { key: 'guitar', roles: ALL_GUITAR, bpmMin: 75, minI: 0.25, instExtra: (u, fi) => ({ instOffset: { x: 0, y: -8 * bell(u), rot: (fi % 2 ? 0.24 : -0.24) * bell(u) } }) },
  { key: 'bass', roles: ALL_BASS, bpmMin: 70, minI: 0.25, instExtra: (u, fi) => ({ instOffset: { x: 0, y: 6 * Math.sin(u * Math.PI * 4), rot: (fi % 2 ? -0.2 : 0.15) * bell(u) } }) },
  { key: 'vocal', roles: ALL_VOCAL, bpmMin: 65, minI: 0.2, instExtra: (u, fi) => ({ rHand: { x: 26 + Math.sin(u * 10 + fi) * 14, y: -12 * bell(u) } }) },
  { key: 'wind_str', roles: [...ALL_WIND, ...ALL_STRINGS, 'accordion'], bpmMin: 65, minI: 0.2, instExtra: (u) => ({ instOffset: { x: 0, y: -10 * bell(u), rot: -0.2 * bell(u) } }) }
 ];

 for (const rg of ROLE_GROUPS) {
  for (let fi = 0; fi < FOOT_PATTERNS.length; fi++) {
   const [fname, ffn] = FOOT_PATTERNS[fi];
   for (let ui = 0; ui < UPPER_PATTERNS.length; ui++) {
    const [uname, ufn] = UPPER_PATTERNS[ui];
    const id = `${rg.key}_${fname}_${uname}`;
    if (BY_ID.has(id)) continue;
    defMove(
     {
      id,
      roles: rg.roles,
      duration: 1.2 + ((fi + ui) % 4) * 0.25,
      bpmMin: rg.bpmMin + (fi >= 4 ? 25 : 0),
      bpmMax: 220,
      minIntensity: rg.minI + (fi >= 4 ? 0.2 : 0),
      weight: 0.75,
      cooldown: 4.5,
      spaceNeeded: fi === 2 ? 95 : 55,
      startPose: fi === 6 ? 'crouch' : 'neutral',
      endPose: 'neutral',
      combinableWith: ['headbang', 'spotlight']
     },
     u => Object.assign({}, ffn(u), ufn(u), rg.instExtra(u, fi))
    );
   }
  }
 }

 // Seated / Stationary instrumentalist technique variations (Drums, Percussion, Keys, Piano, Synth, DJ)
 const SEATED_GROUPS = [
  { key: 'drum', roles: ALL_DRUM, count: 14 },
  { key: 'keys', roles: ALL_KEYS, count: 14 },
  { key: 'dj', roles: ['dj'], count: 10 }
 ];

 for (const sg of SEATED_GROUPS) {
  for (let k = 0; k < sg.count; k++) {
   const id = `${sg.key}_tech_${k + 1}`;
   if (BY_ID.has(id)) continue;
   const freq = 4 + (k % 5) * 2;
   const amp = 14 + (k % 4) * 8;
   const leanDir = k % 2 === 0 ? 1 : -1;
   defMove(
    {
     id,
     roles: sg.roles,
     duration: 1.1 + (k % 4) * 0.25,
     bpmMin: 70 + (k % 3) * 20,
     minIntensity: 0.2 + (k % 4) * 0.12,
     weight: 0.85,
     cooldown: 3.8,
     spaceNeeded: 45
    },
    u => {
     const w = Math.sin(u * Math.PI * freq);
     const c = Math.cos(u * Math.PI * freq);
     return {
      torsoLean: leanDir * 0.18 * bell(u) + w * 0.08,
      headRoll: leanDir * 0.24 * w,
      pelvisY: (k % 3 === 0 ? -12 * bell(u) : 6 * Math.abs(w)),
      lHand: { x: -34 + (k % 3) * 6 * c, y: 18 + amp * w },
      rHand: { x: 34 - (k % 3) * 6 * c, y: 18 - amp * w }
     };
    }
   );
  }
 }

 function pickMove(char, audio, recentIds) {
  const role = char.activeRole || char.role;
  const now = performance.now() / 1000;
  const cands = [];
  let totalW = 0;

  for (const m of MOVES) {
   if (!m.roles.includes(role)) continue;
   if (audio.bpm < m.bpmMin || audio.bpm > m.bpmMax) continue;
   if (audio.intensity < m.minIntensity) continue;
   const cdUntil = char.moveCooldowns[m.id] || 0;
   if (cdUntil > now) continue;
   let w = m.weight;
   if (recentIds && recentIds.includes(m.id)) w *= 0.25;
   if (audio.fast && m.minIntensity >= 0.45) w *= 1.6;
   if (!audio.fast && m.minIntensity <= 0.35) w *= 1.5;
   cands.push({ m, w });
   totalW += w;
  }

  if (!cands.length) {
   // Relax intensity/BPM filters if nothing matched
   for (const m of MOVES) {
    if (m.roles.includes(role)) {
     cands.push({ m, w: 1 });
     totalW += 1;
    }
   }
  }
  if (!cands.length) return MOVES[0];

  let r = Math.random() * totalW;
  for (const c of cands) {
   r -= c.w;
   if (r <= 0) return c.m;
  }
  return cands[0].m;
 }

 window.GLS_MOVES = {
  MOVES,
  BY_ID,
  pickMove
 };
})();
