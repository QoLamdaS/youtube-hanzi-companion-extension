import { loadSettings, onSettingsChanged } from '../settings/settings-manager.js';
import { Controller } from './controller.js';

const controller = new Controller({
  translate: async (text) => {
    const reply = await chrome.runtime.sendMessage({ type: 'yhc:translate', text });
    if (!reply?.ok) throw new Error(reply?.error || 'Translation is unavailable.');
    return reply.text;
  }
});

let changed = false;
onSettingsChanged((settings) => {
  changed = true;
  controller.setSettings(settings);
});
loadSettings().then((settings) => { if (!changed) controller.setSettings(settings); });

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id === chrome.runtime.id && message?.type === 'yhc:status') reply(controller.status());
});
