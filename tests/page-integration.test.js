// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Controller } from '../src/content/controller.js';
import { parseTimestamp, readTranscript, entryAt } from '../src/content/transcript-adapter.js';
import { validateSettings } from '../src/settings/settings-manager.js';
import { captionHtml, playerHtml, CONSENTED } from './helpers/fakes.js';

const settle = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));
const container = () => document.querySelector('.ytp-caption-window-container');
const layer = () => document.querySelector('.yhc-layer');
const hanzi = () => [...document.querySelectorAll('.yhc-hz')].map((n) => n.textContent).join('');
let controller;

const show = async (...lines) => { container().innerHTML = captionHtml(...lines); await settle(); };
function start(overrides = {}, translate = vi.fn()) {
  controller = new Controller({ translate });
  controller.setSettings(validateSettings(overrides));
  return translate;
}

beforeEach(() => {
  window.history.pushState({}, '', '/watch?v=one');
  document.body.innerHTML = playerHtml;
});
afterEach(() => controller.stop());

describe('captions to overlay', () => {
  it('annotates without touching native nodes and without duplicates', async () => {
    start();
    await show('你好，', '世界');
    const native = container().innerHTML;
    expect(document.querySelectorAll('.yhc-layer')).toHaveLength(1);
    expect(document.querySelectorAll('.yhc-line')).toHaveLength(2);
    expect(hanzi()).toBe('你好，世界');
    expect(document.querySelector('.yhc-py').textContent).toBe('nǐ');
    expect(document.querySelector('.yhc-zy')).toBeNull();
    expect(document.querySelector('.yhc-char[data-tone="3"]')).not.toBeNull();
    expect(document.querySelector('#movie_player').classList.contains('yhc-hide-native')).toBe(true);
    await show('你好，', '世界');
    expect(document.querySelectorAll('.yhc-layer')).toHaveLength(1);
    expect(container().innerHTML).toBe(native);
  });

  it('applies toggles live and never colors punctuation', async () => {
    start();
    await show('好。');
    controller.setSettings(validateSettings({ showZhuyin: true, showPinyin: false }));
    expect(document.querySelector('.yhc-py')).toBeNull();
    expect(document.querySelector('.yhc-zy').textContent).toBe('ㄏㄠˇ');
    const punctuation = [...document.querySelectorAll('.yhc-char')].at(-1);
    expect(punctuation.getAttribute('style')).toBeNull();
  });

  it('cleans up when disabled and resumes when re-enabled', async () => {
    start();
    await show('你好');
    controller.setSettings(validateSettings({ enabled: false }));
    expect(layer()).toBeNull();
    expect(document.querySelector('#movie_player').className).toBe('html5-video-player');
    controller.setSettings(validateSettings({}));
    await settle();
    expect(hanzi()).toBe('你好');
  });

  it('removes the overlay when the caption goes away', async () => {
    start();
    await show('你好');
    container().innerHTML = '';
    await settle();
    expect(layer()).toBeNull();
  });

  it('follows a player recreated by navigation', async () => {
    start();
    await show('你好');
    document.body.innerHTML = playerHtml;
    window.history.pushState({}, '', '/watch?v=two');
    document.dispatchEvent(new Event('yt-navigate-finish'));
    await show('再见');
    expect(hanzi()).toBe('再见');
  });

  it('treats subtitle markup as plain text', async () => {
    start();
    await show('你好，这是中文&lt;img src=x&gt;');
    expect(layer().querySelector('img')).toBeNull();
    expect(hanzi()).toContain('<img src=x>');
  });
});

describe('translation in the page', () => {
  it('sends nothing while translation is off', async () => {
    const translate = start();
    await show('Hello');
    await settle(450);
    expect(translate).not.toHaveBeenCalled();
    expect(layer()).toBeNull();
  });

  it('annotates a translation and keeps the source visible', async () => {
    start(CONSENTED, vi.fn(async () => '你好'));
    await show('Hello');
    await settle(450);
    expect(hanzi()).toBe('你好');
    expect(document.querySelector('#movie_player').classList.contains('yhc-hide-native')).toBe(false);
  });

  it('ignores a late reply for an old caption', async () => {
    const waiting = {};
    start(CONSENTED, vi.fn((text) => new Promise((resolve) => (waiting[text] = resolve))));
    await show('First');
    await settle(400);
    await show('Second');
    await settle(400);
    waiting.Second('二');
    await settle(10);
    waiting.First('一');
    await settle(10);
    expect(hanzi()).toBe('二');
  });

  it('keeps the source when translation fails', async () => {
    start(CONSENTED, vi.fn(async () => { throw new Error('Could not reach the translation server.'); }));
    await show('Hello');
    await settle(450);
    expect(layer()).toBeNull();
    expect(container().textContent).toBe('Hello');
    expect(controller.status().translationError).toMatch('Could not reach');
  });
});

describe('transcript adapter', () => {
  const current = `<transcript-segment-view-model><div class="ytwTranscriptSegmentViewModelTimestamp">0:05</div>
    <span role="text">你好</span></transcript-segment-view-model>`;
  const legacy = `<ytd-transcript-segment-renderer><div class="segment-timestamp">1:02:03</div>
    <yt-formatted-string class="segment-text">再见</yt-formatted-string></ytd-transcript-segment-renderer>`;

  it('reads both panel layouts', () => {
    document.body.innerHTML = current;
    expect(readTranscript(document).entries).toEqual([{ startTime: 5, endTime: null, text: '你好' }]);
    document.body.innerHTML = legacy;
    expect(readTranscript(document).entries[0]).toMatchObject({ startTime: 3723, text: '再见' });
  });

  it('reports unavailable and changed layouts', () => {
    expect(readTranscript(document).status).toBe('unavailable');
    document.body.innerHTML = '<transcript-segment-view-model></transcript-segment-view-model>';
    expect(readTranscript(document).status).toBe('unrecognized');
  });

  it('picks the entry for the video time', () => {
    const entries = [{ startTime: 5, text: 'a' }, { startTime: 9, text: 'b' }];
    expect([4, 6, 10, 40].map((t) => entryAt(entries, t)?.text)).toEqual([undefined, 'a', 'b', undefined]);
    expect(parseTimestamp('bad')).toBeNull();
  });

  it('shows the open transcript only when CC is off', async () => {
    document.body.insertAdjacentHTML('beforeend', current);
    start();
    const video = document.querySelector('video');
    Object.defineProperty(video, 'currentTime', { value: 6 });
    video.dispatchEvent(new Event('timeupdate'));
    expect(hanzi()).toBe('你好');
    document.querySelector('#movie_player').insertAdjacentHTML('beforeend',
      '<button class="ytp-subtitles-button" aria-pressed="true"></button>');
    video.dispatchEvent(new Event('timeupdate'));
    expect(layer()).toBeNull();
  });
});
