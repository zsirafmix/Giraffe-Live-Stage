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
 '.png': 'image/png',
 '.apk': 'application/vnd.android.package-archive'
};

(async () => {
 const root = path.join(process.cwd(), 'out', 'web');
 assert.equal(fs.existsSync(path.join(root, 'index.html')), true);
 const server = http.createServer((req, res) => {
  const clean = req.url === '/' ? '/index.html' : req.url.split('?')[0];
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
 fs.writeFileSync(wavPath, makeWav());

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

  assert.deepEqual(errors, []);
  console.log('WEB PASS');
 } finally {
  await browser.close();
  server.close();
  fs.rmSync(wavPath, { force: true });
 }
})();
