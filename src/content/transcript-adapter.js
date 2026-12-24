// Reads YouTube's own "Show transcript" panel when the viewer has opened it.
// No internal endpoints, no clicks on the viewer's behalf.
const NEW_ROW = 'transcript-segment-view-model';
const OLD_ROW = 'ytd-transcript-segment-renderer';

export function parseTimestamp(value) {
  const match = String(value ?? '').trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  return match ? Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null;
}

export function readTranscript(doc) {
  let rows = doc.querySelectorAll(NEW_ROW);
  if (!rows.length) rows = doc.querySelectorAll(OLD_ROW);
  if (!rows.length) return { status: 'unavailable', entries: [] };

  const entries = [];
  for (const row of rows) {
    const startTime = parseTimestamp(row.querySelector('.ytwTranscriptSegmentViewModelTimestamp, .segment-timestamp')?.textContent);
    const textNode = row.querySelector('span[role="text"]') ?? row.querySelector('.ytAttributedStringHost, .segment-text');
    const text = textNode?.textContent?.trim();
    // The panel gives no end times, so none are invented.
    if (startTime !== null && text) entries.push({ startTime, endTime: null, text });
  }
  return entries.length ? { status: 'available', entries } : { status: 'unrecognized', entries };
}

/** The entry playing at `time`, or null before the first one and after 15 s of silence. */
export function entryAt(entries, time) {
  let found = null;
  for (const entry of entries) {
    if (entry.startTime > time) break;
    found = entry;
  }
  return found && time - found.startTime <= 15 ? found : null;
}

/** Re-reads the panel at most every 2 s and ignores rows left over from the last video. */
export class TranscriptReader {
  constructor(doc, now = Date.now) {
    Object.assign(this, { doc, now, stale: null, last: null, lastRead: 0 });
  }

  signature(result) {
    return result.entries.slice(0, 3).map((e) => `${e.startTime}|${e.text}`).join('\n');
  }

  read() {
    if (this.last && this.now() - this.lastRead < 2000) return this.last;
    let result = readTranscript(this.doc);
    if (this.stale && this.signature(result) === this.stale) result = { status: 'unavailable', entries: [] };
    this.lastRead = this.now();
    this.last = result;
    return result;
  }

  reset() {
    this.stale = this.signature(readTranscript(this.doc)) || null;
    this.last = null;
  }
}
