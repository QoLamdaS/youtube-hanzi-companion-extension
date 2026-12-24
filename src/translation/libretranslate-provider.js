import { TranslationProvider, TranslationError, normalizeEndpoint } from './translation-provider.js';

export class LibreTranslateProvider extends TranslationProvider {
  constructor({ endpoint, apiKey = '', timeoutMs = 8000, fetchImpl = (...args) => fetch(...args) }) {
    super();
    this.endpoint = normalizeEndpoint(endpoint);
    if (!this.endpoint) throw new TranslationError('config', 'Enter a valid https:// server address.');
    Object.assign(this, { apiKey, timeoutMs, fetchImpl, codes: null });
  }

  async request(path, init = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      // Redirects are refused so subtitle text cannot be forwarded to another host.
      const response = await this.fetchImpl(this.endpoint + path, {
        ...init, signal: controller.signal, credentials: 'omit', redirect: 'error'
      });
      if (response.status === 429) throw new TranslationError('rate-limit', 'The translation server is rate limiting. Pausing for 30 seconds.');
      if (response.status === 401 || response.status === 403) throw new TranslationError('auth', 'The translation server refused access. Check the API key.');
      if (!response.ok) throw new TranslationError('http', `The translation server returned HTTP ${response.status}. Check the address and API key.`);
      try {
        return await response.json();
      } catch (error) {
        if (error.name === 'AbortError') throw error;
        throw new TranslationError('response', 'The server did not reply like a LibreTranslate server.');
      }
    } catch (error) {
      if (error instanceof TranslationError) throw error;
      if (error.name === 'AbortError') throw new TranslationError('timeout', 'The translation server took too long to reply.');
      throw new TranslationError('network', 'Could not reach the translation server.');
    } finally {
      clearTimeout(timer);
    }
  }

  async targetCode(script) {
    if (!this.codes) {
      const list = await this.request('/languages');
      if (!Array.isArray(list)) throw new TranslationError('response', 'The server did not return a language list.');
      this.codes = list.map((language) => language?.code).filter((code) => typeof code === 'string');
    }
    // Current releases use zh-Hans/zh-Hant; older ones used zh/zt.
    const simplified = ['zh-Hans', 'zh'];
    const traditional = ['zh-Hant', 'zt'];
    const order = script === 'traditional' ? [...traditional, ...simplified] : [...simplified, ...traditional];
    const code = order.find((candidate) => this.codes.includes(candidate));
    if (!code) throw new TranslationError('language', 'This server does not offer Chinese translation.');
    return code;
  }

  async translate(text, { source = 'auto', target }) {
    const body = { q: text, source, target, format: 'text' };
    if (this.apiKey) body.api_key = this.apiKey;
    const data = await this.request('/translate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const result = data?.translatedText;
    if (typeof result !== 'string' || !result.trim() || result.length > 5000) {
      throw new TranslationError('response', 'The server sent an unusable translation.');
    }
    return result.trim();
  }
}
