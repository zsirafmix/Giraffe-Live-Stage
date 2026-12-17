const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

function makeWav(seconds = 3.0, rate = 22050, freq = 110) {
 const samples = Math.floor(seconds * rate);
 const buf = Buffer.alloc(44 + samples * 2);
 buf.write('RIFF', 0);
 buf.writeUInt32LE(36 + samples * 2, 4);
 buf.write('WAVEfmt ', 8);
 buf.writeUInt32LE(16, 16);
 buf.writeUInt16LE(1, 20);
 buf.writeUInt16LE(1, 22);
 buf.writeUInt32LE(rate, 24);
 buf.writeUInt32LE(rate * 2, 28);
 buf.writeUInt16LE(2, 32);
 buf.writeUInt16LE(16, 34);
 buf.write('data', 36);
 buf.writeUInt32LE(samples * 2, 40);
 for (let i = 0; i < samples; i++) {
  const val = Math.round(Math.sin((2 * Math.PI * freq * i) / rate) * 24000);
  buf.writeInt16LE(val, 44 + i * 2);
 }
 return buf;
}

const mimeTypes = {
 '.html': 'text/html; charset=utf-8',
 '.js': 'application/javascript; charset=utf-8',
 '.json': 'application/json; charset=utf-8',
 '.png': 'image/png',
 '.webp': 'image/webp',
 '.svg': 'image/svg+xml',
 '.jpg': 'image/jpeg',
 '.apk': 'application/vnd.android.package-archive'
};

