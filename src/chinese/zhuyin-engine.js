// Converts one tone-marked Pinyin syllable to Zhuyin. It never looks at the Hanzi.
const INITIALS = {
  zh: 'ㄓ', ch: 'ㄔ', sh: 'ㄕ', b: 'ㄅ', p: 'ㄆ', m: 'ㄇ', f: 'ㄈ', d: 'ㄉ', t: 'ㄊ', n: 'ㄋ', l: 'ㄌ',
  g: 'ㄍ', k: 'ㄎ', h: 'ㄏ', j: 'ㄐ', q: 'ㄑ', x: 'ㄒ', r: 'ㄖ', z: 'ㄗ', c: 'ㄘ', s: 'ㄙ'
};
const FINALS = {
  a: 'ㄚ', o: 'ㄛ', e: 'ㄜ', ê: 'ㄝ', ai: 'ㄞ', ei: 'ㄟ', ao: 'ㄠ', ou: 'ㄡ', an: 'ㄢ', en: 'ㄣ', ang: 'ㄤ',
  eng: 'ㄥ', er: 'ㄦ', i: 'ㄧ', ia: 'ㄧㄚ', io: 'ㄧㄛ', ie: 'ㄧㄝ', iao: 'ㄧㄠ', iu: 'ㄧㄡ', ian: 'ㄧㄢ',
  in: 'ㄧㄣ', iang: 'ㄧㄤ', ing: 'ㄧㄥ', iong: 'ㄩㄥ', u: 'ㄨ', ua: 'ㄨㄚ', uo: 'ㄨㄛ', uai: 'ㄨㄞ',
  ui: 'ㄨㄟ', uan: 'ㄨㄢ', un: 'ㄨㄣ', uang: 'ㄨㄤ', ueng: 'ㄨㄥ', ong: 'ㄨㄥ', ü: 'ㄩ', üe: 'ㄩㄝ',
  üan: 'ㄩㄢ', ün: 'ㄩㄣ'
};
const SPELLINGS = {
  yi: 'i', ya: 'ia', yo: 'io', ye: 'ie', yao: 'iao', you: 'iu', yan: 'ian', yin: 'in', yang: 'iang',
  ying: 'ing', yong: 'iong', yu: 'ü', yue: 'üe', yuan: 'üan', yun: 'ün', wu: 'u', wa: 'ua', wo: 'uo',
  wai: 'uai', wei: 'ui', wan: 'uan', wen: 'un', wang: 'uang', weng: 'ueng'
};
const SYLLABIC = { m: 'ㄇ', n: 'ㄣ', ng: 'ㄫ', hm: 'ㄏㄇ', hng: 'ㄏㄫ' };
const TONE_MARKS = { '\u0304': 1, '\u0301': 2, '\u030C': 3, '\u0300': 4 };
const SUFFIX = { 1: '', 2: 'ˊ', 3: 'ˇ', 4: 'ˋ' };

/** Splits "hǎo" into { base: "hao", tone: 3 }. Unmarked syllables are neutral (5). */
export function splitTone(syllable) {
  let tone = 5;
  const base = String(syllable ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0304\u0301\u030C\u0300]/g, (mark) => ((tone = TONE_MARKS[mark]), ''))
    .normalize('NFC');
  return { base, tone };
}

/** Returns null for syllables it does not know instead of guessing. */
export function pinyinToZhuyin(syllable) {
  const { base, tone } = splitTone(syllable);
  let body = SYLLABIC[base];
  if (!body) {
    const spelled = SPELLINGS[base] ?? base;
    const initial = ['zh', 'ch', 'sh'].find((i) => spelled.startsWith(i)) ?? (INITIALS[spelled[0]] ? spelled[0] : '');
    let final = spelled.slice(initial.length);
    if (['j', 'q', 'x'].includes(initial)) final = final.replace(/^u/, 'ü');
    const emptyFinal = final === 'i' && /^(zh|ch|sh|r|z|c|s)$/.test(initial);
    const finalSymbols = emptyFinal ? '' : FINALS[final];
    if (finalSymbols === undefined) return null;
    body = (INITIALS[initial] ?? '') + finalSymbols;
  }
  return tone === 5 ? `˙${body}` : body + SUFFIX[tone];
}
