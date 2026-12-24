import { annotate } from '../chinese/pronunciation-engine.js';
import { createSubtitle, normalizeText } from '../core/subtitle-normalizer.js';
import { CaptionObserver, SELECTORS, findPlayer } from './caption-observer.js';
import { CaptionRenderer } from './caption-renderer.js';
import { TranscriptReader, entryAt } from './transcript-adapter.js';

const NOTHING = { text: '', source: 'visible-captions', startTime: null, windows: [] };

/** Coordinates page integration: observe, classify, annotate, render. */
export class Controller {
  constructor({ doc = document, win = window, now = Date.now }) {
    Object.assign(this, { doc, win });
    this.transcript = new TranscriptReader(doc, now);
    this.current = NOTHING;
    this.onNavigate = this.onNavigate.bind(this);
    this.onTime = this.onTime.bind(this);
  }

  videoId() {
    const url = new URL(this.win.location.href);
    return url.searchParams.get('v') ?? url.pathname.match(/^\/shorts\/([^/]+)/)?.[1] ?? '';
  }

  setSettings(settings) {
    this.settings = settings;
    if (!settings.enabled) return this.stop();
    this.start();
    this.show();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.doc.addEventListener('yt-navigate-finish', this.onNavigate);
    this.attach();
  }

  stop() {
    this.running = false;
    this.doc.removeEventListener('yt-navigate-finish', this.onNavigate);
    this.finder?.disconnect();
    this.detach();
  }

  attach() {
    const player = findPlayer(this.doc, this.win.location.pathname);
    if (player && player === this.player) return;
    this.detach();
    this.finder?.disconnect();
    if (!player) {
      this.finder = new MutationObserver(() => {
        if (findPlayer(this.doc, this.win.location.pathname)) this.attach();
      });
      this.finder.observe(this.doc.body, { childList: true, subtree: true });
      return;
    }
    this.player = player;
    this.renderer = new CaptionRenderer(player);
    this.observer = new CaptionObserver({
      player,
      onChange: (text, windows) => {
        this.current = { ...NOTHING, text, windows };
        this.show();
      },
      onLayout: (windows) => {
        if (this.current.source === 'visible-captions') this.current.windows = windows;
        this.renderer.position(this.current.windows);
      }
    });
    player.addEventListener('timeupdate', this.onTime, true);
    if (this.win.ResizeObserver) {
      this.resize = new this.win.ResizeObserver(() => this.renderer.position(this.current.windows));
      this.resize.observe(player);
    }
    this.observer.start();
  }

  detach() {
    this.observer?.stop();
    this.resize?.disconnect();
    this.renderer?.clear();
    this.player?.removeEventListener('timeupdate', this.onTime, true);
    this.player = this.renderer = this.observer = null;
    this.current = NOTHING;
  }

  onNavigate() {
    this.japanese = false;
    this.clearOverlay();
    this.current = NOTHING;
    if (this.videoId() !== this.lastVideo) this.transcript.reset();
    this.attach();
    this.observer?.reset();
  }

  /** Transcript fallback: only when the viewer has captions off and the panel open. */
  onTime() {
    const player = this.player;
    const video = player?.querySelector('video');
    const captionsOn = player?.querySelector(SELECTORS.captionsOn) ||
      (this.current.source === 'visible-captions' && this.current.text);
    const usable = this.settings.useTranscript && video && !captionsOn && !player.classList.contains('ad-showing');
    if (!usable) {
      if (this.current.source === 'transcript') {
        this.current = NOTHING;
        this.observer.reset();
        this.clearOverlay();
      }
      return;
    }
    const result = this.transcript.read();
    const entry = result.status === 'available' ? entryAt(result.entries, video.currentTime) : null;
    const text = entry ? normalizeText(entry.text) : '';
    const fromTranscript = this.current.source === 'transcript';
    if ((!fromTranscript && !text) || (fromTranscript && text === this.current.text)) return;
    this.current = { text, source: 'transcript', startTime: entry?.startTime ?? null, windows: [] };
    this.show();
  }

  show() {
    if (!this.renderer) return;
    const { text, source, startTime } = this.current;
    if (!text) return this.clearOverlay();
    this.lastVideo = this.videoId();
    const subtitle = createSubtitle({
      videoId: this.lastVideo, source, text, startTime, japaneseContext: this.japanese
    });
    const s = this.settings;
    if (subtitle.language === 'ja') this.japanese = true;
    // Anything that is not clearly Chinese keeps YouTube's own captions, untouched.
    if (subtitle.language !== 'zh' || !(s.showPinyin || s.showZhuyin || s.showToneColors)) return this.clearOverlay();
    this.draw(subtitle.originalText, subtitle.script, source === 'transcript' ? 'standalone' : 'replace');
  }

  draw(text, script, mode) {
    let lines;
    try {
      lines = annotate(text);
    } catch {
      // Pronunciation failed: fall back to the original captions.
      return this.clearOverlay();
    }
    this.renderer.render({ lines, script, mode, settings: this.settings });
    this.renderer.position(this.current.windows);
  }

  clearOverlay() {
    this.renderer?.clear();
  }

  status() {
    return {
      enabled: Boolean(this.running),
      player: Boolean(this.player),
      captions: Boolean(this.current.text),
      source: this.current.source,
      transcript: this.player ? this.transcript.read().status : 'unavailable'
    };
  }
}
