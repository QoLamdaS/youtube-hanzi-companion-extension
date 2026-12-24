import { TranslationManager } from '../translation/translation-manager.js';
import { createMessageHandler } from '../core/message-handler.js';
import { loadSettings } from '../settings/settings-manager.js';

// The worker may be suspended at any time; only the in-memory cache is lost.
const manager = new TranslationManager({
  getSettings: () => loadSettings(),
  hasPermission: (pattern) => chrome.permissions.contains({ origins: [pattern] })
});

chrome.runtime.onMessage.addListener(createMessageHandler({ manager, runtimeId: chrome.runtime.id }));
