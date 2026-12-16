(() => {
 const SHIRTS = ['#fa604e', '#f5ba40', '#47d3bb', '#a088ff', '#fa80b3', '#52b788', '#4cc9f0', '#e63946', '#f4a261', '#c77dff'];
 const SKINS = ['#b7714e', '#ffba82', '#fdd1ac', '#854a38', '#e8a87c', '#6d3a2c'];
 const HAIRS = ['#161123', '#6f3022', '#f6af4c', '#ee4d62', '#3a2a1d', '#d9d9d9', '#4cc9f0', '#a088ff'];
 const HAIR_STYLES = ['short', 'long', 'curly', 'straight', 'bald', 'mohawk', 'spiky', 'bob', 'afro', 'dreads', 'slick'];
 const FACIAL_HAIRS = ['none', 'none', 'none', 'beard', 'mustache', 'goatee', 'fullbeard'];
 const GLASSES = ['none', 'none', 'shades', 'round', 'visor'];
 const HATS = ['none', 'none', 'none', 'hat', 'cap', 'bandana', 'beanie', 'tophat', 'cowboy'];
 const OUTFITS = ['tshirt', 'leather', 'denim', 'hoodie', 'suit', 'vest', 'plaid', 'checker', 'folk'];
 const SHOES = ['sneakers', 'boots', 'highboots'];
 const EXPRESSIONS = ['happy', 'intense', 'grin', 'scream', 'wink', 'chill'];
 const GUITAR_SHAPES = ['strat', 'lespaul', 'flyingv', 'sg', 'explorer'];
 const INST_COLORS = ['#cc3d3d', '#f5ba40', '#2b9348', '#3a86ff', '#1b1b24', '#fff5d8', '#9b5de5', '#fb5607'];
 const FEMALE_NAMES = /\b(anna|zsuzsa|magdi|kati|katalin|eszter|nóra|lilla|julia|júlia|erika|ági|agnes|ágnes|vera|rita|dóra|boglárka|fanni|amy|tarja|floor|simone|meg|taylor|billie|dua|madonna|lady|sharon|stevie|joan|debbie|alanis|beyonc|rihanna|adele|pink|chrissie|ann|nancy|lita|pat|doro|alissa|cristina|angela)\b/i;

 function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
   h ^= str.charCodeAt(i);
   h = Math.imul(h, 16777619);
  }
  return h >>> 0;
 }

 function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
   a |= 0;
   a = (a + 0x6d2b79f5) | 0;
   let t = Math.imul(a ^ (a >>> 15), 1 | a);
   t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
   return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
 }

 function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
 }

 function generateCharacter(seedInput, memberInfo, index, total, forceLongHair, styleSpec) {
  const rng = mulberry32(hashStr(String(seedInput || ('m' + index))));
  const role = memberInfo.primaryRole || 'lead_guitar';
  const st = styleSpec || {};
  const mName = memberInfo.name || `Zenész ${index + 1}`;
  const isFemale = FEMALE_NAMES.test(mName) || role === 'dancer' ? rng() > 0.25 : rng() > 0.68;

  let hairStyle = forceLongHair ? (rng() > 0.5 ? 'long' : 'straight') : pick(rng, st.hair || HAIR_STYLES);
  if (isFemale && hairStyle === 'bald') hairStyle = 'long';
  if (st.hair && !forceLongHair) hairStyle = pick(rng, st.hair);

  const hairColor = st.hairColors ? pick(rng, st.hairColors) : pick(rng, HAIRS);
  const outfit = st.outfits ? pick(rng, st.outfits) : pick(rng, OUTFITS);
  const shirtColor = st.shirts ? pick(rng, st.shirts) : pick(rng, SHIRTS);
  const pantsColor = st.pants || (outfit === 'denim' ? '#2c4c7e' : outfit === 'suit' ? '#202230' : '#161123');
  const hat = st.hats ? pick(rng, st.hats) : (hairStyle === 'mohawk' || hairStyle === 'afro' ? 'none' : pick(rng, HATS));
  const glasses = st.glasses ? pick(rng, st.glasses) : pick(rng, GLASSES);
  const facialHair = isFemale || st.corpsePaint ? 'none' : pick(rng, FACIAL_HAIRS);

  return {
   id: index,
   name: mName,
   gender: isFemale ? 'f' : 'm',
   role,
   activeRole: role,
   roles: memberInfo.roles || [role],
   altRoles: memberInfo.altRoles || [],
   height: (isFemale ? 0.86 : 0.91) + rng() * 0.21,
   width: (isFemale ? 0.84 : 0.92) + rng() * 0.2,
   skin: st.corpsePaint ? '#f2f4fa' : pick(rng, SKINS),
   corpsePaint: Boolean(st.corpsePaint),
   studs: Boolean(st.studs),
   torn: Boolean(st.torn),
   glitter: Boolean(st.glitter),
   flared: Boolean(st.flared),
   seated: Boolean(st.seated || role === 'piano' || role === 'drums' || role === 'cimbalom'),
   hairColor,
   hairStyle,
   facialHair,
   glasses,
   hat,
   outfit,
   shirtColor,
   pantsColor,
   tattoo: !st.corpsePaint && rng() > 0.55,
   shoes: st.boots || pick(rng, SHOES),
   expression: pick(rng, EXPRESSIONS),
   instrumentShape: pick(rng, GUITAR_SHAPES),
   instrumentColor: pick(rng, INST_COLORS),
   x: 450,
   y: 250,
   vx: 0,
   vy: 0,
   slotX: 450,
   slotY: 250,
   hairAngle: 0,
   hairVel: 0,
   move: null,
   lastMoveEnd: 0,
   moveCooldowns: Object.create(null),
   swapRoleTimer: 0,
   eventState: null
  };
 }

 function layoutSlots(count) {
  const n = Math.max(1, Math.min(12, count));
  const backRoles = new Set(['drums', 'percussion', 'keyboards', 'piano', 'synth', 'dj', 'cello', 'trumpet', 'trombone', 'backing_vocals', 'cimbalom']);
  return { n, backRoles };
 }

 function assignSlots(chars) {
  const { backRoles } = layoutSlots(chars.length);
  const front = [], back = [];
  for (const c of chars) {
   if (backRoles.has(c.activeRole)) back.push(c);
   else front.push(c);
  }
  if (!front.length && back.length) front.push(back.shift());
  front.sort((a, b) => {
   const sa = a.activeRole.includes('vocal') || a.activeRole === 'conductor' || a.activeRole === 'mc' ? 0 : 1;
   const sb = b.activeRole.includes('vocal') || b.activeRole === 'conductor' || b.activeRole === 'mc' ? 0 : 1;
   return sa - sb;
  });
  if (front.length >= 3 && (front[0].activeRole.includes('vocal') || front[0].activeRole === 'conductor')) {
   const singer = front.shift();
   front.splice(Math.floor(front.length / 2), 0, singer);
  }

  const placeRow = (row, yBase, minX, maxX) => {
   if (!row.length) return;
   if (row.length === 1) {
    row[0].slotX = 450;
    row[0].slotY = yBase;
    return;
   }
   const span = maxX - minX;
   for (let i = 0; i < row.length; i++) {
    row[i].slotX = minX + (span * i) / (row.length - 1);
    row[i].slotY = yBase;
   }
  };

  placeRow(back, 214, back.length <= 2 ? 320 : 190, back.length <= 2 ? 580 : 710);
  placeRow(front, 256, front.length <= 2 ? 290 : front.length <= 4 ? 164 : 110, front.length <= 2 ? 610 : front.length <= 4 ? 736 : 790);

  for (const c of chars) {
   if (!c._placed) {
    c.x = c.slotX;
    c.y = c.slotY;
    c._placed = true;
   }
  }
 }

 function buildRoster(lineup, randomSeedOffset) {
  const members = (lineup && lineup.members && lineup.members.length)
   ? lineup.members.slice(0, 12)
   : [
      { name: 'Gitáros', primaryRole: 'lead_guitar', roles: ['lead_guitar'], altRoles: [] },
      { name: 'Énekes', primaryRole: 'lead_vocals', roles: ['lead_vocals'], altRoles: [] },
      { name: 'Dobos', primaryRole: 'drums', roles: ['drums'], altRoles: [] },
      { name: 'Basszus', primaryRole: 'bass', roles: ['bass'], altRoles: [] }
     ];
  const baseKey = (lineup && lineup.artistName ? lineup.artistName : 'Band') + (randomSeedOffset ? ':' + randomSeedOffset : '');
  const longHairIdx = members.length > 1 ? Math.floor(hashStr(baseKey) % members.length) : 0;
  const chars = members.map((m, i) => generateCharacter(`${baseKey}#${m.name}#${i}`, m, i, members.length, i === longHairIdx, lineup ? lineup.style : null));
  assignSlots(chars);
  return chars;
 }

 window.GLS_CHARS = {
  SHIRTS,
  SKINS,
  HAIRS,
  HAIR_STYLES,
  generateCharacter,
  assignSlots,
  buildRoster
 };
})();
