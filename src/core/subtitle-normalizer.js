import { detectLanguage } from './language-detector.js';

/** Removes invisible control characters and tidies whitespace; punctuation is kept. */
export function normalizeText(text) {
  return String(text ?? '')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t\u00A0]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

export function createSubtitle({ videoId = '', source, text, startTime = null, endTime = null, japaneseContext = false }) {
  const originalText = normalizeText(text);
  let hash = 0;
  for (const char of originalText) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  return {
    id: `${videoId}:${source}:${startTime ?? ''}:${hash.toString(36)}`,
    videoId,
    source,
    startTime,
    endTime,
    originalText,
    translatedText: null,
    ...detectLanguage(originalText, { japaneseContext })
  };
}
