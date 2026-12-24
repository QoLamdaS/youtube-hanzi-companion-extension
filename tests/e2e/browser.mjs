// Loads dist/ into real Chromium. YouTube is replaced by a fixture page,
// so this does NOT verify YouTube itself.
import { chromium } from 'playwright';
import { mkdtemp, mkdir } from 'node:fs/promises';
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

const external = []; // anything requested beyond the fixture and the extension itself

const fixture = `<!doctype html><body style="margin:0;background:#333"><div id="movie_player" class="html5-video-player ytp-autohide"
 style="position:relative;width:960px;height:540px;background:#111;color:#fff"><video></video>
 <div class="ytp-caption-window-container" style="position:absolute;left:0;right:0;bottom:30px;text-align:center;font-size:28px"></div></div></body>`;

const extensionDir = resolve('dist');
const errors = [];
async function launch(dir, profile) {
  const context = await chromium.launchPersistentContext(profile, {
    // CHROME_PATH picks a specific Chromium build (it must support extensions).
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chromium' }), headless: true, viewport: { width: 960, height: 700 },
    args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`]
  });
  await context.route('https://www.youtube.com/**', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: fixture }));
  context.on('request', (r) => /^https?:/.test(r.url()) && !r.url().startsWith('https://www.youtube.com/') && external.push(r.url()));
  // No service worker to ask, so read the unpacked extension's ID from Chrome.
  const lookup = await context.newPage();
  await lookup.goto('chrome://extensions/');
  const id = await lookup.evaluate(() => new Promise((done) => chrome.developerPrivate.getExtensionsInfo({}, (list) =>
    done(list.find((e) => e.name === 'YouTube Hanzi Companion').id))));
  await lookup.close();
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
await check('English caption is left untouched', async () => {
  await caption(page, 'We study Chinese');
  expect((await count(page, '.yhc-layer')) === 0, 'overlay');
  expect((await page.locator('.caption-window').evaluate((e) => getComputedStyle(e).opacity)) === '1', 'source hidden');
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
await check('Popup and Settings have no translation controls', async () => {
  for (const view of [popup, options]) {
    const text = await view.textContent('body');
    expect(!/translat|server|API key/i.test(text), 'translation wording found');
  }
});
await check('Data saved by 0.9.0 translation is deleted, other settings stay', async () => {
  await options.evaluate(() => chrome.storage.local.set({ autoTranslate: true, translationApiKey: 'secret', translationEndpoint: 'https://tr.example' }));
  await options.reload(); await options.waitForTimeout(400);
  const keys = await options.evaluate(async () => Object.keys(await chrome.storage.local.get(null)));
  expect(!keys.some((k) => /translat/i.test(k)) && keys.includes('showZhuyin'), keys.join(','));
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

await check('No network requests beyond the page itself', async () => expect(external.length === 0, external.join(' ')));

console.log(`Chromium ${version}`);
for (const row of results) console.log(row.join(' | '));
console.log(`Page errors: ${errors.length ? [...new Set(errors)].join(' ; ') : 'none'}`);
process.exitCode = results.some((r) => r[0] === 'FAIL') ? 1 : 0;
