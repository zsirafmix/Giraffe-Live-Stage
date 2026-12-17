(() => {
 const INK = '#161123';
 const CREAM = '#fff5d8';

 const VENUES = {
  festival: {
   id: 'festival', label: 'Óriási rockfesztivál', styleTags: ['hard_rock', 'heavy_metal', 'thrash_metal', 'pop', 'rock_and_roll'],
   skyTop: '#16112b', skyBot: '#732b5e', floorCol: '#241b30', rimCol: '#fa604e',
   weather: 'sparks', crowdStyle: 'festival', lightMode: 'festival',
   preferredEvents: ['crowd_surf_kick', 'plush_giraffe_gift', 'giant_giraffe', 'power_blackout', 'firefighters_smoke']
  },
  punk_club: {
   id: 'punk_club', label: 'Földalatti punkklub', styleTags: ['punk', 'grunge', 'ska'],
   skyTop: '#140f17', skyBot: '#3d192c', floorCol: '#1b1720', rimCol: '#ee4d62',
   weather: 'dust', crowdStyle: 'punk', lightMode: 'strobe',
   preferredEvents: ['police_interrupt', 'speaker_falls_over', 'runaway_mic_stand', 'fan_steals_mic', 'power_blackout']
  },
  pub: {
   id: 'pub', label: 'Kocsma', styleTags: ['blues', 'rock_and_roll', 'acoustic', 'country'],
   skyTop: '#261812', skyBot: '#593420', floorCol: '#382217', rimCol: '#f5ba40',
   weather: 'none', crowdStyle: 'pub', lightMode: 'warm',
   preferredEvents: ['bassist_drinks_beer', 'pizza_courier', 'cleaning_lady', 'headbanging_grandma']
  },
  castle: {
   id: 'castle', label: 'Középkori vár', styleTags: ['heavy_metal', 'black_metal', 'classical'],
   skyTop: '#0d1021', skyBot: '#2d2740', floorCol: '#2a2835', rimCol: '#ff8059',
   weather: 'embers', crowdStyle: 'knights', lightMode: 'torches',
   preferredEvents: ['time_travel', 'stage_ghost', 'background_dinosaur', 'ufo_abduction']
  },
  saloon: {
   id: 'saloon', label: 'Vadnyugati szalon', styleTags: ['country', 'rock_and_roll', 'blues'],
   skyTop: '#2b180e', skyBot: '#7a411f', floorCol: '#472816', rimCol: '#ffd659',
   weather: 'dust', crowdStyle: 'cowboys', lightMode: 'warm',
   preferredEvents: ['bassist_drinks_beer', 'runaway_drum', 'police_interrupt', 'giant_chicken']
  },
  space_station: {
   id: 'space_station', label: 'Űrállomás', styleTags: ['techno', 'trance', 'synthpop', 'dnb'],
   skyTop: '#050814', skyBot: '#13274a', floorCol: '#1f283d', rimCol: '#4cc9f0',
   weather: 'stars', crowdStyle: 'astronauts', lightMode: 'laser', zeroGravity: true,
   preferredEvents: ['ufo_abduction', 'robot_invasion', 'hyper_jump_offscreen', 'power_blackout']
  },
  moon: {
   id: 'moon', label: 'Holdfelszín', styleTags: ['trance', 'synthpop', 'hard_rock'],
   skyTop: '#04060d', skyBot: '#13192b', floorCol: '#494e5e', rimCol: '#a088ff',
   weather: 'stars', crowdStyle: 'astronauts', lightMode: 'cosmic', lowGravity: true,
   preferredEvents: ['ufo_abduction', 'hyper_jump_offscreen', 'robot_invasion', 'giant_giraffe']
  },
  desert: {
   id: 'desert', label: 'Sivatag', styleTags: ['hard_rock', 'blues', 'reggae'],
   skyTop: '#4a2318', skyBot: '#c97638', floorCol: '#9c5a29', rimCol: '#ffd659',
   weather: 'sandstorm', crowdStyle: 'desert', lightMode: 'sun',
   preferredEvents: ['giant_fan', 'background_dinosaur', 'ufo_abduction', 'bassist_drinks_beer']
  },
  beach: {
   id: 'beach', label: 'Tengerpart', styleTags: ['reggae', 'pop', 'latin', 'ska', 'disco'],
   skyTop: '#243b6b', skyBot: '#e86f52', floorCol: '#c4965a', rimCol: '#47d3bb',
   weather: 'sunrays', crowdStyle: 'surfers', lightMode: 'sunset',
   preferredEvents: ['beachball_bounce', 'inflatable_flamingo', 'plush_giraffe_gift', 'giant_fan']
  },
  ship: {
   id: 'ship', label: 'Hajó', styleTags: ['reggae', 'folk', 'hungarian_folk', 'rock_and_roll'],
   skyTop: '#102240', skyBot: '#295d85', floorCol: '#593722', rimCol: '#47d3bb',
   weather: 'spray', crowdStyle: 'sailors', lightMode: 'spot', shipRoll: true,
   preferredEvents: ['runaway_drum', 'banana_slip_recover', 'plush_giraffe_gift', 'ufo_abduction']
  },
  jungle: {
   id: 'jungle', label: 'Dzsungel', styleTags: ['latin', 'reggae', 'dnb'],
   skyTop: '#0d2618', skyBot: '#215931', floorCol: '#1b3d22', rimCol: '#52b788',
   weather: 'fireflies', crowdStyle: 'jungle', lightMode: 'warm',
   preferredEvents: ['background_dinosaur', 'giant_giraffe', 'monkey_cymbals', 'giraffe_carries_guitarist']
  },
  snow_peak: {
   id: 'snow_peak', label: 'Havas hegycsúcs', styleTags: ['black_metal', 'heavy_metal', 'classical'],
   skyTop: '#162845', skyBot: '#6a8cb5', floorCol: '#dce6f2', rimCol: '#4cc9f0',
   weather: 'snow', crowdStyle: 'skiers', lightMode: 'cold',
   preferredEvents: ['giant_fan', 'penguin_sliding_stage', 'headbanging_grandma', 'firefighters_smoke']
  },
  garage: {
   id: 'garage', label: 'Garázs', styleTags: ['grunge', 'punk', 'hard_rock'],
   skyTop: '#1e2129', skyBot: '#393e4c', floorCol: '#2b2f3a', rimCol: '#f5ba40',
   weather: 'none', crowdStyle: 'garage', lightMode: 'bulb',
   preferredEvents: ['cable_tangle', 'speaker_falls_over', 'police_interrupt', 'pizza_courier', 'cleaning_lady']
  },
  rooftop: {
   id: 'rooftop', label: 'Panelház teteje', styleTags: ['hiphop', 'punk', 'pop', 'synthpop'],
   skyTop: '#1b1d36', skyBot: '#733e59', floorCol: '#383a45', rimCol: '#fa604e',
   weather: 'wind', crowdStyle: 'rooftop', lightMode: 'city',
   preferredEvents: ['police_interrupt', 'giant_fan', 'cleaning_lady', 'ufo_abduction', 'pizza_courier']
  },
  village_fair: {
   id: 'village_fair', label: 'Falunap', styleTags: ['mulatos', 'hungarian_folk', 'country', 'pop'],
   skyTop: '#244b7a', skyBot: '#7bb5d9', floorCol: '#426b36', rimCol: '#f5ba40',
   weather: 'confetti', crowdStyle: 'village', lightMode: 'dayfest',
   preferredEvents: ['giant_chicken', 'bassist_drinks_beer', 'headbanging_grandma', 'runaway_drum', 'pizza_courier']
  },
  circus: {
   id: 'circus', label: 'Bolondos cirkusz', styleTags: ['ska', 'pop', 'disco', 'mulatos'],
   skyTop: '#3b1021', skyBot: '#8f1d38', floorCol: '#c48f45', rimCol: '#ffd659',
   weather: 'confetti', crowdStyle: 'circus', lightMode: 'circus',
   preferredEvents: ['giant_chicken', 'plush_giraffe_gift', 'runaway_drum', 'headbanging_grandma', 'giant_giraffe']
  },
  volcano: {
   id: 'volcano', label: 'Vulkán', styleTags: ['heavy_metal', 'thrash_metal', 'black_metal'],
   skyTop: '#1a0a0c', skyBot: '#7d1c12', floorCol: '#241416', rimCol: '#ff6b35',
   weather: 'ash', crowdStyle: 'metal', lightMode: 'lava',
   preferredEvents: ['firefighters_smoke', 'background_dinosaur', 'power_blackout', 'hyper_jump_offscreen']
  },
  train: {
   id: 'train', label: 'Vonat', styleTags: ['rock_and_roll', 'country', 'punk', 'dnb'],
   skyTop: '#182b47', skyBot: '#b55f42', floorCol: '#363b47', rimCol: '#ffd659',
   weather: 'speedlines', crowdStyle: 'train', lightMode: 'moving', trainShake: true,
   preferredEvents: ['runaway_drum', 'giant_fan', 'police_interrupt', 'wraparound_walk']
  },
  opera: {
   id: 'opera', label: 'Operaház', styleTags: ['classical', 'jazz', 'acoustic'],
   skyTop: '#240c16', skyBot: '#61192d', floorCol: '#421622', rimCol: '#ffd659',
   weather: 'none', crowdStyle: 'opera', lightMode: 'chandelier',
   preferredEvents: ['stage_ghost', 'time_travel', 'headbanging_grandma', 'cleaning_lady', 'plush_giraffe_gift']
  },
  underwater: {
   id: 'underwater', label: 'Víz alatti világ', styleTags: ['trance', 'reggae', 'disco', 'techno'],
   skyTop: '#06263d', skyBot: '#136b7d', floorCol: '#17525e', rimCol: '#47d3bb',
   weather: 'bubbles', crowdStyle: 'divers', lightMode: 'caustics', underwater: true,
   preferredEvents: ['ufo_abduction', 'plush_giraffe_gift', 'giant_giraffe', 'stage_ghost']
  }
 };

 const VENUE_LIST = Object.values(VENUES);

 function pickVenueForSong(styleId, songSeed, settingVal) {
  if (settingVal && settingVal !== 'auto' && VENUES[settingVal]) return VENUES[settingVal];
  const matches = VENUE_LIST.filter(v => v.styleTags.includes(styleId));
  const pool = matches.length ? matches : VENUE_LIST;
  let h = 0;
  const s = String(songSeed || styleId || 'festival');
  for (let i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
 }

 function ell(g, x, y, rx, ry, col) {
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
  g.fill();
 }

 function drawVenueBackdrop(g, venue, t, e, detail, styleSpec) {
  const v = venue || VENUES.festival;
  // 1. Sky / Room gradient
  const bg = g.createLinearGradient(0, 0, 0, 360);
  bg.addColorStop(0, v.skyTop);
  bg.addColorStop(1, v.skyBot);
  g.fillStyle = bg;
  g.fillRect(0, 0, 900, 430);

  // 2. Venue-specific scenery (skipped heavy details only on low projector mode)
  g.save();
  if (v.shipRoll) {
   g.translate(450, 360);
   g.rotate(Math.sin(t * 1.4) * 0.025);
   g.translate(-450, -360);
  } else if (v.trainShake) {
   g.translate(0, Math.sin(t * 22) * 2.2);
  }

  if (v.id === 'festival') {
   // Far stadium trusses & huge glowing banner
   g.fillStyle = '#120d22';
   g.fillRect(40, 20, 28, 340);
   g.fillRect(832, 20, 28, 340);
   g.fillRect(40, 20, 820, 24);
   g.fillStyle = '#201738';
   g.fillRect(240, 64, 420, 96);
   g.strokeStyle = '#ff8059';
   g.lineWidth = 3;
   g.strokeRect(240, 64, 420, 96);
   g.fillStyle = CREAM;
   g.textAlign = 'center';
   g.font = '900 24px sans-serif';
   g.fillText('GIRAFFE LIVE STAGE', 450, 118);
   // Distant thousands of tiny festival crowd dots in background
   g.fillStyle = '#0e0a1a';
   for (let k = 0; k < 46; k++) ell(g, k * 20, 338 + Math.sin(k * 7 + t * 5) * 3, 12, 14, '#0e0a1a');
  } else if (v.id === 'punk_club') {
   // Brick cellar wall + graffiti tags
   g.strokeStyle = '#261320';
   g.lineWidth = 2;
   for (let y = 40; y < 340; y += 28) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(900, y); g.stroke();
   }
   g.save();
   g.font = '900 32px sans-serif';
   g.fillStyle = '#ee4d6288';
   g.translate(150, 150); g.rotate(-0.18); g.fillText('PUNK!', 0, 0);
   g.restore();
   g.save();
   g.font = '900 28px sans-serif';
   g.fillStyle = '#47d3bb88';
   g.translate(650, 130); g.rotate(0.14); g.fillText('NO RULES', 0, 0);
   g.restore();
  } else if (v.id === 'pub') {
   // Wood bar counter, neon sign, pool table & bartender
   g.fillStyle = '#4f2c18';
   g.fillRect(40, 180, 220, 160);
   g.fillStyle = '#ffd659';
   g.fillRect(105, 164, 10, 22);
   g.fillRect(130, 164, 10, 22);
   // Pool table right
   g.fillStyle = '#1e6e42';
   g.fillRect(670, 270, 190, 48);
   g.strokeStyle = '#4f2c18'; g.lineWidth = 8; g.strokeRect(670, 270, 190, 48);
   // Bartender bobbing behind bar
   ell(g, 150, 152 + Math.sin(t * 3) * 3, 18, 20, '#ffba82');
   g.fillStyle = CREAM; g.fillRect(132, 172, 36, 40);
  } else if (v.id === 'castle') {
   // Battlements & flickering torches
   g.fillStyle = '#1c1b29';
   for (let x = 0; x < 900; x += 70) g.fillRect(x, 20, 44, 52);
   for (const tx of [120, 780]) {
    g.fillStyle = '#4f2c18'; g.fillRect(tx - 5, 130, 10, 70);
    const fl = 14 + Math.sin(t * 14 + tx) * 4 + e * 8;
    ell(g, tx, 122, 12, fl, '#ff6b35');
    ell(g, tx, 126, 6, fl * 0.6, '#ffd659');
   }
  } else if (v.id === 'saloon') {
   g.fillStyle = '#633519';
   g.fillRect(0, 60, 900, 14);
   // Wanted Oli poster
   g.fillStyle = CREAM; g.fillRect(720, 96, 86, 108);
   g.fillStyle = INK; g.font = '900 13px sans-serif'; g.textAlign = 'center';
   g.fillText('WANTED', 763, 118); g.fillText('OLI', 763, 142);
   ell(g, 763, 170, 18, 18, '#ffba82');
  } else if (v.id === 'space_station') {
   // Panoramic viewport with Earth + stars
   ell(g, 450, 150, 340, 135, '#071226');
   g.strokeStyle = '#384666'; g.lineWidth = 10; g.stroke();
   ell(g, 610, 140, 74, 74, '#277da1');
   ell(g, 595, 128, 28, 22, '#52b788');
   ell(g, 634, 154, 24, 16, '#52b788');
  } else if (v.id === 'moon') {
   ell(g, 720, 95, 58, 58, '#2b82b8');
   ell(g, 708, 86, 20, 15, '#6ec468');
   // Craters
   for (const cx of [140, 360, 660, 810]) ell(g, cx, 355, 55, 14, '#323745');
  } else if (v.id === 'desert') {
   ell(g, 450, 175, 68, 68, '#ffd659');
   g.fillStyle = '#b5672c';
   g.beginPath(); g.moveTo(0, 350); g.quadraticCurveTo(220, 220, 450, 330); g.quadraticCurveTo(700, 230, 900, 340); g.lineTo(900, 360); g.lineTo(0, 360); g.fill();
   // Cactus + walking camel silhouette
   g.fillStyle = '#2d6a4f';
   g.fillRect(88, 210, 18, 120); g.fillRect(68, 238, 24, 14); g.fillRect(106, 228, 24, 14);
   const cx = ((t * 32) % 980) - 40;
   ell(g, cx, 292, 24, 13, '#6e3d19'); ell(g, cx + 22, 276, 10, 8, '#6e3d19');
  } else if (v.id === 'beach') {
   ell(g, 450, 220, 74, 74, '#ff884d');
   g.fillStyle = '#1d6f8a'; g.fillRect(0, 230, 900, 118);
   // Surfer riding wave
   const sx = ((t * 95) % 960) - 30;
   const sy = 258 + Math.sin(t * 4) * 8;
   ell(g, sx, sy + 12, 26, 5, '#ffd659');
   ell(g, sx, sy - 4, 8, 12, INK);
   // Palm silhouettes
   g.fillStyle = '#14261c';
   g.fillRect(46, 80, 16, 270);
   ell(g, 54, 80, 62, 16, '#1f4d2e');
  } else if (v.id === 'ship') {
   g.fillStyle = '#0e3e5c'; g.fillRect(0, 245, 900, 110);
   // Mast & billowing sail
   g.fillStyle = '#472a18'; g.fillRect(442, 12, 16, 330);
   g.fillStyle = CREAM;
   g.beginPath(); g.moveTo(220, 44); g.quadraticCurveTo(450, 24, 680, 44); g.quadraticCurveTo(640, 195, 670, 215); g.quadraticCurveTo(450, 195, 230, 215); g.closePath(); g.fill();
  } else if (v.id === 'jungle') {
   // Hanging vines + swinging monkey
   g.strokeStyle = '#3b8c47'; g.lineWidth = 6;
   for (let vx = 110; vx <= 800; vx += 170) {
    g.beginPath(); g.moveTo(vx, 0); g.quadraticCurveTo(vx + Math.sin(t * 2 + vx) * 18, 110, vx + 8, 195); g.stroke();
   }
   const mx = 450 + Math.sin(t * 2.2) * 210, my = 120 + Math.cos(t * 4.4) * 24;
   ell(g, mx, my, 15, 17, '#7a4424'); ell(g, mx, my - 16, 12, 11, '#b57042');
  } else if (v.id === 'snow_peak') {
   g.fillStyle = '#324a6e';
   g.beginPath(); g.moveTo(0, 350); g.lineTo(180, 90); g.lineTo(380, 350); g.lineTo(610, 60); g.lineTo(900, 350); g.fill();
   g.fillStyle = '#eef5ff';
   g.beginPath(); g.moveTo(180, 90); g.lineTo(125, 170); g.lineTo(235, 170); g.closePath(); g.fill();
   g.beginPath(); g.moveTo(610, 60); g.lineTo(540, 160); g.lineTo(680, 160); g.closePath(); g.fill();
   // Skier zooming across slope
   const sx = ((t * 140) % 980) - 40;
   ell(g, sx, 255 + Math.sin(t * 5) * 6, 10, 16, '#ee4d62');
   g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(sx - 18, 272); g.lineTo(sx + 20, 276); g.stroke();
  } else if (v.id === 'garage') {
   // Acoustic egg cartons & hanging bare bulb
   g.fillStyle = '#303645'; g.fillRect(60, 50, 780, 240);
   g.fillStyle = '#20242e';
   for (let x = 80; x < 820; x += 26) for (let y = 70; y < 220; y += 26) g.fillRect(x, y, 18, 18);
   g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(450, 0); g.lineTo(450, 60); g.stroke();
   ell(g, 450, 68, 14, 14, '#ffe885');
  } else if (v.id === 'rooftop') {
   // Neighboring concrete panel buildings + angry shaking neighbors in windows
   for (let bx = 20; bx < 880; bx += 160) {
    g.fillStyle = '#242736'; g.fillRect(bx, 110, 128, 240);
    g.fillStyle = '#ffd659'; g.fillRect(bx + 26, 145, 30, 30);
    // Neighbor waving broom angrily
    ell(g, bx + 41, 160 + Math.sin(t * 12 + bx) * 4, 8, 8, '#ffba82');
    g.strokeStyle = '#ff6b35'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx + 48, 162); g.lineTo(bx + 62 + Math.sin(t * 14) * 8, 136); g.stroke();
   }
  } else if (v.id === 'village_fair') {
   // Beer tent, tractor silhouette, bunting flags
   g.fillStyle = '#b51e28'; g.fillRect(50, 180, 200, 150);
   g.fillStyle = CREAM; g.fillRect(50, 180, 200, 30);
   g.fillStyle = INK; g.font = '900 15px sans-serif'; g.textAlign = 'center'; g.fillText('BÜFÉ · SÖR', 150, 200);
   // Tractor right
   g.fillStyle = '#2a9d4f'; g.fillRect(700, 245, 110, 56);
   ell(g, 728, 305, 28, 28, INK); ell(g, 795, 315, 18, 18, INK);
   for (let x = 20; x < 900; x += 48) {
    g.fillStyle = ['#fa604e', '#ffd659', '#47d3bb'][Math.floor(x / 48) % 3];
    g.beginPath(); g.moveTo(x, 12); g.lineTo(x + 24, 42); g.lineTo(x + 48, 12); g.fill();
   }
  } else if (v.id === 'circus') {
   // Red & cream striped circus tent
   for (let x = 0; x < 900; x += 90) {
    g.fillStyle = (Math.floor(x / 90) % 2 === 0) ? '#b51e28' : CREAM;
    g.beginPath(); g.moveTo(450, 0); g.lineTo(x, 348); g.lineTo(x + 90, 348); g.closePath(); g.fill();
   }
   g.fillStyle = '#18102099'; g.fillRect(0, 0, 900, 350);
   // Swinging trapeze acrobat
   const ax = 450 + Math.sin(t * 2.5) * 190, ay = 86 + Math.cos(t * 5) * 20;
   g.strokeStyle = CREAM; g.lineWidth = 3; g.beginPath(); g.moveTo(450, 0); g.lineTo(ax, ay); g.stroke();
   ell(g, ax, ay + 12, 11, 14, '#ffd659');
  } else if (v.id === 'volcano') {
   g.fillStyle = '#1b0d12';
   g.beginPath(); g.moveTo(160, 350); g.lineTo(350, 80); g.lineTo(550, 80); g.lineTo(740, 350); g.fill();
   // Glowing magma & eruption plume
   ell(g, 450, 84, 96, 22 + e * 10, '#ff6b35');
   ell(g, 450, 82, 54, 12 + e * 6, '#ffd659');
  } else if (v.id === 'train') {
   // Zooming landscape trees & poles passing behind open stage flatbed
   g.fillStyle = '#244d38'; g.fillRect(0, 260, 900, 90);
   for (let k = 0; k < 7; k++) {
    const px = 900 - ((t * 480 + k * 150) % 960);
    g.fillStyle = '#161123'; g.fillRect(px, 140, 14, 190);
    ell(g, px + 7, 130, 36, 40, '#1e422f');
   }
  } else if (v.id === 'opera') {
   // Velvet curtains + golden boxes + chandelier
   g.fillStyle = '#8f1126';
   g.fillRect(0, 0, 115, 355); g.fillRect(785, 0, 115, 355);
   ell(g, 450, 44, 120, 28, '#ffd659');
   for (const bx of [160, 660]) {
    g.fillStyle = '#a87d28'; g.fillRect(bx, 120, 80, 54);
   }
  } else if (v.id === 'underwater') {
   // Sun caustics & swimming fish + divers
   for (let i = 0; i < 4; i++) {
    g.fillStyle = '#47d3bb22';
    g.beginPath(); g.moveTo(150 + i * 200, 0); g.lineTo(90 + i * 200, 360); g.lineTo(240 + i * 200, 360); g.fill();
   }
   for (let f = 0; f < 5; f++) {
    const fx = ((t * (42 + f * 12) + f * 190) % 960) - 30;
    const fy = 95 + f * 38 + Math.sin(t * 3 + f) * 10;
    ell(g, fx, fy, 15, 8, ['#ff8059', '#ffd659', '#a088ff'][f % 3]);
   }
  }

  // 3. Stage Floor & Rim
  g.fillStyle = v.floorCol;
  g.fillRect(0, 347, 900, 83);
  g.fillStyle = v.rimCol;
  g.fillRect(0, 370, 900, 5);

  // 4. Weather particles (snow, ash, sandstorm, bubbles, sparks, fireflies, speedlines)
  if (detail !== 'low' && v.weather !== 'none') {
   const count = detail === 'medium' ? 14 : 26;
   for (let i = 0; i < count; i++) {
    if (v.weather === 'snow') {
     const sx = (i * 89 + Math.sin(t * 1.5 + i) * 30 + t * 22) % 900;
     const sy = (i * 47 + t * (55 + (i % 4) * 15)) % 390;
     ell(g, sx, sy, 3.5, 3.5, '#ffffffcc');
    } else if (v.weather === 'sandstorm') {
     const sx = (i * 93 + t * 340) % 900;
     const sy = (i * 37 + Math.sin(t * 4 + i) * 18) % 380;
     g.fillStyle = '#f5ba4066'; g.fillRect(sx, sy, 28, 3);
    } else if (v.weather === 'ash' || v.weather === 'embers' || v.weather === 'sparks') {
     const sx = (i * 71 + Math.sin(t * 3 + i) * 24) % 900;
     const sy = 370 - ((t * 95 + i * 41) % 360);
     ell(g, sx, sy, 3, 3, v.weather === 'ash' ? '#cfd6e688' : '#ff8059');
    } else if (v.weather === 'bubbles') {
     const sx = (i * 67 + Math.sin(t * 2 + i) * 14) % 900;
     const sy = 370 - ((t * 62 + i * 37) % 360);
     g.strokeStyle = '#d9f4ff88'; g.lineWidth = 2;
     g.beginPath(); g.arc(sx, sy, 4 + (i % 4) * 2, 0, Math.PI * 2); g.stroke();
    } else if (v.weather === 'fireflies') {
     const sx = (i * 83 + Math.sin(t * 1.8 + i) * 40) % 900;
     const sy = 80 + ((i * 31 + Math.cos(t * 1.4 + i) * 35) % 270);
     ell(g, sx, sy, 3.5, 3.5, '#d9ff66bb');
    } else if (v.weather === 'stars') {
     const sx = (i * 113) % 900, sy = (i * 29) % 260;
     if (Math.sin(t * 4 + i) > -0.3) ell(g, sx, sy, 2, 2, '#fff5d8bb');
    } else if (v.weather === 'speedlines') {
     const sx = 900 - ((t * 720 + i * 95) % 950), sy = (i * 33) % 320;
     g.fillStyle = '#ffffff44'; g.fillRect(sx, sy, 44, 2);
    }
   }
  }
  g.restore();
 }

 window.GLS_VENUES = {
  VENUES,
  VENUE_LIST,
  pickVenueForSong,
  drawBackdrop: drawVenueBackdrop
 };
})();
