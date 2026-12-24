import { describe, it, expect } from 'vitest';
import { annotate, annotateLine } from '../src/chinese/pronunciation-engine.js';
import { pinyinToZhuyin } from '../src/chinese/zhuyin-engine.js';
import { toneColor } from '../src/chinese/tone-mapper.js';
import { DEFAULT_SETTINGS } from '../src/settings/defaults.js';

const units = (text) => annotateLine(text).flat();
const han = (text) => units(text).filter((u) => u.isHan);
const read = (text) => han(text).map((u) => u.pinyin).join(' ');

describe('pinyin and segmentation', () => {
  it.each([
    ['银行', 'yín háng'], ['重庆', 'chóng qìng'], ['你好', 'nǐ hǎo'], ['音乐', 'yīn yuè'], ['长大', 'zhǎng dà'],
    ['銀行', 'yín háng'], ['重慶', 'chóng qìng'], ['音樂', 'yīn yuè'], ['長大', 'zhǎng dà'], ['看著', 'kàn zhe'],
    ['头发发财了', 'tóu fa fā cái le'], ['绿女', 'lǜ nǚ']
  ])('%s → %s', (text, expected) => expect(read(text)).toBe(expected));

  it('keeps the original characters, punctuation and spacing', () => {
    const text = '我們喜歡 iPhone 15，𠀀好！';
    expect(units(text).map((u) => u.text).join('')).toBe(text);
    expect(units(text).filter((u) => !u.isHan).every((u) => u.tone === null)).toBe(true);
  });

  it('groups words and keeps lines separate', () => {
    expect(annotateLine('我们去银行').map((w) => w.map((u) => u.text).join(''))).toContain('银行');
    expect(annotate('你好\n再见')).toHaveLength(2);
  });

  it('marks the neutral tone as 5', () => expect(han('我们')[1].tone).toBe(5));
});

describe('zhuyin', () => {
  it.each([
    ['nǐ', 'ㄋㄧˇ'], ['hǎo', 'ㄏㄠˇ'], ['zhōng', 'ㄓㄨㄥ'], ['guó', 'ㄍㄨㄛˊ'], ['ma', '˙ㄇㄚ'], ['shì', 'ㄕˋ'],
    ['zì', 'ㄗˋ'], ['yuè', 'ㄩㄝˋ'], ['xué', 'ㄒㄩㄝˊ'], ['jūn', 'ㄐㄩㄣ'], ['lǜ', 'ㄌㄩˋ'], ['yǒu', 'ㄧㄡˇ'],
    ['wēng', 'ㄨㄥ'], ['ér', 'ㄦˊ'], ['bō', 'ㄅㄛ'], ['duì', 'ㄉㄨㄟˋ']
  ])('%s → %s', (input, expected) => expect(pinyinToZhuyin(input)).toBe(expected));

  it('returns null rather than guessing', () => expect(pinyinToZhuyin('qqq')).toBeNull());

  it('converts every syllable the engine produces for common text', () => {
    const text = '我们今天学习中文，觉得很有意思。请问银行在哪儿？军队、女儿、熊猫、翁、嗯、窗户、绝对、损失。';
    expect(han(text).filter((u) => !u.zhuyin)).toEqual([]);
  });
});

describe('tone colors', () => {
  it('maps the five tones and nothing else', () => {
    const palette = DEFAULT_SETTINGS.toneColors;
    expect([1, 2, 3, 4, 5].map((t) => toneColor(t, palette))).toEqual(Object.values(palette));
    expect([0, 6, null, undefined].map((t) => toneColor(t, palette))).toEqual([null, null, null, null]);
  });
});
