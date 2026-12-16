(() => {
 const CHOREOS = [];

 function defChoreo(id, label, duration, minIntensity, evalMember) {
  CHOREOS.push({ id, label, duration, minIntensity, evalMember });
 }

 function bell(u) { return Math.sin(Math.PI * Math.max(0, Math.min(1, u))); }

 // 32 distinct synchronized band choreographies
 defChoreo('sync_headbang', 'Szinkronizált hajrázás', 2.4, 0.45, (c, i, n, u) => ({
  headRoll: Math.sin(u * Math.PI * 8) * 0.52,
  torsoLean: Math.sin(u * Math.PI * 8) * 0.22
 }));

 defChoreo('simultaneous_jump', 'Egyszerre felugrás', 1.2, 0.5, (c, i, n, u) => ({
  jump: bell(u) * 84,
  lFoot: { x: -34, y: 96 - bell(u) * 28 },
  rFoot: { x: 34, y: 96 - bell(u) * 28 },
  exprOverride: 'scream'
 }));

 defChoreo('back_to_back_guitars', 'Egymásnak háttal gitározás', 2.6, 0.35, (c, i, n, u) => {
  const a = bell(u), mid = (n - 1) / 2;
  const dir = i <= mid ? 1 : -1;
  return {
   pelvisX: dir * 32 * a,
   flipX: dir < 0 ? -1 : 1,
   torsoLean: -0.18 * a
  };
 });

 defChoreo('guitar_duel', 'Gitárpárbaj', 2.8, 0.45, (c, i, n, u) => {
  const a = bell(u), left = i % 2 === 0;
  return {
   pelvisX: (left ? 36 : -36) * a,
   torsoLean: (left ? -0.22 : 0.22) * a,
   instOffset: { x: 10 * a, y: -12 * a, rot: -0.4 * a }
  };
 });

 defChoreo('position_swap', 'Zenészek helycseréje', 2.4, 0.3, (c, i, n, u) => {
  const s = Math.sin(u * Math.PI);
  const shift = i % 2 === 0 ? 95 : -95;
  return {
   pelvisX: shift * s,
   jump: Math.abs(Math.sin(u * Math.PI * 4)) * 18
  };
 });

 defChoreo('circle_run', 'Körbefutás a színpadon', 2.6, 0.5, (c, i, n, u) => {
  const ang = u * Math.PI * 2 + (i / Math.max(1, n)) * Math.PI * 2;
  return {
   pelvisX: Math.cos(ang) * 90,
   pelvisY: Math.sin(ang) * 18,
   jump: Math.abs(Math.sin(u * Math.PI * 8)) * 16
  };
 });

 defChoreo('joint_kneel', 'Közös térdre ereszkedés', 2.2, 0.3, (c, i, n, u) => {
  const a = bell(u);
  return {
   pelvisY: 36 * a,
   torsoLean: -0.15 * a,
   exprOverride: 'happy'
  };
 });

 defChoreo('freeze_frame', 'Egyszerre megmerevedés', 1.8, 0.2, (c, i, n, u) => ({
  torsoLean: i % 2 === 0 ? -0.24 : 0.24,
  jump: u < 0.2 ? bell(u / 0.2) * 28 : 0,
  exprOverride: 'shock'
 }));

 defChoreo('group_step_forward', 'Közös előrelépés', 2.0, 0.25, (c, i, n, u) => {
  const a = bell(u);
  return {
   pelvisY: 22 * a,
   torsoLean: 0.16 * a,
   lFoot: { x: -30, y: 96 - Math.max(0, Math.sin(u * Math.PI * 4)) * 16 },
   rFoot: { x: 30, y: 96 - Math.max(0, -Math.sin(u * Math.PI * 4)) * 16 }
  };
 });

 defChoreo('crowd_clap_sync', 'Közönség együtt tapsoltatása', 2.2, 0.15, (c, i, n, u) => {
  const clap = Math.abs(Math.sin(u * Math.PI * 6));
  return {
   lHand: { x: -28 * clap - 4, y: -24 },
   rHand: { x: 28 * clap + 4, y: -24 },
   exprOverride: 'happy'
  };
 });

 defChoreo('orbit_spin', 'Egymás körüli forgás', 2.2, 0.45, (c, i, n, u) => ({
  pelvisX: Math.sin(u * Math.PI * 2 + i) * 55,
  flipX: Math.cos(u * Math.PI * 4 + i) >= 0 ? 1 : -1
 }));

 defChoreo('playful_bump', 'Zenészek vicces összekoccanása', 1.8, 0.3, (c, i, n, u) => {
  const bump = Math.exp(-Math.pow((u - 0.5) * 6, 2));
  const dir = i % 2 === 0 ? 1 : -1;
  return {
   pelvisX: dir * 48 * bell(u) - dir * 16 * bump,
   torsoLean: -dir * 0.25 * bump,
   exprOverride: bump > 0.3 ? 'shock' : 'grin'
  };
 });

 defChoreo('end_of_song_bow', 'Dal végi közös meghajlás', 2.2, 0.1, (c, i, n, u) => {
  const a = bell(u);
  return {
   torsoLean: 0.62 * a,
   headRoll: 0.35 * a,
   lHand: { x: -24, y: 50 },
   rHand: { x: 24, y: 50 },
   exprOverride: 'happy'
  };
 });

 defChoreo('instruments_raised_high', 'Hangszerek magasba emelése', 1.9, 0.3, (c, i, n, u) => {
  const a = bell(u);
  return {
   lHand: { x: -28, y: -44 * a + 20 * (1 - a) },
   rHand: { x: 28, y: -44 * a + 20 * (1 - a) },
   instOffset: { x: 0, y: -62 * a, rot: -0.9 * a },
   exprOverride: 'scream'
  };
 });

 // 18 more genuinely distinct synchronized choreographies (total = 32)
 const EXTRA_PATTERNS = [
  ['mexican_wave_jump', 'Mexikói hullám-ugrás', 2.2, 0.35, (c, i, n, u) => {
   const delay = (i / Math.max(1, n)) * 0.45;
   const lu = Math.max(0, Math.min(1, (u - delay) / 0.55));
   return { jump: bell(lu) * 76 };
  }],
  ['pyramid_formation', 'Piramis alakzat', 2.4, 0.3, (c, i, n, u) => {
   const a = bell(u), mid = (n - 1) / 2;
   return { jump: Math.max(0, 1 - Math.abs(i - mid) * 0.4) * 48 * a, pelvisY: Math.abs(i - mid) * 8 * a };
  }],
  ['mirror_stance_shred', 'Tükörállás', 2.0, 0.35, (c, i, n, u) => {
   const side = i < n / 2 ? -1 : 1;
   return { flipX: side, torsoLean: side * 0.25 * bell(u), lFoot: { x: -46, y: 96 }, rFoot: { x: 46, y: 96 } };
  }],
  ['tempo_countdown_stomp', 'Ütemszámoló dobbantás', 1.8, 0.3, (c, i, n, u) => {
   const stomp = Math.abs(Math.sin(u * Math.PI * 4));
   return { rFoot: { x: 28, y: 96 - stomp * 30 }, pelvisY: (1 - stomp) * 10 };
  }],
  ['horns_salute_line', 'Ördögvilla-tisztelgés', 1.6, 0.35, (c, i, n, u) => ({
   rHand: { x: 42, y: -48 * bell(u) + 20 * (1 - bell(u)) },
   exprOverride: 'tongue'
  })],
  ['side_step_shuffle', 'Oldalazó táncsor', 2.2, 0.25, (c, i, n, u) => ({
   pelvisX: Math.sin(u * Math.PI * 4) * 46,
   torsoLean: Math.cos(u * Math.PI * 4) * 0.18
  })],
  ['duckwalk_train', 'Közös kacsavonat', 2.4, 0.45, (c, i, n, u) => ({
   pelvisX: (u - 0.5) * 90 * bell(u),
   pelvisY: 22 * bell(u),
   torsoLean: 0.24 * bell(u)
  })],
  ['power_chord_freeze', 'Akkord-kimerevítés', 1.6, 0.4, (c, i, n, u) => ({
   lFoot: { x: -50, y: 96 },
   rFoot: { x: 50, y: 96 },
   torsoLean: -0.28 * bell(u),
   instOffset: { x: 0, y: -12 * bell(u), rot: -0.35 * bell(u) }
  })],
  ['call_and_response_sing', 'Felelgetős éneklés', 2.2, 0.2, (c, i, n, u) => {
   const active = (i % 2 === 0 && u < 0.5) || (i % 2 === 1 && u >= 0.5);
   return { jump: active ? bell((u % 0.5) * 2) * 34 : 0, exprOverride: active ? 'scream' : 'happy' };
  }],
  ['horn_section_sway', 'Fúvós szekció dőlés', 2.0, 0.2, (c, i, n, u) => ({
   torsoLean: Math.sin(u * Math.PI * 3) * 0.32,
   pelvisX: Math.sin(u * Math.PI * 3) * 24
  })],
  ['drum_circle_rally', 'Dobos körüli összegyűlés', 2.4, 0.35, (c, i, n, u) => {
   const a = bell(u);
   return { pelvisX: (450 - c.slotX) * 0.35 * a, jump: Math.abs(Math.sin(u * Math.PI * 6)) * 18 };
  }],
  ['bass_guitar_lockstep', 'Ritmus-összekapaszkodás', 2.0, 0.35, (c, i, n, u) => ({
   pelvisY: Math.abs(Math.sin(u * Math.PI * 4)) * 22,
   headRoll: Math.sin(u * Math.PI * 4) * 0.26
  })],
  ['spotlight_handoff', 'Reflektor-staféta', 2.4, 0.25, (c, i, n, u) => {
   const myTurn = Math.floor(u * n) === i;
   return { jump: myTurn ? 36 : 0, exprOverride: myTurn ? 'grin' : null };
  }],
  ['jumping_jacks_encore', 'Ráadás terpeszugrálás', 1.8, 0.5, (c, i, n, u) => {
   const p = Math.abs(Math.sin(u * Math.PI * 3));
   return { jump: p * 54, lFoot: { x: -24 - 28 * p, y: 96 }, rFoot: { x: 24 + 28 * p, y: 96 }, lHand: { x: -44, y: -38 * p }, rHand: { x: 44, y: -38 * p } };
  }],
  ['slow_sway_lighter_moment', 'Lassú öngyújtós ringatózás', 2.8, 0.05, (c, i, n, u) => ({
   torsoLean: Math.sin(u * Math.PI * 2) * 0.22,
   headRoll: Math.sin(u * Math.PI * 2) * 0.14,
   lHand: { x: -34, y: -42 + Math.sin(u * Math.PI * 2) * 10 }
  })],
  ['air_splits_finale', 'Finálé közös spárga', 1.4, 0.65, (c, i, n, u) => ({
   jump: bell(u) * 92,
   lFoot: { x: -68 * bell(u) - 20, y: 96 - 38 * bell(u) },
   rFoot: { x: 68 * bell(u) + 20, y: 96 - 38 * bell(u) },
   exprOverride: 'scream'
  })],
  ['crowd_conduct_circle', 'Közönség-karmesterkedés', 2.2, 0.2, (c, i, n, u) => ({
   lHand: { x: -42, y: -22 + Math.sin(u * Math.PI * 4 + i) * 24 },
   rHand: { x: 42, y: -22 + Math.cos(u * Math.PI * 4 + i) * 24 }
  })],
  ['acoustic_campfire_huddle', 'Tábortűz-összebújás', 2.5, 0.1, (c, i, n, u) => ({
   pelvisX: (450 - c.slotX) * 0.28 * bell(u),
   pelvisY: 16 * bell(u),
   torsoLean: 0.15 * bell(u)
  })]
 ];

 for (const p of EXTRA_PATTERNS) defChoreo(p[0], p[1], p[2], p[3], p[4]);

 function pickChoreo(audio) {
  const cands = CHOREOS.filter(ch => audio.intensity >= ch.minIntensity);
  const pool = cands.length ? cands : CHOREOS;
  return pool[Math.floor(Math.random() * pool.length)];
 }

 window.GLS_CHOREO = {
  CHOREOS,
  pickChoreo
 };
})();
