// All assumptions about YouTube's caption markup live in this file.
import { normalizeText } from '../core/subtitle-normalizer.js';

export const SELECTORS = {
  players: ['#movie_player', '#shorts-player'],
  captionContainer: '.ytp-caption-window-container',
  window: '.ytp-caption-window-container .caption-window',
  line: '.caption-visual-line',
  segment: '.ytp-caption-segment',
  captionsOn: '.ytp-subtitles-button[aria-pressed="true"]'
};

export function findPlayer(doc, path = '') {
  const ids = path.startsWith('/shorts') ? [...SELECTORS.players].reverse() : SELECTORS.players;
  return ids.map((selector) => doc.querySelector(selector)).find(Boolean) ?? null;
}

export function readCaptions(player) {
  const windows = [...player.querySelectorAll(SELECTORS.window)].filter((w) => w.style.display !== 'none');
  const lines = [];
  for (const captionWindow of windows) {
    const rows = captionWindow.querySelectorAll(SELECTORS.line);
    for (const row of rows.length ? rows : [captionWindow]) {
      lines.push([...row.querySelectorAll(SELECTORS.segment)].map((s) => s.textContent).join(''));
    }
  }
  return { text: normalizeText(lines.join('\n')), windows };
}

const isOwn = (node) => Boolean((node.nodeType === 1 ? node : node.parentElement)?.closest('.yhc-layer'));

/** Event-driven: reports each change of caption text once. */
export class CaptionObserver {
  constructor({ player, onChange, onLayout = () => {}, delay = 30 }) {
    Object.assign(this, { player, onChange, onLayout, delay, last: '', timer: null, container: null });
  }

  start() {
    this.content = new MutationObserver((records) => {
      if (!records.every((record) => isOwn(record.target))) this.schedule();
    });
    this.content.observe(this.player, { childList: true, subtree: true, characterData: true });
    // Class changes on the player mean the controls appeared or hid.
    this.layout = new MutationObserver(() => this.onLayout(readCaptions(this.player).windows));
    this.layout.observe(this.player, { attributes: true, attributeFilter: ['class'] });
    this.schedule();
  }

  schedule() {
    if (this.timer !== null) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.emit();
    }, this.delay);
  }

  emit() {
    const container = this.player.querySelector(SELECTORS.captionContainer);
    if (container && container !== this.container) {
      // Follow caption windows that YouTube or the viewer moves.
      this.container = container;
      this.layout.observe(container, { attributes: true, subtree: true, attributeFilter: ['style'] });
    }
    const { text, windows } = readCaptions(this.player);
    if (text === this.last) return this.onLayout(windows);
    this.last = text;
    this.onChange(text, windows);
  }

  reset() {
    this.last = '';
    this.schedule();
  }

  stop() {
    this.content?.disconnect();
    this.layout?.disconnect();
    clearTimeout(this.timer);
    this.timer = null;
  }
}
