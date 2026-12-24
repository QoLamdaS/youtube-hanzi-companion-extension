import { buildLine } from '../content/caption-renderer.js';
import { pinyinToZhuyin } from '../chinese/zhuyin-engine.js';

// The classic five-tone set.
const SAMPLE = [['妈', 'mā', 1], ['麻', 'má', 2], ['马', 'mǎ', 3], ['骂', 'mà', 4], ['吗', 'ma', 5]]
  .map(([text, pinyin, tone]) => [{ text, pinyin, tone, zhuyin: pinyinToZhuyin(pinyin), isHan: true }]);

export function renderPreview(container, settings) {
  container.replaceChildren(buildLine(document, SAMPLE, settings));
  container.classList.toggle('off', !settings.enabled);
}
