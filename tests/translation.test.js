import { describe, it, expect, vi } from 'vitest';
import { LibreTranslateProvider } from '../src/translation/libretranslate-provider.js';
import { TranslationManager } from '../src/translation/translation-manager.js';
import { createMessageHandler } from '../src/core/message-handler.js';
import { validateSettings } from '../src/settings/settings-manager.js';
import { CONSENTED } from './helpers/fakes.js';

const json = (body, status = 200) => ({ ok: status < 300, status, json: async () => body });
const languages = json([{ code: 'en' }, { code: 'zh-Hans' }]);

function setup({ settings = CONSENTED, permission = true, reply = json({ translatedText: '学习汉语' }) } = {}) {
  const fetchImpl = vi.fn(async (url) => (url.endsWith('/languages') ? languages : reply));
  let time = 0;
  const manager = new TranslationManager({
    getSettings: async () => validateSettings(settings),
    hasPermission: async () => permission,
    now: () => time,
    maxEntries: 2,
    createProvider: (options) => new LibreTranslateProvider({ ...options, fetchImpl })
  });
  const posts = () => fetchImpl.mock.calls.filter(([url]) => url.endsWith('/translate'));
  return { manager, fetchImpl, posts, advance: (ms) => (time += ms) };
}

describe('provider', () => {
  it('builds the documented request', async () => {
    const fetchImpl = vi.fn(async () => json({ translatedText: '你好' }));
    await new LibreTranslateProvider({ endpoint: 'https://tr.example/', apiKey: 'k', fetchImpl }).translate('hi', { target: 'zh-Hans' });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://tr.example/translate');
    expect(JSON.parse(init.body)).toEqual({ q: 'hi', source: 'auto', target: 'zh-Hans', format: 'text', api_key: 'k' });
    expect(init).toMatchObject({ method: 'POST', credentials: 'omit', redirect: 'error' });
  });

  it('supports older language codes', async () => {
    const provider = new LibreTranslateProvider({ endpoint: 'https://tr.example', fetchImpl: async () => json([{ code: 'zh' }, { code: 'zt' }]) });
    expect(await provider.targetCode('simplified')).toBe('zh');
    expect(await provider.targetCode('traditional')).toBe('zt');
  });

  it.each([
    ['rate-limit', async () => json({}, 429)],
    ['auth', async () => json({}, 403)],
    ['http', async () => json({}, 500)],
    ['response', async () => json({ translatedText: 5 })],
    ['response', async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError(); } })],
    ['network', async () => { throw new TypeError('failed'); }]
  ])('reports %s errors', async (code, fetchImpl) => {
    const provider = new LibreTranslateProvider({ endpoint: 'https://tr.example', fetchImpl });
    await expect(provider.translate('hi', { target: 'zh' })).rejects.toMatchObject({ code });
  });

  it('times out', async () => {
    const fetchImpl = (_url, { signal }) => new Promise((_, reject) =>
      signal.addEventListener('abort', () => reject(Object.assign(new Error(), { name: 'AbortError' }))));
    const provider = new LibreTranslateProvider({ endpoint: 'https://tr.example', fetchImpl, timeoutMs: 5 });
    await expect(provider.translate('hi', { target: 'zh' })).rejects.toMatchObject({ code: 'timeout' });
  });
});

describe('manager', () => {
  it.each([
    [{}], [{ ...CONSENTED, autoTranslate: false }], [{ ...CONSENTED, translationConsentEndpoint: '' }]
  ])('sends nothing without consent: %o', async (settings) => {
    const { manager, fetchImpl } = setup({ settings });
    await expect(manager.translate('hello')).rejects.toMatchObject({ code: 'consent' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('sends nothing without host permission', async () => {
    const { manager, fetchImpl } = setup({ permission: false });
    await expect(manager.translate('hello')).rejects.toMatchObject({ code: 'permission' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('converts to Traditional only when the server cannot', async () => {
    const { manager } = setup({ settings: { ...CONSENTED, translationTargetScript: 'traditional' } });
    expect(await manager.translate('learn Chinese')).toBe('學習漢語');
  });

  it('deduplicates, caches and stays bounded', async () => {
    const { manager, posts } = setup();
    await Promise.all([manager.translate('a'), manager.translate('a')]);
    await manager.translate('a');
    expect(posts()).toHaveLength(1);
    await manager.translate('b');
    await manager.translate('c');
    expect(manager.cache.size).toBe(2);
  });

  it('backs off after a rate limit', async () => {
    const { manager, posts, advance } = setup({ reply: json({}, 429) });
    await expect(manager.translate('a')).rejects.toMatchObject({ code: 'rate-limit' });
    await expect(manager.translate('b')).rejects.toMatchObject({ code: 'rate-limit' });
    expect(posts()).toHaveLength(1);
    advance(31000);
    await expect(manager.translate('b')).rejects.toBeTruthy();
    expect(posts()).toHaveLength(2);
  });
});

describe('message handler', () => {
  const handler = createMessageHandler({ runtimeId: 'me', manager: { translate: async () => '好', test: async () => '你好' } });

  it('answers its own content script', async () => {
    const reply = await new Promise((resolve) => handler({ type: 'yhc:translate', text: 'ok' }, { id: 'me' }, resolve));
    expect(reply).toEqual({ ok: true, text: '好' });
  });

  it('ignores other extensions, and connection tests from web pages', () => {
    expect(handler({ type: 'yhc:translate', text: 'x' }, { id: 'other' }, () => {})).toBe(false);
    expect(handler({ type: 'yhc:test' }, { id: 'me', url: 'https://www.youtube.com/' }, () => {})).toBe(false);
  });
});
