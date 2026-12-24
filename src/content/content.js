import { loadSettings, onSettingsChanged, removeObsoleteSettings } from '../settings/settings-manager.js';
import { Controller } from './controller.js';

const controller = new Controller({});
removeObsoleteSettings();

let changed = false;
onSettingsChanged((settings) => {
  changed = true;
  controller.setSettings(settings);
});
loadSettings().then((settings) => { if (!changed) controller.setSettings(settings); });

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id === chrome.runtime.id && message?.type === 'yhc:status') reply(controller.status());
});
