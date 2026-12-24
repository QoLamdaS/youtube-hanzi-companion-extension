import { describe, it, expect } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/settings/defaults.js';
import { validateSettings, loadSettings, saveSettings, canTranslate } from '../src/settings/settings-manager.js';
import { fakeStorage, CONSENTED } from './helpers/fakes.js';

describe('settings', () => {
  it('has the specified defaults', () => {
    expect(validateSettings({})).toMatchObject({
      enabled: true, showPinyin: true, showZhuyin: false, showToneColors: true, autoTranslate: false,
      translationProvider: 'libretranslate', translationEndpoint: '', translationTargetScript: 'simplified',
      toneColors: { 1: '#E53935', 2: '#43A047', 3: '#1976D2', 4: '#8E24AA', 5: '#808080' }
    });
  });

  it('recovers from malformed values', () => {
    for (const bad of [null, 'x', [], { enabled: 'no', translationEndpoint: 'javascript:1', translationTargetScript: 'x', toneColors: { 1: 'red' } }]) {
      expect(validateSettings(bad)).toEqual(validateSettings({}));
    }
  });

  it('requires https except on this computer', () => {
    expect(validateSettings({ translationEndpoint: 'http://remote.example' }).translationEndpoint).toBe('');
    expect(validateSettings({ translationEndpoint: 'http://localhost:5000/' }).translationEndpoint).toBe('http://localhost:5000');
  });

  it('survives a storage failure', async () => {
    const broken = { get: async () => { throw new Error('quota'); } };
    expect((await loadSettings(broken)).enabled).toBe(DEFAULT_SETTINGS.enabled);
  });

  it('persists only the changed keys, without losing concurrent changes', async () => {
    const { local, data } = fakeStorage();
    await Promise.all([saveSettings({ showZhuyin: true }, local), saveSettings({ showPinyin: false }, local)]);
    expect(data).toEqual({ schemaVersion: 1, showZhuyin: true, showPinyin: false });
  });

  it('allows translation only with consent for the exact server', () => {
    expect(canTranslate(validateSettings(CONSENTED))).toBe(true);
    expect(canTranslate(validateSettings({ ...CONSENTED, translationEndpoint: 'https://other.example' }))).toBe(false);
    expect(canTranslate(validateSettings({ ...CONSENTED, enabled: false }))).toBe(false);
  });
});
