// Shared by the popup and Settings: binds [data-setting] inputs to storage.
import { loadSettings, saveSettings, onSettingsChanged, isTranslationConfigured } from '../settings/settings-manager.js';

export function bindSettingsForm(root, { onNeedsSetup, onPaint = () => {} }) {
  const inputs = [...root.querySelectorAll('[data-setting]')];
  const paint = (settings) => {
    for (const input of inputs) {
      const value = settings[input.dataset.setting];
      input.checked = input.type === 'radio' ? value === input.value : value;
    }
    onPaint(settings);
  };
  for (const input of inputs) {
    input.addEventListener('change', async () => {
      const key = input.dataset.setting;
      const value = input.type === 'radio' ? input.value : input.checked;
      if (key === 'autoTranslate' && value && !isTranslationConfigured(await loadSettings())) {
        input.checked = false;
        return onNeedsSetup();
      }
      await saveSettings({ [key]: value });
    });
  }
  onSettingsChanged(paint);
  return loadSettings().then(paint);
}
