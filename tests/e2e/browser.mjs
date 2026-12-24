// Loads dist/ into real Chromium. YouTube is replaced by a fixture page and the
// translation server by a local mock, so this does NOT verify YouTube itself.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { cp, mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { captionHtml } from '../helpers/fakes.js';

const shots = resolve('test-output');
await mkdir(shots, { recursive: true });
const results = [];
const check = async (name, fn) => {
  try { results.push(['PASS', name, (await fn()) ?? '']); } catch (e) { results.push(['FAIL', name, e.message.split('\n')[0]]); }
};
const expect = (value, message) => { if (!value) throw new Error(message); };

let requests = [];
let failing = false;
const server = createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', () => {
    requests.push({ url: req.url, body });
    res.writeHead(failing ? 500 : 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(req.url === '/languages' ? [{ code: 'en' }, { code: 'zh-Hans' }] : { translatedText: '我们学习汉语' }));
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const endpoint = `http://localhost:${server.address().port}`;

const fixture = `<!doctype html><body style="margin:0;background:#333"><div id="movie_player" class="html5-video-player ytp-autohide"
 style="position:relative;width:960px;height:540px;background:#111;color:#fff"><video></video>
 <div class="ytp-caption-window-container" style="position:absolute;left:0;right:0;bottom:30px;text-align:center;font-size:28px"></div></div></body>`;

const extensionDir = resolve('dist');
const translationDir = await mkdtemp(join(tmpdir(), 'yhc-ext-'));
await cp(extensionDir, translationDir, { recursive: true });
const manifest = JSON.parse(await readFile(join(translationDir, 'manifest.json'), 'utf8'));
// Test copy only: pre-grants the permission a person would approve in Chrome's prompt.
manifest.host_permissions = ['http://localhost/*'];
await writeFile(join(translationDir, 'manifest.json'), JSON.stringify(manifest));

const errors = [];
async function launch(dir, profile) {
  const context = await chromium.launchPersistentContext(profile, {
    // CHROME_PATH picks a specific Chromium build (it must support extensions).
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chromium' }), headless: true, viewport: { width: 960, height: 700 },
    args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`]
  });
  await context.route('https://www.youtube.com/**', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: fixture }));
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  const id = new URL(worker.url()).host;
  const extensionPage = async (path) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`chrome-extension://${id}/${path}`);
    await page.waitForTimeout(250);
    return page;
  };
  return { context, extensionPage };
}
const youtube = async (context) => {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('favicon') && errors.push(m.text()));
  await page.goto('https://www.youtube.com/watch?v=test1');
  await page.waitForTimeout(600);
  return page;
};
const caption = async (page, ...lines) => {
  await page.bringToFront();
  await page.evaluate((html) => (document.querySelector('.ytp-caption-window-container').innerHTML = html), lines.length ? captionHtml(...lines) : '');
  await page.waitForTimeout(700);
};
const hanzi = (page) => page.$$eval('.yhc-layer .yhc-hz', (n) => n.map((e) => e.textContent).join(''));
const count = (page, selector) => page.locator(selector).count();

const profile = await mkdtemp(join(tmpdir(), 'yhc-profile-'));
let { context, extensionPage } = await launch(extensionDir, profile);
const version = context.browser()?.version() ?? (await (await context.newPage()).evaluate(() => navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1]));
let page = await youtube(context);
const popup = await extensionPage('popup/popup.html');
const toggle = async (key) => { await popup.bringToFront(); await popup.click(`[data-setting="${key}"]`); await popup.waitForTimeout(300); await page.bringToFront(); await page.waitForTimeout(200); };

