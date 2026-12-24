import { DEFAULT_SETTINGS, OBSOLETE_KEYS, SCHEMA_VERSION } from './defaults.js';

const BOOLEANS = ['enabled', 'showPinyin', 'showZhuyin', 'showToneColors', 'useTranscript'];

/** Returns a complete, safe settings object for any input. */
export function validateSettings(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = { ...DEFAULT_SETTINGS, toneColors: { ...DEFAULT_SETTINGS.toneColors } };

  for (const key of BOOLEANS) if (typeof src[key] === 'boolean') out[key] = src[key];
  for (const tone of [1, 2, 3, 4, 5]) {
    const color = src.toneColors?.[tone];
    if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) out.toneColors[tone] = color;
  }
  return out;
}

export async function loadSettings(storage = chrome.storage.local) {
  try {
    return validateSettings(await storage.get(null));
  } catch {
    return validateSettings({});
  }
}

/** Writes only the patched keys, so two quick changes cannot overwrite each other. */
export async function saveSettings(patch, storage = chrome.storage.local) {
  const next = validateSettings({ ...(await loadSettings(storage)), ...patch });
  const write = { schemaVersion: SCHEMA_VERSION };
  for (const key of Object.keys(patch)) if (key in DEFAULT_SETTINGS) write[key] = next[key];
  await storage.set(write);
  return next;
}

/** Deletes data left behind by the removed translation feature. */
export async function removeObsoleteSettings(storage = chrome.storage.local) {
  try {
    await storage.remove([...OBSOLETE_KEYS]);
  } catch {
    // Not fatal: unknown keys are ignored, and the next page load tries again.
  }
}

export function onSettingsChanged(callback, chromeApi = chrome) {
  chromeApi.storage.onChanged.addListener(async (_changes, area) => {
    if (area === 'local') callback(await loadSettings(chromeApi.storage.local));
  });
}
