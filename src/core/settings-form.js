// Shared by the popup and Settings: binds [data-setting] inputs to storage.
import { loadSettings, saveSettings, onSettingsChanged } from '../settings/settings-manager.js';

export function bindSettingsForm(root, { onPaint = () => {} } = {}) {
  const inputs = [...root.querySelectorAll('[data-setting]')];
  const paint = (settings) => {
    for (const input of inputs) {
      input.checked = settings[input.dataset.setting];
    }
    onPaint(settings);
  };
  for (const input of inputs) {
    input.addEventListener('change', async () => {
      await saveSettings({ [input.dataset.setting]: input.checked });
    });
  }
  onSettingsChanged(paint);
  return loadSettings().then(paint);
}
