(() => {
 const INK = '#161123';
 const CREAM = '#fff5d8';

 function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
 }

 function solveIK(ax, ay, tx, ty, L1, L2, bend) {
  const dx = tx - ax, dy = ty - ay;
  const dist = clamp(Math.hypot(dx, dy), Math.abs(L1 - L2) + 0.5, L1 + L2 - 0.5);
  const base = Math.atan2(dy, dx);
  const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const angle = base + bend * Math.acos(cosA);
  return {
   jx: ax + Math.cos(angle) * L1,
   jy: ay + Math.sin(angle) * L1,
   ex: tx,
   ey: ty
  };
 }

 function seg(g, x1, y1, x2, y2, color, width) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
 }

 function ell(g, x, y, rx, ry, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  g.fill();
 }

 function poly(g, pts, fill, strokeW, strokeCol) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  if (fill) {
   g.fillStyle = fill;
   g.fill();
  }
  if (strokeW) {
   g.lineWidth = strokeW;
   g.lineJoin = 'round';
   g.strokeStyle = strokeCol || INK;
   g.stroke();
  }
 }

 function drawInstrument(g, c, pose, t, e, detail) {
  const role = c.activeRole || c.role;
  const col = c.instrumentColor || '#cc3d3d';
  const io = pose.instOffset || { x: 0, y: 0, rot: 0 };

  g.save();
  g.translate(io.x || 0, io.y || 0);
  g.rotate(io.rot || 0);

  if (role === 'drums') {
   const riserRot = pose.riserSpin ? Math.sin(pose.riserSpin * Math.PI * 2) : 1;
   g.save();
   g.scale(Math.max(0.25, Math.abs(riserRot)), 1);
   if (pose.riserLift) g.translate(0, -pose.riserLift);
   // Bass drum with mandatory "oli" label
   ell(g, 0, 78, 54, 51, CREAM);
   ell(g, 0, 78, 48, 45, INK);
   g.textAlign = 'center';
   g.fillStyle = c.shirtColor || '#fa604e';
   g.font = '900 33px sans-serif';
   g.fillText('oli', 0, 89);
   // Snare & cymbals
   for (const j of [-1, 1]) {
    g.fillStyle = CREAM;
    g.fillRect(j * 68 - 2, 31, 4, 70);
    ell(g, j * 68, 30 - e * 4, 29, 6, '#ffd659');
   }
   if (detail !== 'low') {
    g.fillStyle = '#adb3c6';
    g.fillRect(-38, 46, 22, 8);
   }
   g.restore();
  } else if (role === 'upright_bass') {
   ell(g, 18, 46, 30, 44, '#9b4f26');
   if (detail !== 'low') ell(g, 18, 46, 23, 36, '#b86234');
   seg(g, 18, 4, 18, -42, '#5c2d16', 9);
   seg(g, 18, 88, 18, 102, '#a79ab8', 3);
  } else if (role === 'cimbalom') {
   poly(g, [-64, 34, 64, 34, 48, 56, -48, 56], '#7a3f1e', 4, INK);
   seg(g, -46, 56, -50, 102, '#5c2d16', 5);
   seg(g, 46, 56, 50, 102, '#5c2d16', 5);
   g.fillStyle = CREAM;
   for (let k = -42; k <= 42; k += 8) g.fillRect(k, 38, 2, 12);
  } else if (role === 'banjo') {
   ell(g, -18, 56, 31, 31, INK);
   ell(g, -18, 56, 27, 27, CREAM);
   seg(g, -16, 56, 76, 10, '#8a4f24', 10);
   ell(g, 76, 10, 11, 7, '#5c2d16');
  } else if (role === 'harmonica') {
   g.fillStyle = '#d9e3f0';
   g.strokeStyle = INK;
   g.lineWidth = 3;
   g.fillRect(0, -18, 28, 10);
   g.strokeRect(0, -18, 28, 10);
  } else if (role === 'conductor') {
   // Music stand & baton
   seg(g, 0, 102, 0, 42, '#383d54', 5);
   poly(g, [-28, 32, 28, 32, 22, 48, -22, 48], CREAM, 3, INK);
  } else if (role === 'percussion') {
   for (const j of [-1, 1]) {
    poly(g, [j * 32 - 14, 28, j * 32 + 14, 28, j * 32 + 9, 86, j * 32 - 9, 86], col, 4, INK);
    ell(g, j * 32, 28, 15, 5, CREAM);
   }
  } else if (role === 'lead_guitar' || role === 'rhythm_guitar' || role === 'guitar_vocals' || role === 'acoustic_guitar' || role === 'bass' || role === 'bass_vocals') {
   const isBass = role === 'bass' || role === 'bass_vocals';
   const isAc = role === 'acoustic_guitar';
   const bodyCol = isAc ? '#c97b3e' : col;
   if (c.instrumentShape === 'flyingv' && !isAc && !isBass) {
    poly(g, [-48, 34, 6, 56, -40, 86, -18, 58], bodyCol, 5, INK);
   } else {
    ell(g, -20, 56, isBass ? 36 : 38, isBass ? 28 : 31, INK);
    ell(g, -20, 56, isBass ? 32 : 34, isBass ? 24 : 27, bodyCol);
    if (isAc) ell(g, -14, 56, 10, 10, INK);
    else if (detail !== 'low') ell(g, -10, 56, 12, 16, CREAM);
   }
   const neckEnd = isBass ? 92 : 80;
   seg(g, -18, 56, neckEnd, 8, INK, 14);
   seg(g, -18, 56, neckEnd, 8, '#cc8048', 6);
   ell(g, neckEnd, 8, isBass ? 16 : 13, 8, isAc ? '#8a4f24' : bodyCol);
   if (role === 'guitar_vocals' || role === 'bass_vocals') {
    const tilt = pose.skyMic ? -0.3 : 0;
    g.save();
    g.rotate(tilt);
    seg(g, 28, 104, 28, -4, '#a79ab8', 5);
    ell(g, 16, -9, 10, 8, INK);
    g.restore();
   }
  } else if (role === 'lead_vocals' || role === 'backing_vocals' || role === 'mc') {
   if (role === 'mc') {
    // Handheld wireless mic
    seg(g, 24, 14, 12, -10, '#2a2e3f', 6);
    ell(g, 11, -13, 8, 8, '#adb3c6');
   } else if (!pose.hideMicStand) {
    const mSpin = pose.micStandAngle || 0;
    g.save();
    g.translate(25, 45);
    g.rotate(mSpin);
    seg(g, 0, pose.halfStand ? 10 : 62, 0, -45, '#a79ab8', 5);
    ell(g, -18, -53, 11, 9, INK);
    g.restore();
   }
  } else if (role === 'keyboards' || role === 'piano' || role === 'synth' || role === 'keytar') {
   if (role === 'keytar') {
    poly(g, [-46, 38, 58, 14, 62, 34, -40, 62], col, 4, INK);
    g.fillStyle = CREAM;
    g.fillRect(-26, 39, 64, 8);
   } else {
    g.fillStyle = role === 'piano' ? '#1a1a22' : col;
    g.strokeStyle = INK;
    g.lineWidth = 4;
    const w = role === 'piano' ? 128 : 114;
    g.fillRect(-w / 2, 34, w, role === 'piano' ? 42 : 22);
    g.strokeRect(-w / 2, 34, w, role === 'piano' ? 42 : 22);
    g.fillStyle = CREAM;
    g.fillRect(-w / 2 + 6, 37, w - 12, 8);
    seg(g, -42, 56, -42, 102, '#a79ab8', 5);
    seg(g, 42, 56, 42, 102, '#a79ab8', 5);
    if (pose.dualKeys) {
     g.fillStyle = '#383d54';
     g.fillRect(-52, 12, 104, 15);
     g.fillStyle = CREAM;
     g.fillRect(-46, 14, 92, 6);
    }
   }
  } else if (role === 'dj') {
   g.fillStyle = '#24293d';
   g.strokeStyle = INK;
   g.lineWidth = 4;
   g.fillRect(-64, 30, 128, 34);
   g.strokeRect(-64, 30, 128, 34);
   for (const j of [-1, 1]) {
    ell(g, j * 36, 46, 18, 13, INK);
    ell(g, j * 36, 46, 6, 4, col);
   }
   g.fillStyle = '#ff8059';
   g.fillRect(-8, 40, 16, 12);
  } else if (role === 'violin' || role === 'viola' || role === 'cello') {
   const isCello = role === 'cello';
   g.save();
   if (isCello) {
    ell(g, 4, 52, 28, 38, '#a45635');
    seg(g, 4, 16, 4, -22, '#6f3022', 7);
    seg(g, 4, 88, 4, 104, '#a79ab8', 3);
   } else {
    g.rotate(-0.35);
    ell(g, 20, -4, role === 'viola' ? 27 : 24, role === 'viola' ? 16 : 14, role === 'viola' ? '#9e4722' : '#b75c2c');
    seg(g, 40, -4, 72, -4, '#6f3022', 6);
   }
   const bowX = 12 + Math.sin(t * 14) * 18;
   seg(g, bowX - 24, isCello ? 44 : 8, bowX + 28, isCello ? 36 : -14, CREAM, 3);
   g.restore();
  } else if (role === 'sax') {
   seg(g, 14, -12, 24, 42, '#f5ba40', 8);
   poly(g, [18, 40, 42, 46, 44, 24], '#f5ba40', 3, INK);
  } else if (role === 'trumpet' || role === 'trombone') {
   const len = role === 'trombone' ? 68 + Math.sin(t * 8) * 14 : 48;
   seg(g, 10, -14, 10 + len, -18, '#ffd659', 6);
   poly(g, [8 + len, -24, 22 + len, -32, 22 + len, -4], '#ffd659', 3, INK);
  } else if (role === 'accordion') {
   const squeeze = 12 + Math.abs(Math.sin(t * 7)) * 16;
   g.fillStyle = col;
   g.fillRect(-squeeze - 14, 12, 14, 44);
   g.fillRect(squeeze, 12, 14, 44);
   g.fillStyle = CREAM;
   for (let k = -squeeze; k < squeeze; k += 6) g.fillRect(k, 16, 3, 36);
  }

  g.restore();
 }

 function drawHairBack(g, c, swing) {
  const s = c.hairStyle;
  if (s === 'long' || s === 'straight' || s === 'curly' || s === 'dreads') {
   for (const j of [-1, 1]) {
    const x = j * 53;
    const end = j * 70 + swing;
    if (s === 'dreads') {
     for (let d = 0; d < 4; d++) {
      seg(g, j * (32 + d * 8), -40, j * (40 + d * 9) + swing * 0.6, 78 + d * 4, c.hairColor, 10);
     }
    } else {
     g.beginPath();
     g.moveTo(0, -56);
     g.bezierCurveTo(j * 86, -74, x, 28, end, 92);
     g.quadraticCurveTo(end - j * 20, 86, j * 36, 72);
     g.lineTo(j * 40, 6);
     g.closePath();
     g.fillStyle = c.hairColor;
     g.fill();
     if (s === 'curly') {
      for (let k = 0; k < 4; k++) ell(g, j * (48 + k * 5) + swing * (k * 0.25), -8 + k * 24, 14, 14, c.hairColor);
     }
     seg(g, j * 18, -50, end - j * 7, 74, '#ffffff34', 4);
    }
   }
  } else if (s === 'afro') {
   ell(g, 0, -10, 74, 72, c.hairColor);
  }
 }

 function drawHairFront(g, c, swing) {
  const s = c.hairStyle;
  if (s === 'bald') return;
  if (s === 'long' || s === 'straight' || s === 'curly' || s === 'dreads') {
   poly(g, [-48, -30, -32, -53, 9, -59, 45, -39, 57, -12, 8, -35, -42, -14], c.hairColor);
  } else if (s === 'slick') {
   ell(g, -4, -38, 56, 22, c.hairColor);
   ell(g, 22, -48, 22, 11, c.hairColor);
  } else if (s === 'spiky') {
   poly(g, [-58, 12, -68, -37, -41, -34, -43, -72, -19, -54, 5, -81, 19, -49, 55, -60, 57, 8, 27, -26, -39, -18], c.hairColor);
  } else if (s === 'short') {
   ell(g, 0, -36, 56, 26, c.hairColor);
  } else if (s === 'bob') {
   for (let k = 0; k < 8; k++) ell(g, 54 * Math.cos(k * 0.55 - 0.38), -49 * Math.sin(k * 0.55 - 0.38), 21, 22, c.hairColor);
  } else if (s === 'mohawk') {
   poly(g, [-14, -42, -22, -92 + swing * 0.2, 0, -68, 16, -95 + swing * 0.2, 16, -43], c.hairColor);
  }
 }

 function drawHead(g, c, pose, t, e, detail) {
  const swing = clamp(c.hairAngle * 42 + Math.sin(t * 7 + c.id) * e * 14, -65, 65);
  g.save();
  g.translate(0, -44);
  g.rotate((pose.headRoll || 0) + Math.sin(t * 10 + c.id) * e * 0.09);

  drawHairBack(g, c, swing);
  ell(g, 0, 0, 59, 56, INK);
  ell(g, 0, 0, 54, 51, c.skin);
  drawHairFront(g, c, swing);

  // Hat
  if (c.hat === 'hat' || c.hat === 'tophat' || c.hat === 'cowboy') {
   const h = c.hat === 'tophat' ? 42 : c.hat === 'cowboy' ? 30 : 26;
   ell(g, 0, -42, c.hat === 'cowboy' ? 82 : 68, c.hat === 'cowboy' ? 12 : 10, c.hat === 'cowboy' ? '#854a38' : INK);
   g.fillStyle = c.hat === 'cowboy' ? '#9e5c26' : INK;
   g.fillRect(-34, -42 - h, 68, h);
   g.fillStyle = c.shirtColor;
   g.fillRect(-34, -52, 68, 7);
  } else if (c.hat === 'cap') {
   ell(g, 0, -38, 56, 22, c.shirtColor);
   ell(g, 24, -30, 44, 7, INK);
  } else if (c.hat === 'bandana') {
   g.fillStyle = c.shirtColor;
   g.fillRect(-52, -32, 104, 14);
  } else if (c.hat === 'beanie') {
   ell(g, 0, -42, 54, 24, c.shirtColor);
  }

  // Facial hair
  if (c.facialHair === 'beard' || c.facialHair === 'fullbeard') {
   ell(g, 0, 32, c.facialHair === 'fullbeard' ? 46 : 38, c.facialHair === 'fullbeard' ? 28 : 20, c.hairColor);
  } else if (c.facialHair === 'goatee') {
   ell(g, 0, 42, 16, 12, c.hairColor);
  }
  if (c.facialHair === 'mustache' || c.facialHair === 'fullbeard') {
   ell(g, -12, 22, 14, 5, c.hairColor);
   ell(g, 12, 22, 14, 5, c.hairColor);
  }

  // Black metal corpse paint
  if (c.corpsePaint) {
   for (const j of [-1, 1]) {
    ell(g, j * 18, 2, 21, 24, INK);
   }
   poly(g, [-16, 26, 0, 44, 16, 26, 8, 36, -8, 36], INK);
  }

  // Eyes / Glasses / Expression
  const expr = pose.exprOverride || c.expression;
  for (const j of [-1, 1]) {
   if (expr === 'sleep') {
    seg(g, j * 18 - 10, 4, j * 18 + 10, 4, INK, 4);
   } else if (expr === 'wink' && j === 1) {
    seg(g, 10, 2, 26, 2, INK, 4);
   } else {
    ell(g, j * 18, 2, 16, 19, CREAM);
    ell(g, j * 16, 3, expr === 'shock' ? 4 : 5, expr === 'shock' ? 5 : 8, INK);
    if (c.gender === 'f') seg(g, j * 22, -13, j * 31, -18, INK, 3);
   }
  }
  if (c.glasses !== 'none') {
   if (c.glasses === 'visor') {
    g.fillStyle = '#47d3bbcc';
    g.fillRect(-42, -8, 84, 20);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.strokeRect(-42, -8, 84, 20);
   } else {
    seg(g, -46, -8, 46, -8, INK, 7);
    for (const j of [-1, 1]) {
     ell(g, j * 21, 2, c.glasses === 'round' ? 18 : 21, c.glasses === 'round' ? 18 : 13, c.glasses === 'shades' ? INK : '#16112355');
    }
   }
  }

  // Mouth / Singing / Tongue
  const isSinger = (c.activeRole || c.role).includes('vocal');
  const mouthOpen = expr === 'scream' ? 13 : isSinger ? 4 + e * 10 : 4;
  ell(g, 0, 32, expr === 'grin' ? 16 : 12, mouthOpen, INK);
  if (expr === 'tongue') {
   ell(g, 3, 39, 8, 10, '#ee4d62');
  }
  g.restore();
 }

 function defaultHandTargets(c, t, e) {
  const role = c.activeRole || c.role;
  const s = Math.sin(t * 12 + c.id) * e;
  if (role === 'drums' || role === 'percussion' || role === 'cimbalom') {
   return {
    l: { x: -35, y: 24 + s * 22 },
    r: { x: 35, y: 24 - s * 22 },
    sticks: true
   };
  }
  if (role === 'lead_guitar' || role === 'rhythm_guitar' || role === 'guitar_vocals' || role === 'acoustic_guitar' || role === 'bass' || role === 'bass_vocals' || role === 'banjo') {
   return { l: { x: -18, y: 55 + s * 11 }, r: { x: 42, y: 26 } };
  }
  if (role === 'upright_bass') {
   return { l: { x: 24, y: 18 + s * 14 }, r: { x: 18, y: -12 } };
  }
  if (role === 'conductor') {
   return { l: { x: -34, y: -6 + Math.sin(t * 7) * 18 }, r: { x: 36, y: -12 + Math.cos(t * 7) * 20 } };
  }
  if (role === 'dancer') {
   return { l: { x: -46, y: -18 + Math.sin(t * 9) * 24 }, r: { x: 46, y: -18 - Math.sin(t * 9) * 24 } };
  }
  if (role === 'lead_vocals' || role === 'backing_vocals' || role === 'mc') {
   return { l: { x: -36, y: 40 + s * 8 }, r: { x: 25, y: 15 } };
  }
  if (role === 'keyboards' || role === 'piano' || role === 'synth' || role === 'keytar' || role === 'dj') {
   return { l: { x: -30, y: 36 + s * 8 }, r: { x: 30, y: 36 - s * 8 } };
  }
  if (role === 'sax' || role === 'trumpet' || role === 'trombone' || role === 'harmonica') {
   return { l: { x: 18, y: -4 }, r: { x: 28, y: 8 } };
  }
  if (role === 'violin' || role === 'viola' || role === 'cello') {
   return { l: { x: 34, y: -6 }, r: { x: -16 + Math.sin(t * 14) * 14, y: 12 } };
  }
  if (role === 'accordion') {
   const sq = 16 + Math.abs(Math.sin(t * 7)) * 12;
   return { l: { x: -sq - 10, y: 32 }, r: { x: sq + 10, y: 32 } };
  }
  return { l: { x: -35, y: 40 }, r: { x: 35, y: 40 } };
 }

 function drawPartFromAtlas(g, img, layer, destX, destY, rot, scaleX, scaleY) {
  if (!layer || !img || !layer.rect || !layer.pivot) return;
  const [rx, ry, rw, rh] = layer.rect;
  const [px, py] = layer.pivot;
  g.save();
  g.translate(destX, destY);
  if (rot) g.rotate(rot);
  if (scaleX !== 1 || scaleY !== 1) g.scale(scaleX, scaleY);
  g.drawImage(img, rx, ry, rw, rh, rx - px, ry - py, rw, rh);
  g.restore();
 }

 function drawPackCharacter(g, c, pose, t, e, detail) {
  const rig = c.packRig;
  const img = c.packAtlas;
  const L = rig.layers || {};
  const scale = c.height || 1;
  const wScale = c.width || 1;
  const px = c.x + (pose.pelvisX || 0);
  const py = c.y + (pose.pelvisY || 0);
  const jump = Math.max(0, pose.jump || 0);
  const shadowScale = clamp(1 - jump / 160, 0.35, 1);

  g.save();
  g.translate(px, py);
  ell(g, 0, 104 * scale, 68 * shadowScale * wScale, 12 * shadowScale, '#100d20');

  g.translate(0, -jump);
  g.scale(scale * (pose.flipX || 1) * 0.78, scale * 0.78);
  if (pose.fullRot) g.rotate(pose.fullRot);

  // Legs (driven by real-time 2-bone IK foot targets; atlas hip pivot is at +56 in local coords)
  const lFoot = pose.lFoot || (c.seated ? { x: -24, y: 94 } : { x: -30, y: 96 });
  const rFoot = pose.rFoot || (c.seated ? { x: 24, y: 94 } : { x: 30, y: 96 });
  const lAng = clamp(Math.atan2(lFoot.x / 0.78 + 20, Math.max(20, lFoot.y / 0.78 - 56)) * 0.75, -0.7, 0.7);
  const rAng = clamp(Math.atan2(rFoot.x / 0.78 - 20, Math.max(20, rFoot.y / 0.78 - 56)) * 0.75, -0.7, 0.7);
  drawPartFromAtlas(g, img, L.l_leg, -20, 56, -lAng, 1, 1);
  drawPartFromAtlas(g, img, L.r_leg, 20, 56, -rAng, 1, 1);

  // Torso group with beat bounce & lean (exact generator coordinates: torso +8, head -96, shoulders -24)
  g.save();
  g.translate(0, -e * 9);
  g.rotate(pose.torsoLean || 0);
  drawPartFromAtlas(g, img, L.torso, 0, 8, 0, wScale, 1);

  // Head + independent spring long_hair + eyes + singing mouth + accessories
  const swing = clamp((c.hairAngle || 0) * 0.65 + Math.sin(t * 7 + c.id) * e * 0.14, -0.75, 0.75);
  const headRot = (pose.headRoll || 0) + Math.sin(t * 10 + c.id) * e * 0.09;
  g.save();
  g.translate(0, -96);
  g.rotate(headRot);
  drawPartFromAtlas(g, img, L.long_hair, 0, 0, swing, 1, 1);
  drawPartFromAtlas(g, img, L.head, 0, 0, 0, 1, 1);
  drawPartFromAtlas(g, img, L.hair, 0, 0, 0, 1, 1);
  drawPartFromAtlas(g, img, L.eyes, 0, 0, 0, 1, 1);
  const isSinger = (c.activeRole || c.role).includes('vocal');
  const mouthOpenY = isSinger ? 1 + e * 1.15 : 1 + e * 0.25;
  drawPartFromAtlas(g, img, L.mouth, 0, 32, 0, 1, mouthOpenY);
  const hatType = rig.traits && rig.traits.hat;
  const accY = (hatType === 'helmet_silver' || hatType === 'helmet_gold') ? 0 : -42;
  drawPartFromAtlas(g, img, L.accessories, 0, accY, 0, 1, 1);
  g.restore();

  // Shared instrument layer (anchored in performer space or drum kit riser)
  if (c.packInstImg && c.packInstImg.complete && c.packInstImg.naturalWidth > 0) {
   const io = pose.instOffset || { x: 0, y: 0, rot: 0 };
   g.save();
   g.translate(io.x || 0, 36 + (io.y || 0));
   if (io.rot) g.rotate(io.rot);
   g.drawImage(c.packInstImg, -102, -102, 204, 204);
   g.restore();
  } else {
   drawInstrument(g, c, pose, t, e, detail);
  }

  // Arms via real-time 2-bone IK (shoulders at +-34 * wScale, -24)
  const defHands = defaultHandTargets(c, t, e);
  const lh = pose.lHand || defHands.l;
  const rh = pose.rHand || defHands.r;
  const sx = 34 * wScale;
  const lArm = solveIK(-sx, -24, lh.x / 0.78, lh.y / 0.78 - 10, 31, 29, -1);
  const rArm = solveIK(sx, -24, rh.x / 0.78, rh.y / 0.78 - 10, 31, 29, 1);
  const la1 = Math.atan2(lArm.jy + 24, lArm.jx + sx) - 2.26;
  const la2 = Math.atan2(lArm.ey - lArm.jy, lArm.ex - lArm.jx) - 1.14;
  const ra1 = Math.atan2(rArm.jy + 24, rArm.jx - sx) - 0.88;
  const ra2 = Math.atan2(rArm.ey - rArm.jy, rArm.ex - rArm.jx) - 2.00;
  drawPartFromAtlas(g, img, L.l_arm_up, -sx, -24, la1, 1, 1);
  drawPartFromAtlas(g, img, L.l_arm_low, lArm.jx, lArm.jy, la2, 1, 1);
  drawPartFromAtlas(g, img, L.r_arm_up, sx, -24, ra1, 1, 1);
  drawPartFromAtlas(g, img, L.r_arm_low, rArm.jx, rArm.jy, ra2, 1, 1);

  if (defHands.sticks && !pose.hideSticks) {
   seg(g, lArm.ex, lArm.ey, lArm.ex - 32, lArm.ey - 40, CREAM, 4.5);
   seg(g, rArm.ex, rArm.ey, rArm.ex + 32, rArm.ey - 40, CREAM, 4.5);
  }

  g.restore();
  g.restore();
 }

 function drawCharacter(g, c, pose, t, e, detail) {
  if (c && c.packRig && c.packAtlas && c.packAtlas.complete && c.packAtlas.naturalWidth > 0 && detail !== 'low') {
   drawPackCharacter(g, c, pose, t, e, detail);
   return;
  }
  const scale = c.height || 1;
  const wScale = c.width || 1;
  const px = c.x + (pose.pelvisX || 0);
  const py = c.y + (pose.pelvisY || 0);
  const jump = Math.max(0, pose.jump || 0);
  const shadowScale = clamp(1 - jump / 160, 0.35, 1);

  g.save();
  g.translate(px, py);

  // Ground shadow
  ell(g, 0, 104 * scale, 68 * shadowScale * wScale, 12 * shadowScale, '#100d20');

  g.translate(0, -jump);
  g.scale(scale * (pose.flipX || 1), scale);
  if (pose.fullRot) g.rotate(pose.fullRot);

  // Seated stool for acoustic / classical / piano / cimbalom
  if (c.seated && c.activeRole !== 'drums') {
   g.fillStyle = '#382a24';
   g.fillRect(-26, 48, 52, 10);
   seg(g, -18, 58, -22, 98, '#281d18', 6);
   seg(g, 18, 58, 22, 98, '#281d18', 6);
  }

  // Legs via 2-bone analytical IK
  const lFoot = pose.lFoot || (c.seated ? { x: -24, y: 94 } : { x: -30, y: 96 });
  const rFoot = pose.rFoot || (c.seated ? { x: 24, y: 94 } : { x: 30, y: 96 });
  const lLeg = solveIK(-18, c.seated ? 54 : 48, lFoot.x, lFoot.y, 29, 29, -1);
  const rLeg = solveIK(18, c.seated ? 54 : 48, rFoot.x, rFoot.y, 29, 29, 1);
  for (const [leg, fx, fy] of [[lLeg, lFoot.x, lFoot.y], [rLeg, rFoot.x, rFoot.y]]) {
   seg(g, -18 * (leg === lLeg ? 1 : -1), c.seated ? 54 : 48, leg.jx, leg.jy, c.pantsColor || INK, c.flared ? 24 : 21);
   seg(g, leg.jx, leg.jy, leg.ex, leg.ey, c.pantsColor || INK, c.flared ? 26 : 19);
   // Shoe / boot
   const shoeCol = c.shoes === 'boots' || c.shoes === 'highboots' ? '#3a2218' : CREAM;
   ell(g, fx + (leg === lLeg ? -6 : 6), fy + 2, 13, c.shoes === 'highboots' ? 9 : 6, shoeCol);
  }

  // Torso
  g.save();
  g.translate(0, -e * 7);
  g.rotate(pose.torsoLean || 0);
  ell(g, 0, 28, 43 * wScale, 53, INK);
  const torsoCol = c.outfit === 'leather' ? '#25232e' : c.outfit === 'suit' ? '#262b3d' : c.outfit === 'folk' ? CREAM : c.shirtColor;
  ell(g, 0, 28, 38 * wScale, 46, torsoCol);
  if (c.outfit === 'plaid' && detail !== 'low') {
   g.fillStyle = '#16112355';
   g.fillRect(-30, 8, 60, 8);
   g.fillRect(-30, 28, 60, 8);
   g.fillRect(-10, -10, 8, 72);
   g.fillRect(10, -10, 8, 72);
  } else if (c.outfit === 'checker' && detail !== 'low') {
   for (let r = 0; r < 3; r++) for (let colI = -2; colI <= 1; colI++) {
    if ((r + colI) % 2 === 0) {
     g.fillStyle = INK;
     g.fillRect(colI * 14, r * 16, 14, 16);
    }
   }
  } else if (c.outfit === 'folk') {
   poly(g, [-24, -6, 0, 44, 24, -6, 28, 52, -28, 52], '#b51e28');
   if (detail !== 'low') {
    ell(g, -14, 26, 4, 4, '#ffd659');
    ell(g, 14, 26, 4, 4, '#ffd659');
   }
  } else if (c.outfit === 'leather' || c.outfit === 'vest' || c.outfit === 'suit') {
   poly(g, [-18, 2, 0, 42, 18, 2], c.outfit === 'suit' ? CREAM : INK);
   if (c.outfit === 'suit') poly(g, [-5, 8, 5, 8, 3, 40, -3, 40], c.shirtColor);
   if (c.studs && detail !== 'low') {
    for (let k = -22; k <= 22; k += 11) ell(g, k, 16, 3, 3, '#d9e3f0');
   }
  } else {
   poly(g, [-17, 4, 0, 34, 17, 4], INK);
  }
  if (c.glitter && detail !== 'low') {
   for (let k = 0; k < 5; k++) ell(g, Math.sin(t * 5 + k * 2) * 20, 8 + k * 11, 3, 3, '#fff5d8');
  }
  if (c.torn && detail !== 'low') {
   seg(g, -18, 38, 12, 46, INK, 3);
  }

  // Head + Hair
  drawHead(g, c, pose, t, e, detail);

  // Instrument anchored to torso
  drawInstrument(g, c, pose, t, e, detail);

  // Arms via 2-bone IK
  const defHands = defaultHandTargets(c, t, e);
  const lh = pose.lHand || defHands.l;
  const rh = pose.rHand || defHands.r;
  const lArm = solveIK(-30 * wScale, 16, lh.x, lh.y, 26, 26, -1);
  const rArm = solveIK(30 * wScale, 16, rh.x, rh.y, 26, 26, 1);

  for (const [arm, hx, hy, isLeft] of [[lArm, lh.x, lh.y, true], [rArm, rh.x, rh.y, false]]) {
   const sleeve = c.outfit === 'tshirt' ? c.shirtColor : torsoCol;
   seg(g, (isLeft ? -30 : 30) * wScale, 16, arm.jx, arm.jy, sleeve, 18);
   const forearmCol = c.outfit === 'tshirt' || c.outfit === 'vest' ? c.skin : sleeve;
   seg(g, arm.jx, arm.jy, arm.ex, arm.ey, forearmCol, 16);
   if (c.tattoo && (c.outfit === 'tshirt' || c.outfit === 'vest') && detail !== 'low') {
    seg(g, arm.jx, arm.jy, (arm.jx + arm.ex) / 2, (arm.jy + arm.ey) / 2, '#2d5a7b', 6);
   }
   ell(g, hx, hy, 10, 10, c.skin);
   if (defHands.sticks && !pose.hideSticks) {
    const dir = isLeft ? -1 : 1;
    seg(g, hx, hy, hx + dir * 32, hy - 36, CREAM, 4);
   }
  }

  g.restore();
  g.restore();
 }

 window.GLS_SKELETON = {
  INK,
  CREAM,
  solveIK,
  seg,
  ell,
  poly,
  drawCharacter,
  defaultHandTargets
 };
})();
