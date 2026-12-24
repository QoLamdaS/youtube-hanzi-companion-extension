import * as OpenCC from 'opencc-js/t2cn';
import STCharacters from 'opencc-js/dict/STCharacters';

const toSimplified = OpenCC.Converter({ from: 't', to: 'cn' });

// Simplified forms that are also ordinary Traditional characters (皇后, 公里, 台北),
// so they are not evidence of Simplified text. The dictionary does not mark these.
const SHARED = new Set('后里干台面只制系几松斗谷丑划卷征表曲余云于舍冲准种朱了才与并向回游布仆朴合困御累蒙采咸党冬范丰刮辟秋千沈佣吁愿岳扎占周注致腊板症郁胡须姜筑么');
const SIMPLIFIED_ONLY = new Set(
  STCharacters.split('|').map((entry) => entry.split(' ')[0]).filter((char) => !SHARED.has(char))
);

// Kanji forms used in Japanese but not in standard Simplified or Traditional Chinese.
const JAPANESE_ONLY = /[円売気歩駅図読戦験広転辺渋塩単発実様栄桜沢浜鉄黒悪圧囲営応穏仮拡覚楽勧歓観県剣検権顕厳恵渓経継軽芸撃険込働畑峠辻匂枠]/u;
// Common Chinese characters that Japanese writing does not use. Japanese shares many
// simplified forms (学, 国, 会), so those alone prove nothing inside a Japanese video.
const CHINESE_MARKERS = /[这们么说话为时过对样现汉语书见车马门问让认识还进从开长东你她吗呢啊欢谢请這們麼說妳嗎]/u;
const HAN = /\p{Script=Han}/gu;
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;
const HANGUL = /\p{Script=Hangul}/u;
const OTHER_WORDS = /(?:(?!\p{Script=Han})\p{L})+/gu;

export function detectScript(text) {
  let simplified = false;
  let traditional = false;
  for (const char of text.match(HAN) ?? []) {
    if (toSimplified(char) !== char) traditional = true;
    else if (SIMPLIFIED_ONLY.has(char)) simplified = true;
  }
  if (simplified && traditional) return 'mixed';
  if (simplified) return 'simplified';
  return traditional ? 'traditional' : 'unknown';
}

/**
 * Conservative classification: 'zh', 'ja', 'ko', 'non-chinese' or 'unknown'.
 * japaneseContext means kana already appeared in this video.
 */
export function detectLanguage(text, { japaneseContext = false } = {}) {
  const spoken = String(text ?? '').replace(/\[[^\]]*\]|[♪♫]/g, ' ');
  const han = spoken.match(HAN)?.length ?? 0;
  const result = (language, script = 'unknown') => ({ language, script });

  // Bracketed cues such as [音乐] still count when they are Chinese.
  if (!han && !/\p{L}/u.test(spoken)) {
    return String(text).match(HAN) ? result('zh', detectScript(text)) : result('unknown');
  }
  if (KANA.test(spoken) || JAPANESE_ONLY.test(spoken)) return result('ja');
  if (HANGUL.test(spoken)) return result('ko');
  if (!han) return result('non-chinese');

  const others = spoken.match(OTHER_WORDS)?.length ?? 0;
  if (han / (han + others) < 0.5) return result('non-chinese');

  // Kanji-only lines inside a Japanese video are ambiguous unless clearly Chinese.
  if (japaneseContext && !CHINESE_MARKERS.test(spoken)) return result('unknown');
  return result('zh', detectScript(spoken));
}
