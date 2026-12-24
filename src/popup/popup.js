import { bindSettingsForm } from '../core/settings-form.js';
import { renderPreview } from '../core/preview.js';
import { removeObsoleteSettings } from '../settings/settings-manager.js';

const byId = (id) => document.getElementById(id);
byId('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
removeObsoleteSettings();

async function showStatus() {
  let message = 'Open a YouTube video and turn on subtitles (CC). Reload tabs that were open before installing.';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const status = await chrome.tabs.sendMessage(tab.id, { type: 'yhc:status' });
    if (!status.enabled) message = 'Off. YouTube subtitles are unchanged.';
    else if (status.captions) message = status.source === 'transcript' ? 'Following the open transcript.' : 'Reading this video’s subtitles.';
    else if (status.player) message = 'No subtitle on screen. Turn on CC, or open “Show transcript”.';
  } catch { /* the active tab is not a YouTube page */ }
  byId('status').textContent = message;
}

bindSettingsForm(document, {
  onPaint: (settings) => {
    byId('state').textContent = settings.enabled ? 'On' : 'Off';
    renderPreview(byId('preview'), settings);
    setTimeout(showStatus, 100);
  }
});
