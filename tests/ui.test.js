// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { bindSettingsForm } from '../src/core/settings-form.js';
import { fakeStorage } from './helpers/fakes.js';

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

describe.each(['popup/popup.html', 'options/options.html'])('%s to storage', (page) => {
  let storage;
  const needsSetup = vi.fn();
  const input = (key) => document.querySelector(`[data-setting="${key}"]`);

  beforeEach(async () => {
    storage = fakeStorage();
    globalThis.chrome = { storage };
    document.documentElement.innerHTML = readFileSync(`src/${page}`, 'utf8').replace(/<script[\s\S]*?<\/script>|<link[^>]*>/g, '');
    await bindSettingsForm(document, { onNeedsSetup: needsSetup });
  });

  it('saves every core toggle', async () => {
    for (const key of ['enabled', 'showPinyin', 'showZhuyin', 'showToneColors']) {
      const before = input(key).checked;
      input(key).click();
      await settle();
      expect(storage.data[key]).toBe(!before);
    }
  });

  it('will not turn translation on before setup', async () => {
    input('autoTranslate').click();
    await settle();
    expect(input('autoTranslate').checked).toBe(false);
    expect(storage.data.autoTranslate).toBeUndefined();
    expect(needsSetup).toHaveBeenCalled();
  });
});
