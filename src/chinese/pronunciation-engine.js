import { pinyin } from 'pinyin-pro';
import * as OpenCC from 'opencc-js/t2cn';
import { pinyinToZhuyin } from './zhuyin-engine.js';

// Used only to look up pronunciation. The displayed characters are never converted.
const convert = OpenCC.Converter({ from: 'tw', to: 'cn' });
const words = new Intl.Segmenter('zh', { granularity: 'word' });

/** A simplified copy of text with exactly one code point per original code point. */
export function lookupText(text) {
  const source = [...text];
  const converted = [...convert(text)];
  if (converted.length === source.length) return converted.join('');
  return source.map((c) => { const x = convert(c); return [...x].length === 1 ? x : c; }).join('');
}

const plain = (text) => ({ text, isHan: false, pinyin: '', zhuyin: '', tone: null });

/**
 * Annotates one caption line. Returns word groups of units, one unit per Han character.
 * pinyin-pro resolves readings from the whole line; Intl.Segmenter only groups for layout.
 */
export function annotateLine(line) {
  const chars = [...line];
  const lookup = lookupText(line);
  const readings = pinyin(lookup, { type: 'all', toneSandhi: false });
  // If the library ever stops returning one item per code point, show plain text.
  if (readings.length !== chars.length) return [[plain(line)]];

  const groups = [];
  let index = 0;
  for (const { segment } of words.segment(lookup)) {
    const units = [];
    for (let left = [...segment].length; left > 0; left--) {
      const text = chars[index];
      const reading = readings[index++];
      if (/\p{Script=Han}/u.test(text) && reading.isZh && reading.pinyin) {
        units.push({
          text,
          isHan: true,
          pinyin: reading.pinyin,
          zhuyin: pinyinToZhuyin(reading.pinyin) ?? '',
          tone: reading.num || 5
        });
      } else if (units.length && !units.at(-1).isHan) {
        units.at(-1).text += text;
      } else {
        units.push(plain(text));
      }
    }
    groups.push(units);
  }
  return groups;
}

export const annotate = (text) => text.split('\n').map(annotateLine);
