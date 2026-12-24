import { toneColor } from '../chinese/tone-mapper.js';

function element(doc, tag, className, text) {
  const node = doc.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text; // never innerHTML
  return node;
}

/** Builds one annotated line. Also used by the preview in the popup and Settings. */
export function buildLine(doc, groups, settings) {
  const line = element(doc, 'div', 'yhc-line');
  for (const units of groups) {
    const word = element(doc, 'span', 'yhc-word');
    for (const unit of units) {
      const char = element(doc, 'span', 'yhc-char');
      const color = settings.showToneColors && unit.isHan ? toneColor(unit.tone, settings.toneColors) : null;
      if (color) {
        char.style.color = color;
        char.dataset.tone = unit.tone;
      }
      // Empty annotation slots keep punctuation level with the characters.
      if (settings.showPinyin) char.append(element(doc, 'span', 'yhc-py', unit.pinyin ?? ''));
      char.append(element(doc, 'span', 'yhc-hz', unit.text));
      if (settings.showZhuyin) char.append(element(doc, 'span', 'yhc-zy', unit.zhuyin ?? ''));
      word.append(char);
    }
    line.append(word);
  }
  return line;
}

/**
 * Owns one overlay inside the player. YouTube's caption nodes are never edited;
 * in 'replace' mode they are only made transparent through a class on the player.
 */
export class CaptionRenderer {
  constructor(player) {
    const doc = player.ownerDocument;
    this.player = player;
    this.mode = 'replace';
    this.layer = element(doc, 'div', 'yhc-layer');
    this.layer.setAttribute('aria-hidden', 'true');
    this.box = element(doc, 'div', 'yhc-box');
    this.layer.append(this.box);
  }

  render({ lines, script, mode, settings }) {
    this.mode = mode;
    this.box.replaceChildren(...lines.map((line) => buildLine(this.player.ownerDocument, line, settings)));
    this.layer.lang = script === 'traditional' ? 'zh-Hant' : 'zh-Hans';
    if (!this.layer.isConnected) this.player.append(this.layer);
    this.hideNative(mode === 'replace');
  }

  hideNative(hide) {
    // Only touch the class when it changes, or the layout observer would loop.
    if (this.player.classList.contains('yhc-hide-native') !== hide) {
      this.player.classList.toggle('yhc-hide-native', hide);
    }
  }

  position(windows = []) {
    if (!this.layer.isConnected) return;
    const frame = this.player.getBoundingClientRect();
    this.layer.style.fontSize = `${Math.min(44, Math.max(14, frame.width * 0.028))}px`;
    const controlsSpace = this.player.classList.contains('ytp-autohide') ? 8 : 60;
    const rects = windows.map((w) => w.getBoundingClientRect()).filter((r) => r.height > 0);
    let top = 'auto';
    let bottom = `${controlsSpace + 12}px`;
    if (rects.length) {
      const upper = Math.min(...rects.map((r) => r.top));
      const lower = Math.max(...rects.map((r) => r.bottom));
      const above = this.mode === 'above';
      if ((upper + lower) / 2 < frame.top + frame.height / 2) {
        top = `${Math.max(0, (above ? lower + 4 : upper) - frame.top)}px`;
        bottom = 'auto';
      } else {
        bottom = `${Math.max(controlsSpace, frame.bottom - (above ? upper - 4 : lower))}px`;
      }
    }
    Object.assign(this.layer.style, { top, bottom });
  }

  clear() {
    this.layer.remove();
    this.hideNative(false);
  }
}
