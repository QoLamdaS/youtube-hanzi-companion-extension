/** Tones 1–5 (5 = neutral) map to colors; null means unknown or punctuation. */
export function toneColor(tone, palette) {
  return Number.isInteger(tone) && tone >= 1 && tone <= 5 ? palette[tone] : null;
}
