import { bindSettingsForm } from '../core/settings-form.js';
import { renderPreview } from '../core/preview.js';
import { loadSettings, saveSettings } from '../settings/settings-manager.js';
import { normalizeEndpoint, originPattern } from '../translation/translation-provider.js';

const byId = (id) => document.getElementById(id);
const [endpoint, apiKey, consent] = ['endpoint', 'apikey', 'consent'].map(byId);
let savedEndpoint = '';

function say(message, isError = false) {
  byId('server-status').textContent = message;
  byId('server-status').className = isError ? 'status error' : 'status';
}

byId('version').textContent = `Version ${chrome.runtime.getManifest().version}`;

loadSettings().then((s) => {
  savedEndpoint = s.translationEndpoint;
  endpoint.value = s.translationEndpoint;
  apiKey.value = s.translationApiKey;
  consent.checked = Boolean(s.translationEndpoint) && s.translationConsentEndpoint === s.translationEndpoint;
});

// Consent covers one address: editing it withdraws the tick.
endpoint.addEventListener('input', () => { consent.checked = false; });

byId('save').addEventListener('click', async () => {
  const address = normalizeEndpoint(endpoint.value);
  if (!address) return say('Enter a full https:// address. http:// works only for localhost.', true);
  if (!consent.checked) return say('Tick the box to confirm where subtitle text will go.', true);
  // Must be the first await, so Chrome still treats this as part of the click.
  const granted = await chrome.permissions.request({ origins: [originPattern(address)] });
  if (!granted) return say('Chrome did not grant access, so nothing was saved.', true);
  const previous = savedEndpoint;
  await saveSettings({ translationEndpoint: address, translationConsentEndpoint: address, translationApiKey: apiKey.value });
  if (previous && originPattern(previous) !== originPattern(address)) {
    await chrome.permissions.remove({ origins: [originPattern(previous)] });
  }
  savedEndpoint = address;
  endpoint.value = address;
  say('Saved. You can now turn on “Translate to Chinese”.');
});

byId('test').addEventListener('click', async () => {
  if (!savedEndpoint || normalizeEndpoint(endpoint.value) !== savedEndpoint) return say('Save the server first.', true);
  say('Testing…');
  const reply = await chrome.runtime.sendMessage({ type: 'yhc:test' });
  if (reply?.ok) say(`Connected. “hello” came back as “${reply.text}”.`);
  else say(reply?.error || 'The test failed.', true);
});

byId('remove').addEventListener('click', async () => {
  const previous = savedEndpoint;
  await saveSettings({ autoTranslate: false, translationEndpoint: '', translationConsentEndpoint: '', translationApiKey: '' });
  if (previous) await chrome.permissions.remove({ origins: [originPattern(previous)] });
  savedEndpoint = endpoint.value = apiKey.value = '';
  consent.checked = false;
  say('Server removed. Translation is off.');
});

bindSettingsForm(document, {
  onNeedsSetup: () => {
    say('Save a server here before turning translation on.', true);
    endpoint.focus();
  },
  onPaint: (settings) => renderPreview(byId('preview'), settings)
});