(async () => {
 const root = path.join(process.cwd(), 'out', 'web');
 assert.equal(fs.existsSync(path.join(root, 'index.html')), true);
 const wavBuf = makeWav();
 const server = http.createServer((req, res) => {
  const clean = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  if (clean === '/live.wav') {
   res.writeHead(200, { 'Content-Type': 'audio/wav', 'Access-Control-Allow-Origin': '*' });
   return res.end(wavBuf);
  }
  if (clean === '/status-json.xsl') {
   res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
   return res.end(JSON.stringify({
    icestats: {
     source: [
      { listenurl: `http://127.0.0.1/other.mp3`, title: 'Other Track' },
      { listenurl: `http://127.0.0.1:${port}/live.wav`, artist: 'Tankcsapda', title: 'Örökké tart' }
     ]
    }
   }));
  }
  if (clean === '/icy-stream') {
   const meta = Buffer.alloc(64, 0);
   Buffer.from("StreamTitle='AC/DC - Back In Black';", 'utf8').copy(meta);
   const body = Buffer.concat([Buffer.alloc(8, 0xaa), Buffer.from([4]), meta]);
   res.writeHead(200, {
    'Content-Type': 'audio/mpeg',
    'icy-metaint': '8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Expose-Headers': 'icy-metaint'
   });
   return res.end(body);
  }
  const filePath = path.join(root, clean);
  if (!filePath.startsWith(root) || !fs.existsSync(filePath)) {
   res.writeHead(404);
   res.end('Not found');
   return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(filePath).pipe(res);
 });

 await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
 const port = server.address().port;
 const wavPath = path.join(process.cwd(), 'out', 'test-tone.wav');
 fs.writeFileSync(wavPath, wavBuf);

 const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required']
 });

 try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.goto(`http://127.0.0.1:${port}/`);
  const info = await page.evaluate(() => ({
   isWeb: Boolean(window.Native && window.Native.isWeb),
   btnText: document.querySelector('aside > button')?.textContent || '',
   rockCount: visible.length
  }));
  assert.equal(info.isWeb, true);
  assert.match(info.btnText, /Android APK/);
  assert.equal(info.rockCount > 10, true);

  await page.setInputFiles('input[type="file"]', wavPath);
  await page.waitForFunction(() => statusNow === 'playing' && react === true, null, { timeout: 5000 });
  const playingTitle = await page.textContent('#titleText');
  assert.equal(playingTitle, 'test-tone.wav');

  await page.waitForTimeout(150);
  const audioEnergy = await page.evaluate(() => Native.energy());
  assert.equal(typeof audioEnergy === 'number' && audioEnergy > 0, true);

  await page.click('canvas');
  assert.equal(await page.evaluate(() => full), true);
  await page.click('#return');
  assert.equal(await page.evaluate(() => full), false);

  await page.click('#toggle');
  assert.equal(await page.evaluate(() => statusNow), 'idle');

  // Verify 50-band trial character pack loading, feat/accent matching, modular layer drawing & LRU eviction
  const packAudit = await page.evaluate(async () => {
   const idx = await GLS_PACKS.ensureIndex();
   const hitFeat = GLS_PACKS.findBandEntry('Metallica (feat. San Francisco Symphony)');
   const hitMotor = GLS_PACKS.findBandEntry('motorhead');
   const hitAcdc = GLS_PACKS.findBandEntry('ac/dc');
   const pack = await GLS_PACKS.loadBandPack('Metallica');
   const roster = GLS_CHARS.buildRoster({
    artistName: pack.name,
    styleId: pack.styleId,
    style: GLS_STYLES.STYLES[pack.styleId],
    members: pack.members.map(m => ({ name: m.name, primaryRole: m.role, roles: m.roles, altRoles: [] }))
   }, 0);
   const attachedOk = GLS_PACKS.attachPackToRoster(pack, roster);
   GLS_SKELETON.drawCharacter(g, roster[0], { lFoot: { x: -24, y: 96 }, rFoot: { x: 24, y: 96 } }, 1.0, 0.7, 'high');

   // Verify LRU auto-cleanup evicts oldest entry when over storage limit
   const prevLimit = GLS_SETTINGS.state.packCacheLimitMb;
   GLS_SETTINGS.state.packCacheLimitMb = 20;
   await GLS_PACKS.touchBandLru('old-band-1', 12 * 1024 * 1024, 1);
   await GLS_PACKS.touchBandLru('old-band-2', 12 * 1024 * 1024, 1);
   const afterLru = GLS_PACKS.getCacheStats();
   GLS_SETTINGS.state.packCacheLimitMb = prevLimit;
   await GLS_PACKS.clearCache();

   return {
    indexedCount: idx ? idx.count : 0,
    hitFeat: hitFeat ? hitFeat.id : null,
    hitMotor: hitMotor ? hitMotor.id : null,
    hitAcdc: hitAcdc ? hitAcdc.id : null,
    packMembers: pack && pack.members ? pack.members.length : 0,
    attachedOk,
    hasRig: Boolean(roster[0].packRig && roster[0].packRig.layers && roster[0].packRig.layers.long_hair),
    hasAtlas: Boolean(roster[0].packAtlas && roster[0].packAtlas.naturalWidth === 512),
    hasInst: Boolean(roster[0].packInstImg && roster[0].packInstImg.naturalWidth >= 240),
    lruBounded: afterLru.bytes <= 20 * 1024 * 1024
   };
  });
  console.log('WEB PACK AUDIT:', JSON.stringify(packAudit));
  assert.equal(packAudit.indexedCount, 50);
  assert.equal(packAudit.hitFeat, 'metallica');
  assert.equal(packAudit.hitMotor, 'motorhead');
  assert.equal(packAudit.hitAcdc, 'ac-dc');
  assert.equal(packAudit.packMembers >= 4, true);
  assert.equal(packAudit.attachedOk, true);
  assert.equal(packAudit.hasRig, true);
  assert.equal(packAudit.hasAtlas, true);
  assert.equal(packAudit.hasInst, true);
  assert.equal(packAudit.lruBounded, true);

  // Verify genre buttons, search clear on tab switch, and full-width web layout
  await page.setViewportSize({ width: 1366, height: 768 });
  const isWebClass = await page.evaluate(() => document.body.classList.contains('web'));
  assert.equal(isWebClass, true, 'Web mode should set body.web');
  const bodyWidth = await page.evaluate(() => document.body.getBoundingClientRect().width);
  assert.equal(bodyWidth > 1300, true, 'Web desktop should utilize full viewport width');
  const navBtnCount = await page.locator('nav button').count();
  assert.equal(navBtnCount >= 10, true, 'Need Rock/All/Fav plus genre filter buttons');
  await page.fill('#q', 'disco');
  await page.locator('nav button').nth(0).click(); // Switch back to Rock -> must clear search!
  const qAfterSwitch = await page.inputValue('#q');
  assert.equal(qAfterSwitch, '', 'Search input must clear when switching category/genre buttons');
  assert.equal((await page.locator('#list article').count()) >= 20, true, 'Rock list must repopulate after search reset');
  await page.locator('nav button.genre', { hasText: 'Disco' }).click();
  assert.equal((await page.locator('#list article').count()) >= 15, true, 'Disco genre filter must show disco/dance stations');

  // Verify live radio stream track title extraction via Icecast status-json.xsl + icy-metaint
  await page.evaluate((p) => {
   start({ n: 'Test Rock Radio', u: [`http://127.0.0.1:${p}/live.wav`], r: 2, t: 'rock' });
  }, port);
  await page.waitForFunction(() => statusNow === 'playing' && title === 'Tankcsapda - Örökké tart', null, { timeout: 6000 });
  const liveStatusText = await page.textContent('#statusText');
  assert.match(liveStatusText, /Tankcsapda - Örökké tart/);
  await page.click('#toggle');

  assert.deepEqual(errors, []);
  console.log('WEB PASS');
 } finally {
  await browser.close();
  server.close();
  fs.rmSync(wavPath, { force: true });
 }
})();
