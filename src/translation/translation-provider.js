export class TranslationError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/** '' for blank, null for invalid. HTTPS is required except for this computer. */
export function normalizeEndpoint(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  let url;
  try { url = new URL(value.trim()); } catch { return null; }
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return null;
  if (url.username || url.password || url.search || url.hash) return null;
  return url.href.replace(/\/+$/, '');
}

/** Chrome permission pattern for one server (match patterns carry no port). */
export function originPattern(endpoint) {
  const url = new URL(endpoint);
  return `${url.protocol}//${url.hostname}/*`;
}

/** Interface for translation services. */
export class TranslationProvider {
  /** @returns {Promise<string>} the provider's code for the requested Chinese script */
  async targetCode(_script) { throw new Error('Not implemented'); }
  /** @returns {Promise<string>} translated text */
  async translate(_text, _options) { throw new Error('Not implemented'); }
}
