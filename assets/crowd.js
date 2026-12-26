(() => {
 const INK = '#100d20';
 const CREAM = '#fff5d8';
 const BANNERS = [
  'WE LOVE OLI!',
  'SZÓLÓT!',
  'GIRAFFE 4EVER!',
  'ROCK & ROLL!',
  'ENNYI!',
  'HANGOSABBAN!'
 ];

 let nextBannerAt = 6;
 let activeBanner = null;
 let nextTossAt = 9;
 let flyingProps = [];

 function resetCrowd() {
  activeBanner = null;
  flyingProps = [];
  nextBannerAt = performance.now() / 1000 + 5 + Math.random() * 6;
  nextTossAt = performance.now() / 1000 + 7 + Math.random() * 8;
 }

 function updateCrowd(t, active, crazyLevel) {
  if (!active) return;
  const crazy = crazyLevel !== undefined ? crazyLevel : 1;

  // Periodic fan banner popping up from crowd
  if (activeBanner && t >= activeBanner.end) activeBanner = null;
  if (!activeBanner && t >= nextBannerAt) {
   activeBanner = {
    start: t,
    end: t + 3.4,
    x: 150 + Math.random() * 600,
    text: BANNERS[Math.floor(Math.random() * BANNERS.length)],
    col: ['#ffd659', '#ff8059', '#47d3bb', '#fa80b3'][Math.floor(Math.random() * 4)]
   };
   const gap = crazy >= 3 ? 6 : crazy === 2 ? 9 : 13;
   nextBannerAt = t + gap + Math.random() * 8;
  }

  // Props thrown from crowd onto stage (more frequent at higher crazy levels; zero on realistic 0 unless rare balloon/pick)
  flyingProps = flyingProps.filter(p => t < p.end);
  if (crazy > 0 && t >= nextTossAt && flyingProps.length < 3) {
   const kinds = ['pick', 'beer', 'rose', 'plush', 'shades', 'shoe', 'balloon'];
   const sx = 80 + Math.random() * 740;
   const ex = 160 + Math.random() * 580;
   flyingProps.push({
    start: t,
    end: t + 1.25,
    sx,
    ex,
    kind: kinds[Math.floor(Math.random() * kinds.length)],
    col: ['#fa604e', '#ffd659', '#47d3bb', '#a088ff', '#ff80b3'][Math.floor(Math.random() * 5)],
    spin: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 6)
   });
   const tossGap = Math.max(1.4, 10 - crazy * 1.6) + Math.random() * 4;
   nextTossAt = t + tossGap;
  }
 }

 function drawSilhouetteAccessory(g, style, x, y, i) {
  if (style === 'punk' && i % 2 === 0) {
   g.beginPath();
   g.moveTo(x - 6, y - 16);
   g.lineTo(x, y - 36);
   g.lineTo(x + 6, y - 16);
   g.fill();
  } else if (style === 'cowboys' && i % 2 === 0) {
   g.fillRect(x - 20, y - 18, 40, 5);
   g.fillRect(x - 11, y - 30, 22, 13);
  } else if (style === 'astronauts' || style === 'divers') {
   g.beginPath();
   g.ellipse(x, y - 2, 23, 24, 0, 0, Math.PI * 2);
   g.fill();
   g.fillStyle = '#4cc9f055';
   g.beginPath();
   g.ellipse(x, y - 4, 14, 10, 0, 0, Math.PI * 2);
   g.fill();
   g.fillStyle = INK;
  } else if (style === 'opera' && i % 3 === 0) {
   g.fillRect(x - 14, y - 18, 28, 4);
   g.fillRect(x - 9, y - 34, 18, 17);
  } else if (style === 'knights' && i % 2 === 0) {
   g.beginPath();
   g.moveTo(x - 12, y - 18);
   g.lineTo(x, y - 38);
   g.lineTo(x + 12, y - 18);
   g.fill();
  } else if (style === 'circus' && i % 3 === 0) {
   g.fillStyle = '#ee4d62';
   g.beginPath();
   g.moveTo(x - 10, y - 16);
   g.lineTo(x, y - 40);
   g.lineTo(x + 10, y - 16);
   g.fill();
   g.fillStyle = INK;
  } else if (style === 'village' && i % 2 === 0) {
   g.fillStyle = '#3b2c1a';
   g.fillRect(x - 19, y - 17, 38, 5);
   g.fillStyle = INK;
  }
 }

 function drawCrowd(g, t, e, active, venue, crazyLevel, detail) {
  updateCrowd(t, active, crazyLevel);
  const style = venue && venue.crowdStyle ? venue.crowdStyle : 'festival';
  const count = detail === 'low' ? 22 : (style === 'festival' ? 36 : 28);
  const step = 960 / count;

  // Back tier silhouettes (darker depth, lightweight on low)
  g.fillStyle = '#18142b';
  const backStep = detail === 'low' ? 2 : 1;
  for (let i = 0; i < count; i += backStep) {
   const x = i * step + step * 0.45;
   const bounce = active ? Math.abs(Math.sin(t * 6.5 + i * 1.3)) * (4 + e * 10) : 2 * Math.sin(t * 2 + i);
   const y = 404 - bounce;
   g.beginPath();
   g.ellipse(x, y, 17, 20, 0, 0, Math.PI * 2);
   g.fill();
  }

  // Front interactive audience row
  for (let i = 0; i < count; i++) {
   const x = i * step;
   const pogo = style === 'punk' && active ? Math.abs(Math.sin(t * 9 + i)) * 16 : 0;
   const bob = (active ? 10 * Math.sin(i * 17 + t * 5.2) - e * 12 : 3 * Math.sin(i * 17 + t * 1.8)) - pogo;
   const y = 419 + bob;

   g.fillStyle = INK;
   g.strokeStyle = INK;

   // Raised waving hands (wave pattern across crowd)
   const wave = Math.sin(t * 3.4 - i * 0.35);
   const raisingHand = detail === 'low' ? (i % 4 === 0 || (active && wave > 0.55)) : (i % 3 === 0 || (active && wave > 0.35));
   if (raisingHand) {
    const handSide = i % 2 === 0 ? -1 : 1;
    const hx = x + handSide * 13 + Math.sin(t * 8 + i) * 6;
    const hy = y - 42 - e * 18 - Math.max(0, wave) * 10;
    g.lineCap = 'round';
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(x + handSide * 8, y);
    g.lineTo(hx, hy);
    g.stroke();

    // Raised glowing smartphone in crowd!
    if (i % 7 === 1) {
     g.save();
     g.translate(hx, hy - 7);
     g.fillStyle = '#20263a';
     g.fillRect(-6, -10, 12, 18);
     g.fillStyle = '#a8e6ff';
     g.fillRect(-4, -8, 8, 13);
     if (detail === 'high') {
      g.globalAlpha = 0.28 + e * 0.25;
      g.fillStyle = '#8be4ff';
      g.beginPath();
      g.arc(0, -1, 14, 0, Math.PI * 2);
      g.fill();
     }
     g.restore();
     g.fillStyle = INK;
    }
   }

   g.beginPath();
   g.ellipse(x, y, 21, 24, 0, 0, Math.PI * 2);
   g.fill();
   g.fillRect(x - 19, y, 38, 44);

   if (detail !== 'low') drawSilhouetteAccessory(g, style, x, y, i);
  }

  // Pop-up fan banner from the audience
  if (activeBanner) {
   const u = (t - activeBanner.start) / (activeBanner.end - activeBanner.start);
   const lift = Math.min(1, u * 5) * Math.min(1, (1 - u) * 5);
   const bx = activeBanner.x;
   const by = 435 - lift * 64 + Math.sin(t * 8) * 3;
   g.save();
   g.translate(bx, by);
   g.rotate(Math.sin(t * 4) * 0.05);
   g.fillStyle = '#472d1b';
   g.fillRect(-52, 0, 5, 42);
   g.fillRect(47, 0, 5, 42);
   g.fillStyle = activeBanner.col;
   g.strokeStyle = INK;
   g.lineWidth = 3;
   g.fillRect(-66, -34, 132, 34);
   g.strokeRect(-66, -34, 132, 34);
   g.fillStyle = INK;
   g.textAlign = 'center';
   g.font = '900 13px sans-serif';
   g.fillText(activeBanner.text, 0, -12);
   g.restore();
  }

  // Props thrown from crowd onto the stage
  for (const p of flyingProps) {
   const u = (t - p.start) / (p.end - p.start);
   const px = p.sx + (p.ex - p.sx) * u;
   const arc = Math.sin(u * Math.PI);
   const py = 415 - u * 65 - arc * 195;
   g.save();
   g.translate(px, py);
   g.rotate(u * p.spin);
   g.fillStyle = p.col;
   g.strokeStyle = INK;
   g.lineWidth = 2.5;
   if (p.kind === 'beer') {
    g.fillRect(-6, -10, 12, 20);
    g.strokeRect(-6, -10, 12, 20);
    g.fillStyle = CREAM;
    g.fillRect(-6, -12, 12, 5);
   } else if (p.kind === 'rose') {
    g.strokeStyle = '#2a9d4f'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -6); g.stroke();
    g.fillStyle = '#e63946';
    g.beginPath(); g.arc(0, -9, 6, 0, Math.PI * 2); g.fill();
   } else if (p.kind === 'plush') {
    g.fillStyle = '#ffc552';
    g.beginPath(); g.ellipse(0, 2, 9, 10, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(2, -16, 5, 14);
    g.beginPath(); g.arc(5, -18, 6, 0, Math.PI * 2); g.fill();
   } else if (p.kind === 'shades') {
    g.fillStyle = INK;
    g.fillRect(-13, -4, 11, 8); g.fillRect(2, -4, 11, 8);
    g.fillRect(-13, -4, 26, 3);
   } else {
    g.beginPath();
    g.ellipse(0, 0, 10, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
   }
   g.restore();
  }
 }

 window.GLS_CROWD = {
  reset: resetCrowd,
  draw: drawCrowd,
  bannerCount: () => (activeBanner ? 1 : 0),
  propCount: () => flyingProps.length
 };
})();
