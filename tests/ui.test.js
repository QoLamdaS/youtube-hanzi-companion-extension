// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { bindSettingsForm } from '../src/core/settings-form.js';
import { fakeStorage } from './helpers/fakes.js';

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

describe.each(['popup/popup.html', 'options/options.html'])('%s to storage', (page) => {
  let storage;
  const input = (key) => document.querySelector(`[data-setting="${key}"]`);

  beforeEach(async () => {
    storage = fakeStorage();
    globalThis.chrome = { storage };
    document.documentElement.innerHTML = readFileSync(`src/${page}`, 'utf8').replace(/<script[\s\S]*?<\/script>|<link[^>]*>/g, '');
    await bindSettingsForm(document);
  });

  it('saves every core toggle', async () => {
    for (const key of ['enabled', 'showPinyin', 'showZhuyin', 'showToneColors']) {
      const before = input(key).checked;
      input(key).click();
      await settle();
      expect(storage.data[key]).toBe(!before);
    }
  });

  it('has no translation controls', () => {
    expect(document.body.textContent).not.toMatch(/translat|server|API key/i);
  });
});