await check('Simplified captions get pinyin and tone colors', async () => {
  await caption(page, '银行在重庆，', '你好！');
  expect((await hanzi(page)) === '银行在重庆，你好！', 'wrong text');
  expect((await page.locator('.yhc-py').first().textContent()) === 'yín', 'wrong pinyin');
  const color = await page.locator('.yhc-char').first().evaluate((e) => getComputedStyle(e).color);
  expect(color === 'rgb(67, 160, 71)', color);
  expect((await page.locator('.caption-window').evaluate((e) => getComputedStyle(e).opacity)) === '0', 'native still visible');
  await page.screenshot({ path: join(shots, 'captions.png'), clip: { x: 0, y: 0, width: 960, height: 540 } });
});
await check('Traditional captions keep their characters', async () => {
  await caption(page, '銀行與音樂');
  expect((await hanzi(page)) === '銀行與音樂', await hanzi(page));
});
await check('Popup toggles update the page live (Zhuyin + Pinyin)', async () => {
  await toggle('showZhuyin');
  expect((await count(page, '.yhc-zy')) === 5 && (await count(page, '.yhc-py')) === 5, 'annotations missing');
  await toggle('showPinyin');
  expect((await count(page, '.yhc-py')) === 0, 'pinyin still shown');
  await toggle('showPinyin');
});
await check('Long multi-line captions stay inside the player', async () => {
  await caption(page, '我们今天要一起学习怎么用中文介绍自己的家人朋友和工作，还有平时喜欢做的事情。', '你觉得怎么样？');
  const box = await page.locator('.yhc-box').boundingBox();
  expect(box.x >= 0 && box.x + box.width <= 960 && box.y >= 0 && box.y + box.height <= 540, JSON.stringify(box));
  await page.screenshot({ path: join(shots, 'long.png'), clip: { x: 0, y: 0, width: 960, height: 540 } });
});
await check('English caption with translation off: untouched, nothing sent', async () => {
  await caption(page, 'We study Chinese');
  expect((await count(page, '.yhc-layer')) === 0 && requests.length === 0, 'overlay or request');
});
await check('Master switch removes the overlay and restores native captions', async () => {
  await caption(page, '你好');
  await toggle('enabled');
  expect((await count(page, '.yhc-layer')) === 0 && (await count(page, '.yhc-hide-native')) === 0, 'not cleaned');
  await toggle('enabled');
  expect((await hanzi(page)) === '你好', 'did not resume');
});
await check('No captions: no overlay', async () => { await caption(page); expect((await count(page, '.yhc-layer')) === 0, 'overlay'); });
await check('Navigation without reload', async () => {
  await page.evaluate(() => { history.pushState({}, '', '/watch?v=test2'); document.dispatchEvent(new Event('yt-navigate-finish')); });
  await caption(page, '再见');
  expect((await hanzi(page)) === '再见' && (await count(page, '.yhc-layer')) === 1, 'stale or duplicate');
});
await check('Caption-to-overlay time (includes 30 ms debounce)', async () => {
  await caption(page);
  const times = await page.evaluate(async (html) => {
    const container = document.querySelector('.ytp-caption-window-container');
    const out = [];
    for (let i = 0; i < 10; i++) {
      container.innerHTML = '';
      await new Promise((r) => setTimeout(r, 80));
      if (document.querySelector('.yhc-hz')) throw new Error('stale overlay would fake the timing');
      const begin = performance.now();
      container.innerHTML = html;
      await new Promise((done) => { const poll = () => (document.querySelector('.yhc-hz') ? done() : requestAnimationFrame(poll)); poll(); });
      out.push(performance.now() - begin);
    }
    return out.sort((a, b) => a - b);
  }, captionHtml('我们今天去银行办事情'));
  return `median ${times[5].toFixed(0)} ms, max ${times[9].toFixed(0)} ms (fixture page)`;
});
await check('Open transcript panel is used when CC is off; absent panel is harmless', async () => {
  await caption(page);
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<transcript-segment-view-model><div class="ytwTranscriptSegmentViewModelTimestamp">0:00</div><span role="text">长大</span></transcript-segment-view-model>');
    document.querySelector('video').dispatchEvent(new Event('timeupdate'));
  });
  await page.waitForTimeout(200);
  expect((await hanzi(page)) === '长大', 'no transcript line');
});
const options = await extensionPage('options/options.html');
await check('Settings page rejects plain http and missing consent', async () => {
  await options.bringToFront();
  await options.fill('#endpoint', 'http://remote.example'); await options.click('#save');
  expect((await options.textContent('#server-status')).includes('https'), 'no URL error');
  await options.fill('#endpoint', 'https://remote.example'); await options.click('#save');
  expect((await options.textContent('#server-status')).includes('Tick'), 'no consent error');
});
await popup.setViewportSize({ width: 330, height: 600 });
await popup.screenshot({ path: join(shots, 'popup.png'), fullPage: true });
await options.screenshot({ path: join(shots, 'options.png'), fullPage: true });
await context.close();

({ context, extensionPage } = await launch(extensionDir, profile));
await check('Settings persist across a browser restart', async () => {
  const again = await extensionPage('popup/popup.html');
  expect(await again.isChecked('[data-setting="showZhuyin"]'), 'Zhuyin setting lost');
});
await context.close();

({ context, extensionPage } = await launch(translationDir, await mkdtemp(join(tmpdir(), 'yhc-tr-'))));
const settings = await extensionPage('options/options.html');
page = await youtube(context);
const store = (patch) => settings.evaluate((p) => chrome.storage.local.set(p), patch);
await store({ autoTranslate: true, translationEndpoint: endpoint, translationConsentEndpoint: endpoint, translationTargetScript: 'traditional' });
await check('Connection test through the service worker', async () => {
  await settings.reload(); await settings.waitForTimeout(300); await settings.click('#test'); await settings.waitForTimeout(600);
  const status = await settings.textContent('#server-status');
  expect(status.startsWith('Connected'), status);
});
await check('English caption translated, converted to Traditional, source kept', async () => {
  await caption(page, 'We study Chinese');
  expect((await hanzi(page)) === '我們學習漢語', await hanzi(page));
  expect((await page.locator('.caption-window').evaluate((e) => getComputedStyle(e).opacity)) === '1', 'source hidden');
  await page.screenshot({ path: join(shots, 'translated.png'), clip: { x: 0, y: 0, width: 960, height: 540 } });
});
await check('Server error keeps the original subtitle', async () => {
  failing = true;
  await caption(page, 'Something else entirely');
  expect((await count(page, '.yhc-layer')) === 0 && (await page.textContent('.caption-window')) === 'Something else entirely', 'source lost');
});
await context.close();
server.close();

console.log(`Chromium ${version}`);
for (const row of results) console.log(row.join(' | '));
console.log(`Page errors: ${errors.length ? [...new Set(errors)].join(' ; ') : 'none'}`);
process.exitCode = results.some((r) => r[0] === 'FAIL') ? 1 : 0;
