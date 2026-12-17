(() => {
 const { INK, CREAM, ell, seg, poly } = window.GLS_SKELETON || {};
 const EVENTS = [];
 const BY_ID = new Map();

 function defEvent(spec) {
  EVENTS.push(spec);
  BY_ID.set(spec.id, spec);
 }

 // 15 Explicit Signature Humorous Events from Spec
 defEvent({ id: 'cable_tangle', label: 'Kábelgubanc!', duration: 3.2, minHumor: 0.2, kind: 'char', rolePref: ['lead_guitar', 'rhythm_guitar', 'bass'] });
 defEvent({ id: 'drummer_falls_asleep', label: 'Zzz... Dobos elaludt!', duration: 3.5, minHumor: 0.2, kind: 'char', rolePref: ['drums'], maxIntensity: 0.55 });
 defEvent({ id: 'drum_throne_collapse', label: 'Összecsuklott a dobszék!', duration: 2.6, minHumor: 0.2, kind: 'char', rolePref: ['drums'] });
 defEvent({ id: 'fan_steals_mic', label: 'Rajongó ellopta a mikrofont!', duration: 3.4, minHumor: 0.2, kind: 'stage' });
 defEvent({ id: 'security_chases_fan', label: 'Biztonsági őr akcióban!', duration: 3.6, minHumor: 0.2, kind: 'stage' });
 defEvent({ id: 'bassist_drinks_beer', label: 'Hideg sör játék közben!', duration: 3.0, minHumor: 0.1, kind: 'char', rolePref: ['bass', 'bass_vocals'] });
 defEvent({ id: 'hyper_jump_offscreen', label: 'Űrugrás!', duration: 2.8, minHumor: 0.3, kind: 'char', rolePref: ['lead_guitar', 'lead_vocals', 'guitar_vocals', 'bass'] });
 defEvent({ id: 'wraparound_walk', label: 'Körbesétálás a képernyőn!', duration: 3.4, minHumor: 0.3, kind: 'char', rolePref: ['lead_guitar', 'rhythm_guitar', 'lead_vocals'] });
 defEvent({ id: 'giraffe_carries_guitarist', label: 'A zsiráf elviszi a gitárost!', duration: 3.8, minHumor: 0.3, kind: 'char', rolePref: ['lead_guitar', 'rhythm_guitar', 'guitar_vocals'] });
 defEvent({ id: 'speaker_falls_over', label: 'Eldőlt a hangfal!', duration: 3.0, minHumor: 0.2, kind: 'stage' });
 defEvent({ id: 'runaway_mic_stand', label: 'Elszabadult mikrofonállvány!', duration: 3.4, minHumor: 0.3, kind: 'stage' });
 defEvent({ id: 'ufo_abduction', label: 'UFO elrablás!', duration: 4.5, minHumor: 0.2, minCrazy: 2, kind: 'char', rolePref: ['lead_guitar', 'bass', 'lead_vocals', 'keytar'] });
 defEvent({ id: 'instrument_swap', label: 'Hangszercsere!', duration: 4.6, minHumor: 0.3, minCrazy: 1, kind: 'swap' });
 defEvent({ id: 'flying_stick_bonk', label: 'Repülő dobverő!', duration: 2.5, minHumor: 0.2, minCrazy: 1, kind: 'char', rolePref: ['lead_guitar', 'bass', 'lead_vocals'] });
 defEvent({ id: 'crowd_surf_kick', label: 'Rajongó a színpadon!', duration: 2.65, minHumor: 0.1, minCrazy: 1, kind: 'fansurf' });

 // 16 Explicitly Requested Signature Crazy Events (playable across levels 1-5)
 defEvent({ id: 'runaway_drum', label: 'Elszabadult dob!', duration: 3.8, minHumor: 0.1, minCrazy: 1, kind: 'char', rolePref: ['drums'] });
 defEvent({ id: 'power_blackout', label: 'Áramszünet! Zseblámpa keresés!', duration: 4.0, minHumor: 0.1, minCrazy: 1, kind: 'stage' });
 defEvent({ id: 'cleaning_lady', label: 'Takarítónő felmos a koncert közepén!', duration: 4.2, minHumor: 0.1, minCrazy: 2, kind: 'stage' });
 defEvent({ id: 'pizza_courier', label: 'Pizzafutár meghozta a rendelést!', duration: 4.0, minHumor: 0.1, minCrazy: 1, kind: 'stage' });
 defEvent({ id: 'police_interrupt', label: 'Rendőr próbálja leállítani a koncertet!', duration: 4.0, minHumor: 0.1, minCrazy: 2, kind: 'stage' });
 defEvent({ id: 'headbanging_grandma', label: 'Nagymama headbangel a színpadon!', duration: 4.2, minHumor: 0.1, minCrazy: 2, kind: 'stage' });
 defEvent({ id: 'giant_fan', label: 'Óriási ventilátor!', duration: 3.8, minHumor: 0.1, minCrazy: 1, kind: 'char', rolePref: ['lead_vocals', 'lead_guitar', 'bass'] });
 defEvent({ id: 'giant_chicken', label: 'Óriáscsirke táncol a zenekarral!', duration: 4.2, minHumor: 0.2, minCrazy: 3, kind: 'stage' });
 defEvent({ id: 'background_dinosaur', label: 'Dinoszaurusz a háttérből!', duration: 4.4, minHumor: 0.2, minCrazy: 4, kind: 'stage' });
 defEvent({ id: 'time_travel', label: 'Időutazás! Korabeli jelmezek!', duration: 4.8, minHumor: 0.2, minCrazy: 4, kind: 'stage' });
 defEvent({ id: 'robot_invasion', label: 'Robotinvázió a színpadon!', duration: 4.5, minHumor: 0.2, minCrazy: 4, kind: 'stage' });
 defEvent({ id: 'firefighters_smoke', label: 'Tűzoltók a túl sok füst miatt!', duration: 4.0, minHumor: 0.1, minCrazy: 2, kind: 'stage' });
 defEvent({ id: 'giant_giraffe', label: 'Óriási zsiráf néz be a színpad fölött!', duration: 4.4, minHumor: 0.1, minCrazy: 2, kind: 'stage' });
 defEvent({ id: 'stage_ghost', label: 'Kísértet sétál át a zenészek között!', duration: 4.0, minHumor: 0.1, minCrazy: 3, kind: 'stage' });
 defEvent({ id: 'plush_giraffe_gift', label: 'Hatalmas plüsszsiráf a rajongóktól!', duration: 3.6, minHumor: 0.1, minCrazy: 1, kind: 'stage' });

 // 90 Additional Distinct Cartoon Stage Gags across 6 animated gag engines
 const PROP_TOSS_GAGS = [
  ['rubber_duck_rain', 'Gumikacsa-eső!', '#ffdd50', 'duck'],
  ['beachball_bounce', 'Strandlabda a közönségből!', '#fa604e', 'ball'],
  ['pizza_delivery_stage', 'Pizzafutár a színpadon!', '#f5ba40', 'pizza'],
  ['teddy_bear_toss', 'Plüssmaci repülés!', '#c58650', 'bear'],
  ['confetti_misfire', 'Konfetti-baleset!', '#47d3bb', 'confetti'],
  ['soap_bubbles_flood', 'Buboréközön!', '#a088ff', 'bubble'],
  ['inflatable_flamingo', 'Felfújható flamingó!', '#fa80b3', 'flamingo'],
  ['giant_pick_fly', 'Óriás pengető!', '#ff8059', 'pick'],
  ['cowbell_overload', 'Több kolompot!', '#ffd659', 'bell'],
  ['paper_airplane_fleet', 'Papírrepülő-flotta!', '#fff5d8', 'plane'],
  ['helium_balloon_lift', 'Héliumlufi!', '#47d3bb', 'balloon'],
  ['tuba_honk_blast', 'Váratlan tuba!', '#f5ba40', 'horn'],
  ['banjo_flyby', 'Repülő bendzsó!', '#cc8048', 'pick'],
  ['disco_ball_drop', 'Diszkógömb ereszkedés!', '#d9e3f0', 'disco'],
  ['glowstick_shower', 'Világítórúd-zápor!', '#52b788', 'stick'],
  ['giant_tuning_fork', 'Óriás hangvilla!', '#adb3c6', 'fork'],
  ['tambourine_orbit', 'Keringő csörgődob!', '#f5ba40', 'ball'],
  ['sombrero_toss', 'Repülő sombrero!', '#fa604e', 'hat']
 ];
 for (const [id, label, color, shape] of PROP_TOSS_GAGS) {
  defEvent({ id, label, duration: 3.1, minHumor: 0.2, kind: 'prop', propColor: color, propShape: shape });
 }

 const STAGE_VISITOR_GAGS = [
  ['pigeon_on_amp', 'Galamb az erősítőn!', '#b4afc8', 'bird'],
  ['cat_chasing_laser', 'Macska lézert kerget!', '#ff752c', 'cat'],
  ['roadie_duct_tape', 'Technikus ragasztószalaggal!', '#adb3c6', 'roadie'],
  ['selfie_fan_photobomb', 'Szelfiző rajongó!', '#47d3bb', 'selfie'],
  ['crowd_lighter_wave', 'Öngyújtó-tenger!', '#ffd659', 'lighter'],
  ['photographer_flash', 'Vakuzó fotós!', '#fff5d8', 'flash'],
  ['stage_smoke_puff', 'Túl sok füstgép!', '#cfd6e6', 'smoke'],
  ['rogue_spotlight_chase', 'Szökött reflektor!', '#f5ba40', 'spot'],
  ['penguin_sliding_stage', 'Csúszkáló pingvin!', '#253146', 'bird'],
  ['crab_pinching_cable', 'Rák a kábelen!', '#fa604e', 'crab'],
  ['squirrel_stashing_picks', 'Mókus pengetőt gyűjt!', '#c58650', 'cat'],
  ['robot_cleaner_stage', 'Robotporszívó a színpadon!', '#879cc8', 'roomba'],
  ['dog_carrying_bone', 'Kutya a színpadon!', '#c58650', 'cat'],
  ['monkey_cymbals', 'Cintányéros kismajom!', '#a45635', 'cat'],
  ['owl_on_truss', 'Bagoly a fényhídon!', '#cc8549', 'bird'],
  ['frog_leaping_stage', 'Ugráló béka!', '#78bf60', 'crab'],
  ['snail_marathon', 'Csiga-maraton!', '#b3d066', 'crab'],
  ['raccoon_stealing_snack', 'Mosómedve nasit keres!', '#8594ac', 'cat']
 ];
 for (const [id, label, color, actor] of STAGE_VISITOR_GAGS) {
  defEvent({ id, label, duration: 3.3, minHumor: 0.25, kind: 'visitor', actorColor: color, actorType: actor });
 }

 const CHAR_REACTION_GAGS = [
  ['banana_slip_recover', 'Banánhéj-csúszás!', 'slip'],
  ['guitar_strap_twist', 'Megcsavarodott pánt!', 'twist'],
  ['amp_rattles_teeth', 'Túl hangos az erősítő!', 'rattle'],
  ['hat_flies_up', 'Elrepült a kalap!', 'hatfly'],
  ['glasses_slide_down', 'Lejjebb csúszott a szemüveg!', 'shades'],
  ['pick_dropped_search', 'Beesett a pengető!', 'search'],
  ['shoe_untied_hop', 'Kibomlott a cipőfűző!', 'untied'],
  ['static_hair_shock', 'Elektrosztatikus haj!', 'static'],
  ['headbang_dizzy_wobble', 'Szédülős pörgés!', 'dizzy'],
  ['microphone_echo_surprise', 'Visszhang-meglepetés!', 'echo'],
  ['air_guitar_without_guitar', 'Láthatatlan gitár pillanat!', 'air'],
  ['drum_pedal_bounce', 'Rugózó lábgép!', 'pedal'],
  ['sneaky_tip_toe', 'Lopakodó szóló!', 'tiptoe'],
  ['giant_yawn_recovery', 'Óriás ásítás!', 'yawn'],
  ['hiccup_chord', 'Csuklós akkord!', 'hiccup'],
  ['sneeze_cymbal_crash', 'Tüsszentős cintányér!', 'sneeze'],
  ['superhero_cape_wind', 'Szélgép-effekt!', 'wind'],
  ['freeze_statue_prank', 'Szobor-játék!', 'statue']
 ];
 for (const [id, label, mode] of CHAR_REACTION_GAGS) {
  defEvent({ id, label, duration: 2.8, minHumor: 0.2, kind: 'gag', gagMode: mode });
 }

 const STAGE_FX_GAGS = [
  ['pyro_spark_fountain', 'Mini szikraszökőkút!', '#ffd659', 'pyro'],
  ['laser_limbo_dodge', 'Lézer-limbó!', '#47d3bb', 'laser'],
  ['bubble_bass_wave', 'Basszus-lökéshullám!', '#a088ff', 'wave'],
  ['rain_umbrella_pop', 'Beltéri esőernyő!', '#3a86ff', 'umbrella'],
  ['confetti_umbrella', 'Konfetti-ernyő!', '#fa80b3', 'umbrella'],
  ['neon_rainbow_sweep', 'Szivárvány-fényár!', '#52b788', 'rainbow'],
  ['thunder_cloud_tiny', 'Mini viharfelhő!', '#879cc8', 'cloud'],
  ['sunbeam_halo', 'Mennyei fényoszlop!', '#ffd659', 'halo'],
  ['sparkle_star_burst', 'Csillagpor-robbanás!', '#ffba67', 'stars'],
  ['confetti_heart_burst', 'Szívecskék a nézőtérről!', '#ee4d62', 'hearts'],
  ['vinyl_giant_roll', 'Guruló óriás bakelit!', '#161123', 'vinyl'],
  ['equalizer_overdrive', 'Túlvezérelt hangfalak!', '#fa604e', 'eq'],
  ['giant_magnet_pull', 'Óriás mágnes!', '#e63946', 'magnet'],
  ['stage_carpet_wave', 'Hullámzó színpadpadló!', '#a088ff', 'wave'],
  ['music_notes_fountain', 'Hangjegy-szökőkút!', '#47d3bb', 'notes'],
  ['firefly_swarm', 'Szentjánosbogár-raj!', '#ffd659', 'stars'],
  ['giant_metronome', 'Óriás metronóm!', '#cc8048', 'metro'],
  ['retro_crt_glitch', 'Retró TV-villanás!', '#4cc9f0', 'eq']
 ];
 for (const [id, label, color, fx] of STAGE_FX_GAGS) {
  defEvent({ id, label, duration: 3.0, minHumor: 0.15, kind: 'fx', fxColor: color, fxType: fx });
 }

 const EXTRA_CROWD_GAGS = [
  ['crowd_shoe_wave', 'Cipőlengetés a nézőtéren!'],
  ['crowd_banner_sign', '„OLI KIRÁLY!” tábla!'],
  ['crowd_giant_hand', 'Óriás habszivacs kéz!'],
  ['crowd_bouncy_castle', 'Pattanó közönség!'],
  ['crowd_wave_left_right', 'Közönséghullám balról jobbra!'],
  ['crowd_wave_right_left', 'Közönséghullám jobbról balra!'],
  ['crowd_flashlight_stars', 'Telefonvakuk tengere!'],
  ['crowd_hearts_banner', '„ROCK ON!” molinó!'],
  ['crowd_giraffe_ears', 'Zsiráf-füles rajongók!'],
  ['crowd_hat_toss', 'Kalapdobálás!'],
  ['crowd_flag_wave', 'Zászlólengetés!'],
  ['crowd_air_drumming', 'Légdobolás az első sorban!'],
  ['crowd_headbang_row', 'Első soros fejrázás!'],
  ['crowd_clap_overhead', 'Fej feletti taps!'],
  ['crowd_whistle_cheer', 'Füttyszó és éljenzés!'],
  ['crowd_confetti_poppers', 'Kézi konfettiágyúk!'],
  ['crowd_lightsticks', 'Neon karkötők!'],
  ['crowd_encore_chant', '„VISSZA, VISSZA!” felirat!']
 ];
 for (let i = 0; i < EXTRA_CROWD_GAGS.length; i++) {
  const [id, label] = EXTRA_CROWD_GAGS[i];
  defEvent({ id, label, duration: 2.9, minHumor: 0.1, kind: 'crowd', variant: i });
 }

 let activeEvent = null;
 let nextEventAt = 12;

 function resetEvents() {
  activeEvent = null;
  nextEventAt = performance.now() / 1000 + 9 + Math.random() * 6;
 }

 function triggerEvent(t, roster, audio, settings, venue) {
  if (activeEvent && t >= activeEvent.end) {
   if (activeEvent.spec.kind === 'swap' && activeEvent.swapPair) {
    const [a, b] = activeEvent.swapPair;
    const tmp = a.activeRole;
    a.activeRole = b.activeRole;
    b.activeRole = tmp;
   }
   activeEvent = null;
  }
  const st = settings || (window.GLS_SETTINGS ? window.GLS_SETTINGS.state : {});
  const crazy = st.crazyLevel !== undefined ? Number(st.crazyLevel) : 1;
  const freq = st.eventFreq !== undefined ? st.eventFreq : 1.0;
  const humor = st.humorLevel !== undefined ? st.humorLevel : 1.0;
  // Level 0 = Realistic concert -> zero absurd/crazy stage interruptions
  if (crazy <= 0 || freq <= 0.05 || humor <= 0.05) return;
  if (activeEvent || t < nextEventAt || !roster.length) return;

  const maxAllowedCrazy = crazy >= 5 ? 5 : crazy;
  const pool = EVENTS.filter(ev => {
   if ((ev.minCrazy || 1) > maxAllowedCrazy && crazy < 3) return false;
   if (ev.minHumor > humor * (1 + crazy * 0.25)) return false;
   if (ev.maxIntensity !== undefined && audio.intensity > ev.maxIntensity && crazy < 4) return false;
   if (ev.kind === 'swap' && roster.length < 2) return false;
   if (ev.kind === 'fansurf' && !roster.some(c => (c.activeRole || c.role).includes('vocal') || c.id === 1)) return false;
   return true;
  });

  // Weight venue-preferred events and the 16 signature crazy events
  let spec = pool[Math.floor(Math.random() * pool.length)] || EVENTS[0];
  if (venue && Array.isArray(venue.preferredEvents) && Math.random() < 0.45) {
   const prefPool = pool.filter(ev => venue.preferredEvents.includes(ev.id));
   if (prefPool.length) spec = prefPool[Math.floor(Math.random() * prefPool.length)];
  }

  let target = roster[Math.floor(Math.random() * roster.length)];
  if (spec.rolePref) {
   const pref = roster.filter(c => spec.rolePref.includes(c.activeRole || c.role));
   if (pref.length) target = pref[Math.floor(Math.random() * pref.length)];
  }

  let swapPair = null;
  if (spec.kind === 'swap' && roster.length >= 2) {
   const a = roster[0];
   const b = roster[roster.length - 1];
   if (a && b && a !== b) {
    const tmp = a.activeRole;
    a.activeRole = b.activeRole;
    b.activeRole = tmp;
    swapPair = [a, b];
   }
  }

  activeEvent = {
   spec,
   start: t,
   end: t + spec.duration,
   targetId: target ? target.id : 0,
   swapPair,
   dir: Math.random() < 0.5 ? -1 : 1,
   x: 120 + Math.random() * 660
  };
  const crazyGaps = [999, 14, 9, 4.5, 2.2, 0.7];
  const baseGap = (crazyGaps[Math.min(5, Math.max(1, crazy))] || 12) + Math.random() * Math.max(1, 10 - crazy * 1.6);
  nextEventAt = t + baseGap / Math.max(0.25, freq);
 }

 function applyCharEventOverride(c, pose, t) {
  if (!activeEvent) return pose;
  const ev = activeEvent;
  const spec = ev.spec;
  const u = Math.max(0, Math.min(1, (t - ev.start) / spec.duration));
  const bell = Math.sin(u * Math.PI);

  // Stage-wide character reactions
  if (spec.id === 'giant_fan') {
   c.hairAngle = (ev.dir > 0 ? 1.35 : -1.35) * bell;
   pose.torsoLean = (ev.dir > 0 ? 0.25 : -0.25) * bell;
   pose.headRoll = (ev.dir > 0 ? 0.22 : -0.22) * bell;
   return pose;
  }
  if (spec.id === 'power_blackout') {
   pose.exprOverride = 'shock';
   return pose;
  }
  if (spec.id === 'time_travel') {
   pose.timeTravel = bell > 0.12;
   return pose;
  }

  if (c.id !== ev.targetId) return pose;

  if (spec.id === 'cable_tangle') {
   pose.pelvisY = (pose.pelvisY || 0) + 14 * bell;
   pose.torsoLean = Math.sin(u * Math.PI * 10) * 0.35;
   pose.exprOverride = 'shock';
   pose.cableTangle = bell;
  } else if (spec.id === 'drummer_falls_asleep') {
   pose.torsoLean = 0.35 * bell;
   pose.headRoll = 0.42 * bell;
   pose.exprOverride = u < 0.8 ? 'sleep' : 'shock';
   pose.zzz = u < 0.8 ? u : 0;
  } else if (spec.id === 'drum_throne_collapse') {
   pose.pelvisY = (pose.pelvisY || 0) + 46 * bell;
   pose.torsoLean = -0.3 * bell;
   pose.exprOverride = 'shock';
  } else if (spec.id === 'bassist_drinks_beer') {
   pose.lHand = { x: -16, y: -20 * bell + 28 * (1 - bell) };
   pose.headRoll = -0.25 * bell;
   pose.beer = bell;
   pose.exprOverride = 'happy';
  } else if (spec.id === 'hyper_jump_offscreen') {
   pose.jump = bell * 420;
   pose.exprOverride = 'scream';
  } else if (spec.id === 'wraparound_walk') {
   const travel = u * 980;
   let wx = c.slotX + travel * ev.dir;
   if (wx > 940) wx -= 980;
   if (wx < -40) wx += 980;
   pose.pelvisX = wx - c.slotX;
  } else if (spec.id === 'giraffe_carries_guitarist') {
   const gx = ev.dir > 0 ? -80 + u * 1060 : 980 - u * 1060;
   const riding = Math.abs(gx - c.slotX) < 120;
   if (riding || (u > 0.2 && u < 0.8)) {
    pose.pelvisX = (gx - c.slotX) * 0.8;
    pose.jump = 58 * bell;
    pose.exprOverride = 'shock';
   }
  } else if (spec.id === 'ufo_abduction') {
   // Beam up off top of screen, vanish briefly, then beam back down cleanly
   if (u < 0.35) {
    pose.jump = (u / 0.35) * 320;
    pose.fullRot = (u / 0.35) * 0.6;
   } else if (u < 0.65) {
    pose.pelvisX = -9999; // Inside UFO!
   } else {
    pose.jump = ((1 - u) / 0.35) * 320;
    pose.fullRot = ((1 - u) / 0.35) * -0.4;
   }
   pose.exprOverride = 'shock';
  } else if (spec.id === 'runaway_drum') {
   pose.rHand = { x: 48 * bell, y: -12 };
   pose.torsoLean = ev.dir * 0.25 * bell;
   pose.exprOverride = 'shock';
  } else if (spec.id === 'flying_stick_bonk') {
   if (u > 0.45 && u < 0.8) {
    pose.headRoll = 0.45 * Math.sin((u - 0.45) * 28);
    pose.exprOverride = 'shock';
   }
  } else if (spec.kind === 'gag') {
   if (spec.gagMode === 'slip') {
    pose.torsoLean = -0.75 * bell;
    pose.jump = Math.sin(u * Math.PI) * 32;
    pose.exprOverride = 'shock';
   } else if (spec.gagMode === 'twist' || spec.gagMode === 'dizzy') {
    pose.flipX = Math.cos(u * Math.PI * 6) >= 0 ? 1 : -1;
    pose.headRoll = Math.sin(u * Math.PI * 8) * 0.4;
   } else if (spec.gagMode === 'static') {
    pose.headRoll = Math.sin(u * 30) * 0.2;
    pose.exprOverride = 'shock';
   } else if (spec.gagMode === 'search' || spec.gagMode === 'untied') {
    pose.pelvisY = 34 * bell;
    pose.torsoLean = 0.48 * bell;
   } else if (spec.gagMode === 'yawn') {
    pose.exprOverride = 'scream';
    pose.headRoll = -0.25 * bell;
   } else {
    pose.jump = Math.abs(Math.sin(u * Math.PI * 3)) * 28;
    pose.exprOverride = 'grin';
   }
  }
  return pose;
 }

 function drawEventOverlay(g, t, roster) {
  if (!activeEvent) return;
  const ev = activeEvent;
  const spec = ev.spec;
  const u = Math.max(0, Math.min(1, (t - ev.start) / spec.duration));
  const bell = Math.sin(u * Math.PI);
  const target = roster.find(c => c.id === ev.targetId) || roster[0];

  g.save();
  if (spec.id === 'fan_steals_mic' || spec.id === 'security_chases_fan') {
   const fx = ev.dir > 0 ? -40 + u * 980 : 940 - u * 980;
   // Cartoon fan running with mic
   g.save();
   g.translate(fx, 336 - Math.abs(Math.sin(u * 20)) * 12);
   ell(g, 0, 0, 16, 20, '#47d3bb');
   ell(g, 0, -24, 16, 16, '#ffba82');
   seg(g, 14, -4, 24, -26, '#a79ab8', 4);
   ell(g, 24, -26, 6, 6, INK);
   g.restore();
   if (spec.id === 'security_chases_fan') {
    const sx = fx - ev.dir * 86;
    g.save();
    g.translate(sx, 332 - Math.abs(Math.cos(u * 20)) * 12);
    ell(g, 0, 0, 20, 24, '#f5ba40');
    ell(g, 0, -28, 17, 17, '#fdd1ac');
    g.fillStyle = INK;
    g.fillRect(-13, -33, 26, 8);
    g.restore();
   }
  } else if (spec.id === 'speaker_falls_over') {
   g.save();
   g.translate(120, 350);
   g.rotate(bell * 1.45);
   g.fillStyle = '#24293d';
   g.strokeStyle = INK;
   g.lineWidth = 4;
   g.fillRect(-26, -68, 52, 68);
   g.strokeRect(-26, -68, 52, 68);
   ell(g, 0, -45, 14, 14, '#100d20');
   ell(g, 0, -18, 16, 16, '#100d20');
   g.restore();
  } else if (spec.id === 'runaway_mic_stand') {
   const mx = 140 + Math.abs(Math.sin(u * Math.PI * 2)) * 620;
   const hop = Math.abs(Math.sin(u * Math.PI * 10)) * 22;
   g.save();
   g.translate(mx, 345 - hop);
   g.rotate(Math.sin(u * 18) * 0.25);
   seg(g, 0, 0, 0, -90, '#a79ab8', 5);
   ell(g, 12, -92, 10, 8, INK);
   g.restore();
  } else if (spec.id === 'giraffe_carries_guitarist') {
   const gx = ev.dir > 0 ? -80 + u * 1060 : 980 - u * 1060;
   g.save();
   g.translate(gx, 365);
   g.scale(ev.dir, 1);
   ell(g, 0, -56, 38, 20, '#ffc552');
   seg(g, 18, -62, 34, -142, '#ffc552', 20);
   ell(g, 36, -144, 19, 16, '#ffc552');
   ell(g, 42, -148, 4, 5, INK);
   g.restore();
  } else if (spec.id === 'ufo_abduction' && target) {
   const ux = target.x;
   const uy = 62 + Math.sin(u * 10) * 8;
   g.save();
   g.globalAlpha = 0.28 * bell;
   poly(g, [ux - 22, uy + 14, ux + 22, uy + 14, ux + 68, 370, ux - 68, 370], '#47d3bb');
   g.globalAlpha = 1;
   ell(g, ux, uy, 56, 14, '#adb3c6');
   ell(g, ux, uy - 10, 26, 14, '#47d3bb');
   g.restore();
  } else if (spec.id === 'runaway_drum') {
   const dx = 450 + ev.dir * (u - 0.35) * 840;
   g.save();
   g.translate(dx, 326);
   g.rotate(u * ev.dir * 18);
   ell(g, 0, 0, 44, 44, CREAM);
   ell(g, 0, 0, 38, 38, INK);
   g.fillStyle = '#fa604e'; g.textAlign = 'center'; g.font = '900 24px sans-serif'; g.fillText('oli', 0, 8);
   g.restore();
  } else if (spec.id === 'power_blackout') {
   g.fillStyle = 'rgba(4,4,10,0.88)';
   g.fillRect(0, 0, 900, 430);
   for (const m of roster) {
    ell(g, m.x - 10, m.y - 68, 7, 8, CREAM); ell(g, m.x - 10, m.y - 68, 3, 4, INK);
    ell(g, m.x + 10, m.y - 68, 7, 8, CREAM); ell(g, m.x + 10, m.y - 68, 3, 4, INK);
    const fx = m.x + Math.sin(u * 14 + m.id) * 90;
    g.save(); g.globalAlpha = 0.25;
    poly(g, [m.x, m.y + 8, fx - 38, 375, fx + 38, 375], '#ffd659');
    g.restore();
   }
  } else if (spec.id === 'cleaning_lady') {
   const cx = ev.dir > 0 ? -40 + u * 980 : 940 - u * 980;
   g.save();
   g.translate(cx, 326);
   g.scale(ev.dir, 1);
   ell(g, 0, -2, 22, 26, '#3a86ff');
   ell(g, 0, -34, 17, 17, '#fdd1ac');
   ell(g, 0, -44, 18, 9, '#ee4d62');
   seg(g, 14, -4, 34 + Math.sin(u * 20) * 14, 42, '#b5651d', 5);
   ell(g, 34 + Math.sin(u * 20) * 14, 44, 18, 7, '#cfd6e6');
   g.restore();
  } else if (spec.id === 'pizza_courier') {
   const px = ev.dir > 0 ? -40 + u * 520 : 940 - u * 520;
   g.save();
   g.translate(px, 328 - Math.abs(Math.sin(u * 16)) * 6);
   ell(g, 0, 0, 18, 22, '#e63946');
   ell(g, 0, -30, 16, 16, '#ffba82');
   ell(g, 0, -40, 18, 8, '#e63946');
   g.fillStyle = CREAM; g.fillRect(10, -14, 28, 7); g.fillRect(10, -22, 28, 7);
   g.fillStyle = INK; g.font = 'bold 9px sans-serif'; g.fillText('PIZZA', 12, -16);
   g.restore();
  } else if (spec.id === 'police_interrupt') {
   const rx = ev.dir > 0 ? -40 + u * 980 : 940 - u * 980;
   g.save();
   g.translate(rx, 326);
   ell(g, 0, 0, 20, 24, '#1d3557');
   ell(g, 0, -32, 16, 16, '#fdd1ac');
   g.fillStyle = '#1d3557'; g.fillRect(-16, -48, 32, 10);
   ell(g, Math.sin(u * 30) > 0 ? -8 : 8, -54, 7, 7, Math.sin(u * 30) > 0 ? '#e63946' : '#4cc9f0');
   g.fillStyle = CREAM; g.font = '900 15px sans-serif'; g.fillText('STOP!', 0, -64);
   g.restore();
  } else if (spec.id === 'headbanging_grandma') {
   const gx = 160 + bell * 120;
   g.save();
   g.translate(gx, 324 - Math.abs(Math.sin(u * 18)) * 12);
   ell(g, 0, 4, 20, 24, '#9b5de5');
   g.save(); g.rotate(Math.sin(u * 26) * 0.45);
   ell(g, 0, -28, 17, 17, '#fdd1ac');
   ell(g, 0, -44, 14, 10, '#d9d9d9');
   ell(g, -6, -28, 6, 6, INK); ell(g, 6, -28, 6, 6, INK);
   g.restore();
   seg(g, -18, 8, -28, 42, '#6f3022', 4);
   g.restore();
  } else if (spec.id === 'giant_fan') {
   const fx = ev.dir > 0 ? 48 : 852;
   g.save();
   g.translate(fx, 290);
   ell(g, 0, 0, 46, 46, '#383d54');
   g.save(); g.rotate(t * 24);
   for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillStyle = '#adb3c6'; g.fillRect(-6, -38, 12, 34); }
   g.restore();
   g.restore();
   g.strokeStyle = '#ffffff44'; g.lineWidth = 3;
   for (let w = 0; w < 6; w++) {
    const wy = 190 + w * 28, wx = ((t * 520 + w * 130) % 700) * ev.dir + (ev.dir > 0 ? 90 : 810);
    g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + ev.dir * 85, wy); g.stroke();
   }
  } else if (spec.id === 'giant_chicken') {
   const cx = 450 + Math.sin(u * Math.PI * 3) * 240;
   g.save();
   g.translate(cx, 310 - Math.abs(Math.sin(u * 22)) * 28);
   ell(g, 0, 12, 34, 38, CREAM);
   ell(g, 0, -34, 22, 22, CREAM);
   ell(g, 0, -56, 10, 12, '#e63946');
   poly(g, [14, -34, 32, -28, 14, -22], '#ff9f1c', 2, INK);
   g.restore();
  } else if (spec.id === 'background_dinosaur') {
   const dy = 290 - bell * 175;
   g.save();
   g.translate(720, dy);
   seg(g, 20, 180, -10, 10, '#2a9d4f', 44);
   ell(g, -22, 6, 48, 28, '#2a9d4f');
   ell(g, -30, -8, 8, 8, CREAM); ell(g, -32, -8, 4, 4, INK);
   g.restore();
  } else if (spec.id === 'time_travel') {
   for (const m of roster) {
    g.save();
    g.translate(m.x, m.y - 44);
    ell(g, -24, -18, 14, 22, '#f5f0e1'); ell(g, 24, -18, 14, 22, '#f5f0e1');
    ell(g, 0, -32, 26, 14, '#f5f0e1');
    g.restore();
   }
   if (u < 0.2 || u > 0.8) {
    g.fillStyle = '#4cc9f033'; g.fillRect(0, 0, 900, 430);
   }
  } else if (spec.id === 'robot_invasion') {
   for (let r = 0; r < 3; r++) {
    const rx = 180 + r * 260 + Math.sin(u * 10 + r) * 35;
    const ry = 335 - Math.abs(Math.sin(u * 14 + r)) * 16;
    g.fillStyle = '#8d99ae'; g.strokeStyle = INK; g.lineWidth = 3;
    g.fillRect(rx - 18, ry - 20, 36, 40); g.strokeRect(rx - 18, ry - 20, 36, 40);
    g.fillRect(rx - 14, ry - 48, 28, 24); g.strokeRect(rx - 14, ry - 48, 28, 24);
    ell(g, rx - 6, ry - 36, 4, 4, '#ff6b35'); ell(g, rx + 6, ry - 36, 4, 4, '#ff6b35');
   }
  } else if (spec.id === 'firefighters_smoke') {
   g.fillStyle = 'rgba(205,214,230,0.45)'; g.fillRect(0, 120, 900, 260);
   const fx = ev.dir > 0 ? 90 : 810;
   ell(g, fx, 326, 22, 26, '#d90429');
   ell(g, fx, 294, 17, 17, '#ffba82');
   ell(g, fx, 282, 22, 9, '#ffd659');
   g.strokeStyle = '#4cc9f0'; g.lineWidth = 8;
   g.beginPath(); g.moveTo(fx, 316); g.lineTo(450, 260 + Math.sin(t * 20) * 28); g.stroke();
  } else if (spec.id === 'giant_giraffe') {
   const gx = 160, gy = 140 - bell * 60;
   g.save();
   g.translate(gx, 0);
   seg(g, -60, 0, 20, gy, '#ffc552', 36);
   ell(g, 28, gy, 38, 28, '#ffc552');
   for (let s = 0; s < 4; s++) ell(g, -10 + s * 10, 30 + s * 22, 7, 7, '#a65e2a');
   ell(g, 42, gy - 6, 7, 7, CREAM); ell(g, 44, gy - 6, 4, 4, INK);
   g.restore();
  } else if (spec.id === 'stage_ghost') {
   const gx = -40 + u * 980, gy = 250 + Math.sin(u * 12) * 26;
   g.save();
   g.globalAlpha = 0.72 * bell;
   ell(g, gx, gy, 26, 42, '#ffffff');
   ell(g, gx - 8, gy - 14, 4, 6, INK); ell(g, gx + 8, gy - 14, 4, 6, INK);
   ell(g, gx, gy + 2, 6, 8, INK);
   g.restore();
  } else if (spec.id === 'plush_giraffe_gift') {
   const px = 450 + (target ? target.x - 450 : 0) * Math.min(1, u * 1.4);
   const py = u < 0.5 ? 420 - u * 2 * 140 : 280;
   g.save();
   g.translate(px, py);
   ell(g, 0, 12, 22, 26, '#ffc552');
   seg(g, 6, -4, 14, -46, '#ffc552', 12);
   ell(g, 16, -50, 14, 12, '#ffc552');
   ell(g, 19, -52, 3, 3, INK);
   g.fillStyle = '#e63946'; g.font = 'bold 18px sans-serif'; g.fillText('❤', -18, -32 - ((t * 30) % 24));
   g.restore();
  } else if (spec.id === 'flying_stick_bonk' && target) {
   const sx = 570 + (target.x - 570) * Math.min(1, u * 2);
   const sy = 220 - Math.sin(Math.min(1, u * 2) * Math.PI) * 110;
   g.save();
   g.translate(sx, sy);
   g.rotate(u * 26);
   seg(g, -18, 0, 18, 0, CREAM, 5);
   g.restore();
   if (u > 0.45 && u < 0.8) {
    g.textAlign = 'center';
    g.fillStyle = '#ffd659';
    g.font = '900 22px sans-serif';
    g.fillText('BOINK!', target.x, target.y - 112);
   }
  } else if (spec.kind === 'prop') {
   const px = 80 + u * 740;
   const py = 300 - Math.abs(Math.sin(u * Math.PI * 4)) * 180;
   g.save();
   g.translate(px, py);
   g.rotate(u * 12);
   ell(g, 0, 0, 16, 14, spec.propColor);
   if (spec.propShape === 'duck') ell(g, 14, -4, 8, 5, '#ff852a');
   else if (spec.propShape === 'pizza') poly(g, [-16, 12, 0, -18, 16, 12], '#f5ba40', 3, INK);
   g.restore();
  } else if (spec.kind === 'visitor') {
   const vx = -40 + u * 980;
   const vy = 365 - Math.abs(Math.sin(u * 18)) * 16;
   g.save();
   g.translate(vx, vy);
   ell(g, 0, -16, 22, 15, spec.actorColor);
   ell(g, 18, -26, 12, 12, spec.actorColor);
   ell(g, 21, -28, 3, 3, INK);
   g.restore();
  } else if (spec.kind === 'fx') {
   g.save();
   g.globalAlpha = 0.55 * bell;
   for (let k = 0; k < 14; k++) {
    const x = ((k * 73 + t * 90) % 860) + 20;
    const y = 370 - ((u * 260 + k * 29) % 300);
    ell(g, x, y, 7, 7, spec.fxColor);
   }
   g.restore();
  }

  // Target-attached miniature cartoon effects (Zzz, beer mug, cable loop)
  if (target && spec.id === 'drummer_falls_asleep' && u < 0.8) {
   g.fillStyle = CREAM;
   g.font = 'bold 20px sans-serif';
   g.fillText('Zzz', target.x + 36, target.y - 95 - (u * 30) % 25);
  }
  if (target && spec.id === 'bassist_drinks_beer') {
   g.fillStyle = '#f5ba40';
   g.fillRect(target.x - 24, target.y - 68 * bell, 14, 20);
   g.fillStyle = CREAM;
   g.fillRect(target.x - 25, target.y - 72 * bell, 16, 6);
  }
  if (target && spec.id === 'cable_tangle') {
   seg(g, target.x - 42, target.y + 72, target.x + 42, target.y + 84, INK, 6);
   seg(g, target.x + 36, target.y + 62, target.x - 36, target.y + 88, INK, 5);
  }
  g.restore();
 }

 window.GLS_EVENTS = {
  EVENTS,
  BY_ID,
  reset: resetEvents,
  update: triggerEvent,
  applyCharOverride: applyCharEventOverride,
  drawOverlay: drawEventOverlay,
  current: () => activeEvent
 };
})();
