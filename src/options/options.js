import { bindSettingsForm } from '../core/settings-form.js';
import { renderPreview } from '../core/preview.js';
import { removeObsoleteSettings } from '../settings/settings-manager.js';

document.getElementById('version').textContent = `Version ${chrome.runtime.getManifest().version}`;
removeObsoleteSettings();
bindSettingsForm(document, {
  onPaint: (settings) => renderPreview(document.getElementById('preview'), settings)
});
