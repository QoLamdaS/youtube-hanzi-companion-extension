import { describe, it, expect } from 'vitest';
import { detectLanguage } from '../src/core/language-detector.js';
import { createSubtitle, normalizeText } from '../src/core/subtitle-normalizer.js';

describe('language and script detection', () => {
  it.each([
    ['我们学习汉语', 'zh', 'simplified'],
    ['我們學習漢語', 'zh', 'traditional'],
    ['我們学习', 'zh', 'mixed'],
    ['你好', 'zh', 'unknown'],
    ['皇后在公里後面', 'zh', 'traditional'],
    ['我喜欢 iPhone', 'zh', 'simplified'],
    ['[音乐]', 'zh', 'simplified'],
    ['これは本です', 'ja', 'unknown'],
    ['東京駅の図書館', 'ja', 'unknown'],
    ['안녕하세요', 'ko', 'unknown'],
    ['Hello there', 'non-chinese', 'unknown'],
    ['The word 爱 means love', 'non-chinese', 'unknown'],
    ['[Music]', 'unknown', 'unknown'],
    ['123 ...', 'unknown', 'unknown']
  ])('%s → %s / %s', (text, language, script) => {
    expect(detectLanguage(text)).toEqual({ language, script });
  });

  it('does not assume kanji-only lines are Chinese inside Japanese videos', () => {
    expect(detectLanguage('大学生', { japaneseContext: true }).language).toBe('unknown');
    expect(detectLanguage('汉语', { japaneseContext: true }).language).toBe('zh');
  });

  it('normalizes into the unified model without invented times', () => {
    expect(normalizeText(' 你好\u200B ，  世界。\n\n好 ')).toBe('你好 ， 世界。\n好');
    expect(createSubtitle({ videoId: 'v', source: 'visible-captions', text: '你好' })).toMatchObject({
      videoId: 'v', source: 'visible-captions', language: 'zh', startTime: null, endTime: null,
      originalText: '你好', translatedText: null
    });
  });
});
