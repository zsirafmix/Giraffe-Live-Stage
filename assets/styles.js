(() => {
 const STYLES = {
  heavy_metal: {
   label: 'Heavy Metal',
   bgTop: '#161124', bgBot: '#611d3a', fx: 'sparks', motionScale: 1.25,
   lineup: ['lead_vocals', 'lead_guitar', 'rhythm_guitar', 'bass', 'drums'],
   outfits: ['leather'], hair: ['long', 'straight'], hats: ['none'], glasses: ['none', 'shades'],
   studs: true, shirts: ['#1d1c26', '#2b2233', '#3b1c26'], pants: '#14131c'
  },
  thrash_metal: {
   label: 'Thrash Metal',
   bgTop: '#18141c', bgBot: '#7a231c', fx: 'strobe', motionScale: 1.4,
   lineup: ['guitar_vocals', 'lead_guitar', 'bass', 'drums'],
   outfits: ['tshirt', 'denim'], hair: ['long', 'spiky'], hats: ['none'], glasses: ['none'],
   shirts: ['#16161d', '#22222b'], pants: '#274472'
  },
  black_metal: {
   label: 'Black Metal',
   bgTop: '#0b0e18', bgBot: '#212b3f', fx: 'fog', motionScale: 1.15,
   lineup: ['lead_vocals', 'lead_guitar', 'rhythm_guitar', 'bass', 'drums'],
   outfits: ['leather'], hair: ['long', 'straight'], hats: ['none'], glasses: ['none'],
   corpsePaint: true, studs: true, shirts: ['#111118'], pants: '#101016'
  },
  hard_rock: {
   label: 'Hard Rock',
   bgTop: '#1c1738', bgBot: '#863765', fx: 'spots', motionScale: 1.15,
   lineup: ['lead_vocals', 'lead_guitar', 'rhythm_guitar', 'bass', 'drums'],
   outfits: ['leather', 'denim'], hair: ['long', 'curly', 'short'], hats: ['none', 'tophat', 'bandana'], glasses: ['shades', 'none'],
   shirts: ['#22222e', '#992b3a', '#352a40'], pants: '#1a1a26'
  },
  punk: {
   label: 'Punk',
   bgTop: '#1f1224', bgBot: '#94214b', fx: 'strobe', motionScale: 1.45,
   lineup: ['guitar_vocals', 'lead_guitar', 'bass', 'drums'],
   outfits: ['leather', 'tshirt'], hair: ['mohawk', 'spiky'], hairColors: ['#ee4d62', '#47d3bb', '#f5ba40', '#a088ff', '#52b788'],
   hats: ['none'], glasses: ['none', 'shades'], torn: true, boots: 'highboots', shirts: ['#201f28', '#d90429', '#161123'], pants: '#1a1a24'
  },
  grunge: {
   label: 'Grunge',
   bgTop: '#1b1d21', bgBot: '#574e3d', fx: 'warm', motionScale: 0.95,
   lineup: ['guitar_vocals', 'bass', 'drums'],
   outfits: ['plaid'], hair: ['long', 'curly'], hats: ['none', 'beanie'], glasses: ['none'],
   torn: true, shirts: ['#9e2a2b', '#2b580c', '#3d5a80', '#b5651d'], pants: '#2c4c7e'
  },
  rock_and_roll: {
   label: 'Rock and Roll',
   bgTop: '#241528', bgBot: '#8c3b32', fx: 'retro', motionScale: 1.1,
   lineup: ['guitar_vocals', 'lead_guitar', 'upright_bass', 'drums'],
   outfits: ['suit', 'leather'], hair: ['slick'], hats: ['none'], glasses: ['none', 'shades'],
   shirts: ['#2b2d42', '#8d0801', '#1b1b24'], pants: '#1d1f2b'
  },
  blues: {
   label: 'Blues',
   bgTop: '#12182b', bgBot: '#29487d', fx: 'warm', motionScale: 0.78,
   lineup: ['guitar_vocals', 'harmonica', 'bass', 'drums'],
   outfits: ['suit'], hair: ['short', 'bald'], hats: ['hat'], glasses: ['shades'],
   shirts: ['#1d263b', '#2c3553'], pants: '#181e30'
  },
  jazz: {
   label: 'Jazz',
   bgTop: '#131626', bgBot: '#5c4228', fx: 'warm', motionScale: 0.75,
   lineup: ['sax', 'trumpet', 'piano', 'upright_bass', 'drums'],
   outfits: ['suit', 'vest'], hair: ['short', 'bob', 'bald'], hats: ['hat', 'none'], glasses: ['none', 'round'],
   shirts: ['#22283d', '#3b2c35', '#1b1f2e'], pants: '#181a24'
  },
  country: {
   label: 'Country',
   bgTop: '#2b1b12', bgBot: '#9e5c26', fx: 'warm', motionScale: 0.9,
   lineup: ['guitar_vocals', 'banjo', 'violin', 'upright_bass', 'drums'],
   outfits: ['denim', 'plaid', 'vest'], hair: ['short', 'long', 'straight'], hats: ['cowboy'], glasses: ['none'],
   boots: 'highboots', shirts: ['#c97b3e', '#9e2a2b', '#457b9d'], pants: '#2c4c7e'
  },
  reggae: {
   label: 'Reggae',
   bgTop: '#122618', bgBot: '#2e6f36', fx: 'rasta', motionScale: 0.72,
   lineup: ['lead_vocals', 'rhythm_guitar', 'keyboards', 'bass', 'drums'],
   outfits: ['tshirt', 'vest'], hair: ['dreads'], hats: ['beanie', 'none'], glasses: ['none', 'shades'],
   shirts: ['#2a9d4f', '#f5ba40', '#d62828'], pants: '#1c2b21'
  },
  pop: {
   label: 'Pop',
   bgTop: '#1f1638', bgBot: '#a13874', fx: 'confetti', motionScale: 1.1,
   lineup: ['lead_vocals', 'dancer', 'backing_vocals', 'keyboards', 'bass', 'drums'],
   outfits: ['tshirt', 'hoodie', 'leather'], hair: ['short', 'long', 'bob', 'curly'], hats: ['none', 'cap'], glasses: ['none', 'shades'],
   shirts: ['#fa80b3', '#47d3bb', '#a088ff', '#f5ba40'], pants: '#232638'
  },
  disco: {
   label: 'Disco',
   bgTop: '#1d123b', bgBot: '#76268c', fx: 'discoBall', motionScale: 1.15,
   lineup: ['lead_vocals', 'dancer', 'keyboards', 'bass', 'drums'],
   outfits: ['suit', 'vest'], hair: ['afro', 'long', 'curly'], hats: ['none'], glasses: ['shades', 'round'],
   glitter: true, flared: true, shirts: ['#ffd659', '#fa80b3', '#4cc9f0', '#c77dff'], pants: '#fff5d8'
  },
  hiphop: {
   label: 'Rap / Hip-Hop',
   bgTop: '#141622', bgBot: '#47285c', fx: 'strobe', motionScale: 1.05,
   lineup: ['mc', 'dj'],
   outfits: ['hoodie'], hair: ['short', 'dreads', 'bald'], hats: ['cap'], glasses: ['shades', 'none'],
   shirts: ['#e63946', '#f5ba40', '#2b2d42', '#47d3bb'], pants: '#202433'
  },
  techno: {
   label: 'Techno',
   bgTop: '#08101c', bgBot: '#0c7379', fx: 'lasers', motionScale: 1.2,
   lineup: ['dj', 'synth'],
   singleChance: 0.45,
   outfits: ['leather', 'tshirt'], hair: ['short', 'bald', 'spiky'], hats: ['none'], glasses: ['visor', 'shades'],
   shirts: ['#161822', '#262b3b'], pants: '#12131c'
  },
  trance: {
   label: 'Trance',
   bgTop: '#0b1026', bgBot: '#29489e', fx: 'lasers', motionScale: 1.15,
   lineup: ['dj', 'synth', 'keytar'],
   outfits: ['vest', 'hoodie'], hair: ['spiky', 'short', 'long'], hats: ['none'], glasses: ['visor'],
   shirts: ['#47d3bb', '#a088ff', '#4cc9f0'], pants: '#192238'
  },
  dnb: {
   label: 'Drum and Bass',
   bgTop: '#101522', bgBot: '#246b5c', fx: 'lasers', motionScale: 1.4,
   lineup: ['dj', 'mc', 'percussion'],
   outfits: ['hoodie', 'tshirt'], hair: ['short', 'spiky', 'dreads'], hats: ['cap', 'none'], glasses: ['visor', 'none'],
   shirts: ['#47d3bb', '#fa604e', '#222638'], pants: '#181c28'
  },
  synthpop: {
   label: 'Synthpop',
   bgTop: '#1a0e36', bgBot: '#992677', fx: 'synthGrid', motionScale: 1.0,
   lineup: ['lead_vocals', 'synth', 'keyboards', 'keytar', 'drums'],
   outfits: ['suit', 'leather'], hair: ['spiky', 'bob', 'curly'], hats: ['none'], glasses: ['visor', 'shades'],
   shirts: ['#ff4da6', '#4cc9f0', '#a088ff', '#f5ba40'], pants: '#251c42'
  },
  classical: {
   label: 'Klasszikus zene',
   bgTop: '#1c1518', bgBot: '#6b4929', fx: 'hall', motionScale: 0.55,
   lineup: ['conductor', 'violin', 'viola', 'cello', 'trumpet', 'piano'],
   seated: true, outfits: ['suit'], hair: ['short', 'bob', 'bald'], hats: ['none'], glasses: ['none', 'round'],
   shirts: ['#181822'], pants: '#14141d'
  },
  hungarian_folk: {
   label: 'Magyar népzene',
   bgTop: '#241416', bgBot: '#7d2828', fx: 'folk', motionScale: 0.9,
   lineup: ['violin', 'viola', 'cimbalom', 'upright_bass', 'accordion'],
   outfits: ['folk'], hair: ['short', 'long', 'bob'], hats: ['hat', 'none'], glasses: ['none'],
   boots: 'highboots', shirts: ['#fff5d8'], pants: '#181822'
  },
  mulatos: {
   label: 'Mulatós',
   bgTop: '#291224', bgBot: '#9e3b24', fx: 'confetti', motionScale: 1.05,
   lineup: ['lead_vocals', 'accordion', 'synth', 'drums'],
   outfits: ['suit'], hair: ['short', 'slick', 'bob'], hats: ['none', 'hat'], glasses: ['none'],
   shirts: ['#fa604e', '#f5ba40', '#47d3bb', '#a088ff'], pants: '#1f2333'
  },
  latin: {
   label: 'Latin',
   bgTop: '#2b121b', bgBot: '#b5491d', fx: 'confetti', motionScale: 1.2,
   lineup: ['lead_vocals', 'percussion', 'trumpet', 'acoustic_guitar', 'bass', 'dancer'],
   outfits: ['vest', 'tshirt'], hair: ['curly', 'long', 'short'], hats: ['hat', 'none'], glasses: ['none'],
   shirts: ['#fa604e', '#f5ba40', '#52b788', '#fff5d8'], pants: '#222633'
  },
  ska: {
   label: 'Ska',
   bgTop: '#16171f', bgBot: '#4f5569', fx: 'checker', motionScale: 1.25,
   lineup: ['lead_vocals', 'trumpet', 'trombone', 'sax', 'rhythm_guitar', 'bass', 'drums'],
   outfits: ['checker', 'suit'], hair: ['short', 'bald'], hats: ['hat'], glasses: ['shades'],
   shirts: ['#fff5d8', '#161123'], pants: '#161123'
  },
  acoustic: {
   label: 'Akusztikus',
   bgTop: '#211816', bgBot: '#6e4933', fx: 'warm', motionScale: 0.52,
   lineup: ['guitar_vocals', 'acoustic_guitar', 'cello', 'percussion'],
   seated: true, outfits: ['tshirt', 'vest', 'plaid'], hair: ['short', 'long', 'bob'], hats: ['none', 'beanie'], glasses: ['none', 'round'],
   shirts: ['#c97b3e', '#52b788', '#457b9d', '#e8a87c'], pants: '#2c3d55'
  }
 };

 function classifyText(txt, country) {
  const s = String(txt || '').toLowerCase();
  if (!s) return null;
  if (/black metal|norwegian.*metal|symphonic black/.test(s)) return 'black_metal';
  if (/thrash|speed metal|crossover/.test(s)) return 'thrash_metal';
  if (/heavy metal|power metal|metal|doom metal|death metal/.test(s)) return 'heavy_metal';
  if (/grunge|post-grunge/.test(s)) return 'grunge';
  if (/punk|hardcore|pop punk|emo/.test(s)) return 'punk';
  if (/ska|two.?tone/.test(s)) return 'ska';
  if (/rockabilly|rock and roll|rock & roll|50s|60s/.test(s)) return 'rock_and_roll';
  if (/hard rock|classic rock|arena rock|rock/.test(s)) return 'hard_rock';
  if (/blues|delta|boogie/.test(s)) return 'blues';
  if (/jazz|swing|bebop|bossa|fusion/.test(s)) return 'jazz';
  if (/country|bluegrass|americana/.test(s)) return 'country';
  if (/reggae|dub|dancehall/.test(s)) return 'reggae';
  if (/disco|nu-disco|italo/.test(s)) return 'disco';
  if (/drum.?n.?bass|dnb|jungle/.test(s)) return 'dnb';
  if (/trance|psytrance|eurodance/.test(s)) return 'trance';
  if (/synthpop|synthwave|new wave|80s/.test(s)) return 'synthpop';
  if (/techno|house|electro|edm|minimal|rave/.test(s)) return 'techno';
  if (/hip.?hop|rap|trap/.test(s)) return 'hiphop';
  if (/mulatós|lagzi|lakodalmas|sláger/.test(s)) return 'mulatos';
  if (/népzene|folklor|táncház|folk/.test(s) && (country === 'HU' || /magyar|hungar|nép/.test(s))) return 'hungarian_folk';
  if (/latin|salsa|samba|reggaeton|flamenco/.test(s)) return 'latin';
  if (/classical|klasszikus|symphony|orchestra|opera|baroque|chamber/.test(s)) return 'classical';
  if (/acoustic|unplugged|folk|singer-songwriter/.test(s)) return 'acoustic';
  if (/pop|dance|charts|sláger|top 40/.test(s)) return 'pop';
  return null;
 }

 /**
  * Priority order:
  * 1. Verified band DB entry (country + genres)
  * 2. Track / artist metadata
  * 3. Real-time audio analysis
  * 4. Radio station genre tags & name
  * 5. Smart fallback ('hard_rock')
  */
 function resolveStyle(parsed, matchedArtist, audio, station) {
  let id = null;
  // 1 & 2: Verified band DB + track/artist metadata
  if (matchedArtist) {
   const gText = (matchedArtist.g || []).join(' ');
   id = classifyText(gText, matchedArtist.c);
  }
  if (!id && parsed) {
   id = classifyText((parsed.artist || '') + ' ' + (parsed.title || ''), matchedArtist ? matchedArtist.c : '');
  }
  // 4: Radio station genre classification (checked before pure acoustic fallback when station has clear tag)
  const stId = station ? classifyText((station.t || '') + ' ' + (station.n || ''), 'HU') : null;
  if (!id && stId) id = stId;

  // 3: Real-time audio analysis refinement (when metadata was silent or ambiguous)
  if (!id && audio) {
   if (audio.bpm >= 158 && audio.bass > 0.55) id = 'dnb';
   else if (audio.bpm >= 126 && audio.bass > 0.5 && audio.high > 0.4) id = 'techno';
   else if (audio.fast && audio.intensity > 0.65) id = 'heavy_metal';
   else if (audio.intensity < 0.32 && audio.bpm < 95) id = 'acoustic';
  }
  if (!id) id = 'hard_rock';

  // Even when a rock station plays a quiet ballad / intense thrash, audio can nudge rock substyle if no band genre locked it
  if (!matchedArtist && audio && id === 'hard_rock') {
   if (audio.bpm >= 150 && audio.intensity > 0.72) id = 'thrash_metal';
   else if (audio.intensity < 0.28) id = 'acoustic';
  }

  return { id, spec: STYLES[id] || STYLES.hard_rock };
 }

 function drawStyleStageEffects(g, styleId, style, t, e, detail) {
  const fx = style.fx;
  if (detail === 'low') return;
  g.save();
  if (fx === 'fog') {
   for (let i = 0; i < 6; i++) {
    const x = ((i * 180 + t * 28) % 1040) - 70;
    g.fillStyle = '#c8d6f020';
    g.beginPath();
    g.ellipse(x, 345 + Math.sin(t + i) * 8, 120, 26, 0, 0, Math.PI * 2);
    g.fill();
   }
  } else if (fx === 'discoBall') {
   const cx = 450, cy = 48;
   g.strokeStyle = '#a79ab8';
   g.lineWidth = 3;
   g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, cy); g.stroke();
   g.fillStyle = '#d9e3f0';
   g.beginPath(); g.arc(cx, cy, 24, 0, Math.PI * 2); g.fill();
   for (let k = 0; k < 10; k++) {
    const sx = cx + Math.cos(t * 2.5 + k * 0.63) * 18;
    const sy = cy + Math.sin(k * 0.9) * 14;
    g.fillStyle = k % 2 ? '#ffffffcc' : '#4cc9f0cc';
    g.fillRect(sx - 3, sy - 3, 6, 6);
    g.globalAlpha = 0.12 + e * 0.15;
    g.fillStyle = ['#fa80b3', '#4cc9f0', '#ffd659'][k % 3];
    g.beginPath();
    g.arc(100 + ((k * 97 + t * 80) % 700), 160 + (k % 3) * 70, 8, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
   }
  } else if (fx === 'lasers') {
   for (let i = 0; i < 6; i++) {
    const ox = 90 + i * 144;
    const tx = ox + Math.sin(t * 3.4 + i) * 210;
    g.strokeStyle = i % 2 ? '#47d3bb88' : '#c77dff88';
    g.lineWidth = 2.5 + e * 2;
    g.beginPath(); g.moveTo(ox, 12); g.lineTo(tx, 372); g.stroke();
   }
  } else if (fx === 'synthGrid') {
   g.strokeStyle = '#ff4da644';
   g.lineWidth = 1.5;
   for (let y = 260; y <= 370; y += 22) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(900, y); g.stroke();
   }
   for (let x = -200; x <= 1100; x += 90) {
    g.beginPath(); g.moveTo(450 + (x - 450) * 0.35, 260); g.lineTo(x, 372); g.stroke();
   }
  } else if (fx === 'sparks') {
   for (let i = 0; i < 14; i++) {
    const px = 110 + ((i * 61 + Math.sin(t * 2 + i) * 18) % 680);
    const py = 355 - ((t * 140 + i * 37) % 130);
    g.fillStyle = i % 2 ? '#ffd659cc' : '#ff6b35cc';
    g.beginPath(); g.arc(px, py, 2.5 + e * 2, 0, Math.PI * 2); g.fill();
   }
  } else if (fx === 'strobe') {
   if (e > 0.55) {
    g.fillStyle = style.bgBot;
    g.globalAlpha = (e - 0.55) * 0.32;
    g.fillRect(0, 0, 900, 430);
    g.globalAlpha = 1;
   }
  } else if (fx === 'confetti') {
   const cols = ['#fa80b3', '#47d3bb', '#ffd659', '#a088ff'];
   for (let i = 0; i < 14; i++) {
    const cx = (i * 67 + t * 28) % 900;
    const cy = (i * 43 + t * 65) % 360;
    g.fillStyle = cols[i % cols.length];
    g.globalAlpha = 0.55;
    g.fillRect(cx, cy, 6, 4);
   }
   g.globalAlpha = 1;
  } else if (fx === 'warm') {
   g.globalAlpha = 0.14 + e * 0.10;
   const wg = g.createRadialGradient(450, 260, 40, 450, 260, 380);
   wg.addColorStop(0, '#ffba67');
   wg.addColorStop(1, 'transparent');
   g.fillStyle = wg;
   g.fillRect(0, 0, 900, 430);
   g.globalAlpha = 1;
  } else if (fx === 'checker') {
   for (let i = 0; i < 18; i++) {
    g.fillStyle = i % 2 ? '#fff5d828' : '#16112333';
    g.fillRect(i * 50, 396, 50, 16);
   }
  } else if (fx === 'folk') {
   g.fillStyle = '#d6282877';
   for (let i = 0; i < 9; i++) {
    g.beginPath(); g.arc(50 + i * 100, 404, 6, 0, Math.PI * 2); g.fill();
   }
  } else if (fx === 'rasta') {
   g.fillStyle = '#2a9d4f28'; g.fillRect(0, 396, 300, 16);
   g.fillStyle = '#f5ba4028'; g.fillRect(300, 396, 300, 16);
   g.fillStyle = '#d6282828'; g.fillRect(600, 396, 300, 16);
  }
  g.restore();
 }

 window.GLS_STYLES = {
  STYLES,
  classifyText,
  resolveStyle,
  drawEffects: drawStyleStageEffects
 };
})();
