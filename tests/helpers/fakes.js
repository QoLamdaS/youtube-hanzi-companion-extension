export function fakeStorage(initial = {}) {
  const data = { ...initial };
  const listeners = [];
  return {
    data,
    listeners,
    local: {
      get: async () => structuredClone(data),
      remove: async (keys) => keys.forEach((key) => delete data[key]),
      set: async (patch) => {
        Object.assign(data, patch);
        listeners.forEach((listener) => listener(patch, 'local'));
      }
    },
    onChanged: { addListener: (listener) => listeners.push(listener) }
  };
}

export const captionHtml = (...lines) => `<div class="caption-window"><span class="captions-text">${lines
  .map((line) => `<span class="caption-visual-line"><span class="ytp-caption-segment">${line}</span></span>`)
  .join('')}</span></div>`;

export const playerHtml = `<div id="movie_player" class="html5-video-player"><video></video>
<div class="ytp-caption-window-container"></div></div>`;

