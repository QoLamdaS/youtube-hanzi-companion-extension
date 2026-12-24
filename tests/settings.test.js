import { describe, it, expect } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/settings/defaults.js';
import { validateSettings, loadSettings, saveSettings, removeObsoleteSettings } from '../src/settings/settings-manager.js';
import { fakeStorage } from './helpers/fakes.js';

describe('settings', () => {
  it('has the specified defaults', () => {
    expect(validateSettings({})).toMatchObject({
      enabled: true, showPinyin: true, showZhuyin: false, showToneColors: true,
      toneColors: { 1: '#E53935', 2: '#43A047', 3: '#1976D2', 4: '#8E24AA', 5: '#808080' }
    });
  });

  it('recovers from malformed values', () => {
    for (const bad of [null, 'x', [], { enabled: 'no', toneColors: { 1: 'red' } }]) {
      expect(validateSettings(bad)).toEqual(validateSettings({}));
    }
  });

  it('survives a storage failure', async () => {
    const broken = { get: async () => { throw new Error('quota'); } };
    expect((await loadSettings(broken)).enabled).toBe(DEFAULT_SETTINGS.enabled);
  });

  it('persists only the changed keys, without losing concurrent changes', async () => {
    const { local, data } = fakeStorage();
    await Promise.all([saveSettings({ showZhuyin: true }, local), saveSettings({ showPinyin: false }, local)]);
    expect(data).toEqual({ schemaVersion: 2, showZhuyin: true, showPinyin: false });
  });

  it('deletes stored translation data, including the API key, and keeps the rest', async () => {
    const { local, data } = fakeStorage({ showZhuyin: true, autoTranslate: true, translationApiKey: 'secret',
      translationEndpoint: 'https://tr.example', translationConsentEndpoint: 'https://tr.example' });
    await removeObsoleteSettings(local);
    await removeObsoleteSettings(local); // safe to repeat
    expect(data).toEqual({ showZhuyin: true });
  });

  it('ignores obsolete keys, and a failed cleanup is not fatal', async () => {
    expect(validateSettings({ autoTranslate: true, translationApiKey: 'x' })).toEqual(validateSettings({}));
    await expect(removeObsoleteSettings({ remove: async () => { throw new Error('quota'); } })).resolves.toBeUndefined();
  });
});
