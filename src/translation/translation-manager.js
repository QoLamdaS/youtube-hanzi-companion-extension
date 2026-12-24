import * as ToTraditional from 'opencc-js/cn2t';
import * as ToSimplified from 'opencc-js/t2cn';
import { SubtitleCache } from '../core/subtitle-cache.js';
import { canTranslate, isTranslationConfigured } from '../settings/settings-manager.js';
import { TranslationError, originPattern } from './translation-provider.js';
import { LibreTranslateProvider } from './libretranslate-provider.js';

const toTraditional = ToTraditional.Converter({ from: 'cn', to: 'tw' });
const toSimplified = ToSimplified.Converter({ from: 't', to: 'cn' });

/** Converts only when the server's output script differs from the requested one. */
function matchScript(text, code, script) {
  const received = ['zh-Hant', 'zt'].includes(code) ? 'traditional' : 'simplified';
  if (received === script) return text;
  return script === 'traditional' ? toTraditional(text) : toSimplified(text);
}

export class TranslationManager {
  constructor({ getSettings, hasPermission, now = Date.now, maxEntries = 200,
    createProvider = (options) => new LibreTranslateProvider(options) }) {
    Object.assign(this, { getSettings, hasPermission, now, createProvider });
    this.cache = new SubtitleCache(maxEntries);
    this.pending = new Map();
    this.blockedUntil = 0;
  }

  providerFor(s) {
    const key = JSON.stringify([s.translationEndpoint, s.translationApiKey]);
    if (key !== this.providerKey) {
      this.provider = this.createProvider({ endpoint: s.translationEndpoint, apiKey: s.translationApiKey });
      this.providerKey = key;
      this.blockedUntil = 0;
    }
    return this.provider;
  }

  async requirePermission(settings) {
    if (!(await this.hasPermission(originPattern(settings.translationEndpoint)))) {
      throw new TranslationError('permission', 'Access to the translation server is not allowed. Save it again in Settings.');
    }
  }

  async translate(text) {
    const settings = await this.getSettings();
    if (!canTranslate(settings)) throw new TranslationError('consent', 'Translation is off or not set up.');
    await this.requirePermission(settings);
    const clean = String(text ?? '').trim();
    if (!clean || clean.length > 1000) throw new TranslationError('input', 'Nothing suitable to translate.');

    const provider = this.providerFor(settings);
    const script = settings.translationTargetScript;
    const key = JSON.stringify([this.providerKey, script, clean]);
    const cached = this.cache.get(key);
    if (cached !== undefined) return cached;
    if (this.pending.has(key)) return this.pending.get(key);
    if (this.now() < this.blockedUntil) throw new TranslationError('rate-limit', 'Translation is paused after a rate limit.');

    const job = (async () => {
      try {
        const code = await provider.targetCode(script);
        const result = matchScript(await provider.translate(clean, { source: 'auto', target: code }), code, script);
        this.cache.set(key, result);
        return result;
      } catch (error) {
        if (error.code === 'rate-limit') this.blockedUntil = this.now() + 30000;
        throw error;
      } finally {
        this.pending.delete(key);
      }
    })();
    this.pending.set(key, job);
    return job;
  }

  /** Connection check from Settings. Sends only the word "hello". */
  async test() {
    const settings = await this.getSettings();
    if (!isTranslationConfigured(settings)) throw new TranslationError('config', 'Save a server first.');
    await this.requirePermission(settings);
    const provider = this.providerFor(settings);
    const code = await provider.targetCode(settings.translationTargetScript);
    const result = await provider.translate('hello', { source: 'en', target: code });
    return matchScript(result, code, settings.translationTargetScript);
  }
}
